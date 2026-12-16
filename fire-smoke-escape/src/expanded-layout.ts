import { buildLayout, key, templates, type Layout, type Point, type Tile } from './layout'

const width = 32
const height = 25
const decoyCrosscut = [[7, 4], [8, 4], [9, 4], [10, 4]] as const
export const expandedOrigin = ([x, z]: Point): Point => [x + 3, z + 5]

export function buildExpandedLayout() {
  const base = buildLayout(templates[1])
  const grid = Array.from({ length: height }, () => Array<Tile>(width).fill('WALL'))
  const paint = (point: Point, tile: Tile) => {
    const [x, z] = expandedOrigin(point)
    grid[z][x] = tile
  }
  base.layout.grid.forEach((row, z) => row.forEach((tile, x) => paint([x, z], tile)))

  const carve = (x0: number, z0: number, x1: number, z1: number) => {
    const tiles: Point[] = []
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const point: Point = [x, z]
        const [gx, gz] = expandedOrigin(point)
        if (grid[gz][gx] === 'WALL') paint(point, 'FLOOR')
        if (grid[gz][gx] === 'FLOOR') tiles.push(expandedOrigin(point))
      }
    }
    return tiles
  }

  const service = carve(-1, 6, 4, 9)
  carve(-1, 4, 2, 5)
  carve(-2, 7, -2, 12)
  carve(-1, 11, 4, 13)
  carve(3, 10, 4, 11)
  carve(4, 7, 5, 8)

  carve(6, 0, 10, 2)
  carve(6, -2, 8, -1)
  carve(8, -3, 13, 0)
  carve(13, 2, 16, 3)
  carve(15, 3, 16, 4)
  carve(10, 3, 10, 4)
  carve(6, 3, 7, 5)
  carve(7, 4, 10, 4)
  const storage = [...carve(12, 7, 15, 8), ...carve(16, 8, 17, 8)]
  const switchgear = carve(9, 7, 9, 7)
  const controls = carve(9, 8, 9, 8)
  carve(16, 4, 19, 6)
  carve(18, 4, 23, 6)
  carve(19, 2, 22, 3)
  carve(23, 6, 24, 8)

  paint(base.layout.exits.EXIT_A, 'FLOOR')
  paint(base.layout.exits.EXIT_B, 'FLOOR')
  carve(7, 9, 8, 9)
  carve(7, 10, 22, 12)
  carve(7, 13, 10, 15)
  carve(9, 15, 16, 16)
  carve(15, 13, 16, 15)
  carve(12, 16, 14, 18)
  carve(19, 13, 22, 14)
  carve(21, 14, 23, 16)
  carve(22, 16, 26, 17)
  carve(25, 11, 26, 15)
  carve(22, 11, 26, 12)

  const exitA: Point = [23, 2]
  const exitB: Point = [27, 17]
  paint(exitA, 'EXIT_A')
  paint(exitB, 'EXIT_B')
  const extras = [service, switchgear, storage, controls]
  const rooms = base.layout.rooms.map((room, i) => ({
    ...room,
    name: ['Service concourse', 'Switchgear', 'Stores', 'Utility control'][i],
    anchor: expandedOrigin(room.anchor),
    tiles: [...new Map([...room.tiles.map(expandedOrigin), ...extras[i]].map(point => [key(point), point])).values()],
  }))
  return {
    layout: {
      id: 'fire1', name: 'Concourse & Service Galleries', grid, rooms, spawn: expandedOrigin(base.layout.spawn),
      heading: base.layout.heading,
      doors: base.layout.doors.map(door => ({ ...door, position: expandedOrigin(door.position) })),
      exits: { EXIT_A: expandedOrigin(exitA), EXIT_B: expandedOrigin(exitB) },
      zones: [
        { name: 'North gallery', position: expandedOrigin([10, -2]) },
        { name: 'Loading bay', position: expandedOrigin([1, 12]) },
        { name: 'Transfer hall', position: expandedOrigin([15, 11]) },
        { name: 'South plant', position: expandedOrigin([12, 16]) },
        { name: 'East loop', position: expandedOrigin([25, 13]) },
      ],
    } satisfies Layout,
    sourceRoom: rooms[3],
    choke: expandedOrigin(base.choke),
    decoyEntry: expandedOrigin(base.decoyEntry),
    decoyCutoff: expandedOrigin(base.decoyCutoff),
    decoyCorridor: [...base.decoyCorridor, ...decoyCrosscut].map(expandedOrigin),
  }
}
