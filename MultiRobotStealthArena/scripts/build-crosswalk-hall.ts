import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaults, type Action, type Box, type Config, type Point, type Room } from '../src/sim/config'
import { wallHit } from '../src/sim/geometry'
import { oracle } from '../src/sim/oracle'
import { DT, Physics } from '../src/sim/world'
import { LearningWorld } from '../src/learning/protocol'
import type { Replay, Sample } from '../src/video/replay'

const root = 'results/scene-variants/crosswalk-hall-v1'
const directory = join(root, 'E')
const width = 24, depth = 16, rim = .48
const hallNorth = 5.2, hallSouth = 10.8
const wingWest = 6.05, wingEast = 17.95, wingThickness = .6
const phases = [0, .29, .63]
const seed = 1

function wing(id: string, north: number, south: number, rail: [number, number]): Room['walls'] {
  return [
    { id: `${id}-west`, box: [wingWest, north, wingWest + wingThickness, south] },
    { id: `${id}-east`, box: [wingEast - wingThickness, north, wingEast, south] },
    { id: `${id}-rail`, box: [wingWest + wingThickness, rail[0], wingEast - wingThickness, rail[1]] },
  ]
}

const cover: Box = [11.55, 7.55, 12.45, 8.45]
const config: Config = {
  ...defaults(), robotCount: 2, visionRange: 3.2, visionDegrees: 95, playerRange: 8.5, phaseJitter: 0, maxTime: 60,
  room: { width, depth, spawn: [2.5, 8], exit: [21.5, 8], exitRadius: .64, walls: [
    { id: 'north', box: [0, 0, width, rim] }, { id: 'south', box: [0, depth - rim, width, depth] },
    { id: 'west', box: [0, rim, rim, depth - rim] }, { id: 'east', box: [width - rim, rim, width, depth - rim] },
    ...wing('north-wing', rim, hallNorth, [hallNorth - wingThickness, hallNorth]),
    ...wing('south-wing', hallSouth, depth - rim, [hallSouth, hallSouth + wingThickness]),
    { id: 'middle-cover', box: cover },
  ] },
  patrols: [
    { id: 'R1', nodes: [[8.5, 5.65], [8.5, 10.35]], speed: 1.1, pause: .85, turn: .65, phase: .08 },
    { id: 'R2', nodes: [[15.5, 10.35], [15.5, 5.65]], speed: 1.28, pause: 1.1, turn: .65, phase: .53 },
  ],
}

// Each wing joins the outer wall at both ends, so its interior is unreachable
// from spawn. At either patrol's x, the hall is the only reachable opening.
const playerBand: [number, number] = [hallNorth + config.playerRadius, hallSouth - config.playerRadius]
const mandatoryCrossings = config.patrols.map(({ id, nodes: [[x, first], [endX, last]] }) => {
  assert(x === endX && x > wingWest + wingThickness && x < wingEast - wingThickness)
  assert(config.room.spawn[0] < x && x < config.room.exit[0] - config.room.exitRadius)
  const patrolBand = [Math.min(first, last), Math.max(first, last)]
  const maxTrackDistance = Math.max(0, patrolBand[0] - playerBand[0], playerBand[1] - patrolBand[1])
  assert(maxTrackDistance < config.playerRadius + config.robotRadius)
  return { id, x, playerBand, patrolBand, maxTrackDistance }
})
const lookouts: Point[] = [[12, 6.75], [12, 9.25]]
const safePoints = [config.room.spawn, ...lookouts].map(point => {
  assert.equal(wallHit(point, point, config.room, config.playerRadius), Infinity)
  const distance = Math.min(...mandatoryCrossings.map(({ x, patrolBand: [north, south] }) =>
    Math.hypot(point[0] - x, point[1] - Math.min(south, Math.max(point[1], north)))))
  assert(distance > Math.max(config.visionRange, config.playerRadius + config.robotRadius))
  return { point, minPatrolDistance: distance }
})

function atPhase(offset: number): Config {
  return { ...config, patrols: config.patrols.map(patrol => ({ ...patrol, phase: (patrol.phase + offset) % 1 })) }
}

const evidence = phases.map(offset => {
  const phaseConfig = atPhase(offset)
  const { actions } = oracle(seed, phaseConfig, 250_000)
  const world = new LearningWorld()
  world.reset(seed, phaseConfig)
  const trace = [world.observe().player]
  const commands: { action: Action; duration: number }[] = []
  for (let i = 0; i < actions.length; i += 2) {
    const action = actions[i]
    assert(actions[i + 1] === undefined || action === actions[i + 1])
    const command = { action, duration: .2 }
    trace.push(world.step(command).player)
    commands.push(command)
  }
  assert.equal(world.observe().outcome, 'escaped')
  return { offset, seconds: world.observe().time, trace, commands }
})

