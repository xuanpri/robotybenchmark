import Ajv2020 from 'ajv/dist/2020.js'
import { visit } from 'jsonc-parser'
import schema from '../../benchmark-design/scenario.schema.json'
import type { EpisodeSpec } from './contracts'
import { legacyProfile, rngType } from './registry'

type LegacyRecipe = {
  id: string
  compatibility?: string
  backend: { type: string }
  sampling: { rng: string; max_proposals: number; sampler?: unknown }
  dynamics: { parameters: Record<string, unknown> }[]
  pairing?: {
    vary: string[]
    members: { id: string; replace: Record<string, unknown> }[]
    match_projection: unknown
  }
}

const ajv = new Ajv2020({ allErrors: true, ownProperties: true, strictRequired: false })
const validate = ajv.compile(schema)

export function parseRecipe(source: string): unknown {
  const keys: Set<string>[] = []
  // JSON.parse is the grammar authority. The visitor preserves duplicate keys.
  const recipe: unknown = JSON.parse(source)
  visit(source, {
    onObjectBegin: () => { keys.push(new Set()) },
    onObjectEnd: () => { keys.pop() },
    onObjectProperty(key) {
      const object = keys.at(-1)!
      if (object.has(key)) throw new SyntaxError(`Duplicate JSON key: ${key}`)
      object.add(key)
    },
  })
  return recipe
}

function canonical(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string' ||
      (typeof value === 'number' && Number.isFinite(value))) return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object' &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`
  }
  throw new TypeError('Expected finite JSON data')
}

export function validateRecipeEnvelope(input: unknown): void {
  if (!validate(input)) throw new Error(`Scenario schema: ${ajv.errorsText(validate.errors)}`)
}

export function compileScenario(input: unknown, memberId?: string): EpisodeSpec {
  validateRecipeEnvelope(input)
  const config = input as LegacyRecipe
  if (config.compatibility !== 'legacy_replay') throw new Error('Only legacy replay profiles are implemented in Stage 1')
  const profile = legacyProfile(config.backend.type)
  const { id, sampling, pairing, ...bindings } = config
  if (sampling.rng !== rngType || sampling.sampler !== undefined || sampling.max_proposals !== 1) {
    throw new Error('Legacy replay requires explicit dynamics state and one proposal')
  }
  const compiled = profile.resolve(config.dynamics[0].parameters)
  for (const [field, expected] of Object.entries(compiled.recipe)) {
    if (canonical(bindings[field as keyof typeof bindings]) !== canonical(expected)) {
      throw new Error(`Incompatible legacy registry binding: ${field}`)
    }
  }
  if (!pairing) {
    if (memberId !== undefined) throw new Error('Member supplied for an unpaired recipe')
    return compiled.episode
  }

  const path = `/dynamics/0/parameters/${profile.phaseKey}`
  if (canonical(pairing.vary) !== canonical([path]) ||
      canonical(pairing.match_projection) !== canonical({ type: 'latest_public_plus_live@1', parameters: {} }) ||
      new Set(pairing.members.map(member => member.id)).size !== 2 ||
      new Set(pairing.members.map(member => member.replace[path])).size !== 2 ||
      pairing.members.some(member => canonical(Object.keys(member.replace)) !== canonical([path]))) {
    throw new Error('Legacy contrast must name two distinct phases with the registered projection')
  }
  const members = pairing.members.map(member => ({
    id: member.id,
    episode: profile.resolve({
      ...config.dynamics[0].parameters, [profile.phaseKey]: member.replace[path],
    }).episode,
  }))
  const selected = members.find(member => member.id === memberId)
  if (!selected) throw new Error(`Select a registered member of ${id}`)
  return selected.episode
}
