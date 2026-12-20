import assert from 'node:assert/strict'
import test from 'node:test'
import extents from '../src/extents.json' with { type: 'json' }
import { campusBounds, northLimit, Walker, elevation } from '../src/world.ts'
import { stampDoors } from '../src/northSite.ts'
import { columns, depth, heights, extendTerrain } from '../src/extension.ts'
import grade from '../study/data/grade.json' with { type: 'json' }
import mesh from '../study/data/compact.json' with { type: 'json' }

const { terrain, playable, stampApproach: spur, minimap, distant } = extents
const [w, s, e, n] = grade.bounds
test('northern movement opens only inside the surveyed Stamp approach', () => {
  assert.deepEqual(campusBounds, { west: -310, east: 310, north: -190, south: 170 })
  assert.deepEqual(terrain, { west: -340, east: 340, north: -220, south: 200 })
  const walker = new Walker(() => false, [])
  for (const x of [spur.west - 0.001, spur.west, -223.77, spur.east, spur.east + 0.001]) {
    const edge = x >= -277 && x <= -145 ? -216 : -190
    assert.equal(northLimit(x), edge)
    assert(!walker.clear(x, edge))
    assert(walker.clear(x, edge + 0.001))
    assert(!walker.clear(x, edge - 0.001))
  }
  for (const d of stampDoors) assert(walker.clear(d.x, d.z))
  assert(spur.north > terrain.north)
  const radius = 220 / 1.9
  assert(minimap.north <= spur.north - radius && minimap.south >= playable.south + radius)
  assert(minimap.west <= playable.west - radius && minimap.east >= playable.east + radius)
  assert(
    distant.west < minimap.west &&
      distant.east > minimap.east &&
      distant.north < minimap.north &&
      distant.south > minimap.south,
  )
})

test('the collar preserves every measured core sample and interpolation across each join', () => {
  assert.equal(heights.length, columns * (depth + 1))
  for (let j = 0; j < grade.rowsNorthToSouthCm.length; j++) {
    const start = (j - n - terrain.north) * columns + w - terrain.west
    const row = grade.rowsNorthToSouthCm[j]
    for (let i = 0; i < row.length; i++) assert.equal(heights[start + i], Math.fround(row[i] * 0.01))
  }
  function seam(x, z, dx, dz) {
    const inside = elevation(x, z)
    assert(Math.abs(inside - elevation(x + dx * 0.00001, z + dz * 0.00001)) < 0.0001)
    const beyond = elevation(x + dx, z + dz)
    assert(Math.abs(elevation(x + dx * 0.5, z + dz * 0.5) - (inside + beyond) / 2) < 0.00001)
  }
  for (let x = w; x <= e; x++) {
    seam(x, -n, 0, -1)
    seam(x, -s, 0, 1)
  }
  for (let z = -n; z <= -s; z++) {
    seam(w, z, -1, 0)
    seam(e, z, 1, 0)
  }
})

test('the terrain mesh shares the exact retained study boundary in all four directions', () => {
  const index = (x, z) => (z - terrain.north) * columns + x - terrain.west
  const vertices = mesh.sampleIds.map((i) => index(w + (i % (e - w + 1)), Math.floor(i / (e - w + 1)) - n))
  const triangles = mesh.indices.slice()
  const rim = extendTerrain(mesh.sampleIds, (x, z) => vertices.push(index(x, z)) - 1, triangles)
  const edges = new Map()
  for (let i = 0; i < triangles.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = vertices[triangles[i + j]],
        b = vertices[triangles[i + ((j + 1) % 3)]]
      assert.notEqual(a, b)
      const key = Math.min(a, b) * heights.length + Math.max(a, b)
      edges.set(key, (edges.get(key) || 0) + 1)
    }
  }
  const boundary = new Set(rim.map(([x, z]) => index(x, z)))
  for (const [key, count] of edges) {
    if (count === 2) continue
    const a = Math.floor(key / heights.length),
      b = key % heights.length
    assert(count === 1 && boundary.has(a) && boundary.has(b), 'Unpaired interior edge ' + a + '/' + b)
  }
})
