import { SimulationClock } from './clock'
import type { Action, ActionSpec, AdapterObservation, EpisodeEvent, EpisodeSpec, EventKind, Outcome, Sensor } from './contracts'

type PublicPacket = {
  tick: number
  timeUs: number
  deadlineTick: number
  outcome: Outcome
  observation: object
}
type PublicStep = {
  accepted: boolean
  action: Required<Action>
  startTick: number
  endTick: number
  samples: object[]
  packet: PublicPacket
}
type JournalEntry = { step: PublicStep; events: EpisodeEvent[]; state: object }

const priority: Record<EventKind, number> = {
  physical_failure: 0,
  success: 1,
  timeout: 2,
  milestone: 3,
}

function orderedEvents(events: EpisodeEvent[], start: number, end: number, outcome: Outcome) {
  const ordered = [...events].sort((a, b) => a.tick - b.tick || priority[a.kind] - priority[b.kind])
  const terminal = ordered.filter(event => event.kind !== 'milestone')
  const expected = outcome === 'running' ? undefined :
    outcome === 'success' || outcome === 'timeout' ? outcome : 'physical_failure'
  if (ordered.some(event => !Number.isSafeInteger(event.tick) || event.tick <= start || event.tick > end) ||
      terminal.length !== (expected ? 1 : 0) ||
      (expected && (terminal[0].kind !== expected || terminal[0].tick !== end))) {
    throw new Error('Adapter returned inconsistent events')
  }
  return ordered
}

export type PublicAgent = {
  actions(): ActionSpec[]
  observe(): PublicPacket
  execute(action: Action): PublicStep
}

/** Evaluator-only entry point. Give policies only the public agent or serialized packets. */
export function createEpisode(spec: EpisodeSpec, sensor: Sensor) {
  if (sensor !== 'partial' && sensor !== 'full') throw new RangeError('Unknown sensor')
  const clock = new SimulationClock(spec.tickUs, spec.deadlineTick)
  const actions = new Map(spec.actions.map(action => [action.id, { ...action }]))
  const adapter = spec.open(sensor)
  let outcome: Outcome = 'running'
  let failed = false
  const journal: JournalEntry[] = []

  function readable<T>(read: () => T): T {
    if (failed) throw new Error('Adapter failed during action execution; reset the episode')
    return structuredClone(read())
  }

  const packet = (frame: AdapterObservation): PublicPacket => ({
    tick: clock.now, timeUs: clock.now * clock.tickUs, deadlineTick: clock.deadlineTick,
    outcome, observation: frame.observation,
  })
  const observe = () => readable(() => packet(adapter.read()))
  const initial = observe()
  const initialState = readable(() => adapter.inspect())

  const agent: PublicAgent = Object.freeze({
    actions: () => readable(() => [...actions.values()]),
    observe,
    execute(action: Action): PublicStep {
      if (failed) throw new Error('Adapter failed during action execution; reset the episode')
      if (outcome !== 'running') throw new Error('Episode is terminal')
      if (!action || Object.keys(action).some(key => key !== 'id' && key !== 'durationTicks')) {
        throw new RangeError('Invalid action fields')
      }
      const definition = actions.get(action.id)
      if (!definition) throw new RangeError('Unknown action')
      const durationTicks = action.durationTicks === undefined ? definition.durationTicks : action.durationTicks
      if (!Number.isSafeInteger(durationTicks) || durationTicks < 1 ||
          (definition.maxDurationTicks === undefined
            ? durationTicks !== definition.durationTicks
            : durationTicks > definition.maxDurationTicks)) {
        throw new RangeError('Unsupported action duration')
      }
      const startTick = clock.now
      const request = { id: definition.id, durationTicks }
      if (!adapter.accepts(definition.id)) {
        return { accepted: false, action: request, startTick, endTick: startTick, samples: [], packet: observe() }
      }

      const stopTick = clock.endFor(durationTicks)
      try {
        const transition = adapter.advance(definition.id, durationTicks, stopTick)
        if (transition.tick <= startTick || transition.tick > stopTick ||
            (transition.outcome === 'running' && (transition.tick !== stopTick || stopTick === clock.deadlineTick))) {
          throw new Error('Adapter violated the committed action interval')
        }
        const events = orderedEvents(transition.events, startTick, transition.tick, transition.outcome)
        clock.commit(transition.tick)
        outcome = transition.outcome
        const step: PublicStep = { accepted: true, action: request, startTick, endTick: clock.now,
          samples: transition.samples, packet: observe() }
        journal.push(structuredClone({ step, events, state: adapter.inspect() }))
        return structuredClone(step)
      } catch (error) {
        failed = true
        throw error
      }
    },
  })

  return Object.freeze({
    agent,
    // An external driver can submit a clock-stamped command without using wall
    // time to mutate this controlled episode or accepting a stale decision.
    executeAt(action: Action, expectedTick: number) {
      if (expectedTick !== clock.now) throw new RangeError('Stale action tick')
      return agent.execute(action)
    },
    captureView: () => readable(() => adapter.read().view),
    inspect: () => readable(() => ({
      initial, initialState, journal, current: packet(adapter.read()),
      state: adapter.inspect(), legacyTrace: adapter.readLegacyTrace(),
    })),
  })
}
