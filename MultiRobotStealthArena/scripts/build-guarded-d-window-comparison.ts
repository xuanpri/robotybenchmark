import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Config, Point } from '../src/sim/config'
import { distance } from '../src/sim/geometry'
import { oracle } from '../src/sim/oracle'
import { Circuit } from '../src/sim/patrol'
import type { Frame } from '../src/sim/session'
import { DT, Physics, TICK, type State } from '../src/sim/world'
import { LearningWorld } from '../src/learning/protocol'
import type { Replay } from '../src/video/replay'

const root = 'results/scene-variants'
const originalPath = join(root, 'guarded-simple-d-v1', 'D', 'config.json')
const firstPath = join(root, 'guarded-d-long-window-v1', 'D', 'config.json')
const bothRoot = join(root, 'guarded-d-both-windows-v1', 'D')
const comparisonRoot = join(root, 'guarded-d-window-comparison')
const addedPause = 3
const duration = 14
const fps = 10
const seed = 1
const gate2Lookout: Point = [12, 11]
const gate2Clear: Point = [18, 11]

function read<T>(path: string): T { return JSON.parse(readFileSync(path, 'utf8')) }
function save(path: string, value: unknown) { writeFileSync(path, JSON.stringify(value, null, 2) + '\n') }
type PairedPhase = { phaseOffset: number; patrolPhases: number[] }

const original = read<Config>(originalPath)
const first = read<Config>(firstPath)
const phases = read<PairedPhase[]>(join(root, 'guarded-d-long-window-v1', 'D', 'paired-phases.json'))
const [r1, r2] = first.patrols
assert.equal(first.robotCount, 2)
assert.equal(first.phaseJitter, 0)
assert.deepEqual(first.room, original.room)
assert.deepEqual(r2, original.patrols[1])
assert(r2.nodes.length === 2 && r2.nodes[0][0] < r2.nodes[1][0])
assert.equal(r2.periodSeconds, undefined)
const travel = distance(r2.nodes[0], r2.nodes[1]) / r2.speed
const leg = travel + r2.pause + r2.turn
const oldPeriod = new Circuit(r2, 0).period
const newPeriod = oldPeriod + addedPause

function matchedPhase(oldPhase: number) {
  const time = oldPhase * oldPeriod
  if (time >= leg) return (time - leg) / newPeriod
  // Reversing the track puts the east-facing dwell at the end of the cycle.
  const pastDwell = time >= travel + r2.pause
  return (leg + time + (pastDwell ? addedPause : 0)) / newPeriod
}

const extended = { ...r2, nodes: [...r2.nodes].reverse(), phase: matchedPhase(r2.phase), periodSeconds: newPeriod }
const both = { ...first, patrols: [r1, extended] }
const pairedPhases = phases.map(({ phaseOffset, patrolPhases: [firstPhase, secondPhase] }) =>
  ({ phaseOffset, patrolPhases: [firstPhase, matchedPhase(secondPhase)] }))

function withPhases(config: Config, { patrolPhases }: PairedPhase): Config {
  return { ...config, patrols: config.patrols.map((patrol, index) => ({ ...patrol, phase: patrolPhases[index] })) }
}

// The fixed test walks east from the middle observation point until the player
// clears the second divider. R1 cannot see or touch any point on this segment.
const maxR1X = Math.max(...r1.nodes.map(([x]) => x))
const minR1Distance = Math.hypot(gate2Lookout[0] - maxR1X, gate2Lookout[1] - r1.nodes[0][1])
assert(minR1Distance > Math.max(first.visionRange, first.robotRadius + first.playerRadius))
const crossingTicks = Math.round(distance(gate2Lookout, gate2Clear) / (first.playerSpeed * TICK))

