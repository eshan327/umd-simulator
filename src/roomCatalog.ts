import { buildings, type CampusBuilding } from './campus.ts'
import { program } from './interiorProgram.ts'
import { huddleRooms } from './huddle.ts'
import { stampCourt, stampDesk, stampGallery } from './stampPlan.ts'

// Only the floor programs are needed here. District searches must not build
// 3D interiors or evict the floor the player is on.
export type RoomChoice = {
  floor: string
  marker: string
  label: string
  number: string
  terms: string
  note: string
  landing: boolean
}
const catalog = new Map<string, RoomChoice[]>()
const allRooms = new WeakMap<CampusBuilding, RoomChoice[]>()
const order = new Intl.Collator('en', { numeric: true })
export function words(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f.’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// Alternate names for services in the building guides (docs/student-desks.md).
const aliases: Record<string, string> = {
  'CHC 2117': 'IDCM',
  'HJP 1126': 'ISSS',
  'KEY 2131C': 'history',
  'LEE 1135': 'cashiering billing',
  'TYD 2148': 'Feller Center',
  'TYD 3104': 'GVPT undergraduate',
  'TYD 3140': 'GVPT',
  'MIT 1113': 'registrar',
  'MMH 2110': 'ombuds',
  'SKN 2117': 'OCC',
  'SYM 0107': 'agriculture advising',
  'MCK 1135': 'coffee',
  'MCK 1103': 'assistive',
  'MCK 1100A': 'recording',
}

const roomNumber = /^[a-z]?\d{4}[a-z]?$/i
const buildingCodes = new Set(buildings.map((b) => b.code.toLowerCase()))

export function floorRooms(b: CampusBuilding, floor: string) {
  if (!b.floors.includes(floor)) return []
  const id = b.code + '-' + floor
  const known = catalog.get(id)
  if (known) return known
  const plan = program(b, floor)
  const choices: RoomChoice[] = []
  function add(marker: string, number = '', label = marker, note = '', extra = '', landing = false) {
    const terms = words([label, extra, aliases[b.code + ' ' + number]].join(' '))
    choices.push({ floor, marker, label, number, terms, note, landing })
  }
  function lecture(marker: string, hall: { number: string; capacity: number }) {
    add(
      marker,
      hall.number,
      hall.number + ' · Lecture hall',
      hall.capacity + ' seats',
      'auditorium classroom',
    )
  }
  // Slots and suites are separate in the model. Keep the raw marker as used
  // by interiors.ts, including the Tydings hall without a printed number.
  for (const r of plan.slots) {
    if (!r) continue
    if (r.title === 'Huddle rooms') {
      for (const h of huddleRooms)
        add(h.number, h.number, h.number + ' · Huddle room', h.places + ' seats')
    } else if (r.style === 'auditorium') {
      const hall = r.title === plan.halls?.east?.number ? plan.halls.east : plan.halls?.west
      if (hall) lecture(r.title, hall)
    } else if (r.teaching) {
      add(r.title, r.teaching.number, r.teaching.number + ' · Classroom', r.teaching.capacity + ' seats')
    } else {
      const first = r.title.split(' ')[0]
      const number = roomNumber.test(first) ? first : ''
      add(
        r.title,
        number,
        number === r.title && r.style === 'seminar' ? number + ' · Seminar room' : r.title,
      )
    }
  }
  const hub = plan.halls?.hub
  if (b.code === 'SSU') {
    if (floor === 'G') add(stampCourt, '', undefined, '', 'dining')
    else {
      add(stampGallery, '1220', undefined, 'Mon–Thu 10–8 · Fri 10–5 · Sat 11–5', 'art')
      add(stampDesk)
    }
  }
  if (hub) lecture(hub.number + ' · Lecture hall', hub)
  for (const suite of plan.mapped.suites) {
    // Unnumbered booths and Mitchell admissions have internal string IDs.
    const number = roomNumber.test(suite.number) ? suite.number : ''
    add(suite.title, number, suite.title, suite.lib?.access, suite.lib?.kind)
  }
  if (b.code === 'MCK') {
    if (floor === '1') {
      add('Library Services Desk')
      add('Popular reading')
      add('Open study')
    } else if (floor === '2') add('Covered portico')
    else if (floor === '4') add('Reading Room', '', 'Reading Room · Central tables')
    else add('Quiet study')
  }
  const link = connectorCode(b, floor)
  if (link) {
    const name = buildings.find((v) => v.code === link)!.name
    add('Connector to ' + name, '', undefined, '', 'passage')
  }
  // A final marker in the central lobby describes the whole level. Where
  // it repeats a room or a collection, keep just the actual destinations.
  const theme = words(plan.name)
  if (
    !plan.loft &&
    !choices.some((c) => words(c.label) === theme || (c.number && words(c.label).endsWith(' ' + theme)))
  ) {
    add(plan.name, '', /landing$/i.test(plan.name) ? plan.name : plan.name + ' · Landing', '', '', true)
  }
  choices.sort((a, b) => Number(a.landing) - Number(b.landing) || order.compare(a.label, b.label))
  catalog.set(id, choices)
  return choices
}

export function connectorCode(b: CampusBuilding, floor: string) {
  return floor === '1' ? (b.code === 'KEY' ? 'TLF' : b.code === 'TLF' ? 'KEY' : undefined) : undefined
}

// The separate Academy Loft cannot be reached from ESJ 2. Basement
// classrooms are one flight below the ground entrance.
export function entryFor(b: CampusBuilding, floor: string) {
  if (!b.floors.includes(floor)) return
  if (b.code === 'SSU') return floor
  if (b.code === 'ESJ') {
    if (floor === 'Loft') return 'Loft'
    if (floor === 'B' || floor === 'G') return 'G'
  }
  return b.entryFloor
}

function queryTerms(query: string) {
  const terms = words(query)
    .replace(/^([a-z]{3})(?=b?\d)/, '$1 ')
    .replace(/^stu\b/, 'ssu')
    .replace(/^h j patterson\b/, 'hj patterson')
    .replace(/(?<!pq )\b(b?\d{3,4}) ([a-z])$/, '$1$2')
    .split(' ')
    .map((t) => t.replace(/^(room|carrel|classroom|restroom|lab|booth|lounge)s$/, '$1'))
    .map((t) => (['toilet', 'bathroom', 'wc'].includes(t) ? 'restroom' : t))
  const collection = terms.includes('pq') || terms.includes('stacks')
  const number = terms.find((t) => roomNumber.test(t))
  const short = collection || number ? undefined : terms.find((t) => /^b?\d{3}[a-z]?$/.test(t))
  return { terms, collection, number, short, padded: short?.replace(/\d/, '0$&') }
}

function searchBuilding(b: CampusBuilding, query: ReturnType<typeof queryTerms>, floor?: string) {
  const { terms, collection, number, short, padded } = query
  const code = b.code.toLowerCase()
  if (!floor && buildingCodes.has(terms[0]) && terms[0] !== code) return []
  const name = words(b.name).split(' ')
  const tokens = terms.filter(
    (t) =>
      t &&
      t !== 'and' &&
      t !== code &&
      t !== b.id &&
      (!name.includes(t) || (floor && terms.length === 1)),
  )
  if (!tokens.length || (!floor && terms.length === 1 && tokens[0].length < 2)) return []
  let entries = floor ? floorRooms(b, floor) : allRooms.get(b)
  if (!entries) {
    entries = b.floors.flatMap((f) => floorRooms(b, f))
    allRooms.set(b, entries)
  }
  // A room number is an address, never a class size or the end of a shelf
  // range. Explicit collection searches such as “PQ 6000” still work.
  if (number && !collection) {
    const exact = entries.filter((r) => r.number.toLowerCase() === number)
    entries = exact.length ? exact : entries.filter((r) => r.number.toLowerCase().startsWith(number))
  }
  const results = entries.filter((r) =>
    tokens.every((t) => {
      if ((number || short) && t === 'room') return true
      if (t === short && r.number.toLowerCase() === padded) return true
      if (/^\d/.test(t) && !collection) return r.number.toLowerCase().startsWith(t)
      return (' ' + r.terms).includes(' ' + t)
    }),
  )
  return results.some((r) => !r.landing) ? results.filter((r) => !r.landing) : results
}

function findRooms(query: string, sites: CampusBuilding[], floor?: string) {
  const parsed = queryTerms(query)
  const { terms, number, short, padded } = parsed
  if (!floor && terms.length === 1 && terms[0].length < 2) return []
  const hits = sites.flatMap((building) =>
    searchBuilding(building, parsed, floor).map((room) => ({ building, room })),
  )
  if (number) {
    const exact = hits.filter((hit) => hit.room.number.toLowerCase() === number)
    if (exact.length) return exact
  }
  // Keep genuine prefixes available. For example JMZ 120 can mean 0120,
  // but the visitor may still be typing 1204 or 1205.
  if (short) {
    const rank = ({ room }: { room: RoomChoice }) => {
      const address = room.number.toLowerCase()
      return address === short ? 0 : address === padded ? 1 : 2
    }
    hits.sort((a, b) => rank(a) - rank(b))
  }
  const rooms = hits.filter((hit) => !hit.room.landing)
  return rooms.length ? rooms : hits
}

export function roomMatches(b: CampusBuilding, query: string, floor: string) {
  return findRooms(query, [b], floor).map(({ room }) => room)
}

export function districtRooms(query: string) {
  return findRooms(query, buildings)
}
