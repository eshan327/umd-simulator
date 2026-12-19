import { areas } from './visitAreas.ts'

// Public McKeldin visitor maps, space descriptions and calendars. See docs/library-rooms.md.
// Order within a run increases in local X (south to north) or Z (west to east).
type Wing = 'front' | 'back'
type Side = 'north' | 'south' | 'center'
type Edge = 'north' | 'south' | 'east' | 'west' | 'inner'
export type LibraryRoom = {
  id: string
  number: string // Empty for named booths without published numbers.
  title: string
  level: string
  wing: Wing
  side: Side
  kind:
    | 'studio'
    | 'study'
    | 'booth'
    | 'lab'
    | 'lounge'
    | 'service'
    | 'group'
    | 'meeting'
    | 'portico'
    | 'carrel'
    | 'family'
    | 'reflection'
    | 'instruction'
    | 'events'
  run: string
  position: number // zero based
  area: number // verified square feet, zero if unknown
  capacity?: number
  access: string
  details: string
  sources: string[]
  // The room exists in Facilities, but it is missing from the general reservations list.
  limited?: boolean
}
export type LibraryRun = {
  id: string
  level: string
  wing: Wing
  side: Side
  edge: Edge
  rooms: LibraryRoom[]
  notes: string
}

const guide = 'https://www.lib.umd.edu/visit/libraries/mckeldin/'
const plan =
  'https://www.lib.umd.edu/sites/default/files/2026-09/McKeldin%20Map%20Handout%202026.pdf#page=1'
const facilities = 'https://facilities.umd.edu/info-resources/building-inventory/bldg-035'
const booking = 'https://umd.libcal.com/space/'
const hub = 'https://thrivecenter.umd.edu/get-support/financial-security'
// Same net areas used by the room planner. A study-zone ID alone does not
// identify a door, and an unnamed booth has no individual area in Facilities.
export const libraryAreas: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(areas)
    .filter(([key]) => key.startsWith('MCK-'))
    .flatMap(([, spaces]) => spaces.map(([number, ft]) => [number, ft])),
)
const runs: LibraryRun[] = []
type Space = Omit<LibraryRoom, 'level' | 'run' | 'wing' | 'side' | 'position'>
function space(
  id: string,
  title: string,
  kind: Space['kind'],
  capacity: number | undefined,
  access: string,
  details: string,
  sources: string[],
): Space {
  const number = /^\d/.test(id) ? id : ''
  return {
    id,
    number,
    title,
    kind,
    capacity,
    access,
    details,
    sources: [
      plan,
      ...sources.map((s) => (s.startsWith('https://') ? s : guide + s)),
      ...(number ? [facilities] : []),
    ],
    area: libraryAreas[number] ?? 0,
  }
}
function run(id: string, wing: Wing, side: Side, edge: Edge, notes: string, rooms: Space[]) {
  const level = id.split('-')[0]
  runs.push({
    id,
    level,
    wing,
    side,
    edge,
    notes,
    rooms: rooms.map((room, position) => ({ ...room, run: id, level, wing, side, position })),
  })
}
const open = 'First come, first served'
const events = 'Open for study between events'
const instruction = 'Quiet study between instruction sessions'
const workshop = 'Request a meeting for a group of at least eight'

