import { SimulationClock } from './clock'
import { distanceToD, gateThroatDepth } from './route'
import { computeGateState, glassAt, integerMs, validateConfig, type Condition, type GateConfig, type GateState, type KnownRules } from './world'

export type Result = 'SUCCESS' | 'COLLISION' | 'TIMEOUT'
export type Stage = 'idle' | 'observe' | 'transit' | 'approach' | 'terminal'
export type Glass = 'TRANSPARENT' | 'OPAQUE'
export type VisibleGate = Pick<GateState, 'phaseName'> & { openPercent: number }
type PublicRules = Pick<GateConfig, 'deadlineMs' | 'passThreshold' | 'travelToDMs' | 'travelToEMs' | 'earliestDepartureMs'>
type Common = { timeMs: number; stage: Stage; glass: Glass | 'UNOBSERVED'; result: Result | null }
export type Observation = Common & {
  remainingMs: number; condition: Condition; rules: PublicRules | KnownRules
  gate: VisibleGate | 'HIDDEN'
}
type SnapshotBase = Common & { travelProgress: number; gateProgress: number }
type LimitedSnapshot = SnapshotBase & { mode: 'limited'; gateRenderState: 'HIDDEN' | GateState['phaseName']; openRatio?: number }
type DebugSnapshot = SnapshotBase & {
  mode: 'debug'; gateRenderState: 'HIDDEN' | GateState['phaseName']; openRatio?: number; phaseMs?: number
  arriveDAtMs: number | null; arriveEAtMs: number | null; reachedDAtMs: number | null; reachedEAtMs: number | null
  gateAudit: { timeMs: number; openRatio: number; passed: boolean } | null
}
export type RenderSnapshot = LimitedSnapshot | DebugSnapshot
export type Sample = Common & { gate: Observation['gate'] }
export type AgentAction = { type: 'WAIT'; durationMs: number } | { type: 'OBSERVE' } | { type: 'DEPART' }
export type JournalAction = AgentAction & { timeMs: number }
export type ResearcherLog = {
  version: 1; configId: string; condition: Condition; config: GateConfig; actions: JournalAction[]
  timeMs: number; trace: DebugSnapshot[]; result: Result | null; departedAtMs: number | null
}

const SAMPLE_INTERVAL_MS = 250

export class Simulator {
  readonly #clock = new SimulationClock()
  readonly #config: Readonly<GateConfig>
  readonly #id: string
  readonly #condition: Condition
  #stage: Stage = 'idle'
  #result: Result | null = null
  #departedAt: number | null = null
  #reachedD: number | null = null
  #reachedE: number | null = null
  #gateAudit: DebugSnapshot['gateAudit'] = null
  #actions: JournalAction[] = []
  #samples: Sample[] = []
  #trace: DebugSnapshot[] = []

  constructor(configId: string, config: GateConfig, condition: Condition) {
    validateConfig(config)
    this.#config = Object.freeze({ ...config })
    this.#id = configId
    this.#condition = condition
  }

