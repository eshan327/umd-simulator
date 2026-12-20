import test from 'node:test'
import assert from 'node:assert/strict'
import { solar, sunsetMinute } from '../src/solar.ts'
import { approach, flights } from '../src/approach.ts'

test('College Park sun follows local date, DST and east/south world axes', () => {
  const v = []
  const sun = (date, hour) => solar(date, hour, { set: (...a) => v.splice(0, 3, ...a) })
  const h = sun('2026-10-14', 15.25)
  assert.ok(h > 0.53 && h < 0.56, 'mid-October sun at roughly 33 degrees')
  assert.ok(v[0] < 0 && v[2] > 0, 'southwest in the afternoon')
  sun('2026-10-14', 8)
  assert.ok(v[0] > 0 && v[1] > 0, 'sunrise in the east')
  assert.ok(sun('2026-06-21', 13) > sun('2026-12-21', 12) + 0.43)
  assert.ok(sun('2026-12-21', 18) < 0)
  for (const day of ['2026-01-16', '2026-03-08', '2026-11-01', '2028-02-29']) {
    for (let h = 0; h < 24; h++) {
      sun(day, h)
      assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-8)
    }
  }
  // At local noon on the first day of daylight saving, the sun is
  // still farther east than it was at the same wall time a day earlier.
  sun('2026-03-07', 12)
  const before = v[0]
  sun('2026-03-08', 12)
  assert.ok(v[0] > before + 0.2)
})

test('Sunset rounds the descending −0.833° crossing in College Park civil time', () => {
  const horizon = Math.sin((-0.833 * Math.PI) / 180)
  for (const [date, hour] of [
    ['2026-06-21', 20],
    ['2026-10-14', 18],
    ['2026-12-21', 16],
    ['2026-03-07', 18],
    ['2026-03-08', 19],
    ['2026-10-31', 18],
    ['2026-11-01', 17],
  ]) {
    const minute = sunsetMinute(date)
    assert.ok(Number.isInteger(minute))
    assert.equal(Math.floor(minute / 60), hour, date)
    const altitude = (offset) => solar(date, (minute + offset) / 60, { set() {} })
    assert.ok(altitude(-0.5) >= horizon && altitude(0.5) <= horizon, date)
  }
})

test('all three library flights meet their landings at both ends', () => {
  for (const f of flights) {
    assert.ok((f.top - f.bottom) / f.count < 0.18)
    for (const z of [f.z - f.width * 0.49, f.z, f.z + f.width * 0.49]) {
      assert.ok(Math.abs(approach(f.start, z) - f.top) < 0.01)
      assert.ok(Math.abs(approach(f.end, z) - f.bottom) < 0.01)
    }
  }
  for (const x of [-184, -183, -182, -181]) {
    for (let i = -600; i < 600; i++) {
      const z = i / 40
      assert.ok(Math.abs(approach(x, z) - approach(x, z + 0.025)) < 0.012)
    }
  }
})
