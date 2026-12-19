import type { CampusBuilding } from './campus.ts'
import { program } from './interiorProgram.ts'

// The stair mesh, collision checks, landings, lift and camera all use these
// same spans. The separate Academy Loft has no stair or elevator connection.
function flight(h: number) {
  const count = Math.ceil(h / 0.344)
  return { h, count, run: count * 0.292, rise: h / (count * 2) }
}

function layout(b: CampusBuilding) {
  const floors = b.floors.filter((f) => f !== 'Loft')
  const heights = new Map<string, number>()
  let y = 0
  const flights = floors.map((f) => {
    heights.set(f, y)
    const span = flight(program(b, f).ceiling + 0.3)
    y += span.h
    return span
  })
  const base = heights.get(b.entryFloor)!
  for (const f of floors) heights.set(f, heights.get(f)! - base)
  return { floors, heights, flights }
}

const cache = new WeakMap<CampusBuilding, ReturnType<typeof layout>>()
export function floorLayout(b: CampusBuilding) {
  let result = cache.get(b)
  if (!result) {
    result = layout(b)
    cache.set(b, result)
  }
  return result
}

export function floorHeight(b: CampusBuilding, floor: string) {
  return floorLayout(b).heights.get(floor === 'Loft' ? '2' : floor)!
}

export function between(r: { building: CampusBuilding; floor: string }, direction: number) {
  if (direction !== 1 && direction !== -1) return
  const { floors, flights } = floorLayout(r.building)
  const i = floors.indexOf(r.floor)
  const floor = floors[i + direction]
  if (i < 0 || !floor) return
  const { h, run } = flights[direction > 0 ? i : i - 1]
  return { floor, h, run }
}

// Distance grows into the stairwell. Both halves share the same pitch
// so changing direction retraces every tread.
export const landing = 1.36
export function progressAt(depth: number, side: number, dir: number, run: number) {
  const phase = Math.max(0, Math.min(1, (depth - landing) / run)) * 0.5
  return side * dir > 0 ? phase : 1 - phase
}
