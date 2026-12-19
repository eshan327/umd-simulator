// Read the locally saved four-column Facilities table. Keep raw rows, duplicate
// flags, unknown-access rooms and the disposition ledger out of public builds.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { buildings } from '../src/campus.ts'
import { libraryRooms } from '../src/libraryRooms.ts'
import { program } from '../src/interiorProgram.ts'
import { huddleRooms } from '../src/huddle.ts'
import { mallBaseline } from './mall-baseline.mjs'
import { surveyViews } from './survey-views.mjs'
import { resolve } from 'node:path'

const sources = new Map(buildings.map((b) => [b.id, b]))
const names = {
  ESJ: {
    '0124': 'Teaching & Learning Consultations',
    '0105B': 'Lost & Found',
    '0117': 'Academic Technology',
    '0201': 'Instructional Development Studio',
    '0105A': 'One Button Studio',
    1103: 'Akers Training Room',
    1117: 'Teaching & Learning',
    1130: 'Academy for Innovation',
    '1311A': 'Chemistry study',
    '1311B': 'Chemistry study',
    2101: 'Academy Loft',
    2311: 'Chemistry study',
    1207: 'Café',
  },
  MCK: {
    1100: 'Public computers',
    1103: 'Adaptive Technology Lab',
    1135: 'FootNotes Café',
    1200: 'Periodicals and popular books',
    1137: 'Café seating',
    4100: 'Reading Room',
    4123: 'Research & education',
    '5100B': 'Graduate Writing Center',
  },
  JMZ: { 1105: 'Languages', 1109: 'SLLC Student Affairs', 3215: 'School of Languages', 1204: 'Language lab' },
  HJP: {
    1118: 'Education Abroad',
    1125: 'Global Commons',
    1127: 'Café',
    1126: 'International Student & Scholar Services',
    2110: 'Maryland Global',
  },
  SYM: {
    2300: 'Pre-Health Advising',
    2310: 'Pre-Health Ambassadors',
    3303: 'Institute of Applied Agriculture',
    '0107': 'Agriculture student services',
    '0115': 'SHEL computer lab',
  },
  CHC: {
    2117: 'International Development & Conflict Management',
    '2117J': 'MAIR advising',
    3113: 'Multimedia production',
  },
  KEY: { 2115: 'History', 2131: 'Graduate studies', '2131C': 'Undergraduate advising' },
  SKN: { 2117: 'Oral Communication Center', '2101E': 'Communication advising', 2130: 'Communication' },
  WDS: { '1111A': 'Anthropology advising' },
  TYD: {
    3104: 'Government & Politics advising',
    '3114E': 'Economics graduate studies',
    3140: 'Government & Politics',
    2118: 'Feller Center',
    '0103': 'One Button Studio',
    2141: 'BSOS reception',
    2148: 'BSOS advising',
    3108: 'Economics advising',
    3114: 'Economics',
    '3108A': 'Economics advising',
    '3108C': 'Economics advising',
    '3108D': 'Economics advising',
  },
  MIT: {
    1118: 'Transfer Credit & Diploma Services',
    2130: 'Dean of Students',
    2108: 'Student Affairs',
    '0115': 'Financial Aid',
    1130: 'Scheduling & Residency',
    1113: 'Records & Registration',
  },
  LEE: { 1135: 'Student Financial Services' },
  MMH: {
    2407: 'UMD Fellows Program',
    1401: 'Linguistics',
    2202: 'McNair Scholars',
    2218: 'TerrapinSTRONG Education',
    2110: 'Undergraduate Studies',
    2411: 'LGBTQ+ Equity Center',
    '2411C': 'Equity Center conference',
  },
  TLF: {
    '0124': 'Meyerhoff Center for Jewish Studies',
    2110: 'Ira Berlin Room',
    2155: 'CEDAR Gallery',
    1119: 'Africana Studies',
  },
}
const library = new Set(libraryRooms.map((r) => r.number).filter(Boolean))
const classroom = new Set()
for (const b of buildings)
  for (const f of b.floors) {
    const { halls, slots } = program(b, f)
    for (const room of [halls?.hub, halls?.west, halls?.east, ...slots.map((s) => s?.teaching)])
      if (room) classroom.add(b.code + room.number)
  }
