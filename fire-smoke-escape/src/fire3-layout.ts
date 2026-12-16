import type { Layout, Point, Tile } from './layout'

export const fire3Junction = [3, 5] as const
export const fire3Source = [3, 3] as const

export function buildFire3Layout(): Layout {
  const entry: readonly Point[] = [[1, 5], [2, 5], [3, 5], [1, 6], [2, 6], [3, 6]]
  const north: readonly Point[] = [[3, 2], [3, 3], [3, 4]]
  const east: readonly Point[] = [[4, 5], [5, 5], [6, 5], [7, 5]]
  const grid = Array.from({ length: 8 }, () => Array<Tile>(10).fill('WALL'))
  for (const [x, z] of [...entry, ...north, ...east]) grid[z][x] = 'FLOOR'
  grid[3][3] = 'FIRE_SOURCE'
  grid[1][3] = 'EXIT_A'
  grid[5][8] = 'EXIT_B'
  return {
    id: 'fire3', name: 'Fire3 · Junction', grid, spawn: fire3Junction, heading: 0,
    exits: { EXIT_A: [3, 1], EXIT_B: [8, 5] }, doors: [], zones: [],
    rooms: [
      { id: 'R1', name: 'Junction', anchor: fire3Junction, tiles: entry },
      { id: 'R2', name: 'North passage', anchor: fire3Source, tiles: north },
      { id: 'R3', name: 'East passage', anchor: [7, 5], tiles: east },
    ],
    wayfinding: [{ position: [3, 4], approach: 0, lines: ['EXIT B  →'] }],
  }
}
