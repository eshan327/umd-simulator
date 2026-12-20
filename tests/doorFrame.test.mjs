import test from 'node:test'
import assert from 'node:assert/strict'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'
import { fronts, stairSection } from '../src/entryGrade.ts'
import { elevation } from '../src/world.ts'
import { atDoor, toGround, floorSill, projectSill, additionalExits, doorIndex } from '../src/doorFrame.ts'

const esj = buildings.find((b) => b.code === 'ESJ')
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b)

test('all independent ESJ entrance observations use one floor in both directions', () => {
  const ids = []
  for (const floor of ['G', '1']) {
    const { bridge } = program(esj, floor).frame
    const site = fronts.find((f) => f.code === 'ESJ' && (f.floor ?? '1') === floor)
    const { c, s, back, upper } = stairSection(site, elevation)
    const f = back + (floor === '1' ? 0.485 : 0.443)
    const datum = { x: site.x + c * f, z: site.z - s * f, y: upper, yaw: Math.atan2(c, -s) }
    for (const opening of additionalExits('ESJ', floor)) {
      ids.push(opening.id)
      const outer = projectSill(datum, bridge, opening)
      const inner = floorSill({ opening }, bridge)
      const reference = {
        'ESJ-G-hornbake': [64, -160],
        'ESJ-G-southwest': [-6, -117],
        'ESJ-1-patterson': [3, -126],
        'ESJ-1-lobby': [2.6, -150],
      }[opening.id]
      assert(Math.hypot(outer.x - reference[0], outer.z - reference[1]) < 2, opening.id)
      for (const [x, z] of [
        [0, 0],
        [0.5, -0.2],
        [-0.5, 0.2],
        [5, -12],
      ]) {
        const p = toGround(inner, x, z),
          q = toGround(outer, x, z)
        const world = toGround(datum, p.x, p.z - bridge)
        near(world.x, q.x)
        near(world.z, q.z)
        const back = atDoor(inner, p)
        near(back.x, x)
        near(back.z, z)
        near(outer.yaw - inner.yaw, datum.yaw)
      }
    }
  }
  assert.deepEqual(ids.sort(), ['ESJ-1-lobby', 'ESJ-1-patterson', 'ESJ-G-hornbake', 'ESJ-G-southwest'])
  assert.deepEqual(additionalExits('ESJ', 'Loft'), [])
})

test('index rejects duplicated IDs, invalid floors, missing primary doors and conflicting frames', () => {
  const door = { code: 'ESJ', floor: 'G', id: 'ESJ-G', x: 1, z: 2, y: 4, yaw: 0 }
  const opening = additionalExits('ESJ', 'G')[0]
  const extra = { ...door, opening, id: opening.id, ...projectSill(door, 38, opening) }
  const index = (doors) => doorIndex(doors, [esj], () => 38)
  assert.throws(() => index([door, door]), /duplicate/i)
  assert.throws(() => index([{ ...door, floor: 'Q' }]), /floor/i)
  assert.throws(() => index([extra]), /primary/i)
  assert.throws(() => index([door, { ...extra, x: 3 }]), /conflict/i)
  const level = index([extra, door]).get('ESJ-G')
  assert.equal(level[0], door)
  assert.equal(level.length, 2)
})

test('setback floor projections align shared walls without relocating the playable landing', () => {
  const project = (floor, x, z) => {
    const { bridge, outsideOrigin = [0, bridge] } = program(esj, floor).mapped
    return [x - outsideOrigin[0], z - outsideOrigin[1]]
  }
  assert.deepEqual(project('2', -29, -24), project('1', -29, -39))
  assert.deepEqual(project('2', 59, -24), project('1', 59, -39))
  assert.deepEqual(project('B', 24, -20), project('G', 47, -21))
  assert.equal(program(esj, '2').frame.bridge, 15)
  assert.equal(program(esj, 'B').frame.bridge, 13)
})
