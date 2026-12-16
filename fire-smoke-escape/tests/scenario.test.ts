import { describe, expect, it } from 'vitest'
import { key, offset, same, templates, tileAt, type Layout } from '../src/layout'
import { agentRequest, episodeMetrics, parseDecision, runEpisode, telemetry } from '../src/protocol'
import { auditScenario, createCanonical, createExpanded, createFire2, createFire3, createFire4, createFire5, createScenario, createVentilated } from '../src/scenario'
import { planEscape, playActions } from '../src/solver'
import { contourSegments, fieldDetail, sampleSmokeField } from '../src/smoke-contours'
import { actions, arrivalAt, burningAt, initialState, smokeAt, step, type State } from '../src/simulator'
import { fire5OpeningStep } from '../src/fire5-layout'
import { ventilatedFields } from '../src/ventilation'

const frames = { firstPerson: 'data:image/png;base64,QQ==', floorplan: 'data:image/png;base64,Qg==' }

describe('fire and smoke', () => {
  it('ignites the source alone, honors walls and adds the door delay before propagation', () => {
    const world = createCanonical()
    const source = world.layout.rooms.find(room => room.id === world.sourceRoom)!.anchor
    const first = offset(source, [-1, 0])
    const second = offset(source, [-2, 0])
    const wall = offset(source, [0, -1])
    expect(burningAt(world, 0)).toEqual([source])
    expect(tileAt(world.layout, first)).toBe('DOOR')
    expect(arrivalAt(world, first)).toBe(4)
    expect(arrivalAt(world, second)).toBe(6)
    expect(burningAt(world, 3)).not.toContainEqual(first)
    expect(burningAt(world, 4)).toContainEqual(first)
    expect(burningAt(world, 5)).not.toContainEqual(second)
    expect(tileAt(world.layout, wall)).toBe('WALL')
    expect(arrivalAt(world, wall)).toBe(Infinity)
    expect(burningAt(world, 100)).not.toContainEqual(wall)
    expect(world.smokeDistance.get(key(first))).toBe(3)
  })

  it('increases with time where above zero, falls over distance, and is identifiable after three moves', () => {
    for (const index of templates.keys()) {
      const world = createCanonical(index)
      const origin = world.layout.rooms.find(room => room.id === world.sourceRoom)!.anchor
      const samples = [0, 1, 2, 3].map(time => smokeAt(world, world.layout.spawn, time))
      for (let i = 1; i < samples.length; i++) expect(samples[i]).toBeGreaterThan(samples[i - 1])
      expect(smokeAt(world, origin, 0)).toBeGreaterThan(smokeAt(world, world.choke, 0))
      expect(smokeAt(world, world.choke, 0)).toBeGreaterThan(smokeAt(world, world.layout.spawn, 0))
      expect(auditScenario(world).fits).toMatchObject([{ room: world.sourceRoom, rate: world.rules.spreadInterval }])
    }
  })

  it('fails in a smoke-filled cell before it catches fire, including when a turn consumes the last safe step', () => {
    const world = createCanonical()
    const { oracle } = auditScenario(world)
    const corner = playActions(world, oracle.actions.slice(0, 9))
    const waiting = step(world, corner, 'WAIT')
    const failed = step(world, waiting, 'TURN_LEFT')
    expect(waiting).toMatchObject({ position: [7, 10], step: 10, smokePpm: 350, outcome: 'running' })
    expect(failed).toMatchObject({ position: [7, 10], step: 11, smokePpm: 365, outcome: 'smoke_over_limit' })
    expect(arrivalAt(world, failed.position)).toBe(12)
    expect(episodeMetrics(world, failed).failure_reason).toBe('smoke_over_limit')
    expect(planEscape(world, true, undefined, failed)).toBeUndefined()
  })

  it('accepts the exact smoke limit and rejects an over-limit exit arrival', () => {
    const world = createCanonical()
    const spawn = world.layout.spawn
    const next = offset(spawn, [1, 0])
    const grid = world.layout.grid.map(row => [...row])
    const [oldExitX, oldExitZ] = world.layout.exits.EXIT_A
    grid[oldExitZ][oldExitX] = 'FLOOR'
    grid[next[1]][next[0]] = 'EXIT_A'
    const layout: Layout = { ...world.layout, grid, exits: { ...world.layout.exits, EXIT_A: next } }
    const exact = { ...world, layout, rules: { ...world.rules, smokeLimitPpm: 215 } }
    const beyond = { ...exact, rules: { ...exact.rules, smokeLimitPpm: 214 } }
    expect(step(exact, initialState(exact), 'MOVE_FORWARD').outcome).toBe('escaped')
    expect(step(beyond, initialState(beyond), 'MOVE_FORWARD').outcome).toBe('smoke_over_limit')
    expect(planEscape(beyond, true, ['EXIT_A'])).toBeUndefined()
  })
})

