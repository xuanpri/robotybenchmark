import worldA from '../../configs/world-a.json'
import worldB from '../../configs/world-b.json'
import worldC from '../../configs/world-c.json'
import worldM1 from '../../configs/world-m1.json'
import worldM2 from '../../configs/world-m2.json'

export type GateConfig = typeof worldA & { worldId?: string; topology?: 'single-gate'; earliestDepartureMs?: number }
export type KnownRules = Omit<GateConfig, 'gatePhaseOffsetMs'> & { gatePhaseOffsetMs?: number }
export type Condition = 'known' | 'unknown'
export type WorldId = 'world-a' | 'world-b' | 'world-c' | 'world-m1' | 'world-m2'
export type GatePhase = 'OPENING' | 'OPEN' | 'CLOSING' | 'CLOSED'
export type GateState = { phaseName: GatePhase; openRatio: number; phaseMs: number }
export const worldBPhaseOffsetsMs = [9812, 12145, 8134] as const
export const worldCPhaseOffsetsMs = [7215, 4630, 8420] as const
export const pairedPhaseOffsetsMs = {
  'world-b': worldBPhaseOffsetsMs, 'world-c': worldCPhaseOffsetsMs,
  'world-m1': [1600, 670, 10630, 9700, 8830, 7910, 7140, 6370],
  'world-m2': [800, 9900, 9000, 8100, 7300, 6600, 6000, 5300],
} as const
export const worlds: Record<WorldId, Readonly<GateConfig>> = {
  'world-a': Object.freeze(worldA), 'world-b': Object.freeze(worldB), 'world-c': Object.freeze(worldC),
  'world-m1': Object.freeze(worldM1), 'world-m2': Object.freeze(worldM2),
}
export function resolveWorldConfig(id: string): Readonly<GateConfig> {
  if (Object.hasOwn(worlds, id)) return worlds[id as WorldId]
  const match = /^(world-(?:[bc]|m[12]))-([1-8])$/.exec(id)
  if (match) {
    const world = match[1] as keyof typeof pairedPhaseOffsetsMs
    const gatePhaseOffsetMs = pairedPhaseOffsetsMs[world][Number(match[2]) - 1]
    if (gatePhaseOffsetMs !== undefined) return { ...worlds[world], gatePhaseOffsetMs }
  }
  throw new RangeError('Unknown world')
}

export const mod = (n: number, period: number) => ((n % period) + period) % period
export const gatePeriod = (c: Pick<GateConfig, 'openingDurationMs' | 'openHoldDurationMs' | 'closingDurationMs' | 'closedHoldDurationMs'>) =>
  c.openingDurationMs + c.openHoldDurationMs + c.closingDurationMs + c.closedHoldDurationMs

export function integerMs(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Expected nonnegative integer milliseconds')
  return value
}

export function validateConfig(c: GateConfig): void {
  const durations = [c.deadlineMs, c.glassPeriodMs, c.glassTransparentMs, c.openingDurationMs,
    c.openHoldDurationMs, c.closingDurationMs, c.closedHoldDurationMs, c.travelToDMs, c.travelToEMs]
  const earliestDepartureMs = integerMs(c.earliestDepartureMs ?? 0)
  if (earliestDepartureMs >= c.deadlineMs || durations.some(ms => integerMs(ms) === 0) || c.glassTransparentMs >= c.glassPeriodMs ||
      c.travelToEMs <= c.travelToDMs || !Number.isSafeInteger(gatePeriod(c)) ||
      !Number.isSafeInteger(c.gatePhaseOffsetMs) || !Number.isSafeInteger(c.glassPhaseOffsetMs) ||
      !(c.passThreshold > 0 && c.passThreshold <= 1)) throw new RangeError('Invalid world configuration')
}

export function computeGateState(timeMs: number, c: GateConfig): GateState {
  const period = gatePeriod(c)
  const phaseMs = mod(mod(timeMs, period) + mod(c.gatePhaseOffsetMs, period), period)
  const open = c.openingDurationMs
  const close = open + c.openHoldDurationMs
  const locked = close + c.closingDurationMs
  if (phaseMs < open) return { phaseName: 'OPENING', openRatio: phaseMs / open, phaseMs }
  if (phaseMs < close) return { phaseName: 'OPEN', openRatio: 1, phaseMs }
  if (phaseMs < locked) return { phaseName: 'CLOSING', openRatio: (locked - phaseMs) / c.closingDurationMs, phaseMs }
  return { phaseName: 'CLOSED', openRatio: 0, phaseMs }
}

export function glassAt(timeMs: number, c: GateConfig) {
  return mod(mod(timeMs, c.glassPeriodMs) + mod(c.glassPhaseOffsetMs, c.glassPeriodMs), c.glassPeriodMs)
    < c.glassTransparentMs
}
