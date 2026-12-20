import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildings } from '../src/campus.ts'
import { fronts, stairSection } from '../src/entryGrade.ts'
import { floorHeight } from '../src/floorLevels.ts'
import { program } from '../src/interiorProgram.ts'
import { elevation } from '../src/world.ts'
import footprints from '../study/data/buildings.json' with { type: 'json' }
import shells from '../study/data/shells.json' with { type: 'json' }
import { oldHallViews, updatedHallView } from '../src/hallViews.ts'
import { surveyViews } from '../scripts/survey-views.mjs'
import { shellBuilding } from '../src/facades.ts'

// Compare a section through the two measured facade setbacks. Work relative
// to the gable, not the finished door projection or an assumed wall thickness.
// See docs/hall-alignment.md for limitations, including the areas fitted to room inventory.
for (const [code, polygon, shell] of [
  ['SYM', 29052, 458069],
  ['TYD', 29047, 458067],
]) {
  const building = buildings.find((b) => b.code === code)
  const entry = fronts.find((d) => d.code === code)
  const { c, s, upper } = stairSection(entry, elevation)
  const local = (x, z) => [-s * (x - entry.x) - c * (z - entry.z), c * (x - entry.x) - s * (z - entry.z)]
  const [ring] = footprints.find((r) => r.id === polygon).xy.map((r) => r.map(([x, n]) => local(x, -n)))
  function section(x) {
    const depths = []
    for (let i = 1; i < ring.length; i++) {
      const [a, p] = ring[i - 1],
        [b, q] = ring[i]
      if (a > x !== b > x) depths.push(p + ((q - p) * (x - a)) / (b - a))
    }
    return Math.max(...depths)
  }

  test(code + ' preserves the projecting portico and set-back walls on each side', () => {
    assert.equal(shellBuilding(shell, entry.z), code)
    for (const floor of building.floors) {
      const { wings, bridge } = program(building, floor).mapped
      const front = (x) => Math.max(...wings.filter(([a, , b]) => a < x && b > x).map((w) => w[3]))
      assert.equal(front(0), bridge)
      for (const x of [-9, 9]) {
        // The central landing remains wider than the surveyed porch. Check
        // the flanking walls outside the landing and before either return.
        const difference = front(x) - bridge - (section(x) - section(0))
        assert(Math.abs(difference) < 0.35, code + ' ' + floor + ', x=' + x + ', setback error ' + difference)
      }
    }
  })

  test(code + ' stair and lift landings stack relative to the same entrance on every floor', () => {
    const {
      core: [sx, lx, z],
      bridge,
    } = program(building, building.entryFloor).mapped
    let last = -Infinity
    for (const floor of building.floors) {
      const plan = program(building, floor).mapped
      const [stairs, lift, depth] = plan.core
      // Both stairs are west of the elevator in the campus frame. A visitor
      // entering through the north courtyard in Tydings sees the stair on the right.
      assert(-s * stairs < -s * lift, code + ' ' + floor + ' stair must be west of lift')
      assert.equal(plan.coreSign, code === 'TYD' ? -1 : 1)
      assert.equal(stairs, sx)
      assert.equal(lift, lx)
      assert(Math.abs(depth - plan.bridge - (z - bridge)) < 1e-6)
      const y = upper + floorHeight(building, floor)
      assert(y > last)
      last = y
    }
  })

  if (code === 'TYD')
    test('TYD 4 and 5 follow the long upper bar of the shell, without the short wings', () => {
      const vertices = shells.find((r) => r.id === shell).xyz
      for (const floor of ['4', '5']) {
        const plan = program(building, floor).mapped
        // The shorter wings end below the top. Keep the upper bar within
        // the long east/west wall span in the 2020 shell.
        const end = []
        for (let i = 0; i < vertices.length; i += 3) {
          const [x, z] = local(vertices[i], vertices[i + 2])
          if (Math.abs(x) > 30 && z < -20) end.push([x, z])
        }
        const west = Math.min(...end.map(([x]) => x))
        const east = Math.max(...end.map(([x]) => x))
        const rear = Math.min(...end.map(([, z]) => z))
        assert(Math.abs(Math.min(...plan.wings.map(([x]) => x)) - west) < 0.5)
        assert(Math.abs(Math.max(...plan.wings.map(([, , x]) => x)) - east) < 0.5)
        // The rear wall is offset from the gable datum by the finished
        // threshold. Include that offset before comparing distances.
        const sill = stairSection(entry, elevation).back + 0.485
        assert(
          Math.abs(
            sill + Math.min(...plan.wings.filter(([a]) => a < -20).map(([, z]) => z)) - plan.bridge - rear,
          ) < 0.5,
        )
      }
    })
}

