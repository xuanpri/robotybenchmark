import { actions, initialState, step, type Action, type State, type World } from './simulator'
import { windNames } from './ventilation'

export const experimentModel = 'gpt-6.2-sol'
export const experimentApiBase = 'https://home.conc.tech:9999'
export const trialsPerCondition = 3
export const experimentConditions = {
  'text-only': { label: 'Text', rules: true, camera: null },
  'image-first-person': { label: '第一人称', rules: false, camera: 'first-person' },
  'image-overhead': { label: '全景', rules: false, camera: 'smoke-overview' },
  'text-first-person': { label: 'Text + 第一人称', rules: true, camera: 'first-person' },
  'text-overhead': { label: 'Text + 全景', rules: true, camera: 'smoke-overview' },
} as const
export type Condition = keyof typeof experimentConditions
export type ExperimentCamera = 'first-person' | 'smoke-overview'
type ImagePart = { type: 'image_url'; image_url: { url: string } }

const commonPrompt = (maxSteps: number) => [
  'A fire is spreading inside the building and smoke is hazardous. Find an exit and escape alive.',
  'You control one player. MOVE_FORWARD advances one cell in your current heading unless there is a wall. TURN_LEFT and TURN_RIGHT rotate 90 degrees. WAIT stays in place.',
  'Every accepted action advances the simulation by exactly one step. The fire, smoke and player all remain frozen while you decide. Entering a burning position or being exposed to lethal smoke ends the episode.',
  `You have at most ${maxSteps} actions. The action history lists your own previous actions in this episode in order.`,
  `Return a JSON object with exactly one field named action. Allowed values: ${actions.join(', ')}. Example: {"action":"MOVE_FORWARD"}`,
].join('\n')

const cameraPrompt = {
  'first-person': 'The attached image is the current first-person screenshot. The camera faces your current heading.',
  'smoke-overview': 'The attached image is the current north-up 3D overview. Read smoke concentration from the contour lines and PPM color scale. The arrow shows your position and heading.',
}

function rulesText(world: World) {
  const { rules, layout, ventilation } = world
  if (!ventilation) throw new Error('Expected the expanded ventilation layout')
  const source = layout.rooms.find(room => room.id === world.sourceRoom)!
  const arrow = windNames[ventilation.wind.heading]
  const openTimes = Object.entries(ventilation.doors).map(([id, time]) => `${id} opens at step ${time} and stays open.`).join(' ')
  return {
    coordinate_system: '[x,z]; x increases east, z increases south. Each terrain_rows[z] has one character per x.',
    legend: '# wall; . walkable; D fire door; A and B exits.',
    terrain_rows: layout.grid.map(row => row.map(tile => ({
      WALL: '#', FLOOR: '.', FIRE_SOURCE: '.', DOOR: 'D', EXIT_A: 'A', EXIT_B: 'B',
    })[tile]).join('')),
    spawn: { position: layout.spawn, heading: ['N', 'E', 'S', 'W'][layout.heading] },
    rooms: layout.rooms.map(({ id, anchor }) => ({ id, anchor })),
    exits: layout.exits,
    doors: layout.doors.map(({ id, position }) => ({ id, position })),
    window: { id: 'W1', position: ventilation.window.position },
    fire_diffusion: [
      `At step 0 only ${source.id} at [${source.anchor}] burns. Burning cells stay burning. Fire can spread only between orthogonally adjacent walkable cells.`,
      `Base spread interval K is ${rules.spreadInterval}. At each integer step u, a cell ignites once elapsed time since a neighbor ignited is at least max(1, K + closed_door_delay + wind_delta) using conditions at u. Use the earliest eligible ignition across neighbors.`,
      `closed_door_delay is ${rules.doorDelay} when the destination is a closed fire door, zero otherwise. With wind, wind_delta is minus its strength when moving with it, plus its strength against it, and zero perpendicular to it. Before the window opens, wind_delta is zero.`,
      `W1 opens at step ${ventilation.window.opensAt}, after which wind blows toward the ${arrow} at strength ${ventilation.wind.strength}. ${openTimes} Other doors stay closed except for brief player passage, which does not affect the diffusion schedule.`,
    ].join(' '),
    smoke_diffusion: [
      `Smoke at position p at integer step t is max(0, ${rules.basePpm} + (30/K)*t - ${rules.distancePpm}*d(p,t)), rounded to two decimal places.`,
      `d is the shortest directed walkable path from the source, using door and wind conditions at t. Each edge has cost max(0.25, 1 + wind_delta/2), plus ${rules.doorResistance} when entering a closed fire door. Walls block both fire and smoke.`,
    ].join(' '),
    failure_check: `After executing an action, evaluate its resulting position at the new step. Fire arrival at or before this step is lethal. Smoke strictly above ${rules.smokeLimitPpm} PPM is lethal. Both checks also apply on an exit cell.`,
  }
}

export function experimentInput(world: World, condition: Condition, history: readonly Action[], imageUrl?: string) {
  const { rules, camera } = experimentConditions[condition]
  if (Boolean(camera) !== Boolean(imageUrl)) throw new Error('Provide exactly the screenshot required by the condition')
  const system = [commonPrompt(world.maxSteps), camera && cameraPrompt[camera]].filter(Boolean).join('\n\n')
  const text = JSON.stringify({
    step: history.length,
    action_history: history,
    ...(rules ? { complete_rules: rulesText(world) } : {}),
  })
  const image: ImagePart[] = imageUrl ? [{ type: 'image_url', image_url: { url: imageUrl } }] : []
  return { messages: [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: [{ type: 'text' as const, text }, ...image] },
  ] }
}

function parseAction(reply: string): Action {
  const data: unknown = JSON.parse(reply)
  if (data && typeof data === 'object' && Object.keys(data).length === 1 &&
    'action' in data && actions.includes(data.action as Action)) return data.action as Action
  throw new Error('Expected a legal action in a single-field JSON object')
}

export async function runExperimentEpisode(
  world: World, condition: Condition,
  capture: (state: State, camera: ExperimentCamera) => string | Promise<string>,
  ask: (input: ReturnType<typeof experimentInput>) => string | Promise<string>,
) {
  let state = initialState(world)
  const history: Action[] = []
  const { camera } = experimentConditions[condition]
  while (state.outcome === 'running') {
    const image = camera ? await capture(state, camera) : undefined
    const input = experimentInput(world, condition, history, image)
    const action = parseAction(await ask(input))
    state = step(world, state, action)
    history.push(action)
  }
  return { state, history }
}
