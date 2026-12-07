import { Simulator, replay } from '../src/core/simulator'
import { worlds } from '../src/core/world'
import { createAgent } from '../src/interface/agent'
import { SceneManager } from '../src/rendering/scene-manager'

export function run() {
  const host = document.querySelector<HTMLElement>('#viewport')!
  const view = new SceneManager(host)
  const c = worlds['world-a']
  const first = new Simulator('world-a', c, 'unknown')
  const shifted = new Simulator('shifted', { ...c, gatePhaseOffsetMs: 4100 }, 'unknown')
  const equalPixels = () => view.captureFixed(first.snapshot('limited')) === view.captureFixed(shifted.snapshot('limited'))
  const idle = equalPixels()
  first.start()
  shifted.start()
  first.advanceBy(2000)
  shifted.advanceBy(2000)
  const clearDifferent = !equalPixels()
  first.advanceBy(800)
  shifted.advanceBy(800)
  const opaque = equalPixels()
  const opaqueTruthDiffers = first.snapshot('debug').openRatio !== shifted.snapshot('debug').openRatio
  first.depart()
  shifted.depart()
  first.advanceBy(5300)
  shifted.advanceBy(5300)
  const transitTruthDiffers = first.snapshot('debug').openRatio !== shifted.snapshot('debug').openRatio
  const transit = equalPixels()
  const beforeDebug = view.captureFixed(first.snapshot('limited'))
  view.render(shifted.snapshot('debug'))
  const afterDebug = view.captureFixed(first.snapshot('limited'))
  const geometry = view.auditSightlines(first.snapshot('limited').gateProgress)

  const agent = createAgent(snap => view.captureFixed(snap))
  agent.reset('world-a', 'unknown')
  const agentFrame = agent.captureFrame!()
  const humanSim = new Simulator('world-a', c, 'unknown')
  humanSim.start()
  humanSim.advanceBy(2000)
  const canvas = host.querySelector('canvas')!
  canvas.setPointerCapture = () => {}
  view.render(humanSim.snapshot('limited'))
  const humanBefore = canvas.toDataURL()
  canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }))
  canvas.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, movementX: 150, movementY: 32 }))
  view.render(humanSim.snapshot('limited'))
  const humanLookMoves = humanBefore !== canvas.toDataURL()
  const agentFrameUnchanged = agentFrame === agent.captureFrame!()
  return { idle, clearDifferent, opaque, opaqueTruthDiffers, transit, transitTruthDiffers,
    debugIsolation: beforeDebug === afterDebug, geometry, humanLookMoves,
    fixedFrame: agentFrame.startsWith('data:image/png;base64,'), agentFrameUnchanged }
}

export function verifyReplay(log: ReturnType<Simulator['researcherLog']>) {
  const restored = replay(log)
  return JSON.stringify(restored.researcherLog()) === JSON.stringify(log)
}
