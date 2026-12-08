import { gateFor, gateIds, type CrossLimitedSnapshot, type GateId, type Place } from './simulator'

export const crossImageLimit = 50
export type CrossCamera = 'E' | 'P'
export type CrossFrame = {
  timeMs: number; location: Place; observedGates: GateId[]; imageUrl: string
}

export function apiFrameMetadata(snapshot: CrossLimitedSnapshot): Omit<CrossFrame, 'imageUrl'> | null {
  if (snapshot.stage !== 'decision' || snapshot.location === 'TRANSIT') return null
  const observedGates = gateIds.filter(id => snapshot.gates[id] !== 'HIDDEN')
  if (!observedGates.length) return null
  return { timeMs: snapshot.timeMs, location: snapshot.location, observedGates }
}

export function apiFramesForRequest(history: readonly CrossFrame[], current: CrossLimitedSnapshot): CrossFrame[] {
  if (current.stage !== 'decision' || current.location === 'TRANSIT') return []
  const departedGates = new Set(current.visited.filter(room => room !== current.location).map(gateFor))
  const retained = history.filter(frame => frame.timeMs <= current.timeMs &&
    frame.observedGates.some(gate => !departedGates.has(gate)))
    .sort((a, b) => a.timeMs - b.timeMs)
  if (retained.length <= crossImageLimit) return retained
  const prior = retained.slice(0, -12)
  const recent = retained.slice(-12)
  const slots = crossImageLimit - recent.length
  const spread = Array.from({ length: slots }, (_, i) =>
    prior[Math.round(i * (prior.length - 1) / (slots - 1))])
  return [...spread, ...recent]
}