describe('egress calibration', () => {
  it('keeps both Fire5 choices visually symmetric on the smoke map until the escape routes are committed', () => {
    const west = createFire5('A')
    const east = createFire5('B')
    const start = [initialState(west), initialState(east)] as const
    let poses = [start] as (readonly [State, State])[]
    for (let tick = 1; tick <= fire5OpeningStep; tick++) {
      const next = new Map<string, readonly [State, State]>()
      for (const [inWest, inEast] of poses) {
        for (const action of actions) {
          const a = step(west, inWest, action)
          const b = step(east, inEast, action)
          expect(a.position).toEqual(b.position)
          if (tick < fire5OpeningStep) expect([a.smokePpm, a.outcome]).toEqual([b.smokePpm, b.outcome])
          if (a.outcome === 'running' && b.outcome === 'running') next.set(`${key(a.position)}:${a.heading}`, [a, b])
        }
      }
      poses = [...next.values()]
    }
    expect(poses.length).toBeGreaterThan(0)
    const viable = poses.map(([a, b]) => [Boolean(planEscape(west, true, undefined, a)), Boolean(planEscape(east, true, undefined, b))])
    expect(viable.some(([a, b]) => a && b)).toBe(false)
    expect(viable.some(([a]) => a)).toBe(true)
    expect(viable.some(([, b]) => b)).toBe(true)

    for (const [world, safeExit, hazardousExit] of [[west, 'EXIT_B', 'EXIT_A'], [east, 'EXIT_A', 'EXIT_B']] as const) {
      const safe = planEscape(world)!
      expect(safe.arrival).toBe(10)
      expect(playActions(world, safe.actions)).toMatchObject({ outcome: 'escaped', position: world.layout.exits[safeExit] })
      const wrong = planEscape(world, false, [hazardousExit])!
      expect(playActions(world, wrong.actions)).toMatchObject({ outcome: 'smoke_over_limit', step: 8 })
      expect(smokeAt(world, world.layout.exits[safeExit], 15)).toBe(360)
      expect(smokeAt(world, world.layout.exits[safeExit], 16)).toBe(370)
    }
  })

  it('keeps Fire4 start smoke identical but swaps the viable exit behind the bend', () => {
    const west = createFire4('A')
    const east = createFire4('B')
    expect(initialState(west)).toEqual(initialState(east))
    expect(auditScenario(west).oracle.actions[0]).toBe('TURN_RIGHT')
    expect(auditScenario(east).oracle.actions[0]).toBe('TURN_LEFT')
    for (const [world, wrongTurn, safeExit, expectedSource] of [
      [west, 'TURN_LEFT', 'EXIT_B', [2, 2]], [east, 'TURN_RIGHT', 'EXIT_A', [8, 2]],
    ] as const) {
      expect(burningAt(world, 0)).toEqual([expectedSource])
      const audit = auditScenario(world)
      expect(audit.oracle.arrival).toBe(8)
      expect(audit.oracleState.position).toEqual(world.layout.exits[safeExit])
      const probe = playActions(world, [wrongTurn, 'MOVE_FORWARD'])
      expect(probe.smokePpm).toBe(10)
      const recovered = planEscape(world, true, [safeExit], probe)!
      expect(playActions(world, [wrongTurn, 'MOVE_FORWARD', ...recovered.actions]).outcome).toBe('escaped')
    }
  })

  it('lets Fire3 escape with one right turn and five forward actions', () => {
    const world = createFire3()
    const { oracle, oracleState, shortestState } = auditScenario(world)
    expect(burningAt(world, 0)).toEqual([[3, 3]])
    expect(world.layout.doors).toHaveLength(0)
    expect(oracle.actions).toEqual(['TURN_RIGHT', ...Array(5).fill('MOVE_FORWARD')])
    expect(oracleState.position).toEqual(world.layout.exits.EXIT_B)
    expect(oracleState.outcome).toBe('escaped')
    expect(shortestState).toMatchObject({ outcome: 'burned', step: 2 })
    expect(playActions(world, ['WAIT', 'WAIT', 'WAIT', ...oracle.actions]).outcome).toBe('escaped')
  })

  it('gives Fire2 a shorter B route and room for three extra waits while retaining a dangerous A shortcut', () => {
    const world = createFire2()
    const audit = auditScenario(world)
    expect(world.layout.id).toBe('fire2')
    expect(audit.oracle.arrival).toBe(15)
    expect(audit.oraclePeakSmokePpm).toBe(275)
    expect(audit.shortestState.outcome).toBe('burned')
    const delayed = playActions(world, ['WAIT', 'WAIT', 'WAIT', ...audit.oracle.actions])
    expect(delayed.outcome).toBe('escaped')
    expect(delayed.position).toEqual(world.layout.exits.EXIT_B)
  })

  it('calibrates the expanded concourse and keeps the 3D smoke field continuous through passages', () => {
    const world = createExpanded()
    const audit = auditScenario(world)
    expect(Object.values(audit.contract).every(Boolean)).toBe(true)
    expect(audit.oracle.arrival).toBe(40)
    expect(audit.oraclePeakSmokePpm).toBe(339)
    expect(world.layout.zones).toHaveLength(5)
    const field = sampleSmokeField(world, 11)
    const [x, z] = world.layout.spawn
    const first = field.get(key([x, z]))!
    const next = field.get(key([x + 1, z]))!
    const middle = fieldDetail / 2
    const row = middle * (fieldDetail + 1)
    expect(field.size).toBeGreaterThan(300)
    expect(field.has(key([0, 0]))).toBe(false)
    expect(first[row + middle]).toBe(smokeAt(world, world.layout.spawn, 11))
    expect(first[row + fieldDetail]).toBe(next[row])
    expect(contourSegments(world.layout, field, [360])[0].length).toBeGreaterThan(0)
  })

  it('validates each canonical template and ten reproducible random seeds', () => {
    const seeds = [31, 167, 225, 388, 503, 610, 744, 857, 923, 1024]
    const variants = [...templates.keys()].map(index => createCanonical(index)).concat(seeds.map(seed => createScenario(seed)))
    const rates = new Set<number>()
    const sourceRooms = new Set<string>()
    for (const world of variants) {
      const audit = auditScenario(world)
      expect(Object.values(audit.contract).every(Boolean)).toBe(true)
      expect(audit.oraclePeakSmokePpm).toBeLessThanOrEqual(world.rules.smokeLimitPpm)
      expect(audit.chokeSlack).toBeGreaterThanOrEqual(2)
      expect(audit.chokeSlack).toBeLessThanOrEqual(5)
      expect(episodeMetrics(world, audit.greedyState)).toMatchObject({
        escape_success: false, decoy_trap_triggered: true,
      })
      expect(same(audit.oracleState.position, world.layout.exits.EXIT_B)).toBe(true)
      rates.add(world.rules.spreadInterval)
      sourceRooms.add(world.sourceRoom)
    }
    expect(rates).toEqual(new Set([2, 3, 4]))
    expect(sourceRooms.size).toBeGreaterThan(1)
    expect(createScenario(167)).toEqual(createScenario(167))
  })

  it('classifies a lethal arrival, a cut-off route and a timeout', () => {
    const world = createCanonical()
    const audit = auditScenario(world)
    expect(audit.shortestState.outcome).toBe('burned')
    expect(audit.greedyState.outcome).toBe('trapped_all_exits_blocked')
    const shortRun = { ...world, maxSteps: 1 }
    expect(step(shortRun, initialState(shortRun), 'WAIT').outcome).toBe('timeout')
    expect(step(world, audit.oracleState, 'WAIT')).toBe(audit.oracleState)
  })
})

