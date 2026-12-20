// Node 24. Run from the umd-simulator repository root. No network and no writes.
// Review the adapter whenever the runtime's local-to-world transform changes.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
if (args.includes('--help')) {
  console.log(
    'node scripts/registration-audit.mjs [--repo=DIR] [--json] [--check=BASELINE.json] [--self-test] [--verify-runtime]',
  )
  process.exit(0)
}
for (const flag of args)
  assert(/^(--(json|self-test|verify-runtime)|--(repo|check)=.+)$/.test(flag), 'Unknown option ' + flag)
const value = (name) => args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3)
const load = (name) => import(pathToFileURL(resolve(value('repo') ?? '.', 'src', name + '.ts')).href)
const json = (name) => JSON.parse(readFileSync(name, 'utf8'))

// Snapshot-specific join to the county's 2023 polygons, keyed by game code.
// Two pairs of buildings share a county shape. This makes the test permissive.
// Recheck these IDs if the source is re-extracted, especially if object IDs change.
const footprintIds = {
  ADM: 29055,
  CHC: 13562,
  HJP: 29164,
  JMZ: 91325,
  KEY: 29168,
  LEE: 29124,
  MIT: 29112,
  MMH: 29109,
  SKN: 29169,
  SYM: 29052,
  TLF: 29168,
  TYD: 29047,
  WDS: 29169,
}
const metric = 'PG-2023/room-center/outside-distance-m/v1'
const round = (v) => Math.round(v * 1000) / 1000
// Positive outside, negative inside, zero for the boundary. Use even-odd rings,
// including holes. Calculate distance to the closest point on any segment.
function distance([x, z], rings) {
  let smallest = Infinity,
    inside = false
  for (const points of rings) {
    assert(points.length >= 3)
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [a, b] = points[j],
        [c, d] = points[i]
      const dx = c - a,
        dz = d - b
      if (b > z !== d > z && x < a + ((z - b) * dx) / dz) inside = !inside
      const q = (x - a) * dx + (z - b) * dz
      const t = Math.min(1, Math.max(0, q / (dx * dx + dz * dz || 1)))
      smallest = Math.min(smallest, Math.hypot(x - a - t * dx, z - b - t * dz))
    }
  }
  assert(Number.isFinite(smallest))
  return smallest < 1e-7 ? 0 : inside ? -smallest : smallest
}
// Inward-facing frame. site angle defines the outward normal (c, -s).
// X goes along the facade. Positive local Z goes back out of the building.
function toWorld({ x, z, c, s }, u, v) {
  return [x - s * u + c * v, z - c * u - s * v]
}
function frame(site, stairSection) {
  const { c, s, back } = stairSection(site, () => 0)
  // src/archEntries.ts and src/exteriorDoors.ts. Only regular doors in this cohort.
  assert.notEqual(site.style, 'glass', 'Review glass entrance transform')
  const at = back + 0.485
  return { c, s, x: site.x + c * at, z: site.z - s * at }
}
function compare(base, now) {
  assert.equal(base.metric, metric)
  const diffs = []
  for (const k of base.floors) if (!now.floors.includes(k)) diffs.push('Missing floor ' + k)
  for (const [code, polygon] of Object.entries(base.links)) {
    if (now.links[code] !== polygon) diffs.push('Recheck source join ' + code)
  }
  for (const k of Object.keys(base.rooms))
    if (!Object.hasOwn(now.rooms, k)) diffs.push('Missing room ' + k)
  for (const [k, metres] of Object.entries(now.rooms)) {
    const prev = base.rooms[k] ?? 0
    if (metres > 0 && (prev === 0 || metres > prev + 0.25))
      diffs.push(k + ' outside by ' + metres + ' m, baseline ' + prev + ' m')
  }
  return diffs
}

// Optional proof that the lightweight Node adapter agrees with actual doorways.
// In-memory Vite/Chromium fixture, following the pattern in tests/route.mjs.
async function verifyRuntime(points) {
  const root = resolve(value('repo') ?? '.')
  const fromRoot = createRequire(resolve(root, 'package.json'))
  const { build } = await import(pathToFileURL(fromRoot.resolve('vite')).href)
  const { chromium } = fromRoot('playwright')
  const id = 'verify-registration'
  const built = await build({
    root,
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: id,
        resolveId: (n) => (n === id ? id : null),
        load: (n) =>
          n !== id
            ? null
            : `
        export { Scene, Texture, TextureLoader } from 'three'
        export { createArchitecture } from '/src/architecture'
        export { elevation } from '/src/world'
        export { createLand } from '/src/land'
        export { toGround } from '/src/portals'
        export { buildings } from '/src/campus'
        export { program } from '/src/interiorProgram'
      `,
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'AuditRuntime', inlineDynamicImports: true },
      },
    },
  })
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || undefined,
  })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: built.output.find((x) => x.isEntry).code })
    const coords = await page.evaluate((codes) => {
      const {
        Scene,
        Texture,
        TextureLoader,
        createArchitecture,
        elevation,
        createLand,
        toGround,
        buildings,
        program,
      } = window.AuditRuntime
      TextureLoader.prototype.load = () => new Texture()
      const scene = new Scene()
      createLand(scene)
      const { doors } = createArchitecture(scene, elevation)
      const actual = {}
      for (const b of buildings.filter((b) => codes.includes(b.code))) {
        const eligible = doors.filter((d) => d.code === b.code)
        if (eligible.length !== 1)
          throw Error('New entrance model needs explicit transform for ' + b.code)
        for (const level of b.floors) {
          const plan = program(b, level)
          for (const room of [...plan.mapped.suites, ...plan.mapped.classrooms]) {
            const { x, z } = toGround(eligible[0], room.x, room.z - plan.frame.bridge)
            actual[b.code + '-' + level + '/' + room.number] = [x, z]
          }
        }
      }
      return actual
    }, Object.keys(footprintIds))
    assert.deepEqual(Object.keys(coords).sort(), Object.keys(points).sort())
    for (const [id, [x, z]] of Object.entries(coords)) {
      assert(
        Math.hypot(x - points[id][0], z - points[id][1]) < 1e-6,
        'Runtime transform mismatch for ' + id,
      )
    }
    console.error('Matched runtime doorway transforms for ' + Object.keys(coords).length + ' centers.')
  } finally {
    await browser.close()
  }
}

