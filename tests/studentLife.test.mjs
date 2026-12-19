import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { buildings, hours } from '../src/campus.ts'
import { roster, schoolDay } from '../src/studentLife.ts'
import { positions } from '../src/studentMotion.ts'
import { attends, isFallClassDay, meetings, todaysMeetings } from '../src/studentCourses.ts'
import { journeys } from '../src/studentTime.ts'
import { companions } from '../src/studentRiders.ts'
import { walkNetwork, sample } from '../src/studentPaths.ts'
import {
  bodyTime,
  cycle,
  study,
  studyPeriod,
  studyStart,
  frameCount,
  steps,
} from '../src/studentAnimation.ts'

test('fractional walking and seated poses interpolate across loop seams for every student', () => {
  for (const person of roster()) {
    const phase = bodyTime(0, person.index)
    const end = studyStart + cycle(phase, studyPeriod, study)
    const next = studyStart + cycle(bodyTime(1 / 60, person.index), studyPeriod, study)
    assert.notEqual(next, end)
    assert.ok(Math.floor(end) + 1 < frameCount && Math.floor(next) + 1 < frameCount)
  }
  assert.equal(cycle(0, studyPeriod, study), 0)
  assert.equal(cycle(studyPeriod, studyPeriod, study), 0)
  assert.ok(cycle(-0.001, 1, steps) > steps - 1)
  assert.ok(cycle(0.001, 1, steps) < 1)
})

const free = () => false
const network = walkNetwork(free, () => true)
test('student assets are versioned, credited and include the shared garment regions', () => {
  const dir = new URL('../public/assets/people/', import.meta.url)
  const credits = readFileSync(new URL('CREDITS.txt', dir), 'utf8')
  const src = readFileSync(new URL('../src/students.ts', import.meta.url), 'utf8')
  const files = readdirSync(dir).filter((file) => file.endsWith('.glb'))
  assert.equal(files.length, 2)
  for (const name of files) {
    const buffer = readFileSync(new URL(name, dir))
    const hash = createHash('sha256').update(buffer).digest('hex')
    assert.ok(name.endsWith('-' + hash.slice(0, 8) + '.glb'))
    assert.ok(credits.includes(name) && credits.includes(hash))
    assert.ok(src.includes(name.slice(0, -4)))
    const gltf = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)))
    const m = gltf.meshes[0].primitives[0]
    assert.ok(gltf.accessors[m.indices].count <= 30000)
    assert.equal(gltf.accessors[m.attributes._SURFACE].count, gltf.accessors[m.attributes.POSITION].count)
    assert.ok(gltf.animations.some((a) => a.name === 'walk'))
  }
})
const day = schoolDay(buildings, undefined, network)
const camera = { position: { x: 500, z: 500 } }
const tyd = buildings.find((b) => b.code === 'TYD')
const fakeFloor = (floor) => ({
  building: tyd,
  floor,
  lanes: [
    [
      { x: 0, z: 6 },
      { x: 0, z: -6 },
    ],
  ],
  transitions: [{ kind: 'lift', x: 0, z: -4 }],
  seats: Array.from({ length: 240 }, (_, i) => ({
    x: (i % 6) - 3,
    y: 0.46,
    z: Math.floor(i / 20),
    yaw: 0,
  })),
})

