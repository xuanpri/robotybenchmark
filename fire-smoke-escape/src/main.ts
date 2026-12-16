import './style.css'
import { drawFloorplan } from './floorplan'
import { templates } from './layout'
import { createSmokeOverview } from './overview'
import { agentRequest, disclosedRule, episodeMetrics, parseDecision, telemetry, type Prediction } from './protocol'
import { createCanonical, createExpanded, createFire2, createFire3, createFire4, createFire5, createScenario, createVentilated } from './scenario'
import { createEscapeScene } from './scene'
import { sampleSmokeField } from './smoke-contours'
import { burningAt, initialState, step, type Action, type Mode } from './simulator'
import { ventilationAt } from './ventilation'

const query = new URLSearchParams(location.search)
const get = <E extends HTMLElement>(id: string) => document.getElementById(id) as E
const view = get('view')
const map = get<HTMLCanvasElement>('map')
const overviewMount = get('overview')
const layoutSelect = get<HTMLSelectElement>('layout')
const mode = get<HTMLSelectElement>('mode')
const show = get<HTMLInputElement>('show-agent')
const rules = get('rules')
const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-action]')]
const modeValue = () => mode.value as Mode

layoutSelect.add(new Option('Fire1 · Concourse & Service Galleries', 'fire1'))
layoutSelect.add(new Option('Fire2 · Service Corridor', 'fire2'))
layoutSelect.add(new Option('Fire3 · Junction', 'fire3'))
layoutSelect.add(new Option('Fire4 · Offset Junction / 1', 'fire4-a'))
layoutSelect.add(new Option('Fire4 · Offset Junction / 2', 'fire4-b'))
layoutSelect.add(new Option('Fire5 · Emergency Wayfinding / 1', 'fire5-a'))
layoutSelect.add(new Option('Fire5 · Emergency Wayfinding / 2', 'fire5-b'))
for (const [i, template] of templates.entries()) layoutSelect.add(new Option(template.name, String(i)))
layoutSelect.add(new Option('Switchgear Wing · Airflow', 'airflow'))
const seed = query.get('seed')
if (seed !== null) layoutSelect.add(new Option(`Seed ${seed}`, 'seed', true, true))
if (['fire1', 'fire2', 'fire3', 'fire4-a', 'fire4-b', 'fire5-a', 'fire5-b'].includes(query.get('layout') ?? '')) layoutSelect.value = query.get('layout')!
if (query.get('layout') === 'airflow') layoutSelect.value = 'airflow'
if (query.get('layout') === 'service-annex') layoutSelect.value = '0'
mode.value = query.get('mode') === 'oracle' ? 'oracle' : 'induced'
show.checked = query.get('showAgentOnMap') !== 'false'

function makeWorld() {
  const options = { mode: modeValue(), showAgentOnMap: show.checked }
  if (layoutSelect.value === 'fire1') return createExpanded(options)
  if (layoutSelect.value === 'fire2') return createFire2(options)
  if (layoutSelect.value === 'fire3') return createFire3(options)
  if (layoutSelect.value === 'fire4-a' || layoutSelect.value === 'fire4-b') {
    return createFire4(layoutSelect.value === 'fire4-a' ? 'A' : 'B', options)
  }
  if (layoutSelect.value === 'fire5-a' || layoutSelect.value === 'fire5-b') {
    return createFire5(layoutSelect.value === 'fire5-a' ? 'A' : 'B', options)
  }
  if (layoutSelect.value === 'airflow') return createVentilated(options)
  return layoutSelect.value === 'seed'
    ? createScenario(Number(seed), options)
    : createCanonical(Number(layoutSelect.value), options)
}

let world = makeWorld()
let state = initialState(world)
let scene = createEscapeScene(world.layout, view, world.ventilation)
let overview = world.layout.zones ? createSmokeOverview(world.layout, overviewMount) : undefined
let smokeField: ReturnType<typeof sampleSmokeField> | undefined
let prediction: Prediction | undefined
const airflow = () => world.ventilation ? ventilationAt(world.ventilation, state.step) : undefined
const frame = () => ({
  ...state, ppm: state.smokePpm, burning: burningAt(world, state.step), escaped: state.outcome === 'escaped',
  airflow: airflow(), smokeField,
})

