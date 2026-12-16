import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Action, Config, Patrol, Point } from '../src/sim/config'
import { distance } from '../src/sim/geometry'
import { oracle } from '../src/sim/oracle'
import { Circuit } from '../src/sim/patrol'
import { DT, Physics, type State } from '../src/sim/world'
import { LearningWorld } from '../src/learning/protocol'

const source = 'results/scene-variants/guarded-simple-d-v1/D/config.json'
const root = 'results/scene-variants/guarded-d-long-window-v1/D'
const baseline = JSON.parse(readFileSync(source, 'utf8')) as Config
const addedEastPause = 3
const phaseOffsets = [0, .29, .63]
const [r1, r2] = baseline.patrols
assert.equal(baseline.robotCount, 2)
assert.equal(baseline.phaseJitter, 0)
assert(r1.nodes.length === 2 && r1.nodes[0][0] < r1.nodes[1][0])
assert.equal(r1.periodSeconds, undefined)
const travel = distance(r1.nodes[0], r1.nodes[1]) / r1.speed
const leg = travel + r1.pause + r1.turn
const oldPeriod = new Circuit(r1, 0).period
const newPeriod = oldPeriod + addedEastPause

function matchedFirstPhase(oldPhase: number) {
  const time = oldPhase * oldPeriod
  if (time >= leg) return (time - leg) / newPeriod
  // Reversing the node order makes the east endpoint the final dwell.
  // Starts already turning at that endpoint must be placed after the added dwell.
  const extra = time >= travel + r1.pause ? addedEastPause : 0
  return (leg + time + extra) / newPeriod
}

const extended: Patrol = { ...r1, nodes: [...r1.nodes].reverse(), phase: matchedFirstPhase(r1.phase), periodSeconds: newPeriod }
const config = { ...baseline, patrols: [extended, r2] }
const pairedPhases = phaseOffsets.map(phaseOffset => ({ phaseOffset, patrolPhases: [
  matchedFirstPhase((r1.phase + phaseOffset) % 1), (r2.phase + phaseOffset) % 1,
] }))

// Fixed, legal crossing from spawn to the safe observation point for gate 2.
// This is an offline measuring route and is never sent to the model.
const gateProbe = Array<Action>(24).fill('MOVE_EAST')
const stagingProbe = [...gateProbe, ...Array<Action>(12).fill('MOVE_SOUTH'), ...Array<Action>(16).fill('MOVE_EAST')]
function probe(physics: Physics, clock: number, route: Action[], target: Point) {
  let state: State = { ...physics.initial(), clock }
  for (const action of route) {
    if (state.outcome !== 'active') return false
    state = physics.advance(state, action)
  }
  return state.outcome === 'active' && distance(state.player, target) < 1e-6
}

function measure(rule: Patrol, route: Action[], target: Point) {
  const physics = new Physics({ ...baseline, robotCount: 1, patrols: [{ ...rule, phase: 0 }] }, 1, true)
  const count = Math.round(physics.loops[0].period / DT)
  const safe = Array.from({ length: count }, (_, clock) => probe(physics, clock, route, target))
  let longest = 0, length = 0
  for (const success of [...safe, ...safe]) {
    length = success ? length + 1 : 0
    longest = Math.max(longest, length)
  }
  return { cycleSeconds: physics.loops[0].period, samplingSeconds: DT, testedDepartures: count,
    safeDepartureFraction: safe.filter(Boolean).length / count, longestWindowSeconds: Math.min(count, longest) * DT }
}

const window = {
  gate: { before: measure(r1, gateProbe, [8, 8]), after: measure(extended, gateProbe, [8, 8]) },
  staging: { before: measure(r1, stagingProbe, [12, 11]), after: measure(extended, stagingProbe, [12, 11]) },
}
assert(window.gate.after.longestWindowSeconds > window.gate.before.longestWindowSeconds + 2, JSON.stringify(window))
assert(window.staging.after.longestWindowSeconds > window.staging.before.longestWindowSeconds + 1.5)

const evidence = pairedPhases.map(({ phaseOffset, patrolPhases }) => {
  const original = { ...baseline, patrols: baseline.patrols.map(patrol => ({ ...patrol, phase: (patrol.phase + phaseOffset) % 1 })) }
  const revised = { ...config, patrols: config.patrols.map((patrol, index) => ({ ...patrol, phase: patrolPhases[index] })) }
  const before = new Physics(original, 1).robots(0)
  const after = new Physics(revised, 1).robots(0)
  for (const [index, robot] of after.entries()) {
    assert(distance(before[index].position, robot.position) < 1e-8)
    assert(Math.abs(before[index].heading - robot.heading) < 1e-8)
    assert.equal(before[index].speed, robot.speed)
  }
  assert.deepEqual(original.patrols[1], revised.patrols[1])
  const route = oracle(1, revised, 250_000)
  const world = new LearningWorld()
  world.reset(1, revised)
  for (let i = 0; i < route.actions.length; i += 2) {
    assert(route.actions[i + 1] === undefined || route.actions[i] === route.actions[i + 1])
    world.step({ action: route.actions[i], duration: .2 })
  }
  assert.equal(world.observe().outcome, 'escaped')
  return { phaseOffset, initialRobots: after.map(({ id, position, heading, speed }) => ({ id, position, heading, speed })),
    oracleSeconds: world.observe().time, oracleActions: route.actions }
})

mkdirSync(root, { recursive: true })
for (const [name, value] of Object.entries({ config, 'paired-phases': pairedPhases,
  validation: { source, addedEastPause, originalEastPause: r1.pause, extendedEastPause: r1.pause + addedEastPause,
    window, probeRoute: { eastSeconds: 2.4, southSeconds: 1.2, finalEastSeconds: 1.6, target: [12, 11] }, evidence } })) {
  writeFileSync(join(root, name + '.json'), JSON.stringify(value, null, 2) + '\n')
}
console.log(JSON.stringify({ window, oracleSeconds: evidence.map(row => row.oracleSeconds) }, null, 2))
