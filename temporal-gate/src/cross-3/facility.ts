import * as T from 'three'

const steel = new T.MeshStandardMaterial({ color: 0x536b7a, metalness: .45, roughness: .56 })
const panel = new T.MeshStandardMaterial({ color: 0x304653, metalness: .36, roughness: .63 })
const dark = new T.MeshStandardMaterial({ color: 0x131f28, metalness: .36, roughness: .68 })
const amber = new T.MeshStandardMaterial({ color: 0xc48c50, metalness: .35, roughness: .68 })
const light = (color: number, intensity = 1.2) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: .45 })
const aqua = light(0x51b9bb, .8)
const white = light(0xc5e4e9, .78)
const green = light(0x66ed9b, 1.4)
const silverDoor = new T.MeshStandardMaterial({ color: 0xc6d3dc, metalness: .52, roughness: .34,
  emissive: 0x6e8496, emissiveIntensity: .38 })
const brightDoorEdge = light(0xe3f4ff, .72)
const shadowedRecess = new T.MeshStandardMaterial({ color: 0x060a0e, roughness: .93 })
const cube = new T.BoxGeometry()
type Point = [number, number, number]
type RoomSpec = { id: string; door: string; name: string; x: number; z: number; color: number; ink: string }

export const rooms: RoomSpec[] = [
  { id: 'R1', door: 'D1', name: 'CYAN', x: 9.0, z: -10.1, color: 0x64dcff, ink: '#9ee9ff' },
  { id: 'R2', door: 'D2', name: 'AMBER', x: 0, z: -11.4, color: 0xffb14f, ink: '#ffca88' },
  { id: 'R3', door: 'D3', name: 'VIOLET', x: -10.8, z: -12.7, color: 0xb487ff, ink: '#d7baff' },
]

function box(parent: T.Object3D, material: T.Material, size: Point, position: Point) {
  const mesh = new T.Mesh(cube, material)
  mesh.scale.fromArray(size)
  mesh.position.fromArray(position)
  mesh.receiveShadow = mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

function plate(parent: T.Object3D, width: number, height: number, position: Point,
  title: string, sub: string, accent = '#9ce7e3', rotation = 0, large = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 192
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#13202a'
  ctx.fillRect(0, 0, 768, 192)
  ctx.strokeStyle = '#365260'
  ctx.lineWidth = 5
  ctx.strokeRect(2, 2, 764, 188)
  ctx.fillStyle = accent
  ctx.fillRect(18, 20, 7, 152)
  ctx.font = large ? '900 146px sans-serif' : 'bold 94px monospace'
  ctx.fillText(title, 46, large ? 145 : 110, large ? 680 : 642)
  if (sub) {
    ctx.fillStyle = '#c3d5da'
    ctx.font = 'bold 34px monospace'
    ctx.fillText(sub, 50, 162, 655)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const sign = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }))
  sign.position.fromArray(position)
  sign.rotation.y = rotation
  parent.add(sign)
  return sign
}

