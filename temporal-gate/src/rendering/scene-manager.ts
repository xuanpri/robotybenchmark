import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { RenderSnapshot } from '../core/simulator'
import { exitArmStartDistance, portalX } from '../core/route'
import { createFacility } from './facility'
import { destination, eyeHeight, gateDistance, gateZ, positionAlongRoute, route } from './layout'

type Limited = Extract<RenderSnapshot, { mode: 'limited' }>
const CAPTURE_WIDTH = 960
const CAPTURE_HEIGHT = 540

export class SceneManager {
  readonly #scene = new T.Scene()
  readonly #renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  readonly #human = new T.PerspectiveCamera(51, 1, .035, 115)
  readonly #fixed = new T.PerspectiveCamera(51, 1, .035, 115)
  readonly #debug = new T.PerspectiveCamera(42, 1, .1, 150)
  readonly #facility = createFacility(this.#scene)
  readonly #controls: OrbitControls
  readonly #composer: EffectComposer
  readonly #pass: RenderPass
  #last: RenderSnapshot | null = null
  #lastAge = 0
  #yaw = 0
  #pitch = 0
  #drag = false
  #width = 0
  #height = 0

  constructor(private readonly host: HTMLElement, private readonly options: { researchGuides?: boolean } = {}) {
    const renderer = this.#renderer
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    this.#scene.background = new T.Color(0x101b25)
    this.#scene.fog = new T.FogExp2(0x101b25, .017)
    host.prepend(renderer.domElement)
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D temporal gate facility')
    this.#debug.position.set(26, 25, 28)
    this.#controls = new OrbitControls(this.#debug, renderer.domElement)
    this.#controls.target.set(-1.5, 1.1, -6)
    this.#controls.minDistance = 12
    this.#controls.maxDistance = 72
    this.#controls.maxPolarAngle = Math.PI * .49
    this.#controls.enableDamping = true
    this.#controls.update()
    this.#pass = new RenderPass(this.#scene, this.#human)
    this.#composer = new EffectComposer(renderer)
    this.#composer.addPass(this.#pass)
    this.#composer.addPass(new UnrealBloomPass(new T.Vector2(900, 520), .31, .28, .83))
    this.#composer.addPass(new OutputPass())
    renderer.domElement.addEventListener('pointerdown', e => {
      if (this.#last?.mode !== 'limited' || this.#last.travelProgress !== 0 || this.#last.stage === 'transit') return
      renderer.domElement.setPointerCapture(e.pointerId)
      this.#drag = true
    })
    renderer.domElement.addEventListener('lostpointercapture', () => { this.#drag = false })
    renderer.domElement.addEventListener('pointermove', e => {
      if (!this.#drag) return
      this.#yaw = T.MathUtils.clamp(this.#yaw - e.movementX * .003, -.55, .55)
      this.#pitch = T.MathUtils.clamp(this.#pitch - e.movementY * .003, -.3, .36)
    })
    renderer.domElement.addEventListener('dblclick', () => this.resetLook())
  }

  resetLook() { this.#yaw = this.#pitch = 0 }

  #size(width: number, height: number) {
    this.#renderer.setSize(width, height, false)
    this.#composer.setSize(width, height)
  }

  #apply(snapshot: RenderSnapshot, age: number, panorama = false) {
    const debug = snapshot.mode === 'debug'
    const f = this.#facility
    f.section(debug, debug && (this.options.researchGuides ?? true), panorama)
    f.physicalGlass(snapshot.glass === 'TRANSPARENT')
    f.displayGate(snapshot.gateRenderState === 'HIDDEN' ? undefined : snapshot.openRatio)
    f.opticalScreen.visible = panorama && snapshot.gateRenderState === 'HIDDEN'
    f.effects(snapshot.result, age, snapshot.gateProgress, debug)
    f.agent.position.copy(positionAlongRoute(snapshot.travelProgress, snapshot.gateProgress))
    this.#controls.enabled = debug
  }

  #aim(camera: T.PerspectiveCamera, snap: RenderSnapshot, age: number, human: boolean) {
    const activeRoute = snap.stage === 'transit' || snap.travelProgress > 0
    const origin = positionAlongRoute(snap.travelProgress, snap.gateProgress)
    origin.y += eyeHeight
    const ductCamera = snap.stage === 'transit' &&
      snap.travelProgress / snap.gateProgress * gateDistance >= exitArmStartDistance - 1.7
    const fov = ductCamera ? Math.min(51, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI * 24 / 180) / camera.aspect))) : 51
    if (fov !== camera.fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    if (!activeRoute) {
      const look = new T.Vector3(0, 2.6, gateZ).sub(origin).normalize()
      if (human) {
        look.applyAxisAngle(new T.Vector3(1, 0, 0), this.#pitch)
        look.applyAxisAngle(new T.Vector3(0, 1, 0), this.#yaw)
      }
      camera.position.copy(origin)
      camera.lookAt(origin.clone().add(look))
      return
    }
    const span = snap.gateProgress / gateDistance
    const follow = snap.stage === 'transit' ? Math.min(snap.gateProgress - Number.EPSILON, snap.travelProgress + span * 1.7)
      : snap.travelProgress + span * 1.7
    const ahead = positionAlongRoute(follow, snap.gateProgress)
    const look = ahead.sub(origin.clone().add(new T.Vector3(0, -eyeHeight, 0))).normalize()
    const settle = T.MathUtils.smoothstep(snap.travelProgress / span, 0, 1.6)
    look.lerp(new T.Vector3(0, -.15, -1), 1 - settle).normalize()
    if (snap.result === 'COLLISION') {
      origin.z += .12 + (human ? .14 * Math.sin(age * .04) * Math.exp(-age / 170) : 0)
    }
    if (snap.result === 'SUCCESS') {
      const goal = destination(snap.gateProgress)
      look.copy(goal.add(new T.Vector3(0, .99, -3.5)).sub(origin).normalize())
    }
    if (human && !snap.result) origin.y += Math.sin(snap.timeMs * .012) * .012
    camera.position.copy(origin)
    camera.lookAt(origin.clone().add(look))
  }

  render(snapshot: RenderSnapshot, age = 0) {
    this.#last = snapshot
    this.#lastAge = age
    const width = Math.max(1, this.host.clientWidth)
    const height = Math.max(1, this.host.clientHeight)
    if (width !== this.#width || height !== this.#height) {
      this.#width = width
      this.#height = height
      this.#size(width, height)
      for (const camera of [this.#human, this.#debug]) {
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
    }
    this.#apply(snapshot, age)
    if (snapshot.mode === 'debug') this.#controls.update()
    else this.#aim(this.#human, snapshot, age, true)
    this.#pass.camera = snapshot.mode === 'debug' ? this.#debug : this.#human
    this.#composer.render()
  }

  captureFixed(snapshot: Limited): string {
    return this.#capture(snapshot, false)
  }

  capturePanorama(snapshot: Limited): string {
    return this.#capture(snapshot, true)
  }

  #capture(snapshot: Limited, panorama: boolean): string {
    this.#size(CAPTURE_WIDTH, CAPTURE_HEIGHT)
    const camera = panorama ? this.#debug : this.#fixed
    camera.aspect = CAPTURE_WIDTH / CAPTURE_HEIGHT
    camera.updateProjectionMatrix()
    this.#apply(snapshot, 0, panorama)
    if (!panorama) this.#aim(camera, snapshot, 0, false)
    this.#pass.camera = camera
    this.#composer.render()
    const frame = this.#renderer.domElement.toDataURL('image/png')
    if (this.#last) {
      this.#debug.aspect = this.#width / this.#height
      this.#debug.updateProjectionMatrix()
      this.#size(this.#width, this.#height)
      this.render(this.#last, this.#lastAge)
    }
    return frame
  }

  // Research-side geometry audit, using the same meshes the player sees.
  auditSightlines(gateProgress: number) {
    this.#scene.updateMatrixWorld(true)
    const ray = new T.Raycaster()
    const target = new T.Vector3(0, 2.9, gateZ + .14)
    const targets = [-1.45, 0, 1.45].flatMap(x =>
      [.35, 1.15, 2.05, 2.9].map(y => new T.Vector3(x, y, gateZ + .14)))
    const occluders = this.#facility.solidOccluders
    function firstHit(origin: T.Vector3, end: T.Vector3, meshes: T.Mesh[]) {
      ray.set(origin, end.clone().sub(origin).normalize())
      ray.far = Math.max(0, origin.distanceTo(end) - .02)
      return ray.intersectObjects(meshes, false).length > 0
    }
    const roomEye = route[0].clone().add(new T.Vector3(0, eyeHeight, 0))
    const glass = this.#facility.glassMesh
    const inverseWalls = occluders.map(mesh => mesh.matrixWorld.clone().invert())
    const routeAudit = []
    const camera = new T.PerspectiveCamera(51, CAPTURE_WIDTH / CAPTURE_HEIGHT, .035, 115)
    for (let i = 0; i <= 350; i++) {
      const fractionToD = i / 350
      const distance = gateDistance * fractionToD
      const origin = positionAlongRoute(gateProgress * fractionToD, gateProgress).add(new T.Vector3(0, eyeHeight, 0))
      const atD = i === 350
      const segment = distance < -portalX ? 'A' : atD ? 'D' : 'C'
      const unobstructed = targets.filter(at => !firstHit(origin, at, occluders))
      this.#aim(camera, { mode: 'limited', timeMs: i * 20, stage: atD ? 'approach' : 'transit',
        glass: 'UNOBSERVED', result: null, gateRenderState: 'HIDDEN', gateProgress,
        travelProgress: gateProgress * fractionToD }, 0, false)
      camera.updateMatrixWorld(true)
      const visibleProbes = unobstructed.filter(at => {
        const point = at.clone().project(camera)
        return Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1
      }).length
      const eyeIntersectsWall = inverseWalls.some(matrix => {
        const p = origin.clone().applyMatrix4(matrix)
        return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < .499
      })
      routeAudit.push({ fractionToD, segment, unobstructedProbes: unobstructed.length, visibleProbes, eyeIntersectsWall })
    }
    return { roomOpenSightline: !firstHit(roomEye, target, occluders),
      roomVisibleProbes: targets.filter(at => !firstHit(roomEye, at, occluders)).length,
      roomShieldedSightline: targets.every(at => firstHit(roomEye, at, [...occluders, glass])),
      totalBladeProbes: targets.length, routeAudit }
  }
}
