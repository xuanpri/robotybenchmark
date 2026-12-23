import type { Action, Sensor } from '../src/contracts'
import type { Condition } from '../../temporal-gate/src/core/world'
import type { PatrolVariant } from '../src/adapters/patrol'

export type GateCase = {
  id: string
  preset: string
  options?: { condition?: Condition; deadlineMs?: number; phaseMs?: number }
  actions: Action[]
}
export type PatrolCase = {
  id: string
  phase: number
  variant?: PatrolVariant
  peek?: boolean
  sensor: Sensor
  actions: Action[]
}

const wait = (durationTicks?: number): Action => durationTicks === undefined
  ? { id: 'wait' } : { id: 'wait', durationTicks }
const depart = { id: 'depart' }
const right = { id: 'right' }
const repeat = (action: Action, count: number) => Array.from({ length: count }, () => action)

export const gateCases: GateCase[] = [
  { id: 'gate-aperture-threshold', preset: 'world-a', actions: [wait(2000), wait(800), wait(3800), depart] },
  { id: 'gate-below-aperture', preset: 'world-a', actions: [wait(6580), depart] },
  { id: 'gate-d-at-deadline', preset: 'world-a', options: { deadlineMs: 7000 }, actions: [depart] },
  { id: 'gate-e-after-deadline', preset: 'world-a', options: { deadlineMs: 16999 }, actions: [wait(7000), depart] },
  { id: 'gate-e-at-deadline', preset: 'world-a', options: { deadlineMs: 17000 }, actions: [wait(7000), depart] },
  { id: 'gate-passive-timeout', preset: 'world-a', actions: [wait(2), wait(45000)] },
  { id: 'gate-earliest-departure', preset: 'world-b', options: { condition: 'known' },
    actions: [depart, wait(8000), depart] },
  { id: 'gate-preset-pair', preset: 'world-c-2', actions: [wait(3000), depart] },
]

export const patrolCases: PatrolCase[] = [
  { id: 'patrol-blind-vision', phase: 0, sensor: 'partial', actions: repeat(right, 4) },
  { id: 'patrol-blind-success', phase: 0, sensor: 'partial', actions: [wait(), wait(), ...repeat(right, 7)] },
  { id: 'patrol-blind-collision', phase: 6, sensor: 'partial', actions: repeat(right, 4) },
  { id: 'patrol-blind-timeout', phase: 2, sensor: 'partial', actions: repeat(wait(), 30) },
  { id: 'patrol-blind-last-tick', phase: 0, sensor: 'partial', actions: [...repeat(wait(), 23), ...repeat(right, 7)] },
  { id: 'patrol-blind-hazard-at-deadline', phase: 4, sensor: 'partial',
    actions: [...repeat(wait(), 26), ...repeat(right, 4)] },
  { id: 'patrol-blind-peek', phase: 0, peek: true, sensor: 'partial',
    actions: [right, { id: 'peek' }, wait()] },
  { id: 'patrol-blind-omniscient', phase: 0, sensor: 'full', actions: repeat(right, 4) },
  { id: 'patrol-calibration-failure', phase: 0, variant: 'calibration', sensor: 'full', actions: [right] },
  { id: 'patrol-calibration-last-tick', phase: 10, variant: 'calibration', sensor: 'full',
    actions: [...repeat(wait(), 23), ...repeat(right, 7)] },
]

export const gateVisualCase = gateCases[0]
export const patrolVisualCase = patrolCases[0]
