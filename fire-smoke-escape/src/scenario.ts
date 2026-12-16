import { buildExpandedLayout, expandedOrigin } from './expanded-layout'
import { buildFire2Layout, fire2DecoyCutoff, fire2Junction } from './fire2-layout'
import { buildFire3Layout, fire3Junction, fire3Source } from './fire3-layout'
import { buildFire4Layout, fire4Junction, type Fire4Side } from './fire4-layout'
import { buildFire5Layout, fire5Junction, fire5OpeningStep, fire5Source, type Fire5Side } from './fire5-layout'
import { buildLayout, same, templates, type ExitId, type Layout, type LayoutTemplate } from './layout'
import { greedySmokePlan, planEscape, playActions } from './solver'
import { arrivalAt, fireField, initialState, smokeAt, smokeField, step, type Mode, type World } from './simulator'
import { ventilatedFields, type Ventilation } from './ventilation'

export type ScenarioOptions = { mode?: Mode; showAgentOnMap?: boolean; smokeLimitPpm?: number }
const maxSteps = 32
const defaultSmokeLimitPpm = 360

function assemble(template: LayoutTemplate, variation: number, options: ScenarioOptions, ventilation?: Ventilation,
  expanded = false): World {
  const { layout, sourceRoom, choke, decoyEntry, decoyCutoff, decoyCorridor } =
    expanded ? buildExpandedLayout() : buildLayout(template, variation)
  const smokeLimitPpm = options.smokeLimitPpm ?? defaultSmokeLimitPpm
  if (!Number.isFinite(smokeLimitPpm) || smokeLimitPpm <= 0) throw new RangeError('Invalid smoke limit')
  const rules = {
    spreadInterval: template.rate, doorDelay: 2, doorResistance: expanded ? 5 : 2, basePpm: 305 + variation % 7,
    distancePpm: expanded ? 8 : 15, smokeLimitPpm,
  }
  const [x, z] = sourceRoom.anchor
  layout.grid[z][x] = 'FIRE_SOURCE'
  const fields = ventilation ? ventilatedFields(layout, sourceRoom.anchor, rules, ventilation) : {
    fireArrival: fireField(layout, sourceRoom.anchor, rules),
    smokeDistance: smokeField(layout, sourceRoom.anchor, rules.doorResistance),
  }
  return {
    layout, sourceRoom: sourceRoom.id, rules, choke, decoyEntry, decoyCutoff, decoyCorridor, maxSteps: expanded ? 48 : maxSteps,
    mode: options.mode ?? 'induced', showAgentOnMap: options.showAgentOnMap ?? true,
    ...fields, ...(ventilation ? { ventilation } : {}),
  }
}

