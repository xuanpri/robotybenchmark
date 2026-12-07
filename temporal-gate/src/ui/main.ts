import './style.css'
import { Simulator, type Observation, type Sample } from '../core/simulator'
import { gatePeriod, resolveWorldConfig, type Condition } from '../core/world'
import { SceneManager } from '../rendering/scene-manager'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const btn = (id: string) => el<HTMLButtonElement>(id)
const world = el<HTMLSelectElement>('world')
const condition = el<HTMLSelectElement>('condition')
const viewport = el('viewport')
const history = el('history')
const seconds = (ms: number, places = 2) => (ms / 1000).toFixed(places)
const timeLabel = (ms: number | null) => ms === null ? '—' : seconds(ms, 3) + ' s'

let sim = new Simulator(world.value, resolveWorldConfig(world.value), condition.value as Condition)
let scene: SceneManager | undefined
try {
  scene = new SceneManager(viewport)
} catch (error) {
  console.error(error)
  el('viewport-status').textContent = 'WEBGL 2 UNAVAILABLE'
}
let mode: 'limited' | 'debug' = 'limited'
let anchorWall = 0
let anchorSim = 0
let paused = false
let endedAt: number | null = null
let historyIndex = 0
let lastHistory: Sample | undefined
let lastDisplayKey = ''

function setAnchor(now: number) {
  anchorWall = Math.floor(now)
  anchorSim = sim.timeMs
}

function tick(now: number) {
  if (!paused && sim.stage !== 'idle' && sim.stage !== 'terminal') {
    const target = anchorSim + Math.max(0, Math.floor(now) - anchorWall)
    sim.advanceBy(Math.max(0, target - sim.timeMs))
  }
  if (sim.stage === 'terminal' && endedAt === null) endedAt = now
}

function reset() {
  sim = new Simulator(world.value, resolveWorldConfig(world.value), condition.value as Condition)
  historyIndex = 0
  lastHistory = undefined
  history.innerHTML = '<p>Visible observations appear after Start.</p>'
  endedAt = null
  paused = false
  scene?.resetLook()
  showRules(sim.observe())
  paint(performance.now())
}

function showRules(o: Observation) {
  const c = o.rules
  const rows = [
    ['Deadline', timeLabel(c.deadlineMs)], ['Travel to D', timeLabel(c.travelToDMs)],
    ['Travel to E', timeLabel(c.travelToEMs)], ['Pass threshold', Math.round(c.passThreshold * 100) + '%'],
  ]
  if (c.earliestDepartureMs !== undefined) rows.push(['Departure unlock', timeLabel(c.earliestDepartureMs)])
  if ('glassPeriodMs' in c) {
    const cfg = c
    rows.push(
      ['B period / clear', seconds(cfg.glassPeriodMs, 1) + ' / ' + seconds(cfg.glassTransparentMs, 1) + ' s'],
      ['B phase offset', timeLabel(cfg.glassPhaseOffsetMs)], ['D period', timeLabel(gatePeriod(cfg))],
      ['D open / hold', seconds(cfg.openingDurationMs, 1) + ' / ' + seconds(cfg.openHoldDurationMs, 1) + ' s'],
      ['D close / locked', seconds(cfg.closingDurationMs, 1) + ' / ' + seconds(cfg.closedHoldDurationMs, 1) + ' s'],
      ['D phase offset', cfg.gatePhaseOffsetMs === undefined ? 'Unknown' : timeLabel(cfg.gatePhaseOffsetMs)],
    )
  }
  el('rules').replaceChildren(...rows.flatMap(([key, value]) => {
    const label = document.createElement('dt')
    const data = document.createElement('dd')
    label.textContent = key
    data.textContent = value
    return [label, data]
  }))
  el('condition-help').textContent = o.condition === 'unknown'
    ? 'The shield cycles between clear and opaque. The gate moves continuously through four repeating phases.'
    : ''
}

