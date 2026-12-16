import * as T from 'three'
import { directions, key, neighbors, offset, same, tileAt, type Heading, type Layout, type Point } from './layout'
import { drawLocalSmoke, smokeRgb } from './smoke-palette'
import { createSmokeVolume } from './smoke-volume'
import type { Ventilation, ventilationAt } from './ventilation'

const cell = 2.3
const ceiling = 3.04
const cube = new T.BoxGeometry()
const concrete = new T.MeshStandardMaterial({ color: 0xb0afa2, roughness: .9 })
const ceramic = new T.MeshStandardMaterial({ color: 0xa1a294, roughness: .76 })
const green = new T.MeshStandardMaterial({ color: 0x47635b, metalness: .22, roughness: .68 })
const steel = new T.MeshStandardMaterial({ color: 0x3b4a46, metalness: .42, roughness: .54 })
const black = new T.MeshStandardMaterial({ color: 0x1b2729, metalness: .22, roughness: .79 })
const fireDoor = new T.MeshStandardMaterial({ color: 0xa88556, metalness: .41, roughness: .55 })
const rubber = new T.MeshStandardMaterial({color: 0x1c2321, roughness: .9})
const orange = new T.MeshStandardMaterial({ color: 0x94452d, metalness: .26, roughness: .56 })
const strip = new T.MeshBasicMaterial({ color: 0xe8aa55 })
const lamp = new T.MeshBasicMaterial({ color: 0xe7eadc })
const led = new T.MeshBasicMaterial({ color: 0xee623c })
const floors = [0x454c46, 0x4a514b, 0x515750, 0x414a44].map(color =>
  new T.MeshStandardMaterial({ color, metalness: .12, roughness: .82 }))
const sharedMaterials = new Set<T.Material>([concrete, ceramic, green, steel, black, fireDoor,
  rubber, orange, strip, lamp, led, ...floors])

type Vector = [number, number, number]
export type SceneFrame = {
  position: Point; heading: Heading; ppm: number; step: number; burning: readonly Point[]
  escaped?: boolean
  airflow?: ReturnType<typeof ventilationAt>
  smokeField?: ReadonlyMap<string, Float32Array>
}

function box(parent: T.Object3D, material: T.Material, size: Vector, position: Vector) {
  const mesh = new T.Mesh(cube, material)
  mesh.scale.fromArray(size)
  mesh.position.fromArray(position)
  parent.add(mesh)
  return mesh
}

function sign(parent: T.Object3D, line: string, sub: string, width: number, height: number,
  position: Vector, style: 'room' | 'door' | 'exit' = 'room') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')!
  const ink = style === 'exit' ? '#d8f8d1' : style === 'door' ? '#f4d39c' : '#e4ebe2'
  ctx.fillStyle = style === 'exit' ? '#215942' : '#253530'
  ctx.fillRect(0, 0, 512, 160)
  ctx.strokeStyle = ink
  ctx.lineWidth = 3
  ctx.strokeRect(7, 7, 498, 146)
  ctx.fillStyle = ink
  ctx.fillRect(21, 23, 9, 114)
  ctx.font = '900 70px sans-serif'
  ctx.fillText(line, 44, sub ? 87 : 105, 425)
  if (sub) {
    ctx.font = '700 24px monospace'
    ctx.fillText(sub, 48, 125, 415)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map: texture }))
  mesh.position.fromArray(position)
  parent.add(mesh)
  return mesh
}

function noiseTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#8f9487'
  ctx.fillRect(0, 0, 256, 256)
  for (let n = 0; n < 20000; n++) {
    const x = (n * 3877 + (n * n % 401)) % 256
    const y = (n * 1543 + (n * n % 509)) % 256
    ctx.fillStyle = n % 3 ? 'rgba(230,232,220,.05)' : 'rgba(38,52,45,.065)'
    ctx.fillRect(x, y, 1 + n % 5, 1 + n % 3)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(2, 2)
  texture.anisotropy = 8
  return texture
}

