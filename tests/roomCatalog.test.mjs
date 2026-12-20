import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildings } from '../src/campus.ts'
import { huddleRooms } from '../src/huddle.ts'
import { program } from '../src/interiorProgram.ts'
import { connectorCode, districtRooms, entryFor, floorRooms, roomMatches } from '../src/roomCatalog.ts'
import { areas } from '../src/visitAreas.ts'
import { between, floorHeight, floorLayout, landing, progressAt } from '../src/floorLevels.ts'

const building = (code) => buildings.find((b) => b.code === code)
const ids = (query) =>
  districtRooms(query).map(({ building, room }) => building.code + ' ' + (room.number || room.marker))

// Use the room plan, teaching inventory and service spaces as the independent
// inputs. No WebGL, 3D floor creation or private Facilities data are needed.
test('Every inventory room and additional service has its own searchable floor marker', () => {
  let inventory = 0,
    extras = 0
  for (const b of buildings)
    for (const floor of b.floors) {
      const id = b.code + '-' + floor
      const choices = floorRooms(b, floor)
      const layout = program(b, floor)
      assert.ok(choices.length, id)
      assert.equal(new Set(choices.map((c) => c.marker)).size, choices.length, id + ' duplicate marker')
      for (const c of choices) {
        assert.equal(c.floor, floor, id)
        assert.ok(roomMatches(b, c.label, floor).includes(c), id + ' ' + c.label)
        if (c.landing) assert.equal(c.number, '', id + ' numbered landing')
      }
      const expected = new Map()
      for (const s of layout.mapped.suites) expected.set(s.number, s.title)
      for (const slot of layout.slots) {
        if (!slot) continue
        if (slot.title === 'Huddle rooms') for (const h of huddleRooms) expected.set(h.number, h.number)
        else if (slot.style !== 'auditorium') expected.set(slot.title.split(' ')[0], slot.title)
      }
      for (const hall of [layout.halls?.west, layout.halls?.east])
        if (hall) expected.set(hall.number, b.code === 'TYD' ? 'Lecture hall' : hall.number)
      if (layout.halls?.hub)
        expected.set(layout.halls.hub.number, layout.halls.hub.number + ' · Lecture hall')
      const measured = new Set((areas[id] ?? []).map(([n]) => n))
      for (const [key, marker] of expected) {
        const numbered = /^B?\d{4}[A-Z]?$/.test(key)
        const query = b.code + ' ' + (numbered ? key : marker)
        const hits = districtRooms(query)
        assert.equal(hits.length, 1, query)
        const { building: site, room } = hits[0]
        assert.equal(site, b, query)
        assert.equal(room.floor, floor, query)
        assert.equal(room.marker, marker, query)
        assert.equal(room.number, numbered ? key : '', query)
        assert.ok(!room.landing, query)
        assert.deepEqual(roomMatches(b, numbered ? key : marker, floor), [room], query)
        if (measured.delete(key) || !layout.mapped.suites.some((s) => s.number === key)) inventory++
        else extras++
      }
      assert.equal(measured.size, 0, id + ' missing suite')
    }
  assert.deepEqual({ inventory, extras }, { inventory: 748, extras: 8 })
})

test('Exact room numbers beat suffixes, landing labels and call numbers', () => {
  for (const query of ['TYD 3108', 'LEE 0130', 'MCK 1100', 'KEY 2131', 'MMH 2411', 'MCK 4200'])
    assert.deepEqual(ids(query), [query])
  assert.deepEqual(ids('3108').sort(), ['KEY 3108', 'MMH 3108', 'TYD 3108'])
  assert.deepEqual(ids('MCK 5999'), [])
  assert.deepEqual(ids('6000'), [])
  assert.deepEqual(ids('ESJ 2101'), ['ESJ 2101'])
  assert.deepEqual(ids('ESJ 0201'), ['ESJ 0201'])
  assert.deepEqual(ids('ESJ B0201'), ['ESJ B0201'])
  assert.deepEqual(ids('MIT admissions'), ['MIT Undergraduate Admissions'])
  assert.deepEqual(ids('registration'), ['MIT 1113'])
  assert.deepEqual(ids('LEE student financial services'), ['LEE 1135'])
  assert.deepEqual(ids('lecture hall').length, 15)
  assert.equal(ids('MCK carrels').length, 90)
  assert.equal(ids('ESJ huddle rooms').length, 7)
  assert.equal(ids('McKeldin group study').length, 11)
  assert.deepEqual(ids('MCK booths'), ['MCK Conversation Room', 'MCK Focus Room'])
  const stacks = districtRooms('MCK PQ 6000')
  assert.ok(stacks.length > 0 && stacks.every(({ room }) => room.floor === '7' && room.number))
  const groups = districtRooms('MCK 2100')
  assert.ok(groups.length > 1 && groups.every(({ room }) => /^2100[A-Z]$/.test(room.number)))
  assert.deepEqual(roomMatches(building('MCK'), '2100M', '1'), [])
  assert.deepEqual(roomMatches(building('MCK'), '2100M', '0'), [])
})