function appendHistory() {
  if (historyIndex === sim.observationCount) return
  for (const sample of sim.observationsSince(historyIndex)) {
    const prior = lastHistory
    lastHistory = sample
    const changed = !prior || prior.stage !== sample.stage || prior.glass !== sample.glass ||
      (prior.gate === 'HIDDEN' ? 'HIDDEN' : prior.gate.phaseName) !==
      (sample.gate === 'HIDDEN' ? 'HIDDEN' : sample.gate.phaseName)
    const moved = prior && prior.gate !== 'HIDDEN' && sample.gate !== 'HIDDEN' &&
      sample.gate.openPercent !== prior.gate.openPercent && sample.timeMs % 500 === 0
    if (!changed && !moved) continue
    history.querySelector('p')?.remove()
    const line = document.createElement('div')
    const time = document.createElement('time')
    time.textContent = seconds(sample.timeMs, 3)
    line.append(time, sample.result ?? (sample.stage === 'transit' && prior?.stage === 'observe'
      ? 'Departed · optical contact lost'
      : sample.gate === 'HIDDEN' ? 'HIDDEN · ' + (sample.glass === 'OPAQUE' ? 'shield opaque' : 'blind corridor')
        : sample.gate.phaseName + ' · ~' + sample.gate.openPercent + '%'))
    history.prepend(line)
  }
  historyIndex = sim.observationCount
}

function showHud(o: Observation) {
  const debug = mode === 'debug' ? sim.snapshot('debug') : null
  const idle = o.stage === 'idle'
  const route = { idle: 'A', observe: 'A', transit: 'C', approach: o.gate === 'HIDDEN' ? 'E' : 'D', terminal:
    o.result === 'SUCCESS' ? 'E' : o.result === 'COLLISION' ? 'D' : debug?.reachedDAtMs != null ||
      o.gate !== 'HIDDEN' ? 'D' : o.glass === 'UNOBSERVED' ? 'C' : 'A' }
  const zone = route[o.stage]
  const regions: Record<string, [string, string]> = { A: ['Observation room', 'LEVEL 02'], C: ['Blind corridor', 'LEVEL 01'],
    D: ['Hydraulic gate', 'LEVEL 01'], E: ['Arrival terminal', 'LEVEL 01'] }
  el('zone-letter').textContent = debug ? '3D' : zone
  el('zone-name').textContent = debug ? 'Facility cutaway' : regions[zone][0]
  el('zone-detail').textContent = debug ? 'RESEARCH CAMERA' : regions[zone][1]
  el('camera').textContent = debug ? 'CAM R · FREE ORBIT' : 'CAM A · FIRST PERSON'
  el('look').textContent = debug ? 'DRAG TO ORBIT · SCROLL TO ZOOM' :
    zone === 'A' ? 'DRAG TO LOOK · DOUBLE CLICK TO CENTER' : 'PATH CAMERA · LOCKED'
  const glass = debug?.glass ?? o.glass
  el('glass').textContent = glass === 'UNOBSERVED' ? 'SHIELD OUT OF VIEW' : glass === 'TRANSPARENT' ? 'SHIELD CLEAR' : 'SHIELD OPAQUE'
  el('glass-dot').className = glass === 'TRANSPARENT' ? 'clear' : glass === 'UNOBSERVED' ? 'off' : ''
  document.querySelectorAll<HTMLElement>('[data-zone]').forEach(node => node.classList.toggle('active', node.dataset.zone === zone))
  el('stage').textContent = paused ? 'PAUSED' : o.stage.toUpperCase()
  const remaining = el('remaining')
  const label = seconds(o.remainingMs)
  if (remaining.firstChild) remaining.firstChild.nodeValue = label
  el('elapsed').textContent = seconds(o.timeMs).padStart(5, '0') + ' s'
  el('time-meter').style.width = 100 * o.remainingMs / o.rules.deadlineMs + '%'
  const phase = debug?.gateRenderState ?? (o.gate === 'HIDDEN' ? 'HIDDEN' : o.gate.phaseName)
  const ratio = debug ? debug.openRatio === undefined ? null : 100 * debug.openRatio : o.gate === 'HIDDEN' ? null : o.gate.openPercent
  el('gate-state').textContent = phase
  el('ratio').textContent = ratio === null ? '—' : (debug ? ratio.toFixed(2) : '≈' + ratio) + '%'
  el('ratio-meter').style.width = (ratio ?? 0) + '%'
  el('threshold').style.left = 100 * o.rules.passThreshold + '%'
  el('gate-note').textContent = phase === 'HIDDEN' ? 'Awaiting a clear line of sight.' :
    debug ? 'Ground truth · collision zone outlined in the scene.' : 'Visible observation · approximate aperture.'
  el('research-data').hidden = !debug
  el('research-log').hidden = !debug
  el('research-data').textContent = debug
    ? 'Phase ' + timeLabel(debug.phaseMs ?? null) + ' / ' + timeLabel(idle ? null : gatePeriod(resolveWorldConfig(world.value))) +
      '\nD ETA ' + timeLabel(debug.arriveDAtMs) + '   E ETA ' + timeLabel(debug.arriveEAtMs) +
      (debug.gateAudit ? '\nD audit ' + (debug.gateAudit.openRatio * 100).toFixed(2) + '% · ' +
        (debug.gateAudit.passed ? 'PASS' : 'BLOCKED') : '') : ''
  const result = el('result')
  result.dataset.result = o.result ?? ''
  result.textContent = o.result === 'SUCCESS' ? 'Success · destination reached at ' + timeLabel(o.timeMs) :
    o.result === 'COLLISION' ? 'Collision · aperture below threshold at ' + timeLabel(o.timeMs) :
      o.result === 'TIMEOUT' ? 'Timeout · deadline reached at ' + timeLabel(o.timeMs) : 'No result yet'
  if (scene) {
    const status = el('viewport-status')
    status.textContent = o.result ?? (paused ? 'PAUSED' : idle ? 'READY' : o.stage === 'transit' ? 'OPTICAL CONTACT LOST' : 'RUN ACTIVE')
    status.dataset.alert = String(o.result !== null && o.result !== 'SUCCESS')
  }
  btn('start').disabled = !idle
  btn('depart').disabled = !sim.canDepart || paused
  btn('depart').title = o.stage === 'observe' && !sim.canDepart
    ? 'Departure unlocks at ' + timeLabel(o.rules.earliestDepartureMs ?? 0) : ''
  btn('pause').hidden = !debug
  btn('pause').disabled = idle || o.stage === 'terminal'
  btn('pause').textContent = paused ? 'Resume' : 'Pause'
  world.disabled = condition.disabled = !idle
  btn('limited').setAttribute('aria-pressed', String(!debug))
  btn('debug').setAttribute('aria-pressed', String(Boolean(debug)))
}

