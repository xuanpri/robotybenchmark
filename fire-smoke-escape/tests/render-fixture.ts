import { drawFloorplan } from '../src/floorplan'
import { key, type Point } from '../src/layout'
import { auditScenario, createCanonical, createExpanded } from '../src/scenario'
import { createEscapeScene } from '../src/scene'
import { burningAt } from '../src/simulator'
import { playActions } from '../src/solver'
import { sampleSmokeField } from '../src/smoke-contours'

const world = createCanonical()
const audit = auditScenario(world)
const source = world.layout.rooms.find(room => room.id === world.sourceRoom)!.anchor
const firstPerson = createEscapeScene(world.layout, document.body)
const positionBeforeDoor: Point = [7, 7]
const door: Point = [8, 7]
const occludedSource = firstPerson.paint({ position: positionBeforeDoor, heading: 1, ppm: 90, step: 0, burning: [source] })
const openDoorSource = firstPerson.paint({ position: door, heading: 1, ppm: 90, step: 0, burning: [source] })
const visibleFire = firstPerson.canvas.toDataURL()
const behindWall: Point = [10, 3]
const occludedWall = firstPerson.paint({ position: door, heading: 0, ppm: 130, step: 4, burning: [behindWall] })
const map = document.createElement('canvas')
drawFloorplan(map, world.layout)
const privateMap = map.toDataURL()
const publicLayout = {
  ...world.layout, grid: world.layout.grid.map(row => row.map(tile => tile === 'FIRE_SOURCE' ? 'FLOOR' as const : tile)),
}
drawFloorplan(map, publicLayout)
const sourceHiddenOnMap = map.toDataURL() === privateMap
firstPerson.dispose()

const expanded = createExpanded()
const expandedActions = auditScenario(expanded).oracle.actions
const position = playActions(expanded, expandedActions.slice(0, 12))
const volumeView = createEscapeScene(expanded.layout)
const smokeField = sampleSmokeField(expanded, position.step)
const volumeFrame = { ...position, ppm: position.smokePpm, burning: burningAt(expanded, position.step), smokeField }
volumeView.paint(volumeFrame)
const actualHaze = [...volumeView.canvas.getContext('2d')!.getImageData(544, 347, 1, 1).data]
const alteredField = new Map([...smokeField].map(([cell, samples]) =>
  [cell, cell === key(position.position) ? samples : new Float32Array(samples.length).fill(60)]))
volumeView.paint({ ...volumeFrame, smokeField: alteredField })
const alteredHaze = [...volumeView.canvas.getContext('2d')!.getImageData(544, 347, 1, 1).data]
volumeView.dispose()

Object.assign(window, { renderFixture: {
  occludedSource: occludedSource.map(key), openDoorSource: openDoorSource.map(key),
  occludedWall: occludedWall.map(key), source: key(source), sourceHiddenOnMap,
  visibleFire, actions: audit.oracle.actions,
  prediction: { source_room: world.sourceRoom, spread_interval: world.rules.spreadInterval },
  expandedActions, actualHaze, alteredHaze,
} })
