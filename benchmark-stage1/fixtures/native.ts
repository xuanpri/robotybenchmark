import { Simulator } from '../../temporal-gate/src/core/simulator'
import { resolveWorldConfig } from '../../temporal-gate/src/core/world'
import * as calibration from '../../MultiRobotStealthArena/src/discrete/environment'
import * as blind from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { messages } from '../../MultiRobotStealthArena/src/discrete/protocol'
import { observe } from '../../MultiRobotStealthArena/src/discrete/blind/public'
import type { Action } from '../src/contracts'
import type { GateCase, PatrolCase } from './cases'

export function nativeGate(fixture: GateCase) {
  const world = resolveWorldConfig(fixture.preset)
  const config = { ...world, ...(fixture.options?.deadlineMs !== undefined && { deadlineMs: fixture.options.deadlineMs }),
    ...(fixture.options?.phaseMs !== undefined && { gatePhaseOffsetMs: fixture.options.phaseMs }) }
  const sim = new Simulator(fixture.preset, config, fixture.options?.condition ?? 'unknown')
  sim.start()
  return {
    sim,
    step(action: Action) {
      const start = sim.timeMs
      const accepted = action.id === 'wait' || sim.depart()
      const samples = action.id === 'wait' ? sim.wait(action.durationTicks ?? 1) : []
      if (action.id === 'depart' && accepted) sim.advanceBy(config.deadlineMs - start)
      return { accepted, samples }
    },
  }
}

export function nativePatrol(fixture: PatrolCase) {
  const base = fixture.variant === 'calibration'
  const native = base ? calibration : blind
  let state = native.initial(fixture.phase)
  let last: blind.Action | undefined
  return {
    get state() { return state },
    read() {
      if (base) {
        // Read the actual current object the original experiment serialized.
        return JSON.parse(messages('Omniscient', state, [])[1].content).current as
          calibration.State & { robot: calibration.Robot & { vision: calibration.Pos[] } }
      }
      return observe(state, fixture.sensor === 'full' ? 'Omniscient' :
        fixture.peek ? 'Partial-unknown-interactive' : 'Partial-unknown-passive', last === 'PEEK')
    },
    step(action: Action) {
      last = action.id.toUpperCase() as blind.Action
      state = base ? calibration.step(state, last as calibration.Action) : blind.step(state, last)
    },
  }
}
