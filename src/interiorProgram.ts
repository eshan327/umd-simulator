import { teachingRooms, type TeachingRoom } from './teachingRooms.ts'
import type { CampusBuilding } from './campus'

// The public floor guides identify programs and the principal destinations.
// These are interpretive room groupings, not construction drawings.
export type RoomType =
  | 'lounge'
  | 'stack'
  | 'reading'
  | 'seminar'
  | 'cafe'
  | 'computer'
  | 'gallery'
  | 'maps'
  | 'portico'
  | 'studio'
  | 'auditorium'
  | 'lecture'
  | 'lab'
  | 'service'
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
const quiet = room('reading', 'Quiet study'),
  group = room('seminar', 'Group study'),
  comp = room('computer', 'Computer commons'),
  lounge = room('lounge', 'Study lounge')
const library: Record<string, [string, Room[]]> = {
  '1': [
    'Popular reading',
    [
      room('computer', 'Public computers'),
      room('cafe', 'FootNotes Café'),
      room('studio', '1100A · One Button Studio'),
      room('stack', 'Current periodicals'),
      room('reading', 'Quiet study'),
      room('lounge', 'North lounge'),
      room('stack', 'Microforms'),
      room('stack', 'Newspapers'),
    ],
  ],
  '2': [
    'Terrapin Learning Commons',
    [
      room('computer', 'TLC computers'),
      room('portico', 'Portico Room'),
      group,
      room('studio', 'Creative technology'),
      room('studio', 'Memory Lab'),
      room('seminar', 'TLC project space'),
      room('service', 'Equipment loan'),
      lounge,
    ],
  ],
  '3': [
    'Stacks  ·  A – F',
    [
      room('stack', 'A – B  ·  Stacks'),
      room('stack', 'BT – DE  ·  Stacks'),
      room('stack', 'DF – E  ·  Stacks'),
      room('stack', 'E – F  ·  Stacks'),
      room('stack', 'Folio'),
      lounge,
      room('stack', 'Periodicals  ·  A – G'),
      room('reading', 'Quiet carrels'),
    ],
  ],
  '4': [
    'Research & education',
    [
      room('reading', 'Reading Room'),
      room('seminar', 'Undergraduate Writing Center'),
      room('maps', 'Map Collection'),
      room('stack', 'Government information'),
      room('stack', 'Reference books'),
      room('reading', 'Silent study'),
      room('maps', 'Atlas collection'),
      room('seminar', 'Research education'),
    ],
  ],
  '5': [
    'Stacks  ·  G – HN',
    [
      room('stack', 'G – HD  ·  Stacks'),
      room('seminar', 'Graduate Writing Center'),
      room('stack', 'HD – HN  ·  Stacks'),
      room('stack', 'Folio'),
      room('stack', 'G – GV'),
      room('stack', 'H – HC'),
      room('stack', 'HE – HN'),
      quiet,
    ],
  ],
  '6': [
    'Stacks  ·  HQ – PQ 5999',
    [
      room('computer', 'GIS & data'),
      room('stack', 'HQ – K  ·  Stacks'),
      room('stack', 'L – P  ·  Stacks'),
      room('stack', 'P – PQ 5999'),
      room('reading', 'Quiet carrels'),
      room('stack', 'Folio'),
      room('stack', 'Periodicals  ·  H – PQ'),
      quiet,
    ],
  ],
  '7': [
    'Stacks  ·  PQ 6000 – Z',
    [
      lounge,
      room('stack', 'PQ 6000 – PS'),
      room('stack', 'PT – T  ·  Stacks'),
      room('stack', 'T – ZA  ·  Stacks'),
      room('reading', 'Quiet carrels'),
      room('stack', 'Folio'),
      room('stack', 'Periodicals  ·  PQ – ZA'),
      quiet,
    ],
  ],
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
export function program(b: CampusBuilding, floor: string) {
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
  let name = entry ? theme.name : subject
  let rooms: Room[]
  if (code === 'MCK') [name, rooms] = library[floor] ?? library['1']
  else if (code === 'ESJ') {
    ;[name, rooms] = (
      {
        B: [
          'TERP Classrooms',
          [
            room('lecture', 'B0320'),
            room('lecture', 'B0322'),
            room('seminar', 'B0324'),
            lounge,
            room('computer', 'Media share'),
            group,
            quiet,
            room('studio', 'Team worktables'),
          ],
        ],
        G: [
          'Learning commons',
          [
            room('lecture', '0202'),
            room('lecture', '0224'),
            room('seminar', '0215'),
            room('cafe', 'Café seating'),
            room('studio', '0105A · One Button Studio'),
            room('studio', '0201 · Instructional Development Studio'),
            room('computer', 'Media share'),
            group,
          ],
        ],
        '1': [
          'TERP classrooms',
          [
            room('lecture', '1202'),
            room('lecture', '1224'),
            room('seminar', 'Huddle rooms'),
            room('reading', '1311 · Chemistry study'),
            lounge,
            quiet,
            group,
            room('computer', 'Media share'),
            room('gallery', 'Student work'),
          ],
        ],
        '2': [
          'Teaching & learning',
          [
            lounge,
            room('studio', 'Teaching commons'),
            room('gallery', 'Science gallery'),
            room('seminar', 'Project discussion'),
            quiet,
            comp,
            group,
            room('studio', 'Design tables'),
          ],
        ],
        Loft: [
          'Academy Loft 2101',
          [
            room('studio', 'Prototyping'),
            room('studio', 'Design studio'),
            room('seminar', 'Project tables'),
            room('gallery', 'Idea gallery'),
          ],
        ],
      } as Record<string, [string, Room[]]>
    )[floor] ?? ['Study spaces', [lounge, group, quiet, comp]]
  } else if (code === 'JMZ') {
    ;[name, rooms] = (
      {
        G: ['Lecture halls', [room('auditorium', 'Lecture hall'), room('lecture', 'Classroom'), group, comp]],
        '1': [
          'World languages',
          [
            room('studio', 'Language studio'),
            room('seminar', 'Discussion room'),
            lounge,
            room('lecture', 'Languages classroom'),
          ],
        ],
        '2': [
          'Language & culture',
          [
            room('computer', 'Listening stations'),
            room('lecture', 'Language classroom'),
            group,
            room('reading', 'World literature'),
          ],
        ],
        '3': [
          'Literature',
          [
            room('reading', 'Reading area'),
            room('seminar', 'Seminar room'),
            room('lounge', 'Study area'),
            room('studio', 'Student projects'),
          ],
        ],
        '4': [
          'World languages',
          [
            room('seminar', 'Colloquium room'),
            room('reading', 'Window study'),
            lounge,
            room('gallery', 'Student work'),
          ],
        ],
      } as Record<string, [string, Room[]]>
    )[floor] ?? [subject, [quiet, group, lounge, comp]]
  } else if (['ADM', 'LEE', 'MIT'].includes(code)) {
    rooms = [
      room('lounge', 'Waiting area'),
      room('service', subject),
      room('gallery', code === 'ADM' ? 'Campus history' : 'Student resources'),
      room('lounge', 'Visitor seating'),
    ]
    if (!entry)
      rooms = [
        room('gallery', subject),
        lounge,
        room('service', 'Information'),
        room('reading', 'Visitor resources'),
      ]
    if (code === 'ADM')
      rooms.push(
        room('gallery', 'Maryland history'),
        room('service', 'Information desk'),
        room('lounge', 'Reception'),
        room('gallery', 'Campus buildings'),
        room('reading', 'Visitor information'),
        room('lounge', 'Waiting lounge'),
        room('seminar', 'Meeting room'),
        room('gallery', 'University traditions'),
      )
  } else {
    const special: Record<string, Room> = {
      HJP: room('lounge', 'Global Commons'),
      SYM: room('gallery', 'Plant collection'),
      WDS: room('gallery', 'Material culture'),
      KEY: room('gallery', 'History gallery'),
      JMZ: room('studio', 'Language studio'),
      MMH: room('lounge', 'Atrium'),
      TYD: room('lounge', 'First floor lounge'),
      CHC: room('maps', 'World atlas'),
      TLF: room('reading', 'Philosophy reading'),
      SKN: room('studio', 'Project studio'),
    }
    const options = [
      room('lecture', subject),
      room('seminar', subject),
      room('studio', subject),
      room('computer', subject),
    ]
    const next = (index + seed) % 4
    rooms = [
      entry ? (special[code] ?? lounge) : options[next],
      entry ? options[next] : lounge,
      next % 2 ? room('lecture', 'Lecture room') : quiet,
      next % 2 ? comp : room('seminar', 'Discussion room'),
      group,
      room('gallery', 'Student work'),
      comp,
      room('studio', 'Collaborative study'),
    ]
  }
  if (code === 'WDS') {
    roomWidth = 10.82
    depth = floor === 'M' ? 6.88 : 7.36
    if (floor === 'M') name = 'Mezzanine'
  }
  if (upperTydings) {
    roomWidth = 12.742
    depth = 10.63
  }
  if (code === 'TYD' && floor === 'G') {
    name = '0130 · Lecture hall'
    // The ground-floor quiet study bay retains reading tables outside the studio.
    rooms = rooms.map((r) => (r === quiet ? room('studio', '0103 · One Button Studio') : r))
  }
  if (code === 'SKN' && floor !== 'G') {
    roomWidth = 9.23
    depth = floor === '4' ? 7.19 : 8.29
  }
  if (code === 'LEE' || code === 'MIT') {
    roomWidth = code === 'LEE' ? 10.62 : 9.205
    depth = code === 'LEE' ? 8.59 : 8.13
    rooms.push(
      room('service', 'Student information'),
      room('gallery', 'Campus resources'),
      lounge,
      room('reading', 'Consultation'),
      room('lounge', 'Waiting area'),
      group,
      room('reading', 'Student resources'),
      room('gallery', 'Campus life'),
    )
  }
  if (code === 'TLF') {
    roomWidth = 13.1
    depth = 12.435
    rooms = rooms.slice(0, 3 * columns)
  } else if (elbow) {
    roomWidth = floor === '4' ? 9.85 : 12.36
    depth = floor === '4' ? 8.46 : floor === 'G' ? 16.74 : 13.78
    rooms = rooms.slice(0, 3 * columns)
  }
  if (code === 'CHC') {
    roomWidth = 8.934
    depth = 7.21
    rooms.push(
      room('gallery', 'Research displays'),
      room('lounge', 'Window lounge'),
      room('reading', 'Study tables'),
      room('seminar', 'Project room'),
    )
  }
  if (code === 'ESJ' && !loft) {
    depth = 13.62
    roomWidth = 13.59
  }
  if (halls) {
    roomWidth = halls.west ? roomSpan(halls.west, halls.depth) / columns : halls.width
    depth = halls.depth
    if (halls.west) rooms[0] = room('auditorium', code === 'TYD' ? 'Lecture hall' : halls.west.number)
    if (halls.east) rooms[1] = room('auditorium', halls.east.number)
    if (halls.hub) name = halls.hub.number + '  ·  Lecture hall'
    if (columns > 1 && halls.west && code !== 'ESJ') rooms.splice(elbow ? 3 : 4, halls.east ? 2 : 1)
  }
  // Public service counters and bookable destinations outside the general-
  // purpose teaching inventory. Named Testudo discussions use the same seat pool.
  if (code === 'LEE' && floor === '1') rooms[1] = room('service', '1135 · Student Financial Services')
  if (code === 'MIT' && floor === 'G') rooms[1] = room('service', '0115 · Financial Aid')
  if (code === 'CHC' && floor === '2') rooms[0] = room('seminar', '2113 · Conference room')
  if (code === 'TLF' && floor === '2') rooms[0] = room('lecture', '2100')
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
    const rest = rooms.filter((v) => v.style !== 'auditorium' && !/^B?\d{4}$/.test(v.title))
    const vacant = columns * bays - classes.length
    const numbered = classes.map((teaching): Room => ({ title: teaching.number, style: 'lecture', teaching }))
    const first = entry && vacant > 0 && !halls?.west ? rest.splice(0, 1) : []
    const other = rest.slice(0, vacant - first.length)
    rooms = [...rooms.slice(0, fixed), ...first, ...numbered, ...other]
  }
  return {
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
    rooms: rooms.slice(
      0,
      columns * (elbow ? 3 : 4) - (columns - 1) * (Number(!!halls?.west) + Number(!!halls?.east)),
    ),
    name,
    twinWings,
    court,
    elbow,
  }
}
