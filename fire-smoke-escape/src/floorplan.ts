import { directions, same, type Heading, type Layout, type Point } from './layout'
import type { Ventilation, ventilationAt } from './ventilation'

const colors = ['#405960', '#46536b', '#515c50', '#57616b']
export const mapWidth = 646
export const mapHeight = 570

type AirflowMap = Pick<ReturnType<typeof ventilationAt>, 'windowOpen' | 'openDoors'> & { window: Ventilation['window'] }

export function drawFloorplan(canvas: HTMLCanvasElement, layout: Layout,
  agent?: { position: Point; heading: Heading }, airflow?: AirflowMap) {
  canvas.width = mapWidth
  canvas.height = mapHeight
  const ctx = canvas.getContext('2d')!
  const size = 30
  const left = (mapWidth - layout.grid[0].length * size) / 2
  const top = 55
  const center = ([x, z]: Point): Point => [left + (x + .5) * size, top + (z + .5) * size]
  ctx.fillStyle = '#131b1d'
  ctx.fillRect(0, 0, mapWidth, mapHeight)
  ctx.font = '700 11px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#9eaeae'
  for (let x = 0; x < layout.grid[0].length; x++) ctx.fillText(String(x).padStart(2, '0'), center([x, 0])[0], 41)
  for (let z = 0; z < layout.grid.length; z++) ctx.fillText(String(z).padStart(2, '0'), left - 15, center([0, z])[1])
  layout.grid.forEach((row, z) => row.forEach((tile, x) => {
    const room = layout.rooms.findIndex(entry => entry.tiles.some(point => same(point, [x, z])))
    ctx.fillStyle = tile === 'WALL' ? '#263335' : room >= 0 ? colors[room] : '#34474a'
    ctx.fillRect(left + x * size, top + z * size, size, size)
    ctx.strokeStyle = tile === 'WALL' ? '#303d3f' : '#778b8d'
    ctx.lineWidth = tile === 'WALL' ? 0.5 : 0.8
    ctx.strokeRect(left + x * size + .5, top + z * size + .5, size - 1, size - 1)
  }))
  for (const door of layout.doors) {
    const [x, y] = center(door.position)
    const heldOpen = airflow?.openDoors.includes(door.id)
    ctx.fillStyle = heldOpen ? '#a3e8c4' : '#e8ac61'
    if (door.axis === 'x') {
      ctx.fillRect(x - 1, y - 14, 3, 7)
      ctx.fillRect(x - 1, y + 7, 3, 7)
    } else {
      ctx.fillRect(x - 14, y - 1, 6, 3)
      ctx.fillRect(x + 8, y - 1, 6, 3)
    }
    ctx.fillStyle = heldOpen ? '#a3e8c4' : '#f1cf99'
    ctx.fillText(door.id, x, y)
  }
  if (airflow) {
    const [x, y] = center(airflow.window.position)
    const [dx, dy] = directions[airflow.window.wall]
    const cx = x + 15 * dx
    const cy = y + 15 * dy
    ctx.fillStyle = airflow.windowOpen ? '#8aebf1' : '#93a6b6'
    ctx.fillRect(cx - (dx ? 2 : 10), cy - (dy ? 2 : 10), dx ? 4 : 20, dy ? 4 : 20)
    ctx.fillText('W1', x + 26 * dx, y + 26 * dy)
  }

  ctx.font = '800 17px system-ui'
  for (const room of layout.rooms) {
    const [x, y] = center(room.anchor)
    ctx.fillStyle = '#e4eeea'
    ctx.fillText(room.id, x, y)
  }
  for (const [id, point] of Object.entries(layout.exits)) {
    const [x, y] = center(point)
    ctx.fillStyle = '#b2e3b6'
    ctx.fillRect(x - 12, y - 12, 24, 24)
    ctx.fillStyle = '#162821'
    ctx.fillText(id.slice(-1), x, y)
  }
  if (agent) {
    const [x, y] = center(agent.position)
    const [dx, dy] = directions[agent.heading]
    ctx.fillStyle = '#101c20'
    ctx.strokeStyle = '#dbf9ff'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(x, y, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#8aebf1'
    ctx.beginPath()
    ctx.moveTo(x + dx * 8, y + dy * 8)
    ctx.lineTo(x - dx * 4 - dy * 4.5, y - dy * 4 + dx * 4.5)
    ctx.lineTo(x - dx * 4 + dy * 4.5, y - dy * 4 - dx * 4.5)
    ctx.closePath()
    ctx.fill()
  }

  ctx.textAlign = 'left'
  ctx.font = '700 13px monospace'
  const legend = [
    ['#354547', 'WALL'], ['#e8ac61', 'FIRE DOOR'], ['#b2e3b6', 'EXIT'],
    ...(airflow ? [['#8aebf1', 'WINDOW']] : []),
    ...(agent ? [['#8aebf1', 'YOU']] : []),
  ]
  legend.forEach(([color, title], index) => {
    const x = left + index * (airflow ? 112 : 142)
    ctx.fillStyle = color
    ctx.fillRect(x, 533, 10, 10)
    ctx.fillStyle = '#c2cecb'
    ctx.fillText(title, x + 17, 539)
  })
  ctx.textAlign = 'left'
  ctx.font = '700 12px monospace'
  ctx.fillStyle = '#adbfbc'
  ctx.fillText('N ↑', left, 18)
  ctx.textAlign = 'right'
  ctx.fillText('1 CELL = 2.3 m', mapWidth - left, 18)
}
