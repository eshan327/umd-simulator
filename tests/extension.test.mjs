import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import core from '../study/data/compact.json' with { type: 'json' }
import grade from '../study/data/grade.json' with { type: 'json' }
import paving from '../study/data/paving.json' with { type: 'json' }
import {
  extraPaving,
  extendTerrain,
  north,
  south,
  east,
  west,
  heights,
  columns,
} from '../src/extension.ts'
import { parked, placeParking } from '../src/parking.ts'
import { elevation } from '../src/world.ts'
import { buildings } from '../src/campus.ts'

test('outer elevation bands align at all four edges and preserve the study grid', () => {
  for (let j = 0; j <= 240; j++)
    for (let i = 0; i <= 600; i++) {
      assert.equal(
        Math.round(100 * heights[(j - 120 - north) * columns + i - 290 - west]),
        grade.rowsNorthToSouthCm[j][i],
      )
    }
  // Independent control locations lock the order and starting column of each
  // delta-coded band, including the westernmost portion of tile 209NE03.
  for (const [x, z, cm] of [
    [-325, -108, 2380],
    [330, -85, -417],
    [-175, -185, 1955],
    [6, 157, 1205],
  ]) {
    assert.equal(Math.round(100 * elevation(x, z)), cm)
    assert.ok(
      Math.abs(
        elevation(x + 0.5, z + 0.5) -
          (elevation(x, z) + elevation(x + 1, z) + elevation(x, z + 1) + elevation(x + 1, z + 1)) / 4,
      ) < 1e-5,
    )
  }
})

test('the terrain mesh joins every retained edge, covers the district and has no interior cracks', () => {
  const points = core.sampleIds.map((id) => [(id % 601) - 290, Math.floor(id / 601) - 120])
  const triangles = core.indices.slice()
  const rim = extendTerrain(core.sampleIds, (x, z) => points.push([x, z]) - 1, triangles)
  const key = ([x, z]) => (z - north) * columns + x - west
  const ids = points.map(key)
  const open = new Set()
  function add(a, b) {
    const edge = a * heights.length + b
    assert.ok(!open.has(edge), 'duplicate directed edge')
    if (!open.delete(b * heights.length + a)) open.add(edge)
  }
  let area = 0
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i],
      b = triangles[i + 1],
      c = triangles[i + 2]
    const [x, z] = points[a],
      [u, v] = points[b],
      [w, y] = points[c]
    const size = (w - x) * (v - z) - (u - x) * (y - z)
    assert.ok(size > 0, 'inverted or empty triangle')
    area += size / 2
    add(ids[a], ids[b])
    add(ids[b], ids[c])
    add(ids[c], ids[a])
  }
  assert.equal(area, (east - west) * (south - north))
  assert.equal(open.size, rim.length)
  const outside = new Set(rim.map(key))
  for (const side of open) {
    assert.ok(outside.has(Math.floor(side / heights.length)))
    assert.ok(outside.has(side % heights.length))
  }
})

function onLot(x, z) {
  return [...paving, ...extraPaving].some(({ code, xy }) => {
    if (code !== 1202) return false
    let inside = false
    for (const ring of xy)
      for (let i = 1; i < ring.length; i++) {
        const [a, b] = ring[i - 1],
          [c, d] = ring[i]
        if (b > -z !== d > -z && x < a + ((c - a) * (-z - b)) / (d - b)) inside = !inside
      }
    return inside
  })
}

test('parked vehicles stay within mapped lots and clear building approaches', () => {
  const scene = new Scene(),
    cars = parked()
  const blockers = placeParking(scene, () => {})
  assert.ok(cars.length > 0)
  assert.equal(
    scene.children.reduce((count, mesh) => count + mesh.count, 0),
    2 * cars.length,
  )
  for (const car of cars) {
    const { x, z, yaw, size } = car
    for (const u of [-0.92, 0.92])
      for (const v of [-2.22, 2.22]) {
        assert.ok(
          onLot(
            x + size * (u * Math.cos(yaw) + v * Math.sin(yaw)),
            z + size * (v * Math.cos(yaw) - u * Math.sin(yaw)),
          ),
          'vehicle corner outside lot at ' + x + ', ' + z,
        )
      }
    for (const v of [-1.7, 0, 1.7]) {
      const px = x + Math.sin(yaw) * v * size,
        pz = z + Math.cos(yaw) * v * size
      assert.ok(blockers.some((p) => Math.hypot(p.x - px, p.z - pz) < p.r))
    }
  }
  for (const b of buildings)
    for (let d = 0; d < 6; d += 0.25) {
      const x = b.x + Math.sin(b.yaw) * d,
        z = b.z + Math.cos(b.yaw) * d
      assert.ok(
        blockers.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.45),
        b.code + ' obstructed',
      )
    }
})
