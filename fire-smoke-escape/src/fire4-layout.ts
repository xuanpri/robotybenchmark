import type { Layout, Point, Tile } from './layout'

export type Fire4Side = 'A' | 'B'
export const fire4Junction = [5, 4] as const

export function buildFire4Layout(side: Fire4Side): Layout {
  const grid = Array.from({ length: 8 }, () => Array<Tile>(11).fill('WALL'))
  const west: readonly Point[] = [[2, 2], [2, 3], [2, 4], [3, 4], [4, 4]]
  const east: readonly Point[] = [[8, 2], [8, 3], [8, 4], [7, 4], [6, 4]]
  const landing: readonly Point[] = [fire4Junction, [5, 5], [5, 6]]
  for (const [x, z] of [...west, ...east, ...landing]) grid[z][x] = 'FLOOR'
  grid[1][2] = 'EXIT_A'
  grid[1][8] = 'EXIT_B'
  grid[2][side === 'A' ? 2 : 8] = 'FIRE_SOURCE'
  return {
    id: 'fire4', name: 'Fire4 · Offset Junction', grid, rooms: [
      { id: 'R1', name: 'Junction', anchor: fire4Junction, tiles: landing },
      { id: 'R2', name: 'West passage', anchor: [2, 2], tiles: west },
      { id: 'R3', name: 'East passage', anchor: [8, 2], tiles: east },
    ],
    doors: [], zones: [], exits: { EXIT_A: [2, 1], EXIT_B: [8, 1] }, spawn: fire4Junction, heading: 0,
    wayfinding: [{ position: fire4Junction, approach: 0, wallMounted: true, lines: ['←  EXIT A', 'EXIT B  →'] }],
  }
}