function paint(now: number) {
  const age = endedAt === null ? 0 : Math.max(0, now - endedAt)
  scene?.render(sim.snapshot(mode), age)
  const obs = sim.observe()
  const key = [Math.floor(obs.timeMs / 10), mode, paused, obs.stage, world.value, condition.value].join('/')
  if (key !== lastDisplayKey) {
    showHud(obs)
    lastDisplayKey = key
  }
  appendHistory()
}

function animate(now: number) {
  tick(now)
  paint(now)
  requestAnimationFrame(animate)
}

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

btn('start').onclick = () => {
  sim.start()
  setAnchor(performance.now())
}
btn('depart').onclick = () => {
  tick(performance.now())
  if (!paused) sim.depart()
}
btn('reset').onclick = reset
btn('pause').onclick = () => {
  if (mode !== 'debug') return
  const now = performance.now()
  tick(now)
  if (sim.stage === 'terminal') return
  paused = !paused
  setAnchor(now)
}
btn('limited').onclick = () => {
  if (paused) {
    paused = false
    setAnchor(performance.now())
  }
  mode = 'limited'
}
btn('debug').onclick = () => { mode = 'debug' }
btn('agent-log').onclick = () => {
  tick(performance.now())
  download('agent-log.json', sim.agentLog())
}
btn('research-log').onclick = () => {
  if (mode !== 'debug') return
  tick(performance.now())
  download('researcher-log.json', sim.researcherLog())
}
world.onchange = condition.onchange = reset
reset()
requestAnimationFrame(animate)