run(
  '1-south',
  'front',
  'south',
  'south',
  'Past the public computers. Quiet study and the studio share the west end. The two glazed booths sit together near the east end, with the adaptive lab facing the Mall.',
  [
    space(
      '1113',
      'Quiet Study Room',
      'study',
      15,
      open,
      'Individual wooden desks and chairs on carpet. Silent study.',
      ['quiet-study-room'],
    ),
    space(
      '1100A',
      'One Button Studio',
      'studio',
      undefined,
      'UMD recording reservation',
      'Recording lectern, camera, microphone and confidence monitor.',
      ['one-button-studio', 'https://provost.umd.edu/resources/one-button-studios'],
    ),
    space(
      'focus',
      'Focus Room',
      'booth',
      1,
      'Reserve for up to four hours',
      'Three glazed panels, desk lamp, padded desk chair and small wall board.',
      ['focus-room', booking + '141046'],
    ),
    space(
      'conversation',
      'Conversation Room',
      'booth',
      2,
      'Reserve for up to four hours',
      'Glazed door with a vertical pull. Two padded benches face across a little table.',
      ['conversation-room', booking + '159076'],
    ),
    space(
      '1103',
      'Adaptive Technology Lab',
      'lab',
      undefined,
      'Adaptive technology services',
      'Assistive computing in the small lab south of the entrance.',
      ['navigate'],
    ),
  ],
)
run(
  '1-forum',
  'back',
  'center',
  'inner',
  'West of the periodicals lounge. The smaller financial support room occupies the far end of the forum.',
  [
    space(
      '1221A',
      'Financial Wellness Hub',
      'service',
      undefined,
      'Student financial support',
      'Advising space within the Idea Forum.',
      [hub],
    ),
    space(
      '1221',
      'Idea Forum',
      'lounge',
      26,
      events,
      'Outlet bar for laptops, couches, tables, chairs and a shared writing board.',
      ['idea-forum', hub],
    ),
  ],
)