function scale(parent: T.Object3D, x: number, bottom: number, height: number, z: number,
  width = .83, yaw = 0, large = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 896
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#111d27'
  ctx.fillRect(0, 0, 256, 896)
  ctx.font = large ? '900 95px sans-serif' : 'bold 57px monospace'
  ctx.textBaseline = 'middle'
  for (const value of [0, 50, 85, 100]) {
    const y = 44 + 808 * (1 - value / 100)
    ctx.fillStyle = value === 85 ? '#ffbf75' : '#e6f3f5'
    const tick = large ? (value === 85 ? 22 : 14) : 8
    if (large) ctx.fillText(value + '%', 10, y, 170)
    else ctx.fillText(value + '%', 10, y)
    ctx.fillRect(large ? 186 : 169, y - tick / 2, large ? 68 : 75, tick)
  }
  for (let value = 10; value < 100; value += 10) {
    if (value === 50) continue
    ctx.fillStyle = '#75919e'
    ctx.fillRect(209, 41 + 808 * (1 - value / 100), 35, 6)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const ruler = new T.Mesh(new T.PlaneGeometry(width, height / (808 / 896)), new T.MeshBasicMaterial({ map }))
  ruler.position.set(x, bottom + height / 2, z)
  ruler.rotation.y = yaw
  parent.add(ruler)
  return ruler
}

function makeAirlock(scene: T.Scene, spec: RoomSpec, cutObjects: T.Mesh[]) {
  const root = new T.Group()
  root.position.set(spec.x, 0, spec.z)
  scene.add(root)
  const accent = light(spec.color)
  const gateWidth = 3.05
  const gateBottom = .56
  const gateHeight = 2.55
  box(root, dark, [6.38, 2.29, 6.85], [0, -1.16, -2.63])
  box(root, steel, [6.45, .56, 7], [0, .15, -2.57])
  box(root, panel, [6.28, .08, 6.8], [0, .46, -2.57])
  for (const side of [-1, 1]) {
    box(root, panel, [.28, 3.85, 6.4], [side * 3.07, 2.35, -3.45])
    box(root, steel, [1.33, 3.72, .38], [side * 2.42, 2.28, -.18])
    box(root, steel, [.43, 3.82, .56], [side * 1.68, 2.22, .02])
    box(root, accent, [.075, 2.73, .04], [side * 1.78, 1.92, .33])
    for (let z = -6.25; z < -.55; z += 1.42) {
      box(root, dark, [.42, 3.81, .13], [side * 3.07, 2.35, z])
      box(root, aqua, [.043, .078, 1.03], [side * 2.89, 1.36, z + .55])
    }
  }
  box(root, panel, [6.36, 3.88, .28], [0, 2.33, -6.76])
  const roof = box(root, panel, [6.45, .24, 6.9], [0, 4.33, -3.37])
  cutObjects.push(roof)
  for (const z of [-5.2, -2.86]) {
    box(root, steel, [5.75, .16, .19], [0, 4.14, z])
    box(root, white, [4.5, .045, .055], [0, 4.03, z])
  }
  box(root, dark, [gateWidth + .38, .67, .69], [0, 3.44, .015])
  const shutter = new T.Group()
  shutter.userData.gateMechanism = true
  root.add(shutter)
  const shutterCore = box(shutter, steel, [gateWidth, gateHeight, .19], [0, gateHeight / 2, 0])
  const shutterPanels: T.Mesh[] = []
  for (let row = 0; row < 5; row++) {
    const y = .23 + row * .51
    shutterPanels.push(box(shutter, panel, [gateWidth - .16, .39, .12], [0, y, .125]))
    box(shutter, dark, [gateWidth - .35, .047, .045], [0, y + .24, .2])
    for (const side of [-1, 1]) box(shutter, steel, [.19, .23, .09], [side * 1.29, y, .20])
  }
  const shutterEdge = box(shutter, accent, [gateWidth - .13, .073, .06], [0, .09, .21])
  const housing = box(root, steel, [3.55, 2.3, .52], [0, 4.34, .11])
  const rearHousing = box(root, dark, [3.56, 2.3, .11], [0, 4.34, -.14])
  housing.castShadow = rearHousing.castShadow = false
  box(root, accent, [3.32, .063, .04], [0, 5.3, .39])
  box(root, dark, [3.56, .17, .65], [0, .48, .0])
  for (let i = 0; i < 13; i++) {
    const stripe = box(root, amber, [.105, .018, .36], [-1.52 + .25 * i, .573, .49])
    stripe.rotation.y = .44
  }

  const doorLabel = plate(root, 3.12, .99, [0, 4.34, .389], spec.door + ' / ' + spec.id, spec.name + ' AIRLOCK', spec.ink)
  const largeLabel = plate(root, 3.46, 1.23, [0, 4.41, .394], spec.door + ' / ' + spec.id, '', spec.ink, 0, true)
  largeLabel.visible = false
  const rulerX = -2.52
  const ruler = scale(root, rulerX, gateBottom, gateHeight, .133)
  const largeRuler = scale(root, rulerX, gateBottom, gateHeight, .133, 1.29, 0, true)
  largeRuler.visible = false
  const marker = box(root, accent, [.205, .125, .075], [rulerX + .42, gateBottom, .19])

  const lamp = box(root, accent, [.62, .23, .63], [0, 5.61, -.8])
  box(root, dark, [.77, .14, .78], [0, 5.43, -.8])
  box(root, steel, [.64, .07, .65], [0, 5.77, -.8])
  plate(root, 1.52, .48, [2.38, 3.62, .03], spec.id, 'ACCESS', spec.ink)

  // A return wall shields the outer passage from the room's viewing position.
  // The small side vestibule turns behind the wall before reaching the door.
  const innerX = -.30
  const innerZ = -1.59
  const recess = box(root, panel, [4.48, 3.7, .26], [-.89, 2.32, innerZ])
  const recessSide = box(root, steel, [.17, 3.7, .83], [1.35, 2.32, -1.97])
  const recessTurn = box(root, panel, [1.81, 3.7, .20], [2.23, 2.32, -3.22])
  box(root, aqua, [.065, .04, 1.1], [1.23, .515, -2.22])
  plate(root, 2.70, .64, [innerX, 3.33, innerZ - .152], spec.door + ' / ' + spec.id, 'INNER OBSERVATION', spec.ink, Math.PI)
  const interiorGlass = new T.MeshPhysicalMaterial({
    color: 0x87c8cc, transparent: true, opacity: .17, roughness: .24, depthWrite: false,
    side: T.DoubleSide,
  })
  const inset = new T.Group()
  const innerHeight = 1.26
  inset.position.set(innerX, 1.93, innerZ - .177)
  root.add(inset)
  box(inset, dark, [2.13, innerHeight + .1, .07], [0, 0, 0])
  const insetLeaf = box(inset, steel, [1.84, innerHeight, .022], [0, 0, -.047])
  const insetLine = box(inset, accent, [1.81, .036, .026], [0, -innerHeight / 2, -.073])
  for (const x of [-.91,.91]) box(inset, accent, [.042, innerHeight, .027], [x, 0, -.078])
  const clearPort = box(inset, interiorGlass, [1.84, innerHeight, .027], [0, 0, -.102])
  clearPort.castShadow = false
  for (const y of [-.69, .69]) box(inset, steel, [2.16, .125, .12], [0, y, -.105])
  for (const x of [-1.01, 1.01]) box(inset, steel, [.13, 1.43, .15], [x, 0, -.105])
  scale(inset, 1.34, -innerHeight / 2, innerHeight, -.125, .54, Math.PI)
  const innerMarker = box(inset, accent, [.102, .048, .033], [1.045, 0, -.159])
  box(root, dark, [1.7, .95, .88], [1.98, .97, -3.75])
  box(root, steel, [1.85, .1, 1], [1.98, 1.49, -3.75])
  plate(root, 1.55, .53, [1.99, 1.85, -3.71], spec.id, 'ROOM TERMINAL', spec.ink, Math.PI)
  box(root, accent, [1.69, .033, .07], [1.98, 1.5, -4.21])
  box(root, accent, [2.9, .026, .06], [0, .51, -2.0])
  const lampFill = new T.PointLight(spec.color, 15, 8, 2)
  lampFill.position.set(0, 3.6, -3)
  root.add(lampFill)
  return {
    setReadability(enabled: boolean) {
      doorLabel.visible = ruler.visible = !enabled
      largeLabel.visible = largeRuler.visible = enabled
      shutterCore.material = enabled ? silverDoor : steel
      for (const mesh of shutterPanels) mesh.material = enabled ? silverDoor : panel
      shutterEdge.material = enabled ? brightDoorEdge : accent
      shutterEdge.scale.y = enabled ? .12 : .073
      marker.position.x = rulerX + (enabled ? .64 : .42)
      recess.material = recessTurn.material = enabled ? shadowedRecess : panel
      recessSide.material = enabled ? shadowedRecess : steel
    },
    update(reading: number | 'HIDDEN', visited: boolean, seconds: number) {
      const visibleGate = reading !== 'HIDDEN'
      const ratio = visibleGate ? reading : 0
      shutter.visible = marker.visible = insetLeaf.visible = insetLine.visible = innerMarker.visible = visibleGate
      shutter.position.y = gateBottom + gateHeight * ratio
      marker.position.y = gateBottom + gateHeight * ratio
      const visible = 1 - ratio
      insetLeaf.scale.y = Math.max(.001, visible * innerHeight)
      insetLeaf.position.y = ratio * innerHeight / 2
      innerMarker.position.y = insetLine.position.y = (ratio - .5) * innerHeight
      lamp.material = visited ? green : accent
      lampFill.intensity = visited ? 14 : 13 + 3 * Math.sin(seconds * 3)
      lamp.visible = visited || seconds === 0 || Math.sin(seconds * 3.0) > -.72
    },
  }
}

export function createCrossFacility(scene: T.Scene) {
  const cutObjects: T.Mesh[] = []
  const foundation = new T.Group()
  scene.add(foundation)
  box(foundation, dark, [39.2, .75, 42.8], [0, -2.72, -2.2])
  const marks = light(0x568b96, .34)
  for (let x = -18; x <= 18; x += 3) {
    for (let z = -22; z <= 17; z += 3) {
      const overDuct = (z >= -1 && z <= 5 && x >= -12 && x <= 12) ||
        (z >= -13 && z < 0 && (Math.abs(x + 10.8) < 2.4 || Math.abs(x - 9) < 2.4 || Math.abs(x - 1.3) < 3.4)) ||
        (z >= 7 && z <= 11 && x === -6)
      if (overDuct) continue
      box(foundation, dark, [3, 2.28, 3], [x, -1.2, z])
      box(foundation, (x + z) % 4 === 0 ? steel : panel, [2.95, .08, 2.95], [x, -.02, z])
    }
  }
  for (const x of [-19, 19]) {
    for (let z = -21; z <= 16; z += 4.55) {
      box(foundation, steel, [.43, 6.1, .52], [x, 3, z])
      box(foundation, panel, [.32, 2.9, 4.45], [x, 1.4, z + 2.235])
    }
    for (const y of [3.1, 3.32]) box(foundation, y > 3.2 ? amber : aqua, [.14, .09, 40.2], [x * .98, y, -2.45])
  }
  for (let x = -17.9; x <= 18; x += 3.3) {
    box(foundation, panel, [3.27, 8.2, .38], [x, 3.96, -23])
    box(foundation, steel, [.34, 8.55, .57], [x - 1.61, 4.12, -22.88])
    box(foundation, aqua, [2.96, .048, .045], [x, 5.03, -22.77])
  }
  plate(foundation, 12.4, 1.37, [0, 6.59, -22.42], 'DYNAMICS LAB', 'RESEARCH BAY  /  CROSS-3');

  // A lower maintenance trench keeps the raised optical line from A above the ducts.
  const depth = 2.31
  const trench = new T.Group()
  trench.position.y = -depth
  scene.add(trench)
  const sealedRoof: T.Mesh[] = []
  const corridorWalls: T.Mesh[] = []
  const ducts: { minX: number; maxX: number; minZ: number; maxZ: number }[] = []
  function passage(from: Point, to: Point, left = true, right = true, parent: T.Object3D = trench, trimExitSide = 0) {
    const group = new T.Group()
    const a = new T.Vector3(...from)
    const b = new T.Vector3(...to)
    const dz = b.clone().sub(a).normalize()
    const dx = new T.Vector3(0, 1, 0).cross(dz).normalize()
    const dy = dz.clone().cross(dx)
    const length = a.distanceTo(b)
    group.position.copy(a)
    group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dx, dy, dz))
    parent.add(group)
    if (parent === trench) {
      const northSouth = from[0] === to[0]
      const padX = northSouth ? 1.33 : .12
      const padZ = northSouth ? .12 : 1.33
      ducts.push({ minX: Math.min(from[0], to[0]) - padX, maxX: Math.max(from[0], to[0]) + padX,
        minZ: Math.min(from[2], to[2]) - padZ, maxZ: Math.max(from[2], to[2]) + padZ })
    }
    const walkingSurface = box(group, dark, [2.65, .22, length], [0, -.10, length / 2])
    sealedRoof.push(box(group, panel, [2.9, .24, length], [0, 2.33, length / 2]))
    for (let z = .55; z < length; z += 2.15) box(group, white, [.92, .035, .09], [0, 2.18, z])
    for (const side of [-1, 1]) {
      box(group, amber, [.062, .024, length], [side * .85, .024, length / 2])
      if (parent === trench || (side === -1 ? !left : !right)) continue
      const wallLength = side === trimExitSide ? length - .85 : length
      corridorWalls.push(box(group, panel, [.23, 2.24, wallLength], [side * 1.31, 1.14, wallLength / 2]))
      for (let z = .19; z < wallLength; z += 1.35) {
        corridorWalls.push(box(group, steel, [.315, 2.27, .132], [side * 1.28, 1.14, z]))
        box(group, aqua, [.045, .048, .87], [side * 1.18, .42, z + .38])
      }
    }
    return walkingSurface
  }

  // A west-side covered stair, a dogleg, and a central stem meet the transverse service trunk.
  const stair = new T.Group()
  scene.add(stair)
  const stepCount = 19
  for (let j = 0; j < stepCount; j++) {
    const h = 4.6 - (j + 1) * (4.17 + depth) / stepCount
    const z = 12.85 - j * .397
    box(stair, panel, [2.52, .27, .41], [-5.28, h - .14, z])
    box(stair, amber, [2.29, .021, .031], [-5.28, h + .011, z - .171])
  }
  passage([-5.28, 4.59, 13.04], [-5.28, .4 - depth, 5.61], true, true, scene, -1).visible = false
  passage([-5.28, .43, 5.6], [-5.28, .43, 4.25], false, true)
  passage([-5.28, .43, 4.25], [0, .43, 4.25], true, false)
  passage([0, .43, 4.25], [0, .43, 2.00], false, true)
  const stairLight = new T.PointLight(0x79c7d8, 8, 5, 2)
  stairLight.position.set(-5.28, 1.72, 7.3)
  scene.add(stairLight)
  passage([-10.8, .43, .65], [9, .43, .65])
  passage([0, .43, -.63], [0, .43, -3.45])
  passage([0, .43, -3.45], [2.65, .43, -3.45])
  passage([2.65, .43, -3.45], [2.65, .43, -6.18])
  passage([2.65, .43, -6.18], [0, .43, -6.18])
  passage([0, .43, -6.18], [0, .43, rooms[1].z + 3.4])
  for (const spec of [rooms[0], rooms[2]]) {
    passage([spec.x, .43, .65], [spec.x, .43, spec.z + 3.4])
  }

  // The union boundary leaves the inside of each orthogonal elbow unobstructed.
  const edges = (values: number[]) => [...new Set(values.map(value => Number(value.toFixed(4))))].sort((a, b) => a - b)
  const xs = edges(ducts.flatMap(duct => [duct.minX, duct.maxX]))
  const zs = edges(ducts.flatMap(duct => [duct.minZ, duct.maxZ]))
  const used = (x: number, z: number) => ducts.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ)
  const mouths = [[-5.28, 5.6], ...rooms.map(room => [room.x, room.z + 3.4])]
  function wall(from: number, to: number, line: number, horizontal: boolean) {
    const length = to - from
    if (length < .011) return
    const middle = (from + to) / 2
    const size: Point = horizontal ? [length, 2.24, .23] : [.23, 2.24, length]
    const position: Point = horizontal ? [middle, 1.54, line] : [line, 1.54, middle]
    corridorWalls.push(box(trench, panel, size, position))
  }
  for (let z = 0; z < zs.length; z++) {
    for (let x = 1; x < xs.length; x++) {
      const middle = (xs[x - 1] + xs[x]) / 2
      const line = zs[z]
      const openMouth = mouths.some(([mx, mz]) => Math.abs(mz - line) < .125 && Math.abs(mx - middle) < 1.33)
      if (!openMouth && used(middle, line - .001) !== used(middle, line + .001)) wall(xs[x - 1], xs[x], line, true)
    }
  }
  for (let x = 0; x < xs.length; x++) {
    for (let z = 1; z < zs.length; z++) {
      const middle = (zs[z - 1] + zs[z]) / 2
      const line = xs[x]
      if (used(line - .001, middle) !== used(line + .001, middle)) wall(zs[z - 1], zs[z], line, false)
    }
  }
  for (const spec of rooms) {
    const pathLight = light(spec.color, .74)
    for (let step = 0; step < 10; step++) {
      const z = spec.z + 3.33 - step * .326
      const y = .43 + depth * (step / 9 - 1)
      box(scene, steel, [2.66, .27, .34], [spec.x, y - .126, z])
      for (const side of [-1,1]) box(scene, pathLight, [.077, .023, .28], [spec.x + side * 1.14, y + .017, z])
    }
  }
  plate(trench, 2.45, .67, [0, 2.69, 2.03], 'C / JUNCTION', 'SEALED SERVICE NETWORK')
  for (const x of [-13.3, 12.65]) box(scene, marks, [.085, .05, 14.4], [x, .067, -4.41])

  const deck = new T.Group()
  scene.add(deck)
  const deckY = 4.58
  const zWindow = 9.1
  const deckRoof: T.Mesh[] = []
  box(deck, steel, [11.06, .42, 6.4], [1.62, deckY - .23, 12.2])
  box(deck, steel, [3.24, .42, 2.27], [-5.53, deckY - .23, 14.27])
  box(deck, steel, [.39, .42, 4.13], [-6.96, deckY - .23, 11.07])
  for (const x of [-6.48, 6.48]) {
    for (const z of [9.56, 14.72]) box(deck, steel, [.53, 4.55, .57], [x, 2.28, z])
    box(deck, panel, [.29, 3.38, 6.38], [x * 1.08, deckY + 1.69, 12.2])
    box(deck, aqua, [.052, .07, 5.8], [x * 1.055, deckY + .53, 12.2])
    const consoleX = x < 0 ? -2.65 : x * .78
    box(deck, steel, [.93, .85, 1.95], [consoleX, deckY + .43, 10.42])
    box(deck, aqua, [.66, .047, 1.4], [consoleX, deckY + .88, 10.42])
  }
  const backWalls: T.Mesh[] = []
  for (const x of [-4.28, 4.28]) backWalls.push(box(deck, panel, [5.42, 3.38, .31], [x, deckY + 1.69, 15.34]))
  box(deck, steel, [14.34, .28, .42], [0, deckY + .14, zWindow])
  box(deck, steel, [14.34, .32, .42], [0, deckY + 3.26, zWindow])
  for (const x of [-7.03, -3.57, 3.57, 7.03]) {
    box(deck, steel, [.14, 3.17, .36], [x, deckY + 1.69, zWindow])
    box(deck, aqua, [.027, 2.76, .04], [x + .093, deckY + 1.6, zWindow + .2])
  }
  deckRoof.push(box(deck, panel, [14.34, .29, 6.57], [0, deckY + 3.46, 12.23]))
  box(deck, white, [11.4, .06, .1], [0, deckY + 3.29, 12.55])
  const glass = new T.MeshPhysicalMaterial({
    color: 0x78bfca, transparent: true, opacity: .09, roughness: .26, depthWrite: false, side: T.DoubleSide,
  })
  const pane = box(deck, glass, [13.87, 2.83, .063], [0, deckY + 1.70, zWindow])
  pane.castShadow = false
  const opaqueSign = plate(deck, 4.4, .94, [0, deckY + 1.68, zWindow + .05], 'B / OPTICAL SHIELD', 'OBSERVATION WINDOW OPAQUE', '#ffd4a6')
  plate(deck, 2.34, .44, [0, deckY + 3.06, zWindow + .23], 'B / OBSERVATION', 'WIDE OPTICAL SHIELD')
  box(deck, steel, [6.39, .97, .16], [0, deckY + .55, 15.5])
  plate(deck, 6.1, .88, [0, deckY + .55, 15.593], 'A / OBSERVATION', 'ELEVATED CONTROL ROOM')
  const deckLight = new T.PointLight(0x76cee2, 27, 12, 2)
  deckLight.position.set(0, deckY + 2.75, 12.4)
  scene.add(deckLight)

  const doors = rooms.map(spec => makeAirlock(scene, spec, cutObjects))
  const roofMaterial = new T.MeshStandardMaterial({
    color: 0x508398, transparent: true, opacity: .28, depthWrite: false,
    metalness: .25, roughness: .5,
  })
  return {
    setView(cutaway: boolean, clear: boolean, readability = false) {
      for (const door of doors) door.setReadability(readability)
      for (const mesh of [...cutObjects, ...deckRoof, ...backWalls]) mesh.visible = !cutaway
      for (const mesh of sealedRoof) {
        mesh.material = cutaway ? roofMaterial : panel
        mesh.castShadow = !cutaway
      }
      for (const wall of corridorWalls) wall.castShadow = !cutaway
      glass.opacity = clear ? .09 : 1
      glass.color.setHex(clear ? 0x78bfca : 0x4f7480)
      glass.roughness = clear ? .24 : .84
      opaqueSign.visible = !clear
    },
    sample(ratios: (number | 'HIDDEN')[], visited: boolean[], seconds: number) {
      doors.forEach((door, i) => door.update(ratios[i], visited[i], seconds))
    },
  }
}
