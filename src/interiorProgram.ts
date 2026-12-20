import { destinations } from './roomPlan.ts'
import { libraryFloors } from './libraryPlan.ts'
import { esjFloors } from './esjPlan.ts'
import { stampFloors, stampRise } from './stampPlan.ts'
import { registeredFloors } from './registeredFloors.ts'
import { mappedPlan } from './mappedPlan.ts'
import { teachingRooms, type TeachingRoom } from './teachingRooms.ts'
import type { CampusBuilding } from './campus'

type RoomType = 'seminar' | 'auditorium' | 'lecture' | 'service'
export type Room = { title: string; style: RoomType; teaching?: TeachingRoom }
export type Wing = { name: string; color: number; wood: number; modern: boolean; subjects: string[] }
const faculties: Record<string, Wing> = {
  SSU: {
    name: 'Main entrance',
    color: 0x67547d,
    wood: 0xc5945d,
    modern: true,
    subjects: ['Southeast entrance', 'Main entrance'],
  },
  MCK: {
    name: 'University Libraries',
    color: 0x872d34,
    wood: 0xad7145,
    modern: false,
    subjects: ['Literature', 'The arts', 'Archives'],
  },
  ADM: {
    name: 'University administration',
    color: 0x5c2524,
    wood: 0x754126,
    modern: false,
    subjects: ['University history', 'Campus leadership', 'Visitor information'],
  },
  JMZ: {
    name: 'World languages',
    color: 0x194661,
    wood: 0xb3815c,
    modern: false,
    subjects: ['Spanish & Portuguese', 'Literature', 'Linguistics', 'World languages'],
  },
  HJP: {
    name: 'Global studies',
    color: 0x283f55,
    wood: 0xc69b6e,
    modern: true,
    subjects: ['Global crossroads', 'Language science', 'International education', 'Global classroom'],
  },
  ESJ: {
    name: 'Learning & Teaching Center',
    color: 0x932331,
    wood: 0xcc9f67,
    modern: true,
    subjects: ['Active learning', 'Teaching & learning', 'Collaboration'],
  },
  SYM: {
    name: 'Agriculture & natural resources',
    color: 0x354f34,
    wood: 0x9d724d,
    modern: false,
    subjects: ['Plant sciences', 'Agricultural economics', 'Natural resources', 'Agriculture'],
  },
  CHC: {
    name: 'Social sciences',
    color: 0x244659,
    wood: 0x855b44,
    modern: true,
    subjects: ['International development', 'Politics & society', 'Peace & conflict'],
  },
  KEY: {
    name: 'Arts & humanities',
    color: 0x732f27,
    wood: 0x896044,
    modern: false,
    subjects: ['History', 'Public humanities', 'Cultural studies', 'Arts & letters'],
  },
  WDS: {
    name: 'Anthropology',
    color: 0x71472d,
    wood: 0xb28563,
    modern: false,
    subjects: ['Archaeology', 'Anthropology', 'Material culture', 'Field methods'],
  },
  MMH: {
    name: 'Language & hearing',
    color: 0x3a435e,
    wood: 0x8c6953,
    modern: false,
    subjects: ['Speech sciences', 'Hearing science', 'Linguistics', 'Language development'],
  },
  TYD: {
    name: 'Behavioral & social sciences',
    color: 0x672b2e,
    wood: 0xa97b45,
    modern: true,
    subjects: ['Economics', 'Government & politics', 'Social science', 'Quantitative methods'],
  },
  LEE: {
    name: 'Student financial services',
    color: 0x1c4254,
    wood: 0xb3916d,
    modern: true,
    subjects: ['Student accounts', 'Graduate education', 'Student finance'],
  },
  MIT: {
    name: 'Enrollment services',
    color: 0x712333,
    wood: 0x8d5d3c,
    modern: true,
    subjects: ['Enrollment', 'Student financial aid', 'Registration', 'Admissions'],
  },
  TLF: {
    name: 'Humanities',
    color: 0x364a3e,
    wood: 0x8b5535,
    modern: false,
    subjects: ['Philosophy', 'Ethics', 'Ideas & society', 'The humanities'],
  },
  SKN: {
    name: 'Teaching & research',
    color: 0x554352,
    wood: 0xbd8651,
    modern: false,
    subjects: ['Language & culture', 'Classics', 'Humanities', 'Undergraduate studies'],
  },
}
function room(style: RoomType, title: string): Room {
  return { style, title }
}
const floors: Record<string, string> = {
  'MCK-1': 'Popular reading',
  'MCK-2': 'Terrapin Learning Commons',
  'MCK-3': 'Stacks  ·  A – F',
  'MCK-4': 'Research & education',
  'MCK-5': 'Stacks  ·  G – HN',
  'MCK-6': 'Stacks  ·  HQ – PQ 5999',
  'MCK-7': 'Stacks  ·  PQ 6000 – Z',
  'ESJ-B': 'TERP Classrooms',
  'ESJ-G': 'Learning commons',
  'ESJ-1': 'TERP classrooms',
  'ESJ-2': 'Teaching & learning',
  'ESJ-Loft': 'Academy Loft 2101',
  'WDS-M': 'Mezzanine landing',
  'TYD-5': 'Graduate offices',
  'SKN-4': 'Upper landing',
  'TYD-G': '0130 · Lecture hall',
}
export type Hall = {
  number: string
  capacity: number
  inventoryFt2: number
  rows: number
  seats: 'tablet' | 'table' | 'group' | 'round' | 'mobile'
  profile: 'flat' | 'tiered' | 'slope'
  color: number
}
type TeachingPlan = { west?: Hall; east?: Hall; hub?: Hall }
const space = (
  number: string,
  inventoryFt2: number,
  capacity: number,
  rows: number,
  seats: Hall['seats'],
  profile: Hall['profile'],
  color: number,
): Hall => ({ number, inventoryFt2, capacity, rows, seats, profile, color })
// UMD Facilities room inventories (110C lecture / 110B classroom). These are
// area constraints, not measured linear dimensions. The depths, bank arrangements,
// ceiling heights and furniture clearances are a reconstruction in metres.
const teachingPlans: Record<string, TeachingPlan> = {
  'TYD-G': { west: space('0130', 4051, 502, 18, 'tablet', 'slope', 0x828586) },
  'ESJ-G': {
    west: space('0202', 6410, 334, 14, 'group', 'tiered', 0x45444b),
    east: space('0224', 5176, 244, 13, 'group', 'tiered', 0x78212d),
  },
  'ESJ-1': {
    west: space('1202', 3712, 132, 5, 'round', 'flat', 0xabc772),
    east: space('1224', 3157, 156, 12, 'table', 'tiered', 0xaa2434),
  },
  'ESJ-2': {
    west: space('2204', 3566, 156, 10, 'group', 'tiered', 0x393c3e),
    east: space('2208', 3688, 161, 10, 'group', 'tiered', 0x393c3e),
  },
  'HJP-G': { west: space('0226', 3354, 258, 13, 'tablet', 'slope', 0xb72231) },
  'JMZ-G': { west: space('0220', 2328, 170, 10, 'table', 'slope', 0x364550) },
  'KEY-G': { west: space('0106', 2334, 240, 13, 'tablet', 'tiered', 0x93322d) },
  'SYM-G': { west: space('0200', 1245, 99, 9, 'tablet', 'flat', 0x435458) },
  'WDS-1': { west: space('1114', 688, 35, 5, 'mobile', 'flat', 0x665d61) },
  'TLF-1': { west: space('1101', 481, 32, 4, 'mobile', 'flat', 0x475342) },
  'SKN-G': { hub: space('0200', 3125, 280, 14, 'tablet', 'slope', 0x505562) },
  'MMH-1': { hub: space('1400', 2192, 193, 13, 'tablet', 'tiered', 0x444457) },
}
function createPlan(b: CampusBuilding, floor: string) {
  const { code } = b,
    theme = faculties[code] ?? faculties.KEY
  const entry = b.entryFloor === floor,
    index = Math.max(0, b.floors.indexOf(floor))
  const seed = Number.parseInt(b.id, 10) || code.charCodeAt(0)
  const subject = theme.subjects[index % theme.subjects.length]
  const halls: TeachingPlan | undefined = teachingPlans[code + '-' + floor]
  const loft = floor === 'Loft'
  const ceiling =
    code === 'SSU' ? (floor === 'G' ? stampRise - 0.3 : 3.25) :
    code === 'TYD' && floor === 'G'
      ? 3.2
      : code === 'ESJ' && !loft
        ? floor === 'G'
          ? 4.475
          : 4.025
        : loft
          ? 4.5
          : code === 'MCK'
            ? floor === '1'
              ? 3.24
              : 2.97
            : theme.modern
              ? 3.96
              : 3.55
  let name = floors[code + '-' + floor] ?? (entry ? theme.name : subject)
  const slots: Room[] = []
  if (halls?.west) slots.push(room('auditorium', code === 'TYD' ? 'Lecture hall' : halls.west.number))
  if (halls?.east) slots.push(room('auditorium', halls.east.number))
  if (halls?.hub) name = halls.hub.number + '  ·  Lecture hall'
  if (code === 'CHC' && floor === '2') slots.push(room('seminar', '2113 · Conference room'))
  if (code === 'TLF' && floor === '2') slots.push(room('seminar', '2100'))
  for (const teaching of teachingRooms(code, floor))
    slots.push({ title: teaching.number, style: 'lecture', teaching })
  if (code === 'ESJ' && floor === '1') slots.push(room('seminar', 'Huddle rooms'))
  const plate =
    code === 'SSU' ? stampFloors[floor] : code === 'MCK'
      ? libraryFloors[floor]
      : code === 'ESJ'
        ? esjFloors[floor]
        : registeredFloors[code + '-' + floor]
  if (!plate) throw new Error('Missing floor plan for ' + code + ' ' + floor)
  const mapped = mappedPlan(plate, code, floor, destinations(code, floor), slots, [
    halls?.west,
    halls?.east,
    halls?.hub,
  ])
  const { width: halfWidth, depth: halfDepth, bridge } = mapped
  const rooms = slots.slice()
  for (const suite of mapped.suites) rooms.push(room('service', suite.title))
  const aisle = code === 'SSU' ? 3.12 : halls?.hub
    ? mapped.classrooms.find((r) => r.hall === halls.hub)!.w / 2
    : loft
      ? 4.56
      : code === 'MCK'
        ? 6.26
        : theme.modern
          ? 5.91
          : 5.44
  const cross = loft ? 2.61 : code === 'MCK' ? 3.64 : 3.12
  const spawn = {
    x: 0,
    z: bridge - 3.16,
    yaw: 0,
    pitch: loft || halfDepth < 12.01 ? -0.01 : -0.08,
  }
  return {
    frame: { aisle, cross, halfWidth, halfDepth, bridge, spawn },
    mapped,
    halls,
    theme,
    entry,
    index,
    seed,
    loft,
    ceiling,
    rooms,
    slots,
    name,
  }
}
// Floor geometry is immutable. Stair and wayfinding queries reuse the same plan.
const cache = new Map<string, ReturnType<typeof createPlan>>()
export function program(b: CampusBuilding, floor: string) {
  const key = b.code + '-' + floor
  let p = cache.get(key)
  if (!p) {
    p = createPlan(b, floor)
    cache.set(key, p)
  }
  return p
}
