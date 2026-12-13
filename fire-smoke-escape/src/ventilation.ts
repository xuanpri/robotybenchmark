import { directions, key, type Heading, type Layout, type Point } from './layout'
import { distanceField, type Field, type Rules } from './simulator'

export type Ventilation = {
  window: { position: Point; wall: Heading; opensAt: number }
  wind: { heading: Heading; strength: 1 | 2 }
  doors: Readonly<Record<string, number>>
}

export const windNames = ['north', 'east', 'south', 'west'] as const
export const windowOpen = (ventilation: Ventilation, step: number) => step >= ventilation.window.opensAt
export const doorOpen = (ventilation: Ventilation, door: string, step: number) =>
  step >= (ventilation.doors[door] ?? Infinity)

export function ventilationAt(ventilation: Ventilation, step: number) {
  const open = windowOpen(ventilation, step)
  return {
    windowOpen: open,
    wind: open ? { toward: windNames[ventilation.wind.heading], strength: ventilation.wind.strength } : null,
    openDoors: Object.keys(ventilation.doors).filter(id => doorOpen(ventilation, id, step)),
  }
}

export function ventilatedFields(layout: Layout, source: Point, rules: Rules, ventilation: Ventilation) {
  const doors = new Map(layout.doors.map(door => [key(door.position), door.id]))
  const [windX, windZ] = directions[ventilation.wind.heading]
  const closedDoor = (to: Point, time: number) => {
    const door = doors.get(key(to))
    return door !== undefined && !doorOpen(ventilation, door, time)
  }
  const windEffect = (to: Point, from: Point, time: number) => windowOpen(ventilation, time)
    ? ventilation.wind.strength * ((from[0] - to[0]) * windX + (from[1] - to[1]) * windZ)
    : 0

  const fireArrival = distanceField(layout, source, (to, from, ignition) => {
    // An already-burning cell makes progress toward its neighbor while the door or wind can change.
    // Starting earlier always gives at least as much elapsed time at the same tick.
    for (let elapsed = 1; ; elapsed++) {
      const time = ignition + elapsed
      const duration = rules.spreadInterval + (closedDoor(to, time) ? rules.doorDelay : 0) + windEffect(to, from, time)
      if (elapsed >= duration) return elapsed
    }
  })

  const cached = new Map<string, Field>()
  function smokeDistanceAt(time: number) {
    const current = ventilationAt(ventilation, time)
    const signature = `${current.windowOpen}:${current.openDoors.join(',')}`
    let field = cached.get(signature)
    if (!field) {
      field = distanceField(layout, source, (to, from) =>
        Math.max(.25, 1 + windEffect(to, from, time) / 2) + (closedDoor(to, time) ? rules.doorResistance : 0))
      cached.set(signature, field)
    }
    return field
  }
  return { fireArrival, smokeDistance: smokeDistanceAt(0), smokeDistanceAt }
}
