import { createHash } from 'node:crypto'
import { gatePeriod, resolveWorldConfig, validateConfig, type GateConfig } from '../../temporal-gate/src/core/world'
import { spec as patrol } from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { validateRecipeEnvelope } from '../../benchmark-stage1/src/compiler'
import type { Action } from '../../benchmark-stage1/src/contracts'
import pilot from '../config/pilot.json'

export type Template = 'gate' | 'patrol'
export type Eligibility = 'LEGACY_REPLAY' | 'HEADLESS_VALIDATED' | 'VISUAL_VALIDATED'
export type Latent = { phase: number; hold?: number }
export type GateContext = {
  template: 'gate'; preset: string; cutoff: number; stride: number; deadline: number
  travel: [number, number]; phaseStep: number; holds: number[]; condition: 'unknown' | 'known'
}
export type PatrolContext = {
  template: 'patrol'; visibleWaits: number; stagingCell: number; layout: 'eastbound' | 'westbound'
  peek: boolean
}
export type Context = GateContext | PatrolContext
type Streams = Record<'dynamics' | 'layout' | 'assets' | 'sensor', number>
export type Pair = {
  version: 1; proposal: number; seed: number; streams: Streams; group: string; split: 'dev' | 'frozen'
  context: Context; latents: [Latent, Latent]; pairId: string; worldIds: [string, string]; semanticId: string
}
export type PilotConfig = typeof pilot

