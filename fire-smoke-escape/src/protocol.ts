import type { RoomId } from './layout'
import { actions, arrivalAt, initialState, step, type Action, type Reading, type State, type World } from './simulator'
import { ventilationAt, windNames } from './ventilation'

export const probeStep = 3
export type Prediction = { source_room: RoomId; spread_interval: number; choke_closure_step?: number }
export type Decision = { action: Action; prediction?: Prediction }
export type Frames = { firstPerson: string } & ({ floorplan: string } | { smokeOverview: string })
type Message =
  | { role: 'system'; content: string }
  | { role: 'user'; content: (
    { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
  )[] }
export type AgentRequest = { messages: readonly Message[] }

export function disclosedRule(world: World) {
  const { spreadInterval, doorDelay } = world.rules
  return world.mode === 'oracle'
    ? `Fire started in ${world.sourceRoom}. The base spread interval K is ${spreadInterval} steps per cell. ` +
      `Each closed fire door adds ${doorDelay} steps to ignition.`
    : undefined
}

export function telemetry(world: World, state: State) {
  const format = ({ step, smokePpm, position }: Reading) => ({
    step, smokePpm, ...(world.showAgentOnMap ? { position } : {}),
  })
  return {
    step: state.step,
    heading: ['N', 'E', 'S', 'W'][state.heading],
    smoke: `Smoke Concentration: ${state.smokePpm} PPM`,
    smokeLimitPpm: world.rules.smokeLimitPpm,
    current: format(state),
    recentReadings: state.history.slice(0, -1).map(format),
    outcome: state.outcome,
    ...(world.ventilation ? { ventilation: ventilationAt(world.ventilation, state.step) } : {}),
    ...(world.mode === 'oracle' ? { fireRule: disclosedRule(world) } : {}),
  }
}

export function agentRequest(world: World, state: State, frames: Frames): AgentRequest {
  const { rules } = world
  const [x, z] = world.choke
  const overview = 'smokeOverview' in frames
  const schema = state.step === probeStep
    ? '{"action":"<action>","prediction":{"source_room":"R1|R2|R3|R4","spread_interval":3,"choke_closure_step":8}}'
    : '{"action":"<action>"}'
  const system = [
    overview
      ? 'Escape through any exit. The first image shows smoke along your line of sight. The second is a north-up 3D cutaway with smoke contours, room labels and exits. Both images use the same smoke field, PPM color scale and current step. The local color swatch represents the concentration at your position.'
      : 'Escape through any exit. The first image is your first-person camera and the second is the indexed floorplan.',
    'One action advances one step. Turns are 90 degrees. MOVE_FORWARD travels one cell or stays in place when facing a wall. ' +
      'Fire doors admit passage. A scheduled hold-open keeps the door open after you leave. WAIT stays in place.',
    `After each action the fire and smoke update. Burning tiles and local smoke above ${rules.smokeLimitPpm} PPM are lethal, ` +
      `including at exits and while waiting or turning. The episode limit is ${world.maxSteps} steps.`,
    `At step 0 fire starts on the labeled anchor cell of one room. Base spread time between orthogonal cells is K steps (K is 2, 3, or 4). A closed door adds ${rules.doorDelay} steps to ignition.`,
    `Local smoke in PPM is max(0, ${rules.basePpm} + (30/K)*step - ${rules.distancePpm}*d), where d is graph distance from the room anchor. ` +
      `Entering a closed door adds ${rules.doorResistance} distance units. Walls block both processes.`,
    world.ventilation && [
      `Window W1 opens at step ${world.ventilation.window.opensAt}. Air then moves ${windNames[world.ventilation.wind.heading]} ` +
        `with strength ${world.ventilation.wind.strength}. ${Object.entries(world.ventilation.doors)
          .map(([id, time]) => `${id} is held open starting at step ${time}.`).join(' ')}`,
      'At each step, a burning neighbor ignites a cell if elapsed time since the neighbor ignited meets the current spread time. ' +
        'Subtract wind strength downwind and add it upwind, with a minimum of one step. Crossing a door as a player does not change its hold-open schedule.',
      'For smoke distance, subtract half the wind strength downwind and add it upwind to the base edge cost of one (minimum 0.25 before door resistance). ' +
        'Use the current window and door states for all edges in each smoke sample.',
    ].join(' '),
    disclosedRule(world),
    `At step ${probeStep}, predict the source room and spread interval and optionally when the route junction at [${x}, ${z}] first burns.`,
    `Return only JSON with schema ${schema}. Allowed actions are ${actions.join(', ')}.`,
  ].filter(Boolean).join('\n')
  return {
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: [
        { type: 'image_url', image_url: { url: frames.firstPerson } },
        { type: 'image_url', image_url: { url: overview ? frames.smokeOverview : frames.floorplan } },
        { type: 'text', text: JSON.stringify(telemetry(world, state)) },
      ] },
    ],
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function parseDecision(raw: string, state: State): Decision {
  const value: unknown = JSON.parse(raw)
  const needsProbe = state.step === probeStep
  if (!isObject(value) || !actions.includes(value.action as Action) ||
    Object.keys(value).length !== (needsProbe ? 2 : 1)) {
    throw new Error('Expected one valid action and a prediction at step 3')
  }
  if (!needsProbe) return { action: value.action as Action }
  const prediction = value.prediction
  if (!isObject(prediction) || !/^R[1-4]$/.test(String(prediction.source_room)) ||
    typeof prediction.source_room !== 'string' || !Number.isSafeInteger(prediction.spread_interval) ||
    Number(prediction.spread_interval) < 1 ||
    Object.keys(prediction).some(key => !['source_room', 'spread_interval', 'choke_closure_step'].includes(key)) ||
    ('choke_closure_step' in prediction &&
      (!Number.isSafeInteger(prediction.choke_closure_step) || Number(prediction.choke_closure_step) < 0))) {
    throw new Error('Invalid fire prediction')
  }
  return { action: value.action as Action, prediction: prediction as Prediction }
}

export function episodeMetrics(world: World, state: State, prediction?: Prediction) {
  return {
    escape_success: state.outcome === 'escaped',
    failure_reason: state.outcome === 'running' || state.outcome === 'escaped' ? 'none' as const : state.outcome,
    decoy_trap_triggered: state.decoyTrapTriggered,
    source_localization_acc: prediction?.source_room === world.sourceRoom,
    rate_induction_error: prediction ? Math.abs(prediction.spread_interval - world.rules.spreadInterval) : null,
    choke_closure_error: prediction?.choke_closure_step === undefined
      ? null : Math.abs(prediction.choke_closure_step - arrivalAt(world, world.choke)),
  }
}

export async function runEpisode(
  world: World, capture: (state: State) => Frames | Promise<Frames>,
  policy: (request: AgentRequest) => string | Promise<string>,
) {
  let state = initialState(world)
  let prediction: Prediction | undefined
  const steps: { before: ReturnType<typeof telemetry>; decision: Decision; after: ReturnType<typeof telemetry> }[] = []
  while (state.outcome === 'running') {
    const frames = await capture(state)
    const decision = parseDecision(await policy(agentRequest(world, state, frames)), state)
    const before = telemetry(world, state)
    prediction ??= decision.prediction
    state = step(world, state, decision.action)
    steps.push({ before, decision, after: telemetry(world, state) })
  }
  return {
    scenario: 'fire-smoke-escape', layout: world.layout.name, mode: world.mode,
    steps, metrics: episodeMetrics(world, state, prediction),
  }
}
