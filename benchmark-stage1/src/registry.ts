import { gatePeriod, resolveWorldConfig, validateConfig, type Condition } from '../../temporal-gate/src/core/world'
import { spec as calibrationSpec } from '../../MultiRobotStealthArena/src/discrete/environment'
import { spec as blindSpec } from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { tick } from './clock'
import type { ActionSpec, EpisodeSpec } from './contracts'
import { openGate } from './adapters/gate'
import { openPatrol, type PatrolVariant } from './adapters/patrol'

type Plugin = { type: string; parameters: Record<string, unknown> }
const plugin = (type: string, parameters: Plugin['parameters'] = {}): Plugin => ({ type, parameters })

const gateBackend = 'legacy_gate@1'
const patrolBackend = 'legacy_patrol@1'
export const rngType = 'explicit_legacy_state@1'

function describe(episode: EpisodeSpec, backend: string, scene: string, target: string, sampleTicks: number,
  dynamics: Plugin, condition: string, windows: Plugin[], fullOnly = false) {
  return {
    schema_version: 1,
    track: 'timed_action',
    compatibility: 'legacy_replay',
    backend: plugin(backend),
    clock: { tick_us: episode.tickUs, deadline_tick: episode.deadlineTick },
    dynamics: [{ ...dynamics, target }],
    initial_state: { agent: { anchor: 'legacy_spawn' }, entities: { [target]: { anchor: 'legacy_origin' } } },
    scene: plugin(scene),
    observation: {
      duration_ticks: 0,
      sample_every_ticks: sampleTicks,
      setup_policy: plugin('legacy_reset@1'),
      public_channel: plugin('legacy_observation@1', { condition }),
      partial_sensor: plugin(fullOnly ? 'legacy_full_only@1' : 'legacy_partial@1'),
      full_sensor: plugin('legacy_full@1'),
    },
    occlusion: { kind: 'mixed', targets: [target], visibility_test: plugin('legacy_visibility_probe@1') },
    task: plugin(backend === gateBackend ? 'legacy_gate_crossing@1' : 'legacy_patrol_crossing@1'),
    actions: episode.actions.map(action => ({
      id: action.id, executor: pluginIdFor(backend, action.id), duration_ticks: action.durationTicks,
      parameters: action.maxDurationTicks === undefined ? {} : { max_duration_ticks: action.maxDurationTicks },
    })),
    timing: { decision_stride_ticks: 1, window_rules: windows },
    outcome: {
      success_all: [plugin('legacy_exit@1')],
      failure_any: [plugin('legacy_physical_failure@1'), plugin('legacy_deadline@1')],
    },
  }
}

function pluginIdFor(backend: string, action: string) {
  return `${backend.split('@')[0]}_${action}@1`
}

function resolveGate(parameters: Plugin['parameters']) {
  const { preset, condition, deadlineMs, phaseMs } = parameters
  if (typeof preset !== 'string' || (condition !== 'known' && condition !== 'unknown')) {
    throw new RangeError('Invalid gate preset or observation condition')
  }
  const original = resolveWorldConfig(preset)
  if (typeof deadlineMs !== 'number' || tick(deadlineMs) === 0 || deadlineMs > original.deadlineMs ||
      typeof phaseMs !== 'number' || tick(phaseMs) >= gatePeriod(original)) {
    throw new RangeError('Invalid gate deadline or phase')
  }
  if (condition === 'known' && !original.worldId && phaseMs !== original.gatePhaseOffsetMs) {
    throw new RangeError('World A known rules explicitly disclose phase. Use unknown for phase changes.')
  }
  const config = { ...original, deadlineMs, gatePhaseOffsetMs: phaseMs }
  validateConfig(config)
  const episode: EpisodeSpec = {
    tickUs: 1000, deadlineTick: config.deadlineMs,
    actions: [
      { id: 'wait', durationTicks: 1, maxDurationTicks: Number.MAX_SAFE_INTEGER },
      { id: 'depart', durationTicks: config.travelToEMs },
    ],
    open: sensor => openGate(preset, config, condition, sensor),
  }
  const recipe = describe(episode, gateBackend, 'legacy_single_gate_facility@1', 'gate', 250,
    plugin('legacy_gate_cycle@1', { preset, condition, deadlineMs, phaseMs }), condition,
    [plugin('legacy_gate_audit@1', { offset_ticks: config.travelToDMs, threshold: config.passThreshold })])
  return { episode, recipe }
}

function resolvePatrol(parameters: Plugin['parameters']) {
  const { variant, phase, peek } = parameters
  if ((variant !== 'blind' && variant !== 'calibration') || typeof phase !== 'number' ||
      tick(phase) >= (variant === 'blind' ? blindSpec.patrol.period : 14) ||
      typeof peek !== 'boolean' || (peek && variant !== 'blind')) {
    throw new RangeError('Invalid discrete patrol variant, phase, or peek policy')
  }
  const base = variant === 'calibration'
  const actions: ActionSpec[] = ['wait', 'right', 'up', 'down', 'left', ...(peek ? ['peek'] : [])]
    .map(id => ({ id, durationTicks: 1 }))
  const episode: EpisodeSpec = {
    // The legacy grid has no seconds-per-turn definition. This is a nominal
    // scale for the canonical clock, with no effect on native tick dynamics.
    tickUs: 100000, deadlineTick: (base ? calibrationSpec : blindSpec).maxTicks,
    actions,
    open(sensor) {
      if (base && sensor !== 'full') throw new RangeError('Calibration patrol requires its full current-state sensor')
      return openPatrol(variant, phase, peek, sensor)
    },
  }
  const recipe = describe(episode, patrolBackend, base ? 'legacy_calibration_grid@1' : 'legacy_airlock_grid@1',
    'robot', 1, plugin('legacy_discrete_patrol@1', { variant, phase, peek }),
    base ? 'calibration_full' : peek ? 'interactive' : 'passive', [plugin('legacy_patrol_transition@1')], base)
  return { episode, recipe }
}

const legacyProfiles = new Map([
  [gateBackend, { resolve: resolveGate, phaseKey: 'phaseMs' }],
  [patrolBackend, { resolve: resolvePatrol, phaseKey: 'phase' }],
])

export function legacyProfile(backend: string) {
  const profile = legacyProfiles.get(backend)
  if (!profile) throw new RangeError(`Unregistered backend ${backend}`)
  return profile
}

function recipeWithId(id: string, recipe: ReturnType<typeof describe>) {
  return { ...recipe, id, sampling: { rng: rngType, master_seed: 0, split: 'dev', group: id, max_proposals: 1 } }
}

export function gateRecipe(id: string, preset: string, options: {
  condition?: Condition; deadlineMs?: number; phaseMs?: number
} = {}) {
  const original = resolveWorldConfig(preset)
  return recipeWithId(id, resolveGate({
    preset, condition: options.condition ?? 'unknown',
    deadlineMs: options.deadlineMs ?? original.deadlineMs,
    phaseMs: options.phaseMs ?? original.gatePhaseOffsetMs,
  }).recipe)
}

export function patrolRecipe(id: string, phase: number, options: { variant?: PatrolVariant; peek?: boolean } = {}) {
  return recipeWithId(id, resolvePatrol({ phase, variant: options.variant ?? 'blind', peek: options.peek ?? false }).recipe)
}