function wallFace(parent: T.Object3D, direction: Point, roomSign?: { id: string; name: string },
  fixture = false, window = false) {
  const [dx, dz] = direction
  const face = new T.Group()
  face.position.set(dx * (cell * .5 - .014), 0, dz * (cell * .5 - .014))
  face.rotation.y = Math.atan2(-dx, -dz)
  parent.add(face)
  box(face, ceramic, [cell, 1.02, .034], [0, .57, .013])
  box(face, green, [cell, .28, .036], [0, .93, .035])
  box(face, steel, [cell, .14, .056], [0, .08, .025])
  box(face, black, [cell, .045, .063], [0, 1.10, .024])
  box(face, black, [cell, .09, .054], [0, 2.88, .025])
  box(face, steel, [.022, 1.74, .027], [cell * .49, 1.99, .019])
  if (roomSign) sign(face, roomSign.id, roomSign.name.toUpperCase(), 1.15, .36, [0, window ? 1.35 : 1.87, .068])
  if (fixture) {
    box(face, rubber, [.44, .22, .13], [0, .39, .07])
    box(face, strip, [.29, .077, .024], [0, .39, .148])
  }
  return face
}

function makeWindow(face: T.Group) {
  const glass = new T.MeshBasicMaterial({ color: 0x6d9da9 })
  box(face, steel, [1.49, .63, .12], [0, 2.13, .08])
  box(face, black, [1.34, .5, .12], [0, 2.13, .13])
  const sash = new T.Group()
  sash.position.set(-.65, 2.13, .19)
  face.add(sash)
  box(sash, steel, [1.29, .49, .055], [.645, 0, 0])
  box(sash, glass, [1.15, .365, .018], [.645, 0, .036])
  box(sash, steel, [.037, .42, .026], [.645, 0, .054])
  return sash
}

function makeDoor(parent: T.Group, id: string, axis: 'x' | 'z') {
  const frame = new T.Group()
  frame.rotation.y = axis === 'x' ? Math.PI / 2 : 0
  parent.add(frame)
  for (const side of [-1, 1]) {
    box(frame, steel, [.25, 3.02, .38], [side * 1.025, 1.52, 0])
    box(frame, strip, [.045, 2.18, .02], [side * .88, 1.14, .205])
    box(frame, strip, [.045, 2.18, .02], [side * .88, 1.14, -.205])
  }
  box(frame, black, [1.82, .48, .4], [0, 2.8, 0])
  for (const side of [-1, 1]) {
    const label = sign(frame, id, 'FIRE DOOR', 1.11, .342, [0, 2.77, side * .214], 'door')
    label.rotation.y = side < 0 ? Math.PI : 0
    box(frame, led, [.13, .06, .03], [.65, 2.76, side * .218])
  }
  const leaf = new T.Group()
  frame.add(leaf)
  const blocker = box(leaf, fireDoor, [1.82, 2.57, .23], [0, 1.285, 0])
  for (const side of [-1, 1]) {
    box(leaf, steel, [.037, 2.51, .031], [0, 1.285, side * .124])
    box(leaf, black, [1.33, .18, .05], [0, .98, side * .137])
    box(leaf, strip, [.78, .056, .018], [0, .98, side * .168])
    for (const x of [-.35, .35]) box(leaf, black, [.025, 2.46, .019], [x, 1.28, side * .122])
  }
  return { leaf, blocker }
}

function makeExit(root: T.Group, label: string, connection: Point) {
  const gate = new T.Group()
  gate.rotation.y = Math.atan2(connection[0], connection[1])
  root.add(gate)
  box(gate, steel, [1.87, 2.24, .16], [0, 1.12, -.98])
  box(gate, green, [1.56, .029, .71], [0, .02, -.61])
  box(gate, lamp, [1.56, .017, .059], [0, .027, -.258])
  for (const side of [-1, 1]) {
    box(gate, green, [.82, 1.98, .12], [side * .425, 1.04, -.876])
    box(gate, black, [.42, .11, .07], [side * .36, 1.12, -.784])
    box(gate, led, [.045, .06, .04], [side * .97, 1.12, -.785])
  }
  box(gate, black, [1.66, .42, .21], [0, 2.3, -.99])
  sign(gate, label, 'EMERGENCY EGRESS', 1.57, .371, [0, 2.3, -.877], 'exit')
  for (const side of [-1, 1]) {
    box(gate, black, [.14, 2.19, .24], [side * .9, 1.095, -.85])
    box(gate, lamp, [.035, 1.77, .025], [side * .9, 1.2, -.722])
  }
}

function createFireMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform float time;
      varying vec2 vUv;
      void main() {
        float y = vUv.y;
        float x = vUv.x - .5;
        float sway = sin(time * 5. + y * 7.) * y * .16;
        float tongues = sin((x + sway) * 24. + time * 6. + y * 12.) * .12
          + sin(x * 44. - time * 9. + y * 27.) * .075
          + sin(x * 78. + time * 14. - y * 33.) * .032;
        float profile = (1. - y) * .48 - abs(x + sway) + tongues * (.25 + y);
        float taper = 1. - smoothstep(.56, .99, y);
        float flame = smoothstep(-.024, .071, profile) * taper;
        float core = smoothstep(.022, .29, profile) * (1. - smoothstep(.16, .73, y));
        float rim = smoothstep(.004, .06, profile);
        vec3 color = mix(vec3(.76, .055, .009), vec3(1., .36, .025), rim);
        color = mix(color, vec3(1., .9, .49), core);
        gl_FragColor = vec4(color, flame * .91);
        #include <colorspace_fragment>
      }
    `,
  })
}

export function createEscapeScene(layout: Layout, parent?: HTMLElement, ventilation?: Ventilation) {
  const colorMatched = layout.zones !== undefined
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(1088, 694, false)
  renderer.setClearColor(0x242a27)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  const canvas = colorMatched ? document.createElement('canvas') : renderer.domElement
  if (colorMatched) {
    canvas.width = renderer.domElement.width
    canvas.height = renderer.domElement.height
  }
  const image = colorMatched ? canvas.getContext('2d')! : undefined
  parent?.append(canvas)
  const scene = new T.Scene()
  const fog = new T.FogExp2(0x666b62, .032)
  const volume = colorMatched ? createSmokeVolume(layout, cell) : undefined
  if (!volume) scene.fog = fog
  scene.add(new T.HemisphereLight(0xe4eae6, 0x77716a, 2.0))
  const sunlight = new T.DirectionalLight(0xffecce, 1.07)
  sunlight.position.set(12, 18, -7)
  scene.add(sunlight)
  const camera = new T.PerspectiveCamera(56, 1088 / 694, .045, 100)
  const wall = concrete.clone()
  wall.map = noiseTexture()
  const openings = new Map<string, ReturnType<typeof makeDoor> & { position: Point }>()
  const blockers: T.Mesh[] = []
  const fireMaterial = createFireMaterial()
  const fireGeometry = new T.PlaneGeometry(1.58, 2.09)
  const fires = new Map<string, T.Mesh>()
  const ray = new T.Raycaster()
  const direction = new T.Vector3()
  const target = new T.Vector3()
  let windowSash: T.Group | undefined

  for (let z = 0; z < layout.grid.length; z++) {
    for (let x = 0; x < layout.grid[z].length; x++) {
      const point: Point = [x, z]
      const adjacent = directions.filter(dir => tileAt(layout, offset(point, dir)) !== 'WALL')
      const root = new T.Group()
      root.position.set(x * cell, 0, z * cell)
      if (tileAt(layout, point) === 'WALL') {
        if (adjacent.length) {
          scene.add(root)
          blockers.push(box(root, wall, [cell, ceiling, cell], [0, ceiling / 2, 0]))
        }
        continue
      }
      scene.add(root)
      const floor = layout.zones ? floors[1] : floors[(x * 11 + z * 7) % floors.length]
      const surface = layout.zones ? cell : cell - .015
      box(root, floor, [surface, .08, surface], [0, -.045, 0])
      box(root, wall, [cell, .12, cell], [0, ceiling + .06, 0])
      const room = layout.rooms.find(entry => same(entry.anchor, point))
      const directionsSign = layout.wayfinding?.find(entry => same(entry.position, point))
      directions.forEach((dir, index) => {
        if (tileAt(layout, offset(point, dir)) === 'WALL') {
          const window = !!ventilation && ventilation.window.wall === index && same(ventilation.window.position, point)
          const roomSign = directionsSign?.wallMounted && directionsSign.approach === index ? undefined : room
          const face = wallFace(root, dir, roomSign, (x + z + index) % 4 === 0, window)
          if (window) windowSash = makeWindow(face)
          box(root, steel, dir[0] ? [.08, .08, cell] : [cell, .08, .08],
            [dir[0] * .99, 2.72, dir[1] * .99])
        }
      })

      const door = layout.doors.find(entry => same(entry.position, point))
      if (door) openings.set(key(point), { ...makeDoor(root, door.id, door.axis), position: point })
      const exit = Object.entries(layout.exits).find(([, pos]) => same(pos, point))
      if (exit) makeExit(root, exit[0].replace('_', ' '), adjacent[0])

      if (directionsSign) {
        const [dx, dz] = directions[directionsSign.approach]
        const single = directionsSign.lines.length === 1
        const depth = single || directionsSign.wallMounted ? 1.03 : -.4
        const top = directionsSign.wallMounted ? 2.03 : single ? 1.94 : 2.48
        const width = directionsSign.wallMounted ? 1.14 : 1.62
        const height = directionsSign.wallMounted ? .24 : .33
        for (const [i, label] of directionsSign.lines.entries()) {
          const panel = sign(root, label, '', width, height, [depth * dx, top - i * (height + .027), depth * dz], 'exit')
          panel.rotation.y = Math.atan2(-dx, -dz)
        }
      }

      if (!door && !exit && ((x + z) % 3 === 0 || room)) {
        const fixture = new T.Group()
        fixture.rotation.y = adjacent.some(([dx]) => dx !== 0) ? Math.PI / 2 : 0
        root.add(fixture)
        box(fixture, black, [.57, .1, 1.36], [0, 2.91, 0])
        for (const side of [-1, 1]) box(fixture, lamp, [.11, .019, 1.21], [side * .13, 2.85, 0])
      }
      if (!door && !exit && adjacent.length === 2) {
        const axis = adjacent.every(([dx]) => dx === 0)
        if (axis || adjacent.every(([, dz]) => dz === 0)) {
          for (const side of [-1, 1]) {
            box(root, green, axis ? [.036, .011, cell * .79] : [cell * .79, .011, .036],
              [axis ? side * .84 : 0, .009, axis ? 0 : side * .84])
          }
        }
      }
      if (room) {
        const wallDirection = directions.find(dir => tileAt(layout, offset(point, dir)) === 'WALL')
        if (wallDirection) {
          const piping = new T.Group()
          const [dx, dz] = wallDirection
          piping.position.set(dx * .95, 0, dz * .95)
          piping.rotation.y = Math.atan2(-dx, -dz)
          root.add(piping)
          box(piping, orange, [.064, 2.63, .064], [.79, 1.4, 0])
          box(piping, orange, [1.47, .062, .063], [.08, 2.71, 0])
          box(piping, black, [.23, .22, .13], [.79, 1.43, .044])
        }
      }
    }
  }

  const aerosolCanvas = document.createElement('canvas')
  aerosolCanvas.width = aerosolCanvas.height = 64
  const dust = aerosolCanvas.getContext('2d')!
  const halo = dust.createRadialGradient(32, 32, 0, 32, 32, 32)
  halo.addColorStop(0, colorMatched ? 'rgba(255,255,255,0.55)' : 'rgba(224,221,199,0.55)')
  halo.addColorStop(.28, colorMatched ? 'rgba(255,255,255,0.16)' : 'rgba(216,219,206,0.16)')
  halo.addColorStop(1, colorMatched ? 'rgba(255,255,255,0)' : 'rgba(202,209,194,0)')
  dust.fillStyle = halo
  dust.fillRect(0, 0, 64, 64)
  const aerosol = new T.SpriteMaterial({
    map: new T.CanvasTexture(aerosolCanvas), transparent: true, depthWrite: false, opacity: 0,
    toneMapped: !colorMatched,
  })
  const particles = Array.from({ length: 20 }, (_, i) => {
    const sprite = new T.Sprite(aerosol)
    const size = .037 + (i % 5) * .016
    sprite.scale.set(size, size, size)
    scene.add(sprite)
    return sprite
  })

  if (volume) {
    const converted = new Map<T.Material, T.Material>()
    scene.traverse(object => {
      if (!(object instanceof T.Mesh) || !(object.material instanceof T.Material)) return
      const original = object.material
      let shaded = converted.get(original)
      if (!shaded) {
        shaded = volume.material(sharedMaterials.has(original) ? original.clone() : original)
        converted.set(original, shaded)
      }
      object.material = shaded
    })
  }

  function paint(frame: SceneFrame, time = frame.step * .37) {
    const [x, z] = frame.position
    const [dx, dz] = directions[frame.heading]
    const setback = frame.escaped ? 1.04 : 0
    camera.position.set(x * cell - dx * setback, 1.62, z * cell - dz * setback)
    camera.lookAt(x * cell + dx * 5, 1.57, z * cell + dz * 5)
    camera.updateMatrixWorld()
    if (colorMatched) {
      const [r, g, b] = smokeRgb(frame.ppm)
      aerosol.color.setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace)
    }
    if (frame.smokeField) volume?.paint(frame.smokeField)
    fog.density = .009 + Math.min(frame.ppm, 500) * .0002
    aerosol.opacity = Math.min(.68, frame.ppm / 350)
    particles.forEach((particle, i) => {
      const depth = .7 + (i * 7 % 17) * .36
      const sideways = ((i * 11 % 19) - 9) * .105 + Math.sin(time + i) * .16
      particle.position.set(x * cell + dx * depth - dz * sideways,
        .53 + (i * 7 % 15) * .139 + Math.cos(time + i) * .16,
        z * cell + dz * depth + dx * sideways)
    })
    if (windowSash) windowSash.rotation.y = frame.airflow?.windowOpen ? -.74 : 0
    for (const [id, door] of openings) {
      door.leaf.visible = !same(door.position, frame.position) && !frame.airflow?.openDoors.includes(id)
    }
    for (const flame of fires.values()) flame.visible = false
    scene.updateMatrixWorld(true)
    const opaque = [...blockers, ...[...openings.values()].filter(door => door.leaf.visible).map(door => door.blocker)]
    const unobstructed: Point[] = []
    fireMaterial.uniforms.time.value = time
    for (const point of frame.burning) {
      const [fx, fz] = point
      target.set(fx * cell, 1.0, fz * cell)
      direction.subVectors(target, camera.position)
      ray.far = direction.length() - .01
      ray.set(camera.position, direction.normalize())
      if (ray.intersectObjects(opaque, false).length) continue
      let flame = fires.get(key(point))
      if (!flame) {
        flame = new T.Mesh(fireGeometry, fireMaterial)
        flame.position.copy(target)
        scene.add(flame)
        fires.set(key(point), flame)
      }
      flame.quaternion.copy(camera.quaternion)
      flame.visible = true
      unobstructed.push(point)
    }
    renderer.render(scene, camera)
    if (image) {
      image.drawImage(renderer.domElement, 0, 0)
      drawLocalSmoke(image, 22, 24, frame.ppm)
    }
    return unobstructed
  }
  function dispose() {
    const materials = new Set<T.Material>([fireMaterial, aerosol, wall])
    const geometries = new Set<T.BufferGeometry>([fireGeometry])
    scene.traverse(object => {
      if (object instanceof T.Mesh) {
        if (object.geometry !== cube) geometries.add(object.geometry)
        if (!sharedMaterials.has(object.material)) materials.add(object.material)
      }
    })
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) {
      if ('map' in material && material.map instanceof T.Texture) material.map.dispose()
      material.dispose()
    }
    volume?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
  return { paint, dispose, canvas }
}
