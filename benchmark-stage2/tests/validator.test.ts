import assert from 'node:assert/strict'
import { test } from 'node:test'
import defaultPilot from '../config/pilot.json'
import { createEpisode } from '../../benchmark-stage1/src/runner'
import { compileScenario, validateRecipeEnvelope } from '../../benchmark-stage1/src/compiler'
import { patrolRecipe } from '../../benchmark-stage1/src/registry'
import * as patrol from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { canonical, identify, manifest, sample, schedule, type GateContext, type Pair } from '../src/model'
import { compileManifest, openWorld, resolveWorld, type OpenWorld } from '../src/profiles'
import { nativeOutcomes, successful } from '../src/search'
import { validatePair, type Rejection } from '../src/validator'

const base = sample(defaultPilot, 67)
const regenerate = (context: Pair['context'], latents = base.latents) =>
  identify(context, latents, base.seed, base.proposal, base.streams)

function rejects(result: ReturnType<typeof validatePair>, ...codes: Rejection['code'][]) {
  assert.equal(result.status, 'REJECTED')
  for (const code of codes) assert.ok(result.reasons.some(reason => reason.code === code), `Missing ${code}`)
  console.log(JSON.stringify({ expected: codes, actual: [...new Set(result.reasons.map(reason => reason.code))] }))
}

test('seeded proposals are order stable and sensor draws do not perturb other streams', () => {
  const forward = Array.from({ length: 74 }, (_, i) => sample(defaultPilot, i))
  const reverse = Array.from({ length: 74 }, (_, i) => sample(defaultPilot, 73 - i)).reverse()
  assert.deepEqual(forward, reverse)
  assert.ok(new Set(forward.map(pair => pair.split)).size > 1)
  const changed = structuredClone(defaultPilot)
  changed.gate.historyTicks = [6000]
  const a = forward[0], b = sample(changed, 0)
  assert.deepEqual(a.streams, b.streams)
  assert.deepEqual(a.latents, b.latents)
  assert.notEqual(a.pairId, b.pairId)
  assert.equal(canonical(sample(defaultPilot, 67)), canonical(base))
})

test('standard manifest compiles both members, with legacy and scientific eligibility kept separate', () => {
  const recipe = manifest(base)
  assert.equal(Object.hasOwn(recipe, 'compatibility'), false)
  const bundle = { pair: base, recipe }
  for (const member of ['a', 'b'] as const) {
    const spec = compileManifest(bundle, member)
    assert.equal(createEpisode(spec, 'partial').agent.observe().tick, 0)
  }
  assert.throws(() => compileManifest({ pair: { ...base, pairId: 'wrong' }, recipe }, 'a'), /mismatch/)
  validateRecipeEnvelope(patrolRecipe('legacy-only', 1, { variant: 'calibration' }))
  assert.throws(() => createEpisode(compileScenario(patrolRecipe('legacy-only', 1, { variant: 'calibration' })), 'partial'), /full/)
  const milestone = validatePair(base, { regenerate: () => sample(defaultPilot, base.proposal) })
  assert.equal(milestone.status, 'HEADLESS_VALIDATED')
  if (milestone.status !== 'HEADLESS_VALIDATED') throw new Error('Missing headless certificate')
  const proof = milestone.certificate
  assert.equal(proof.checkedStarts, proof.deadline - proof.cutoff)
  assert.equal(proof.reducedDigests[0], proof.reducedDigests[1])
  assert.notEqual(proof.historyDigests[0], proof.historyDigests[1])
  assert.equal(proof.partial.canWinBoth, false)
  assert.equal(proof.full.canWinBoth, true)
  assert.equal(proof.latestJointSuccessUpperBound, .5)
  assert.ok(milestone.artifacts.every(world => world.witness.trace.current.outcome === 'success'))
})

test('horizontal layout reflection is a real view transformation but not a new semantic pair', () => {
  if (base.context.template !== 'patrol') throw new Error('Expected patrol fixture')
  const mirrored = regenerate({ ...base.context, layout: 'westbound' })
  assert.notEqual(base.pairId, mirrored.pairId)
  assert.equal(base.semanticId, mirrored.semanticId)
  const east = openWorld(base.context, base.latents[0], 'partial').captureView()
  const west = openWorld(mirrored.context, mirrored.latents[0], 'partial').captureView()
  assert.equal(east.kind, 'patrol')
  assert.equal(west.kind, 'patrol')
  if (east.kind === 'patrol' && west.kind === 'patrol') {
    assert.equal(east.player[0] + west.player[0], 9)
    assert.equal(east.exit[0] + west.exit[0], 9)
  }
})

