import { planSpaces } from './roomPlan.ts'
import { teachingRooms, type TeachingRoom } from './teachingRooms.ts'
import type { CampusBuilding } from './campus'

type RoomType = 'seminar' | 'auditorium' | 'lecture' | 'service'
export type Room = { title: string; style: RoomType; teaching?: TeachingRoom }
export type Wing = { name: string; color: number; wood: number; modern: boolean; subjects: string[] }
const faculties: Record<string, Wing> = {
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
type TeachingPlan = { west?: Hall; east?: Hall; hub?: Hall; width: number; depth: number }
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
export function roomSpan(hall: Hall, depth: number) {
  return (hall.inventoryFt2 * 0.09290304) / depth
}
const teachingPlans: Record<string, TeachingPlan> = {
  'TYD-G': { west: space('0130', 4051, 502, 18, 'tablet', 'slope', 0x828586), width: 0, depth: 20.2 },
  'ESJ-G': {
    west: space('0202', 6410, 334, 14, 'group', 'tiered', 0x45444b),
    east: space('0224', 5176, 244, 13, 'group', 'tiered', 0x78212d),
    width: 0,
    depth: 24.34,
  },
  'ESJ-1': {
    west: space('1202', 3712, 132, 5, 'round', 'flat', 0xabc772),
    east: space('1224', 3157, 156, 12, 'table', 'tiered', 0xaa2434),
    width: 0,
    depth: 18.8,
  },
  'ESJ-2': {
    west: space('2204', 3566, 156, 10, 'group', 'tiered', 0x393c3e),
    east: space('2208', 3688, 161, 10, 'group', 'tiered', 0x393c3e),
    width: 0,
    depth: 18.8,
  },
  'HJP-G': { west: space('0226', 3354, 258, 13, 'tablet', 'slope', 0xb72231), width: 0, depth: 17.6 },
  'JMZ-G': { west: space('0220', 2328, 170, 10, 'table', 'slope', 0x364550), width: 0, depth: 15.65 },
  'KEY-G': { west: space('0106', 2334, 240, 13, 'tablet', 'tiered', 0x93322d), width: 0, depth: 15 },
  'SYM-G': { west: space('0200', 1245, 99, 9, 'tablet', 'flat', 0x435458), width: 0, depth: 10.86 },
  'WDS-1': { west: space('1114', 688, 35, 5, 'mobile', 'flat', 0x665d61), width: 0, depth: 8.67 },
  'TLF-1': { west: space('1101', 481, 32, 4, 'mobile', 'flat', 0x475342), width: 0, depth: 7.26 },
  'SKN-G': { hub: space('0200', 3125, 280, 14, 'tablet', 'slope', 0x505562), width: 10.34, depth: 17.32 },
  'MMH-1': { hub: space('1400', 2192, 193, 13, 'tablet', 'tiered', 0x444457), width: 12.91, depth: 15 },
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
  const large = code === 'MCK' || code === 'ESJ' || code === 'HJP' || code === 'TYD'
  const upperTydings = code === 'TYD' && (floor === '4' || floor === '5')
  const court = code === 'SYM' || (code === 'TYD' && !upperTydings),
    twinWings = code === 'JMZ' || court,
    elbow = code === 'HJP' || code === 'TLF'
  let columns =
    upperTydings || (elbow && floor === '4')
      ? 1
      : ['ADM', 'CHC', 'LEE', 'MIT'].includes(code)
        ? 3
        : (large || (code === 'WDS' && !halls) || (code === 'SKN' && floor !== '4')) && !loft
          ? 2
          : 1
  let roomWidth = twinWings
    ? 12.92
    : code === 'ADM'
      ? 9.97
      : loft
        ? 8.25
        : code === 'MCK'
          ? 12.8
          : columns === 2
            ? 10.3
            : 9.4 + (seed % 5)
  let depth = twinWings
    ? 16.65
    : code === 'ADM'
      ? 8.11
      : loft
        ? 7.5
        : code === 'MCK'
          ? 16.4
          : 8.7 + ((seed * 11) % 6)
  const ceiling =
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
  const slots: (Room | undefined)[] = []
  if (code === 'MCK') depth = ['2', '5'].includes(floor) ? 16.4 : 27
  if (loft) depth = 12.22
  if (code === 'WDS') {
    roomWidth = 10.82
    depth = floor === 'M' ? 6.88 : 7.36
  }
  if (upperTydings) {
    roomWidth = 12.742
    depth = 10.63
  }
  if (code === 'SKN' && floor !== 'G') {
    roomWidth = 9.23
    depth = floor === '4' ? 7.19 : 8.29
  }
  if (code === 'LEE' || code === 'MIT') {
    roomWidth = code === 'LEE' ? 10.62 : 9.205
    depth = code === 'LEE' ? 8.59 : 8.13
  }
  if (code === 'TLF') {
    roomWidth = 13.1
    depth = 12.435
  } else if (elbow) {
    roomWidth = floor === '4' ? 9.85 : 12.36
    depth = floor === '4' ? 8.46 : floor === 'G' ? 16.74 : 13.78
  }
  if (code === 'CHC') {
    roomWidth = 8.934
    depth = 7.21
  }
  if (code === 'ESJ' && !loft) {
    depth = 13.62
    roomWidth = 13.59
  }
  if (halls) {
    roomWidth = halls.west ? roomSpan(halls.west, halls.depth) / columns : halls.width
    depth = halls.depth
    if (halls.west) slots.push(room('auditorium', code === 'TYD' ? 'Lecture hall' : halls.west.number))
    if (halls.east) slots.push(room('auditorium', halls.east.number))
    if (halls.hub) name = halls.hub.number + '  ·  Lecture hall'
  }
  if (code === 'CHC' && floor === '2') slots[0] = room('seminar', '2113 · Conference room')
  if (code === 'TLF' && floor === '2') slots[0] = room('seminar', '2100')
  const classes = teachingRooms(code, floor)
  if (classes.length) {
    const fixed = Number(!!halls?.west) + Number(!!halls?.east)
    const bays = (elbow ? 3 : 4) - fixed
    columns = Math.max(columns, Math.ceil(classes.length / bays))
    // Keep the main auditoria at inventory area even when subdividing
    // the opposite wing. Preserve the connector and courtyard alignments.
    if (code === 'KEY') roomWidth = 7.72
    if (code === 'JMZ') {
      roomWidth = columns === 3 ? 8.24 : 9.34
      if (!halls) depth = floor === '1' ? 9.25 : 10.56
    }
    if (code === 'TYD' && !halls) {
      roomWidth = 10.85
      depth = 12.31
    }
    if (code === 'MMH' && !halls) {
      roomWidth = 11.18
      depth = 13.11
    }
    if (code === 'ESJ' && floor === '1') roomWidth = 11.1
    if (code === 'ESJ' && floor === '2') {
      columns = 1
      roomWidth = roomSpan(halls!.east!, depth)
    }
    // Allow for larger inventory areas without shrinking seats or changing
    // the principal hall spans. Only the outer wall of the side wing moves.
    const required = Math.max(...classes.map((t) => (t.inventoryFt2 ?? 0) * 0.09290304))
    if (required > roomWidth * depth) roomWidth = required / depth
    if (entry && columns * bays > classes.length && !halls?.west) slots.push(undefined)
    for (const teaching of classes) slots.push({ title: teaching.number, style: 'lecture', teaching })
    if (code === 'ESJ' && floor === '1') slots.push(room('seminar', 'Huddle rooms'))
  }
  const plan = planSpaces(code, floor, depth, columns, roomWidth, elbow, halls?.west, halls?.east, slots)
  const rooms = slots.filter((r): r is Room => !!r)
  for (const suite of plan.suites) rooms.push(room('service', suite.title))
  // The wall line includes the fitted suites beyond the regular teaching bays.
  // Keep the playable landing and reference cameras in the same coordinate frame.
  const aisle = halls?.hub
    ? roomSpan(halls.hub, depth) / 2
    : loft
      ? 4.56
      : code === 'MCK'
        ? 6.26
        : theme.modern
          ? 5.91
          : 5.44
  const cross = loft ? 2.61 : code === 'MCK' ? 3.64 : 3.12
  const flank = twinWings ? 3.22 : 0
  const halfWidth = aisle + plan.extent + flank
  const halfDepth = cross + depth
  const bridge = twinWings && !court ? cross + 6.16 : halfDepth
  const spawn = {
    x: 0,
    z: bridge - 3.16,
    yaw: 0,
    pitch: twinWings || loft || halfDepth < 12.01 ? -0.01 : -0.08,
  }
  return {
    frame: { aisle, cross, flank, halfWidth, halfDepth, bridge, spawn },
    halls,
    theme,
    entry,
    index,
    seed,
    loft,
    columns,
    roomWidth,
    depth,
    ceiling,
    rooms,
    slots,
    plan,
    name,
    twinWings,
    court,
    elbow,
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
