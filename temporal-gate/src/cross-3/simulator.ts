import preset from '../../configs/world-cross-3.json'
import hardPreset from '../../configs/world-cross-3-hard.json'
import { SimulationClock } from '../core/clock'
import { integerMs, mod, type GatePhase } from '../core/world'

export const roomIds = ['R1', 'R2', 'R3'] as const
export const gateIds = ['D1', 'D2', 'D3'] as const
export type RoomId = typeof roomIds[number]
export type GateId = typeof gateIds[number]
export type Place = 'A' | RoomId
type Visibility = 'window-limited' | 'always-visible' | 'panorama-unshielded'
type GateRule = {
  roomId: RoomId; openingDurationMs: number; openHoldDurationMs: number; closingDurationMs: number
  closedHoldDurationMs: number; phaseOffsetMs: number; travelFromAMs: number; exitRoomMs: number
}
export type CrossConfig = {
  worldId: 'world-cross-3' | 'world-cross-3-hard'; topology: 'cross-3'; deadlineMs: number; sampleIntervalMs: number
  interiorGateVisible: boolean; passThreshold: number; enterRoomMs: number
  glass: { periodMs: number; transparentMs: number; phaseOffsetMs: number }
  gates: Record<GateId, GateRule>
  travelBetweenMs: { [R in RoomId]: Record<Exclude<RoomId, R>, number> }
  pairedOffsetPresets: (Record<GateId, number> & { name: string })[]
}
export type CrossAction = { type: 'WAIT'; durationMs: number } | { type: 'GO_TO'; targetRoomId: RoomId }
export type CrossResult = 'SUCCESS' | 'COLLISION' | 'TIMEOUT'
export type GateReading = { openRatio: number; phaseName: GatePhase }
type Truth = GateReading & { phaseMs: number; periodMs: number }
export type Move = { from: Place; to: RoomId; startMs: number; outMs: number | null; inMs: number; arriveMs: number }
export type Audit = GateReading & { gate: GateId; kind: 'exit' | 'enter'; timeMs: number; passed: boolean }
type View = {
  timeMs: number; stage: 'idle' | 'decision' | 'transit' | 'terminal'; result: CrossResult | null
  location: Place | 'TRANSIT'; anchor: Place; visited: readonly RoomId[]
  glass: 'TRANSPARENT' | 'OPAQUE' | 'UNOBSERVED'; move: Move | null
  deadlineMs: number; recentAudit: Pick<Audit, 'gate' | 'kind' | 'timeMs' | 'passed'> | null
}
export type CrossLimitedSnapshot = View & { mode: 'limited'; gates: Record<GateId, GateReading | 'HIDDEN'> }
export type CrossResearchSnapshot = View & { mode: 'debug'; gates: Record<GateId, Truth>; audits: Audit[] }
export type CrossSnapshot = CrossLimitedSnapshot | CrossResearchSnapshot

const worlds = [preset, hardPreset] as CrossConfig[]
export const seedNames = preset.pairedOffsetPresets.map(p => p.name)
export const hardSeedNames = hardPreset.pairedOffsetPresets.map(p => p.name)
export const gateFor = (room: RoomId): GateId => gateIds[roomIds.indexOf(room)]
export const waitStepMs = 100

function positiveMs(value: number) {
  if (!integerMs(value)) throw new RangeError('Expected a positive duration')
}
function validate(config: CrossConfig) {
  if (config.topology !== 'cross-3' || !(config.passThreshold > 0 && config.passThreshold <= 1)) {
    throw new RangeError('Invalid Cross-3 configuration')
  }
  positiveMs(config.deadlineMs)
  positiveMs(config.sampleIntervalMs)
  positiveMs(config.enterRoomMs)
  positiveMs(config.glass.periodMs)
  positiveMs(config.glass.transparentMs)
  if (config.glass.transparentMs >= config.glass.periodMs || !Number.isSafeInteger(config.glass.phaseOffsetMs)) {
    throw new RangeError('Invalid observation window')
  }
  for (const id of roomIds) {
    const g = config.gates[gateFor(id)]
    for (const duration of [g.openingDurationMs, g.openHoldDurationMs, g.closingDurationMs,
      g.closedHoldDurationMs, g.travelFromAMs, g.exitRoomMs]) positiveMs(duration)
    if (g.roomId !== id || !Number.isSafeInteger(g.phaseOffsetMs)) throw new RangeError('Invalid gate assignment')
    for (const other of roomIds) {
      if (other !== id) positiveMs(between(config, id, other))
    }
  }
}

