import { key, same, tileAt, type ExitId, type Point } from './layout'
import { actions, hazardAt, initialState, move, smokeAt, step, type Action, type Pose, type World } from './simulator'

type Node = Pose & { step: number; cost: number; score: number; parent?: Node; action?: Action }
export type Plan = { actions: Action[]; path: Point[]; arrival: number }
const exits: readonly ExitId[] = ['EXIT_A', 'EXIT_B']

export function planEscape(world: World, safe = true, targets = exits, start = initialState(world),
  doorPenalty = 0): Plan | undefined {
  if (safe && hazardAt(world, start.position, start.step)) return undefined
  const goals = targets.map(id => world.layout.exits[id])
  const heuristic = ([x, z]: Point) => Math.min(...goals.map(([gx, gz]) => Math.abs(x - gx) + Math.abs(z - gz)))
  const open: Node[] = [{ ...start, cost: 0, score: heuristic(start.position) }]
  const changingSmoke = safe && world.ventilation !== undefined
  const visited = new Map<string, Node[]>()
  while (open.length) {
    open.sort((a, b) => b.score - a.score || b.step - a.step)
    const current = open.pop()!
    const id = `${key(current.position)},${current.heading}${changingSmoke ? `,${current.step}` : ''}`
    const earlier = visited.get(id) ?? []
    if (earlier.some(node => node.cost <= current.cost && node.step <= current.step)) continue
    visited.set(id, [...earlier.filter(node => node.cost < current.cost || node.step < current.step), current])
    if (goals.some(goal => same(goal, current.position))) {
      const path = [current.position]
      const actions: Action[] = []
      for (let node = current; node.parent; node = node.parent) {
        actions.push(node.action!)
        path.push(node.parent.position)
      }
      return { actions: actions.reverse(), path: path.reverse(), arrival: current.step }
    }
    if (current.step === world.maxSteps) continue
    for (const action of actions) {
      // In still air waiting cannot make a cell safer. The ventilation model can change that.
      if (action === 'WAIT' && !changingSmoke) continue
      const pose = move(world.layout, current, action)
      const time = current.step + 1
      if (action === 'MOVE_FORWARD' && same(pose.position, current.position)) continue
      if (safe && hazardAt(world, pose.position, time)) continue
      const cost = current.cost + 1 + (action === 'MOVE_FORWARD' &&
        tileAt(world.layout, pose.position) === 'DOOR' ? doorPenalty : 0)
      open.push({ ...pose, step: time, cost, score: cost + heuristic(pose.position), parent: current, action })
    }
  }
}

export function playActions(world: World, actions: readonly Action[]) {
  return actions.reduce((state, action) => step(world, state, action), initialState(world))
}

export function greedySmokePlan(world: World) {
  // Compare smoke at the first differing tiles of the two routes at their first fork.
  // Use a fixed static door penalty to favor corridors over routes through fire doors.
  const routes = [
    planEscape(world, false, ['EXIT_A'], initialState(world), 5),
    planEscape(world, false, ['EXIT_B'], initialState(world), 5),
  ]
  const [a, b] = routes
  if (!a || !b) throw new Error('Both egress routes must exist before ignition')
  const aTiles = a.path.filter((point, index) => !index || !same(point, a.path[index - 1]))
  const bTiles = b.path.filter((point, index) => !index || !same(point, b.path[index - 1]))
  const fork = aTiles.findIndex((point, index) => bTiles[index] !== undefined && !same(point, bTiles[index]))
  if (fork < 0) throw new Error('Expected an egress fork')
  const decision = a.path.findIndex(point => same(point, aTiles[fork - 1]))
  return smokeAt(world, aTiles[fork], decision) <= smokeAt(world, bTiles[fork], decision) ? a : b
}
