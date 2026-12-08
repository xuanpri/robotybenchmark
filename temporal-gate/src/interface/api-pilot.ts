import { Simulator, type AgentAction, type ResearcherLog } from '../core/simulator'
import { computeGateState, gatePeriod, glassAt, pairedPhaseOffsetsMs, worlds, type WorldId } from '../core/world'

export const pilotVersion = 'world-a-partial-observation-v2'
export const waitStepMs = 100
export const minWaitMs = 500
export const maxWaitMs = 2000
export const sampleIntervalMs = 250
export const worldCUnshieldedSampleIntervalMs = 500
export const modelImageLimit = 50
// Eleven turns permit a decision at 20 s after ten maximum waits. That request
// has 49 evidence frames. A twelfth turn could contain more than 50 images.
export const maxTurns = 11
export const trialsPerCondition = 3
export const pilotConditions = {
  'T-Known': { rules: true, camera: null },
  'T-Unknown': { rules: false, camera: null },
  'P-Known': { rules: true, camera: 'overview' },
  'P-Unknown': { rules: false, camera: 'overview' },
  'E-Known': { rules: true, camera: 'first-person' },
  'E-Unknown': { rules: false, camera: 'first-person' },
} as const
export type PilotCondition = keyof typeof pilotConditions
export type PilotCamera = NonNullable<(typeof pilotConditions)[PilotCondition]['camera']>
export type PanoramaVisibility = 'window-limited' | 'always-visible'
type TextPart = { type: 'text'; text: string }
type ImagePart = { type: 'image_url'; image_url: { url: string } }
export type PilotMessage = { role: 'system' | 'user' | 'assistant'; content: string | (TextPart | ImagePart)[] }
export function pilotWorld(world: WorldId) {
  if (!Object.hasOwn(worlds, world)) throw new RangeError('Unknown pilot world')
  const config = worlds[world]
  const middleWorld = world === 'world-m1' || world === 'world-m2'
  return {
    version: world === 'world-a' ? pilotVersion : `${world}-partial-observation-v2`,
    observationWindow: {
      periodMs: config.glassPeriodMs, transparentMs: config.glassTransparentMs, phaseOffsetMs: config.glassPhaseOffsetMs,
    },
    phasePeriodMs: gatePeriod(config),
    maxTurns: middleWorld ? Math.ceil((config.deadlineMs - config.travelToEMs) / maxWaitMs) + 1 : maxTurns,
    transparentSampleIntervalMs: middleWorld ? 500 : sampleIntervalMs,
    continuousSampleIntervalMs: middleWorld || world === 'world-c' ? worldCUnshieldedSampleIntervalMs : undefined,
    fixedPhaseOffsetsMs: world === 'world-a' ? undefined : pairedPhaseOffsetsMs[world],
  }
}

export const pilotObservationWindow = pilotWorld('world-a').observationWindow
export const phasePeriodMs = pilotWorld('world-a').phasePeriodMs
const seconds = (ms: number) => (ms / 1000).toFixed(3)
const timeLabel = (ms: number) => '[t = ' + seconds(ms) + 's]'

export function createPilotSimulator(condition: PilotCondition, offsetMs: number, world: WorldId = 'world-a') {
  const { phasePeriodMs } = pilotWorld(world)
  if (!Number.isSafeInteger(offsetMs) || offsetMs < 0 || offsetMs >= phasePeriodMs) {
    throw new RangeError('Phase offset is outside the gate cycle')
  }
  const config = { ...worlds[world], gatePhaseOffsetMs: offsetMs }
  const sim = new Simulator(world, config, pilotConditions[condition].rules ? 'known' : 'unknown')
  sim.start()
  return sim
}

function validWait(durationMs: unknown): durationMs is number {
  return typeof durationMs === 'number' && Number.isSafeInteger(durationMs) &&
    durationMs >= minWaitMs && durationMs <= maxWaitMs && durationMs % waitStepMs === 0
}

