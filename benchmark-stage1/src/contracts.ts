import type { RenderSnapshot } from '../../temporal-gate/src/core/simulator'
import type { Heading, Pos } from '../../MultiRobotStealthArena/src/discrete/environment'

export type Sensor = 'partial' | 'full'
export type Outcome = 'running' | 'success' | 'collision' | 'swap' | 'vision' | 'timeout'
export type Action = { id: string; durationTicks?: number }
export type ActionSpec = { id: string; durationTicks: number; maxDurationTicks?: number }
export type EventKind = 'physical_failure' | 'success' | 'timeout' | 'milestone'
export type EpisodeEvent = { tick: number; kind: EventKind; name: string }
export type EpisodeView =
  | { kind: 'gate'; camera: 'fixed' | 'panorama'; scene: Extract<RenderSnapshot, { mode: 'limited' }> }
  | { kind: 'patrol'; tick: number; player: Pos; walls: Pos[]; exit: Pos;
      robot: { pos: Pos; heading: Heading } | null }

export type AdapterObservation = { observation: object; view: EpisodeView }
export type Transition = { tick: number; outcome: Outcome; samples: object[]; events: EpisodeEvent[] }

export interface LegacyAdapter {
  read(): AdapterObservation
  inspect(): object
  readLegacyTrace(): object
  accepts(actionId: string): boolean
  advance(actionId: string, durationTicks: number, stopTick: number): Transition
}

export type EpisodeSpec = {
  tickUs: number
  deadlineTick: number
  actions: readonly ActionSpec[]
  open(sensor: Sensor): LegacyAdapter
}
