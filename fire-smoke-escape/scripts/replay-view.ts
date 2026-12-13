import { directions, key, same, type Point } from '../src/layout'
import { auditScenario, createCanonical } from '../src/scenario'
import { createEscapeScene } from '../src/scene'
import { arrivalAt, burningAt, initialState, smokeAt, step, type Action, type State } from '../src/simulator'

const world = createCanonical()
const { layout } = world
const { oracle } = auditScenario(world)
const source = layout.rooms.find(room => room.id === world.sourceRoom)!
const ignitionDoor = layout.doors.find(door => door.axis === 'x' && same(door.position, [8, 7]))!
const doorFireStep = arrivalAt(world, ignitionDoor.position)
const chokeFireStep = arrivalAt(world, world.choke)
const cutoffStep = arrivalAt(world, world.decoyCutoff)
const smokeLimit = world.rules.smokeLimitPpm

function replayStates(actions: readonly Action[]) {
  const states = [initialState(world)]
  for (const action of actions) states.push(step(world, states.at(-1)!, action))
  return states
}

const states = replayStates(oracle.actions)
const delayActions = [...oracle.actions.slice(0, 9), 'WAIT', 'WAIT'] satisfies Action[]
const delayed = replayStates(delayActions)

const renderer = createEscapeScene(layout)
const composite = document.createElement('canvas')
composite.width = 1152
composite.height = 638
document.body.append(composite)
const ctx = composite.getContext('2d')!
const background = '#111819'
const panel = '#1a2527'
const line = '#354644'
const muted = '#a9bbb6'
const ink = '#edf3e7'
const green = '#afe8b9'
const ember = '#ffac67'
const blue = '#89e5ee'
const purple = '#cda6f1'
const ui = 'Arial, sans-serif'

