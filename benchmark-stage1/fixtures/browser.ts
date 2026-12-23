import { SceneManager } from '../../temporal-gate/src/rendering/scene-manager'
import { spec as blindSpec, walls } from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { gateVisualCase, patrolVisualCase } from './cases'
import { nativeGate, nativePatrol } from './native'
import { compileScenario } from '../src/compiler'
import { gateRecipe, patrolRecipe } from '../src/registry'
import { patrolRenderer } from '../src/render-patrol'
import { createEpisode } from '../src/runner'

function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(message)
}

export async function checkBrowser(host: HTMLElement) {
  const gate = createEpisode(compileScenario(gateRecipe(gateVisualCase.id, gateVisualCase.preset)), 'partial')
  const directGate = nativeGate(gateVisualCase)
  const shiftedGate = createEpisode(compileScenario(gateRecipe('shifted-gate', 'world-a', { phaseMs: 4100 })), 'partial')
  const fullGate = createEpisode(compileScenario(gateRecipe('full-gate', 'world-a')), 'full')
  const shiftedFullGate = createEpisode(compileScenario(gateRecipe('shifted-full-gate', 'world-a', { phaseMs: 4100 })), 'full')
  const view = new SceneManager(host)
  const gateFrame = (episode: typeof gate) => {
    const frame = episode.captureView()
    if (frame.kind !== 'gate') throw new Error('Expected gate frame')
    return frame.camera === 'fixed' ? view.captureFixed(frame.scene) : view.capturePanorama(frame.scene)
  }
  const gateTicks = []
  for (const action of [null, ...gateVisualCase.actions]) {
    if (action) {
      gate.agent.execute(action)
      directGate.step(action)
      if (action.id === 'wait') shiftedGate.agent.execute(action)
    }
    const before = gate.inspect()
    const first = gateFrame(gate)
    equal(first, view.captureFixed(directGate.sim.snapshot('limited')), 'Gate pixels differ from the native renderer')
    if (!first.startsWith('data:image/png;base64,')) throw new Error('Gate capture failed')
    equal(first, gateFrame(gate), 'Gate redraw changed fixed-camera output')
    equal(gate.agent.observe().observation, directGate.sim.observe(), 'Gate observation parity failed')
    if (before.current.tick === 2000 && first === gateFrame(shiftedGate)) throw new Error('Gate visible control failed')
    if (before.current.tick === 2800) {
      if (first !== gateFrame(shiftedGate)) throw new Error('Opaque gate leaked into RGB')
      for (const episode of [fullGate, shiftedFullGate]) episode.agent.execute({ id: 'wait', durationTicks: 2800 })
      const fullBefore = fullGate.inspect()
      if (gateFrame(fullGate) === gateFrame(shiftedFullGate)) throw new Error('Full gate control did not show the aperture')
      equal(fullGate.inspect(), fullBefore, 'Panorama capture advanced the gate clock')
    }
    await new Promise(requestAnimationFrame)
    equal(gate.inspect(), before, 'Gate rendering, wall time or repeated reads changed the episode')
    gateTicks.push(before.current.tick)
  }

  const patrol = createEpisode(compileScenario(patrolRecipe(patrolVisualCase.id, patrolVisualCase.phase)), 'partial')
  const directPatrol = nativePatrol(patrolVisualCase)
  const shiftedPatrol = createEpisode(compileScenario(patrolRecipe('shifted-patrol', 4)), 'partial')
  const fullA = createEpisode(compileScenario(patrolRecipe('full-patrol-a', 0)), 'full')
  const fullB = createEpisode(compileScenario(patrolRecipe('full-patrol-b', 4)), 'full')
  const renderer = patrolRenderer()
  const patrolFrame = (episode: typeof patrol) => {
    const frame = episode.captureView()
    if (frame.kind !== 'patrol') throw new Error('Expected patrol frame')
    return renderer.capture(frame)
  }
  const patrolTicks = []
  try {
    for (const action of [null, ...patrolVisualCase.actions]) {
      if (action) {
        patrol.agent.execute(action)
        directPatrol.step(action)
      }
      const before = patrol.inspect()
      const original = directPatrol.read()
      const frame = renderer.capture({ kind: 'patrol', tick: original.tick, player: original.player,
        robot: original.robot, walls, exit: blindSpec.exit })
      if (!frame.startsWith('data:image/png;base64,')) throw new Error('Patrol capture failed')
      equal(patrolFrame(patrol), frame, 'Patrol pixels differ from the native public-state projection')
      equal(patrol.agent.observe().observation, original, 'Patrol observation parity failed')
      await new Promise(requestAnimationFrame)
      equal(patrol.inspect(), before, 'Patrol rendering, wall time or repeated reads changed the episode')
      patrolTicks.push(before.current.tick)
    }

    // Both worlds have a visible window at spawn. A single move leaves it while
    // the different patrol phases continue to evolve on the other side.
    const localA = createEpisode(compileScenario(patrolRecipe('local-patrol-a', 0)), 'partial')
    if (patrolFrame(localA) === patrolFrame(shiftedPatrol)) throw new Error('Patrol visible control failed')
    for (const episode of [localA, shiftedPatrol, fullA, fullB]) episode.agent.execute({ id: 'right' })
    equal(patrolFrame(localA), patrolFrame(shiftedPatrol), 'Occluded patrol leaked into RGB')
    if (patrolFrame(fullA) === patrolFrame(fullB)) throw new Error('Full patrol control did not see the phase difference')
  } finally {
    renderer.dispose()
  }
  return { gateTicks, patrolTicks, checks: [
    'same fixtures as headless golden replay', 'original gate Three.js capture parity',
    'Three.js patrol capture from original public observations', 'visible targets distinguish phases',
    'paired hidden frames have equal pixels', 'full frames expose current aperture or pose',
    'observation, rendering and wall time do not advance either episode',
  ] }
}
