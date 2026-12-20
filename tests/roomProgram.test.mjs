import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'
import { huddleRooms } from '../src/huddle.ts'
import { areas } from '../src/visitAreas.ts'

import { mallBaseline } from '../scripts/mall-baseline.mjs'

test('Individual inventory matches have one room on a playable floor', () => {
  const remaining = new Set(Object.keys(areas))
  let numbered = 0,
    amenities = 0,
    carrels = 0,
    extra = 0
  for (const b of buildings) {
    const ids = new Set()
    const record = (number) => {
      const label = b.code + ' ' + number
      assert.ok(number && !ids.has(number), label)
      ids.add(number)
    }
    for (const level of b.floors) {
      const key = b.code + '-' + level
      remaining.delete(key)
      const layout = program(b, level)
      for (const hall of [layout.halls?.hub, layout.halls?.west, layout.halls?.east])
        if (hall) record(hall.number)
      for (const room of layout.slots) {
        if (room?.teaching) record(room.teaching.number)
        else if (room?.title === 'Huddle rooms') for (const r of huddleRooms) record(r.number)
        else if (room?.style === 'seminar' || room?.style === 'lecture') record(room.title.split(' ')[0])
      }
      const measured = new Map((areas[key] ?? []).map(([n, area]) => [n, area]))
      const seen = []
      for (const q of layout.mapped.suites) {
        const id = key + ' ' + q.number
        assert.ok(q.w > 1.46 && q.d > 1.49, id)
        assert.ok(Math.abs(q.w * q.d - q.ft * 0.09290304) < 1e-5, id)
        const w = q.rotate ? q.d : q.w,
          d = q.rotate ? q.w : q.d
        assert.ok(
          Math.abs(q.x) + w * 0.5 <= layout.frame.halfWidth &&
            Math.abs(q.z) + d * 0.5 <= layout.frame.halfDepth,
          id,
        )
        for (const other of seen)
          assert.ok(
            Math.abs(q.x - other.x) >= (w + other.w) * 0.5 - 0.001 ||
              Math.abs(q.z - other.z) >= (d + other.d) * 0.5 - 0.001,
            id + ' intersects ' + other.id,
          )
        seen.push({ x: q.x, z: q.z, w, d, id })
        if (q.lib?.kind === 'carrel') carrels++
        if (q.use.startsWith('030')) amenities++
        if (measured.has(q.number)) {
          assert.equal(measured.get(q.number), q.ft, id)
          measured.delete(q.number)
          record(q.number)
        } else extra++
      }
      assert.deepEqual([...measured.keys()], [], key)
    }
    // The two Stamp public floors use the visitor map, outside the Mall inventory.
    assert.equal(ids.size, b.code === 'SSU' ? 0 : mallBaseline[b.code].modeled, b.code)
    numbered += ids.size
  }
  assert.equal(remaining.size, 0)
  assert.deepEqual(
    { numbered, extra, amenities, carrels },
    { numbered: 748, extra: 8, amenities: 181, carrels: 90 },
  )
})
