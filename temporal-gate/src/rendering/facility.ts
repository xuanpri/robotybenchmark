import * as T from 'three'
import { aperture, auditZ, deck, destination, gateZ, portalX, route, windowZ } from './layout'

const metal = (color: number, metalness = .47, roughness = .62) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
const luminous = (color: number, intensity = 2) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: .5 })

export function createFacility(scene: T.Scene) {
  const steel = metal(0x4b5d69, .34)
  const panel = metal(0x2d414b, .35)
  const pale = metal(0x607683)
  const dark = metal(0x131e26)
  const rubber = metal(0x0e171b, .15)
  const copper = metal(0xad8050, .53)
  const amber = luminous(0xe89c40, 1.5)
  const aqua = luminous(0x42c5c5, 1.6)
  const ice = luminous(0xc2e5e3, 1.7)
  const cyanLow = luminous(0x318584, .55)
  const alarm = luminous(0xfa3934, .4)
  const beacon = luminous(0xffba48, 1.4)
  const cover = metal(0x536777)
  const wing = metal(0x354954, .26)
  const solidOccluders: T.Mesh[] = []
  const cutaway: T.Mesh[] = []
  const cube = new T.BoxGeometry(1, 1, 1)
  const cylinder = new T.CylinderGeometry(1, 1, 1, 14)
  const darkInk = '#121b22'

  function box(parent: T.Object3D, m: T.Material, size: number[], xyz: number[], cast = false) {
    const mesh = new T.Mesh(cube, m)
    mesh.scale.set(size[0], size[1], size[2])
    mesh.position.set(xyz[0], xyz[1], xyz[2])
    mesh.castShadow = cast
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function rod(parent: T.Object3D, m: T.Material, radius: number, from: T.Vector3, to: T.Vector3) {
    const mesh = new T.Mesh(cylinder, m)
    const vector = to.clone().sub(from)
    mesh.scale.set(radius, vector.length(), radius)
    mesh.position.copy(from).lerp(to, .5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vector.normalize())
    parent.add(mesh)
    return mesh
  }

  function textPlate(parent: T.Object3D, title: string, sub: string, width: number, at: number[], yaw = 0, accent = '#81e1dd') {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 180
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = darkInk
    ctx.fillRect(0, 0, 768, 180)
    ctx.fillStyle = accent
    ctx.fillRect(14, 14, 5, 152)
    ctx.font = '700 64px monospace'
    ctx.fillText(title, 44, 89)
    ctx.fillStyle = '#b6c6ca'
    ctx.font = '24px monospace'
    ctx.fillText(sub, 48, 137)
    for (let x = 672; x < 735; x += 12) ctx.fillRect(x, 36, 5, 48)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 180 / 768),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
    mesh.position.fromArray(at)
    mesh.rotation.y = yaw
    parent.add(mesh)
    return mesh
  }

  function points(color: number, strength: number, range: number, xyz: number[]) {
    const light = new T.PointLight(color, strength, range, 2)
    light.position.fromArray(xyz)
    scene.add(light)
    return light
  }

  const ambient = new T.HemisphereLight(0xa8ccdc, 0x635445, 1.75)
  const key = new T.DirectionalLight(0xb5d9ef, 2.4)
  key.position.set(19, 25, 9)
  key.target.position.set(-2, 0, -7)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 28, bottom: -28, far: 80 })
  key.shadow.normalBias = .05
  scene.add(ambient, key, key.target)
  const lights = [points(0x76d6e9, 30, 15, [0, 8.2, 9.4]),
    points(0x87d8f3, 130, 21, [3.5, 7.1, -6]), points(0xffa458, 90, 24, [-9, 7, -21]),
    points(0x81bffc, 110, 27, [11, 6, -24])]
  const alarmLight = points(0xf13437, 0, 9, [1.8, 2.5, gateZ + .4])

  // Service hall slab, inlaid decking and structural bays.
  const slab = new T.Group()
  scene.add(slab)
  box(slab, dark, [40, .55, 59], [0, -.63, -11], true)
  for (let x = -17; x <= 17; x += 3.4) {
    for (let z = -36; z < 16; z += 4) {
      const floor = Math.round((x + z) * 10) % 3 === 0 ? steel : panel
      box(slab, floor, [3.34, .12, 3.94], [x, -.24, z])
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 17.2
    for (let z = -34; z < 15; z += 6) {
      box(slab, steel, [.52, 10, .65], [x, 4.8, z], true)
      box(slab, panel, [.35, 6.2, 5.8], [x + side * .18, 3, z + 3], true)
      box(slab, wing, [.44, 1.8, 5.75], [x, 6.7, z + 3])
      box(slab, cyanLow, [.61, .06, 4.9], [x, 4.96, z + 3])
    }
    for (let y = 2.3; y < 4; y += .48) {
      rod(slab, y < 3 ? copper : pale, .13, new T.Vector3(x - side * .8, y, -37), new T.Vector3(x - side * .8, y, 16))
    }
  }
  for (let x = -16; x <= 16; x += 4) {
    box(slab, panel, [3.97, 9, .55], [x, 4.1, -37], true)
    box(slab, steel, [.36, 10.3, .8], [x - 1.95, 4.7, -36.6], true)
    box(slab, aqua, [2.2, .055, .06], [x, 6, -36.66])
  }
  textPlate(slab, 'RESEARCH BAY', 'HYDRAULICS TEST FACILITY', 11, [0, 6.8, -36.61])

  const room = new T.Group()
  scene.add(room)
  const roomRoof: T.Mesh[] = []
  box(room, steel, [12.4, .5, 8.7], [0, deck - .29, 10.5], true)
  for (let x = -5.5; x <= 5.51; x += 1.1) {
    box(room, x % 2 ? panel : steel, [1.07, .07, 8.3], [x, deck - .035, 10.5])
  }
  for (const x of [-5.65, 5.65]) {
    box(room, steel, [.65, 4.45, .7], [x, deck / 2, 6.45], true)
    box(room, steel, [.68, 4.45, .67], [x, deck / 2, 13.5], true)
    rod(room, pale, .1, new T.Vector3(x, .2, 13.5), new T.Vector3(x, deck - .48, 6.45))
    for (let z = 6.55; z < 14.55; z += 1.4) {
      box(room, panel, [.24, 4, 1.36], [x + Math.sign(x) * .5, deck + 1.96, z])
      box(room, steel, [.28, 1, .045], [x + Math.sign(x) * .34, deck + 1.75, z - .62])
    }
  }
  // Route portal through the left side of the workroom.
  for (const child of room.children) {
    if (child.position.x < -6 && Math.abs(child.position.z - 10) < 1.58) child.visible = false
  }
  box(room, panel, [12.5, 3.9, .28], [0, deck + 1.95, 14.7])
  roomRoof.push(box(room, wing, [12.5, .35, 8.7], [0, deck + 4.02, 10.45], true))
  box(room, steel, [12.5, .56, .55], [0, deck + 3.73, windowZ], true)
  box(room, steel, [12.5, .24, .47], [0, deck + .12, windowZ], true)
  for (const x of [-5.8, -2.3, 2.3, 5.8]) {
    box(room, steel, [.19, 3.36, .38], [x, deck + 1.82, windowZ], true)
    box(room, cyanLow, [.026, 2.7, .05], [x + .11, deck + 1.8, windowZ + .21])
  }
  const glass = new T.MeshPhysicalMaterial({ color: 0x638993, metalness: .38, roughness: .75, clearcoat: .12 })
  const glassMesh = box(room, glass, [11.56, 3.24, .075], [0, deck + 1.8, windowZ], true)
  const frostCanvas = document.createElement('canvas')
  frostCanvas.width = 512
  frostCanvas.height = 256
  const frost = frostCanvas.getContext('2d')!
  const frostPixels = frost.createImageData(512, 256)
  let seed = 16
  for (let i = 0; i < frostPixels.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const y = Math.floor(i / 2048)
    const level = 172 + (seed >>> 27) + (y % 8 === 0 ? 17 : 0)
    frostPixels.data.set([level, level, level, 255], i)
  }
  frost.putImageData(frostPixels, 0, 0)
  const frostTexture = new T.CanvasTexture(frostCanvas)
  frostTexture.colorSpace = T.SRGBColorSpace
  const shieldPlate = textPlate(room, 'OPTICAL SHIELD', 'OBSERVATION APERTURE / SEALED', 2.23,
    [0, deck + 1.62, windowZ + .058], 0, '#f6b77c')
  const glassSignal = luminous(0x53daca, 1.3)
  for (const x of [-5.58, 5.58]) box(room, glassSignal, [.19, .19, .11], [x, deck + 3.45, windowZ + .32])
  for (const z of [7.55, 12.25]) {
    box(room, steel, [10.8, .13, .5], [0, deck + 3.78, z])
    box(room, ice, [10.2, .045, .1], [0, deck + 3.69, z])
  }
  textPlate(room, 'B / OPTICAL SHIELD', 'POLARIZED OBSERVATION APERTURE', 2.65, [0, deck + 3.7, windowZ + .32])
  textPlate(room, 'A / OBSERVATION', 'ELEVATED CONTROL ROOM', 4.75, [0, deck + 4.04, windowZ + .02], Math.PI)
  for (const side of [-1, 1]) {
    const x = 2.88 * side
    box(room, dark, [3.48, .85, .75], [x, deck + .44, 8.16], true)
    box(room, steel, [3.63, .14, .91], [x, deck + .88, 8.13])
    box(room, aqua, [3.45, .036, .05], [x, deck + .83, 8.62])
    for (let i = 0; i < 6; i++) {
      box(room, i % 3 === 0 ? amber : rubber, [.15, .03, .15], [x - .47 + i * .18, deck + .964, 8.4])
    }
    const monitor = new T.Group()
    monitor.position.set(x, deck + 1.33, 7.63)
    monitor.rotation.y = -side * .18
    room.add(monitor)
    box(monitor, rubber, [2.46, .73, .16], [0, 0, 0], true)
    textPlate(monitor, side < 0 ? 'OPTICS  /  B' : 'TEST BAY  /  D',
      side < 0 ? 'OBSERVATION ARRAY' : 'HYDRAULIC ASSEMBLY', 2.29, [0, 0, .09])
    rod(room, pale, .045, new T.Vector3(x - 1.6, deck + .42, 6.59),
      new T.Vector3(x + 1.6, deck + .42, 6.59))
    for (const dx of [-1.6, 1.6]) box(room, steel, [.09, .43, .09], [x + dx, deck + .24, 6.59])
  }
  box(room, steel, [.23, 2.8, 2.85], [-5.68, deck + 2.65, 10])
  textPlate(room, 'C / DEPART', 'SEALED SERVICE CHUTE', 1.95, [-5.48, deck + 2.23, 10], Math.PI / 2, '#ffc17b')

  // Connector sections are built in a local frame with parallel floor, walls and ceiling.
  const tube = new T.Group()
  scene.add(tube)
  function tubeSegment(start: T.Vector3, end: T.Vector3, options: { extendStart?: number; extendEnd?: number; omitSide?: number[]; endAperture?: number } = {}) {
    const group = new T.Group()
    const forward = end.clone().sub(start).normalize()
    const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), forward).normalize()
    const up = new T.Vector3().crossVectors(forward, right)
    group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, forward))
    group.position.copy(start)
    tube.add(group)
    const length = start.distanceTo(end)
    const extStart = options.extendStart ?? 0
    const extEnd = options.extendEnd ?? 0
    const mid = (length + extEnd - extStart) / 2
    const depth = length + extStart + extEnd
    const width = 2.56
    const height = 2.35
    box(group, dark, [width, .28, depth], [0, -.14, mid], true)
    for (const side of [-1, 1]) {
      box(group, copper, [.038, .024, depth], [side * .89, .013, mid])
    }
    const roof = box(group, cover, [width + .28, .25, depth], [0, height + .12, mid], true)
    cutaway.push(roof)
    solidOccluders.push(roof)
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + .05)
      // At each elbow, leave only the shared doorway out of the inside wall.
      let wallStart = -extStart
      let wallEnd = length + extEnd
      if (options.omitSide?.[0] === side) wallStart = 1.42
      if (options.omitSide?.[1] === side) wallEnd = length - (options.endAperture ?? 1.42)
      const wallMid = (wallStart + wallEnd) / 2
      const wallDepth = wallEnd - wallStart
      const wall = box(group, wing, [.27, height, wallDepth], [x, height / 2, wallMid], true)
      box(group, steel, [.07, .48, wallDepth], [x - side * .14, .31, wallMid])
      solidOccluders.push(wall)
      for (let s = wallStart + .4; s < wallEnd - .25; s += 1.7) {
        box(group, steel, [.092, 1.95, .09], [x - side * .18, 1.13, s])
        box(group, cyanLow, [.045, .07, 1.02], [x - side * .22, .59, Math.min(s + .42, wallEnd - .52)])
      }
    }
    for (let s = .75; s < length - .25; s += 2.25) {
      const beam = box(group, steel, [2.61, .16, .17], [0, 2.28, s])
      cutaway.push(beam)
    }
    for (let s = .82; s < length - .3; s += 1.5) {
      box(group, s % 3 < 1 ? amber : cyanLow, [.075, .016, .41], [0, .008, s])
      box(group, pale, [2.58, .042, .15], [0, .018, s + .34])
      const light = box(group, ice, [1.36, .048, .08], [0, 2.29, s])
      cutaway.push(light)
    }
    const p = start.clone().lerp(end, .5).add(new T.Vector3(0, 1.98, 0))
    lights.push(points(0x80d7e1, 11, 6, p.toArray()))
  }
  // The initial traverse starts inside A and becomes the chute at the portal.
  const portal = new T.Vector3(portalX, deck, 10)
  tubeSegment(portal, route[1], { extendEnd: 1.4, omitSide: [0, -1] })
  tubeSegment(route[1], route[2], { extendStart: 1.4, omitSide: [-1] })
  tubeSegment(route[2], route[3], { extendEnd: 1.41, omitSide: [0, -1] })
  tubeSegment(route[3], route[4], { extendStart: 1.45, extendEnd: 1.42, omitSide: [-1, 1], endAperture: .78 })
  // Opaque return at the side of the duct. The D access throat turns
  // perpendicular to this last blind leg.
  const returnWall = box(tube, panel, [.24, 2.5, .91], [-.83, 1.25, auditZ - 1.67], true)
  const bulkhead = box(tube, panel, [.32, 2.5, 3.05], [1.43, 1.25, auditZ - .21], true)
  solidOccluders.push(bulkhead, returnWall)
  textPlate(tube, 'C / SERVICE DUCT', 'ENCLOSED ACCESS', 2.55, [-4.1, 1.8, -8.31])

  const gate = new T.Group()
  gate.position.set(0, 0, gateZ)
  scene.add(gate)
  const door = new T.Group()
  gate.add(door)
  const gateLights = [luminous(0xffad65), luminous(0x63e5c5)]
  const stateLamp = luminous(0x6d8691, .45)
  const neutralLamp = new T.Color(0x6d8691)
  for (const side of [-1, 1]) {
    const x = side * 2.11
    box(gate, dark, [.78, 5.65, 1.22], [x, 2.78, 0], true)
    box(gate, steel, [.49, 5.25, .16], [x, 2.62, .68], true)
    box(gate, pale, [.10, 4.99, .2], [x - side * .2, 2.53, .76])
    box(gate, alarm, [.098, 3.29, .058], [x - side * .07, 1.82, .785])
    rod(gate, copper, .15, new T.Vector3(x + side * .48, .26, .58), new T.Vector3(x + side * .48, 3.66, .58))
    rod(gate, pale, .092, new T.Vector3(x + side * .48, 3.4, .58), new T.Vector3(x + side * .48, 5.48, .58))
    for (const y of [.55, 1.13, 4.22, 4.85]) box(gate, copper, [.41, .08, .16], [x, y, .82])
    box(gate, stateLamp, [.24, .19, .13], [x, 3.63, .86])
  }
  box(gate, dark, [4.89, 1.42, .54], [0, 4.77, .45], true)
  box(gate, panel, [4.48, 1.42, .32], [0, 6.29, .42], true)
  box(gate, panel, [4.48, 3.12, .32], [0, 5.44, -.37], true)
  box(gate, steel, [4.42, .18, .97], [0, 7.03, 0], true)
  box(gate, steel, [4.84, .23, 1.34], [0, 5.53, 0])
  box(gate, aqua, [4.33, .048, .045], [0, 5.53, .69])
  textPlate(gate, 'D / HYDRAULIC GATE', 'VERTICAL SECURITY ASSEMBLY', 4.43, [0, 4.84, .66], 0, '#ffc17b')
  const gateLift = aperture.height
  const gaugeBase = 3.0
  const gauge = new T.Group()
  const gaugeCarriage = new T.Group()
  gate.add(gauge)
  gauge.add(gaugeCarriage)
  for (const side of [-1, 1]) {
    const x = side * 2.85
    box(gauge, dark, [.52, gateLift + .46, .20], [x, gaugeBase + gateLift / 2, .98], true)
    box(gauge, pale, [.07, gateLift + .23, .06], [x + side * .12, gaugeBase + gateLift / 2, 1.11])
    for (let quarter = 0; quarter <= 4; quarter++) {
      box(gauge, ice, [.40, .055, .055], [x, gaugeBase + gateLift * quarter / 4, 1.13])
    }
    box(gaugeCarriage, amber, [.58, .19, .18], [x, gaugeBase, 1.26])
  }
  const opticalScreen = new T.Group()
  gate.add(opticalScreen)
  opticalScreen.visible = false
  box(opticalScreen, rubber, [6.65, 7.35, 2.75], [0, 3.56, .16], true)
  for (let x = -3; x <= 3; x += .6) {
    box(opticalScreen, steel, [.035, 7.05, .04], [x, 3.56, 1.55])
  }
  textPlate(opticalScreen, 'D / OPTICAL SCREEN', 'OBSERVATION SHIELDED', 4.9, [0, 3.7, 1.57], 0, '#ffc17b')
  for (let i = 0; i < 7; i++) {
    const y = (i + .5) * .5
    box(door, i % 2 === 0 ? steel : panel, [aperture.width, .5, .25], [0, y, 0], true)
    box(door, pale, [3.56, .046, .07], [0, y + .214, .15])
    for (const side of [-1, 1]) {
      box(door, dark, [.42, .28, .077], [side * 1.42, y, .16])
      box(door, copper, [.077, .246, .039], [side * 1.51, y, .21])
    }
  }
  const doorSignal = luminous(0xbb8b54, .8)
  box(door, doorSignal, [3.5, .09, .07], [0, .10, .15])
  for (let i = 0; i < 17; i++) {
    const stripe = box(gate, i % 2 ? dark : amber, [.21, .023, .46], [-1.68 + .21 * i, .011, .32])
    stripe.rotation.y = .35
  }
  const auditDepth = auditZ - gateZ
  const collision = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(aperture.width, aperture.height, auditDepth)),
    new T.LineBasicMaterial({ color: 0xf3aa5e, transparent: true, opacity: .8, depthTest: false }))
  collision.position.set(0, aperture.height / 2, auditDepth / 2)
  for (const side of [-1, 1]) {
    box(gate, amber, [.045, .02, auditDepth], [side * 1.68, .015, auditDepth / 2])
    box(gate, steel, [.28, .19, .22], [side * 1.52, .05, auditDepth])
  }
  const cameraPath = route.map(p => p.clone().add(new T.Vector3(0, .07, 0)))
  const routeLine = new T.Line(new T.BufferGeometry().setFromPoints(cameraPath),
    new T.LineDashedMaterial({ color: 0x81e9d1, transparent: true, opacity: .7, dashSize: .37, gapSize: .15, depthTest: false }))
  routeLine.computeLineDistances()
  scene.add(routeLine)
  gate.add(collision)
  const agent = new T.Group()
  scene.add(agent)
  const body = new T.Mesh(new T.CapsuleGeometry(.25, .73, 4, 10), aqua)
  body.position.y = .78
  agent.add(body)
  box(agent, dark, [.36, .18, .35], [0, 1.25, 0])
  const agentRing = new T.Mesh(new T.RingGeometry(.39, .45, 24), new T.MeshBasicMaterial({ color: 0x96fff1, side: T.DoubleSide }))
  agentRing.rotation.x = -Math.PI / 2
  agentRing.position.y = .035
  agent.add(agentRing)

  const target = new T.Group()
  scene.add(target)
  const pad = new T.Mesh(new T.CylinderGeometry(2.06, 2.28, .14, 8), steel)
  pad.position.y = -.07
  target.add(pad)
  for (const r of [1.03, 1.89]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .038, 7, 64), beacon)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = .012
    target.add(ring)
  }
  const marker = new T.Mesh(new T.OctahedronGeometry(.32), beacon)
  marker.position.set(0, 1.22, -2.12)
  target.add(marker)
  for (const side of [-1, 1]) {
    box(target, dark, [.45, .85, .52], [side * 1.83, .41, -2.19], true)
    box(target, beacon, [.07, .58, .07], [side * 1.83, .49, -1.90])
  }
  box(target, steel, [2.9, 1.45, .35], [0, .68, -3.58])
  textPlate(target, 'E / ARRIVAL', 'TRANSFER TERMINAL', 2.55, [0, 1.3, -3.39], 0, '#ffcd77')
  const targetLight = points(0xffb54f, 13, 9, [0, 1.3, 0])
  const cutCover = cover.clone()
  cutCover.transparent = true
  cutCover.opacity = .19
  cutCover.depthWrite = false

  function physicalGlass(transparent: boolean) {
    const map = transparent ? null : frostTexture
    if (glass.transparent !== transparent || glass.map !== map) glass.needsUpdate = true
    glass.map = map
    shieldPlate.visible = !transparent
    glass.transparent = transparent
    glass.depthWrite = !transparent
    glass.opacity = transparent ? .11 : 1
    glass.roughness = transparent ? .12 : .85
    glass.metalness = transparent ? .1 : .47
    glass.color.setHex(transparent ? 0x9adad9 : 0x467381)
    glass.emissive.setHex(transparent ? 0x071719 : 0x142b33)
    glassMesh.castShadow = !transparent
    glassSignal.emissive.setHex(transparent ? 0x4ccfb7 : 0xd49956)
  }

  function displayGate(ratio: number | undefined) {
    door.position.y = gateLift * (ratio ?? .34)
    gaugeCarriage.visible = ratio !== undefined
    gaugeCarriage.position.y = gateLift * (ratio ?? 0)
    stateLamp.emissive.copy(ratio === undefined ? neutralLamp : gateLights[ratio === 1 ? 1 : 0].emissive)
    stateLamp.emissiveIntensity = ratio === undefined ? .45 : 1.65
    doorSignal.emissive.setHex(ratio === undefined ? 0x627581 : 0xd39a59)
  }

  function section(debug: boolean, guides: boolean, panorama: boolean) {
    for (const item of cutaway) {
      if (item.material !== cover && item.material !== cutCover) {
        item.visible = !debug
      } else {
        item.material = debug ? cutCover : cover
        item.castShadow = !debug
      }
    }
    roomRoof.forEach(mesh => { mesh.visible = !debug })
    // Remove the near room walls in the researcher perspective to expose the interior.
    for (const child of room.children) {
      if (child.position.z === 14.7 || (child.position.x > 6 && child.position.y > deck)) child.visible = !debug
    }
    collision.visible = debug && guides
    agent.visible = debug || panorama
    routeLine.visible = debug && guides
  }

  function effects(result: string | null, age: number, gateProgress: number, debug: boolean) {
    const failure = result === 'COLLISION' || result === 'TIMEOUT'
    const pulse = .5 + .5 * Math.sin(age * .011)
    const power = result === 'TIMEOUT' ? .31 : 1
    ambient.intensity = (debug ? 2.8 : 2.0) * power
    key.intensity = (debug ? 3.1 : 2.45) * power
    lights.forEach((light, i) => {
      const original = [30, 130, 90, 110][i] ?? 11
      light.intensity = original * power
    })
    ice.emissiveIntensity = 1.7 * power
    alarm.emissiveIntensity = failure ? .7 + pulse * 3 : .45
    alarmLight.intensity = failure ? 8 + pulse * 78 : 0
    const goal = destination(gateProgress)
    target.position.copy(goal)
    targetLight.position.set(goal.x, 1.3, goal.z)
    beacon.emissiveIntensity = result === 'SUCCESS' ? 1.4 + pulse * 2.1 : 1.4 * power
    targetLight.intensity = result === 'SUCCESS' ? 13 + pulse * 32 : 13 * power
    marker.scale.setScalar(result === 'SUCCESS' ? 1 + pulse * .42 : 1)
    marker.rotation.y = result === 'SUCCESS' ? age * .0016 : 0
  }

  return { agent, physicalGlass, displayGate, opticalScreen, section, effects, solidOccluders, glassMesh }
}
