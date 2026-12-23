import { computeGateState, glassAt } from '../../temporal-gate/src/core/world'
import * as patrol from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import type { Sensor } from '../../benchmark-stage1/src/contracts'
import { canonical, digest, gateConfig, manifest, schedule, type Context, type Latent, type Pair } from './model'
import { openWorld, type Episode, type OpenWorld } from './profiles'
import { baselineStart, jointPolicy, nativeOutcomes, passive, predictedEvidence, publicPolicy, runsAt, successful,
  type ObservationTrace, type Packet } from './search'

export type Rejection = {
  code: 'INVALID_RECIPE' | 'NO_REACHABLE_WINDOW' | 'TIMING_INSENSITIVE' | 'MISSING_VISIBLE_HISTORY' |
    'INSUFFICIENT_OCCLUSION' | 'PRIVATE_DISCLOSURE' | 'ACTION_DEPENDENT_DYNAMICS' |
    'REDUCED_OBSERVATION_MISMATCH' | 'SHARED_SUCCESS_WINDOW' | 'LATEST_OBSERVATION_SHORTCUT' |
    'FIXED_TIMING_SHORTCUT' | 'HISTORY_WITNESS_FAILED' | 'PAIR_CONSISTENCY' | 'NONDETERMINISTIC' |
    'ORACLE_REPLAY_MISMATCH'
  detail: string
}

function keys(value: object, expected: string[]) {
  return canonical(Object.keys(value).sort()) === canonical([...expected].sort())
}

function auditPublic(context: Context, latent: Latent, trace: ObservationTrace, sensor: Sensor) {
  const ticks = trace.packets.map(p => p.tick)
  const expected = predictedEvidence(context, latent, ticks, sensor)
  const s = schedule(context)
  return trace.packets.every((packet, i) => {
    if (!keys(packet, ['tick', 'timeUs', 'deadlineTick', 'outcome', 'observation']) ||
        packet.timeUs !== packet.tick * s.tickUs || packet.deadlineTick !== s.deadline ||
        packet.tick !== i * s.stride) return false
    if (i > 0) {
      const receipt = trace.steps[i - 1]
      const id = s.setup[i - 1]?.id ?? 'wait'
      if (!keys(receipt, ['accepted', 'action', 'startTick', 'endTick', 'samples', 'packet']) ||
          receipt.startTick !== ticks[i - 1] || receipt.endTick !== packet.tick ||
          receipt.accepted !== true || receipt.samples.length !== 0 ||
          canonical(receipt.action) !== canonical({ id, durationTicks: s.stride }) ||
          canonical(receipt.packet) !== canonical(packet)) return false
    }
    if (context.template === 'gate') {
      const o = packet.observation as {
        gate: unknown; rules: object; condition: string; timeMs: number; remainingMs: number
        stage: string; glass: string; result: string | null
      }
      const c = gateConfig(context, latent)
      // Known World A exposes phase and hold. Other known presets disclose hold.
      const rules = {
        deadlineMs: c.deadlineMs, passThreshold: c.passThreshold, travelToDMs: c.travelToDMs,
        travelToEMs: c.travelToEMs, earliestDepartureMs: c.earliestDepartureMs,
      }
      const terminal = packet.tick === s.deadline
      return keys(o, ['timeMs', 'stage', 'glass', 'result', 'gate', 'condition', 'remainingMs', 'rules']) &&
        o.timeMs === packet.tick && o.remainingMs === s.deadline - packet.tick &&
        o.stage === (terminal ? 'terminal' : 'observe') && o.result === (terminal ? 'TIMEOUT' : null) &&
        packet.outcome === (terminal ? 'timeout' : 'running') &&
        o.glass === (glassAt(packet.tick, c) ? 'TRANSPARENT' : 'OPAQUE') &&
        o.condition === 'unknown' && canonical(o.rules) === canonical(rules) && canonical(o.gate) === canonical(expected[i])
    }
    const o = packet.observation as { robot: unknown; source: string; tick: number; outcome: string; player: unknown }
    const x = Math.max(0, Math.min(packet.tick - context.visibleWaits, context.stagingCell - patrol.spec.spawn[0])) + patrol.spec.spawn[0]
    const publicX = context.layout === 'westbound' ? patrol.spec.width - 1 - x : x
    return keys(o, ['tick', 'player', 'outcome', 'robot', 'source']) && o.tick === packet.tick &&
      canonical(o.player) === canonical([publicX, patrol.spec.spawn[1]]) &&
      packet.outcome === (packet.tick === s.deadline ? 'timeout' : 'running') &&
      o.outcome === packet.outcome && o.source === (sensor === 'full' ? 'global' :
        expected[i] === null ? 'occluded' : 'window') && canonical(o.robot) === canonical(expected[i])
  })
}

