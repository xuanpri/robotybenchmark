import { drawFloorplan } from '../src/floorplan'
import { key, type Point } from '../src/layout'
import { auditScenario, createCanonical } from '../src/scenario'
import { createEscapeScene } from '../src/scene'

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

Object.assign(window, { renderFixture: {
  occludedSource: occludedSource.map(key), openDoorSource: openDoorSource.map(key),
  occludedWall: occludedWall.map(key), source: key(source), sourceHiddenOnMap,
  visibleFire, actions: audit.oracle.actions,
  prediction: { source_room: world.sourceRoom, spread_interval: world.rules.spreadInterval },
} })