if (args.includes('--self-test')) {
  const l = [
    [0, 0],
    [6, 0],
    [6, 2],
    [2, 2],
    [2, 6],
    [0, 6],
    [0, 0],
  ]
  const hole = [
    [0.5, 0.5],
    [1.5, 0.5],
    [1.5, 1.5],
    [0.5, 1.5],
  ]
  assert.equal(distance([4, 4], [l]), 2)
  assert.equal(distance([1, 1], [l]), -1)
  assert.equal(distance([1, 1], [l, hole]), 0.5)
  assert.equal(distance([0, 0], [l]), 0)
  assert.equal(distance([9, 6], [l]), 5)
  assert.deepEqual(toWorld({ x: 1, z: 1, c: 0, s: -1 }, 2, -3), [3, -2])
  assert.deepEqual(toWorld({ x: 1, z: 1, c: 1, s: 0 }, 2, -3), [-2, -1])
  const a = { metric, floors: ['A'], links: { A: 1 }, rooms: { a: 1, b: 0, c: 0 } }
  assert.equal(compare(a, a).length, 0)
  assert.equal(compare(a, { ...a, rooms: { a: 0.5, b: 0, c: 0 } }).length, 0)
  assert.equal(compare(a, { ...a, rooms: { a: 1.3, b: 0.1, d: 2 } }).length, 4)
  console.log('Geometry and regression fixtures passed.')
  process.exit(0)
}
const { buildings } = await load('campus')
const { fronts, stairSection } = await load('entryGrade')
const { registeredFloors } = await load('registeredFloors')
const { program } = await load('interiorProgram')
const county = json(resolve(value('repo') ?? '.', 'study/data/buildings.json'))
const report = { metric, links: footprintIds, floors: Object.keys(registeredFloors).sort(), rooms: {} }
const points = {}
const stats = []
for (const key of report.floors)
  assert(Object.hasOwn(footprintIds, key.split('-')[0]), 'Map new floor ' + key)
for (const [code, id] of Object.entries(footprintIds)) {
  const b = buildings.find((b) => b.code === code)
  const doors = fronts.filter((f) => f.code === code)
  assert.equal(doors.length, 1, 'Reconcile the canonical frame for ' + code)
  const door = frame(doors[0], stairSection)
  const matches = county.filter((f) => f.id === id && f.code === 2201)
  assert.equal(matches.length, 1, 'Review ' + code + ' polygon join')
  // County plan XY is east/north. World coordinates are east/south.
  const rings = matches[0].xy.map((r) => r.map(([x, north]) => [x, -north]))
  assert(Math.abs(distance([door.x, door.z], rings)) < 15, 'Inspect sill or join for ' + code)
  const floors = report.floors.filter((k) => k.startsWith(code + '-'))
  assert(floors.length && b, 'Missing coverage for ' + code)
  let n = 0,
    out = 0,
    beyondTwo = 0,
    worst = 0
  for (const key of floors) {
    const floor = key.slice(code.length + 1)
    const plan = program(b, floor).mapped
    // Program calculates true modeled centers from teaching-room door lines.
    for (const r of [...plan.suites, ...plan.classrooms]) {
      const name = key + '/' + r.number
      assert(!Object.hasOwn(report.rooms, name), 'Duplicate ' + name)
      const p = toWorld(door, r.x, r.z - plan.bridge)
      points[name] = p
      const miss = Math.max(0, distance(p, rings))
      report.rooms[name] = round(miss)
      n++
      if (miss > 0) out++
      if (miss > 2) beyondTwo++
      worst = Math.max(worst, miss)
    }
  }
  stats.push({
    code,
    source: id,
    floors: floors.length,
    centers: n,
    outside: out,
    over2m: beyondTwo,
    maxMeters: round(worst),
  })
}
if (args.includes('--verify-runtime')) await verifyRuntime(points)
if (args.includes('--json')) console.log(JSON.stringify(report, null, 2))
else {
  console.table(stats)
  const all = Object.values(report.rooms)
  console.log(
    report.floors.length + ' registered floors, ' + all.length + ' mapped suite and classroom centers.',
  )
  console.log(
    all.filter((m) => m > 0).length +
      ' outside, ' +
      all.filter((m) => m > 2).length +
      ' more than 2 m outside.',
  )
  console.log('Screening only. MCK, ESJ and SSU use specialized plans outside this comparison.')
  console.log(
    'Inspect shared polygons, upper-floor projections, remodeling and uncertain transforms before editing.',
  )
}
if (value('check')) {
  const changes = compare(json(value('check')), report)
  if (changes.length) {
    console.error(
      'Review flagged differences. Do not auto-fit rooms to the polygon.\n' + changes.join('\n'),
    )
    process.exitCode = 1
  } else console.error('No new disagreements against the selected baseline.')
}
