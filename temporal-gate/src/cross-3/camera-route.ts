import { Vector3 } from 'three'
import { rooms } from './facility'
import type { CrossSnapshot, RoomId } from './simulator'

type Point = [number, number, number]
const low = -1.88
const hallZ = .65
const startA: Point = [0, 4.58, 13.8]
const fromA: Point[] = [
  startA, [-5.28, 4.58, 14.1], [-5.28, 4.58, 13.04], [-5.28, low, 5.61],
  [-5.28, low, 4.25], [0, low, 4.25], [0, low, 2], [0, low, hallZ],
]

function location(id: RoomId) {
  return rooms.find(room => room.id === id)!
}

function gateFloor(id: RoomId): Point {
  const r = location(id)
  return [r.x, .56, r.z]
}

function corridor(id: RoomId): Point[] {
  const room = location(id)
  const branch: Point[] = [[room.x, low, hallZ]]
  if (id === 'R2') branch.push([0, low, -3.45], [2.65, low, -3.45], [2.65, low, -6.18], [0, low, -6.18])
  branch.push([room.x, low, room.z + 3.35], [room.x, .5, room.z + .34], gateFloor(id))
  return branch
}

function inside(id: RoomId): Point[] {
  const room = location(id)
  return [gateFloor(id), [room.x, .50, room.z - .80], [room.x + 2.10, .50, room.z - .80],
    [room.x + 2.10, .50, room.z - 2.74], [room.x + .26, .50, room.z - 2.74],
    [room.x + .26, .50, room.z - 5.50]]
}

function sample(points: Point[], progress: number) {
  const vertices = points.map(p => new Vector3(...p))
  const lengths = vertices.slice(1).map((v, i) => v.distanceTo(vertices[i]))
  const distance = lengths.reduce((a, b) => a + b, 0)
  function at(d: number) {
    for (let i = 0; i < lengths.length; i++) {
      if (lengths[i] > 0 && d <= lengths[i]) return vertices[i].clone().lerp(vertices[i + 1], d / lengths[i])
      d -= lengths[i]
    }
    return vertices.at(-1)!.clone()
  }
  const along = Math.max(0, Math.min(1, progress)) * distance
  const foot = at(along)
  const following = at(Math.min(distance, along + .58)).sub(at(Math.max(0, along - .40)))
  return { foot, following }
}

export function replayPose(snapshot: CrossSnapshot) {
  const move = snapshot.move
  if (!move) {
    if (snapshot.anchor === 'A') return { foot: new Vector3(...startA), at: new Vector3(0, 6.34, 13.8),
      look: new Vector3(0, 4.06, -11.4), horizontalFov: 78 }
    const room = location(snapshot.anchor)
    return { foot: new Vector3(...inside(snapshot.anchor).at(-1)!),
      at: new Vector3(room.x + .26, 2.15, room.z - 5.50),
      look: new Vector3(room.x - .44, 2.13, room.z - 1.35), horizontalFov: 86 }
  }
  const current = snapshot.timeMs
  const from = move.from
  const startCrossing = move.outMs ?? move.startMs
  const ingress = corridor(move.to)
  let position: ReturnType<typeof sample>
  if (move.outMs !== null && from !== 'A' && current < move.outMs) {
    position = sample(inside(from).reverse(), (current - move.startMs) / (move.outMs - move.startMs))
  } else if (current < move.inMs) {
    const path = from === 'A' ? [...fromA, ...ingress] : [...corridor(from).reverse(), ...ingress]
    position = sample(path, (current - startCrossing) / (move.inMs - startCrossing))
    if (from === 'A') {
      const blend = Math.max(0, 1 - (current - move.startMs) / 420)
      position.following.normalize().lerp(new Vector3(0, -.085, -1), blend)
    }
  } else {
    position = sample(inside(move.to), (current - move.inMs) / (move.arriveMs - move.inMs))
  }
  const { foot, following } = position
  const at = foot.clone().add(new Vector3(0, 1.65, 0))
  const look = at.clone().add(following.normalize())
  return { foot, at, look, horizontalFov: 78 }
}