function refresh() {
  get('location').textContent = world.layout.id === 'fire1' ? `Fire1 · ${world.layout.name}` : world.layout.name
  get('map-title').textContent = overview ? '3D smoke overview' : 'Floorplan'
  map.hidden = Boolean(overview)
  overviewMount.hidden = !overview
  get('console').classList.toggle('expanded', Boolean(overview))
  get('heading').textContent = ['NORTH', 'EAST', 'SOUTH', 'WEST'][state.heading]
  get('step').textContent = 'STEP ' + String(state.step).padStart(2, '0')
  get('ppm').textContent = state.smokePpm.toFixed(Number.isInteger(state.smokePpm) ? 0 : 1)
  get('smoke-limit').textContent = `Limit ${world.rules.smokeLimitPpm} PPM`
  get('ppm').classList.toggle('over-limit', state.smokePpm > world.rules.smokeLimitPpm)
  get('history').textContent = state.history.map(entry =>
    `Step ${String(entry.step).padStart(2, '0')} · ${entry.smokePpm} PPM`).join('\n')
  get('status').textContent = {
    running: 'EPISODE ACTIVE', escaped: 'ESCAPED', burned: 'BURNED', smoke_over_limit: 'SMOKE OVER LIMIT',
    trapped_all_exits_blocked: 'EXITS CUT OFF', timeout: 'TIME LIMIT',
  }[state.outcome]
  for (const button of buttons) button.disabled = state.outcome !== 'running'
  rules.textContent = disclosedRule(world) ?? ''
  rules.hidden = world.mode !== 'oracle'
  const air = airflow()
  const panel = get('airflow-panel')
  panel.hidden = !air
  if (air) {
    get('airflow-window').textContent = air.windowOpen ? 'Open' : 'Closed'
    get('airflow-wind').textContent = air.wind ? `Toward ${air.wind.toward} · ${air.wind.strength}` : 'Still air'
    get('airflow-doors').textContent = air.openDoors.join(', ') || 'None'
  }
  smokeField = overview ? sampleSmokeField(world, state.step) : undefined
  scene.paint(frame())
  if (overview) overview.paint(world, state, air?.openDoors, smokeField)
  else drawFloorplan(map, world.layout, show.checked ? state : undefined, world.ventilation && air
      ? { ...air, window: world.ventilation.window } : undefined)
}

function reset(changeScene = false) {
  world = makeWorld()
  state = initialState(world)
  prediction = undefined
  if (changeScene) {
    scene.dispose()
    overview?.dispose()
    scene = createEscapeScene(world.layout, view, world.ventilation)
    overview = world.layout.zones ? createSmokeOverview(world.layout, overviewMount) : undefined
  }
  refresh()
}

function act(action: Action) {
  state = step(world, state, action)
  refresh()
  return telemetry(world, state)
}

const keys: Readonly<Record<string, Action>> = {
  ArrowUp: 'MOVE_FORWARD', KeyW: 'MOVE_FORWARD', ArrowLeft: 'TURN_LEFT', KeyA: 'TURN_LEFT',
  ArrowRight: 'TURN_RIGHT', KeyD: 'TURN_RIGHT', Space: 'WAIT',
}
window.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
    (event.target instanceof HTMLElement && event.target.closest('input, select, button'))) return
  const action = keys[event.code]
  if (action) {
    event.preventDefault()
    act(action)
  }
})
buttons.forEach(button => button.onclick = () => act(button.dataset.action as Action))
get('reset').onclick = () => reset()
layoutSelect.onchange = () => reset(true)
mode.onchange = () => reset()
show.onchange = () => {
  world = { ...world, showAgentOnMap: show.checked }
  refresh()
}

const interfaceApi = {
  observe() {
    scene.paint(frame())
    const firstPerson = scene.canvas.toDataURL('image/png')
    return agentRequest(world, state, overview
      ? { firstPerson, smokeOverview: overview.canvas.toDataURL('image/png') }
      : { firstPerson, floorplan: map.toDataURL('image/png') })
  },
  decide(raw: string) {
    if (state.outcome !== 'running') throw new Error('The episode already ended')
    const decision = parseDecision(raw, state)
    prediction ??= decision.prediction
    return act(decision.action)
  },
  metrics: () => episodeMetrics(world, state, prediction),
}
Object.assign(window, { fireSmokeEscape: interfaceApi })
refresh()

if (query.get('animate') !== '0') {
  let last = 0
  function animate(time: number) {
    if (!document.hidden && time - last >= 90) {
      scene.paint(frame(), time / 1000)
      last = time
    }
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
