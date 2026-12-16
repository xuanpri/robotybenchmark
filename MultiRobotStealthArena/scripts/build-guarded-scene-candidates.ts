import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaults, type Action, type Config, type Point, type Room } from '../src/sim/config'
import { wallHit } from '../src/sim/geometry'
import { oracle } from '../src/sim/oracle'
import { DT, Physics } from '../src/sim/world'
import { LearningWorld } from '../src/learning/protocol'
import type { Replay, Sample } from '../src/video/replay'

const simple = process.argv.includes('--scene-d')
const root = simple ? 'results/scene-variants/guarded-simple-d-v1' : 'results/scene-variants/guarded-candidates-v2'
const halfGap = simple ? 1.4 : .85
const halfWall = .35
const phases = [0, .29, .63]
const width = 24, depth = 16, rim = .48
type Gate = { z: number; robot: string }
type Divider = { x: number; gates: Gate[] }
type Detour = { id: string; x: number; opening: [number, number] }
type Design = { id: string; title: string; spawn: Point; exit: Point; dividers: Divider[];
  detours: Detour[]; lookouts: { robot: string; point: Point }[]; walls: Room['walls'] }

const designs: Design[] = simple ? [
  { id: 'D', title: 'Open Double Gate', spawn: [2, 8], exit: [22, 10], dividers: [
    { x: 7, gates: [{ z: 8, robot: 'R1' }] }, { x: 17, gates: [{ z: 11, robot: 'R2' }] },
  ], detours: [], lookouts: [{ robot: 'R1', point: [2, 8] }, { robot: 'R2', point: [12, 11] }], walls: [] },
] : [
  { id: 'A', title: 'S-Bend Single Gate', spawn: [2, 8], exit: [22, 8],
    dividers: [{ x: 11, gates: [{ z: 8, robot: 'R1' }] }],
    detours: [{ id: 'south-bend', x: 5, opening: [11.15, depth - rim] }, { id: 'north-bend', x: 17, opening: [rim, 4.85] }],
    lookouts: [{ robot: 'R1', point: [6.5, 8] }], walls: [
    { id: 'south-bend-arm', box: [5.35, 10, 6.65, 11.15] }, { id: 'north-bend-arm', box: [15.2, 4.85, 16.65, 5.55] },
  ] },
  { id: 'B', title: 'Switchback Double Gate', spawn: [2, 9], exit: [22, 8], dividers: [
    { x: 7, gates: [{ z: 5, robot: 'R1' }] }, { x: 17, gates: [{ z: 11, robot: 'R2' }] },
  ], detours: [{ id: 'south-switchback', x: 11.5, opening: [12.2, depth - rim] }, { id: 'north-exit-bend', x: 21, opening: [rim, 5.5] }],
    lookouts: [{ robot: 'R1', point: [2, 5] }, { robot: 'R2', point: [12.5, 11] }], walls: [
    { id: 'south-switchback-arm', box: [10.3, 11.5, 11.15, 12.2] }, { id: 'north-exit-arm', box: [20.15, 5.5, 20.65, 6.25] },
  ] },
  { id: 'C', title: 'Fork and Merge', spawn: [2, 8], exit: [22, 8], dividers: [
    { x: 12, gates: [{ z: 4, robot: 'R1' }, { z: 12, robot: 'R2' }] },
  ], detours: [{ id: 'fork-entry', x: 5, opening: [6.85, 9.15] }, { id: 'merge', x: 17, opening: [6.85, 9.15] },
    { id: 'north-exit-bend', x: 20, opening: [rim, 4.8] }],
    lookouts: [{ robot: 'R1', point: [7, 4] }, { robot: 'R2', point: [7, 12] }], walls: [
    { id: 'fork-island', box: [7.8, 6.3, 10, 9.7] }, { id: 'merge-north-arm', box: [15.45, 6.15, 16.65, 6.85] },
  ] },
]