const blindPath = oracle(seed, { ...config, robotCount: 0 }).actions
const blindBaseline = phases.map(offset => {
  const physics = new Physics(atPhase(offset), seed)
  let state = physics.initial()
  for (const action of blindPath) {
    if (state.outcome !== 'active') break
    state = physics.advance(state, action)
  }
  return { offset, outcome: state.outcome, seconds: state.clock * DT }
})

const fps = 10, duration = 14
const physics = new Physics(config, seed)
const frames: Sample[] = Array.from({ length: duration * fps + 1 }, (_, tick) => {
  const time = tick / fps
  const robots = physics.robots(Math.round(time / DT)).map(({ id, position, heading }) => ({ id, position, heading }))
  const frame = { time, player: config.room.spawn, heading: 0, outcome: 'active' as const, robots }
  return { full: frame, limited: frame }
})
const replay: Replay = { version: 1, agent: 'Scene survey', demo: true, attempts: [{
  id: 'E', stage: 'Crosswalk Hall', attempt: 1, seed, config, hp: 100, after: 100, result: 'active', frames,
  decisions: [{ action: 'PATROL MOTION', start: 0, end: duration, latency: 0 }],
}] }

const scale = 22
function rectangle([x, z, endX, endZ]: Box, fill: string) {
  return `<rect x="${x * scale}" y="${z * scale}" width="${(endX - x) * scale}" height="${(endZ - z) * scale}" fill="${fill}"/>`
}
function dot([x, z]: Point, label: string, color: string) {
  return `<circle cx="${x * scale}" cy="${z * scale}" r="5" fill="${color}"/>` +
    `<text x="${x * scale}" y="${z * scale + 19}" text-anchor="middle" fill="${color}" font-weight="bold">${label}</text>`
}
const walls = config.room.walls.map(({ box }) => rectangle(box, '#435065')).join('')
const tracks = mandatoryCrossings.map(({ id, x, patrolBand: [z0, z1] }) =>
  `<path d="M${x * scale} ${z0 * scale}V${z1 * scale}" stroke="#b6363e" stroke-width="4" stroke-dasharray="4 3"/>` +
  `<text x="${x * scale + 9}" y="${z0 * scale + 8}" fill="#992e38" font-weight="bold">${id}</text>`).join('')
const dots = [dot(config.room.spawn, 'START', '#146c8e'), dot(config.room.exit, 'GOAL', '#19704e'),
  ...lookouts.map(point => dot(point, '', '#147f7b'))].join('')
const trace = evidence[0].trace.map(([x, z]) => `${(x * scale).toFixed(2)},${(z * scale).toFixed(2)}`).join(' ')
const layout = `<svg xmlns="http://www.w3.org/2000/svg" width="568" height="438" viewBox="0 0 568 438" font-family="Arial,sans-serif" font-size="12" role="img" aria-label="Scene E Crosswalk Hall layout">
<rect width="568" height="438" fill="#e9edf1"/><text x="20" y="27" fill="#202936" font-size="18" font-weight="bold">E · Crosswalk Hall</text>
<g transform="translate(20 42)"><rect width="528" height="352" fill="#f8f5e8"/>${walls}${tracks}
<polyline points="${trace}" fill="none" stroke="#2662a8" stroke-width="2.5" stroke-dasharray="6 4"/>${dots}</g>
<g fill="#202936"><path d="M20 416h25" stroke="#b6363e" stroke-width="3" stroke-dasharray="4 3"/><text x="52" y="420">Robot track</text>
<path d="M152 416h25" stroke="#2662a8" stroke-width="3" stroke-dasharray="6 4"/><text x="184" y="420">Verified route</text>
<circle cx="307" cy="416" r="5" fill="#147f7b"/><text x="319" y="420">Safe lookout</text></g></svg>\n`

mkdirSync(directory, { recursive: true })
writeFileSync(join(directory, 'config.json'), JSON.stringify(config, null, 2) + '\n')
writeFileSync(join(directory, 'replay.json'), JSON.stringify(replay) + '\n')
writeFileSync(join(directory, 'validation.json'), JSON.stringify({ safePoints, mandatoryCrossings, evidence, blindBaseline }, null, 2) + '\n')
writeFileSync(join(root, 'layout.svg'), layout)
console.log(JSON.stringify({ mandatoryCrossings, safePoints, oracleSeconds: evidence.map(row => row.seconds), blindBaseline }, null, 2))