export function auditScenario(world: World) {
  const oracle = planEscape(world)
  const shortest = planEscape(world, false)
  const greedy = greedySmokePlan(world)
  if (!oracle || !shortest) throw new Error('Missing oracle or static egress path')
  const chokeArrival = oracle.path.findIndex(point => same(point, world.choke))
  const chokeSlack = arrivalAt(world, world.choke) - chokeArrival
  const shortestState = playActions(world, shortest.actions)
  const greedyState = playActions(world, greedy.actions)
  const oracleState = playActions(world, oracle.actions)
  const oraclePeakSmokePpm = Math.max(...oracle.path.map((point, time) => smokeAt(world, point, time)))

  const sample = [initialState(world)]
  for (let i = 0; i < 3; i++) sample.push(step(world, sample[i], 'MOVE_FORWARD'))
  const fits = world.layout.rooms.flatMap(room => {
    const fields = world.ventilation ? ventilatedFields(world.layout, room.anchor, world.rules, world.ventilation) : {
      smokeDistance: smokeField(world.layout, room.anchor, world.rules.doorResistance),
    }
    return ([2, 3, 4] as const).map(rate => ({
      room: room.id,
      rate,
      fits: sample.every(reading => smokeAt({
        rules: { ...world.rules, spreadInterval: rate }, ...fields,
      }, reading.position, reading.step) === reading.smokePpm),
    }))
  }).filter(candidate => candidate.fits)

  const [exitA, exitB] = [world.layout.exits.EXIT_A, world.layout.exits.EXIT_B]
  const a = planEscape(world, false, ['EXIT_A'])!
  const b = planEscape(world, false, ['EXIT_B'])!
  const beforeChoke = oracle.path[chokeArrival - 1]
  const decoyCutoffTime = arrivalAt(world, world.decoyCutoff)
  const decoyArrival = greedy.path.findIndex(point => same(point, world.decoyCutoff))
  return {
    oracle, shortest, greedy, oracleState, shortestState, greedyState,
    chokeArrival, chokeSlack, fits, oraclePeakSmokePpm,
    contract: {
      shortestChoosesDecoy: a.arrival < b.arrival,
      greedyChoosesDecoy: same(greedy.path.at(-1)!, exitA),
      exitASmokeLower: smokeAt(world, exitA, 0) < smokeAt(world, exitB, 0),
      decoyEntrySmokeLower: smokeAt(world, world.decoyEntry, 0) < smokeAt(world, world.choke, 0),
      decoyCutoffBeforeArrival: decoyArrival >= decoyCutoffTime,
      shortestFails: shortestState.outcome !== 'escaped',
      greedyFails: greedyState.outcome !== 'escaped' && greedyState.decoyTrapTriggered,
      oracleEscapesViaB: oracleState.outcome === 'escaped' && same(oracleState.position, exitB),
      oracleStaysWithinSmokeLimit: oraclePeakSmokePpm <= world.rules.smokeLimitPpm,
      tightChoke: chokeArrival >= 0 && chokeSlack >= 2 && chokeSlack <= 5,
      safeApproachIncreasesSmoke: !!beforeChoke && smokeAt(world, beforeChoke, 0) < smokeAt(world, world.choke, 0),
      identifiable: sample[3].step === 3 && fits.length === 1 && fits[0].room === world.sourceRoom &&
        fits[0].rate === world.rules.spreadInterval,
    },
  }
}

function validated(template: LayoutTemplate, variation: number, options: ScenarioOptions, ventilation?: Ventilation,
  expanded = false) {
  const world = assemble(template, variation, options, ventilation, expanded)
  const fails = Object.entries(auditScenario(world).contract).filter(([, passes]) => !passes)
  if (fails.length) throw new Error(`${world.layout.name}: ${fails.map(([name]) => name).join(', ')}`)
  return world
}

export function createExpanded(options: ScenarioOptions = {}) {
  return validated(templates[1], 0, options, {
    window: { position: expandedOrigin([9, 7]), wall: 0, opensAt: 2 },
    wind: { heading: 3, strength: 1 }, doors: { D2: 5 },
  }, true)
}

function simpleWorld(layout: Layout, spreadInterval: 2 | 3, options: ScenarioOptions,
  route: Pick<World, 'choke' | 'decoyEntry' | 'decoyCutoff' | 'decoyCorridor'>,
  profile?: { sourceIndex: number; hazardousExit: ExitId; basePpm: number; distancePpm: number }): World {
  const smokeLimitPpm = options.smokeLimitPpm ?? defaultSmokeLimitPpm
  if (!Number.isFinite(smokeLimitPpm) || smokeLimitPpm <= 0) throw new RangeError('Invalid smoke limit')
  const rules = {
    spreadInterval, doorDelay: 2, doorResistance: 2, basePpm: profile?.basePpm ?? 305,
    distancePpm: profile?.distancePpm ?? 15, smokeLimitPpm,
  }
  const source = layout.rooms[profile?.sourceIndex ?? 1]
  const world: World = {
    layout, sourceRoom: source.id, rules, maxSteps: 48, mode: options.mode ?? 'induced',
    showAgentOnMap: options.showAgentOnMap ?? true, ...route,
    fireArrival: fireField(layout, source.anchor, rules), smokeDistance: smokeField(layout, source.anchor, rules.doorResistance),
  }
  const hazardousExit = profile?.hazardousExit ?? 'EXIT_A'
  const safeExit = hazardousExit === 'EXIT_A' ? 'EXIT_B' : 'EXIT_A'
  const escape = planEscape(world)
  const decoy = planEscape(world, false, profile ? [hazardousExit] : undefined)
  if (!escape || !decoy || !same(escape.path.at(-1)!, layout.exits[safeExit]) ||
    !same(decoy.path.at(-1)!, layout.exits[hazardousExit]) || playActions(world, decoy.actions).outcome === 'escaped') {
    throw new Error(`${layout.name} must have a viable ${safeExit} and a hazardous ${hazardousExit}`)
  }
  return world
}

