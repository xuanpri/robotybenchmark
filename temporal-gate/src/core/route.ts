export const deck = 4.6
export const gateZ = -12.2
export const auditZ = -9.8
export const portalX = -5.53

export const routePoints = [
  [0, deck, 10],
  [-6.7, deck, 10],
  [-6.7, 0, .4],
  [-6.7, 0, -9.8],
  [0, 0, auditZ],
] as const

const lengths = routePoints.slice(1).map(([x, y, z], i) => {
  const [px, py, pz] = routePoints[i]
  return Math.hypot(x - px, y - py, z - pz)
})
export const distanceToD = lengths.reduce((sum, length) => sum + length, 0)
export const exitArmStartDistance = distanceToD - lengths.at(-1)!
export const gateThroatDepth = auditZ - gateZ