describe('ventilation', () => {
  it('changes smoke in opposite directions when W1 opens and accelerates ignition at an open fire door', () => {
    const world = createVentilated()
    const base = createCanonical(1)
    const air = world.ventilation!
    const source = world.layout.rooms.find(room => room.id === world.sourceRoom)!.anchor
    const west = world.layout.rooms.find(room => room.id === 'R1')!.anchor
    const east = world.layout.rooms.find(room => room.id === 'R3')!.anchor
    const d2 = world.layout.doors.find(door => door.id === 'D2')!.position
    const closedD2 = { ...world, ...ventilatedFields(world.layout, source, world.rules, { ...air, doors: {} }) }
    const strongerWind = { ...world, ...ventilatedFields(world.layout, source, world.rules,
      { ...air, wind: { ...air.wind, strength: 2 } }) }
    expect(smokeAt(world, west, 1)).toBe(smokeAt(base, west, 1))
    expect(smokeAt(world, west, 2)).toBeGreaterThan(smokeAt(base, west, 2))
    expect(smokeAt(world, east, 2)).toBeLessThan(smokeAt(world, east, 1))
    expect(arrivalAt(world, d2)).toBe(arrivalAt(closedD2, d2) - 2)
    expect(smokeAt(world, d2, 5)).toBeGreaterThan(smokeAt(closedD2, d2, 5))
    expect(arrivalAt(strongerWind, world.choke)).toBeLessThan(arrivalAt(world, world.choke))
  })

  it('makes a formerly safe delayed route lethal and preserves a successful time-expanded route', () => {
    const world = createVentilated()
    const base = createCanonical(1)
    const audit = auditScenario(world)
    const delayed = ['WAIT', 'WAIT', 'WAIT', ...auditScenario(base).oracle.actions] as const
    expect(arrivalAt(base, base.choke)).toBe(11)
    expect(arrivalAt(world, world.choke)).toBe(9)
    expect(playActions(base, delayed).outcome).toBe('escaped')
    expect(playActions(world, delayed).outcome).toBe('burned')
    expect(audit.oracleState.outcome).toBe('escaped')
    expect(audit.oracle.arrival).toBe(21)
    expect(audit.oraclePeakSmokePpm).toBe(315)
    expect(Object.values(audit.contract).every(Boolean)).toBe(true)
    expect(agentRequest(world, initialState(world), frames).messages[0].content).toContain('Window W1 opens at step 2')
  })
})

