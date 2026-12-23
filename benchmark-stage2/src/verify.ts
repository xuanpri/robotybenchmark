import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { createEpisode } from '../../benchmark-stage1/src/runner'
import type { Sensor } from '../../benchmark-stage1/src/contracts'
import { digest, sample, type Pair } from './model'
import { compileManifest } from './profiles'
import { runsAt } from './search'

const root = process.argv[2]
if (!root) throw new Error('Usage: npm run verify -- <pilot-output-directory>')
const read = (name: string) => JSON.parse(readFileSync(resolve(root, name), 'utf8'))
const summary = read('summary.json')
const provenance = read('provenance.json')
const proposals = read('proposals.json') as Pair[]
const rejections = read('rejections.json') as { proposal: number }[]
assert.equal(proposals.length * 2, summary.candidateWorlds)
assert.equal(digest(proposals), provenance.proposalsDigest)
assert.equal(digest(rejections), provenance.rejectionsDigest)
for (const [path, expected] of Object.entries(provenance.sourceDigests)) {
  assert.equal(digest(readFileSync(new URL(path, import.meta.url), 'utf8')), expected, path)
}

for (const { status, ...pair } of proposals as (Pair & { status: string })[]) {
  assert.equal(status, 'PROPOSED')
  assert.deepEqual(sample(summary.config, pair.proposal), pair)
}

const groups = new Map<string, string>()
const worldIds = new Set<string>()
const acceptedProposals = new Set<number>()
let replays = 0
const files = readdirSync(resolve(root, 'accepted')).sort()
const gatePairIds = []
for (const file of files) {
  const bundle = read(`accepted/${file}`) as {
    pair: Pair; recipe: unknown; replayFile: string; replayContentDigest: string
    validation: { status: string; certificate: { feasible: [number[], number[]]; reducedDigests: string[] } }
  }
  const { pair, validation } = bundle
  assert.equal(validation.status, 'HEADLESS_VALIDATED')
  assert.ok(!acceptedProposals.has(pair.proposal))
  acceptedProposals.add(pair.proposal)
  for (const id of pair.worldIds) {
    assert.ok(!worldIds.has(id), id)
    worldIds.add(id)
  }
  if (groups.has(pair.group)) assert.equal(groups.get(pair.group), pair.split)
  groups.set(pair.group, pair.split)
  const proof = validation.certificate
  assert.equal(proof.reducedDigests[0], proof.reducedDigests[1])
  assert.ok(proof.feasible[0].every(t => !proof.feasible[1].includes(t)))
  if (pair.context.template === 'gate') gatePairIds.push(pair.pairId)
  const stored = JSON.parse(gunzipSync(readFileSync(resolve(root, bundle.replayFile))).toString('utf8')) as
    Record<'oracle' | 'witness' | 'fullWitness', ReturnType<typeof runsAt>>[]
  assert.equal(digest(stored), bundle.replayContentDigest)
  for (const [i, member] of (['a', 'b'] as const).entries()) {
    const spec = compileManifest(bundle, member)
    for (const [name, sensor] of [['oracle', 'partial'], ['witness', 'partial'], ['fullWitness', 'full']] as const) {
      const fixture = stored[i][name]
      const episode = createEpisode(spec, sensor satisfies Sensor)
      assert.deepEqual(episode.agent.observe(), fixture.history.packets[0])
      for (const command of fixture.history.steps) {
        assert.deepEqual(episode.agent.execute(command.action), command)
      }
      assert.equal(episode.agent.observe().outcome, 'success')
      assert.deepEqual(episode.inspect(), fixture.trace)
      replays++
    }
  }
}
assert.equal(acceptedProposals.size, summary.acceptedPairs)
assert.equal(acceptedProposals.size + rejections.length, proposals.length)
for (const row of rejections) assert.ok(!acceptedProposals.has(row.proposal))
const vision = read('visual-report.json')
const plan = read('visual-plan.json')
const planBytes = readFileSync(resolve(root, 'visual-plan.json'))
assert.equal(vision.planSha256, createHash('sha256').update(planBytes).digest('hex'))
assert.equal(vision.evidenceInputDigest, digest(plan.plans))
assert.deepEqual(vision.pairs.map((entry: {pairId: string}) => entry.pairId).sort(), gatePairIds.sort())
for (const row of vision.pairs) {
  const expected = plan.plans.find((entry: {pairId: string}) => entry.pairId === row.pairId)
  assert.deepEqual(row.observations.map((o: {tick: number}) => o.tick), expected.members[0].map((o: {tick: number}) => o.tick))
  if (row.status === 'VISUAL_VALIDATED') {
    assert.deepEqual(row.reasons, [])
    assert.ok(row.renderedHistoryDifference)
    assert.ok(row.hiddenFrames > 0)
    assert.ok(row.sightlines.every((s: { clearCenter: boolean; shieldedAll: boolean; clearProbes: number; bladeProbes: number }) =>
      s.clearCenter && s.shieldedAll && s.clearProbes === s.bladeProbes))
    for (const frame of row.observations.filter((o: {hidden: boolean}) => o.hidden)) {
      assert.equal(new Set([...frame.limited, ...frame.forced]).size, 1)
    }
  }
}
assert.equal(vision.eligibility.HEADLESS_VALIDATED + vision.eligibility.VISUAL_VALIDATED, worldIds.size)
console.log(JSON.stringify({ status: 'passed', proposals: proposals.length, acceptedWorlds: worldIds.size,
  independentlyReplayed: replays, browserCertificates: vision.pairs.length, eligibility: vision.eligibility }))