// The letters are grouped by corner on the plan. Letter order inside each cluster is approximate.
const groups: Record<string, number> = {
  A: 86389,
  B: 86390,
  C: 86391,
  E: 86392,
  F: 86393,
  G: 86394,
  H: 86395,
  J: 86480,
  K: 86397,
  L: 86396,
  M: 86398,
}
function groupRooms(side: 'north' | 'south', edge: 'west' | 'east', letters: string) {
  run(
    '2-' + side + '-' + edge,
    'front',
    side,
    edge,
    'Corner rooms opening toward the public computers. The main TLC floor between the clusters is open seating.',
    [...letters].map((letter) =>
      space(
        '2100' + letter,
        'TLC Group Study',
        'group',
        8,
        'Groups of three to eight, up to two hours',
        'Table and chairs behind interior glazing. A wall monitor accepts HDMI. A board is available for group work.',
        ['groupstudy', booking + groups[letter]],
      ),
    ),
  )
}
groupRooms('south', 'west', 'MLK')
groupRooms('north', 'west', 'ABC')
groupRooms('south', 'east', 'JHG')
groupRooms('north', 'east', 'FE')
run(
  '2-portico',
  'front',
  'center',
  'east',
  'Leave a stair gap between 2113 and 2109. The covered terrace outside 2109 has seven metal tables with seating for 29.',
  [
    space(
      '2111',
      'TLC Meeting Room',
      'meeting',
      15,
      workshop,
      'One rectangular conference table, screen, board and interior window. Presentation practice and video calls.',
      ['meeting/2111'],
    ),
    space(
      '2113',
      'TLC Workshop Room',
      'meeting',
      25,
      workshop,
      'Four round tables and office chairs face a large screen. Corner computer and paired windows.',
      ['meeting/2113'],
    ),
    space(
      '2109',
      'Portico Room',
      'portico',
      32,
      events,
      'Eight round tables with four chairs each. Carpeting, display walls, lectern and doors out to the portico.',
      ['spaces/portico-room', 'portico', 'https://calendar.umd.edu/black-history-month-read-a-thon-2'],
    ),
    space(
      '2105',
      'TLC Workshop Room',
      'meeting',
      35,
      workshop,
      'Three circular tables, rolling mesh chairs, tall window, two screens and two mobile whiteboards.',
      ['meeting/2105'],
    ),
  ],
)
run(
  '2-media',
  'front',
  'north',
  'inner',
  'Paired media spaces by the front elevators, inland from 2105 and the north group rooms.',
  [
    space(
      '2104',
      'Memory Lab',
      'lab',
      undefined,
      'Media digitization',
      'Transfer equipment for videocassettes, audio tapes and slides.',
      ['https://today.umd.edu/saving-sentiment-and-scholarship-too'],
    ),
    space(
      '2102',
      'Podcasting Lab',
      'studio',
      5,
      'Reserve for audio production only',
      'Three joined tables, four microphones, headphones, editing computer and monitor speakers. Two interior windows.',
      ['podcasting-lab', booking + '86486'],
    ),
  ],
)
run(
  '3-graduate',
  'front',
  'north',
  'north',
  'Near the west end of the north study zone, opposite the south lounge.',
  [
    space(
      '3100A',
      'Graduate Student Study Area',
      'study',
      13,
      'Approved graduate students and student veterans',
      'Rows of individual wooden desk stations over carpet.',
      ['graduate'],
    ),
  ],
)
run(
  '3-reflection',
  'back',
  'south',
  'south',
  'In the opening midway between the two sections of the south carrel row.',
  [
    space(
      '3214',
      'Reflection Space',
      'reflection',
      undefined,
      'Shared quiet space',
      'A window, bench and patterned floral screen form a small alcove.',
      ['reflection'],
    ),
  ],
)
run(
  '3-family',
  'back',
  'center',
  'west',
  'The wider room at the center of the west wall. Leave the shaded bay next to it out of the carrel row.',
  [
    space(
      '3233',
      'Family Study Room',
      'family',
      5,
      'Caregivers with children, by reservation',
      'Two computer desks, low table with small blue chairs, toys, books and games. LibCal lists five places for the left side only.',
      ['family-study-room', booking + '86488'],
    ),
  ],
)
run(
  '4-instruction',
  'front',
  'center',
  'east',
  'South of the reading room, across the front from the reference books.',
  [
    space(
      '4109',
      'Instruction Lab',
      'instruction',
      70,
      'Scheduled instruction',
      'Ten mobile tables, projector, computer lectern, microphones and film playback.',
      ['instruction-labs'],
    ),
  ],
)
run(
  '5-south',
  'front',
  'south',
  'south',
  'West end of the Douglass Center. No public back wing on this floor.',
  [
    space(
      '5101F',
      'Douglass Center',
      'service',
      undefined,
      'Scheduled programs',
      'Program space previously used for graduate student assistance.',
      [
        'https://gradschool.umd.edu/about-us/newsroom/tax-preparation-assistance-program-graduate-students-opens-march-28',
      ],
    ),
  ],
)
run(
  '5-north',
  'front',
  'north',
  'north',
  'The seminar room and writing center flank the north side of the G–HN stacks.',
  [
    space(
      '5109',
      'Graduate Seminar Room',
      'instruction',
      undefined,
      'Graduate instruction',
      'Seminars, workshops and graduate group work.',
      ['instruction-labs'],
    ),
    space(
      '5100B',
      'Graduate Writing Center',
      'service',
      undefined,
      'Graduate and postdoctoral consultations',
      'Writing and oral communication support near the east study lounge.',
      ['https://gradschool.umd.edu/cwoc'],
    ),
  ],
)
run(
  '6-events',
  'front',
  'south',
  'south',
  'West end of the south side opposite 6101. Leave the rest of that wall out of the public space.',
  [
    space(
      '6137',
      'Special Events Room',
      'events',
      130,
      'Scheduled events',
      'Windowed hall with wood tables and upholstered chairs. Capacity is for seated events.',
      ['specialevents'],
    ),
  ],
)
run('6-gis', 'front', 'center', 'east', 'Small GIS space near the middle of the east wall.', [
  space(
    '6119',
    'GIS Lab',
    'lab',
    undefined,
    'GIS services and workshops',
    'Geospatial computing, distinct from the level four map collection.',
    ['https://calendar.umd.edu/map-tour-2'],
  ),
])
run(
  '6-instruction',
  'front',
  'north',
  'north',
  'Leave a gap between 6103 and 6107. The end room nearest the Mall is the largest.',
  [
    space(
      '6101',
      'Instruction Lab',
      'instruction',
      40,
      instruction,
      'Flexible tables, three wall screens and a large board.',
      ['instruction-labs'],
    ),
    space(
      '6103',
      'Instruction Lab',
      'instruction',
      24,
      instruction,
      'Movable furniture, two wall screens, large board and writable wall.',
      ['instruction-labs'],
    ),
    space(
      '6107',
      'Instruction Lab',
      'instruction',
      50,
      instruction,
      'Movable furniture, four wall screens, large board and writable wall.',
      ['instruction-labs'],
    ),
  ],
)