function measureSecondGate(config: Config) {
  const patrol = { ...config.patrols[1], phase: 0 }
  const physics = new Physics({ ...config, room: { ...config.room, spawn: gate2Lookout }, robotCount: 1, patrols: [patrol] }, seed, true)
  const samples = Math.round(physics.loops[0].period / DT)
  const initial = physics.initial()
  assert.equal(initial.outcome, 'active')
  const safe = Array.from({ length: samples }, (_, clock) => {
    let state: State = { ...initial, clock }
    for (let tick = 0; tick < crossingTicks && state.outcome === 'active'; tick++) state = physics.advance(state, 'MOVE_EAST')
    return state.outcome === 'active' && distance(state.player, gate2Clear) < 1e-6
  })
  let longest = 0, stretch = 0
  for (const canCross of [...safe, ...safe]) {
    stretch = canCross ? stretch + 1 : 0
    longest = Math.max(longest, stretch)
  }
  return { periodSeconds: physics.loops[0].period, longestWindowSeconds: Math.min(samples, longest) * DT,
    sampledDepartures: samples, safeDepartures: safe.filter(Boolean).length }
}

const before = measureSecondGate(first)
const after = measureSecondGate(both)
assert(after.longestWindowSeconds > before.longestWindowSeconds + 2, JSON.stringify({ before, after }))

const oracleRuns = pairedPhases.map((phase, index) => {
  const old = withPhases(first, phases[index])
  const revised = withPhases(both, phase)
  const oldPhysics = new Physics(old, seed)
  const newPhysics = new Physics(revised, seed)
  assert.deepEqual(old.patrols[0], revised.patrols[0])
  for (const [i, robot] of oldPhysics.robots(0).entries()) {
    const match = newPhysics.robots(0)[i]
    assert(distance(robot.position, match.position) < 1e-8)
    assert(Math.abs(robot.heading - match.heading) < 1e-8 && robot.speed === match.speed)
  }
  const route = oracle(seed, revised, 250_000)
  const world = new LearningWorld()
  world.reset(seed, revised)
  for (let i = 0; i < route.actions.length; i += 2) {
    const action = route.actions[i]
    assert(route.actions[i + 1] === undefined || action === route.actions[i + 1])
    world.step({ action, duration: .2 })
  }
  assert.equal(world.observe().outcome, 'escaped')
  return { phaseOffset: phase.phaseOffset, seconds: world.observe().time, actions: route.actions }
})

mkdirSync(bothRoot, { recursive: true })
save(join(bothRoot, 'config.json'), both)
save(join(bothRoot, 'paired-phases.json'), pairedPhases)
save(join(bothRoot, 'validation.json'), { source: firstPath, addedPause, eastDwell: { before: r2.pause, after: r2.pause + addedPause },
  secondGate: { from: gate2Lookout, to: gate2Clear, departureSampleSeconds: DT, before, after }, oracleRuns })

const versions = [
  { id: '1', folder: 'original', title: 'Original | R1 0.40 s / R2 0.65 s', config: original, source: originalPath },
  { id: '2', folder: 'gate-1', title: 'Gate 1 extended | R1 3.40 s / R2 0.65 s', config: first, source: firstPath },
  { id: '3', folder: 'both-gates', title: 'Both extended | R1 3.40 s / R2 3.65 s', config: both, source: join(bothRoot, 'config.json') },
]
for (const { id, folder, title, config } of versions) {
  const physics = new Physics(config, seed)
  const frames = Array.from({ length: duration * fps + 1 }, (_, index) => {
    const time = index / fps
    const robots = physics.robots(Math.round(time / DT)).map(({ id, position, heading }) => ({ id, position, heading }))
    const frame: Frame = { time, player: config.room.spawn, heading: 0, outcome: 'active', robots }
    return { full: frame, limited: frame }
  })
  const replay: Replay = { version: 1, agent: 'Scene survey', demo: true, attempts: [{
    id, stage: title, attempt: 1, seed, config, hp: 100, after: 100, result: 'active', frames,
    decisions: [{ action: 'PATROL MOTION', start: 0, end: duration, latency: 0 }],
  }] }
  const out = join(comparisonRoot, folder)
  mkdirSync(out, { recursive: true })
  save(join(out, 'replay.json'), replay)
}
save(join(comparisonRoot, 'manifest.json'), { duration, fps, seed, renderer: 'Three.js Scene survey',
  playerRendered: false, versions: versions.map(({ id, folder, title, source }) => ({ id, folder, title, source })) })
console.log(JSON.stringify({ before, after, oracleSeconds: oracleRuns.map(run => run.seconds) }, null, 2))
