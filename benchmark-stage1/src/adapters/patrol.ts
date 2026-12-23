import * as calibration from '../../../MultiRobotStealthArena/src/discrete/environment'
import * as blind from '../../../MultiRobotStealthArena/src/discrete/blind/environment'
import { observe, type Condition } from '../../../MultiRobotStealthArena/src/discrete/blind/public'
import type { EpisodeEvent, LegacyAdapter, Sensor } from '../contracts'

export type PatrolVariant = 'calibration' | 'blind'

export function openPatrol(variant: PatrolVariant, phase: number, peek: boolean, sensor: Sensor): LegacyAdapter {
  const base = variant === 'calibration'
  const native = base ? calibration : blind
  // The calibration experiment has only full-state current observations.
  const condition: Condition = sensor === 'full' ? 'Omniscient' :
    peek ? 'Partial-unknown-interactive' : 'Partial-unknown-passive'
  let state = native.initial(phase)
  let lastAction: blind.Action | undefined
  const states = [state]
  const actionIds: blind.Action[] = []

  return {
    accepts: id => id !== 'peek' || (!base && peek),
    advance(id) {
      const action = id.toUpperCase() as blind.Action
      state = base ? calibration.step(state, action as calibration.Action) : blind.step(state, action)
      lastAction = action
      actionIds.push(action)
      states.push(state)
      const { tick, outcome } = state
      if (outcome === 'format') throw new Error('Typed actions cannot produce a model-format outcome')
      const events: EpisodeEvent[] = outcome === 'running' ? [] : [{
        tick, kind: outcome === 'success' || outcome === 'timeout' ? outcome : 'physical_failure', name: outcome,
      }]
      return { tick, outcome, samples: [], events }
    },
    read() {
      const observation = base
        ? { ...state, robot: { ...state.robot, vision: calibration.vision(state.robot) } }
        : observe(state, condition, lastAction === 'PEEK')
      const robot = observation.robot && { pos: observation.robot.pos, heading: observation.robot.heading }
      return { observation, view: { kind: 'patrol', tick: state.tick, player: state.player,
        walls: native.walls, exit: native.spec.exit, robot } }
    },
    inspect: () => state,
    readLegacyTrace: () => ({ actions: actionIds, states }),
  }
}