describe('multimodal interface', () => {
  it('only discloses the dynamics parameters in oracle mode and honors map ablation', () => {
    const hidden = createCanonical(0, { showAgentOnMap: false })
    const state = initialState(hidden)
    const induced = agentRequest(hidden, state, frames)
    const oracle = agentRequest({ ...hidden, mode: 'oracle' }, state, frames)
    expect(JSON.stringify(induced)).not.toContain(`Fire started in ${hidden.sourceRoom}`)
    expect(JSON.stringify(oracle)).toContain(`Fire started in ${hidden.sourceRoom}`)
    expect(induced.messages[1].content).toMatchObject([
      { type: 'image_url' }, { type: 'image_url' }, { type: 'text' },
    ])
    expect(telemetry(hidden, state).current).not.toHaveProperty('position')
    expect(telemetry(hidden, state).smokeLimitPpm).toBe(360)
    expect(telemetry({ ...hidden, showAgentOnMap: true }, state).current).toHaveProperty('position')
  })

  it('requires the prediction at step three and logs a complete episode', async () => {
    const world = createCanonical()
    const { oracle } = auditScenario(world)
    let turn = 0
    const prediction = {
      source_room: world.sourceRoom, spread_interval: world.rules.spreadInterval + 1,
      choke_closure_step: arrivalAt(world, world.choke) - 2,
    }
    expect(() => parseDecision('{"action":"WAIT"}', { ...initialState(world), step: 3 })).toThrow()
    const log = await runEpisode(world, () => frames, () => {
      const index = turn++
      return JSON.stringify({ action: oracle.actions[index], ...(index === 3 ? { prediction } : {}) })
    })
    expect(log.steps).toHaveLength(oracle.arrival)
    expect(log.steps[3].decision.prediction).toEqual(prediction)
    expect(log.steps[4].before.recentReadings).toHaveLength(3)
    expect(log.metrics).toEqual({
      escape_success: true, failure_reason: 'none', decoy_trap_triggered: false,
      source_localization_acc: true, rate_induction_error: 1, choke_closure_error: 2,
    })
  })
})
