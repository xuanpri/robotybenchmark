import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gateCases, gateVisualCase, patrolCases, patrolVisualCase } from '../fixtures/cases'
import { nativeGate, nativePatrol } from '../fixtures/native'
import { SimulationClock } from '../src/clock'
import { compileScenario, parseRecipe } from '../src/compiler'
import { gateRecipe, patrolRecipe } from '../src/registry'
import { createEpisode } from '../src/runner'
import { solve as solveBlind, initial as initialBlind } from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { solve as solveCalibration, initial as initialCalibration } from '../../MultiRobotStealthArena/src/discrete/environment'

type GateTraceStep = { accepted: boolean; samples: object[]; check: ReturnType<ReturnType<typeof nativeGate>['sim']['observe']>; render: object }
type PatrolTraceStep = { check: ReturnType<ReturnType<typeof nativePatrol>['read']>; state: object }
type Recorded<Step> = {
  version: number
  sources: Record<string, string>
  traces: { id: string; initial: object; steps: Step[]; legacyTrace: object }[]
}
function loadGolden<Step>(name: string): Recorded<Step> {
  return JSON.parse(readFileSync(new URL(`../evidence/${name}.golden.json`, import.meta.url), 'utf8'))
}
const gateGolden = loadGolden<GateTraceStep>('gate')
const patrolGolden = loadGolden<PatrolTraceStep>('patrol')

test('goldens are complete and their direct legacy sources match', () => {
  for (const [golden, cases] of [[gateGolden, gateCases], [patrolGolden, patrolCases]] as const) {
    assert.equal(golden.version, 1)
    assert.deepEqual(golden.traces.map(trace => trace.id), cases.map(fixture => fixture.id))
    for (const [path, expected] of Object.entries(golden.sources)) {
      const source = readFileSync(new URL(path, import.meta.url))
      assert.equal(createHash('sha256').update(source).digest('hex'), expected, path)
    }
  }
})

test('standalone replay requests match the shared headless and browser cases', () => {
  const requests = {
    gate: { recipe: gateRecipe(gateVisualCase.id, gateVisualCase.preset), sensor: 'partial', actions: gateVisualCase.actions },
    patrol: { recipe: patrolRecipe(patrolVisualCase.id, patrolVisualCase.phase), sensor: 'partial', actions: patrolVisualCase.actions },
  }
  for (const [name, request] of Object.entries(requests)) {
    const data = readFileSync(new URL(`../fixtures/${name}.replay.json`, import.meta.url), 'utf8')
    assert.deepEqual(parseRecipe(data), request)
  }
})

for (const [index, fixture] of gateCases.entries()) {
  test(`golden ${fixture.id}`, () => {
    const reference = gateGolden.traces[index]
    const { sim, step } = nativeGate(fixture)
    const episode = createEpisode(compileScenario(gateRecipe(fixture.id, fixture.preset, fixture.options)), 'partial')
    assert.deepEqual(episode.agent.observe().observation, reference.initial)
    assert.deepEqual(sim.observe(), reference.initial)
    assert.equal(episode.agent.observe().deadlineTick, sim.observe().rules.deadlineMs)
    for (const [i, action] of fixture.actions.entries()) {
      const startTick = sim.timeMs
      const expected = reference.steps[i]
      assert.deepEqual(step(action), { accepted: expected.accepted, samples: expected.samples })
      const result = episode.executeAt(action, startTick)
      assert.equal(result.startTick, startTick)
      assert.equal(result.endTick, expected.check.timeMs)
      assert.equal(result.packet.timeUs, expected.check.timeMs * 1000)
      assert.equal(result.accepted, expected.accepted)
      assert.deepEqual(sim.observe(), expected.check)
      assert.deepEqual(result.packet.observation, expected.check)
      assert.deepEqual(result.samples, expected.samples)
      const view = episode.captureView()
      assert.equal(view.kind, 'gate')
      if (view.kind === 'gate') assert.deepEqual(view.scene, expected.render)
      assert.deepEqual(episode.inspect().state, sim.snapshot('debug'))
    }
    const last = episode.inspect()
    assert.deepEqual(last.legacyTrace, reference.legacyTrace)
    assert.deepEqual({ public: sim.agentLog(), researcher: sim.researcherLog() }, reference.legacyTrace)
    const truth = sim.snapshot('debug')
    const milestones = last.journal.flatMap(entry => entry.events).filter(event => event.kind === 'milestone')
    assert.deepEqual(milestones, truth.gateAudit ?
      [{ tick: truth.gateAudit.timeMs, kind: 'milestone', name: 'gate_audit' }] : [])
    const events = last.journal.at(-1)!.events
    const terminal = events.find(event => event.kind !== 'milestone')
    const outcome = truth.result!.toLowerCase()
    assert.equal(last.current.outcome, outcome)
    assert.deepEqual(terminal, { tick: truth.timeMs, kind: outcome === 'collision' ? 'physical_failure' : outcome, name: outcome })
  })
}