function build(design: Design): Config {
  const config = defaults()
  const walls: Room['walls'] = [
    { id: 'north', box: [0, 0, width, rim] }, { id: 'south', box: [0, depth - rim, width, depth] },
    { id: 'west', box: [0, rim, rim, depth - rim] }, { id: 'east', box: [width - rim, rim, width, depth - rim] },
  ]
  const patrols: Config['patrols'] = []
  for (const { x, gates } of design.dividers) {
    let start = rim
    for (const { z, robot } of gates) {
      walls.push({ id: `divider-${x}-${start}`, box: [x - halfWall, start, x + halfWall, z - halfGap] })
      start = z + halfGap
      patrols.push({ id: robot, nodes: [[x - (simple ? 1.35 : .9), z], [x + 2.4, z]], speed: robot === 'R1' ? 1.18 : 1.38,
        pause: robot === 'R1' ? .4 : .65, turn: .72, phase: robot === 'R1' ? .05 : .42 })
    }
    walls.push({ id: `divider-${x}-end`, box: [x - halfWall, start, x + halfWall, depth - rim] })
  }
  for (const { id, x, opening: [north, south] } of design.detours) {
    if (north > rim) walls.push({ id: `${id}-north`, box: [x - halfWall, rim, x + halfWall, north] })
    if (south < depth - rim) walls.push({ id: `${id}-south`, box: [x - halfWall, south, x + halfWall, depth - rim] })
  }
  assert(patrols.length === 1 || patrols.length === 2)
  return { ...config, room: { width, depth, spawn: design.spawn, exit: design.exit, exitRadius: .64, walls: [...walls, ...design.walls] },
    patrols, robotCount: patrols.length, visionRange: 3.2, visionDegrees: 95, playerRange: 8.5,
    phaseJitter: 0, maxTime: 60 }
}

function checkGeometry(config: Config, design: Design) {
  const coverage = []
  for (const { x, gates } of design.dividers) {
    assert(config.room.spawn[0] < x && config.room.exit[0] - config.room.exitRadius > x)
    let end = rim
    for (const { z, robot } of gates) {
      assert(config.room.walls.some(({ box }) => box[0] < x && box[2] > x && box[1] === end && box[3] === z - halfGap))
      assert(halfGap > Math.max(config.robotRadius, config.playerRadius))
      const maxTrackDistance = halfGap - config.playerRadius
      const contactRadius = config.playerRadius + config.robotRadius
      if (!simple) assert(maxTrackDistance < contactRadius)
      const patrol = config.patrols.find(p => p.id === robot)!
      assert(patrol.nodes[0][0] < x && patrol.nodes[1][0] > x && patrol.nodes.every(point => point[1] === z))
      // As it leaves the west endpoint facing east, the robot can see the entire opening.
      const westEndpoint = patrol.nodes[0][0]
      const maxAngleDegrees = Math.atan2(maxTrackDistance, x - westEndpoint) * 180 / Math.PI
      const maxSightDistance = Math.hypot(x - westEndpoint, maxTrackDistance)
      assert(maxAngleDegrees < config.visionDegrees / 2 && maxSightDistance < config.visionRange)
      assert(!config.room.walls.some(({ box: [west, north, east, south] }) =>
        west <= x && east >= westEndpoint && north <= z + maxTrackDistance && south >= z - maxTrackDistance))
      coverage.push({ x, z, robot, maxTrackDistance, contactRadius, maxAngleDegrees, maxSightDistance })
      end = z + halfGap
    }
    assert(config.room.walls.some(({ box }) => box[0] < x && box[2] > x && box[1] === end && box[3] === depth - rim))
  }
  const minSpawnDistance = minPatrolDistance(config, config.room.spawn)
  const safeDistance = Math.max(config.visionRange, config.robotRadius + config.playerRadius)
  assert(minSpawnDistance > safeDistance)
  const lookouts = design.lookouts.map(({ robot, point }) => {
    const minDistance = minPatrolDistance(config, point)
    assert(minDistance > safeDistance && wallHit(point, point, config.room, config.playerRadius) === Infinity)
    const patrol = config.patrols.find(patrol => patrol.id === robot)!
    assert(patrol.nodes.every(([x, z]) => z === point[1] && point[0] < x))
    assert(patrol.nodes.every(node => Math.hypot(node[0] - point[0], node[1] - point[1]) <= config.playerRange &&
      wallHit(point, node, config.room) === Infinity))
    return { robot, point, minDistance }
  })
  return { coverage, minSpawnDistance, lookouts, visionRange: config.visionRange,
    mandatoryBands: mandatoryBands(config, design) }
}

function minPatrolDistance(config: Config, point: Point) {
  return Math.min(...config.patrols.map(({ nodes: [a, b] }) => {
    const nearestX = Math.min(b[0], Math.max(a[0], point[0]))
    return Math.hypot(point[0] - nearestX, point[1] - a[1])
  }))
}

