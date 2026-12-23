import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import pilot from '../config/pilot.json'
import { canonical, count, digest, gateConfig, manifest, sample, schedule, type Pair, type PilotConfig } from './model'
import { computeGateState } from '../../temporal-gate/src/core/world'
import { gateCases, patrolCases } from '../../benchmark-stage1/fixtures/cases'
import { nativeGate } from '../../benchmark-stage1/fixtures/native'
import { validatePair } from './validator'
import { compileManifest } from './profiles'

type Accepted = Extract<ReturnType<typeof validatePair>, { status: 'HEADLESS_VALIDATED' }>

function validatePilot(config: PilotConfig) {
  if (!Number.isSafeInteger(config.gate.pairs) || config.gate.pairs < 0 ||
      !Number.isSafeInteger(config.patrol.pairs) || config.patrol.pairs < 0 ||
      count(config) < 1 || count(config) > 1000 ||
      !Number.isSafeInteger(config.gate.phaseStep) || config.gate.phaseStep < 1) {
    throw new RangeError('Invalid proposal budgets or phase grid')
  }
}

function semanticWorld(pair: Pair, i: number) {
  const context = pair.context.template === 'patrol' ? { ...pair.context, layout: 'eastbound' } : pair.context
  return digest([context, pair.latents[i]])
}

function visualPlan(pair: Pair, result: Accepted) {
  if (pair.context.template !== 'gate') return null
  const context = pair.context
  const s = schedule(context)
  const members = result.artifacts.map((artifact, i) => {
    const config = gateConfig(context, pair.latents[i])
    return artifact.passive.views.slice(0, -1).map((view, j) => {
      if (view.kind !== 'gate' || view.camera !== 'fixed') throw new Error('Expected fixed gate camera')
      const tick = artifact.passive.packets[j].tick
      const state = computeGateState(tick, config)
      // Store both the actual renderer input and the counterfactual where
      // the shutter geometry, rather than redaction, has to block the gate.
      return { view: view.scene, tick, hidden: tick >= s.cutoff,
        gate: { gateRenderState: state.phaseName, openRatio: state.openRatio } }
    })
  })
  return { pairId: pair.pairId, members }
}

