import type { Interior } from './interiors'
import type { CampusBuilding } from './campus'
import { program } from './interiorProgram.ts'

// Detached previews and the offline mixer can supply a room without a district.
export type AudioRoom = Interior & { building?: CampusBuilding; floor?: string }
export type Response = 'outside' | 'lift' | 'corridor' | 'lecture' | 'study' | 'room' | 'washroom'
export type Surface = 'tile' | 'carpet' | 'hard'
type Zone = { response: Response; surface: Surface }
const outside: Zone = { response: 'outside', surface: 'hard' }
const corridor: Zone = { response: 'corridor', surface: 'tile' }
const quiet: Zone = { response: 'study', surface: 'carpet' }
const cache = new WeakMap<AudioRoom, Map<string, Zone>>()

// Match fitSuites, teachingRows and interiorTheatre. A carpeted auditorium
// can still have a long reflection tail, so keep finish separate from response.
function describe(room: AudioRoom, name: string): Zone {
  const { building: b, floor } = room
  const code = b?.code
  if (/covered portico|outdoors|terrace/i.test(name)) return outside
  if (/elevator|lift/i.test(name)) return { response: 'lift', surface: 'tile' }
  if (b?.floors && floor) {
    const { mapped, slots, halls } = program(b, floor)
    const suite = mapped.suites.find((r) => r.title === name)
    if (suite) {
      const { number, use, lib } = suite
      if (use.startsWith('030')) return { response: 'washroom', surface: 'tile' }
      if (code === 'ESJ' && number === '2101') return { response: 'room', surface: 'hard' }
      if (lib || /^(31|41|42|43|530|650)/.test(use)) return quiet
      return { response: use === '110C' ? 'lecture' : 'room', surface: 'carpet' }
    }
    const slot = slots.find((r) => r?.title === name)
    const teaching = slot?.teaching
    if (teaching) {
      const { style, number } = teaching
      const carpet =
        code === 'ESJ' ||
        code === 'HJP' ||
        (code === 'TLF' && number.startsWith('0')) ||
        (code === 'TYD' && (number === '1101' || number === '1102')) ||
        ['round', 'media', 'eyeTable', 'tieredTablet'].includes(style) ||
        (style === 'eyeTablet' &&
          code !== 'TYD' &&
          number !== '2207' &&
          !(code === 'MMH' && number === '1304'))
      return { response: 'room', surface: carpet ? 'carpet' : 'tile' }
    }
    if (halls)
      for (const hall of [halls.west, halls.east, halls.hub]) {
        if (
          hall &&
          (name === hall.number ||
            name.startsWith(hall.number + ' ') ||
            (code === 'TYD' && name === 'Lecture hall'))
        )
          return { response: 'lecture', surface: hall.seats === 'mobile' ? 'tile' : 'carpet' }
      }
    if (slot?.style === 'seminar') return { response: 'room', surface: 'carpet' }
    if (name === b.name) return corridor
  }
  if (/restroom|washroom|lactation/i.test(name)) return { response: 'washroom', surface: 'tile' }
  if (/lecture|auditorium|theatre|theater|^B?\d{4}[A-Z]?$/i.test(name))
    return { response: 'lecture', surface: 'hard' }
  if (
    /stair|landing|corridor|lobby|\bhall\b|concourse|atrium|wing|connector|gallery|commons|entrance|^floor /i.test(
      name,
    )
  )
    return corridor
  if (
    /quiet|reading|study|silent|stack|carrel|periodical|book|folio|archive|office|lounge|graduate/i.test(
      name,
    ) ||
    (code === 'MCK' && !/café|service/i.test(name))
  )
    return quiet
  return { response: 'room', surface: 'hard' }
}
export function acoustics(room: AudioRoom | null, name: string): Zone {
  if (!room) return outside
  let zones = cache.get(room)
  if (!zones) {
    zones = new Map()
    cache.set(room, zones)
  }
  let zone = zones.get(name)
  if (!zone) {
    zone = describe(room, name)
    zones.set(name, zone)
  }
  return zone
}

// Use the rectangle from interiors.ts, just inside the sill of an entrance floor.
export function footing(room: AudioRoom, x: number, z: number, zone: Zone): Surface {
  const { building: b, floor } = room
  const depth = room.bridge - z - 0.064
  if (!b?.floors || !floor || depth < 0 || depth > 1.83 || Math.abs(x) > 1.545 || zone.response === 'outside')
    return zone.surface
  const { entry, loft, seed } = program(b, floor)
  const commons = b.code === 'ESJ',
    library = b.code === 'MCK'
  if (!entry && !loft && !(commons && floor === 'G')) return zone.surface
  const w = commons ? 3.09 : library ? 2.76 : 2.2 + (seed % 4) * 0.19
  const d = commons ? 1.83 : 0.88 + (seed % 3) * 0.18
  return Math.abs(x) <= w / 2 && depth <= d ? 'carpet' : zone.surface
}