function mandatoryBands(config: Config, design: Design) {
  const radius = config.playerRadius
  const { spawn, exit, exitRadius, walls } = config.room
  const cuts = design.detours.map(({ id, x, opening: [north, south] }) => {
    assert(north === rim || walls.some(({ box }) => box[0] < x && box[2] > x && box[1] === rim && box[3] === north))
    assert(south === depth - rim || walls.some(({ box }) => box[0] < x && box[2] > x && box[1] === south && box[3] === depth - rim))
    return { x, bands: [{ id, north: north + radius, south: south - radius }] }
  }).concat(design.dividers.map(({ x, gates }) => ({ x, bands: gates.map(({ z, robot }) => (
    { id: robot, north: z - halfGap + radius, south: z + halfGap - radius })) })))
  cuts.sort((a, b) => a.x - b.x)
  assert(cuts.every(({ x, bands }) => spawn[0] < x && x < exit[0] - exitRadius && bands.every(band => band.north < band.south)))
  let paths = [[{ id: 'spawn', north: spawn[1], south: spawn[1] }]]
  for (const { bands } of cuts) paths = paths.flatMap(path => bands.map(band => [...path, band]))
  const branches = paths.map(path => {
    const bands = [...path, { id: 'exit', north: exit[1] - exitRadius, south: exit[1] + exitRadius }]
    const changes = bands.slice(1).map((band, i) => {
      const previous = bands[i]
      return Math.max(0, band.north - previous.south) - Math.max(0, previous.north - band.south)
    }).filter(change => change !== 0)
    const lateralDistance = changes.reduce((total, change) => total + Math.abs(change), 0)
    const reversals = changes.filter((change, i) => i > 0 && change * changes[i - 1] < 0).length
    if (!simple) assert(reversals >= 2, 'A route can avoid the switchbacks')
    return { bands, lateralDistance, reversals }
  })
  return { cuts, branches }
}

function witness(config: Config, offset: number, dividers: Divider[]) {
  const phased = { ...config, patrols: config.patrols.map(patrol => ({ ...patrol, phase: (patrol.phase + offset) % 1 })) }
  const route = oracle(1, phased, 250_000)
  const world = new LearningWorld()
  world.reset(1, phased)
  const commands: { action: Action; duration: number }[] = []
  const passed = new Set<string>()
  const trace = [world.observe().player]
  for (let i = 0; i < route.actions.length; i += 2) {
    const action = route.actions[i]
    assert(route.actions[i + 1] === undefined || action === route.actions[i + 1])
    const command = { action, duration: .2 }
    const [before] = world.observe().player
    const { player: [after, z] } = world.step(command)
    trace.push([after, z])
    for (const { x, gates } of dividers) {
      if (before >= x || after < x) continue
      const gate = gates.find(gate => Math.abs(z - gate.z) <= halfGap)
      if (gate) passed.add(gate.robot)
    }
    commands.push(command)
  }
  assert.equal(world.observe().outcome, 'escaped')
  return { offset, expanded: route.expanded, seconds: world.observe().time, passed: [...passed], commands, trace }
}

function evaluateBlindRoute(config: Config, path: Action[], offset: number) {
  const phased = { ...config, patrols: config.patrols.map(patrol => ({ ...patrol, phase: (patrol.phase + offset) % 1 })) }
  const physics = new Physics(phased, 1)
  let state = physics.initial()
  for (const action of path) {
    if (state.outcome !== 'active') break
    state = physics.advance(state, action)
  }
  return { offset, outcome: state.outcome, seconds: state.clock * DT }
}

function layoutPanel(design: Design, config: Config, index: number, evidence: ReturnType<typeof witness>[]) {
  const scale = 16
  const room = config.room
  const walls = room.walls.map(({ box: [x, z, right, bottom] }) =>
    `<rect x="${x * scale}" y="${z * scale}" width="${(right - x) * scale}" height="${(bottom - z) * scale}" fill="#465264"/>`)
  const patrols = config.patrols.map(({ id, nodes: [[x0, z], [x1]] }) => {
    const y = z * scale
    return `<path d="M${x0 * scale} ${y}H${x1 * scale}" fill="none" stroke="#b6363e" stroke-width="3" stroke-dasharray="4 3"/>` +
      `<circle cx="${x0 * scale}" cy="${y}" r="3" fill="#b6363e"/><circle cx="${x1 * scale}" cy="${y}" r="3" fill="#b6363e"/>` +
      `<text x="${(x1 + .35) * scale}" y="${y + 4}" fill="#992e38">${id}</text>`
  })
  const gates = design.dividers.flatMap(({ x, gates }) => gates.map(({ z }) =>
    `<rect x="${(x - halfWall) * scale}" y="${(z - halfGap) * scale}" width="${2 * halfWall * scale}" height="${2 * halfGap * scale}" fill="#f2b044"/>`))
  const drawn = new Set<string>()
  const paths = evidence.flatMap(({ passed, trace }) => {
    const key = passed.join(',')
    if (drawn.has(key)) return []
    drawn.add(key)
    const points = trace.map(([x, z]) => `${(x * scale).toFixed(2)},${(z * scale).toFixed(2)}`).join(' ')
    const stroke = drawn.size === 1 ? '#2662a8' : '#7350a2'
    return [`<polyline points="${points}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-dasharray="6 4" opacity=".85"/>`]
  })
  const lookouts = design.lookouts.map(({ point: [x, z] }) =>
    `<circle cx="${x * scale}" cy="${z * scale}" r="5" fill="#faf8ef" stroke="#147f7b" stroke-width="2.5"/>`)
  const points = [[room.spawn, 'START', '#146c8e'], [room.exit, 'GOAL', '#19704e']] as const
  const markers = points.map(([[x, z], label, color]) =>
    `<circle cx="${x * scale}" cy="${z * scale}" r="5" fill="${color}"/><text x="${x * scale}" y="${z * scale + 19}" text-anchor="middle" fill="${color}" font-weight="bold">${label}</text>`)
  return `<g transform="translate(${20 + 406 * index} 46)"><text y="-14" font-size="17" font-weight="bold" fill="#202936">${design.id} · ${design.title}</text>` +
    `<rect width="${width * scale}" height="${depth * scale}" fill="#faf8ef"/>${[...walls, ...gates, ...patrols, ...paths, ...lookouts, ...markers].join('')}</g>`
}

