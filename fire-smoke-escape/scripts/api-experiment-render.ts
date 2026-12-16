import { createSmokeOverview } from '../src/overview'
import { createExpanded, createFire2, createFire3, createFire4, createFire5 } from '../src/scenario'
import type { Fire4Side } from '../src/fire4-layout'
import { createEscapeScene } from '../src/scene'
import { burningAt, type State } from '../src/simulator'
import { sampleSmokeField } from '../src/smoke-contours'
import { ventilationAt } from '../src/ventilation'
import type { ExperimentCamera } from '../src/experiment'

export function createCapture(scenario: 'fire1' | 'fire2' | 'fire3' | 'fire4' | 'fire5' = 'fire1', side: Fire4Side = 'A') {
  const world = scenario === 'fire5' ? createFire5(side) : scenario === 'fire4' ? createFire4(side)
    : scenario === 'fire3' ? createFire3() : scenario === 'fire2' ? createFire2() : createExpanded()
  const scene = createEscapeScene(world.layout, undefined, world.ventilation)
  const overview = createSmokeOverview(world.layout, document.body)
  return (state: State, camera: ExperimentCamera) => {
    const airflow = world.ventilation ? ventilationAt(world.ventilation, state.step) : undefined
    const smokeField = sampleSmokeField(world, state.step)
    if (camera === 'first-person') {
      scene.paint({ ...state, ppm: state.smokePpm, burning: burningAt(world, state.step), airflow, smokeField })
      return scene.canvas.toDataURL('image/png')
    }
    overview.paint(world, state, airflow?.openDoors, smokeField)
    return overview.canvas.toDataURL('image/png')
  }
}
