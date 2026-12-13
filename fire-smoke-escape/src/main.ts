import './style.css'
import { drawFloorplan } from './floorplan'
import { templates } from './layout'
import { agentRequest, disclosedRule, episodeMetrics, parseDecision, telemetry, type Prediction } from './protocol'
import { createCanonical, createScenario, createVentilated } from './scenario'
import { createEscapeScene } from './scene'
import { burningAt, initialState, step, type Action, type Mode } from './simulator'
import { ventilationAt } from './ventilation'

const query = new URLSearchParams(location.search)
const get = <E extends HTMLElement>(id: string) => document.getElementById(id) as E
const view = get('view')
const map = get<HTMLCanvasElement>('map')
const layoutSelect = get<HTMLSelectElement>('layout')
const mode = get<HTMLSelectElement>('mode')
const show = get<HTMLInputElement>('show-agent')
const rules = get('rules')
const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-action]')]
const modeValue = () => mode.value as Mode

for (const [i, template] of templates.entries()) layoutSelect.add(new Option(template.name, String(i)))
layoutSelect.add(new Option('Switchgear Wing · Airflow', 'airflow'))
const seed = query.get('seed')
if (seed !== null) layoutSelect.add(new Option(`Seed ${seed}`, 'seed', true, true))
if (query.get('layout') === 'airflow') layoutSelect.value = 'airflow'
mode.value = query.get('mode') === 'oracle' ? 'oracle' : 'induced'
show.checked = query.get('showAgentOnMap') !== 'false'

function makeWorld() {
  const options = { mode: modeValue(), showAgentOnMap: show.checked }
  if (layoutSelect.value === 'airflow') return createVentilated(options)
  return layoutSelect.value === 'seed'
    ? createScenario(Number(seed), options)
    : createCanonical(Number(layoutSelect.value), options)
}

let world = makeWorld()
let state = initialState(world)
let scene = createEscapeScene(world.layout, view, world.ventilation)
let prediction: Prediction | undefined
const airflow = () => world.ventilation ? ventilationAt(world.ventilation, state.step) : undefined
const frame = () => ({
  ...state, ppm: state.smokePpm, burning: burningAt(world, state.step), escaped: state.outcome === 'escaped',
  airflow: airflow(),
})

function refresh() {
  get('location').textContent = world.layout.name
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
  scene.paint(frame())
  drawFloorplan(map, world.layout, show.checked ? state : undefined, world.ventilation && air
    ? { ...air, window: world.ventilation.window } : undefined)
}

function reset(changeScene = false) {
  world = makeWorld()
  state = initialState(world)
  prediction = undefined
  if (changeScene) {
    scene.dispose()
    scene = createEscapeScene(world.layout, view, world.ventilation)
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
    return agentRequest(world, state, {
      firstPerson: scene.canvas.toDataURL('image/png'),
      floorplan: map.toDataURL('image/png'),
    })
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
