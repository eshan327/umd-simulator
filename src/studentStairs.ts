import type { CampusBuilding } from './campus'
import type { Interior, Motion } from './studentMotion'
import type { Student, Stop } from './studentLife'
import { program } from './interiorProgram.ts'

// Work in the same local frame as the stair enclosure. A route is sampled
// independently of which of its landings is loaded or currently being drawn.
const heights = new Map<string, number[]>()
function levels(b: CampusBuilding) {
  let h = heights.get(b.code)
  if (!h) {
    h = [0]
    for (const f of b.floors) h.push(h.at(-1)! + program(b, f).ceiling + 0.3)
    heights.set(b.code, h)
  }
  return h
}
const landing = 1.36,
  halfTurn = 0.69,
  start = 0.28
export function stepFlight(
  person: Student,
  room: Interior,
  stop: Stop,
  t: number,
  sign: number,
): Motion | undefined {
  const b = room.building,
    floors = b.floors
  const current = floors.indexOf(room.floor),
    from = floors.indexOf(b.entryFloor),
    to = floors.indexOf(stop.floor)
  const direction = Math.sign(to - from),
    index = Math.min(Math.abs(to - from) - 1, Math.floor(t))
  const floor = from + index * direction
  const hs = levels(b)
  const h = Math.abs(hs[floor + direction] - hs[floor])
  const count = Math.ceil(h / 0.344),
    run = count * 0.292
  const half = landing + run - start
  const length = half * 2 + Math.PI * halfTurn
  const d = (t - index) * length
  let side = halfTurn * direction,
    depth = start,
    progress = 0,
    angle = -Math.PI / 2
  if (d < half) {
    depth += d
    side *= Math.min(1, d / (landing - start))
    progress = Math.max(0, Math.ceil((depth - landing) / 0.292)) / (count * 2)
  } else if (d < length - half) {
    const theta = (d - half) / halfTurn
    depth += half + halfTurn * Math.sin(theta)
    side *= Math.cos(theta)
    progress = 0.5
    angle += direction * theta
  } else {
    depth += length - d
    side *= -Math.min(1, (length - d) / (landing - start))
    progress = 1 - Math.max(0, Math.ceil((depth - landing) / 0.292)) / (count * 2)
    angle = Math.PI / 2
  }
  const y = hs[floor] - hs[current] + h * direction * progress
  // All flights are present in the same stairwell. The floor slabs occlude
  // the rest, so only draw a flight above and below the active level.
  if (Math.abs(y) > h + 0.4) return
  return {
    person,
    x: -(room.aisle ?? 4) + 1.82 - depth,
    z: (room.zCore ?? 0) - side,
    y,
    yaw: angle + (sign < 0 ? Math.PI : 0),
    gait: (index * length + d) * sign,
    inStairs: true,
    transfer: 'stairs',
    activity: sign > 0 ? 'walking' : 'leaving class',
    course: stop.course,
    destination: sign > 0 ? b.name + ' · ' + stop.floor : 'McKeldin Mall',
  }
}