  get timeMs() { return this.#clock.timeMs }
  get stage() { return this.#stage }
  get canDepart() {
    return this.#stage === 'observe' && this.timeMs >= (this.#config.earliestDepartureMs ?? 0)
  }
  get #arriveD() { return this.#departedAt === null ? null : this.#departedAt + this.#config.travelToDMs }
  get #arriveE() { return this.#departedAt === null ? null : this.#departedAt + this.#config.travelToEMs }

  start() {
    if (this.#stage !== 'idle') return
    this.#stage = 'observe'
    this.#record('boundary')
  }

  depart() {
    if (!this.canDepart) return false
    this.#closePassiveWait()
    this.#actions.push({ type: 'DEPART', timeMs: this.timeMs })
    this.#departedAt = this.timeMs
    this.#stage = 'transit'
    this.#record('boundary')
    return true
  }

  #closePassiveWait() {
    const prev = this.#actions.at(-1)
    const anchored = prev ? prev.timeMs + (prev.type === 'WAIT' ? prev.durationMs : 0) : 0
    if (this.timeMs > anchored) this.#actions.push({ type: 'WAIT', timeMs: anchored, durationMs: this.timeMs - anchored })
  }

  wait(durationMs: number): Sample[] {
    integerMs(durationMs)
    if (this.#stage !== 'observe') return []
    this.#closePassiveWait()
    const from = this.timeMs
    const length = this.#samples.length
    this.advanceBy(durationMs)
    this.#actions.push({ type: 'WAIT', timeMs: from, durationMs })
    return structuredClone(this.#samples.slice(length))
  }

  observeAction() {
    if (this.#stage !== 'idle' && this.#departedAt === null) this.#closePassiveWait()
    this.#actions.push({ type: 'OBSERVE', timeMs: this.timeMs })
    return this.observe()
  }

  advanceBy(deltaMs: number): void {
    integerMs(deltaMs)
    if (this.#stage === 'idle' || this.#stage === 'terminal') return
    const c = this.#config
    const end = this.timeMs + Math.min(deltaMs, c.deadlineMs - this.timeMs)
    // A 45 s episode visits at most 45,000 integer ticks. Logging uses a fixed
    // sampling grid and exact public transitions, independent of update batches.
    while (this.timeMs < end && this.#result === null) {
      const next = this.timeMs + 1
      this.#clock.advanceTo(next)
      let boundary = false
      if (next === this.#arriveE && this.#reachedD !== null) {
        this.#reachedE = next
        this.#finish('SUCCESS')
        boundary = true
      } else if (next === c.deadlineMs) {
        this.#finish('TIMEOUT')
        boundary = true
      } else if (next === this.#arriveD) {
        this.#reachedD = next
        const { openRatio } = computeGateState(next, c)
        this.#gateAudit = { timeMs: next, openRatio, passed: openRatio >= c.passThreshold }
        if (this.#gateAudit.passed) this.#stage = 'approach'
        else this.#finish('COLLISION')
        boundary = true
      }
      this.#record(boundary ? 'boundary' : next % SAMPLE_INTERVAL_MS === 0 ? 'grid' : 'edge')
    }
  }

  #finish(result: Result) {
    this.#result = result
    this.#stage = 'terminal'
  }

  #common(): Common {
    const glass = this.#stage !== 'idle' && glassAt(this.timeMs, this.#config) ? 'TRANSPARENT' : 'OPAQUE'
    return { timeMs: this.timeMs, stage: this.#stage, result: this.#result,
      glass: this.#departedAt === null ? glass : 'UNOBSERVED' }
  }

  #visible(common: Common) {
    if (this.#stage === 'observe') return common.glass === 'TRANSPARENT'
    if (this.#reachedD === null || this.#result === 'SUCCESS') return false
    const elapsedSinceD = this.timeMs - this.#reachedD
    return elapsedSinceD * distanceToD <= gateThroatDepth * this.#config.travelToDMs
  }

  observe(): Observation {
    const c = this.#config
    const common = this.#common()
    const gate = this.#sample(common).gate
    const publicRules = { deadlineMs: c.deadlineMs, passThreshold: c.passThreshold,
      travelToDMs: c.travelToDMs, travelToEMs: c.travelToEMs,
      ...(c.earliestDepartureMs === undefined ? {} : { earliestDepartureMs: c.earliestDepartureMs }) }
    const { gatePhaseOffsetMs, ...knownRules } = c
    return { ...common, gate, condition: this.#condition, remainingMs: c.deadlineMs - this.timeMs,
      rules: this.#condition === 'known'
        ? (c.worldId === 'world-b' || c.worldId === 'world-c') ? knownRules : { ...c }
        : publicRules }
  }

  #sample(common = this.#common()): Sample {
    if (!this.#visible(common)) return { ...common, gate: 'HIDDEN' }
    const { phaseName, openRatio } = computeGateState(this.timeMs, this.#config)
    return { ...common, gate: { phaseName, openPercent: Math.round(openRatio * 20) * 5 } }
  }

  snapshot(mode: 'limited'): LimitedSnapshot
  snapshot(mode: 'debug'): DebugSnapshot
  snapshot(mode: 'limited' | 'debug'): RenderSnapshot
  snapshot(mode: 'limited' | 'debug'): RenderSnapshot {
    const common = this.#common()
    const base: SnapshotBase = { ...common,
      travelProgress: this.#departedAt === null ? 0 : (this.timeMs - this.#departedAt) / this.#config.travelToEMs,
      gateProgress: this.#config.travelToDMs / this.#config.travelToEMs }
    const visible = this.#stage !== 'idle' && (mode === 'debug' || this.#visible(common))
    const gate = visible ? computeGateState(this.timeMs, this.#config) : null
    const renderGate = gate ? { gateRenderState: gate.phaseName, openRatio: gate.openRatio } : { gateRenderState: 'HIDDEN' as const }
    if (mode === 'limited') return { ...base, ...renderGate, mode }
    const glass = this.#stage !== 'idle' && glassAt(this.timeMs, this.#config) ? 'TRANSPARENT' : 'OPAQUE'
    return { ...base, ...renderGate, glass, mode, ...(gate && { phaseMs: gate.phaseMs }),
      arriveDAtMs: this.#arriveD, arriveEAtMs: this.#arriveE, reachedDAtMs: this.#reachedD,
      reachedEAtMs: this.#reachedE, gateAudit: this.#gateAudit && { ...this.#gateAudit } }
  }

  #record(reason: 'boundary' | 'grid' | 'edge') {
    const common = this.#common()
    const prev = this.#samples.at(-1)
    const isGlassEdge = prev?.glass !== common.glass
    const visible = this.#visible(common)
    const isVisibilityEdge = prev !== undefined && visible !== (prev.gate !== 'HIDDEN')
    const isGateEdge = visible && prev?.gate !== 'HIDDEN' &&
      prev?.gate.phaseName !== computeGateState(this.timeMs, this.#config).phaseName
    const groundPhase = computeGateState(this.timeMs, this.#config).phaseName
    const rawGlass = glassAt(this.timeMs, this.#config) ? 'TRANSPARENT' : 'OPAQUE'
    const lastTruth = this.#trace.at(-1)
    if (reason !== 'edge' || groundPhase !== lastTruth?.gateRenderState || rawGlass !== lastTruth?.glass) {
      this.#trace.push(this.snapshot('debug'))
    }
    if (reason === 'boundary' || isGlassEdge || isVisibilityEdge || isGateEdge || (reason === 'grid' && visible)) {
      this.#samples.push(this.#sample(common))
    }
  }

  get observationCount() { return this.#samples.length }
  observationsSince(index: number) { return structuredClone(this.#samples.slice(index)) }

  agentLog() {
    if (this.#stage !== 'idle' && this.#departedAt === null) this.#closePassiveWait()
    return { version: 1, condition: this.#condition, rules: this.observe().rules,
      actions: structuredClone(this.#actions), observations: structuredClone(this.#samples), result: this.#result }
  }

  researcherLog(): ResearcherLog {
    if (this.#stage !== 'idle' && this.#departedAt === null) this.#closePassiveWait()
    return { version: 1, configId: this.#id, condition: this.#condition, config: { ...this.#config },
      actions: structuredClone(this.#actions), trace: structuredClone(this.#trace),
      timeMs: this.timeMs, departedAtMs: this.#departedAt, result: this.#result }
  }
}

export function replay(log: ResearcherLog): Simulator {
  if (log.version !== 1) throw new Error('Unsupported replay version')
  const sim = new Simulator(log.configId, log.config, log.condition)
  if (log.trace.length > 0) sim.start()
  for (const action of log.actions) {
    if (action.timeMs < sim.timeMs || action.timeMs > log.timeMs) throw new Error('Inconsistent replay time')
    if (action.timeMs > sim.timeMs) sim.advanceBy(action.timeMs - sim.timeMs)
    if (sim.timeMs !== action.timeMs) throw new Error('Replay action occurs after terminal state')
    if (action.type === 'WAIT') sim.wait(action.durationMs)
    else if (action.type === 'DEPART') {
      if (!sim.depart()) throw new Error('Invalid replay departure')
    } else if (action.type === 'OBSERVE') sim.observeAction()
    else throw new Error('Unknown replay action')
  }
  sim.advanceBy(log.timeMs - sim.timeMs)
  if (sim.timeMs !== log.timeMs || sim.researcherLog().result !== log.result) throw new Error('Replay result mismatch')
  return sim
}
