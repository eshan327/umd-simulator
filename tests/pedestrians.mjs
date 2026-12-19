// node --test tests/pedestrians.mjs. Use real obstacle functions without rendering frames.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright'

async function source() {
  const id = 'campus-pedestrians'
  const result = await build({
    root: fileURLToPath(new URL('..', import.meta.url)),
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: id,
        resolveId: (key) => (key === id ? id : null),
        load: (key) =>
          key === id
            ? `
    export {Scene} from 'three'
    export {elevation} from '/src/world'
    export {fixtures} from '/src/fixtures'
    export {createLand} from '/src/land'
    export {createArchitecture} from '/src/architecture'
    export {createInterior} from '/src/interiors'
    export {grove} from '/src/grove'
    export {createFountain} from '/src/fountain'
    export {buildings} from '/src/campus'
    export {roster,schoolDay} from '/src/studentLife'
    export {positions} from '/src/studentMotion'
    export {walkNetwork,sample} from '/src/studentPaths'
    `
            : null,
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'Campus', inlineDynamicImports: true },
      },
    },
  })
  return result.output.find((c) => c.isEntry).code
}

function verify() {
  const {
    Scene,
    elevation,
    fixtures,
    createLand,
    createArchitecture,
    createInterior,
    grove,
    createFountain,
    buildings,
    roster,
    schoolDay,
    positions,
    walkNetwork,
    sample,
  } = window.Campus
  const scene = new Scene(),
    land = createLand(scene),
    arch = createArchitecture(scene, elevation)
  const trees = grove(scene, land, arch.blocked),
    details = fixtures(scene, land),
    pool = createFountain(scene, elevation)
  const blocked = (x, z, r) =>
    pool.inside(x, z, r) || arch.blocked(x, z, r) || trees.blocked(x, z, r) || details.blocked(x, z, r)
  const seat = pool.seats.find((s) => s.z < -5 && Math.abs(s.x - 52.48) < 0.5)
  const route = walkNetwork(blocked, land.paved),
    daily = schoolDay(buildings, seat, route, blocked)
  const paths = new Set(),
    people = roster(),
    errors = new Set(),
    at = positions(blocked)
  const fountain = { x: 62.3, z: 0.03 }
  const camera = { position: fountain }
  for (const b of buildings) {
    const r = route(fountain, b)
    if (!r) errors.add('unreachable entrance ' + b.code)
    else paths.add(r)
  }
  for (const date of ['2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17', '2026-10-19']) {
    daily(people, date, true)
    for (const p of people)
      for (let i = 0; i < p.stops.length - 1; i++) {
        const s = p.stops[i],
          next = p.stops[i + 1]
        if (s.travel) paths.add(s.travel)
        else if (!s.site.remote || !next.site.remote)
          errors.add(s.site.name + ' to ' + next.site.name + ' missing')
      }
  }
  for (const path of paths)
    for (let d = 0; d < path.length; d += 0.29) {
      const p = sample(path, d)
      if (blocked(p.x, p.z, 0.16)) errors.add('collision near ' + Math.round(p.x) + ',' + Math.round(p.z))
    }
  daily(people, '2026-10-14', true)
  const building = buildings.find((b) => b.code === 'TYD')
  let enrolled = 0,
    walking = 0,
    stairSteps = 0,
    rowSteps = 0
  const climbing = new Set()
  for (const floor of [building.entryFloor, 'G']) {
    const room = Object.assign(createInterior(building, floor), {
      building,
      floor,
    })
    if (floor === 'G') {
      const cohort = at(people, 13.3 * 3600, room, camera).filter(
        (p) => p.course === 'GVPT170' && p.activity === 'in class',
      )
      enrolled = cohort.length
      if (new Set(cohort.map((p) => p.seat)).size !== cohort.length) errors.add('shared lecture seat')
      if (cohort.filter((p) => p.seat?.aisleIndex > 0).length < 70)
        errors.add('no interior row participation')
      for (const p of cohort)
        if (!p.seat || room.zone(p.x, p.z) !== 'Lecture hall')
          errors.add(p.person.id + ' is outside the lecture hall (' + room.zone(p.x, p.z) + ')')
    }
    for (const start of [12.88 * 3600, 13.83 * 3600]) {
      for (let t = start; t < start + 450; t += 2) {
        for (const p of at(people, t, room, camera))
          if (Number.isFinite(p.gait)) {
            walking++
            // The stair enclosure and open doorway have their own collision
            // volumes in district.ts. A floor-only collision query treats
            // their bounding walls as solid.
            if (p.inStairs) {
              const side = Math.abs(room.zCore - p.z)
              const depth = -room.aisle + 1.82 - p.x
              if (side > 1.14 || depth < 0 || !Number.isFinite(p.y)) errors.add('outside stairwell')
              if (Math.abs(p.y) > 0.25) climbing.add(p.person.id)
              stairSteps++
              continue
            }
            if (p.inRow) rowSteps++
            if (floor === '1' && p.z > room.bridge - 0.6 && Math.abs(p.x) < 1.1 && p.z <= room.bridge)
              continue
            if (room.blocked(p.x, p.z, 0.17))
              errors.add(
                'interior walk blocked on floor ' +
                  floor +
                  ' near ' +
                  p.x.toFixed(1) +
                  ',' +
                  p.z.toFixed(1) +
                  ' (' +
                  p.person.id +
                  ' ' +
                  (p.inRow ? 'in row' : 'in corridor') +
                  ')',
              )
          }
      }
    }
    room.dispose()
  }
  let classes = 0
  for (const [date, course, code, floor, minute, count] of [
    ['2026-10-14', 'HIST254', 'SKN', 'G', 900, 9],
    ['2026-10-14', 'ANTH240', 'WDS', 'G', 1140, 6],
    ['2026-10-14', 'MATH140', 'HJP', 'G', 560, 12],
    ['2026-10-15', 'HIST250', 'ESJ', 'B', 885, 9],
    ['2026-10-15', 'HIST467', 'KEY', 'G', 714, 6],
    ['2026-10-15', 'ECON200', 'TYD', 'G', 800, 21],
    ['2026-10-16', 'HIST200', 'TLF', '2', 555, 6],
    ['2026-10-16', 'SPAN103', 'JMZ', 'G', 615, 6],
    ['2026-10-16', 'GVPT170', 'TYD', '1', 795, 61],
  ]) {
    daily(people, date, true)
    const b = buildings.find((b) => b.code === code)
    const room = Object.assign(createInterior(b, floor), {
      building: b,
      floor,
    })
    const list = at(people, minute * 60, room, camera)
    const group = list.filter((p) => p.course === course && p.activity === 'in class')
    const seats = list.map((p) => p.seat).filter(Boolean)
    if (new Set(seats).size !== seats.length) errors.add('shared seat for ' + course)
    if (group.length !== count) errors.add(course + ': expected ' + count + ', saw ' + group.length)
    if (!group.every((p) => p.seat)) errors.add(course + ': missing a seat')
    for (const p of group) {
      const meeting = p.person.stops.find((t) => t.meeting?.course === course)?.meeting
      if (!meeting || !p.seat) continue
      const assigned = p.seat.room ?? room.zone(p.x, p.z)
      if (assigned !== meeting.room)
        errors.add(course + ' expected ' + meeting.room + ' in ' + code + ', got ' + assigned)
    }
    if (course === 'ECON200' && !group.every((p) => room.zone(p.x, p.z) === 'Lecture hall'))
      errors.add('ECON200 outside lecture hall')
    if (course === 'GVPT170' && group.some((p) => room.zone(p.x, p.z) === 'Lecture hall'))
      errors.add('GVPT170 discussion in a lecture hall')
    classes++
    room.dispose()
  }
  return {
    stairSteps,
    rowSteps,
    climbing: climbing.size,
    errors: [...errors],
    paths: paths.size,
    enrolled,
    walking,
    doors: buildings.length,
    classes,
  }
}

test('student routes clear real outdoor objects and both floors of the Tydings class change', async (t) => {
  const code = await source()
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--disable-gpu'],
  })
  try {
    const page = await browser.newPage()
    await page.route('**/*', (route) =>
      route.request().resourceType() === 'document'
        ? route.fulfill({
            body: '<!doctype html><body></body>',
            contentType: 'text/html',
          })
        : route.abort(),
    )
    await page.goto('http://campus.test/')
    await page.addScriptTag({ content: code })
    const { errors, ...stats } = await page.evaluate(verify)
    t.diagnostic(JSON.stringify(stats))
    assert.deepEqual(errors, [])
    assert.ok(stats.stairSteps > 0 && stats.climbing > 150 && stats.rowSteps > 0)
    assert.ok(
      stats.enrolled >= 161 && stats.enrolled <= 225 && stats.walking > 0 && stats.paths >= stats.doors,
    )
  } finally {
    await browser.close()
  }
})