function currentEvidence(packet: Packet) {
  const observation = packet.observation as { gate?: unknown; robot?: unknown }
  return 'gate' in observation ? observation.gate : observation.robot
}

function belongsToAutonomousTrace(context: Context, latent: Latent, trace: ReturnType<Episode['inspect']>) {
  if (context.template === 'gate') {
    const { researcher } = trace.legacyTrace as { researcher: { trace: object[] } }
    const c = gateConfig(context, latent)
    return [...researcher.trace, trace.initialState, trace.state, ...trace.journal.map(entry => entry.state)].every(row => {
      const snap = row as { timeMs: number; phaseMs: number; openRatio: number; gateRenderState: string }
      const truth = computeGateState(snap.timeMs, c)
      return snap.phaseMs === truth.phaseMs && snap.openRatio === truth.openRatio && snap.gateRenderState === truth.phaseName
    })
  }
  const { states } = trace.legacyTrace as { states: patrol.State[] }
  const truth = [patrol.initial(latent.phase).robot]
  for (let t = 0; t < schedule(context).deadline; t++) truth.push(patrol.advance(truth[t]))
  return [...states, trace.initialState, trace.state, ...trace.journal.map(entry => entry.state)].every(row => {
    const state = row as patrol.State
    return canonical(state.robot) === canonical(truth[state.tick])
  })
}

function terminalReplayIsValid(context: Context, sensor: Sensor, replay: ReturnType<typeof runsAt>) {
  const { history } = replay
  const end = history.steps.at(-1)
  const s = schedule(context)
  if (!end || end.action.id !== s.commitment) return false
  const packet = end.packet
  const cmd = { id: s.commitment, durationTicks: s.duration }
  const observation = packet.observation
  const latestKeys = context.template === 'gate' ?
    ['timeMs', 'stage', 'glass', 'result', 'gate', 'condition', 'remainingMs', 'rules'] :
    ['tick', 'player', 'outcome', 'robot', 'source']
  const projected = observation as { robot?: object | null; gate?: object | string; source?: string; rules?: object }
  const earlier = history.packets.at(-2)!.observation as { rules?: object }
  return end.samples.length === 0 && end.accepted && canonical(end.action) === canonical(cmd) &&
    end.startTick === history.packets.at(-2)!.tick && packet.tick === end.endTick &&
    packet.tick > end.startTick && packet.tick <= end.startTick + s.duration &&
    packet.timeUs === packet.tick * s.tickUs && packet.deadlineTick === s.deadline &&
    keys(observation, latestKeys) &&
    (context.template === 'gate'
      ? canonical(projected.rules) === canonical(earlier.rules) &&
        (projected.gate === 'HIDDEN' || (!!projected.gate && typeof projected.gate === 'object' &&
          keys(projected.gate, ['phaseName', 'openPercent'])))
      : (sensor === 'full' ? projected.source === 'global' : projected.source === 'occluded') &&
        (projected.robot === null || (!!projected.robot && keys(projected.robot, ['pos', 'heading']))))
}

