import * as T from 'three'
import { directions, key, offset, type Layout, type Point } from './layout'
import { boundaryFaces, cellSmokePpm, contourSegments, fieldDetail, sampleSmokeField } from './smoke-contours'
import { drawLocalSmoke, ppmStops, smokeCss, smokeRgb } from './smoke-palette'
import type { State, World } from './simulator'

const width = 1120
const height = 745
const sceneHeight = 650
const mono = 'ui-monospace, monospace'

export function createSmokeOverview(layout: Layout, mount: HTMLElement) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.setAttribute('aria-label', 'Three-dimensional cutaway showing smoke concentration contours in PPM')
  mount.append(canvas)
  const output = canvas.getContext('2d')!

  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, sceneHeight, false)
  renderer.setClearColor(0x131d23)
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xcce7ea, 0x45535b, 2.3))
  const light = new T.DirectionalLight(0xffe7cc, 2)
  light.position.set(-16, 35, 21)
  scene.add(light)

  const columns = layout.grid[0].length
  const rows = layout.grid.length
  const tiles: Point[] = []
  layout.grid.forEach((row, z) => row.forEach((tile, x) => { if (tile !== 'WALL') tiles.push([x, z]) }))
  const axes = [0, 1] as const
  const bounds = axes.map(axis => [
    Math.min(...tiles.map(point => point[axis])),
    Math.max(...tiles.map(point => point[axis])) + 1,
  ])
  const [[minX, maxX], [minZ, maxZ]] = bounds
  const cx = (minX + maxX) * .5
  const cz = (minZ + maxZ) * .5
  const ratio = width / sceneHeight
  const viewHeight = Math.max((maxX - minX + 3.2) / ratio, (maxZ - minZ) * .85 + 3.3)
  const camera = new T.OrthographicCamera(-viewHeight * ratio * .5, viewHeight * ratio * .5,
    viewHeight * .5, -viewHeight * .5, .1, 150)
  camera.position.set(cx, 46, cz + 29)
  camera.lookAt(cx, 0, cz)
  camera.updateMatrixWorld()

  const cube = new T.BoxGeometry()
  const deck = new T.MeshStandardMaterial({ color: 0x2d4d60, roughness: .76 })
  const wall = new T.MeshStandardMaterial({ color: 0x56707c, roughness: .55, metalness: .28 })
  const cap = new T.MeshStandardMaterial({ color: 0x95bac0, roughness: .56 })
  const door = new T.MeshStandardMaterial({ color: 0xd19a56, roughness: .72 })
  const openDoor = new T.MeshStandardMaterial({ color: 0xa4e4bf, roughness: .72 })
  const portal = new T.MeshStandardMaterial({ color: 0x80c69e, roughness: .47 })
  const transform = new T.Object3D()
  function batch(material: T.Material, boxes: readonly (readonly [number, number, number, number, number, number])[]) {
    const mesh = new T.InstancedMesh(cube, material, boxes.length)
    boxes.forEach(([x, y, z, sx, sy, sz], index) => {
      transform.position.set(x, y, z)
      transform.scale.set(sx, sy, sz)
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
    })
    scene.add(mesh)
    return mesh
  }
  batch(deck, tiles.map(([x, z]) => [x + .5, -.23, z + .5, 1.015, .42, 1.015]))
  const edges = tiles.flatMap(point => boundaryFaces(layout, point).map(([dx, dz]) => {
    const [x, z] = point
    return [x + .5 + dx * .5, z + .5 + dz * .5, dx ? .11 : 1.08, dz ? .11 : 1.08] as const
  }))
  batch(wall, edges.map(([x, z, sx, sz]) => [x, .28, z, sx, .56, sz]))
  batch(cap, edges.map(([x, z, sx, sz]) => [x, .562, z, sx * .93, .025, sz * .93]))

  const doors = new Map(layout.doors.map(item => {
    const { position: [x, z], axis, id } = item
    const mesh = batch(door, [[x + .5, .18, z + .5, axis === 'x' ? .11 : .78, .31, axis === 'x' ? .78 : .11]])
    return [id, mesh]
  }))
  batch(portal, Object.values(layout.exits).map(([x, z]) => [x + .5, .07, z + .5, .74, .095, .74]))

  const textureCanvas = document.createElement('canvas')
  textureCanvas.width = columns * fieldDetail
  textureCanvas.height = rows * fieldDetail
  const pixels = textureCanvas.getContext('2d')!
  const texture = new T.CanvasTexture(textureCanvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const fieldPlane = new T.PlaneGeometry(columns, rows)
  fieldPlane.rotateX(-Math.PI / 2)
  const fieldMaterial = new T.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .45, depthWrite: true })
  const overlay = new T.Mesh(fieldPlane, fieldMaterial)
  overlay.position.set(columns * .5, .001, rows * .5)
  scene.add(overlay)

  const contourMaterial = new T.LineBasicMaterial({ color: 0xd8f6e6, transparent: true, opacity: .63 })
  const limitMaterial = new T.LineBasicMaterial({ color: 0xffefe0, transparent: true, opacity: 1 })
  const contours = new T.Group()
  scene.add(contours)
  const projected = new T.Vector3()
  const screen = (point: Point, elevation = .12): Point => {
    projected.set(point[0] + .5, elevation, point[1] + .5).project(camera)
    return [(projected.x + 1) * width / 2, (1 - projected.y) * sceneHeight / 2]
  }

  function text(value: string, x: number, y: number, color = '#e6efec', size = 15, align: CanvasTextAlign = 'left') {
    output.fillStyle = color
    output.textAlign = align
    output.textBaseline = 'middle'
    output.font = `700 ${size}px ${mono}`
    output.fillText(value, x, y)
  }

  function plate(value: string, point: Point, kind: 'room' | 'exit' | 'zone' | 'door') {
    const [x, y] = screen(point, kind === 'door' ? .35 : .52)
    const size = kind === 'zone' ? 12 : kind === 'door' ? 10 : 15
    output.font = `700 ${size}px ${mono}`
    const labelWidth = output.measureText(value).width
    output.fillStyle = kind === 'exit' ? '#193d36' : 'rgba(19,29,35,.88)'
    const lift = kind === 'door' ? 8 : 0
    output.fillRect(x - labelWidth / 2 - 5, y - size * .68 - lift, labelWidth + 10, size * 1.36)
    text(value, x, y - lift, kind === 'exit' ? '#c5f0c9' : kind === 'door' ? '#ffdfad' : '#eff7ed', size, 'center')
  }

  function drawAgent(state: Pick<State, 'position' | 'heading'>) {
    const [x, y] = screen(state.position, .72)
    const [towardX, towardY] = screen(offset(state.position, directions[state.heading]), .72)
    const length = Math.hypot(towardX - x, towardY - y)
    const dx = (towardX - x) / length
    const dy = (towardY - y) / length
    output.fillStyle = '#15323b'
    output.strokeStyle = '#c2f4f2'
    output.lineWidth = 1.4
    output.beginPath()
    output.arc(x, y, 12, 0, Math.PI * 2)
    output.fill()
    output.stroke()
    output.fillStyle = '#a5f3ff'
    output.beginPath()
    output.moveTo(x + dx * 9, y + dy * 9)
    output.lineTo(x - dx * 5 - dy * 5, y - dy * 5 + dx * 5)
    output.lineTo(x - dx * 5 + dy * 5, y - dy * 5 - dx * 5)
    output.closePath()
    output.fill()
  }

  function paint(world: World, state: Pick<State, 'position' | 'heading' | 'step' | 'smokePpm'>,
    openDoors: readonly string[] = [], field = sampleSmokeField(world, state.step)) {
    const image = pixels.createImageData(textureCanvas.width, textureCanvas.height)
    for (const [x, z] of tiles) {
      const samples = field.get(key([x, z]))!
      for (let j = 0; j < fieldDetail; j++) {
        for (let i = 0; i < fieldDetail; i++) {
          const ppm = cellSmokePpm(samples, i, j)
          const [r, g, b] = smokeRgb(ppm)
          const offset = ((z * fieldDetail + j) * textureCanvas.width + x * fieldDetail + i) * 4
          image.data.set([r, g, b, 255], offset)
        }
      }
    }
    pixels.putImageData(image, 0, 0)
    texture.needsUpdate = true
    for (const child of [...contours.children] as T.LineSegments[]) {
      child.geometry.dispose()
      contours.remove(child)
    }
    const lethal = world.rules.smokeLimitPpm
    const levels = [lethal, ...ppmStops.slice(1).filter(level => level !== lethal)]
    const lines = contourSegments(layout, field, levels)
    lines.forEach((vertices, index) => {
      if (!vertices.length) return
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      contours.add(new T.LineSegments(geometry, levels[index] === lethal ? limitMaterial : contourMaterial))
    })
    for (const [id, mesh] of doors) mesh.material = openDoors.includes(id) ? openDoor : door
    renderer.render(scene, camera)

    output.fillStyle = '#131d23'
    output.fillRect(0, 0, width, height)
    output.drawImage(renderer.domElement, 0, 0)
    text('N ↑', 28, 31, '#aed9d9', 17)
    drawLocalSmoke(output, 22, 54, state.smokePpm)
    text(`STEP ${String(state.step).padStart(2, '0')}`, width - 28, 31, '#bbd1ce', 16, 'right')
    for (let x = Math.ceil(minX / 4) * 4; x < maxX; x += 4) {
      const [px, py] = screen([x, minZ - 1.3], 0)
      text(String(x), px, py, '#9cb5ba', 11, 'center')
    }
    for (let z = Math.ceil(minZ / 4) * 4; z < maxZ; z += 4) {
      const [px, py] = screen([minX - 1.5, z], 0)
      text(String(z), px, py, '#9cb5ba', 11, 'right')
    }
    const occupied = [...layout.rooms.map(room => room.anchor), ...Object.values(layout.exits),
      ...layout.doors.map(door => door.position), ...(layout.zones ?? []).map(zone => zone.position)]
      .map(point => screen(point, .52))
    if (world.showAgentOnMap) occupied.push(screen(state.position, .72))
    lines.forEach((vertices, index) => {
      let best: Point | undefined
      let clearance = 0
      for (let i = 0; i < vertices.length; i += 6) {
        const x = (vertices[i] + vertices[i + 3]) / 2
        const z = (vertices[i + 2] + vertices[i + 5]) / 2
        const [px, py] = screen([x - .5, z - .5], .04)
        const margin = Math.min(px - 87, width - 66 - px, py - 52, sceneHeight - 24 - py)
        const gap = Math.min(margin, ...occupied.map(([ox, oy]) => Math.hypot(px - ox, 1.6 * (py - oy))))
        if (gap > clearance) {
          clearance = gap
          best = [px, py]
        }
      }
      if (!best || clearance < 31) return
      const [x, y] = best
      occupied.push(best)
      output.fillStyle = levels[index] === lethal ? '#432923' : 'rgba(19,29,35,.86)'
      output.fillRect(x - 14, y - 7, 28, 14)
      text(String(levels[index]), x, y, levels[index] === lethal ? '#ffc294' : '#ecf4e6', 11, 'center')
    })
    for (const zone of layout.zones ?? []) plate(zone.name.toUpperCase(), zone.position, 'zone')
    for (const room of layout.rooms) plate(room.id, room.anchor, 'room')
    for (const item of layout.doors) plate(item.id, item.position, 'door')
    for (const [id, point] of Object.entries(layout.exits)) plate(id.replace('_', ' '), point, 'exit')
    if (world.ventilation) {
      const window = world.ventilation.window
      const [dx, dz] = directions[window.wall]
      const point: Point = [window.position[0] + dx * .7, window.position[1] + dz * .7]
      const [wx, wy] = screen(point, .53)
      text(state.step >= window.opensAt ? 'W1 OPEN' : 'W1', wx, wy, '#a5e6ee', 11, 'center')
    }
    if (world.showAgentOnMap) drawAgent(state)

    output.fillStyle = '#34474a'
    output.fillRect(27, 650, width - 54, 1)
    text('SMOKE CONCENTRATION', 29, 678, '#edf3ee', 16)
    text(`LETHAL ABOVE ${lethal} PPM`, 29, 711, '#ffc294', 14)
    const gradient = output.createLinearGradient(335, 0, width - 29, 0)
    ppmStops.forEach((ppm, index) => gradient.addColorStop(index / (ppmStops.length - 1), smokeCss(ppm)))
    output.fillStyle = gradient
    output.fillRect(335, 672, width - 364, 16)
    for (const [index, ppm] of ppmStops.entries()) {
      const tick = 335 + (width - 364) * index / (ppmStops.length - 1)
      text(index === ppmStops.length - 1 ? `${ppm}+` : String(ppm), tick, 708,
        ppm === lethal ? '#ffc294' : '#c7d7d6', 14, index === 0 ? 'left' : index === ppmStops.length - 1 ? 'right' : 'center')
    }
  }

  function dispose() {
    const geometries = new Set([cube, fieldPlane])
    scene.traverse(object => {
      if (object instanceof T.LineSegments) geometries.add(object.geometry)
      if (object instanceof T.InstancedMesh) object.dispose()
    })
    geometries.forEach(geometry => geometry.dispose())
    for (const material of [deck, wall, cap, door, openDoor, portal, fieldMaterial, contourMaterial, limitMaterial]) {
      material.dispose()
    }
    texture.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }

  return { canvas, paint, dispose }
}
