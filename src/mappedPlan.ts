import type { Destination, Suite } from './roomPlan.ts'
import type { Hall, Room } from './interiorProgram.ts'
import { teachingFit } from './teachingFit.ts'
import { huddlePlan } from './huddle.ts'

type Footprint = [west: number, north: number, east: number, south: number]
export type Floor = {
  bridge: number
  // Entrance datum in local coordinates on floors with a different footprint.
  outsideOrigin?: [x: number, z: number]
  wings: Footprint[]
  // Doorway positions in entrance coordinates. Keep the stair first on either side of the landing.
  core?: [stairX: number, liftX: number, z: number]
  // +X or −X into the car. Stair and lift can be on separate landings
  // (Stamp), so the order of their X coordinates cannot establish facing.
  coreSign?: 1 | -1
  // Non-public volumes. Face letters mark corridor sides to dress with closed doors.
  blocks?: [...Footprint, face: 'N' | 'E' | 'S' | 'W' | 'NS' | 'EW'][]
  // Room number, centre X/Z, width along frontage, direction into room.
  // The chemistry labs face west off a north-south corridor, hence 'E'.
  rooms: [string, number, number, number, 1 | -1 | 'E' | 'W'][]
  // Theatres and classrooms use their door line rather than their centroid.
  // For E/W doors the along-wall coordinate is Z and the door line is X.
  teaching: [string, number, number, 1 | -1 | 'E' | 'W', number][]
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
  const classrooms = teaching.map(([number, along, door, direction, dimension]) => {
    const transverse = typeof direction !== 'number'
    const s = transverse ? (direction === 'W' ? -1 : 1) : direction
    const hall = halls.find((h) => h?.number === number)
    const room = slots.find((r) => r?.teaching?.number === number)?.teaching
    const seminar = slots.find((r) => r?.style === 'seminar' && r.title.split(' ')[0] === number)
    if (!hall && !room && !seminar) throw Error(code + ' missing class ' + number)
    const fit = room ? teachingFit(room, dimension, code) : undefined
    const w = hall ? (hall.inventoryFt2 * 0.09290304) / dimension : seminar ? dimension : fit!.w
    const d = hall ? dimension : seminar ? ((number === '2100' ? 529 : 647) * 0.09290304) / w : fit!.d
    const center = door + (s * d) / 2
    // Project to floor axes here so markers, slab cuts, windows and audits
    // all see ordinary campus-aligned rectangles.
    const bounds = transverse ? { x: center, z: along, w: d, d: w } : { x: along, z: center, w, d }
    return { number, hall, room, fit, seminar, ...bounds, door, s, transverse }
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
    outsideOrigin: plate.outsideOrigin,
    core: plate.core,
    // Direction into the car along X. Rotate both assemblies together, including the flights.
    coreSign: plate.coreSign ?? 1,
    blocks: plate.blocks ?? [],
  }
}
export type MappedPlan = ReturnType<typeof mappedPlan>
