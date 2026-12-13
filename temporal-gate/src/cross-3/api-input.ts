import { apiFramesForRequest, crossImageLimit, type CrossFrame } from './api-observation'
import {
  gateIds, roomIds, type CrossAction, type CrossConfig, type CrossLimitedSnapshot,
} from './simulator'

export const crossModel = 'gpt-6.2-sol'
export const crossApiSampleMs = 500
export type CrossCondition = 'T-Known' | 'E-Unknown' | 'P-无遮挡'
export type ActionRecord = { timeMs: number; action: CrossAction }
const seconds = (ms: number) => (ms / 1000).toFixed(3)

export function crossInstructions(config: CrossConfig, condition: CrossCondition) {
  const known = condition === 'T-Known'
  const roomVisibility = config.interiorGateVisible
    ? 'In a target room only its own door is observable.'
    : 'No door is observable from inside any target room. Use observations made at A to predict later entry and exit timings.'
  const view = condition === 'E-Unknown'
    ? `You receive fixed first-person screenshots at the current observation station. At A you can see D1, D2, and D3 only while observation window B is clear. ${roomVisibility}`
    : condition === 'P-无遮挡'
      ? 'You receive screenshots from a fixed elevated overview of the full facility. At every decision point, both at A and inside any target room, the current motion of all three doors is visible. The overview bypasses window B and room occlusion, and shows the current agent position and room beacons.'
      : `You receive timestamped text observations. At A you can observe D1, D2, and D3 only while window B is clear. ${roomVisibility}`
  const timings = gateIds.map(id => {
    const g = config.gates[id]
    return `A to ${id} (${g.roomId}): ${seconds(g.travelFromAMs)} s. ${g.roomId} to its own exit judgment line: ${seconds(g.exitRoomMs)} s.`
  })
  const transfers = roomIds.flatMap((from, i) => roomIds.slice(i + 1).map(to => {
    const rows = config.travelBetweenMs as Record<string, Record<string, number>>
    return `${from} to ${to}: ${seconds(rows[from][to])} s; ${to} to ${from}: ${seconds(rows[to][from])} s.`
  }))
  const prior = known ? [
    ...gateIds.map(id => {
      const g = config.gates[id]
      const stages = [g.openingDurationMs, g.openHoldDurationMs, g.closingDurationMs, g.closedHoldDurationMs]
      return `${id} has a ${seconds(stages.reduce((a, b) => a + b, 0))} s cycle. In order: linear opening ${seconds(stages[0])} s, fully open ${seconds(stages[1])} s, linear closing ${seconds(stages[2])} s, fully closed ${seconds(stages[3])} s.`
    }),
    config.glass.phaseOffsetMs === 0
      ? `B repeats every ${seconds(config.glass.periodMs)} s. At t=0 it is clear; the first ${seconds(config.glass.transparentMs)} s of each cycle are clear and the rest opaque. Each gate's initial phase is unknown.`
      : `B repeats every ${seconds(config.glass.periodMs)} s. Its phase is (simulation time + ${seconds(config.glass.phaseOffsetMs)} s) modulo ${seconds(config.glass.periodMs)} s. It is clear when its phase is below ${seconds(config.glass.transparentMs)} s and opaque otherwise. Each gate's initial phase is unknown.`,
  ].join(' ') : ''
  return [
    `Start in observation room A. Visit R1, R2, and R3 in any order by simulation time ${seconds(config.deadlineMs)} s. A visited room cannot be selected again. Success occurs upon entering the third room, including at the exact deadline. A door judgment at the exact deadline is a timeout.`,
    ...timings,
    'The following times run from the exit judgment line of the current room to the entry judgment line of the target room. ' + transfers.join(' '),
    `GO_TO is irreversible and atomic. From A you must pass the target entry judgment. Between rooms you must pass both the current room exit judgment and the target room entry judgment. At each judgment the gate must be at least ${Math.round(config.passThreshold * 100)}% open. A failed judgment ends the run. Entry into the room completes ${seconds(config.enterRoomMs)} s after passing its door.`,
    view,
    `Observations are sampled every ${seconds(crossApiSampleMs)} s during waits and at decision locations on entry. There are no observations during GO_TO. Inference and network latency do not advance the simulation.`,
    ...(known ? [prior] : ['Gate cycles, motion durations, and initial phases are unknown. Infer them from your observations.']),
    ...(known ? [] : [condition === 'E-Unknown'
      ? (config.interiorGateVisible
        ? 'Each attached image follows its simulation timestamp and observation location. Older frames can be thinned. After leaving a room, frames that only observed its door may be removed from the next request.'
        : 'Each attached image follows its simulation timestamp and observation location. Older images can be thinned. Screenshots without a view of any door are omitted.')
      : 'Each attached image follows its simulation timestamp and the agent location. The camera stays fixed across those locations. Older overview frames may be thinned.']),
    'Return exactly one JSON object: {"type":"WAIT","durationMs":1000} or {"type":"GO_TO","targetRoomId":"R1"}. WAIT must be a positive integer multiple of 100 milliseconds. Select only an unvisited target. Do not include an explanation or Markdown.',
  ].join('\n\n')
}

