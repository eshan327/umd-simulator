import test from 'node:test'
import assert from 'node:assert/strict'
import mesh from '../study/data/compact.json' with { type: 'json' }
import { extendTerrain } from '../src/extension.ts'
import { approach, refineApproach, dialSupport, dialRadius, dialX, dialZ } from '../src/approach.ts'
import { world, edges, pavement, levels, freeboard, tread } from '../src/basinGrade.ts'

test('local grading leaves a single sealed walking surface through both survey seams', () => {
  const pos = [],
    idx = mesh.indices.slice()
  function vertex(x, z) {
    pos.push(x, approach(x, z, true), z)
    return pos.length / 3 - 1
  }
  for (const id of mesh.sampleIds) vertex((id % 601) - 290, Math.floor(id / 601) - 120)
  const rim = extendTerrain(mesh.sampleIds, vertex, idx)
  const triangles = refineApproach(pos, idx, vertex)
  // The survey and its extension use distinct indices at shared coordinates.
  const ids = [],
    at = new Map(),
    unmatched = new Set()
  for (let i = 0; i < pos.length; i += 3) {
    const key = pos[i] + ',' + pos[i + 2]
    if (!at.has(key)) at.set(key, at.size)
    ids.push(at.get(key))
  }
  const edge = (a, b) => {
    const k = ids[a] * at.size + ids[b],
      back = ids[b] * at.size + ids[a]
    if (!unmatched.delete(back)) unmatched.add(k)
  }
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i],
      b = triangles[i + 1],
      c = triangles[i + 2]
    edge(a, b)
    edge(b, c)
    edge(c, a)
  }
  assert.equal(unmatched.size, rim.length, 'unmatched interior edge in the refined terrain')
  const boundary = new Set(rim.map(([x, z]) => at.get(x + ',' + z)))
  for (const e of unmatched) assert.ok(boundary.has(Math.floor(e / at.size)) && boundary.has(e % at.size))
})

test('the sundial meets its brick apron around the complete circumference', () => {
  for (let i = 0; i < 128; i++) {
    const phi = (2 * Math.PI * i) / 128,
      r = dialRadius + 0.28
    assert.ok(
      Math.abs(approach(dialX + r * Math.cos(phi), dialZ + r * Math.sin(phi)) - dialSupport(r)) < 0.002,
    )
    assert.ok(Math.abs(dialSupport(dialRadius - 0.0125) - dialSupport(dialRadius + 0.0125)) < 0.006)
  }
})

test('all eight fountain flights align with the walk and keep their stone treads above grade', () => {
  for (const side of [-1, 1])
    for (const v of [2.91, 3.54, 4.38]) {
      for (let j = 1; j < 5; j++) {
        const center = edges[j]
        for (let t = -2; t <= 2; t++) {
          const x = center + t * tread,
            p = world(x, v * side)
          assert.ok(Math.abs(approach(p.x, p.z) - pavement(x)) < 1e-5)
          for (const dx of [-0.15, 0, 0.15]) {
            const q = world(x + dx, v * side)
            assert.ok(approach(q.x, q.z, true) < pavement(x))
          }
        }
      }
      for (let i = 0; i < 5; i++) {
        const x = (edges[i] + edges[i + 1]) / 2
        const rise = levels[i] + freeboard - pavement(x)
        assert.ok(rise > 0.35 && rise < 0.54)
      }
    }
})
