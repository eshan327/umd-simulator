import assert from 'node:assert/strict'
import test from 'node:test'
import { buildings, isOpen, openingLabel } from '../src/campus.ts'
import { floorHeight } from '../src/floorLevels.ts'
import { districtRooms, entryFor, roomMatches } from '../src/roomCatalog.ts'
import { program } from '../src/interiorProgram.ts'
import { bookCenter, stampBranch, galleryGate, galleryOpen } from '../src/stampPlan.ts'
import { stampDoors } from '../src/northSite.ts'

const union = buildings.find((b) => b.code === 'SSU')
test('separate Stamp landings keep the east-facing approach into the car on both levels', () => {
  for (const floor of union.floors) {
    const {
      core: [stair, car],
      coreSign,
    } = program(union, floor).mapped
    assert.ok(stair > car)
    assert.equal(coreSign, 1)
  }
})

test('Book Center faces the central food court stairs on the ground concourse', () => {
  const { x, z } = bookCenter
  const plan = program(union, 'G').mapped
  const door = stampDoors[0]
  const u = door.x + x * Math.cos(door.yaw) + (z - plan.bridge) * Math.sin(door.yaw)
  const v = door.z - x * Math.sin(door.yaw) + (z - plan.bridge) * Math.cos(door.yaw)
  // Ground visitor map in docs/stamp-interior.md, approximate pixel coordinates.
  assert.ok(Math.abs((u + 275.8) / 0.174 - 303) < 7)
  assert.ok(Math.abs((v + 321.7) / 0.173 - 664) < 10)
  const wall = plan.wings.find(
    ([a, , c, q]) => x - bookCenter.halfWidth >= a && x + bookCenter.halfWidth <= c && Math.abs(q - z) < 0.01,
  )
  assert.ok(wall && z - wall[1] > 4)
  assert.ok(Math.abs(x - plan.core[0] + 2.6) < 0.01)
  const branchX = door.x + stampBranch.x * Math.cos(door.yaw)
  assert.ok(Math.abs((branchX + 275.8) / 0.174 - 524) < 4)
  assert.equal(stampBranch.z, plan.bridge)
  assert.ok(Math.abs((2 * bookCenter.offset) / 0.038 - 145) < 5)
})

test('Stamp searches choose the entrance on the requested public floor', () => {
  assert.equal(union.id, '163')
  assert.equal(union.entryFloor, '1')
  for (const [query, floor, marker] of [
    ['Stamp food court', 'G', 'Food Court'],
    ['SSU 1220', '1', '1220 · Stamp Gallery'],
    ['STU1220', '1', '1220 · Stamp Gallery'],
    ['Stamp Gallery', '1', '1220 · Stamp Gallery'],
    ['Stamp information desk', '1', 'Information Desk'],
  ]) {
    const [hit] = districtRooms(query)
    assert.equal(hit.building, union)
    assert.equal(hit.room.marker, marker, query)
    assert.equal(entryFor(hit.building, hit.room.floor), floor)
    assert.ok(roomMatches(union, query, floor).includes(hit.room))
  }
})

test('Stamp hours and overnight carry match the fall 2026 term', () => {
  assert.equal(openingLabel(union, '2026-10-16'), '7 am – 1:30 am')
  for (const [day, hour, expected] of [
    [14, 6.9, false],
    [14, 7, true],
    [14, 23.9, true],
    [15, 0, false],
    [16, 1, false],
    [17, 1.49, true],
    [17, 1.5, false],
    [17, 7.9, false],
    [17, 8, true],
    [18, 0, true],
    [18, 10.9, false],
    [18, 11, true],
    [19, 0, false],
  ])
    assert.equal(isOpen(union, '2026-10-' + day, hour), expected, day + ' at ' + hour)
})

test('Stamp floors register to the two surveyed approaches and southwest lift', () => {
  const doors = stampDoors.map((door) => {
    const layout = program(union, door.floor)
    const [stair, lift, z] = layout.mapped.core
    const toWorld = (x) => ({
      x: door.x + x * Math.cos(door.yaw) + (z - layout.frame.bridge) * Math.sin(door.yaw),
      z: door.z - x * Math.sin(door.yaw) + (z - layout.frame.bridge) * Math.cos(door.yaw),
    })
    return {
      stair: toWorld(stair - 2.6),
      lift: toWorld(lift + 1.1),
      base: door.y - floorHeight(union, door.floor),
    }
  })
  assert.equal(doors.length, 2)
  const [a, b] = doors
  assert.ok(Math.abs(a.base - b.base) < 0.01)
  assert.ok(Math.hypot(a.stair.x - b.stair.x, a.stair.z - b.stair.z) < 1)
  for (const { lift } of doors) assert.ok(Math.hypot(lift.x + 254.087, lift.z + 215.426) < 0.2)
})

test('Gallery keeps its own hours with an exit for anyone inside at closing', () => {
  const wed = '2026-10-14'
  for (const [day, from, to] of [
    [14, 10, 20],
    [16, 10, 17],
    [17, 11, 17],
  ]) {
    const date = '2026-10-' + day
    for (const h of [from - 0.01, from, to - 0.01, to])
      assert.equal(galleryOpen(date, h), h >= from && h < to)
  }
  assert(!galleryOpen('2026-10-18', 14))
  assert(isOpen(union, wed, 20) && !galleryOpen(wed, 20))
  const [stair, , z] = program(union, '1').mapped.core
  const { wall, entrance, blocks, hold } = galleryGate(stair, z)
  assert(blocks(wall - 0.25, entrance, 0.26))
  assert(!hold(wall - 0.5, entrance))
  assert(hold(wall, entrance))
  assert(hold(wall + 2, entrance))
})