test('Short room numbers suggest an existing leading zero before unrelated prefixes in both guides', () => {
  let ordinary = 0,
    basement = 0
  for (const b of buildings)
    for (const floor of b.floors)
      for (const room of floorRooms(b, floor)) {
        if (!/^B?0\d{3}[A-Z]?$/.test(room.number)) continue
        if (room.number.startsWith('B')) basement++
        else ordinary++
        const short = room.number.replace('0', '')
        const query = b.code + ' ' + short
        assert.equal(districtRooms(query)[0]?.room, room, query)
        assert.equal(roomMatches(b, short, floor)[0], room, query)
      }
  // The reconstruction kit counts only addresses starting with a literal zero.
  assert.deepEqual({ ordinary, basement }, { ordinary: 123, basement: 8 })
  assert.equal(ids('Tydings Hall room 130')[0], 'TYD 0130')
  assert.deepEqual(ids('JMZ 120'), ['JMZ 0120', 'JMZ 1204', 'JMZ 1205'])
  assert.equal(ids('120')[0].split(' ')[1], '0120')
  assert.deepEqual(ids('ADM 109 A'), ['ADM 0109A'])
  assert.deepEqual(ids('ESJB201'), ['ESJ B0201'])
  assert.deepEqual(ids('MCK PQ 600'), ids('MCK PQ 6000'))
})

test('Building names, formatted addresses, program and visitor aliases resolve to the right source marker', () => {
  const examples = {
    'TLF seminar 2100': 'TLF 2100',
    'TYD-0130': 'TYD 0130',
    'Tydings Hall room 0130': 'TYD 0130',
    MCK2100m: 'MCK 2100M',
    'McKeldin 1100 A': 'MCK 1100A',
    ESJB0322: 'ESJ B0322',
    'Jimenez 1109': 'JMZ 1109',
    'Jiménez Hall 1109': 'JMZ 1109',
    'H.J. Patterson ISSS': 'HJP 1126',
    'GVPT advising': 'TYD 3104',
    'Government and Politics advising': 'TYD 3104',
    'CHC IDCM': 'CHC 2117',
    'history advising': 'KEY 2131C',
    cashiering: 'LEE 1135',
    'Feller advising': 'TYD 2148',
    registrar: 'MIT 1113',
    ombuds: 'MMH 2110',
    OCC: 'SKN 2117',
    'agriculture advising': 'SYM 0107',
    'MCK coffee': 'MCK 1135',
    'MCK assistive': 'MCK 1103',
    'MCK recording': 'MCK 1100A',
    'library services desk': 'MCK Library Services Desk',
    'MCK maps and atlases': 'MCK 4200',
    'MCK central tables': 'MCK Reading Room',
    'Academy Loft': 'ESJ 2101',
    'Key connector': 'KEY Connector to Taliaferro Hall',
    'TLF passage': 'TLF Connector to Francis Scott Key Hall',
  }
  for (const [query, id] of Object.entries(examples)) assert.deepEqual(ids(query), [id], query)
})

test('The floor guide, search and saved views agree on the entrance floors', () => {
  const doors = new Set()
  for (const b of buildings) {
    for (const f of b.floors) {
      const target = entryFor(b, f)
      assert.equal(
        target,
        b.code === 'ESJ' ? { B: 'G', G: 'G', 1: '1', 2: '1', Loft: 'Loft' }[f] : b.code === 'SSU' ? f : b.entryFloor,
        b.code + ' ' + f,
      )
      assert.equal(entryFor(b, target), target)
      doors.add(b.code + ' ' + target)
      const link = connectorCode(b, f)
      if (link) assert.equal(connectorCode(building(link), f), b.code)
    }
    assert.equal(entryFor(b, 'not a floor'), undefined)
  }
  assert.equal(doors.size, 19)
})

test('Stair travel is reversible and reaches the exact elevation of each connected floor', () => {
  let pairs = 0
  for (const b of buildings) {
    const { floors, flights } = floorLayout(b)
    assert.deepEqual(
      floors,
      b.floors.filter((f) => f !== 'Loft'),
    )
    assert.equal(floorHeight(b, b.entryFloor), 0)
    for (const [i, floor] of floors.entries()) {
      const level = { building: b, floor }
      const up = between(level, 1)
      assert.equal(up?.floor, floors[i + 1])
      assert.equal(between(level, -1)?.floor, floors[i - 1])
      if (!up) continue
      const down = between({ building: b, floor: up.floor }, -1)
      assert.deepEqual(down, { ...up, floor })
      const { run, count, rise } = flights[i]
      assert.ok(Math.abs(floorHeight(b, up.floor) - floorHeight(b, floor) - up.h) < 1e-9)
      assert.equal(up.h, program(b, floor).ceiling + 0.3)
      assert.equal(up.run, count * 0.292)
      assert.ok(Math.abs(2 * count * rise - up.h) < 1e-9)
      for (const dir of [1, -1]) {
        assert.equal(progressAt(landing, dir, dir, run), 0)
        assert.equal(progressAt(landing + run + 0.1, dir, dir, run), 0.5)
        assert.equal(progressAt(landing, -dir, dir, run), 1)
      }
      pairs++
    }
  }
  assert.equal(pairs, 53)
  const esj = building('ESJ')
  assert.equal(floorHeight(esj, 'Loft'), floorHeight(esj, '2'))
  assert.equal(between({ building: esj, floor: 'Loft' }, 1), undefined)
})