assert.equal(classroom.size, 92)
const huddle = new Set(huddleRooms.map((r) => r.number))
const records = readFileSync(
  process.argv.slice(2).find((s) => !s.startsWith('--')) ?? 'test-results/mall-room-inventory.txt',
  'utf8',
)
  .trim()
  .split(/\r?\n/)
  .map((line, i) => {
    const [id, ref, size, label] = line.split('\t')
    const building = sources.get(id)
    assert(building && ref && label && /^[\d,]+$/.test(size), 'Invalid line ' + (i + 1))
    const code = building.code,
      number = ref.replace(/-\d+$/, ''),
      area = +size.replace(/,/g, ''),
      usage = label.split(' ')[0]
    const floor = code === 'ESJ' && number === '2101' ? 'Loft' : number[0] === '0' ? 'G' : number[0]
    return { line: i + 1, code, floor, number, ref, area, usage }
  })
const placed = new Map(),
  seen = new Set()
for (const r of records) {
  const { code: c, number: n, floor: f, ref, area, usage: u } = r
  const key = c + n,
    token = [c, ref, area, u].join(' ')
  const name = names[c]?.[n]
  const book = c === 'MCK' && library.has(n)
  const classed = classroom.has(key)
  const destination = () => {
    if (seen.has(token)) return 'Repeated allocation'
    if (!buildings.find((b) => b.code === c).floors.includes(f)) return 'Unconfirmed level'
    if (c === 'ESJ' && n === '2101') return 'Loft'
    if (classed) return 'Teaching'
    if (c === 'ESJ' && huddle.has(n)) return 'Huddle'
    if (
      (c === 'JMZ' && n === '1123') ||
      (c === 'KEY' && n === '0107') ||
      (c === 'MCK' &&
        ['2100D', '1138C', '2234', '3100F', '4119', '5101D', '6135', '7113', '7121'].includes(n))
    )
      return 'Conflicting or limited access'
    if (/^020/.test(u)) return 'Shared circulation'
    if (book) return 'Library'
    if (['CHC2113', 'TLF2100'].includes(key)) return 'Named seminar'
    if (/^030[IJKLM]$/.test(u)) return 'Amenities'
    if (['110A', '110B', '110C', '210D', '210W', '220', '220C', '410A', '550'].includes(u))
      return 'Instruction'
    if (['410', '420', '430', '650'].includes(u)) return 'Reading and gathering'
    if (u === '350' || u === '680') return 'Event or meeting'
    if (name || u === '530' || u === '310F') return 'Visitor or student services'
    if (u === '635' || u === '630' || u === '660') return 'Counter or vending'
    if (/^(310|315|250|255|215|115|355|455|655|225|440)/.test(u)) return 'No confirmed visitor access'
    return 'Nonstudent use'
  }
  r.status = destination()
  seen.add(token)
  if (
    ![
      'Teaching',
      'Loft',
      'Named seminar',
      'Huddle',
      'Library',
      'Instruction',
      'Amenities',
      'Event or meeting',
      'Reading and gathering',
      'Visitor or student services',
      'Counter or vending',
    ].includes(r.status)
  )
    continue
  const old = placed.get(key)
  if (old) {
    if (old.ref !== ref && /-\d+$/.test(old.ref) && /-\d+$/.test(ref)) old.ft += area
    r.status = 'Shared footprint'
    continue
  }
  placed.set(key, { ...r, ft: area, name })
}
for (const [code, expected] of Object.entries(mallBaseline)) {
  assert.equal(records.filter((r) => r.code === code).length, expected.records, code + ' inventory')
  assert.equal(
    [...placed.values()].filter((r) => r.code === code).length,
    expected.modeled,
    code + ' modeled',
  )
}
for (const key of classroom) assert(placed.has(key), 'Absent classroom ' + key)
for (const n of library) assert(placed.has('MCK' + n), n)
// Special layouts store their own footprints. Check the individual joins,
// so a changed capacity list cannot silently drop or resize a destination.
for (const b of buildings)
  for (const floor of b.floors) {
    const p = program(b, floor)
    const verify = (number, ft) => {
      const identity = b.code + number
      const row = placed.get(identity)
      assert.equal(row?.floor, floor, identity)
      assert.equal(row.ft, ft, identity)
    }
    for (const h of [p.halls?.west, p.halls?.east, p.halls?.hub]) if (h) verify(h.number, h.inventoryFt2)
    for (const entry of p.slots) {
      if (entry?.teaching) verify(entry.teaching.number, entry.teaching.inventoryFt2)
      if (entry?.title === 'Huddle rooms') for (const r of huddleRooms) verify(r.number, r.inventoryFt2)
    }
  }
