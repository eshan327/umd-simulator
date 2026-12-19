import type { Destination, Suite } from './roomPlan.ts'
import type { Hall, Room } from './interiorProgram.ts'
import { teachingFit } from './teachingFit.ts'
import { huddlePlan } from './huddle.ts'

type Footprint = [west: number, north: number, east: number, south: number]
export type Floor = {
  bridge: number
  wings: Footprint[]
  // Portals look west into the stairs and east into the lift.
  core?: [stairX: number, liftX: number, z: number]
  // Non-public volumes. Face letters mark corridor sides to dress with closed doors.
  blocks?: [...Footprint, face: 'N' | 'E' | 'S' | 'W' | 'NS' | 'EW'][]
  // Room number, centre X/Z, width along frontage, direction into room.
  // The chemistry labs face west off a north-south corridor, hence 'E'.
  rooms: [string, number, number, number, 1 | -1 | 'E' | 'W'][]
  // Theatres and classrooms use their door line rather than their centroid.
  teaching: [string, number, number, 1 | -1, number][]
}

export function mappedPlan(
  plate: Floor,
  code: string,
  floor: string,
  destinations: Destination[],
  slots: Room[],
  halls: (Hall | undefined)[],
) {
  const { wings, rooms, teaching, bridge } = plate
  const suites: Suite[] = rooms.map(([id, x, z, w, dir]) => {
    const room = destinations.find((r) => r.number === id)
    if (!room) throw Error(code + ' unmatched room ' + id)
    const d = (room.ft * 0.09290304) / w
    return {
      ...room,
      x,
      z,
      w,
      d,
      s: typeof dir === 'number' ? dir : -1,
      rotate: dir === 'E' ? 1 : dir === 'W' ? -1 : 0,
    }
  })
  const classrooms = teaching.map(([number, x, door, s, dimension]) => {
    const hall = halls.find((h) => h?.number === number)
    const room = slots.find((r) => r?.teaching?.number === number)?.teaching
    const seminar = slots.find((r) => r?.style === 'seminar' && r.title.split(' ')[0] === number)
    if (!hall && !room && !seminar) throw Error(code + ' missing class ' + number)
    const fit = room ? teachingFit(room, dimension, code) : undefined
    const w = hall ? (hall.inventoryFt2 * 0.09290304) / dimension : seminar ? dimension : fit!.w
    const d = hall ? dimension : seminar ? ((number === '2100' ? 529 : 647) * 0.09290304) / w : fit!.d
    return { number, hall, room, fit, seminar, x, z: door + (s * d) / 2, door, s, w, d }
  })
  const width = Math.max(...wings.flatMap((r) => [-r[0], r[2]]))
  const depth = Math.max(...wings.flatMap((r) => [-r[1], r[3]]))
  const huddles = code === 'ESJ' && floor === '1' ? huddlePlan() : []
  return {
    wings,
    bridge,
    width,
    depth,
    suites,
    classrooms,
    huddles,
    core: plate.core,
    blocks: plate.blocks ?? [],
  }
}
export type MappedPlan = ReturnType<typeof mappedPlan>