function reduced(trace: ObservationTrace, cutoff: number) {
  const i = trace.packets.findIndex(packet => packet.tick === cutoff)
  return { packets: trace.packets.slice(i), steps: trace.steps.slice(i) }
}

function contiguousWindows(starts: number[], stride: number) {
  const windows: { first: number; endExclusive: number; stride: number }[] = []
  for (const start of starts) {
    const last = windows.at(-1)
    if (last?.endExclusive === start) last.endExclusive += stride
    else windows.push({ first: start, endExclusive: start + stride, stride })
  }
  return windows
}

export function validatePair(pair: Pair, options: { open?: OpenWorld; regenerate?: () => Pair } = {}) {
  const open = options.open ?? openWorld
  const context = pair.context
  const s = schedule(context)
  const reasons: Rejection[] = []
  const reject = (code: Rejection['code'], detail: string) => reasons.push({ code, detail })
  const invalid = () => ({ status: 'REJECTED' as const, reasons })
  try {
    manifest(pair)
  } catch (error) {
    reject('INVALID_RECIPE', String(error))
    return invalid()
  }
  if (options.regenerate && digest(options.regenerate()) !== digest(pair)) {
    reject('NONDETERMINISTIC', 'Independent proposal regeneration produced different resolved content')
  }
  if (pair.worldIds[0] === pair.worldIds[1] || pair.latents.length !== 2) {
    reject('PAIR_CONSISTENCY', 'Contrast members must have distinct world content under the same protocol')
  }

  let outcomes: ReturnType<typeof nativeOutcomes>[]
  try {
    outcomes = pair.latents.map(latent => nativeOutcomes(context, latent))
  } catch (error) {
    reject('INVALID_RECIPE', String(error))
    return invalid()
  }
  const feasible = outcomes.map(successful)
  if (feasible.some(windows => windows.length === 0)) reject('NO_REACHABLE_WINDOW', 'At least one member cannot finish successfully')
  if (outcomes.some(set => ![...set].some(([t, outcome]) =>
    t + s.duration <= s.deadline && ['collision', 'swap', 'vision'].includes(outcome)))) {
    reject('TIMING_INSENSITIVE', 'At least one member has no physical failure at a usable start')
  }
  if (feasible.some(windows => windows.length === 0)) return invalid()

  const passiveRuns = pair.latents.map(latent => {
    const episode = open(context, latent, 'partial')
    const transcript = passive(episode, context)
    return { transcript, trace: episode.inspect() }
  })
  const partial = passiveRuns.map(run => run.transcript)
  const full = pair.latents.map(latent => passive(open(context, latent, 'full'), context))
  const history = partial.map(trace => trace.packets.filter(packet => packet.tick <= s.cutoff))
  const reducedTraces = partial.map(trace => reduced(trace, s.cutoff))
  const visible = (packet: Packet) => {
    const evidence = currentEvidence(packet)
    return evidence !== null && evidence !== 'HIDDEN'
  }
  if (history.some(packets => !packets.some(packet => packet.tick < s.cutoff && visible(packet)))) {
    reject('MISSING_VISIBLE_HISTORY', 'At least one member has no visible historical evidence')
  }
  if (reducedTraces.some(trace => trace.packets.some(packet => packet.tick < s.deadline && visible(packet)))) {
    reject('INSUFFICIENT_OCCLUSION', 'Decision WAIT spine contains a current target sighting')
  }
  if (context.template === 'patrol' && context.peek) {
    const peekResults = pair.latents.map(latent => {
      const episode = open(context, latent, 'partial')
      // The alternate information condition is audited at its first reachable probe.
      for (const action of s.setup) episode.agent.execute(action)
      return episode.agent.execute({ id: 'peek' }).packet
    })
    if (peekResults.some(visible)) reject('INSUFFICIENT_OCCLUSION', 'Reachable PEEK reveals the robot before commitment')
    if (canonical(peekResults[0]) !== canonical(peekResults[1])) {
      reject('REDUCED_OBSERVATION_MISMATCH', 'Reachable PEEK breaks reduced transcript equality')
    }
  }
  for (let i = 0; i < 2; i++) {
    const latent = pair.latents[i]
    if (!auditPublic(context, latent, partial[i], 'partial') || !auditPublic(context, latent, full[i], 'full')) {
      reject('PRIVATE_DISCLOSURE', `Member ${i + 1} public fields, rules, receipts or sample schedule exceed the allowlist`)
    }
    if (!belongsToAutonomousTrace(context, latent, passiveRuns[i].trace)) {
      reject('ACTION_DEPENDENT_DYNAMICS', `Member ${i + 1} WAIT trace disagrees with the autonomous kernel`)
    }
  }

  const limitedCertificate = jointPolicy(partial[0], partial[1], s.cutoff, feasible[0], feasible[1])
  const fullCertificate = jointPolicy(full[0], full[1], s.cutoff, feasible[0], feasible[1])
  const overlap = feasible[0].filter(t => feasible[1].includes(t))
  if (canonical(reducedTraces[0]) !== canonical(reducedTraces[1])) {
    reject('REDUCED_OBSERVATION_MISMATCH', 'Cutoff or live WAIT receipts differ in the limited condition')
  }
  if (overlap.length > 0) {
    reject('SHARED_SUCCESS_WINDOW', `${overlap.length} start ticks work in both members`)
    reject('FIXED_TIMING_SHORTCUT', `Shared fixed commitment starts at tick ${overlap[0]}`)
  }
  if (limitedCertificate.canWinBoth) reject('LATEST_OBSERVATION_SHORTCUT', 'A policy with cutoff packet and live observations can win both')
  const witnesses = history.map(packets => publicPolicy(context, packets, 'partial'))
  if (canonical(history[0]) === canonical(history[1]) ||
      witnesses.some((result, i) => result.start === null || !feasible[i].includes(result.start))) {
    reject('HISTORY_WITNESS_FAILED', 'Ordered public history does not identify a robust successful start in the public hypothesis bank')
  }

  // Run an early successful and a physically failing commitment in every
  // solvable member. Check the hidden state even if another certificate failed.
  const executions = pair.latents.map((latent, i) => {
    const oracle = runsAt(context, latent, feasible[i][0], 'partial', open)
    const negativeTick = [...outcomes[i]].find(([t, outcome]) =>
      t + s.duration <= s.deadline && ['collision', 'vision', 'swap'].includes(outcome))?.[0]
    const negative = negativeTick === undefined ? null : runsAt(context, latent, negativeTick, 'partial', open)
    if (oracle.trace.current.outcome !== 'success' ||
        (negative && negative.trace.current.outcome !== outcomes[i].get(negativeTick!))) {
      reject('ORACLE_REPLAY_MISMATCH', `Member ${i + 1} runner disagrees with exact native timing coverage`)
    }
    if (!terminalReplayIsValid(context, 'partial', oracle) || (negative && !terminalReplayIsValid(context, 'partial', negative))) {
      reject('PRIVATE_DISCLOSURE', `Member ${i + 1} committed action receipt exceeds the allowlist`)
    }
    if (!belongsToAutonomousTrace(context, latent, oracle.trace) ||
        (negative && !belongsToAutonomousTrace(context, latent, negative.trace))) {
      reject('ACTION_DEPENDENT_DYNAMICS', `Member ${i + 1} commitment changes the autonomous world trace`)
    }
    return oracle
  })
  if (reasons.length > 0) return invalid()

  const artifacts = pair.latents.map((latent, i) => {
    const oracle = executions[i]
    for (const [start, outcome] of outcomes[i]) {
      const branch = start === feasible[i][0] ? oracle : runsAt(context, latent, start, 'partial', open)
      if (branch.trace.current.outcome !== outcome) {
        reject('ORACLE_REPLAY_MISMATCH', `Member ${i + 1} disagrees with exact search at tick ${start}`)
        break
      }
      if (!belongsToAutonomousTrace(context, latent, branch.trace)) {
        reject('ACTION_DEPENDENT_DYNAMICS', `Member ${i + 1} action changes the autonomous trace at tick ${start}`)
        break
      }
      if (!terminalReplayIsValid(context, 'partial', branch)) {
        reject('PRIVATE_DISCLOSURE', `Member ${i + 1} commitment receipt exceeds the allowlist at tick ${start}`)
        break
      }
    }
    const witness = runsAt(context, latent, witnesses[i].start, 'partial', open)
    const fullWitness = runsAt(context, latent, witnesses[i].start, 'full', open)
    const repeatOracle = runsAt(context, latent, feasible[i][0], 'partial', open)
    const repeat = runsAt(context, latent, witnesses[i].start, 'partial', open)
    if (witness.trace.current.outcome !== 'success' || fullWitness.trace.current.outcome !== 'success') {
      reject('ORACLE_REPLAY_MISMATCH', `Member ${i + 1} witness failed under a runner replay`)
    }
    if (!belongsToAutonomousTrace(context, latent, witness.trace) ||
        !belongsToAutonomousTrace(context, latent, fullWitness.trace)) {
      reject('ACTION_DEPENDENT_DYNAMICS', `Member ${i + 1} witness or sensor changes hidden dynamics`)
    }
    if (!terminalReplayIsValid(context, 'partial', witness) || !terminalReplayIsValid(context, 'full', fullWitness)) {
      reject('PRIVATE_DISCLOSURE', `Member ${i + 1} witness receipt exceeds the allowlist`)
    }
    if (digest(oracle) !== digest(repeatOracle) || digest(witness) !== digest(repeat)) {
      reject('NONDETERMINISTIC', `Member ${i + 1} fresh sessions disagree under identical commands`)
    }
    const latest = baselineStart(context, [history[i].at(-1)!], s.cutoff)
    const reappearance = reducedTraces[i].packets.find(packet => packet.outcome === 'running' && visible(packet))
    const baselineStarts = {
      latest, fixed: baselineStart(context, [], s.cutoff), immediate: s.cutoff,
      reobserve: reappearance ? baselineStart(context, [reappearance], reappearance.tick) : null,
    }
    const baselines = Object.fromEntries(Object.entries(baselineStarts).map(([name, start]) => {
      const run = runsAt(context, latent, start, 'partial', open)
      return [name, { start, outcome: run.trace.current.outcome, tick: run.trace.current.tick,
        actions: run.history.steps.map(step => step.action) }]
    }))
    return { latent, oracle, witness, fullWitness, baselines, passive: partial[i], full: full[i] }
  })
  if (reasons.length > 0) return invalid()
  return {
    status: 'HEADLESS_VALIDATED' as const, reasons, artifacts, feasible,
    certificate: {
      coverage: 'all registered start ticks replayed in the runner; one nonterminal WAIT edge and one irreversible commitment',
      cutoff: s.cutoff, deadline: s.deadline, decisionStride: s.stride, feasible,
      windows: feasible.map(starts => contiguousWindows(starts, s.stride)),
      outcomes: outcomes.map(table => Object.fromEntries(table)), checkedStarts: outcomes[0].size,
      hiddenAfterCutoffThrough: s.deadline, sharedStartCount: overlap.length, partial: limitedCertificate,
      full: fullCertificate, latestJointSuccessUpperBound: 0.5, witnesses,
      historyDigests: history.map(digest), reducedDigests: reducedTraces.map(digest),
      replayDigests: artifacts.map(item => ({ oracle: digest(item.oracle), witness: digest(item.witness) })),
    },
  }
}
