import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { partition, streamDistrict } from '../src/tiles.ts'
test('render tiles conserve geometry, own independent buffers and contain every cross-boundary triangle', () => {
  const group = new T.Group()
  const g = new T.PlaneGeometry(600, 360, 25, 17).rotateX(Math.PI / 2)
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial())
  group.add(mesh)
  mesh.castShadow = true
  partition(mesh, 90)
  assert.ok(group.children.length > 10)
  const triangles = (geometry) => {
    const point = (i) =>
      Object.values(geometry.attributes)
        .flatMap(({ array, itemSize }) => Array.from(array.subarray(i * itemSize, (i + 1) * itemSize)))
        .join(',')
    const ids = geometry.index.array
    return Array.from({ length: ids.length / 3 }, (_, k) =>
      [point(ids[3 * k]), point(ids[3 * k + 1]), point(ids[3 * k + 2])].join(' '),
    )
  }
  const checked = []
  const buffers = new Set()
  for (const piece of group.children) {
    const tile = piece.geometry
    assert.equal(piece.material, mesh.material)
    assert.ok(piece.castShadow)
    for (const a of Object.values(tile.attributes)) {
      assert(!buffers.has(a.array.buffer))
      buffers.add(a.array.buffer)
    }
    checked.push(...triangles(tile))
    for (const i of tile.index.array) {
      const point = new T.Vector3().fromBufferAttribute(tile.attributes.position, i)
      assert.ok(tile.boundingBox.containsPoint(point))
      assert.ok(tile.boundingSphere.distanceToPoint(point) < 1e-6)
    }
  }
  assert.deepEqual(checked.sort(), triangles(g).sort())
})

test('camera, reflections and shadows can revisit cold tiles without losing the walking radius', () => {
  const world = new T.Scene()
  const mesh = new T.Mesh(
    new T.PlaneGeometry(600, 360, 110, 60).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial(),
  )
  mesh.name = 'Campus · surveyed façades and rooflines'
  world.add(mesh)
  const update = streamDistrict(world.children.slice())
  assert(world.children.length > 10)
  const eye = new T.Vector3(-250, 2, 0)
  // Each renderer pass makes the same intersection query.
  function look(x) {
    const camera = new T.OrthographicCamera(-48, 48, 48, -48, 0.1, 150)
    camera.position.set(x, 50, 0)
    camera.rotation.x = -Math.PI / 2
    camera.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    return world.children.filter((tile) => tile.intersectsFrustum(frustum))
  }
  update(eye, 0)
  const west = look(eye.x),
    east = look(250)
  const count = west.length + east.length
  assert(west.length && east.length && count < world.children.length)
  let released = 0
  for (const tile of east) tile.geometry.addEventListener('dispose', () => released++)
  // Turning away, idling or walking a short way must not discard the
  // opposite façade. Empty passes warm only one offscreen tile per frame.
  assert.equal(update(eye, 60), count)
  assert.equal(look(1200).length, 1)
  assert.equal(look(1200).length, 0)
  eye.x += 60
  assert.equal(update(eye, 62), count + 1)
  assert.equal(released, 0)
  look(1200)
  assert.deepEqual(look(250), east)
  eye.x += 70
  update(eye, 70)
  assert.equal(released, 0, 'keep a freshly seen section during travel')
  eye.x -= 140
  for (let i = 0; i < world.children.length; i++) {
    const before = released
    update(eye, 75 + i / 30)
    assert.ok(released - before <= 1, 'avoid releasing a batch in one frame')
  }
  assert.equal(released, east.length)
  look(1200)
  // The warm-up budget never limits a genuine frustum hit.
  assert.deepEqual(look(250), east)
  eye.x = 250
  for (let i = 0; i < 30; i++) update(eye, 120 + i)
  assert.equal(released, east.length, 'local tiles stay resident even behind the viewer')
})
