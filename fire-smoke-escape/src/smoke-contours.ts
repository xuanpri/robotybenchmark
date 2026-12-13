import { key, offset, tileAt, type Layout, type Point } from './layout'
import { smokeAt, type World } from './simulator'

export const fieldDetail = 6

export function cellSmokePpm(samples: Float32Array, x: number, z: number) {
  const stride = fieldDetail + 1
  const index = z * stride + x
  return (samples[index] + samples[index + 1] + samples[index + stride] + samples[index + stride + 1]) * .25
}

export function sampleSmokeField(world: World, step: number, detail = fieldDetail) {
  const { layout } = world
  const readings = new Map<string, number>()
  layout.grid.forEach((row, z) => row.forEach((tile, x) => {
    if (tile !== 'WALL') readings.set(key([x, z]), smokeAt(world, [x, z], step))
  }))
  const read = (point: Point) => readings.get(key(point))
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  const cells = new Map<string, Float32Array>()

  layout.grid.forEach((row, z) => row.forEach((tile, x) => {
    if (tile === 'WALL') return
    const center = read([x, z])!
    const quadrants = new Map<string, readonly [number, number, number]>()
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        const eastWest = read([x + dx, z])
        const northSouth = read([x, z + dz])
        const diagonal = eastWest !== undefined || northSouth !== undefined ? read([x + dx, z + dz]) : undefined
        const joined = [center, eastWest, northSouth, diagonal].filter(value => value !== undefined)
        quadrants.set(key([dx, dz]), [
          mix(center, eastWest ?? center, .5), mix(center, northSouth ?? center, .5),
          joined.reduce((sum, value) => sum + value, 0) / joined.length,
        ])
      }
    }

    const size = detail + 1
    const samples = new Float32Array(size * size)
    for (let j = 0; j <= detail; j++) {
      for (let i = 0; i <= detail; i++) {
        const u = i * 2 / detail - 1
        const v = j * 2 / detail - 1
        const [edgeX, edgeZ, corner] = quadrants.get(key([u < 0 ? -1 : 1, v < 0 ? -1 : 1]))!
        samples[j * size + i] = mix(mix(center, edgeX, Math.abs(u)), mix(edgeZ, corner, Math.abs(u)), Math.abs(v))
      }
    }
    cells.set(key([x, z]), samples)
  }))
  return cells
}

type Vertex = readonly [x: number, z: number, ppm: number]

function cutTriangle(vertices: readonly Vertex[], level: number, lines: number[]) {
  const crossings: Point[] = []
  for (let i = 0; i < 3; i++) {
    const [ax, az, a] = vertices[i]
    const [bx, bz, b] = vertices[(i + 1) % 3]
    if ((a >= level) === (b >= level)) continue
    const t = (level - a) / (b - a)
    crossings.push([ax + t * (bx - ax), az + t * (bz - az)])
  }
  if (crossings.length === 2) {
    for (const [x, z] of crossings) lines.push(x, .04, z)
  }
}

export function contourSegments(layout: Layout, field: ReadonlyMap<string, Float32Array>, levels: readonly number[],
  detail = fieldDetail) {
  const result = levels.map(() => [] as number[])
  const size = detail + 1
  layout.grid.forEach((row, z) => row.forEach((_tile, x) => {
    const cell = field.get(key([x, z]))
    if (!cell) return
    for (let j = 0; j < detail; j++) {
      for (let i = 0; i < detail; i++) {
        const index = j * size + i
        const corners: Vertex[] = [
          [x + i / detail, z + j / detail, cell[index]],
          [x + (i + 1) / detail, z + j / detail, cell[index + 1]],
          [x + (i + 1) / detail, z + (j + 1) / detail, cell[index + size + 1]],
          [x + i / detail, z + (j + 1) / detail, cell[index + size]],
        ]
        const [a, b, c, d] = corners
        const min = Math.min(a[2], b[2], c[2], d[2])
        const max = Math.max(a[2], b[2], c[2], d[2])
        levels.forEach((level, k) => {
          if (level <= min || level > max) return
          cutTriangle([a, b, c], level, result[k])
          cutTriangle([a, c, d], level, result[k])
        })
      }
    }
  }))
  return result
}

export function boundaryFaces(layout: Layout, position: Point) {
  return ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)
    .filter(direction => tileAt(layout, offset(position, direction)) === 'WALL')
}