test('fictional identities and friendships persist across dates, with valid schedules and building hours', () => {
  const people = roster()
  const ids = people.map((p) => [p.id, p.name, p.friend])
  assert.equal(new Set(people.map((p) => p.name)).size, people.length)
  assert.equal(new Set(people.map((p) => p.id)).size, people.length)
  for (const date of ['2026-10-12', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17', '2026-10-18']) {
    day(people, date, true)
    assert.deepEqual(
      people.map((p) => [p.id, p.name, p.friend]),
      ids,
    )
    const desks = new Map()
    for (const person of people) {
      assert.ok(
        people.some(
          (p) => p.group === person.group && p.name.startsWith(person.friend + ' ') && person.id !== p.id,
        ),
      )
      assert.ok(person.stops[0].site.remote)
      assert.equal(person.stops[0].from, 0)
      assert.equal(person.stops.at(-1).site, person.stops[0].site)
      for (const [i, s] of person.stops.entries()) {
        assert.ok(s.from < s.to && s.to <= 86400)
        const next = person.stops[i + 1]
        if (next) {
          assert.ok(s.travel || (s.site.remote && next.site.remote))
          assert.ok(Math.abs(next.from - s.to - (s.travel?.length ?? 0) / person.speed) < 1e-5)
        }
        const b = s.site.building
        if (!b) continue
        const [start, end] = hours(b, date)
        assert.ok(s.from >= start * 3600 && s.to <= end * 3600)
        if (s.action === 'in class') {
          assert.ok(s.from < s.scheduled + (s.course === 'GVPT170' ? 106 : 0) && s.to >= s.scheduled + 3000)
          assert.notEqual(b.kind, 'admin')
        }
        const key = [b.id, s.floor, s.seatIndex].join('/')
        const visits = desks.get(key) ?? []
        assert.ok(visits.every((other) => other.from >= s.to || other.to <= s.from))
        visits.push(s)
        desks.set(key, visits)
      }
    }
  }
})

test('GVPT170 travelers cross the threshold, change floors and leave after the lecture', () => {
  const people = roster(),
    at = positions(free)
  const ground = fakeFloor('G'),
    lobby = fakeFloor('1')
  const cohort = (room, t) => at(people, t, room, camera).filter((p) => p.course === 'GVPT170')
  day(people, '2026-10-14', true)
  const noon = 13 * 3600
  const attending = cohort(ground, noon + 1200)
  assert.ok(attending.length >= 161 && attending.length <= 225)
  assert.equal(new Set(attending.map((p) => p.person.id)).size, attending.length)
  assert.equal(new Set(attending.map((p) => p.seat)).size, attending.length)
  assert.ok(attending.every((p) => p.activity === 'in class' && p.seat))
  assert.equal(cohort(ground, noon + 3400).length, 0)
  const { person, seat } = attending[0],
    stop = person.stops.find((s) => s.course === 'GVPT170')
  const find = (scene, time) => cohort(scene, time).find((p) => p.person === person)
  assert.ok(find(null, stop.from - 1))
  assert.ok(find(lobby, stop.from + 1))
  assert.ok(!find(ground, stop.from + 1))
  assert.ok(find(ground, stop.from + 40))
  assert.ok(find(lobby, stop.to - 1))
  assert.ok(find(null, stop.to + 1))
  const waiting = at(people, noon + 1200, ground, camera, seat).find((p) => p.person === person)
  assert.ok(!waiting.seat && waiting.activity === 'waiting')
  day(people, '2026-10-15', true)
  assert.equal(cohort(ground, noon + 1200).length, 0)
  day(people, '2026-10-16', true)
  assert.ok(cohort(ground, 9.2 * 3600).length > 0)
})

test('revisiting the same hour reproduces the same motions, with lawn activity in fair weather', () => {
  const people = roster(),
    at = positions(free)
  const active = (hour) =>
    at(people, hour * 3600, null, camera).map((p) => [p.person.id, p.x, p.z, p.activity])
  day(people, '2026-10-14', true)
  const first = active(15.25)
  assert.equal(first.filter((p) => p[3] === 'playing catch').length, 2)
  assert.ok(active(12.87).length > first.length)
  day(people, '2026-10-14', false)
  assert.ok(active(15.25).every((p) => p[3] !== 'playing catch'))
  day(people, '2026-10-14', true)
  assert.deepEqual(active(15.25), first)
})

test('outdoor routes detour around a blocked fountain and reach all door approaches', () => {
  const blocked = (x, z, r) => x > -0.4 - r && x < 74.3 + r && z > -6 - r && z < -0.85 + r
  const route = walkNetwork(blocked, () => true)
  for (const b of buildings) {
    const r = route({ x: 62.3, z: 0.03 }, b)
    assert.ok(r, b.name)
    assert.equal(r.points.at(-1), b)
    for (let m = 0; m < r.length; m += 0.3) {
      const p = sample(r, m)
      assert.ok(!blocked(p.x, p.z, 0.17))
    }
  }
})

test('public meeting samples have the correct building, floor, section and duration', () => {
  const people = roster(),
    seen = new Set()
  for (const date of ['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23']) {
    day(people, date, true)
    const slots = people.flatMap((p) => p.stops).filter((s) => s.meeting)
    const schedule = todaysMeetings(date)
    const daySeed = Date.parse(date + 'T00:00Z') / 86400000
    const expected = (m) => people.filter((p) => attends(m, p.ticket, daySeed))
    assert.equal(
      slots.length,
      schedule.reduce((n, m) => n + expected(m).length, 0),
    )
    for (const m of schedule) {
      seen.add(m)
      const cohort = slots.filter((s) => s.meeting === m)
      assert.equal(cohort.length, expected(m).length)
      assert.ok(cohort.length > 0 && cohort.length <= m.count)
      if (m.course === 'GVPT170') assert.ok(m.count === 25 && cohort.length >= 19)
      for (const s of cohort) {
        assert.equal(s.course, m.course)
        assert.equal(s.site.building.code, m.building)
        assert.ok(s.site.building.floors.includes(s.floor))
        assert.equal(s.floor, m.floor)
        assert.equal(s.scheduled, m.start * 60)
        const big = m.course === 'GVPT170' && !m.discussion
        assert.ok(s.from <= s.scheduled + (big ? 105 : -90))
        assert.ok(s.to >= m.end * 60 && s.to <= m.end * 60 + (big ? 280 : 180))
      }
    }
  }
  assert.equal(seen.size, meetings.length)
  assert.equal(new Set(meetings.map((m) => m.course)).size, 9)
  const thursday = todaysMeetings('2026-10-15').filter((m) => m.course === 'ECON200')
  assert.deepEqual(
    thursday.map((m) => [m.start, m.end]),
    [
      [570, 645],
      [660, 735],
      [750, 825],
    ],
  )
  const friday = todaysMeetings('2026-10-16').filter((m) => m.course === 'GVPT170')
  assert.deepEqual(
    friday.map((m) => [m.section, m.start, m.room]),
    [
      ['0101', 540, '0101'],
      ['0102', 600, '0111'],
      ['0103', 780, '1101'],
      ['0104', 540, '0102'],
      ['0105', 600, '1101'],
      ['0106', 780, '1102'],
      ['0107', 600, '1102'],
      ['0108', 780, '1118'],
      ['0109', 840, '1118'],
    ],
  )
  assert.ok(!todaysMeetings('2026-10-14').some((m) => m.course === 'HIST200'))
})

test('attendance is stable after reordering, includes tardy arrivals and disperses over several minutes', () => {
  const students = roster()
  const reports = () => {
    day(students, '2026-10-14', true)
    return students
      .flatMap((p) =>
        p.stops.filter((s) => s.course === 'GVPT170').map((s) => [p.id, s.meeting.section, s.from, s.to]),
      )
      .sort()
  }
  const before = reports()
  assert.ok(before.length > 160 && before.length < 225)
  assert.ok(before.some((r) => r[2] > 13 * 3600))
  const exits = before.map((r) => r[3]).sort((a, b) => a - b)
  assert.ok(exits.at(-1) - exits[0] > 150)
  assert.ok(exits.every((t, i) => i === 0 || t - exits[i - 1] > 0.9))
  students.reverse()
  assert.deepEqual(reports(), before)
})

test('preview is reversible, forward skips retain a delay and rewinds and view links reset motion', () => {
  const person = roster()[0],
    clock = journeys()
  const date = '2026-10-14'
  clock.advance(date, 86394)
  clock.pause(person, 12)
  clock.preview(true)
  clock.advance(date, 81500)
  assert.equal(clock.localTime(person), 86394)
  clock.preview(false)
  clock.jump('forward')
  clock.advance('2026-10-15', 10)
  assert.equal(clock.localTime(person), -2)
  assert.ok(!clock.paused(person))
  clock.jump('rewind')
  clock.advance(date, 86396)
  assert.equal(clock.localTime(person), 86396)
  clock.pause(person, 6)
  clock.jump('share')
  clock.advance(date, 86398)
  assert.equal(clock.localTime(person), 86398)
})

test('a shared car has bounded capacity and preserves IDs, altitude and an overflow queue', () => {
  const people = roster().slice(0, 4),
    clock = journeys(),
    riders = companions(clock)
  const room = { ...fakeFloor('1'), zCore: -4, aisle: 2.8 }
  const car = {
    code: 'TYD',
    from: '1',
    to: 'G',
    progress: 0,
    offset: 0,
    phase: 'waiting',
    passengers: [],
  }
  const poses = () =>
    people.map((person, i) => ({
      person,
      x: 0.2 * i,
      z: -4,
      transfer: 'lift',
      floor: 'G',
    }))
  clock.advance('2026-10-14', 120)
  riders.ride(car)
  riders.update(poses(), room, 120)
  assert.deepEqual(car.passengers, [0, 1, 2])
  assert.ok(clock.paused(people[3]))
  car.offset = -1.8
  car.phase = 'moving'
  const moving = poses()
  riders.update(moving, room, 125)
  assert.equal(moving.filter((p) => p.y === -1.8).length, 3)
  assert.equal(new Set(moving.map((p) => p.person.id)).size, 4)
  car.offset = 0
  car.phase = 'arrived'
  car.progress = 1
  const arrival = []
  riders.update(arrival, { ...room, floor: 'G' }, 128)
  assert.deepEqual(
    arrival.map((p) => p.person.id),
    people.slice(0, 3).map((p) => p.id),
  )
})

test('selected courses only run on instructional days in fall 2026', () => {
  assert.ok(isFallClassDay('2026-08-31') && isFallClassDay('2026-12-11'))
  const people = roster()
  for (const date of [
    '2026-08-28',
    '2026-09-07',
    '2026-10-12',
    '2026-10-13',
    '2026-10-17',
    '2026-11-25',
    '2026-11-26',
    '2026-11-27',
    '2026-12-14',
  ]) {
    day(people, date, true)
    assert.equal(isFallClassDay(date), false)
    assert.ok(people.every((p) => p.stops.every((s) => !s.meeting && !s.course)))
  }
})

test('a 75-minute seminar keeps its group until the public end time', () => {
  const people = roster(),
    at = positions(free)
  const room = {
    ...fakeFloor('G'),
    building: buildings.find((b) => b.code === 'SKN'),
  }
  day(people, '2026-10-14', true)
  const group = (minute) => at(people, minute * 60, room, camera).filter((p) => p.course === 'HIST254')
  assert.equal(group(14 * 60 + 68).filter((p) => p.activity === 'in class').length, 9)
  assert.equal(group(15 * 60 + 22).length, 0)
})

test('mid-class walks and reading breaks keep the Mall active without new identities or missed classes', (t) => {
  const blocked = (x, z, r) => x > -0.4 - r && x < 74.3 + r && z > -6 - r && z < -0.85 + r
  const schedule = schoolDay(
    buildings,
    undefined,
    walkNetwork(blocked, () => true),
    blocked,
  )
  const people = roster(),
    at = positions(blocked)
  const near = (p) => p.x > -18 && p.x < 92 && Math.abs(p.z + 3.5) < 22
  const inBounds = (p) => Math.abs(p.x) < 310 && p.z > -190 && p.z < 170
  const onMall = (p) => p.x > -205 && p.x < 199 && Math.abs(p.z) < 53
  const walking = (p) => Number.isFinite(p.gait)
  const sampleMinutes = [620, 680, 740, 801, 860, 915]
  assert.equal(people.length, 432)
  for (const date of ['2026-10-14', '2026-10-15', '2026-10-16', '2026-10-19', '2026-10-20']) {
    schedule(people, date, true)
    const courses = () =>
      people.flatMap((p) => p.stops.filter((s) => s.meeting).map((s) => [p.id, s.course, s.from, s.to]))
    const before = courses()
    const book = new Map()
    for (const person of people)
      for (const s of person.stops) {
        if (s.site.building || s.site.remote || person.index < 108) continue
        assert.ok(!person.desk && !person.stops.some((t) => t.meeting))
        const key = s.site.x + '/' + s.site.z
        const slots = book.get(key) ?? []
        assert.ok(
          slots.every((other) => other.from >= s.to || s.from >= other.to),
          date + ' overlapping breaks at ' + key,
        )
        slots.push(s)
        book.set(key, slots)
      }
    const counts = sampleMinutes.map((m) => {
      const poses = at(people, m * 60, null, camera).filter(inBounds)
      const fountain = poses.filter(near)
      return [
        poses.filter(walking).length,
        poses.filter(onMall).length,
        fountain.length,
        fountain.filter(walking).length,
      ]
    })
    t.diagnostic(
      date +
        ' walkers / Mall total / fountain total / fountain walkers ' +
        counts.map((c) => c.join('/')).join(' '),
    )
    assert.ok(
      counts.every((c) => c[1] >= 6 && c[2] >= 1),
      date + ' empty lawns',
    )
    assert.ok(counts.filter((c) => c[3] > 0).length >= 3, date + ' no passing walkers')
    let quiet = 0
    for (let m = 590; m < 920; m += 2) {
      const poses = at(people, m * 60, null, camera)
      if (!poses.some(near)) quiet++
    }
    assert.ok(quiet <= 16, date + ' empty fountain for more than 10% of midday samples')
    if (date === '2026-10-14') {
      const theo = at(people, 915 * 60, null, camera).find((p) => p.person.name === 'Theo Chang')
      assert.equal(theo?.activity, 'chatting')
      assert.equal(theo?.x, 48.14)
      assert.equal(theo?.z, 6.11)
    }
    schedule(people, date, false)
    assert.deepEqual(courses(), before)
    assert.ok(at(people, 801 * 60, null, camera).every((p) => !p.lawn))
  }
})
