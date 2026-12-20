import test from 'node:test'
import assert from 'node:assert/strict'
import { mapFiles } from '../src/mapFiles.ts'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'

test('4200 keeps separate case banks off the ramp and the west doorway', () => {
  const suite = program(
    buildings.find((b) => b.code === 'MCK'),
    '4',
  ).mapped.suites.find((r) => r.number === '4200')
  assert.equal(mapFiles.length, 43)
  const bounds = [Infinity, -Infinity, Infinity, -Infinity]
  for (const [i, a] of mapFiles.entries()) {
    const low = a.x - a.width / 2,
      high = a.x + a.width / 2,
      west = a.z - a.depth / 2,
      east = a.z + a.depth / 2
    bounds[0] = Math.min(low, bounds[0])
    bounds[1] = Math.max(high, bounds[1])
    bounds[2] = Math.min(west, bounds[2])
    bounds[3] = Math.max(east, bounds[3])
    assert.ok(low > suite.x - suite.w / 2 + 1 && high < suite.x + suite.w / 2 - 1)
    assert.ok(west > suite.z - suite.d / 2 + 2 && east < suite.z + suite.d / 2 - 2)
    assert.ok(a.top > 0.78 && a.top < 2.1)
    for (const b of mapFiles.slice(i + 1)) {
      const gap = Math.abs(a.x - b.x) - (a.width + b.width) / 2
      if (Math.abs(a.z - b.z) >= (a.depth + b.depth) / 2) continue
      assert.ok(gap >= 0, 'overlapping file cases')
      if (a.x < b.x && a.face === 1 && b.face === -1) assert.ok(gap - 0.12 > 1.14, 'blocked aisle')
    }
  }
  // Independent bounds from drawer polygons. Housing and drawer edges
  // differ slightly, and the simplified model squares the 0.4° skew.
  const source = [3.491, 19.007, -17.451, -8.072]
  bounds.forEach((v, i) => assert.ok(Math.abs(v - source[i]) < 0.06))
})
