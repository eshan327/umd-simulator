import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { CampusCamera, poolCamera } from '../src/optics.ts'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b)

test('the far portico retains centimetre depth differences from a doorway', () => {
  const camera = new CampusCamera(true)
  const depth = (metres) => Math.fround(new T.Vector3(0, 0, -metres).project(camera).z)
  close(depth(camera.near), 1)
  close(depth(camera.far), 0)
  for (const d of [0.1, 10, 200, 400, 680]) {
    assert.ok(depth(d) > depth(d + 0.01))
    const p = camera.projectionMatrix.elements
    close(p[14] / (depth(d) + p[10]) / d, 1)
  }
})

for (const reverse of [true, false]) {
  test(
    'reflections follow the eye and clip below the pool in ' + (reverse ? 'reverse' : 'standard') + ' depth',
    () => {
      const eye = new CampusCamera(reverse)
      eye.aspect = 1.6
      eye.updateProjectionMatrix()
      const project = poolCamera(reverse)
      const uv = new T.Matrix4()
      for (const yaw of [-1.4, 0, 2.5]) {
        for (const height of [2.54, 5.1]) {
          eye.position.set(22, height + 1.65, -2)
          eye.rotation.set(-0.23, yaw, 0, 'YXZ')
          eye.updateMatrixWorld()
          const mirror = project(eye, height, uv)
          close(mirror.position.y, height - 1.65)
          const hit = eye.position.clone().add(new T.Vector3(0, 0, -8).applyQuaternion(eye.quaternion))
          hit.y = height
          const screen = hit.clone().project(eye)
          const sample = hit.clone().applyMatrix4(uv)
          close(sample.x, (1 + screen.x) / 2)
          close(sample.y, (1 - screen.y) / 2)
          close(sample.z, reverse ? 1 : -1)
          const frustum = new T.Frustum().setFromProjectionMatrix(
            new T.Matrix4().multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse),
            mirror.coordinateSystem,
            reverse,
          )
          hit.y += 0.01
          assert.ok(frustum.containsPoint(hit))
          hit.y -= 0.02
          assert.ok(!frustum.containsPoint(hit))
        }
      }
    },
  )
}