export function canonical(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string' ||
      (typeof value === 'number' && Number.isFinite(value))) return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`
  }
  throw new TypeError('Expected finite JSON data')
}

export function digest(value: unknown) {
  return createHash('sha256').update(canonical(value)).digest('hex')
}

function seedFor(domain: string, seed: number, proposal: number) {
  return Number.parseInt(digest([domain, seed, proposal]).slice(0, 8), 16)
}

function draws(seed: number) {
  let state = seed >>> 0
  return <T>(items: readonly T[]): T => {
    if (!items.length) throw new Error('Empty sampling domain')
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return items[Math.floor((state / 2 ** 32) * items.length)]
  }
}

export function schedule(context: Context) {
  if (context.template === 'gate') return {
    cutoff: context.cutoff, stride: context.stride, deadline: context.deadline,
    tickUs: 1000, commitment: 'depart', duration: context.travel[1],
    setup: Array.from({ length: context.cutoff / context.stride }, (): Action => ({ id: 'wait' })),
  }
  const approach = context.stagingCell - patrol.spawn[0]
  return {
    cutoff: context.visibleWaits + approach, stride: 1, deadline: patrol.maxTicks,
    tickUs: 100000, commitment: 'cross', duration: patrol.exit[0] - context.stagingCell,
    setup: [
      ...Array.from({ length: context.visibleWaits }, (): Action => ({ id: 'wait' })),
      ...Array.from({ length: approach }, (): Action => ({ id: 'stage' })),
    ],
  }
}

export function gateConfig(context: GateContext, latent: Latent): GateConfig {
  const base = resolveWorldConfig(context.preset)
  if (latent.hold === undefined || !context.holds.includes(latent.hold)) throw new Error('Unsupported open hold')
  const config = {
    ...base, gatePhaseOffsetMs: latent.phase, openHoldDurationMs: latent.hold,
    deadlineMs: context.deadline, earliestDepartureMs: context.cutoff,
    glassPhaseOffsetMs: 0, glassPeriodMs: context.deadline + 1000, glassTransparentMs: context.cutoff,
    travelToDMs: context.travel[0], travelToEMs: context.travel[1],
  }
  validateConfig(config)
  return config
}

export function hypotheses(context: Context): Latent[] {
  if (context.template === 'patrol') return Array.from({ length: patrol.patrol.period }, (_, phase) => ({ phase }))
  return context.holds.flatMap(hold => {
    const period = gatePeriod(gateConfig(context, { phase: 0, hold }))
    return Array.from({ length: Math.ceil(period / context.phaseStep) }, (_, i) => ({
      phase: i * context.phaseStep, hold,
    }))
  })
}

export function identify(context: Context, latents: Pair['latents'], seed: number, proposal: number, streams: Streams): Pair {
  // Horizontal reflection is an isomorphism of the same patrol problem.
  const normalized = context.template === 'patrol' ? { ...context, layout: 'eastbound' } : context
  const ordered = latents.map(canonical).sort()
  const group = context.template === 'gate' ? `gate-${context.preset}-${context.travel[0]}` :
    `patrol-${Math.min(...latents.map(a => a.phase))}-${Math.max(...latents.map(a => a.phase))}`
  const split = Number.parseInt(digest(['split-v1', group]).slice(0, 8), 16) % 4 === 0 ? 'frozen' : 'dev'
  const world = (latent: Latent) => 'w-' + digest([1, context, latent])
  return {
    version: 1, proposal, seed, streams, group, split, context, latents,
    pairId: 'pair-' + digest([1, context, ordered]), worldIds: [world(latents[0]), world(latents[1])],
    semanticId: digest([1, normalized, ordered]),
  }
}

export function count(config: PilotConfig) { return config.gate.pairs + config.patrol.pairs }

export function sample(config: PilotConfig, proposal: number): Pair {
  if (config.version !== 1 || !Number.isSafeInteger(config.seed) || config.seed < 0 || config.seed > 0xffffffff ||
      !Number.isSafeInteger(proposal) || proposal < 0 || proposal >= count(config)) throw new Error('Invalid pilot request')
  const streams = {
    dynamics: seedFor('dynamics-v1', config.seed, proposal), layout: seedFor('layout-v1', config.seed, proposal),
    assets: seedFor('assets-v1', config.seed, proposal), sensor: seedFor('sensor-v1', config.seed, proposal),
  }
  const layout = draws(streams.layout), sensor = draws(streams.sensor), dynamics = draws(streams.dynamics)
  const context: Context = proposal < config.gate.pairs ? {
    template: 'gate', preset: layout(config.gate.presets), travel: [...layout(config.gate.travelVariants)] as [number, number],
    cutoff: sensor(config.gate.historyTicks), stride: sensor(config.gate.strides), deadline: config.gate.horizonTicks,
    phaseStep: config.gate.phaseStep, holds: [...config.gate.openHoldTicks], condition: 'unknown',
  } : {
    template: 'patrol', stagingCell: layout(config.patrol.stagingCells), visibleWaits: sensor(config.patrol.visibleWaits),
    layout: layout(config.patrol.layouts) as PatrolContext['layout'], peek: false,
  }
  const domain = hypotheses(context)
  const first = dynamics(domain)
  return identify(context, [first, dynamics(domain.filter(latent => latent !== first))], config.seed, proposal, streams)
}

const plugin = (type: string, parameters: object = {}) => ({ type, parameters })
export function manifest(pair: Pair) {
  const c = pair.context
  const s = schedule(c)
  const target = c.template === 'gate' ? 'gate' : 'robot'
  const phase = `/initial_state/entities/${target}/phase`
  const hold = '/dynamics/0/parameters/hold'
  const recipe = {
    schema_version: 1, track: 'timed_action', id: pair.pairId,
    backend: plugin(`controlled_${c.template}@1`),
    clock: { tick_us: s.tickUs, deadline_tick: s.deadline },
    sampling: { rng: 'domain_seeded@1', master_seed: pair.seed, split: pair.split, group: pair.group, max_proposals: 1 },
    dynamics: [{ ...plugin(`native_${c.template}@1`,
      pair.latents[0].hold === undefined ? {} : { hold: pair.latents[0].hold }), target }],
    initial_state: { agent: { anchor: 'native_spawn' },
      entities: { [target]: { anchor: 'native_origin', phase: pair.latents[0].phase } } },
    scene: plugin(`native_${c.template}_scene@1`, c),
    observation: {
      duration_ticks: s.cutoff, sample_every_ticks: s.stride, setup_policy: plugin('fixed_setup@1', { actions: s.setup }),
      public_channel: plugin('boundary_only@1'), partial_sensor: plugin('registered_partial@1'), full_sensor: plugin('registered_full@1'),
    },
    occlusion: { kind: c.template === 'gate' ? 'geometry' : 'sensor_crop', targets: [target],
      required_hidden: [s.cutoff, s.deadline], visibility_test: plugin('complete_boundary_coverage@1') },
    task: plugin(`one_commitment_${c.template}@1`),
    actions: [
      { id: 'wait', executor: 'native_wait@1', duration_ticks: s.stride, parameters: {} },
      { id: s.commitment, executor: 'native_commit@1', duration_ticks: s.duration, parameters: {} },
      ...(c.template === 'patrol' && c.peek ? [{ id: 'peek', executor: 'native_peek@1', duration_ticks: 1, parameters: {} }] : []),
    ],
    timing: { decision_stride_ticks: s.stride, window_rules: [plugin(`native_${c.template}_window@1`)] },
    outcome: { success_all: [plugin('native_exit@1')], failure_any: [plugin('native_fatal_or_deadline@1')] },
    pairing: {
      kind: 'history_contrast', vary: c.template === 'gate' ? [phase, hold] : [phase],
      members: pair.latents.map((latent, i) => ({
        id: i === 0 ? 'a' : 'b', replace: { [phase]: latent.phase, ...(latent.hold === undefined ? {} : { [hold]: latent.hold }) },
      })),
      match_projection: plugin('latest_public_plus_live@1'),
    },
  }
  validateRecipeEnvelope(recipe)
  return recipe
}
