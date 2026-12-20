// Refresh the marked tables only. Leave the field notes and access caveats to a human reviewer.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { buildings, isOpen } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'
import { surveyViews } from './survey-views.mjs'
import { huddleRooms } from '../src/huddle.ts'

import { mallBaseline } from './mall-baseline.mjs'

const file = new URL('../docs/floor-audit.md', import.meta.url)
const original = readFileSync(file, 'utf8')
const inventory = readFileSync(new URL('./district.md', file), 'utf8')
const study = readFileSync(new URL('./photo-study.md', file), 'utf8')
let document = original
function replace(code, table) {
  const section = new RegExp('<!-- ' + code + ' -->[\\s\\S]*?<!-- /' + code + ' -->', 'g')
  assert.equal(document.match(section)?.length, 1, 'Missing or duplicate section ' + code)
  document = document.replace(
    section,
    ['<!-- ' + code + ' -->', '', ...table, '', '<!-- /' + code + ' -->'].join('\n'),
  )
}

const pretty = (n) => n.toLocaleString('en-US')
const sum = (items, key) => items.reduce((n, item) => n + item[key], 0)
const row = (...cols) => '| ' + cols.join(' | ') + ' |'
const date = '2026-10-14'
const hour = 13.35
const cameras = surveyViews({ bounds: false, suites: false })
const base = 'https://eshan327.github.io/umd-simulator/#view=v2,'

// Match createInterior().spawn. The geometry test checks this point on every floor.
function landing(building, floor, layout) {
  assert(isOpen(building, date, hour))
  const { x, z, yaw, pitch } = layout.frame.spawn
  const pose = [x, +z.toFixed(5), yaw, pitch, 1.65, 63, hour, 'autumn', 'clear', 1, date]
  return '[' + floor + '](' + base + [...pose, building.code, floor].join(',') + ')'
}

const extra = {
  'MCK 1': ['Library Services Desk', 'Popular reading', 'Living wall'],
  'MCK 2': ['Covered portico'],
  'KEY 1': ['Passage to Taliaferro'],
  'TLF 1': ['Passage to Key'],
}
const omitted = { MCK: 'B, 8', ADM: 'B', HJP: 'B', ESJ: '3', TLF: 'B', SKN: 'B' }
function labels(slots, key) {
  const names = slots.map(({ title }) =>
    title === 'Huddle rooms' ? 'Huddle rooms ' + huddleRooms.map((r) => r.number).join(', ') : title,
  )
  // A repeated name often marks two bays of the same use.
  const items = [...new Set([...names, ...(extra[key] ?? [])])]
  return (
    items.map((name) => name.replace(/\s*·\s*/g, ' ').replace(/\s+/g, ' ')).join(' · ') ||
    'No other named rooms'
  )
}

const overview = [
  row('Building', 'Facilities rooms', 'Stops', 'Omitted levels', '25Live rooms', 'Places', 'Classroom ft²'),
  row('---', '---:', '---:', '---', '---:', '---:', '---:'),
]
const seen = new Set()
let records = 0,
  stops = 0,
  classFloors = 0,
  places = 0,
  area = 0
// This inventory table covers only the original Mall. Stamp's public route
// uses visitor maps, with its own checks in tests/stamp.test.mjs.
const originalSites = buildings.filter((b) => Object.hasOwn(mallBaseline, b.code))
for (const b of originalSites) {
  const { code, id } = b
  const line = inventory.split('\n').find((s) => s.includes('/bldg-' + id + ') |'))
  const count = Number(line?.split(' | ')[2])
  assert.equal(count, mallBaseline[code].records, 'Check inventory for ' + code)
  const front = study.split('## ' + code + '\n')[1]?.match(/\[Approach\]\(([^)]+)\)/)?.[1]
  assert(front?.startsWith(base), 'Missing approach for ' + code)
  const facilities = 'https://facilities.umd.edu/info-resources/building-inventory/bldg-' + id
  const section = [
    '[Outside](' +
      front +
      ') · [In-game photos](photo-study.md#' +
      code.toLowerCase() +
      ') · [Facilities ' +
      id +
      '](' +
      facilities +
      ')',
    '',
    row('Visit', '25Live rooms', 'Places', 'ft²', 'Other modeled areas'),
    row('---', '---', '---:', '---:', '---'),
  ]
  const rooms = []
  for (const floor of b.floors) {
    const plan = program(b, floor)
    // A central hall is outside the side bays. West and east halls also appear
    // as auditorium placeholders in plan.rooms, so take each from halls once.
    const halls = Object.values(plan.halls ?? {}).filter((h) => h?.number)
    const classes = [...halls, ...plan.rooms.flatMap((r) => r.teaching ?? [])]
    const rest = plan.rooms.filter((r) => !r.teaching && r.style !== 'auditorium')
    const numbers = []
    for (const r of classes) {
      const key = code + ' ' + r.number
      assert(!seen.has(key), 'Duplicate room ' + key)
      seen.add(key)
      const entry = study.split('| [' + key + '](')[1]?.split('\n')[0]
      assert(
        entry?.includes(
          ',' + code + ',' + floor + ') | ' + [floor, r.capacity, r.inventoryFt2, ''].join(' | '),
        ),
        'Check photo-study.md for ' + key,
      )
      assert.equal(
        entry.split(')')[0],
        'https://eshan327.github.io/umd-simulator/' + cameras['room-' + code + '-' + r.number].link,
        'Stale camera for ' + key,
      )
      numbers.push('[' + r.number + '](' + entry.split(')')[0] + ')')
    }
    if (numbers.length) classFloors++
    section.push(
      row(
        landing(b, floor, plan),
        numbers.sort().join(', ') || '—',
        numbers.length ? pretty(sum(classes, 'capacity')) : '—',
        numbers.length ? pretty(sum(classes, 'inventoryFt2')) : '—',
        labels(rest, code + ' ' + floor),
      ),
    )
    rooms.push(...classes)
  }
  replace(code, section)
  records += count
  stops += b.floors.length
  places += sum(rooms, 'capacity')
  area += sum(rooms, 'inventoryFt2')
  overview.push(
    row(
      '[' + code + ' · ' + b.name + '](#' + code.toLowerCase() + ')',
      count,
      b.floors.length,
      omitted[code] ?? '—',
      rooms.length,
      pretty(sum(rooms, 'capacity')),
      pretty(sum(rooms, 'inventoryFt2')),
    ),
  )
}
const missing = Object.values(omitted).join(', ').split(', ').length
overview.push(row('**Total**', pretty(records), stops, missing, seen.size, pretty(places), pretty(area)))
replace('totals', overview)
assert.deepEqual(
  [originalSites.length, records, stops, missing, classFloors, seen.size, places, area],
  [15, 4059, 68, 7, 23, 92, 5570, 98363],
  'Reconcile totals and access notes before publishing',
)
if (process.argv.includes('--check')) {
  assert(document === original, 'Refresh the tables with node scripts/floor-audit.mjs')
} else if (document !== original) writeFileSync(file, document)
console.log(stops + ' floor links and ' + seen.size + ' classroom records checked.')
