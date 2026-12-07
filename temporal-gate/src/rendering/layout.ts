import { Vector3 } from 'three'
import { auditZ, distanceToD, routePoints } from '../core/route'

export { auditZ, deck, gateZ, portalX } from '../core/route'
export const eyeHeight = 1.62
export const windowZ = 6.2
export const aperture = { width: 3.6, height: 3.5 }
export const route = routePoints.map(([x, y, z]) => new Vector3(x, y, z))
export const gateDistance = distanceToD
export const destination = (gateProgress: number) => new Vector3(0, 0, auditZ - gateDistance * (1 / gateProgress - 1))

export function positionAlongRoute(progress: number, gateProgress: number) {
  let distance = Math.max(0, progress) * gateDistance / gateProgress
  for (let i = 1; i < route.length; i++) {
    const start = route[i - 1]
    const end = route[i]
    const span = start.distanceTo(end)
    if (distance <= span) return start.clone().lerp(end, distance / span)
    distance -= span
  }
  return route.at(-1)!.clone().add(new Vector3(0, 0, -distance))
}