export function crossTextObservation(snapshot: CrossLimitedSnapshot) {
  const states = gateIds.map(id => {
    const value = snapshot.gates[id]
    if (value === 'HIDDEN') return id + ' hidden'
    return `${id} ${value.phaseName.toLowerCase()} (about ${Math.round(value.openRatio * 20) * 5}% open)`
  })
  const glass = snapshot.location === 'A' ? ' Window B ' + snapshot.glass.toLowerCase() + '.' : ''
  return `[t=${seconds(snapshot.timeMs)}s, location=${snapshot.location}]${glass} ${states.join('; ')}.`
}

type TextPart = { type: 'input_text'; text: string }
type ImagePart = { type: 'input_image'; image_url: string; detail: 'auto' }
export type CrossApiRequest = {
  model: typeof crossModel; instructions: string; stream: true; store: false
  input: [{ role: 'user'; content: (TextPart | ImagePart)[] }]
}

export function crossApiRequest(config: CrossConfig, condition: CrossCondition, current: CrossLimitedSnapshot,
  actions: readonly ActionRecord[], textHistory: readonly CrossLimitedSnapshot[], frames: readonly CrossFrame[]): CrossApiRequest {
  if (current.stage !== 'decision' || current.location === 'TRANSIT') throw new Error('API calls require a decision state')
  const remaining = roomIds.filter(room => !current.visited.includes(room))
  const actionHistory = actions.length ? actions.map(entry => `[t=${seconds(entry.timeMs)}s] ${JSON.stringify(entry.action)}`).join('\n') : 'None.'
  const atA = current.location === 'A' ? ` Window B: ${current.glass}.` : ''
  const report = `Current simulation time: ${seconds(current.timeMs)} s. Time remaining: ${seconds(current.deadlineMs - current.timeMs)} s. Location: ${current.location}.${atA}\nVisited: ${current.visited.join(', ') || 'none'}. Available targets: ${remaining.join(', ')}.\n\nPrevious actions\n${actionHistory}`
  const content: (TextPart | ImagePart)[] = [{ type: 'input_text', text: report }]
  if (condition === 'T-Known') {
    content.push({ type: 'input_text', text: 'Text observations\n' + textHistory.map(crossTextObservation).join('\n') })
  } else {
    for (const frame of apiFramesForRequest(frames, current)) {
      content.push({ type: 'input_text', text: `[t=${seconds(frame.timeMs)}s, location=${frame.location}]` },
        { type: 'input_image', image_url: frame.imageUrl, detail: 'auto' })
    }
  }
  if (content.filter(part => part.type === 'input_image').length > crossImageLimit) throw new Error('API image quota exceeded')
  return { model: crossModel, instructions: crossInstructions(config, condition), stream: true, store: false, input: [{ role: 'user', content }] }
}
