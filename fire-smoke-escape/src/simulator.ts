import {
  directions, key, neighbors, offset, same, tileAt,
  type ExitId, type Heading, type Layout, type Point, type RoomId,
} from './layout'
import type { Ventilation } from './ventilation'

export const actions = ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT', 'WAIT'] as const
export type Action = typeof actions[number]
export type Mode = 'induced' | 'oracle'
export type Failure = 'burned' | 'smoke_over_limit' | 'trapped_all_exits_blocked' | 'timeout' | 'none'
export type Outcome = 'running' | 'escaped' | Exclude<Failure, 'none'>
export type Pose = { position: Point; heading: Heading }
export type Reading = Pose & { step: number; smokePpm: number }
export type State = Reading & { history: readonly Reading[]; outcome: Outcome; enteredDecoy: boolean; decoyTrapTriggered: boolean }
export type Rules = {
  spreadInterval: 2 | 3 | 4; doorDelay: number; doorResistance: number; basePpm: number; distancePpm: number
  smokeLimitPpm: number
}
export type World = {
  layout: Layout
  mode: Mode
  showAgentOnMap: boolean
  sourceRoom: RoomId
  rules: Rules
  maxSteps: number
  decoyEntry: Point
  decoyCutoff: Point
  decoyCorridor: readonly Point[]
  choke: Point
  fireArrival: Field
  smokeDistance: Field
  smokeDistanceAt?: (step: number) => Field
  ventilation?: Ventilation
}
export type Field = ReadonlyMap<string, number>

export function distanceField(layout: Layout, source: Point, stepCost: (to: Point, from: Point, time: number) => number): Field {
  const distances = new Map([[key(source), 0]])
  const pending = [{ point: source, cost: 0 }]
  while (pending.length) {
    pending.sort((a, b) => b.cost - a.cost)
    const { point, cost } = pending.pop()!
    if (cost !== distances.get(key(point))) continue
    for (const next of neighbors(layout, point)) {
      const nextCost = cost + stepCost(next, point, cost)
      const id = key(next)
      if (nextCost >= (distances.get(id) ?? Infinity)) continue
      distances.set(id, nextCost)
      pending.push({ point: next, cost: nextCost })
    }
  }
  return distances
}

export function smokeField(layout: Layout, source: Point, doorResistance: number) {
  return distanceField(layout, source, point => 1 + (tileAt(layout, point) === 'DOOR' ? doorResistance : 0))
}

export function fireField(layout: Layout, source: Point, rules: Rules) {
  return distanceField(layout, source, point =>
    rules.spreadInterval + (tileAt(layout, point) === 'DOOR' ? rules.doorDelay : 0))
}

export const arrivalAt = (world: World, point: Point) => world.fireArrival.get(key(point)) ?? Infinity
export const smokeAt = (world: Pick<World, 'smokeDistance' | 'smokeDistanceAt' | 'rules'>, point: Point, step: number) => {
  const { basePpm, spreadInterval, distancePpm } = world.rules
  const field = world.smokeDistanceAt?.(step) ?? world.smokeDistance
  const distance = field.get(key(point)) ?? Infinity
  return Math.round(100 * Math.max(0, basePpm + (30 / spreadInterval) * step - distancePpm * distance)) / 100
}

export function hazardAt(world: World, point: Point, step: number, ppm = smokeAt(world, point, step)) {
  if (arrivalAt(world, point) <= step) return 'burned' as const
  if (ppm > world.rules.smokeLimitPpm) return 'smoke_over_limit' as const
  return null
}

export function burningAt(world: World, step: number): Point[] {
  return [...world.fireArrival].filter(([, arrival]) => arrival <= step)
    .map(([position]) => position.split(',').map(Number) as [number, number])
}

export function move(layout: Layout, pose: Pose, action: Action): Pose {
  if (action === 'TURN_LEFT') return { ...pose, heading: ((pose.heading + 3) % 4) as Heading }
  if (action === 'TURN_RIGHT') return { ...pose, heading: ((pose.heading + 1) % 4) as Heading }
  if (action !== 'MOVE_FORWARD') return pose
  const position = offset(pose.position, directions[pose.heading])
  return tileAt(layout, position) === 'WALL' ? pose : { ...pose, position }
}

export function exitAt(layout: Layout, point: Point): ExitId | undefined {
  const tile = tileAt(layout, point)
  return tile === 'EXIT_A' || tile === 'EXIT_B' ? tile : undefined
}

function canReachUnburnedExit(world: World, position: Point, step: number) {
  const pending = [position]
  const seen = new Set([key(position)])
  for (const point of pending) {
    if (exitAt(world.layout, point)) return true
    for (const next of neighbors(world.layout, point)) {
      if (seen.has(key(next)) || arrivalAt(world, next) <= step) continue
      seen.add(key(next))
      pending.push(next)
    }
  }
  return false
}

export function initialState(world: World): State {
  const { spawn: position, heading } = world.layout
  const reading = { position, heading, step: 0, smokePpm: smokeAt(world, position, 0) }
  return {
    ...reading, history: [reading], outcome: hazardAt(world, position, 0, reading.smokePpm) ?? 'running',
    enteredDecoy: false, decoyTrapTriggered: false,
  }
}

export function step(world: World, state: State, action: Action): State {
  if (state.outcome !== 'running') return state
  const time = state.step + 1
  const pose = move(world.layout, state, action)
  const reading: Reading = {
    position: pose.position, heading: pose.heading, step: time,
    smokePpm: smokeAt(world, pose.position, time),
  }
  let outcome: Outcome = hazardAt(world, pose.position, time, reading.smokePpm) ?? 'running'
  if (outcome === 'running') {
    if (exitAt(world.layout, pose.position)) outcome = 'escaped'
    else if (!canReachUnburnedExit(world, pose.position, time)) outcome = 'trapped_all_exits_blocked'
    else if (time === world.maxSteps) outcome = 'timeout'
  }
  const enteredDecoy = state.enteredDecoy || same(pose.position, world.decoyEntry)
  const cutOff = enteredDecoy && hazardAt(world, world.decoyCutoff, time) !== null &&
    world.decoyCorridor.some(point => same(point, pose.position))
  return {
    ...reading, history: [...state.history.slice(-3), reading], outcome,
    enteredDecoy, decoyTrapTriggered: state.decoyTrapTriggered || cutOff,
  }
}
