import { computeGateState, glassAt } from '../../temporal-gate/src/core/world'
import * as patrol from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { observe as observePatrol } from '../../MultiRobotStealthArena/src/discrete/blind/public'
import type { Action, Outcome, Sensor } from '../../benchmark-stage1/src/contracts'
import { canonical, gateConfig, hypotheses, schedule, type Context, type Latent } from './model'
import { openWorld, type Episode, type OpenWorld } from './profiles'

export type Packet = ReturnType<Episode['agent']['observe']>
export type Receipt = ReturnType<Episode['agent']['execute']>
export type View = ReturnType<Episode['captureView']>
export type ObservationTrace = { packets: Packet[]; steps: Receipt[]; views: View[] }

export function runSetup(episode: Episode, context: Context) {
  const history: ObservationTrace = { packets: [episode.agent.observe()], steps: [], views: [episode.captureView()] }
  for (const action of schedule(context).setup) add(episode, history, action)
  return history
}

function add(episode: Episode, history: ObservationTrace, action: Action) {
  const step = episode.agent.execute(action)
  if (!step.accepted) throw new Error('Registered protocol action rejected')
  history.steps.push(step)
  history.packets.push(step.packet)
  history.views.push(episode.captureView())
}

export function passive(episode: Episode, context: Context) {
  const transcript = runSetup(episode, context)
  while (episode.agent.observe().outcome === 'running') add(episode, transcript, { id: 'wait' })
  return transcript
}

export function nativeOutcomes(context: Context, latent: Latent): Map<number, Outcome> {
  const s = schedule(context)
  const results = new Map<number, Outcome>()
  if (context.template === 'gate') {
    const c = gateConfig(context, latent)
    // Exact Simulator order: at the audit deadline timeout wins. At the
    // exit deadline success wins. Positive travel-to-exit exceeds the audit.
    for (let t = s.cutoff; t < s.deadline; t += s.stride) {
      const audit = t + c.travelToDMs, exit = t + c.travelToEMs
      results.set(t, audit >= s.deadline ? 'timeout' :
        computeGateState(audit, c).openRatio < c.passThreshold ? 'collision' :
          exit <= s.deadline ? 'success' : 'timeout')
    }
  } else {
    let state = patrol.initial(latent.phase)
    for (const action of s.setup) state = patrol.step(state, action.id === 'stage' ? 'RIGHT' : 'WAIT')
    for (let t = s.cutoff; t < s.deadline; t++) {
      let crossing = state
      while (crossing.outcome === 'running') crossing = patrol.step(crossing, 'RIGHT')
      if (crossing.tick > t + s.duration) throw new Error('Native crossing exceeded the registered macro duration')
      results.set(t, crossing.outcome as Outcome)
      state = patrol.step(state, 'WAIT')
    }
  }
  return results
}

export function successful(outcomes: Map<number, Outcome>) {
  return [...outcomes].filter(([, outcome]) => outcome === 'success').map(([t]) => t)
}

export function runsAt(context: Context, latent: Latent, start: number | null, sensor: Sensor = 'partial', open: OpenWorld = openWorld) {
  const episode = open(context, latent, sensor)
  const history = runSetup(episode, context)
  while (episode.agent.observe().outcome === 'running' && episode.agent.observe().tick !== start) {
    add(episode, history, { id: 'wait' })
  }
  if (start !== null && episode.agent.observe().outcome === 'running') add(episode, history, { id: schedule(context).commitment })
  return { history, trace: episode.inspect() }
}

function evidence(packet: Packet) {
  const observation = packet.observation as { gate?: unknown; robot?: unknown }
  return 'gate' in observation ? observation.gate : observation.robot
}

export function predictedEvidence(context: Context, latent: Latent, ticks: number[], sensor: Sensor) {
  if (context.template === 'gate') {
    const config = gateConfig(context, latent)
    return ticks.map(t => {
      if (t === config.deadlineMs && sensor === 'partial') return 'HIDDEN'
      if (sensor === 'partial' && !glassAt(t, config)) return 'HIDDEN'
      const { phaseName, openRatio } = computeGateState(t, config)
      return { phaseName, openPercent: Math.round(openRatio * 20) * 5 }
    })
  }
  let state = patrol.initial(latent.phase)
  const s = schedule(context)
  return ticks.map(t => {
    while (state.tick < t) state = patrol.step(state, s.setup[state.tick]?.id === 'stage' ? 'RIGHT' : 'WAIT')
    const robot = observePatrol(state, sensor === 'full' ? 'Omniscient' : 'Partial-unknown-passive').robot
    return robot && context.layout === 'westbound' ?
      { ...robot, pos: [patrol.spec.width - 1 - robot.pos[0], robot.pos[1]] } : robot
  })
}

function consistentWindows(context: Context, packets: Packet[], sensor: Sensor) {
  const ticks = packets.map(packet => packet.tick)
  const values = canonical(packets.map(evidence))
  const matches = hypotheses(context).filter(candidate => canonical(predictedEvidence(context, candidate, ticks, sensor)) === values)
  return matches.map(latent => successful(nativeOutcomes(context, latent)))
}

/** This table uses only the registered public hypothesis domain, never a manifest member or oracle trace. */
export function publicPolicy(context: Context, packets: Packet[], sensor: Sensor) {
  const possible = consistentWindows(context, packets, sensor)
  const start = possible[0]?.find(t => t >= packets.at(-1)!.tick && possible.every(windows => windows.includes(t))) ?? null
  return { start, matchedHypotheses: possible.length }
}

/** Deterministic max support under the public uniform hypothesis bank, earliest tie first. */
export function baselineStart(context: Context, packets: Packet[], from: number) {
  const counts = new Map<number, number>()
  for (const windows of consistentWindows(context, packets, 'partial')) {
    for (const start of windows) {
      if (start >= from) counts.set(start, (counts.get(start) ?? 0) + 1)
    }
  }
  return [...counts].sort(([a, winsA], [b, winsB]) => winsB - winsA || a - b)[0]?.[0] ?? null
}

/** Exact two-world information-set search for a single irreversible commitment. */
export function jointPolicy(a: ObservationTrace, b: ObservationTrace, cutoff: number, aWins: number[], bWins: number[]) {
  const index = a.packets.findIndex(packet => packet.tick === cutoff)
  if (index < 0) throw new Error('Missing cutoff observation')
  let firstDifferent: number | null = null
  for (let i = index; i < a.packets.length; i++) {
    const left = [a.packets[i], i === index ? null : a.steps[i - 1]]
    const right = [b.packets[i], i === index ? null : b.steps[i - 1]]
    if (canonical(left) !== canonical(right)) { firstDifferent = a.packets[i].tick; break }
  }
  const sharedStart = aWins.find(t => bWins.includes(t) && (firstDifferent === null || t < firstDifferent)) ?? null
  const branch = firstDifferent !== null && aWins.some(t => t >= firstDifferent) && bWins.some(t => t >= firstDifferent)
  return { firstDifferent, sharedStart, canWinBoth: sharedStart !== null || branch }
}