export function runPilot(config: PilotConfig, output: string) {
  validatePilot(config)
  mkdirSync(resolve(output, 'accepted'), { recursive: true })
  mkdirSync(resolve(output, 'replays'), { recursive: true })
  const save = (file: string, value: unknown) =>
    writeFileSync(resolve(output, file), JSON.stringify(value, null, 2) + '\n')
  const rows: object[] = [], ledger: object[] = [], plans: object[] = []
  const reasonCounts: Record<string, number> = {}
  const stats = {
    gate: { candidateWorlds: 0, acceptedWorlds: 0 },
    patrol: { candidateWorlds: 0, acceptedWorlds: 0 },
  }
  const splits = { dev: 0, frozen: 0 }
  const baselines: Record<string, { attempts: number; wins: number; jointWins: number }> = {}
  let fullJointPolicies = 0
  const seenPairs = new Set<string>()
  const acceptedWorlds = new Set<string>()
  for (let i = 0; i < count(config); i++) {
    const pair = sample(config, i)
    const template = pair.context.template
    stats[template].candidateWorlds += 2
    rows.push({ ...pair, status: 'PROPOSED' })
    const semanticWorlds = [semanticWorld(pair, 0), semanticWorld(pair, 1)]
    const reject = (reasons: { code: string; detail: string }[]) => {
      ledger.push({ proposal: i, pairId: pair.pairId, worldIds: pair.worldIds, template, split: pair.split, reasons })
      for (const code of new Set(reasons.map(reason => reason.code))) reasonCounts[code] = (reasonCounts[code] ?? 0) + 1
    }
    if (seenPairs.has(pair.semanticId) || semanticWorlds.some(id => acceptedWorlds.has(id))) {
      reject([{ code: 'DUPLICATE', detail: 'Pair duplicates a previous proposal or a member duplicates an accepted semantic world' }])
      continue
    }
    seenPairs.add(pair.semanticId)
    let result: ReturnType<typeof validatePair>
    try {
      result = validatePair(pair, { regenerate: () => sample(config, i) })
    } catch (error) {
      reject([{ code: 'VALIDATION_ERROR', detail: String(error) }])
      continue
    }
    if (result.status === 'REJECTED') {
      reject(result.reasons)
      continue
    }
    const recipe = manifest(pair)
    for (const member of ['a', 'b'] as const) compileManifest({ pair, recipe }, member)
    for (const id of semanticWorlds) acceptedWorlds.add(id)
    stats[template].acceptedWorlds += 2
    splits[pair.split] += 2
    if (result.certificate.full.canWinBoth) fullJointPolicies++
    const plan = visualPlan(pair, result)
    if (plan) plans.push(plan)
    for (const name of Object.keys(result.artifacts[0].baselines)) {
      const wins = result.artifacts.filter(artifact => artifact.baselines[name].outcome === 'success').length
      const baseline = baselines[name] ??= { attempts: 0, wins: 0, jointWins: 0 }
      baseline.attempts += 2
      baseline.wins += wins
      baseline.jointWins += Number(wins === 2)
      const byTemplate = baselines[`${template}/${name}`] ??= { attempts: 0, wins: 0, jointWins: 0 }
      byTemplate.attempts += 2
      byTemplate.wins += wins
      byTemplate.jointWins += Number(wins === 2)
    }
    const replayFile = `replays/${pair.pairId}.json.gz`
    writeFileSync(resolve(output, replayFile), gzipSync(JSON.stringify(result.artifacts)))
    save(`accepted/${pair.pairId}.json`, {
      pair, recipe, validation: { status: result.status, reasons: result.reasons, certificate: result.certificate },
      replayFile, replayContentDigest: digest(result.artifacts),
      members: result.artifacts.map((artifact, index) => ({
        worldId: pair.worldIds[index], latent: artifact.latent, feasibleStarts: result.feasible[index],
        oracle: artifact.oracle.trace.current.outcome, witness: artifact.witness.trace.current.outcome,
        baselines: Object.fromEntries(Object.entries(artifact.baselines).map(([name, run]) => [name, {
          outcome: run.outcome, start: run.start, end: run.tick,
        }])),
      })),
    })
  }
  const accepted = stats.gate.acceptedWorlds + stats.patrol.acceptedWorlds
  const legacyWorlds = new Set([
    ...gateCases.map(fixture => digest(['gate', nativeGate(fixture).sim.researcherLog().config])),
    ...patrolCases.map(fixture => digest(['patrol', fixture.variant ?? 'blind', fixture.phase])),
  ]).size
  save('proposals.json', rows)
  save('rejections.json', ledger)
  save('visual-plan.json', { version: 1, evidenceInputDigest: digest(plans), plans })
  const summary = {
    version: 1, seed: config.seed, config, configurationDigest: digest(config), candidateWorlds: count(config) * 2,
    acceptedPairs: accepted / 2, rejectedPairs: ledger.length, template: stats, splitWorlds: splits,
    eligibility: { LEGACY_REPLAY: legacyWorlds, HEADLESS_VALIDATED: accepted, VISUAL_VALIDATED: 0 },
    legacyGoldenCases: gateCases.length + patrolCases.length,
    legacyBasis: 'Distinct Stage 1 world configurations, excluding action and sensor condition duplicates',
    rejectionPairCounts: reasonCounts, baselines,
    oracleSuccesses: accepted, publicHistoryWitnessSuccesses: accepted,
    fullConditionPairsWithJointLatestPlusLivePolicy: fullJointPolicies,
    visualStatus: 'Awaiting separate renderer run. Patrol grid projection is ineligible for geometric certification.',
  }
  save('summary.json', summary)
  save('provenance.json', {
    version: 1, node: process.version,
    sourceDigests: Object.fromEntries([
      '../../benchmark-stage1/src/runner.ts', '../../benchmark-stage1/src/adapters/gate.ts',
      '../../benchmark-stage1/src/adapters/patrol.ts', '../../benchmark-design/scenario.schema.json',
      '../../temporal-gate/src/core/world.ts', '../../temporal-gate/src/core/simulator.ts',
      '../../temporal-gate/src/rendering/scene-manager.ts', '../../temporal-gate/src/rendering/facility.ts',
      '../../MultiRobotStealthArena/src/discrete/blind/environment.ts',
      '../../MultiRobotStealthArena/src/discrete/blind/public.ts',
      '../../temporal-gate/configs/world-a.json', '../../temporal-gate/configs/world-c.json',
      '../../temporal-gate/package-lock.json', './model.ts', './profiles.ts', './search.ts', './validator.ts',
      './pilot.ts', './visual-browser.ts', './visual.mjs',
    ].map(path => [path, digest(readFileSync(new URL(path, import.meta.url), 'utf8'))])),
    proposalsDigest: digest(rows), rejectionsDigest: digest(ledger),
  })
  return summary
}

const output = process.argv[2]
if (!output) throw new Error('Usage: npm run pilot -- <fresh-output-directory> [pilot-config.json]')
const config: PilotConfig = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : pilot
// Avoid silently mixing stale accepted traces with a new candidate run.
mkdirSync(output)
console.log(canonical(runPilot(config, output)))