assert.equal(placed.size, 748)
const data = {}
for (const { code, floor, number, ft, usage, name, status } of placed.values()) {
  if (['Teaching', 'Huddle', 'Named seminar'].includes(status)) continue
  ;(data[code + '-' + floor] ??= []).push(name ? [number, ft, usage, name] : [number, ft, usage])
}
// A partial student-facing inventory. Explicitly exclude floor drawings
// and fields such as departmental allocations from the game.
const str =
  '// Only individually modeled student-facing spaces. The source inventory stays local.\n// Floor key, then room, net square feet, use code and optional public name.\nexport const areas: Record<string, [string,number,string,string?][]> = {\n' +
  Object.entries(data)
    .sort()
    .map(
      ([key, v]) =>
        "  '" + key + "': [\n" + v.map((row) => '    ' + JSON.stringify(row) + ',').join('\n') + '\n  ],',
    )
    .join('\n') +
  '\n}\n'
if (process.argv.includes('--check')) assert.equal(str, readFileSync('src/visitAreas.ts', 'utf8'))
else writeFileSync('src/visitAreas.ts', str)
// Optional links make the private review navigable directly from a row.
// Use only actual camera captures, including the special teaching fixtures.
const captureDir = process.env.SURVEY || 'test-results/visit-captures'
const survey = resolve(captureDir, 'links.json')
const views = existsSync(survey) ? JSON.parse(readFileSync(survey, 'utf8')) : {}
const hosted = 'https://eshan327.github.io/umd-simulator/'
const roomsByNumber = new Map(libraryRooms.filter((r) => r.number).map((r) => [r.number, r]))
function detail(row) {
  const { code, number } = row
  const match = placed.get(code + number)
  if (!match || match.line !== row.line) return ['', '', '', '']
  const id = code + '-' + number
  const view =
    views['suite-' + id] ||
    views['room-' + id] ||
    views['stop-' + id] ||
    (code === 'ESJ' && huddle.has(number) ? views['huddle-' + number] : '')
  const lib = code === 'MCK' ? roomsByNumber.get(number) : null
  const title = lib?.title || match.name || match.status
  const source = lib
    ? 'Library guide or reservations'
    : match.status === 'Teaching'
      ? '25Live and Facilities'
      : match.status === 'Huddle' || match.status === 'Loft'
        ? 'ESJ visitor guide'
        : match.name
          ? 'Named service or activity, see district sources'
          : 'Inferred from use, access uncertain'
  return [title, match.ft, source, view ? hosted + view : '']
}
if (process.argv.includes('--verify-views')) {
  const expected = surveyViews()
  const captures = new Set(
    Object.entries(views)
      .filter(
        ([name, link]) => expected[name]?.link === link && existsSync(resolve(captureDir, name + '.jpg')),
      )
      .map(([, link]) => hosted + link),
  )
  for (const q of placed.values()) {
    const view = detail(q)[3]
    assert(captures.has(view), 'Missing or stale capture ' + q.code + ' ' + q.number)
    assert(view.endsWith(',' + q.code + ',' + q.floor), 'Unmatched view ' + q.code + ' ' + q.number)
  }
}
writeFileSync(
  'test-results/reconciliation.tsv',
  [
    'line\tbuilding\tfloor\troom\tallocation\tarea\tuse\tdecision\tmodeled destination\tmodeled ft²\tevidence\tgame view',
    ...records.map((r) => [...Object.values(r), ...detail(r)].join('\t')),
  ].join('\n') + '\n',
)
console.log(records.length + ' source rows, ' + placed.size + ' modeled room IDs')
console.table(
  Object.fromEntries(Object.entries(Object.groupBy(records, (r) => r.status)).map(([k, a]) => [k, a.length])),
)