const panels: string[] = []
for (const design of designs) {
  const config = build(design)
  const geometry = checkGeometry(config, design)
  const physics = new Physics(config, 1)
  const spawn = config.room.spawn
  const observedAtStart = physics.robots(0).filter(robot => Math.hypot(robot.position[0] - spawn[0], robot.position[1] - spawn[1]) <= config.playerRange &&
    wallHit(spawn, robot.position, config.room) === Infinity).map(robot => robot.id)
  const evidence = phases.map(offset => witness(config, offset, design.dividers))
  const expectedPatrols = config.patrols.map(patrol => patrol.id)
  assert.deepEqual([...new Set(evidence.flatMap(row => row.passed))].sort(), expectedPatrols)
  panels.push(layoutPanel(design, config, panels.length, evidence))
  const blindPath = oracle(1, { ...config, robotCount: 0 }).actions
  const blindBaseline = phases.map(offset => evaluateBlindRoute(config, blindPath, offset))
  const directory = join(root, design.id)
  mkdirSync(directory, { recursive: true })
  const duration = 12
  const frames: Sample[] = Array.from({ length: duration * 10 + 1 }, (_, tick) => {
    const time = tick / 10
    const robots = physics.robots(Math.round(time / DT)).map(({ id, position, heading }) => ({ id, position, heading }))
    const frame = { time, player: spawn, heading: 0, outcome: 'active' as const, robots }
    return { full: frame, limited: frame }
  })
  const replay: Replay = { version: 1, agent: 'Scene survey', demo: true, maxHP: 100, attempts: [{
    id: design.id, stage: design.title, attempt: 1, seed: 1, config, hp: 100, after: 100, result: 'active', frames,
    decisions: [{ action: 'PATROL MOTION', start: 0, end: duration, latency: 0 }],
  }] }
  for (const [name, value] of Object.entries({ config, replay, validation: { design, geometry, observedAtStart, evidence, blindBaseline } })) {
    writeFileSync(join(directory, name + '.json'), JSON.stringify(value, null, name === 'replay' ? undefined : 2) + '\n')
  }
  console.log(design.id, geometry.minSpawnDistance.toFixed(2), observedAtStart, evidence.map(row => row.seconds), blindBaseline.map(row => row.outcome))
}

const legend = `<g fill="#202936">
  <rect x="20" y="318" width="16" height="8" fill="#f2b044"/><text x="42" y="326">Guarded gate</text>
  <path d="M145 322h25" stroke="#b6363e" stroke-width="3" stroke-dasharray="4 3"/><text x="177" y="326">Patrol track</text>
  <path d="M270 322h25" stroke="#2662a8" stroke-width="3" stroke-dasharray="6 4"/>
  <path d="M305 322h25" stroke="#7350a2" stroke-width="3" stroke-dasharray="6 4"/><text x="337" y="326">Verified player routes</text>
  <circle cx="479" cy="322" r="5" fill="#faf8ef" stroke="#147f7b" stroke-width="2.5"/><text x="491" y="326">Safe lookout</text>
</g>`
const diagramWidth = simple ? 600 : 1230
writeFileSync(join(root, simple ? 'layout.svg' : 'layout-comparison.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${diagramWidth}" height="346" viewBox="0 0 ${diagramWidth} 346" font-family="Arial,sans-serif" font-size="12" role="img" aria-label="Guarded scene layouts with verified routes"><rect width="${diagramWidth}" height="346" fill="#e9edf1"/>${panels.join('')}${legend}</svg>\n`)