for (const [index, fixture] of patrolCases.entries()) {
  test(`golden ${fixture.id}`, () => {
    const reference = patrolGolden.traces[index]
    const native = nativePatrol(fixture)
    const episode = createEpisode(compileScenario(patrolRecipe(fixture.id, fixture.phase, fixture)), fixture.sensor)
    assert.deepEqual(episode.agent.observe().observation, reference.initial)
    assert.deepEqual(native.read(), reference.initial)
    assert.equal(episode.agent.observe().deadlineTick, 30)
    for (const [i, action] of fixture.actions.entries()) {
      const result = episode.agent.execute(action)
      native.step(action)
      const expected = reference.steps[i]
      assert.equal(result.endTick - result.startTick, 1)
      assert.equal(result.endTick, expected.check.tick)
      assert.equal(result.packet.timeUs, expected.check.tick * 100000)
      assert.deepEqual(native.read(), expected.check)
      assert.deepEqual(result.packet.observation, expected.check)
      assert.deepEqual(episode.inspect().state, expected.state)
    }
    const last = episode.inspect()
    assert.deepEqual(last.legacyTrace, reference.legacyTrace)
    const { tick, outcome } = native.state
    assert.equal(last.current.outcome, outcome)
    assert.deepEqual(last.journal.at(-1)?.events, outcome === 'running' ? [] : [{
      tick, kind: outcome === 'success' || outcome === 'timeout' ? outcome : 'physical_failure', name: outcome,
    }])
  })
}

test('native oracle schedules replay through the runner at every valid patrol phase', () => {
  for (const variant of ['blind', 'calibration'] as const) {
    const base = variant === 'calibration'
    for (let phase = 0; phase < (base ? 14 : 8); phase++) {
      const actions = base ? solveCalibration(initialCalibration(phase)) : solveBlind(initialBlind(phase))
      assert.ok(actions, `${variant} ${phase}`)
      const episode = createEpisode(compileScenario(patrolRecipe('oracle-check', phase, { variant })), base ? 'full' : 'partial')
      for (const action of actions) episode.agent.execute({ id: action.toLowerCase() })
      assert.equal(episode.agent.observe().tick, actions.length)
      assert.equal(episode.agent.observe().outcome, 'success')
    }
  }
})

test('clock stays integral, bounded and monotonic', () => {
  assert.throws(() => new SimulationClock(1000, Number.MAX_SAFE_INTEGER))
  const clock = new SimulationClock(1000, 10)
  assert.equal(clock.now, 0)
  clock.commit(4)
  assert.equal(clock.endFor(Number.MAX_SAFE_INTEGER), 10)
  assert.throws(() => clock.commit(4))
  assert.throws(() => clock.commit(3))
  assert.throws(() => clock.commit(4.5))
  assert.throws(() => clock.commit(11))
})

test('compiler applies published envelope and rejects invalid or unsupported bindings', () => {
  const recipe = gateRecipe('compile-test', 'world-a')
  assert.equal(compileScenario(parseRecipe(JSON.stringify(recipe))).deadlineTick, 45000)
  assert.throws(() => parseRecipe('{"id": "one", "i\\u0064": "two"}'), /Duplicate/)
  assert.throws(() => parseRecipe('{"a":[{"k":1,"k":2}]}'), /Duplicate/)
  assert.throws(() => parseRecipe('{"id":"one",}'), SyntaxError)
  assert.throws(() => compileScenario({ ...recipe, extra: 1 }), /schema/)
  assert.throws(() => compileScenario({ ...recipe, backend: { type: 'missing@1', parameters: {} } }), /Unregistered/)
  assert.throws(() => compileScenario({ ...recipe, clock: { ...recipe.clock, deadline_tick: 80 } }), /clock/)
  const badAction = structuredClone(recipe)
  badAction.actions[0].duration_ticks = 2
  assert.throws(() => compileScenario(badAction), /actions/)
  const badDynamics = structuredClone(recipe)
  badDynamics.dynamics[0].parameters.unrecognized = true
  assert.throws(() => compileScenario(badDynamics), /dynamics/)
  const illustrative = JSON.parse(readFileSync(new URL('../../benchmark-design/gate.example.json', import.meta.url), 'utf8'))
  assert.throws(() => compileScenario(illustrative), /Only legacy replay/)
  const noPair = structuredClone(illustrative)
  delete noPair.pairing
  assert.throws(() => compileScenario(noPair), /schema/)
  const noObservation = structuredClone(illustrative)
  noObservation.observation.duration_ticks = 0
  assert.throws(() => compileScenario(noObservation), /schema/)
})

