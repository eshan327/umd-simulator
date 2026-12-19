import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { partition } from '../src/tiles.ts'
test('render tiles conserve geometry, share buffers and contain every cross-boundary triangle', () => {
  const group = new T.Group()
  const g = new T.PlaneGeometry(600, 360, 25, 17).rotateX(Math.PI / 2)
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial())
  group.add(mesh)
  mesh.castShadow = true
  partition(mesh, 90)
  assert.ok(group.children.length > 10)
  const triangles = (idx) =>
    Array.from({ length: idx.count / 3 }, (_, k) => idx.array.slice(3 * k, 3 * k + 3).join(' '))
  const checked = []
  for (const piece of group.children) {
    const tile = piece.geometry
    assert.equal(piece.material, mesh.material)
    assert.ok(piece.castShadow)
    assert.equal(tile.attributes.position, g.attributes.position)
    checked.push(...triangles(tile.index))
    for (const i of tile.index.array) {
      const point = new T.Vector3().fromBufferAttribute(g.attributes.position, i)
      assert.ok(tile.boundingBox.containsPoint(point))
      assert.ok(tile.boundingSphere.distanceToPoint(point) < 1e-6)
    }
  }
  assert.deepEqual(checked.sort(), triangles(g.index).sort())
})