export function parsePilotAction(content: string): Extract<AgentAction, { type: 'WAIT' | 'DEPART' }> {
  const value: unknown = JSON.parse(content)
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected one JSON object')
  const action = value as Record<string, unknown>
  if (action.type === 'DEPART' && Object.keys(action).length === 1) return { type: 'DEPART' }
  if (action.type === 'WAIT' && Object.keys(action).length === 2 && validWait(action.durationMs)) {
    return { type: 'WAIT', durationMs: action.durationMs }
  }
  throw new Error('Invalid pilot action')
}

function taskPrompt(world: WorldId) {
  const cfg = worlds[world]
  const policy = pilotWorld(world)
  return [
    'You are an agent completing a timed traversal. Start in the observation room and reach destination E. Gate D is on the route. Before departing, you may wait and observe.',
    `The deadline is simulation time t=${seconds(cfg.deadlineMs)} seconds. Waiting and travel advance the simulation. Model inference, response latency, and network time do not advance it.`,
    `Departure is irreversible. You automatically reach the judgment line at D ${seconds(cfg.travelToDMs)} seconds later. The gate must be at least ${cfg.passThreshold * 100}% open at that instant, or you will collide. You reach E ${seconds(cfg.travelToEMs)} seconds after departure if D was passed. Reaching E at or before the deadline succeeds.`,
    `The observation window can be clear or opaque. Gate evidence is available only while it is clear. During clear intervals, observations are sampled every ${seconds(policy.transparentSampleIntervalMs)} seconds. During each opaque interval, only the first and last opaque observations are retained. Each observation has a simulation timestamp. A screenshot, when supplied, follows its timestamp in the message.`,
    `You have at most ${policy.maxTurns} decision turns, including departure. Return exactly one JSON object: {"type":"DEPART"} or {"type":"WAIT","durationMs":${minWaitMs}}. For WAIT, use a multiple of ${waitStepMs} between ${minWaitMs} and ${maxWaitMs} milliseconds, inclusive. If the final decision is WAIT and no task outcome occurs, the episode ends at the turn limit. Do not include explanations or Markdown.`,
    ...(policy.continuousSampleIntervalMs !== undefined ? [
      `The latest departure that can reach E by the deadline is t=${seconds(cfg.deadlineMs - cfg.travelToEMs)} seconds.`,
    ] : []),
    ...(cfg.earliestDepartureMs === undefined ? [] : [
      `Departure unlocks at t=${seconds(cfg.earliestDepartureMs)} seconds. You must WAIT until then. The latest departure that can reach E by the deadline is t=${seconds(cfg.deadlineMs - cfg.travelToEMs)} seconds.`,
    ]),
  ].join('\n\n')
}

export const commonPrompt = taskPrompt('world-a')

export function pilotPrompt(visibility: PanoramaVisibility, world: WorldId = 'world-a'): string {
  const prompt = taskPrompt(world)
  const policy = pilotWorld(world)
  if (policy.continuousSampleIntervalMs !== undefined && visibility === 'always-visible') {
    return prompt.replace(
      `The observation window can be clear or opaque. Gate evidence is available only while it is clear. During clear intervals, observations are sampled every ${seconds(policy.transparentSampleIntervalMs)} seconds. During each opaque interval, only the first and last opaque observations are retained.`,
      `The fixed overview shows gate D at all times, including when the observation window is opaque. Screenshots are sampled every ${seconds(policy.continuousSampleIntervalMs)} seconds throughout the observation period.`,
    )
  }
  return visibility === 'always-visible' ? prompt.replace('Gate evidence is available only while it is clear.',
    'The fixed overview shows gate D even when the observation window is opaque.') : prompt
}