test('Symons wraps the west court, with 0200 at the far end of the north arm', () => {
  const building = buildings.find((b) => b.code === 'SYM')
  for (const f of building.floors) {
    const p = program(building, f).mapped
    const includes = (x, z) => p.wings.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)
    assert(includes(15, -30) && !includes(-15, -30))
    assert(includes(-18, -60) && includes(-18, 0))
  }
  const p = program(building, 'G').mapped
  const by = (id) => [...p.suites, ...p.classrooms].find((q) => q.number === id)
  const nw = by('0200')
  assert(nw.transverse && nw.s === -1 && nw.x < -10 && nw.z < -50)
  for (const n of ['0202', '0203']) {
    assert(nw.x < by(n).x && by(n).x < by('0209').x && by(n).x < by('0215').x)
  }
  assert(by('0215').z < by('0209').z)
})

test('Tydings wraps the north court and 0130 descends toward the Mall', () => {
  const building = buildings.find((b) => b.code === 'TYD')
  for (const f of building.floors) {
    const p = program(building, f).mapped
    for (const x of [-20, 20])
      assert.equal(
        p.wings.some(([a, , c, d]) => a < x && x < c && d > p.bridge + 10),
        !['4', '5'].includes(f),
      )
    assert(p.core[2] < 0)
  }
  const p = program(building, 'G').mapped
  const hall = p.classrooms.find((q) => q.number === '0130')
  assert(hall.x > 10 && hall.s === 1 && hall.door < hall.z && hall.z + hall.d / 2 > p.bridge)
  const one = program(building, '1').mapped
  const by = (id) => [...one.suites, ...one.classrooms].find((q) => q.number === id)
  assert(by('1102').x > 0 && by('1101').x < 0)
  assert(by('1132').x > by('1136').x && by('1132').z > by('1118').z)
})

test('Every historic Symons and Tydings camera lands on its corresponding new viewpoint', () => {
  const cameras = surveyViews({ bounds: false })
  let rooms = 0
  for (const [key, origins] of Object.entries(oldHallViews)) {
    const [code, floor] = key.split('-')
    const p = program(
      buildings.find((b) => b.code === code),
      floor,
    ).mapped
    for (const [id, u, v] of origins) {
      const label =
        id === floor
          ? 'landing-' + key
          : id === 'view'
            ? 'lobby-' + code
            : (p.classrooms.some((r) => r.number === id) ? 'room-' : 'suite-') + code + '-' + id
      const { link } = cameras[label]
      if (id !== floor && id !== 'view') rooms++
      const target = updatedHallView(p, code, floor, u, v, false)
      assert(target, label)
      const [x, z, yaw] = link.split(',').slice(1, 4).map(Number)
      assert(Math.hypot(target.x - x, target.z - z, target.yaw - yaw) < 1e-5, label)
      assert.equal(updatedHallView(p, code, floor, x, z, false), undefined, label + ' already current')
    }
  }
  assert.equal(rooms, 96)
  const p = program(
    buildings.find((b) => b.code === 'TYD'),
    'G',
  ).mapped
  for (const [x, legacy] of [
    [-21.25, true],
    [-17.976, false],
  ]) {
    const { x: u, z: v, yaw } = updatedHallView(p, 'TYD', 'G', x, 4.08, legacy)
    assert(Math.hypot(u - 20.6, v - 2.22, yaw - Math.PI) < 1e-6)
  }
})
