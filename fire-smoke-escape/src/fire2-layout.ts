import type { Layout, Point, Room, Tile } from './layout'

export const fire2Junction = [5, 6] as const
export const fire2DecoyCutoff = [8, 6] as const

export function buildFire2Layout(): Layout {
  const grid = Array.from({ length: 12 }, () => Array<Tile>(14).fill('WALL'))
  function area(minX: number, minZ: number, maxX: number, maxZ: number): Point[] {
    const points: Point[] = []
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        grid[z][x] = 'FLOOR'
        points.push([x, z])
      }
    }
    return points
  }
  const rooms: Room[] = [
    { id: 'R1', name: 'Entry hall', anchor: [2, 6], tiles: area(1, 5, 3, 7) },
    { id: 'R2', name: 'Electrical room', anchor: [8, 4], tiles: area(8, 3, 10, 4) },
    { id: 'R3', name: 'Service bay', anchor: [10, 7], tiles: area(9, 7, 10, 7) },
    { id: 'R4', name: 'Lower hall', anchor: [8, 10], tiles: area(6, 9, 10, 10) },
  ]
  area(3, 6, 11, 6)
  area(5, 7, 5, 9)
  area(5, 9, 12, 9)
  const doors = [{ id: 'D1', position: [8, 5], axis: 'z' }] as const
  const exits = { EXIT_A: [11, 6], EXIT_B: [12, 9] } as const
  grid[4][8] = 'FIRE_SOURCE'
  grid[5][8] = 'DOOR'
  grid[6][11] = 'EXIT_A'
  grid[9][12] = 'EXIT_B'
  return {
    id: 'fire2', name: 'Fire2 · Service Corridor', grid, rooms, doors, exits, spawn: [2, 6], heading: 1,
    zones: [],
    wayfinding: [
      { position: [6, 6], approach: 1, lines: ['EXIT A  ↑', 'EXIT B  →'] },
      { position: [5, 9], approach: 2, lines: ['EXIT B  ←'] },
    ],
  }
}
