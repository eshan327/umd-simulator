import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'
import { librarySetback } from '../src/libraryPlan.ts'

const building = buildings.find((b) => b.code === 'MCK')
const levels = building.floors.map((floor) => program(building, floor).mapped)
const spaces = levels.flatMap((level) => level.suites)
const room = (number) => spaces.find((r) => r.number === String(number))

test('The projected Mall entrance, main front and narrower west wing register across levels', () => {
  const [first, second, , , fifth] = levels
  const [vestibule, front, back] = first.wings
  assert.equal(first.bridge - front[3], librarySetback)
  assert.equal(vestibule[1], front[3])
  assert.equal(front[1], back[3])
  assert.ok(back[0] > front[0] && back[2] < front[2])
  assert.ok(second.wings[1][1] > back[1] && fifth.wings.length === 1)
  for (const upper of levels.slice(1)) {
    assert.equal(upper.wings[0][3] - upper.bridge - librarySetback, front[3] - first.bridge)
  }
  assert.equal(spaces.length, 248)
  for (const level of levels)
    for (const q of level.suites) {
      const w = q.rotate ? q.d : q.w,
        d = q.rotate ? q.w : q.d
      assert.ok(
        level.wings.some(
          ([a, b, c, e]) => q.x - w / 2 > a && q.z - d / 2 > b && q.x + w / 2 < c && q.z + d / 2 < e,
        ),
        q.title,
      )
      for (const [a, b, c, e] of level.blocks)
        assert.ok(
          q.x + w / 2 <= a || q.z + d / 2 <= b || q.x - w / 2 >= c || q.z - d / 2 >= e,
          q.title + ' inside staff space',
        )
    }
})

test('Entering westbound, quiet study is beyond computers on the left, café on the right', () => {
  assert.ok(room(1113).x < room(1100).x && room(1100).x < 0)
  assert.equal(room(1113).rotate, -1)
  assert.ok(room('1100A').z < room(1113).z && room(1103).z > room(1113).z)
  assert.ok(room(1135).x > 0 && room(1137).x === room(1135).x)
  assert.ok(room(1135).z > room(1137).z && room(1137).z > room(1127).z)
  assert.ok(room(1141).x > room(1135).x)
  assert.ok(room(1221).x < 0 && room(1221).z < 0 && room(1200).x > 0 && room(1200).z < 0)
  assert.ok(room('1221A').z < room(1221).z)
})

test('Study rooms and collections follow their visitor-map sides and corner sequence', () => {
  assert.ok(room('2100A').x > 0 && room('2100A').z < room('2100E').z)
  assert.ok(room('2100M').x < 0 && room('2100M').z < room('2100G').z)
  assert.ok(room(2113).x < room(2109).x && room(2109).x < room(2105).x)
  assert.ok(room(4100).x > 0 && room(4123).x < 0)
  assert.ok(room(6137).x < 0 && room(6101).x > 0)
  assert.ok(room(6101).z < room(6103).z && room(6103).z < room(6107).z)
  assert.ok(room(3213).z > room(3214).z && room(3214).z > room(3215).z)
  for (const level of [3, 6, 7]) {
    const on = (n) => room(level * 1000 + n)
    assert.ok(on(207).z > on(221).z && on(221).z > on(223).z)
    assert.ok(on(223).x < on(231).x && on(231).x < on(237).x)
    assert.ok(on(245).z < on(247).z && on(247).z < on(261).z)
  }
})
