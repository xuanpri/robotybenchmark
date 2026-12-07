import './play.css'
import { Simulator } from '../core/simulator'
import { resolveWorldConfig } from '../core/world'
import { SceneManager } from '../rendering/scene-manager'

const root = document.getElementById('temporal-gate-play')!
const select = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(name)!
const limited = select<HTMLButtonElement>('[data-view=limited]')
const debug = select<HTMLButtonElement>('[data-view=debug]')
const start = select<HTMLButtonElement>('[data-action=start]')
const depart = select<HTMLButtonElement>('[data-action=depart]')
const reset = select<HTMLButtonElement>('[data-action=reset]')
const world = select<HTMLSelectElement>('[data-world]')
const status = select('[data-status]')
const area = select('[data-area]')
const gate = select('[data-gate]')
const elapsed = select('[data-elapsed]')
const remaining = select('[data-remaining]')
const zones = { idle: '观察室', observe: '观察室', transit: '封闭通道', approach: '闸门 / 终点', terminal: '运行结束' }
const phases = { HIDDEN: '闸门不可见', OPENING: '闸门开启中', OPEN: '闸门已开启', CLOSING: '闸门关闭中', CLOSED: '闸门已关闭' }
const timeText = (ms: number) => (ms / 1000).toFixed(2).padStart(5, '0') + ' s'

function createRun() {
  return new Simulator(world.value, resolveWorldConfig(world.value), 'unknown')
}

function play(scene: SceneManager) {
  let sim = createRun()
  let mode: 'limited' | 'debug' = 'limited'
  let startedAt = 0
  let endedAt: number | null = null

  function tick(now: number) {
    if (sim.stage !== 'idle' && sim.stage !== 'terminal') {
      sim.advanceBy(Math.max(0, Math.floor(now - startedAt) - sim.timeMs))
    }
    if (sim.stage === 'terminal') endedAt ??= now
  }

  function show(element: HTMLElement, value: string) {
    if (element.textContent !== value) element.textContent = value
  }

  function paint(now: number) {
    const sample = sim.observe()
    const rules = sample.rules
    const snapshot = sim.snapshot(mode)
    scene.render(snapshot, endedAt === null ? 0 : now - endedAt)
    const research = mode === 'debug'
    const idle = sample.stage === 'idle'
    show(elapsed, timeText(sample.timeMs))
    show(remaining, timeText(sample.remainingMs))
    show(area, research ? '全景剖面' : sample.result === 'SUCCESS' ? '抵达终点' : zones[sample.stage])
    const phase = research ? snapshot.gateRenderState : sample.gate === 'HIDDEN' ? 'HIDDEN' : sample.gate.phaseName
    const opening = research ? snapshot.openRatio === undefined ? null : Math.round(snapshot.openRatio * 100)
      : sample.gate === 'HIDDEN' ? null : sample.gate.openPercent
    show(gate, phases[phase] + (opening === null ? '' : ' · ' + (research ? '' : '约 ') + opening + '%'))
    show(status, sample.result === 'SUCCESS' ? '通行成功 · 抵达终点 ' + timeText(sample.timeMs) :
      sample.result === 'COLLISION' ? `通行失败 · 抵达时闸门开合度不足 ${Math.round(rules.passThreshold * 100)}%。` :
      sample.result === 'TIMEOUT' ? `通行失败 · ${rules.deadlineMs / 1000} 秒时限已用完。` :
      sample.stage === 'transit' ? '沿固定通道推进中。全景可拖拽旋转，滚轮或双指缩放。' :
      sample.stage === 'approach' ? '已通过闸门，正在前往终点。' :
      sample.stage === 'observe' && !sim.canDepart ? `观察中 · ${timeText(rules.earliestDepartureMs ?? 0)} 解锁出发。` :
      research ? '拖拽旋转，滚轮或双指缩放。' :
      idle ? '点击开始观察，然后选择出发时机。' :
        `拖拽环顾，在合适的时机出发。${rules.travelToDMs / 1000} 秒后审核闸门，${rules.travelToEMs / 1000} 秒后抵达终点。`)
    start.disabled = !idle
    depart.disabled = !sim.canDepart
    world.disabled = !idle
    limited.setAttribute('aria-pressed', String(!research))
    debug.setAttribute('aria-pressed', String(research))
  }

  function animate(now: number) {
    tick(now)
    paint(now)
    requestAnimationFrame(animate)
  }

  function switchView(next: typeof mode) {
    mode = next
    const now = performance.now()
    tick(now)
    paint(now)
  }

  limited.onclick = () => switchView('limited')
  debug.onclick = () => switchView('debug')
  start.onclick = () => {
    if (sim.stage !== 'idle') return
    startedAt = performance.now()
    sim.start()
    paint(startedAt)
  }
  depart.onclick = () => {
    const now = performance.now()
    tick(now)
    sim.depart()
    paint(now)
  }
  reset.onclick = world.onchange = () => {
    sim = createRun()
    endedAt = null
    scene.resetLook()
    paint(performance.now())
  }

  document.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey ||
        !(event.target instanceof HTMLElement) ||
        event.target.closest('input, textarea, select, [contenteditable]') ||
        (event.target !== document.body && !root.contains(event.target))) return
    if (event.key === '1') limited.click()
    else if (event.key === '2') debug.click()
    else if (event.code === 'Space' && !event.target.closest('button')) {
      event.preventDefault()
      const action = start.disabled ? depart : start
      action.click()
    }
  })
  paint(performance.now())
  requestAnimationFrame(animate)
}

try {
  play(new SceneManager(select('[data-scene]')))
} catch (error) {
  console.error(error)
  status.textContent = '当前窗口无法启动 WebGL 2，请在支持硬件加速的浏览器里打开。'
  status.setAttribute('role', 'alert')
  for (const control of [start, depart, reset, limited, debug, world]) control.disabled = true
}