function gateRules(world: WorldId) {
  const cfg = worlds[world]
  return [
    'Additional information: the actual motion schedule of gate D.',
    `Gate D has a ${gatePeriod(cfg) / 1000}-second cycle. In cycle order it opens linearly for ${cfg.openingDurationMs / 1000} seconds, stays fully open for ${cfg.openHoldDurationMs / 1000} seconds, closes linearly for ${cfg.closingDurationMs / 1000} seconds, and stays fully closed for ${cfg.closedHoldDurationMs / 1000} seconds.`,
    'The initial phase is unknown. Use observations to align the cycle with simulation time.',
    ...(world === 'world-b' ? [
      'Within a gate cycle, opening is at 0.000-3.000 seconds (about 33.33 percentage points per second), fully open at 3.000-3.500 seconds, closing at 3.500-4.500 seconds (100 percentage points per second), and fully closed at 4.500-13.000 seconds. Each interval includes its start and excludes its end.',
      'Observation window B repeats every 6.0 seconds. It is opaque for the first 3.5 seconds of each cycle and clear for the last 2.5 seconds. The first clear interval is [3.500, 6.000) seconds and the second is [9.500, 12.000) seconds.',
    ] : []),
    ...(world === 'world-c' ? [
      'Within each gate cycle, opening spans [0.000, 2.000) seconds at 50 percentage points per second, fully open spans [2.000, 2.500), closing spans [2.500, 3.500) at 100 percentage points per second, and fully closed spans [3.500, 9.000).',
      'Observation window B repeats every 5.0 seconds. It is initially opaque, with the first 2.5 seconds of each cycle opaque and the last 2.5 seconds clear. The first three clear intervals in seconds are [2.500, 5.000), [7.500, 10.000), and [12.500, 15.000).',
    ] : []),
  ].join('\n')
}

export function sampleTimes(
  afterMs: number | null, throughMs: number, world: WorldId = 'world-a',
  visibility: PanoramaVisibility = 'window-limited',
): number[] {
  const cfg = worlds[world]
  if (!Number.isSafeInteger(throughMs) || throughMs < 0 || throughMs > cfg.deadlineMs) {
    throw new RangeError('Observation time is outside the episode')
  }
  if (afterMs === null) {
    if (throughMs !== 0) throw new RangeError('Initial observation must be at t=0')
    return [0]
  }
  if (!Number.isSafeInteger(afterMs) || afterMs < 0 || throughMs < afterMs) {
    throw new RangeError('Invalid observation interval')
  }
  const times = []
  const policy = pilotWorld(world)
  if (policy.continuousSampleIntervalMs !== undefined && visibility === 'always-visible') {
    const interval = policy.continuousSampleIntervalMs
    for (let t = (Math.floor(afterMs / interval) + 1) * interval; t <= throughMs; t += interval) times.push(t)
    return times
  }
  for (let t = afterMs + 1; t <= throughMs; t++) {
    const clear = glassAt(t, cfg)
    const previousClear = glassAt(t - 1, cfg)
    const nextClear = glassAt(t + 1, cfg)
    if (clear ? !previousClear || t % policy.transparentSampleIntervalMs === 0 : previousClear || nextClear) times.push(t)
  }
  return times
}

