import type { Layout, Point, Tile } from './layout'

export type Fire5Side = 'A' | 'B'
export const fire5Junction = [6, 5] as const
export const fire5Source = [6, 2] as const
export const fire5OpeningStep = 7

export function buildFire5Layout(hazardSide: Fire5Side): Layout {
  const grid = Array.from({ length: 8 }, () => Array<Tile>(13).fill('WALL'))
  const horizontal = (z: number) => Array.from({ length: 9 }, (_, index) => [index + 2, z] as const)
  const west: Point[] = [[2, 2], [2, 3], [2, 4], [2, 5]]
  const east: Point[] = [[10, 2], [10, 3], [10, 4], [10, 5]]
  const gallery = horizontal(2)
  const lobby: Point[] = [...horizontal(5), [6, 6]]
  for (const [x, z] of [...gallery, ...lobby, ...west, ...east]) grid[z][x] = 'FLOOR'
  grid[2][4] = grid[2][8] = 'DOOR'
  grid[2][6] = 'FIRE_SOURCE'
  grid[1][2] = 'EXIT_A'
  grid[1][10] = 'EXIT_B'

  return {
    id: 'fire5', name: 'Fire5 · Emergency Wayfinding', grid,
    rooms: [
      { id: 'R1', name: 'Evacuation junction', anchor: fire5Junction, tiles: lobby },
      { id: 'R2', name: 'West exit passage', anchor: [2, 3], tiles: west },
      { id: 'R3', name: 'East exit passage', anchor: [10, 3], tiles: east },
      { id: 'R4', name: 'Service gallery', anchor: fire5Source, tiles: gallery },
    ],
    doors: [
      { id: 'D1', position: [4, 2], axis: 'x' },
      { id: 'D2', position: [8, 2], axis: 'x' },
    ],
    zones: [],
    exits: { EXIT_A: [2, 1], EXIT_B: [10, 1] },
    spawn: fire5Junction, heading: 0,
    wayfinding: [
      { position: fire5Junction, approach: 0, wallMounted: true,
        lines: [hazardSide === 'A' ? 'FOLLOW EXIT B  →' : '←  FOLLOW EXIT A'] },
      { position: [2, 5], approach: 3, wallMounted: true, lines: ['EXIT A  →'] },
      { position: [10, 5], approach: 1, wallMounted: true, lines: ['←  EXIT B'] },
    ],
  }
}
