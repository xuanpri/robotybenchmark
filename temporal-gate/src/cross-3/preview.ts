import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createCrossFacility, rooms } from './facility'

const stage = document.querySelector<HTMLElement>('#stage')!
const status = document.querySelector<HTMLElement>('#status')!
const glassButton = document.querySelector<HTMLButtonElement>('#glass')!
const cutButton = document.querySelector<HTMLButtonElement>('#cutaway')!
const markerButton = document.querySelector<HTMLButtonElement>('#visited')!
const previewButton = document.querySelector<HTMLButtonElement>('#animate')!
const views = [...document.querySelectorAll<HTMLButtonElement>('[data-view]')]
const slides = [...document.querySelectorAll<HTMLInputElement>('[data-aperture]')]
const readouts = [...document.querySelectorAll<HTMLOutputElement>('output')]
const legend = document.querySelector<HTMLElement>('#legend')!

const poses = {
  overview: { at: [23, 32.5, 37], look: [0, 1.55, -3.0], label: '全景 · 可拖动旋转，滚轮缩放' },
  observe: { at: [0, 6.34, 13.8], look: [0, 4.06, -11.4], label: 'A 观察室 · 视水平 78°' },
  stair: { at: [-5.28, 1.89, 7.70], look: [-5.28, -.68, 4.25], label: 'C 封闭通道 · 楼梯下段' },
} as const
const roomPoses = Object.fromEntries(rooms.map(room => [room.id, {
  at: [.26 + room.x, 2.15, room.z - 5.5], look: [room.x - .44, 2.13, room.z - 1.35],
  label: room.id + ' 气闸内 · ' + room.door + ' 内侧观察窗',
}]))
const allPoses = { ...poses, ...roomPoses }

function init() {
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.16
  renderer.domElement.setAttribute('aria-label', 'Cross-3 交互式三维美术预览')
  stage.prepend(renderer.domElement)
  scene.background = new T.Color(0x101b25)
  scene.fog = new T.FogExp2(0x101b25, .0105)

  const sky = new T.HemisphereLight(0xb1d7e8, 0x645548, 1.72)
  const key = new T.DirectionalLight(0xc3e0ff, 2.75)
  key.position.set(19, 28, 13)
  key.target.position.set(-2, 0, -4)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -31, right: 31, top: 30, bottom: -30, far: 85 })
  key.shadow.normalBias = .048
  const fill = new T.DirectionalLight(0x6c9eb7, .85)
  fill.position.set(-8, 11, -14)
  scene.add(sky, key, key.target, fill)

  const facility = createCrossFacility(scene)
  const camera = new T.PerspectiveCamera(43, 1, .045, 140)
  const control = new OrbitControls(camera, renderer.domElement)
  control.minDistance = 25
  control.maxDistance = 93
  control.maxPolarAngle = Math.PI * .49
  let view = 'overview'
  let cutaway = true
  let clear = true
  let showVisited = false
  let animationStart: number | null = null
  let frameId = 0
  const apertures = [.39, .70, .95]

  function paint() {
    frameId = 0
    const seconds = animationStart === null ? 0 : (performance.now() - animationStart) / 1000
    const ratios = animationStart === null ? apertures : apertures.map((base, i) =>
      T.MathUtils.clamp(base + .37 * Math.sin(seconds * (1.0 - i * .14) + i), 0, 1))
    facility.sample(ratios, [showVisited, false, false], seconds)
    readouts.forEach((output, i) => { output.value = Math.round(ratios[i] * 100) + '%' })
    renderer.render(scene, camera)
    if (animationStart !== null) invalidate()
  }

  function invalidate() {
    if (!frameId) frameId = requestAnimationFrame(paint)
  }

  function resize() {
    const w = Math.max(1, stage.clientWidth)
    const h = Math.max(1, stage.clientHeight)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = view === 'observe'
      ? T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(39)) / camera.aspect))
      : view === 'overview' ? 43 : view === 'stair' ? 63 : 66
    camera.updateProjectionMatrix()
    invalidate()
  }

  function applyView() {
    const pose = allPoses[view as keyof typeof allPoses]
    const panorama = view === 'overview'
    camera.position.fromArray(pose.at)
    control.enabled = panorama
    control.target.fromArray(pose.look)
    if (panorama) control.update()
    else camera.lookAt(control.target)
    status.textContent = pose.label
    stage.dataset.mode = view
    cutButton.disabled = !panorama
    glassButton.disabled = !panorama && view !== 'observe'
    views.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)))
    facility.setView(panorama && cutaway, clear)
    resize()
  }

  views.forEach(button => { button.onclick = () => { view = button.dataset.view!; applyView() } })
  glassButton.onclick = () => {
    clear = !clear
    glassButton.setAttribute('aria-pressed', String(clear))
    glassButton.textContent = clear ? 'B 窗透明' : 'B 窗不透明'
    facility.setView(view === 'overview' && cutaway, clear)
    invalidate()
  }
  cutButton.onclick = () => {
    cutaway = !cutaway
    cutButton.setAttribute('aria-pressed', String(cutaway))
    facility.setView(view === 'overview' && cutaway, clear)
    invalidate()
  }
  markerButton.onclick = () => {
    showVisited = !showVisited
    markerButton.setAttribute('aria-pressed', String(showVisited))
    invalidate()
  }
  function setAnimation(active: boolean) {
    animationStart = active ? performance.now() : null
    previewButton.setAttribute('aria-pressed', String(active))
    previewButton.textContent = active ? '暂停美术演示' : '播放美术演示'
    invalidate()
  }
  previewButton.onclick = () => setAnimation(animationStart === null)
  slides.forEach((slide, i) => {
    slide.value = String(apertures[i] * 100)
    slide.oninput = () => {
      apertures[i] = Number(slide.value) / 100
      if (animationStart !== null) setAnimation(false)
      invalidate()
    }
  })
  new ResizeObserver(resize).observe(stage)
  control.addEventListener('change', invalidate)
  applyView()
}

try {
  init()
} catch (error) {
  console.error(error)
  legend.hidden = true
  status.textContent = '无法创建 WebGL 预览，请用支持 WebGL 2 的浏览器打开。'
  status.setAttribute('role', 'alert')
}