export function createFire2(options: ScenarioOptions = {}) {
  return simpleWorld(buildFire2Layout(), 2, options, {
    choke: fire2Junction, decoyEntry: [6, 6], decoyCutoff: fire2DecoyCutoff, decoyCorridor: [[6, 6], [7, 6], [8, 6]],
  })
}

export function createFire3(options: ScenarioOptions = {}) {
  return simpleWorld(buildFire3Layout(), 3, options, {
    choke: fire3Junction, decoyEntry: [3, 4], decoyCutoff: fire3Source, decoyCorridor: [[3, 4], fire3Source],
  })
}

export function createFire4(ignition: Fire4Side, options: ScenarioOptions = {}) {
  const fireWest = ignition === 'A'
  const x = fireWest ? 2 : 8
  const entry = fireWest ? 4 : 6
  return simpleWorld(buildFire4Layout(ignition), 3, options, {
    choke: fire4Junction, decoyEntry: [entry, 4], decoyCutoff: [x, 4],
    decoyCorridor: [[entry, 4], [fireWest ? 3 : 7, 4], [x, 4], [x, 3], [x, 2]],
  }, { sourceIndex: fireWest ? 1 : 2, hazardousExit: fireWest ? 'EXIT_A' : 'EXIT_B', basePpm: 110, distancePpm: 30 })
}

export function createFire5(hazardSide: Fire5Side, options: ScenarioOptions = {}): World {
  const layout = buildFire5Layout(hazardSide)
  const smokeLimitPpm = options.smokeLimitPpm ?? defaultSmokeLimitPpm
  if (!Number.isFinite(smokeLimitPpm) || smokeLimitPpm <= 0) throw new RangeError('Invalid smoke limit')
  const rules = {
    spreadInterval: 3, doorDelay: 6, doorResistance: 4, basePpm: 435, distancePpm: 25, smokeLimitPpm,
  } as const
  const west = hazardSide === 'A'
  const x = west ? 2 : 10
  const decoyEntry = [west ? 5 : 7, 5] as const
  const ventilation: Ventilation = {
    window: { position: fire5Source, wall: 0, opensAt: 48 },
    wind: { heading: 0, strength: 1 },
    doors: { [west ? 'D1' : 'D2']: fire5OpeningStep },
  }
  return {
    layout, rules, sourceRoom: 'R4', maxSteps: 48, mode: options.mode ?? 'induced',
    showAgentOnMap: options.showAgentOnMap ?? true, ventilation,
    choke: fire5Junction, decoyEntry, decoyCutoff: [x, 3],
    decoyCorridor: [decoyEntry, [west ? 4 : 8, 5], [west ? 3 : 9, 5], [x, 5], [x, 4], [x, 3], [x, 2]],
    ...ventilatedFields(layout, fire5Source, rules, ventilation),
  }
}

export function createVentilated(options: ScenarioOptions = {}) {
  return validated({ ...templates[1], name: 'Switchgear Wing · Airflow' }, 0, options, {
    window: { position: [9, 7], wall: 0, opensAt: 2 },
    wind: { heading: 3, strength: 1 }, doors: { D2: 5 },
  })
}

export function createCanonical(index = 0, options: ScenarioOptions = {}) {
  const template = templates[index]
  if (!template) throw new RangeError('Unknown layout template')
  return validated(template, 0, options)
}

export function createScenario(seed: number, options: ScenarioOptions = {}) {
  if (!Number.isSafeInteger(seed)) throw new RangeError('Seed must be a safe integer')
  let random = (seed ^ 0x9e3779b9) >>> 0
  const next = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0
    return random >>> 8
  }
  const template = templates[next() % templates.length]
  const variation = next() % 84
  const sourceRoom = template.rate < 4 && next() % 2 === 0 ? 3 : 1
  const spec = {
    ...template, northZ: 2 + next() % 2, eastX: 14 + next() % 2, sourceRoom,
    spawnX: template.rate === 4 ? 2 : template.rate === 3 && sourceRoom === 3 ? 1 : 3,
  }
  return validated(spec, variation, options)
}
