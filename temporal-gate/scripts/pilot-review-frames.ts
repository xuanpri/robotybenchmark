import { createPilotSimulator, type PanoramaVisibility, type PilotCamera } from '../src/interface/api-pilot'
import type { WorldId } from '../src/core/world'
import { SceneManager } from '../src/rendering/scene-manager'

export function createCameraCapture(world: WorldId = 'world-a') {
  let offset = 0
  let sim = createPilotSimulator('T-Unknown', offset, world)
  const scene = new SceneManager(document.getElementById('frame-host')!, { researchGuides: false })
  const previous = new Map<PilotCamera, { state: string; png: string }>()

  return (camera: PilotCamera, timeMs: number, phaseOffsetMs: number,
    panoramaVisibility: PanoramaVisibility = 'window-limited') => {
    if (timeMs < sim.timeMs || offset !== phaseOffsetMs) {
      offset = phaseOffsetMs
      sim = createPilotSimulator('T-Unknown', offset, world)
    }
    sim.advanceBy(timeMs - sim.timeMs)
    const snapshot = sim.snapshot('limited')
    if (camera === 'overview' && panoramaVisibility === 'always-visible' && snapshot.gateRenderState === 'HIDDEN') {
      const gate = sim.snapshot('debug')
      snapshot.gateRenderState = gate.gateRenderState
      snapshot.openRatio = gate.openRatio
    }
    const state = JSON.stringify([snapshot.glass, snapshot.gateRenderState, snapshot.openRatio])
    const last = previous.get(camera)
    if (last?.state === state) return last.png
    const png = camera === 'overview' ? scene.capturePanorama(snapshot) : scene.captureFixed(snapshot)
    previous.set(camera, { state, png })
    return png
  }
}

export function createFrameCapture() {
  const capture = createCameraCapture()
  return (timeMs: number, phaseOffsetMs: number) => ({
    overview: capture('overview', timeMs, phaseOffsetMs),
    'first-person': capture('first-person', timeMs, phaseOffsetMs),
  })
}