export function crossConfig(seed = 'seed-1'): CrossConfig {
  const world = worlds.find(config => config.pairedOffsetPresets.some(option => option.name === seed))
  if (!world) throw new RangeError('Unknown Cross-3 phase preset')
  const offsets = world.pairedOffsetPresets.find(option => option.name === seed)!
  const config = structuredClone(world)
  for (const gate of gateIds) config.gates[gate].phaseOffsetMs = offsets[gate]
  return config
}

function between(config: CrossConfig, from: RoomId, to: RoomId) {
  if (from === to) throw new RangeError('Target must be another room')
  return (config.travelBetweenMs[from] as Partial<Record<RoomId, number>>)[to]!
}

export function readingAt(gate: GateRule, timeMs: number): Truth {
  const open = gate.openingDurationMs
  const close = open + gate.openHoldDurationMs
  const shut = close + gate.closingDurationMs
  const periodMs = shut + gate.closedHoldDurationMs
  const p = mod(timeMs + gate.phaseOffsetMs, periodMs)
  const phaseName = p < open ? 'OPENING' : p < close ? 'OPEN' : p < shut ? 'CLOSING' : 'CLOSED'
  const openRatio = p < open ? p / open : p < close ? 1 : p < shut ? (shut - p) / gate.closingDurationMs : 0
  return { openRatio, phaseName, phaseMs: p, periodMs }
}

export function planMove(config: CrossConfig, from: Place, to: RoomId, startMs: number): Move {
  const outMs = from === 'A' ? null : startMs + config.gates[gateFor(from)].exitRoomMs
  const inMs = from === 'A' ? startMs + config.gates[gateFor(to)].travelFromAMs
    : outMs! + between(config, from, to)
  return { from, to, startMs, outMs, inMs, arriveMs: inMs + config.enterRoomMs }
}

export class CrossSimulator {
  readonly #clock = new SimulationClock()
  readonly #config: CrossConfig
  readonly #visited: RoomId[] = []
  readonly #audits: Audit[] = []
  #anchor: Place = 'A'
  #stage: View['stage'] = 'idle'
  #result: CrossResult | null = null
  #move: Move | null = null

  constructor(config: CrossConfig = crossConfig()) {
    validate(config)
    this.#config = structuredClone(config)
  }