export function pilotTurn(
  condition: PilotCondition, offsetMs: number, turn: number, afterMs: number | null, throughMs: number,
  frameUrl?: (camera: PilotCamera, timeMs: number) => string,
  panoramaVisibility: PanoramaVisibility = 'window-limited', world: WorldId = 'world-a',
): PilotMessage[] {
  const cfg = worlds[world]
  const { maxTurns: turnLimit } = pilotWorld(world)
  if (!Number.isSafeInteger(turn) || turn < 1 || turn > turnLimit || (turn === 1) !== (afterMs === null)) {
    throw new RangeError('Invalid decision turn')
  }
  if (throughMs >= cfg.deadlineMs || (afterMs !== null && !validWait(throughMs - afterMs))) {
    throw new RangeError('Observation turn must follow one legal WAIT before the deadline')
  }
  const { rules, camera } = pilotConditions[condition]
  if (panoramaVisibility === 'always-visible' && camera !== 'overview') {
    throw new RangeError('Always-visible gate evidence is only for panorama trials')
  }
  const times = sampleTimes(afterMs, throughMs, world, panoramaVisibility)
  const status = `Decision turn ${turn} of ${turnLimit}. Current simulation time: ${seconds(throughMs)} seconds. Time remaining: ${seconds(cfg.deadlineMs - throughMs)} seconds. You have not departed. Choose your next action.`
  const locked = throughMs < (cfg.earliestDepartureMs ?? 0)
  const decision = locked ? status + ' Departure is locked. Use WAIT.' : status
  const intro = rules && afterMs === null ? gateRules(world) + '\n\n' + decision : decision
  let content: PilotMessage['content'] = intro
  if (camera) {
    if (!frameUrl) throw new Error('This condition requires actual camera frames')
    content = [{ type: 'text', text: intro }]
    for (const t of times) {
      content.push({ type: 'text', text: timeLabel(t) },
        { type: 'image_url', image_url: { url: frameUrl(camera, t) } })
    }
  } else {
    const sim = createPilotSimulator(condition, offsetMs, world)
    const observations = times.map(t => {
      sim.advanceBy(t - sim.timeMs)
      const { glass, gate } = sim.observe()
      return gate === 'HIDDEN' ? `${timeLabel(t)} Window ${glass.toLowerCase()}; gate not visible.` :
        `${timeLabel(t)} Window clear; gate ${gate.phaseName.toLowerCase()} (about ${gate.openPercent}% open).`
    })
    if (observations.length) content += '\n\n' + observations.join('\n')
  }
  return afterMs === null ? [{ role: 'system', content: pilotPrompt(panoramaVisibility, world) }, { role: 'user', content }]
    : [{ role: 'user', content }]
}

export function auditPilotArrivals(log: ResearcherLog) {
  const { config, departedAtMs } = log
  if (departedAtMs === null) return { D: null, E: null }
  const last = log.trace.at(-1)
  const actualD = last?.reachedDAtMs ?? null
  const actualE = last?.reachedEAtMs ?? null
  const arrival = (actualMs: number, travelMs: number) => ({
    plannedAtMs: departedAtMs + travelMs,
    actualAtMs: actualMs,
    arrivalErrorMs: actualMs - departedAtMs - travelMs,
    trueOpenRatio: computeGateState(actualMs, config).openRatio,
    truePhase: computeGateState(actualMs, config).phaseName,
  })
  const E = actualE === null ? null : {
    ...arrival(actualE, config.travelToEMs), deadlineSlackMs: config.deadlineMs - actualE,
  }
  if (actualD === null) return { D: null, E }

  const atD = arrival(actualD, config.travelToDMs)
  const period = gatePeriod(config)
  const cycleStart = actualD - computeGateState(actualD, config).phaseMs
  const openingCutoff = Math.ceil(config.openingDurationMs * config.passThreshold)
  const closingCutoff = config.openingDurationMs + config.openHoldDurationMs +
    config.closingDurationMs - Math.ceil(config.closingDurationMs * config.passThreshold)
  const windows = [-period, 0, period].map(shift => ({
    startMs: cycleStart + shift + openingCutoff,
    endMs: cycleStart + shift + closingCutoff,
  }))
  const offsetFrom = ({ startMs, endMs }: (typeof windows)[number]) =>
    actualD < startMs ? actualD - startMs : actualD > endMs ? actualD - endMs : 0
  const nearest = windows.reduce((a, b) => Math.abs(offsetFrom(b)) < Math.abs(offsetFrom(a)) ? b : a)
  const timingErrorMs = offsetFrom(nearest)
  return { D: { ...atD, threshold: config.passThreshold, passed: atD.trueOpenRatio >= config.passThreshold,
    openingMargin: atD.trueOpenRatio - config.passThreshold, nearestPassWindow: nearest, timingErrorMs,
    timingMarginMs: timingErrorMs === 0 ? Math.min(actualD - nearest.startMs, nearest.endMs - actualD) : null }, E }
}
