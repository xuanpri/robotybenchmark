import worldA from '../../configs/world-a.json'
import worldB from '../../configs/world-b.json'

export type GateConfig = typeof worldA
export type Condition = 'known' | 'unknown'
export type WorldId = 'world-a' | 'world-b'
export type GatePhase = 'OPENING' | 'OPEN' | 'CLOSING' | 'CLOSED'
export type GateState = { phaseName: GatePhase; openRatio: number; phaseMs: number }
export const worlds = { 'world-a': Object.freeze(worldA), 'world-b': Object.freeze(worldB) }
export const mod = (n: number, period: number) => ((n % period) + period) % period
export const gatePeriod = (c: GateConfig) =>
  c.openingDurationMs + c.openHoldDurationMs + c.closingDurationMs + c.closedHoldDurationMs

export function integerMs(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Expected nonnegative integer milliseconds')
  return value
}

export function validateConfig(c: GateConfig): void {
  const durations = [c.deadlineMs, c.glassPeriodMs, c.glassTransparentMs, c.openingDurationMs,
    c.openHoldDurationMs, c.closingDurationMs, c.closedHoldDurationMs, c.travelToDMs, c.travelToEMs]
  if (durations.some(ms => integerMs(ms) === 0) || c.glassTransparentMs >= c.glassPeriodMs ||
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