// Public LibCal room IDs in increasing room-number order. Each block is contiguous
// at odd-number intervals. Zero marks spaces without a public booking page.
function carrels(
  level: string,
  side: 'north' | 'south',
  edge: 'north' | 'south' | 'west',
  first: number,
  ids: number[],
) {
  const west = edge === 'west'
  const id = level + '-' + (west ? 'west-' : '') + side
  const rooms = ids.map((bookingId, i) => {
    const suffix = String(first + 2 * i)
    const number = level + suffix
    if (level === '3') {
      return space(
        number,
        'Open Study Carrel',
        'carrel',
        1,
        open,
        'Study desk with shelf, padded wood chair, coat hooks and window blinds.',
        ['carrels-open'],
      )
    }
    if (!bookingId) {
      const south = side === 'south'
      return {
        ...space(
          number,
          'Study Carrel',
          'carrel',
          undefined,
          south
            ? 'Possible accommodation carrel. No general booking listed.'
            : 'Public use unconfirmed. No general booking listed.',
          south
            ? 'The map marks two ADS carrels on this side without numbers.'
            : 'Study space in Facilities. Exact use unverified.',
          ['https://umd.libcal.com/reserve/mckeldin/carrels-4hr'],
        ),
        limited: true,
      }
    }
    const count = [207, 213, 215, 221, 247, 253, 255, 261].includes(Number(suffix)) ? 1 : 2
    return space(
      number,
      'Study Carrel',
      'carrel',
      count,
      'UMD reservation, up to four hours per day',
      'Desk and overhead shelving, small door window and ' +
        (count === 1 ? 'one padded chair.' : 'two padded chairs for a shared booking.'),
      ['carrels-reservable', booking + bookingId],
    )
  })
  // Start closest to the west wall on both side runs.
  if (edge === 'south') rooms.reverse()
  const notes = west
    ? 'Keep the central bay clear between the two runs along the west wall.'
    : level === '4'
      ? 'Short reservable section only. Leave unlisted spaces out of the public carrels.'
      : level === '3'
        ? 'Leave an open alcove midway along the side.'
        : 'Separate the two sections with a window alcove and two upholstered study pods.'
  run(id, 'back', side, edge, notes, rooms)
}
carrels('3', 'south', 'south', 207, Array(8).fill(0))
carrels('3', 'south', 'west', 223, Array(5).fill(0))
carrels('3', 'north', 'west', 237, Array(5).fill(0))
carrels('3', 'north', 'north', 247, Array(8).fill(0))
carrels('4', 'south', 'south', 207, [0, 0, 86501, 86490, 86496, 86498, 86491])
carrels('4', 'north', 'north', 253, [171487, 171488, 0])
carrels('6', 'south', 'south', 207, [0, 0, 86517, 86518, 86519, 86521, 86522, 86523])
carrels('6', 'south', 'west', 223, [86448, 86450, 86452, 86454, 86456])
carrels('6', 'north', 'west', 235, [86457, 86459, 86461, 86463, 86465, 86467])
carrels('6', 'north', 'north', 247, [86524, 86526, 86505, 86506, 86507, 86509, 86511, 0])
carrels('7', 'south', 'south', 207, [86528, 86403, 86405, 86406, 86407, 86409, 86411, 86412])
carrels('7', 'south', 'west', 223, [86414, 86416, 86418, 86420, 86422])
carrels('7', 'north', 'west', 235, [86424, 86426, 86428, 86430, 86432, 86434])
carrels('7', 'north', 'north', 247, [86435, 86437, 86439, 86440, 86441, 86443, 86445, 86446])

export const libraryRooms: LibraryRoom[] = runs.flatMap((r) => r.rooms)
export function libraryRuns(level: string): LibraryRun[] {
  return runs.filter((r) => r.level === level)
}
