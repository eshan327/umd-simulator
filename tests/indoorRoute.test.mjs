import { test } from 'node:test'
import assert from 'node:assert/strict'
import { indoorRoute } from '../src/indoorRoute.ts'

// A long partition that has just one walkable opening. The destination
// centre is occupied by a table, as it is in many of the seminar rooms.
function gallery(open) {
  return {
    width: 14,
    depth: 12,
    blocked(x, z, r) {
      return (
        Math.abs(x) > 7 - r ||
        Math.abs(z) > 6 - r ||
        (Math.abs(x) < 0.08 + r && (!open || Math.abs(z - 3) > 0.69 - r)) ||
        (Math.abs(x - 4) < 1 + r && Math.abs(z) < 0.67 + r)
      )
    },
  }
}

test('A single indoor pin guides multiple approaches through the actual door', () => {
  const level = gallery(true)
  const trace = indoorRoute(level, { x: 4, z: 0 })
  for (const z of [-3, 3.75]) {
    const path = []
    trace({ x: -4, z }, (x, z) => path.push([x, z]))
    assert.ok(path.some(([x, z]) => x === 0 && Math.abs(z - 3) < 0.44))
    assert.ok(path.every(([x, z]) => !level.blocked(x, z, 0.26)))
    const [u, v] = path.at(-1)
    assert.ok(Math.hypot(u - 4, v) < 1.5)
  }
})
test('A sealed room never draws a shortcut across the wall', () => {
  const trace = indoorRoute(gallery(false), { x: 4, z: 0 })
  trace({ x: -4, z: 0 }, () => assert.fail('No reachable path'))
})
