import { CrossSimulator, gateFor, planMove, readingAt, roomIds, waitStepMs,
  type CrossAction, type CrossConfig, type Move, type Place, type RoomId } from './simulator'

export type RouteSolution = { order: RoomId[]; arrivedMs: number; actions: CrossAction[]; legs: Move[] }

function visitingOrders<T>(rooms: readonly T[]): T[][] {
  if (rooms.length === 0) return [[]]
  return rooms.flatMap((room, i) => visitingOrders(rooms.filter((_, j) => i !== j))
    .map(rest => [room, ...rest]))
}

export function solveRoutes(config: CrossConfig, initialWaitMs = 12000): RouteSolution[] {
  if (initialWaitMs < 0 || !Number.isSafeInteger(initialWaitMs) || initialWaitMs % waitStepMs) {
    throw new RangeError('Initial observation time must be a nonnegative multiple of 100 ms')
  }
  const solutions: RouteSolution[] = []
  // With free waiting, an earlier arrival dominates any later arrival with the same
  // room and visited set. For each order, try the first legal departure of every leg.
  const allTravel = [config.enterRoomMs, ...roomIds.flatMap(room => [
    config.gates[gateFor(room)].exitRoomMs, config.gates[gateFor(room)].travelFromAMs,
    ...Object.values(config.travelBetweenMs[room]),
  ])]
  if (allTravel.some(duration => duration % waitStepMs !== 0)) {
    throw new RangeError('Earliest-arrival solver requires travel times on the WAIT grid')
  }
  for (const order of visitingOrders(roomIds)) {
    const actions: CrossAction[] = []
    const legs: Move[] = []
    let arrivedMs = 0
    let from: Place = 'A'
    for (const to of order) {
      let chosen: Move | undefined
      for (let t = Math.max(initialWaitMs, arrivedMs); t < config.deadlineMs; t += waitStepMs) {
        const leg = planMove(config, from, to, t)
        if (leg.arriveMs > config.deadlineMs || leg.inMs >= config.deadlineMs) break
        if (from !== 'A' && leg.outMs !== null &&
            readingAt(config.gates[gateFor(from)], leg.outMs).openRatio < config.passThreshold) continue
        if (readingAt(config.gates[gateFor(to)], leg.inMs).openRatio < config.passThreshold) continue
        chosen = leg
        break
      }
      if (!chosen) break
      const durationMs = chosen.startMs - arrivedMs
      if (durationMs) actions.push({ type: 'WAIT', durationMs })
      actions.push({ type: 'GO_TO', targetRoomId: to })
      legs.push(chosen)
      arrivedMs = chosen.arriveMs
      from = to
    }
    if (legs.length === roomIds.length) solutions.push({ order, arrivedMs, actions, legs })
  }
  return solutions.sort((a, b) => a.arrivedMs - b.arrivedMs)
}

export function verifySolution(config: CrossConfig, solution: RouteSolution) {
  const sim = new CrossSimulator(config)
  sim.start()
  for (const action of solution.actions) sim.step(action)
  const final = sim.snapshot('debug')
  if (sim.result !== 'SUCCESS' || sim.timeMs !== solution.arrivedMs ||
      final.visited.join() !== solution.order.join() ||
      final.audits.map(a => a.kind).join() !== 'enter,exit,enter,exit,enter' ||
      final.audits.some(a => !a.passed)) throw new Error('Solver route failed independent simulation')
  return final
}

export function replayAt(config: CrossConfig, solution: RouteSolution, timeMs: number) {
  const sim = new CrossSimulator(config)
  sim.start()
  for (const action of solution.actions) {
    if (action.type === 'WAIT') {
      const end = sim.timeMs + action.durationMs
      sim.advanceTo(Math.min(timeMs, end))
      if (timeMs < end) break
    } else {
      sim.begin(action.targetRoomId)
      const end = sim.move!.arriveMs
      sim.advanceTo(Math.min(timeMs, end))
      if (timeMs < end) break
    }
  }
  return sim
}