function rect(x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function label(text: string, x: number, y: number, color = ink, size = 14, weight = 700, font = ui) {
  ctx.fillStyle = color
  ctx.font = `${weight} ${size}px ${font}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}

function box(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, line)
  rect(x + 1, y + 1, w - 2, h - 2, panel)
}

function dot(x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
}

const mapCell = 20
function center([x, z]: Point): Point {
  return [751 + (x + .5) * mapCell, 152 + (z - 1.5) * mapCell]
}

function flame(x: number, y: number, phase: number, primary: boolean) {
  const size = primary ? 8 : 5
  ctx.fillStyle = primary ? '#fff1a4' : '#ffbe77'
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.bezierCurveTo(x - size * .03, y - size * .18, x - size * .66, y - size * .37, x - size * .6, y + size * .28)
  ctx.bezierCurveTo(x - size * .57, y + size, x + size * .66, y + size, x + size * .7, y + size * .24)
  ctx.bezierCurveTo(x + size * .69, y - size * .25, x + size * .41 + Math.sin(phase) * 2, y - size * .34, x, y - size)
  ctx.fill()
}

function drawAuditMap(states: readonly State[], index: number, time: number) {
  const state = states[index]
  const burning = new Set(burningAt(world, state.step).map(key))
  const rooms = ['#40585e', '#554653', '#465a56', '#4a5363']
  label('N ↑', 770, 139, muted, 11, 700, 'monospace')
  label(layout.name.toUpperCase(), 1020, 139, muted, 11, 700, 'monospace')

  for (let z = 2; z <= 13; z++) {
    for (let x = 0; x < layout.grid[z].length; x++) {
      const point: Point = [x, z]
      const [cx, cy] = center(point)
      const tile = layout.grid[z][x]
      const room = layout.rooms.findIndex(entry => entry.tiles.some(pos => same(pos, point)))
      const fire = burning.has(key(point))
      const fresh = arrivalAt(world, point) === state.step
      const ppm = smokeAt(world, point, state.step)
      const smokeHazard = !fire && ppm > smokeLimit
      const floor = room < 0 ? '#3a4b4d' : rooms[room]
      const color = tile === 'WALL' ? '#253234' : fire ? fresh ? '#c75b32' : '#8c4633' : smokeHazard ? '#694480' : floor
      const border = tile === 'WALL' ? '#2c3a3b' : fire ? '#ea8753' : smokeHazard ? purple : '#82928b'
      rect(cx - 9.5, cy - 9.5, 19, 19, border)
      rect(cx - 8.75, cy - 8.75, 17.5, 17.5, color)
      if (tile !== 'WALL' && !fire && !smokeHazard) {
        rect(cx - 8.75, cy - 8.75, 17.5, 17.5, `rgba(214,223,223,${.28 * ppm / smokeLimit})`)
      }
      if (fire && !layout.rooms.some(entry => same(entry.anchor, point))) {
        flame(cx, cy, time + x + z, false)
      }
    }
  }

  for (const door of layout.doors) {
    if (burning.has(key(door.position))) continue
    const [x, y] = center(door.position)
    const width = door.axis === 'x' ? 2 : 13
    const height = door.axis === 'x' ? 13 : 2
    rect(x - width / 2, y - height / 2, width, height, '#eac681')
  }

  ctx.lineWidth = 3
  ctx.strokeStyle = blue
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  states.slice(0, index + 1).forEach(({ position }, i) => {
    const [x, y] = center(position)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()

  for (const [id, point] of Object.entries(layout.exits)) {
    const [x, y] = center(point)
    const isA = id === 'EXIT_A'
    rect(x - 8, y - 8, 16, 16, isA && state.step >= cutoffStep ? '#d78a67' : green)
    label(id.slice(-1), x - 4, y + .5, background, 12, 800)
  }

  for (const room of layout.rooms) {
    const [x, y] = center(room.anchor)
    if (room.id === source.id) continue
    label(room.id, x - 8, y + .5, ink, 10, 700, 'monospace')
  }

  const [sourceX, sourceY] = center(source.anchor)
  dot(sourceX, sourceY, 8.8, '#593024')
  flame(sourceX, sourceY - 1, time, true)
  rect(sourceX - 13, sourceY - 26, 26, 15, '#52291f')
  label(source.id, sourceX - 7, sourceY - 18, '#ffd4a1', 12, 700, 'monospace')

  const [chokeX, chokeY] = center(world.choke)
  ctx.lineWidth = 1.25
  ctx.strokeStyle = state.step >= chokeFireStep ? '#ff9a76' : '#fee1a1'
  ctx.strokeRect(chokeX - 8, chokeY - 8, 16, 16)

  const [px, py] = center(state.position)
  const [dx, dy] = directions[state.heading]
  dot(px, py, 7, state.outcome === 'smoke_over_limit' ? purple : blue)
  ctx.fillStyle = '#153238'
  ctx.beginPath()
  ctx.moveTo(px + dx * 5, py + dy * 5)
  ctx.lineTo(px - dx * 3 + dy * 3.7, py - dy * 3 - dx * 3.7)
  ctx.lineTo(px - dx * 3 - dy * 3.7, py - dy * 3 + dx * 3.7)
  ctx.closePath()
  ctx.fill()

  rect(767, 408, 12, 9, '#c75b32')
  label('Fire', 786, 413, ink, 12)
  rect(824, 408, 12, 9, '#694480')
  label('Smoke over limit', 842, 413, ink, 12)
  rect(952, 412, 14, 2, blue)
  label('Route', 973, 413, ink, 12)
  ctx.strokeStyle = '#fee1a1'
  ctx.strokeRect(1026, 408, 10, 10)
  label('Choke', 1043, 413, ink, 12)

  rect(767, 436, 344, 1, line)
  label('ORIGIN', 767, 457, muted, 11, 700, 'monospace')
  label(`${source.id} · ${source.name}`, 767, 481, ember, 18)
  label('EXIT STATUS', 950, 457, muted, 11, 700, 'monospace')
  label(state.step >= cutoffStep ? 'A route cut' : 'A open', 950, 480,
    state.step >= cutoffStep ? ember : green, 14)
  label(state.outcome === 'escaped' ? 'B reached' : 'B open', 1049, 480, green, 14)
  label(`Lethal smoke  > ${smokeLimit} PPM`, 767, 523, purple, 12, 700, 'monospace')
}

const actionLabels: Record<Action, string> = {
  MOVE_FORWARD: 'Move forward', TURN_LEFT: 'Turn left', TURN_RIGHT: 'Turn right', WAIT: 'Wait',
}
const milestones = [
  { step: 0, title: 'R2 ignites' },
  { step: doorFireStep, title: 'D1 burns' },
  { step: chokeFireStep, title: 'Choke shut' },
  { step: cutoffStep, title: 'A route cut' },
  { step: oracle.arrival, title: 'Exit B' },
]

function drawFrame(states: readonly State[], actions: readonly Action[], events: typeof milestones,
  index: number, phase: number, inspection: boolean) {
  const state = states[index]
  const endStep = states.at(-1)!.step
  const smokedOut = state.outcome === 'smoke_over_limit'
  const frame = inspection
    ? { ...state, position: ignitionDoor.position, heading: 1 as const, ppm: smokeAt(world, ignitionDoor.position, 0) }
    : { ...state, ppm: state.smokePpm, escaped: state.outcome === 'escaped' }
  const visible = renderer.paint({ ...frame, burning: burningAt(world, frame.step) }, phase)
  if (inspection && !visible.some(point => same(point, source.anchor))) {
    throw new Error('R2 fire must be visible from the inspection camera')
  }

  rect(0, 0, composite.width, composite.height, background)
  label('FIRE ESCAPE', 23, 32, ink, 28, 800)
  label(smokedOut ? 'SERVICE ANNEX  /  SMOKE FAILURE' : 'SERVICE ANNEX  /  ESCAPE REPLAY', 218, 35, muted, 12, 700, 'monospace')
  rect(1017, 16, 114, 29, inspection ? '#4d3023' : '#263638')
  label(`STEP ${String(state.step).padStart(2, '0')} / ${endStep}`, 1026, 32,
    inspection ? ember : smokedOut ? purple : blue, 13, 700, 'monospace')

  box(22, 58, 712, 501)
  box(746, 58, 385, 501)
  label(inspection ? 'IGNITION CLOSE-UP' : 'FIRST-PERSON VIEW', 34, 77, inspection ? ember : ink, 14)
  label(inspection ? 'INSPECTION CAMERA AT D1' : `HEADING ${['N', 'E', 'S', 'W'][state.heading]}`,
    inspection ? 532 : 630, 77, muted, 11, 700, 'monospace')
  label('OMNISCIENT VIEW', 767, 77, ink, 14)
  label('FIRE & SMOKE', 1024, 77, ember, 11, 700, 'monospace')
  rect(747, 94, 383, 1, line)
  ctx.drawImage(renderer.canvas, 23, 95, 710, 453)
  rect(35, 497, inspection ? 194 : 158, 37, 'rgba(16,27,27,.90)')
  dot(48, 516, 3, inspection ? ember : smokedOut ? purple : state.outcome === 'escaped' ? green : blue)
  label(inspection ? 'R2 · SOURCE CELL BURNING' : state.outcome === 'escaped' ? 'ESCAPED THROUGH B'
    : smokedOut ? 'SMOKE OVER LIMIT' : index ? actionLabels[actions[index - 1]].toUpperCase() : 'PLAYER AT SPAWN',
  59, 516, inspection ? ember : smokedOut ? purple : ink, 11, 700, 'monospace')
  if (!inspection) {
    rect(540, 497, 179, 37, 'rgba(16,27,27,.90)')
    label('SMOKE', 552, 517, muted, 11, 700, 'monospace')
    label(`${state.smokePpm} / ${smokeLimit} PPM`, 598, 516, smokedOut ? purple : '#ffd199', 13, 700, 'monospace')
  }
  drawAuditMap(states, index, phase)

  const start = 38
  const end = 1112
  const xAt = (tick: number) => start + (end - start) * tick / endStep
  rect(start, 585, end - start, 2, line)
  rect(start, 585, xAt(state.step) - start, 2, blue)
  for (const milestone of events) {
    const active = milestone.step <= state.step
    const x = xAt(milestone.step)
    const text = `T${milestone.step}  ${milestone.title}`
    const terminal = milestone.step === endStep
    dot(x, 586, active ? 4 : 3, active ? terminal ? smokedOut ? purple : green : ember : '#627573')
    const labelX = milestone.step === 0 ? x : terminal ? x - (smokedOut ? 144 : 81) : x - 34
    label(text, labelX, 610, active ? ink : muted, 12, 650, 'monospace')
  }
  return composite.toDataURL('image/png')
}

Object.assign(window, { fireEscapeReplay: {
  capture: (index: number, phase: number, inspection = false) =>
    drawFrame(states, oracle.actions, milestones, index, phase, inspection),
  smokeFailure() {
    const end = delayed.at(-1)!
    const events = [...milestones.filter(event => event.step < end.step), { step: end.step, title: 'Smoke failure' }]
    return {
      url: drawFrame(delayed, delayActions, events, end.step, 3.7, false),
      outcome: end.outcome, ppm: end.smokePpm, limit: smokeLimit, step: end.step,
      fireArrival: arrivalAt(world, end.position),
    }
  },
  steps: states.map(state => state.step),
  events: milestones,
  status: states.at(-1)?.outcome,
} })
