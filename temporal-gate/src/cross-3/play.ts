import * as T from 'three'
import { createCrossFacility } from './facility'
import { replayPose } from './camera-route'
import { apiFrameMetadata, type CrossCamera, type CrossFrame } from './api-observation'
import { crossApiRequest, crossApiSampleMs, type ActionRecord, type CrossCondition } from './api-input'
import { crossConfig, CrossSimulator, gateIds, hardSeedNames, readingAt, roomIds, seedNames, type CrossAction, type CrossLimitedSnapshot, type CrossSnapshot, type RoomId } from './simulator'
import { createPanoramaCamera, panoramaProfiles, type PanoramaProfile } from './panorama'
import { replayAt, solveRoutes, verifySolution } from './solver'

const get = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const seed = get<HTMLSelectElement>('#seed')
const play = get<HTMLButtonElement>('#play')
const manual = get<HTMLButtonElement>('#manual')
const wait = get<HTMLButtonElement>('#wait')
const waitMs = get<HTMLInputElement>('#wait-ms')
const seek = get<HTMLInputElement>('#seek')
const elapsed = get<HTMLOutputElement>('#elapsed')
const status = get<HTMLElement>('#status')
const badges = get<HTMLElement>('#rooms')
const gateStatus = get<HTMLElement>('#gate-readings')
const auditTable = get<HTMLElement>('#audits')
const roomButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-room]')]
const seconds = (ms: number) => (ms / 1000).toFixed(3) + ' s'
const names = { SUCCESS: '通关成功', COLLISION: '撞门', TIMEOUT: '超时' } as const

function rendererFor(id: string) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(640, 360, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.16
  renderer.domElement.setAttribute('aria-label', id === '#first' ? 'Agent 第一人称' : '研究者全景')
  get(id).append(renderer.domElement)
  return renderer
}