test('overlapping paired timing windows reject fixed-time and latest-only shortcuts', () => {
  const first = base.latents[0]
  const windows = successful(nativeOutcomes(base.context, first))
  const second = Array.from({ length: 8 }, (_, phase) => ({ phase })).find(latent =>
    latent.phase !== first.phase && successful(nativeOutcomes(base.context, latent)).some(t => windows.includes(t)))
  assert.ok(second)
  const result = validatePair(regenerate(base.context, [first, second]))
  rejects(result, 'SHARED_SUCCESS_WINDOW', 'FIXED_TIMING_SHORTCUT', 'LATEST_OBSERVATION_SHORTCUT')
})

test('audit rejects private fields and raw intermediate samples', () => {
  const open: OpenWorld = (context, latent, sensor) => {
    const episode = openWorld(context, latent, sensor)
    return { ...episode, agent: {
      ...episode.agent,
      observe() {
        const packet = episode.agent.observe()
        return { ...packet, observation: { ...packet.observation, hiddenPhase: latent.phase } }
      },
      execute(action) {
        const receipt = episode.agent.execute(action)
        return { ...receipt, samples: [{ hiddenPhase: latent.phase }] }
      },
    } }
  }
  rejects(validatePair(base, { open }), 'PRIVATE_DISCLOSURE')
})

test('reachable PEEK rejects passive eligibility even when WAIT alone is hidden', () => {
  if (base.context.template !== 'patrol') throw new Error('Expected patrol fixture')
  rejects(validatePair(regenerate({ ...base.context, peek: true })),
    'INSUFFICIENT_OCCLUSION', 'REDUCED_OBSERVATION_MISMATCH')
})

test('a coupled adapter changes autonomous state after a commitment and is rejected', () => {
  const open: OpenWorld = (context, latent, sensor) => {
    const spec = resolveWorld(context, latent)
    return createEpisode({
      ...spec,
      open(kind) {
        const adapter = spec.open(kind)
        let coupled = false
        return {
          ...adapter,
          advance(id, duration, end) {
            coupled ||= id === 'cross'
            return adapter.advance(id, duration, end)
          },
          inspect() {
            const state = adapter.inspect() as patrol.State
            if (!coupled) return state
            return { ...state, robot: { ...state.robot, heading: state.robot.heading === 'N' ? 'S' : 'N' } }
          },
        }
      },
    }, sensor)
  }
  rejects(validatePair(base, { open }), 'ACTION_DEPENDENT_DYNAMICS')
})

const gateContext: GateContext = {
  template: 'gate', preset: 'world-a', cutoff: 4000, stride: 500, deadline: 14000,
  travel: [6500, 10000], phaseStep: 1000, holds: [1500, 2000], condition: 'unknown',
}
const gateLatents = [{ phase: 3000, hold: 1500 }, { phase: 3000, hold: 2000 }] satisfies Pair['latents']

test('timing-insensitive success and unreachable commitments have separate codes', () => {
  const result = validatePair(regenerate(gateContext, gateLatents))
  rejects(result, 'TIMING_INSENSITIVE')
  assert.ok(!result.reasons.some(reason => reason.code === 'NO_REACHABLE_WINDOW'))
  const short = { ...gateContext, deadline: schedule(gateContext).duration }
  rejects(validatePair(regenerate(short, gateLatents)), 'NO_REACHABLE_WINDOW')
})

test('known rules are audited as a distinct leaky information condition', () => {
  rejects(validatePair(regenerate({ ...gateContext, condition: 'known' }, gateLatents)), 'PRIVATE_DISCLOSURE')
})

test('non-deterministic candidate regeneration is rejected with its own code', () => {
  rejects(validatePair(base, { regenerate: () => sample(defaultPilot, base.proposal + 1) }), 'NONDETERMINISTIC')
})