  get timeMs() { return this.#clock.timeMs }
  get stage() { return this.#stage }
  get result() { return this.#result }
  get anchor() { return this.#anchor }
  get move(): Readonly<Move> | null { return this.#move && { ...this.#move } }

  start() {
    if (this.#stage === 'idle') this.#stage = 'decision'
  }

  begin(target: RoomId) {
    if (!roomIds.includes(target) || this.#stage !== 'decision' || this.#visited.includes(target)) {
      throw new RangeError('GO_TO requires a decision state and an unvisited room')
    }
    this.#move = planMove(this.#config, this.#anchor, target, this.timeMs)
    this.#stage = 'transit'
  }

  #finish(result: CrossResult) {
    this.#result = result
    this.#stage = 'terminal'
  }

  #audit(gate: GateId, kind: Audit['kind']) {
    const { phaseName, openRatio } = readingAt(this.#config.gates[gate], this.timeMs)
    const passed = openRatio >= this.#config.passThreshold
    this.#audits.push({ gate, kind, timeMs: this.timeMs, openRatio, phaseName, passed })
    if (!passed) this.#finish('COLLISION')
  }

  advanceTo(timeMs: number) {
    integerMs(timeMs)
    if (timeMs < this.timeMs) throw new RangeError('Clock cannot run backwards')
    if (this.#stage === 'idle' || this.#stage === 'terminal') return
    const deadline = this.#config.deadlineMs
    const end = Math.min(deadline, timeMs)
    const move = this.#move
    if (!move) {
      this.#clock.advanceTo(end)
      if (end === deadline) this.#finish('TIMEOUT')
      return
    }
    const events = [move.outMs, move.inMs, move.arriveMs, deadline]
      .filter((t): t is number => t !== null && t > this.timeMs && t <= end)
      .sort((a, b) => a - b)
    for (const t of events) {
      this.#clock.advanceTo(t)
      if (t === move.arriveMs && (t < deadline || this.#visited.length === 2)) {
        this.#anchor = move.to
        this.#visited.push(move.to)
        this.#move = null
        if (this.#visited.length === 3) this.#finish('SUCCESS')
        else this.#stage = 'decision'
        return
      }
      if (t === deadline) {
        this.#finish('TIMEOUT')
        return
      }
      if (t === move.outMs && move.from !== 'A') this.#audit(gateFor(move.from), 'exit')
      if (t === move.inMs) this.#audit(gateFor(move.to), 'enter')
      if (this.#result) return
    }
    this.#clock.advanceTo(end)
  }

  step(action: CrossAction, visibility: Visibility = 'window-limited') {
    if (this.#stage !== 'decision') throw new RangeError('Action requires a decision state')
    const samples: CrossLimitedSnapshot[] = []
    if (action.type === 'GO_TO') {
      this.begin(action.targetRoomId)
      this.advanceTo(this.#move!.arriveMs)
    } else {
      positiveMs(action.durationMs)
      if (action.durationMs % waitStepMs !== 0) throw new RangeError('WAIT must be a multiple of 100 ms')
      const end = Math.min(this.timeMs + action.durationMs, this.#config.deadlineMs)
      const interval = this.#config.sampleIntervalMs
      for (let t = this.timeMs + interval; t < end; t += interval) {
        this.advanceTo(t)
        samples.push(this.snapshot('limited', visibility))
      }
      this.advanceTo(end)
      samples.push(this.snapshot('limited', visibility))
    }
    return { samples, observation: this.snapshot('limited', visibility) }
  }

  snapshot(mode: 'limited', visibility?: Visibility): CrossLimitedSnapshot
  snapshot(mode: 'debug'): CrossResearchSnapshot
  snapshot(mode: 'limited' | 'debug', visibility: Visibility = 'window-limited'): CrossSnapshot {
    const seated = this.#stage !== 'idle' && !this.#move
    const inA = seated && this.#anchor === 'A'
    const optics = this.#config.glass
    const clear = mod(this.timeMs + optics.phaseOffsetMs, optics.periodMs) < optics.transparentMs
    const recent = this.#audits.at(-1)
    const common: View = {
      timeMs: this.timeMs, stage: this.#stage, result: this.#result,
      location: this.#move ? 'TRANSIT' : this.#anchor, anchor: this.#anchor, visited: [...this.#visited],
      glass: inA ? (clear ? 'TRANSPARENT' : 'OPAQUE') : 'UNOBSERVED',
      move: this.#move && { ...this.#move }, deadlineMs: this.#config.deadlineMs,
      recentAudit: recent && { gate: recent.gate, kind: recent.kind, timeMs: recent.timeMs, passed: recent.passed } || null,
    }
    if (mode === 'debug') {
      const gates = Object.fromEntries(gateIds.map(id => [id, readingAt(this.#config.gates[id], this.timeMs)])) as Record<GateId, Truth>
      return { ...common, mode, gates, audits: this.#audits.map(audit => ({ ...audit })) }
    }
    const gates: CrossLimitedSnapshot['gates'] = { D1: 'HIDDEN', D2: 'HIDDEN', D3: 'HIDDEN' }
    for (const id of gateIds) {
      if ((seated && visibility === 'panorama-unshielded') ||
          (inA && (clear || visibility === 'always-visible')) ||
          (seated && this.#config.interiorGateVisible && this.#anchor === this.#config.gates[id].roomId)) {
        const { phaseName, openRatio } = readingAt(this.#config.gates[id], this.timeMs)
        gates[id] = { phaseName, openRatio }
      }
    }
    return { ...common, mode, gates }
  }
}