function init() {
  const scene = new T.Scene()
  const limitedRenderer = rendererFor('#first')
  const debugRenderer = rendererFor('#panorama')
  scene.background = new T.Color(0x101b25)
  scene.fog = new T.FogExp2(0x101b25, .0105)
  const sky = new T.HemisphereLight(0xb1d7e8, 0x645548, 1.72)
  const key = new T.DirectionalLight(0xc3e0ff, 2.75)
  key.position.set(19, 28, 13)
  key.target.position.set(-2, 0, -4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -31, right: 31, top: 30, bottom: -30, far: 85 })
  key.shadow.normalBias = .048
  const fill = new T.DirectionalLight(0x6c9eb7, .85)
  fill.position.set(-8, 11, -14)
  scene.add(sky, key, key.target, fill)
  const facility = createCrossFacility(scene)
  const camera = new T.PerspectiveCamera(43, 16 / 9, .035, 140)
  const panorama = { baseline: createPanoramaCamera('baseline'), readability: createPanoramaCamera('readability') }
  const agent = new T.Mesh(new T.SphereGeometry(.23, 14, 10),
    new T.MeshBasicMaterial({ color: 0xfaffeb }))
  scene.add(agent)
  const avatarLight = new T.PointLight(0x8fe9d7, 9, 3, 2)
  agent.add(avatarLight)

  function drawPanorama(obs: CrossSnapshot, readings: (number | 'HIDDEN')[], profile: PanoramaProfile) {
    const { width, height } = panoramaProfiles[profile]
    if (debugRenderer.domElement.width !== width) debugRenderer.setSize(width, height, false)
    agent.visible = true
    agent.position.copy(replayPose(obs).foot).add(new T.Vector3(0, .47, 0))
    facility.setView(true, obs.glass !== 'OPAQUE', profile === 'readability')
    facility.sample(readings, roomIds.map(id => obs.visited.includes(id)), obs.timeMs / 1000)
    debugRenderer.render(scene, panorama[profile])
  }

  function views(sim: CrossSimulator, which: 'both' | 'first' | 'panorama' = 'both') {
    const limited = sim.snapshot('limited')
    const debug = sim.snapshot('debug')
    const pose = replayPose(limited)
    const clear = limited.glass !== 'OPAQUE'
    const roomFlags = roomIds.map(id => limited.visited.includes(id))
    if (which !== 'panorama') {
      agent.visible = false
      camera.position.copy(pose.at)
      camera.lookAt(pose.look)
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(pose.horizontalFov / 2)) / camera.aspect))
      camera.updateProjectionMatrix()
      facility.setView(false, clear)
      facility.sample(gateIds.map(id => {
        const state = limited.gates[id]
        return state === 'HIDDEN' ? state : state.openRatio
      }), roomFlags, sim.timeMs / 1000)
      limitedRenderer.render(scene, camera)
    }
    if (which !== 'first') {
      drawPanorama(limited, gateIds.map(id => debug.gates[id].openRatio), 'baseline')
    }
    return { limited, debug }
  }

  function apiFrame(sim: CrossSimulator, view: CrossCamera, unshielded: boolean, profile: PanoramaProfile = 'baseline') {
    const visibility = view === 'P' && unshielded ? 'panorama-unshielded' : 'window-limited'
    const obs = sim.snapshot('limited', visibility)
    const metadata = apiFrameMetadata(obs)
    if (!metadata) return null
    if (view === 'E') {
      views(sim, 'first')
      return { ...metadata, imageUrl: limitedRenderer.domElement.toDataURL('image/png') }
    }
    drawPanorama(obs, gateIds.map(id => {
      const state = obs.gates[id]
      return state === 'HIDDEN' ? state : state.openRatio
    }), profile)
    return { ...metadata, imageUrl: debugRenderer.domElement.toDataURL('image/png') }
  }

  for (const [label, names] of [['Cross-3', seedNames], ['Cross-3 Hard', hardSeedNames]] as const) {
    const group = document.createElement('optgroup')
    group.label = label
    group.append(...names.map(name => new Option(name, name)))
    seed.append(group)
  }
  let config = crossConfig()
  let solution = solveRoutes(config)[0]
  let verified = verifySolution(config, solution)
  let sim = replayAt(config, solution, 0)
  let isManual = false
  let playbackAt: { wall: number; sim: number } | null = null
  let manualAt: { wall: number; sim: number } | null = null
  let frame = 0

  function updateControls() {
    const obs = sim.snapshot('limited')
    const moving = obs.stage === 'transit'
    elapsed.value = seconds(sim.timeMs)
    status.textContent = sim.result ? names[sim.result] : moving ? '行进中 · 前往 ' + obs.move?.to
      : obs.anchor === 'A' ? 'A 观察室' : obs.anchor + ' 气闸'
    badges.replaceChildren(...roomIds.map(room => {
      const span = document.createElement('span')
      span.textContent = room
      span.dataset.visited = String(obs.visited.includes(room))
      return span
    }))
    gateStatus.textContent = gateIds.map(id => {
      const state = obs.gates[id]
      return id + ' ' + (state === 'HIDDEN' ? 'HIDDEN' : (state.openRatio * 100).toFixed(1) + '%')
    }).join('　')
    const debug = sim.snapshot('debug')
    auditTable.replaceChildren(...debug.audits.map(audit => {
      const tr = document.createElement('tr')
      for (const cell of [seconds(audit.timeMs), audit.kind === 'enter' ? '进门' : '出门',
        audit.gate, (audit.openRatio * 100).toFixed(2) + '%', audit.passed ? '通过' : '撞门']) {
        const td = document.createElement('td')
        td.textContent = cell
        tr.append(td)
      }
      return tr
    }))
    seek.disabled = isManual
    if (!isManual) seek.value = String(sim.timeMs)
    const decision = isManual && sim.stage === 'decision'
    wait.disabled = waitMs.disabled = !decision
    roomButtons.forEach(button => {
      button.disabled = !decision || obs.visited.includes(button.dataset.room as RoomId)
    })
  }

  function paint() {
    views(sim)
    updateControls()
  }

  function loop(now: number) {
    if (playbackAt) {
      const t = Math.min(solution.arrivedMs, playbackAt.sim + Math.floor(now - playbackAt.wall))
      sim = replayAt(config, solution, t)
      if (t === solution.arrivedMs) playbackAt = null
    } else if (manualAt) {
      sim.advanceTo(manualAt.sim + Math.floor(now - manualAt.wall))
      if (sim.stage !== 'transit') manualAt = null
    }
    play.textContent = playbackAt ? '暂停' : '播放验证路线'
    paint()
    if (playbackAt || manualAt) frame = requestAnimationFrame(loop)
  }

  function seekTo(t: number) {
    cancelAnimationFrame(frame)
    playbackAt = manualAt = null
    isManual = false
    sim = replayAt(config, solution, t)
    play.textContent = '播放验证路线'
    paint()
  }

  function selectSeed() {
    config = crossConfig(seed.value)
    solution = solveRoutes(config)[0]
    verified = verifySolution(config, solution)
    seek.max = String(solution.arrivedMs)
    get('#route').textContent = solution.order.join(' → ') + ' / ' + seconds(verified.timeMs)
    seekTo(0)
  }

  seed.onchange = selectSeed
  seek.oninput = () => seekTo(Number(seek.value))
  play.onclick = () => {
    if (playbackAt) {
      seekTo(sim.timeMs)
      return
    }
    if (isManual || sim.timeMs >= solution.arrivedMs) seekTo(0)
    playbackAt = { wall: performance.now(), sim: sim.timeMs }
    frame = requestAnimationFrame(loop)
  }
  manual.onclick = () => {
    seekTo(0)
    sim = new CrossSimulator(config)
    sim.start()
    isManual = true
    paint()
  }
  wait.onclick = () => {
    if (!waitMs.reportValidity()) return
    sim.step({ type: 'WAIT', durationMs: waitMs.valueAsNumber })
    paint()
  }
  roomButtons.forEach(button => { button.onclick = () => {
    sim.begin(button.dataset.room as RoomId)
    updateControls()
    manualAt = { wall: performance.now(), sim: sim.timeMs }
    frame = requestAnimationFrame(loop)
  } })
  selectSeed()

  function apiSession(preset: string, condition: CrossCondition, profile: PanoramaProfile = 'baseline') {
    const rules = crossConfig(preset)
    const run = new CrossSimulator(rules)
    const actions: ActionRecord[] = []
    const textHistory: CrossLimitedSnapshot[] = []
    const frames: CrossFrame[] = []
    const overview = condition === 'P-无遮挡'
    const current = () => run.snapshot('limited', overview ? 'panorama-unshielded' : 'window-limited')

    function observe() {
      if (run.stage !== 'decision') return
      if (condition === 'T-Known') textHistory.push(current())
      else {
        const frame = apiFrame(run, overview ? 'P' : 'E', overview, profile)
        if (frame) frames.push(frame)
      }
    }

    run.start()
    observe()
    return {
      request: () => crossApiRequest(rules, condition, current(), actions, textHistory, frames),
      state: () => run.snapshot('debug'),
      apply(action: CrossAction) {
        const timeMs = run.timeMs
        if (action.type === 'WAIT') {
          if (!Number.isSafeInteger(action.durationMs) || action.durationMs <= 0 || action.durationMs % 100) {
            throw new RangeError('WAIT requires a positive integer multiple of 100 ms')
          }
          const end = Math.min(timeMs + action.durationMs, rules.deadlineMs)
          for (let t = timeMs + crossApiSampleMs; t < end; t += crossApiSampleMs) {
            run.advanceTo(t)
            observe()
          }
          run.advanceTo(end)
        } else if (action.type === 'GO_TO') run.step(action)
        else throw new RangeError('Unknown action')
        actions.push({ timeMs, action })
        observe()
        return run.snapshot('debug')
      },
    }
  }

  return {
    apiSession,
    capturePanoramicSample(d3PhaseMs: number) {
      const rules = crossConfig('seed-1')
      const fixture = new CrossSimulator(rules)
      fixture.start()
      const obs = fixture.snapshot('limited', 'panorama-unshielded')
      const d3 = readingAt({ ...rules.gates.D3, phaseOffsetMs: 0 }, d3PhaseMs)
      const readings = gateIds.map(id => id === 'D3' ? d3 : obs.gates[id])
      drawPanorama(obs, readings.map(reading => reading === 'HIDDEN' ? reading : reading.openRatio), 'readability')
      return { d3, imageUrl: debugRenderer.domElement.toDataURL('image/png') }
    },
    summaries(world: 'world-cross-3' | 'world-cross-3-hard' = 'world-cross-3') {
      return (world === 'world-cross-3-hard' ? hardSeedNames : seedNames).map(name => {
        const rules = crossConfig(name)
        const options = solveRoutes(rules)
        return {
          seed: name, config: rules, optimal: options[0],
          tiedOptima: options.filter(o => o.arrivedMs === options[0].arrivedMs).map(o => o.order),
          alternatives: options.map(o => ({ order: o.order, arrivedMs: o.arrivedMs })),
          verified: verifySolution(rules, options[0]),
        }
      })
    },
    capture(timeMs: number, preset: string, which: 'both' | 'first' | 'panorama' = 'both') {
      const rules = crossConfig(preset)
      return this.captureState(replayAt(rules, solveRoutes(rules)[0], timeMs), which)
    },
    reviewRequests(condition: CrossCondition) {
      const rules = crossConfig('seed-1')
      const route = solveRoutes(rules)[0]
      const demo = new CrossSimulator(rules)
      const actions: ActionRecord[] = []
      const textHistory: CrossLimitedSnapshot[] = []
      const frames: CrossFrame[] = []
      const checkpoints: ReturnType<typeof crossApiRequest>[] = []
      const camera: CrossCamera = condition === 'P-无遮挡' ? 'P' : 'E'
      const alwaysVisible = condition === 'P-无遮挡'
      const current = () => demo.snapshot('limited', alwaysVisible ? 'panorama-unshielded' : 'window-limited')
      function observe() {
        if (condition === 'T-Known') textHistory.push(current())
        else {
          const frame = apiFrame(demo, camera, alwaysVisible)
          if (frame) frames.push(frame)
        }
      }
      function checkpoint() {
        checkpoints.push(crossApiRequest(rules, condition, current(), actions, textHistory, frames))
      }
      function waitThrough(end: number) {
        if (end === demo.timeMs) return
        actions.push({ timeMs: demo.timeMs, action: { type: 'WAIT', durationMs: end - demo.timeMs } })
        for (let t = demo.timeMs + crossApiSampleMs; t < end; t += crossApiSampleMs) {
          demo.advanceTo(t)
          observe()
        }
        demo.advanceTo(end)
        observe()
      }
      demo.start()
      observe()
      checkpoint()
      waitThrough(6000)
      checkpoint()
      for (const leg of route.legs.slice(0, 2)) {
        waitThrough(leg.startMs)
        const action = { type: 'GO_TO', targetRoomId: leg.to } as const
        actions.push({ timeMs: demo.timeMs, action })
        demo.step(action)
        observe()
        checkpoint()
        if (leg.to === 'R1') {
          waitThrough(demo.timeMs + 2000)
          checkpoint()
        }
      }
      return checkpoints
    },
    captureForApi(timeMs: number, preset: string, view: CrossCamera, unshielded = view === 'P', profile: PanoramaProfile = 'baseline') {
      const rules = crossConfig(preset)
      return apiFrame(replayAt(rules, solveRoutes(rules)[0], timeMs), view, unshielded, profile)
    },
    captureState(simulator: CrossSimulator, which: 'both' | 'first' | 'panorama' = 'both') {
      const { limited, debug } = views(simulator, which)
      return { limited, debug,
        first: which === 'panorama' ? undefined : limitedRenderer.domElement.toDataURL('image/png'),
        panorama: which === 'first' ? undefined : debugRenderer.domElement.toDataURL('image/png'),
      }
    },
    geometryAudit(seedName: string) {
      const rules = crossConfig(seedName)
      const route = solveRoutes(rules)[0]
      const blocks: { xyz: number[]; extent: number[]; inverse: T.Matrix4 }[] = []
      facility.setView(false, true)
      scene.updateMatrixWorld(true)
      scene.traverse(object => {
        if (!(object instanceof T.Mesh) || !(object.geometry instanceof T.BoxGeometry) ||
            !object.visible || object.parent?.userData.gateMechanism) return
        blocks.push({ xyz: object.getWorldPosition(new T.Vector3()).toArray(),
          extent: object.scale.toArray(), inverse: object.matrixWorld.clone().invert() })
      })
      const hits: { timeMs: number; level: number; point: number[]; blocker: {xyz: number[]; extent: number[]} }[] = []
      const point = new T.Vector3()
      const local = new T.Vector3()
      for (const leg of route.legs) {
        for (let timeMs = leg.startMs; timeMs < leg.arriveMs; timeMs += 20) {
          const { foot } = replayPose(replayAt(rules, route, timeMs).snapshot('limited'))
          for (const [dx, dz] of [[0, 0], [.15, 0], [-.15, 0], [0, .15], [0, -.15]]) {
            for (const level of [.86, 1.65]) {
              point.set(foot.x + dx, foot.y + level, foot.z + dz)
              const hit = blocks.find(block => {
                local.copy(point).applyMatrix4(block.inverse)
                return Math.max(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)) < .496
              })
              if (hit) hits.push({ timeMs, level, point: point.toArray(), blocker: { xyz: hit.xyz, extent: hit.extent } })
            }
          }
        }
      }
      return hits
    },
    // Renders at the same pose while independently varying the hidden phase truth.
    maskedFrame(seedName: string, position: 'A' | 'TRANSIT' | 'R1') {
      const rules = crossConfig('seed-1')
      const route = solveRoutes(rules)[0]
      const target = position === 'A' ? 3500 : position === 'TRANSIT' ? 18000 : 20000
      const baseline = replayAt(rules, route, target)
      const altered = crossConfig(seedName)
      if (position === 'R1') altered.gates.D1 = rules.gates.D1
      const masked = replayAt(altered, route, target)
      if (masked.snapshot('limited').location !== baseline.snapshot('limited').location) {
        throw new Error('Comparison must share the camera station')
      }
      return this.captureState(masked, 'first').first
    },
  }
}

try {
  Object.assign(window, { cross3Review: init() })
} catch (error) {
  console.error(error)
  status.textContent = '当前浏览器未能创建 WebGL 2 回放。'
  status.setAttribute('role', 'alert')
}