test('compiler resolves explicit paired phases and validates both before execution', () => {
  const phasePath = '/dynamics/0/parameters/phaseMs'
  const recipe = {
    ...gateRecipe('phase-twins', 'world-a'),
    pairing: {
      kind: 'history_contrast', vary: [phasePath],
      members: [{ id: 'a', replace: { [phasePath]: 0 } }, { id: 'b', replace: { [phasePath]: 4100 } }],
      match_projection: { type: 'latest_public_plus_live@1', parameters: {} },
    },
  }
  assert.throws(() => compileScenario(recipe), /Select a registered member/)
  const a = createEpisode(compileScenario(recipe, 'a'), 'partial')
  const b = createEpisode(compileScenario(recipe, 'b'), 'partial')
  assert.notDeepEqual(a.agent.observe(), b.agent.observe())
  a.agent.execute({ id: 'wait', durationTicks: 2800 })
  b.agent.execute({ id: 'wait', durationTicks: 2800 })
  assert.deepEqual(a.agent.observe(), b.agent.observe())
  const bad = structuredClone(recipe)
  bad.pairing.members[1].replace[phasePath] = 99000
  assert.throws(() => compileScenario(bad, 'a'), /phase/)
})

test('agent surface, views and inspection cannot be used to mutate clock, history or truth', () => {
  const episode = createEpisode(compileScenario(patrolRecipe('read-only', 0)), 'partial')
  const { agent } = episode
  assert.deepEqual(Object.keys(agent).sort(), ['actions', 'execute', 'observe'])
  assert.throws(() => episode.executeAt({ id: 'right' }, 1), /Stale/)
  assert.throws(() => agent.execute({ id: 'right', durationTicks: 2 }), /duration/)
  assert.throws(() => agent.execute({ id: 'right', durationTicks: null as unknown as number }), /duration/)
  assert.throws(() => agent.execute({ id: 'peek' }), /Unknown action/)
  const result = agent.execute({ id: 'right' })
  const before = episode.inspect()
  const view = episode.captureView()
  assert.equal(view.kind, 'patrol')
  if (view.kind === 'patrol') {
    assert.equal(view.robot, null)
    view.player[0] = -1
    view.walls.length = 0
  }
  assert.doesNotMatch(JSON.stringify(result), /pauseRemaining|phase|legacyTrace/)
  result.packet.tick = 100
  agent.actions()[0].id = 'modified'
  agent.observe()
  episode.captureView()
  episode.inspect()
  assert.deepEqual(episode.inspect(), before)
  assert.equal(agent.actions()[0].id, 'wait')
})

test('full gate exposes only a present sighting, with matched dynamics and terminal timing', () => {
  const spec = compileScenario(gateRecipe('sensor-twins', 'world-a'))
  const limited = createEpisode(spec, 'partial')
  const full = createEpisode(spec, 'full')
  const wait = { id: 'wait', durationTicks: 2800 }
  const partialSamples = limited.agent.execute(wait).samples as { timeMs: number; gate: unknown }[]
  const fullSamples = full.agent.execute(wait).samples as { timeMs: number; gate: unknown }[]
  assert.deepEqual(fullSamples.map(sample => sample.timeMs), partialSamples.map(sample => sample.timeMs))
  assert.equal(partialSamples.at(-1)?.gate, 'HIDDEN')
  assert.notEqual(fullSamples.at(-1)?.gate, 'HIDDEN')
  assert.equal((limited.agent.observe().observation as { gate: unknown }).gate, 'HIDDEN')
  assert.notEqual((full.agent.observe().observation as { gate: unknown }).gate, 'HIDDEN')
  assert.doesNotMatch(JSON.stringify(full.agent.observe()), /phaseMs|gateAudit|gatePhaseOffsetMs|arriveDAtMs/)
  for (const episode of [limited, full]) {
    episode.agent.execute({ id: 'depart' })
    assert.throws(() => episode.agent.execute({ id: 'wait' }), /terminal/)
  }
  assert.deepEqual(full.inspect().legacyTrace, limited.inspect().legacyTrace)
})
