export type Point = readonly [x: number, z: number]
export const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const
export type Heading = 0 | 1 | 2 | 3
export type RoomId = 'R1' | 'R2' | 'R3' | 'R4'
export type ExitId = 'EXIT_A' | 'EXIT_B'
export type Tile = 'WALL' | 'FLOOR' | 'DOOR' | 'FIRE_SOURCE' | ExitId
export type Door = { id: string; position: Point; axis: 'x' | 'z' }
export type Room = { id: RoomId; name: string; anchor: Point; tiles: readonly Point[] }
export type Layout = {
  id?: 'fire1' | 'fire2' | 'fire3' | 'fire4' | 'fire5'
  name: string
  grid: readonly (readonly Tile[])[]
  rooms: readonly Room[]
  doors: readonly Door[]
  zones?: readonly { name: string; position: Point }[]
  wayfinding?: readonly { position: Point; approach: Heading; lines: readonly string[]; wallMounted?: boolean }[]
  exits: Record<ExitId, Point>
  spawn: Point
  heading: Heading
}
export type LayoutTemplate = {
  name: string; rate: 2 | 3 | 4; spawnX: number; northZ: number; eastX: number; sourceRoom: number
}

export const templates = [
  { name: 'Service Annex', rate: 2, spawnX: 3, northZ: 3, eastX: 15, sourceRoom: 1 },
  { name: 'Switchgear Wing', rate: 3, spawnX: 1, northZ: 2, eastX: 14, sourceRoom: 3 },
  { name: 'Distribution Level', rate: 4, spawnX: 2, northZ: 3, eastX: 15, sourceRoom: 1 },
] as const satisfies readonly LayoutTemplate[]

export const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]
export const key = ([x, z]: Point) => `${x},${z}`
export const offset = ([x, z]: Point, [dx, dz]: Point): Point => [x + dx, z + dz]
export const tileAt = (layout: Layout, [x, z]: Point): Tile => layout.grid[z]?.[x] ?? 'WALL'
export const neighbors = (layout: Layout, position: Point) =>
  directions.map(direction => offset(position, direction)).filter(next => tileAt(layout, next) !== 'WALL')

export function buildLayout(spec: LayoutTemplate, variation = 0) {
  const width = 19
  const height = 15
  const grid = Array.from({ length: height }, () => Array<Tile>(width).fill('WALL'))
  const flipX = (variation & 1) !== 0
  const flipZ = (variation & 2) !== 0
  const transform = ([x, z]: Point): Point => [flipX ? width - 1 - x : x, flipZ ? height - 1 - z : z]
  const set = (point: Point, tile: Tile = 'FLOOR') => {
    const [x, z] = transform(point)
    grid[z][x] = tile
  }
  const line = (a: Point, b: Point) => {
    const dx = Math.sign(b[0] - a[0])
    const dz = Math.sign(b[1] - a[1])
    for (let point = a; ; point = offset(point, [dx, dz])) {
      set(point)
      if (same(point, b)) break
    }
  }
  const roomOffset = (variation >> 2) % 4
  const makeRoom = (index: number, name: string, anchor: Point, tiles: Point[]): Room => {
    tiles.forEach(point => set(point))
    return { id: `R${(index + roomOffset) % 4 + 1}` as RoomId, name, anchor: transform(anchor), tiles: tiles.map(transform) }
  }
  const rooms = [
    makeRoom(0, 'Service Landing', [2, 7], [[1, 6], [2, 6], [3, 6], [1, 7], [2, 7], [3, 7], [1, 8], [2, 8], [3, 8]]),
    makeRoom(1, 'Switchgear', [9, 7], [[9, 7], [10, 7]]),
    makeRoom(2, 'Stores', [11, 8], [[11, 8], [12, 7], [12, 8]]),
    makeRoom(3, 'Utility Closet', [9, 8], [[9, 8]]),
  ]
  line([3, 7], [9, 7])
  line([6, 7], [6, spec.northZ])
  line([6, spec.northZ], [10, spec.northZ])
  line([10, spec.northZ], [10, 7])
  line([10, 5], [17, 5])
  line([7, 7], [7, 10])
  line([7, 10], [spec.eastX, 10])
  line([spec.eastX, 10], [spec.eastX, 12])
  const doors: Door[] = ([
    ['D1', [8, 7], 'x'], ['D2', [10, 6], 'z'], ['D3', [11, 5], 'x'],
    ['D4', [13, 5], 'x'], ['D5', [15, 5], 'x'], ['D6', [11, 7], 'x'],
  ] as const).map(([id, position, axis]) => {
    set(position, 'DOOR')
    return { id, position: transform(position), axis }
  })
  const exits = { EXIT_A: transform([17, 5]), EXIT_B: transform([spec.eastX, 12]) }
  set([17, 5], 'EXIT_A')
  set([spec.eastX, 12], 'EXIT_B')
  return {
    layout: {
      name: spec.name, grid, rooms, doors, exits, spawn: transform([spec.spawnX, 7]),
      heading: flipX ? 3 : 1,
    } satisfies Layout,
    sourceRoom: rooms[spec.sourceRoom],
    choke: transform([7, 7]),
    decoyEntry: transform([6, 6]),
    decoyCutoff: transform([10, 5]),
    decoyCorridor: [
      ...Array.from({ length: 7 - spec.northZ }, (_, i) => [6, spec.northZ + i] as Point),
      ...Array.from({ length: 4 }, (_, i) => [7 + i, spec.northZ] as Point),
      ...Array.from({ length: 5 - spec.northZ }, (_, i) => [10, spec.northZ + i + 1] as Point),
    ].map(transform),
  }
}
