import * as patrol from '../../MultiRobotStealthArena/src/discrete/blind/environment'
import { openGate } from '../../benchmark-stage1/src/adapters/gate'
import { openPatrol } from '../../benchmark-stage1/src/adapters/patrol'
import { createEpisode } from '../../benchmark-stage1/src/runner'
import type { EpisodeSpec, LegacyAdapter, Sensor, Transition } from '../../benchmark-stage1/src/contracts'
import { canonical, gateConfig, hypotheses, identify, manifest, schedule, type Context, type Latent, type Pair } from './model'

export type Episode = ReturnType<typeof createEpisode>
export type OpenWorld = (context: Context, latent: Latent, sensor: Sensor) => Episode

export function resolveWorld(context: Context, latent: Latent): EpisodeSpec {
  const s = schedule(context)
  if (!Number.isSafeInteger(s.cutoff) || s.cutoff < 1 || s.cutoff >= s.deadline ||
      !Number.isSafeInteger(s.stride) || s.stride < 1 || s.deadline % s.stride !== 0 || s.cutoff % s.stride !== 0) {
    throw new RangeError('Invalid observation or decision schedule')
  }
  if (context.template === 'gate') {
    if (!Number.isSafeInteger(context.phaseStep) || context.phaseStep < 1 ||
        context.deadline > 60000 || context.holds.length < 1 ||
        !hypotheses(context).some(candidate => canonical(candidate) === canonical(latent))) {
      throw new RangeError('Invalid registered gate latent domain')
    }
    const config = gateConfig(context, latent)
    return {
      tickUs: s.tickUs, deadlineTick: s.deadline,
      actions: [{ id: 'wait', durationTicks: s.stride }, { id: 'depart', durationTicks: s.duration }],
      open(sensor) {
        const legacy = openGate(context.preset, config, context.condition, sensor)
        return {
          ...legacy,
          advance(action, duration, end) {
            return { ...legacy.advance(action, duration, end), samples: [] }
          },
        }
      },
    }
  }
  if (!Number.isInteger(latent.phase) || latent.phase < 0 || latent.phase >= patrol.spec.patrol.period ||
      latent.hold !== undefined || ![3, 4].includes(context.stagingCell) ||
      !Number.isInteger(context.visibleWaits) || context.visibleWaits < 1 ||
      !['eastbound', 'westbound'].includes(context.layout)) throw new RangeError('Invalid registered patrol parameters')

  return {
    tickUs: s.tickUs, deadlineTick: s.deadline,
    actions: [
      { id: 'wait', durationTicks: 1 }, { id: 'stage', durationTicks: 1 }, { id: 'cross', durationTicks: s.duration },
      ...(context.peek ? [{ id: 'peek', durationTicks: 1 }] : []),
    ],
    open(sensor) {
      const legacy = openPatrol('blind', latent.phase, context.peek, sensor)
      const mirror = ([x, z]: patrol.Pos): patrol.Pos => [patrol.spec.width - 1 - x, z]
      const now = () => (legacy.inspect() as patrol.State).tick
      return {
        ...legacy,
        accepts(action) {
          const t = now()
          if (t < s.cutoff) return s.setup[t].id === action
          return action === 'wait' || action === 'cross' || (context.peek && action === 'peek')
        },
        read() {
          const packet = legacy.read()
          if (context.layout !== 'westbound' || packet.view.kind !== 'patrol') return packet
          const frame = packet.view
          const obs = packet.observation as import('../../MultiRobotStealthArena/src/discrete/blind/public').Observation
          const robot = frame.robot ? { ...frame.robot, pos: mirror(frame.robot.pos) } : null
          return {
            view: { ...frame, player: mirror(frame.player), robot, exit: mirror(frame.exit), walls: frame.walls.map(mirror) },
            observation: { ...obs, player: mirror(obs.player), robot },
          }
        },
        advance(action, duration, end) {
          if (action !== 'cross') return legacy.advance(action === 'stage' ? 'right' : action, duration, end)
          let result: Transition
          do {
            result = legacy.advance('right', 1, end)
          } while (result.outcome === 'running' && result.tick < end)
          return result
        },
      } satisfies LegacyAdapter
    },
  }
}

export const openWorld: OpenWorld = (context, latent, sensor) => createEpisode(resolveWorld(context, latent), sensor)

/** Compile an archived resolved manifest without running the random sampler. */
export function compileManifest(bundle: { pair: Pair; recipe: unknown }, member: 'a' | 'b') {
  const { pair, recipe } = bundle
  if (member !== 'a' && member !== 'b') throw new Error('Select a or b')
  if (canonical(pair) !== canonical(identify(pair.context, pair.latents, pair.seed, pair.proposal, pair.streams)) ||
      canonical(recipe) !== canonical(manifest(pair))) throw new Error('Resolved manifest or content ID mismatch')
  return resolveWorld(pair.context, pair.latents[member === 'a' ? 0 : 1])
}
