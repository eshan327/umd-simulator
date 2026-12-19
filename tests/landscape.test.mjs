import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { north, west } from '../src/extension.ts'
import { weather } from '../src/conditions.ts'
import { createLawn, pavingMask } from '../src/lawn.ts'
import { leafBanks } from '../src/leafBanks.ts'

test('paving keeps the RGB threshold across byte, row and readback boundaries', () => {
  const width = 13,
    height = 259,
    scale = 9
  const pixels = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    pixels.set([10, 100, Number(i % 5 < 2), 255], 4 * i)
  }
  const paved = pavingMask(
    {
      canvas: { width, height },
      getImageData(_, y, w, h) {
        return { data: pixels.subarray(y * w * 4, (y + h) * w * 4) }
      },
    },
    scale,
  )
  for (let row = -1; row <= height; row++)
    for (let col = -1; col <= width; col++) {
      const inBounds = col >= 0 && row >= 0 && col < width && row < height
      assert.equal(
        paved(west + (col + 0.5) / scale, north + (row + 0.5) / scale),
        inBounds && (row * width + col) % 5 < 2,
      )
    }
})

test('grass keeps every in-range tuft across a tile seam and reuses roots after snow', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const climate = { value: new T.Vector4(0, 0, 0, 0) }
  let samples = 0
  const draw = createLawn(
    scene,
    () => false,
    () => {
      samples++
      return 0
    },
    climate,
    { value: 0 },
    new T.Texture(),
    new T.Texture(),
  )
  function visibleTufts(x, y) {
    camera.position.set(x, y, 0)
    draw(camera)
    let count = 0,
      roots = 0,
      triangles = 0,
      maxDetail = 0
    for (const tile of scene.children) {
      if (!tile.visible) continue
      const g = tile.geometry,
        root = g.attributes.grassRoot
      const drawn = g.drawRange.count
      if (roots === 0) assert.equal(Math.round(g.attributes.grassShoot.getY(0) * 100), 1186)
      roots += g.instanceCount
      triangles += (g.instanceCount * drawn) / 3
      maxDetail = Math.max(maxDetail, drawn / 3)
      let nearest = Infinity
      for (let i = 0; i < g.instanceCount; i++) {
        const d = (root.getX(i) - x) ** 2 + root.getZ(i) ** 2
        if (d < 11.86 ** 2) count++
        nearest = Math.min(nearest, d)
      }
      // Every omitted shoot must already be fully tapered by the shader.
      for (let i = drawn; i < g.index.count; i += 3) {
        const reach = g.attributes.grassShoot.getY(g.index.getX(i))
        assert.ok(nearest >= reach ** 2)
      }
    }
    if (count) assert.ok(maxDetail > 3)
    // The same full-lawn views previously submitted three triangles per root.
    assert.ok(triangles <= roots * 3)
    return count
  }
  // Counts from the seeded, uncropped 9×9 pool, within the shader's 11.86 m.
  assert.equal(visibleTufts(0, 1.62), 102953)
  assert.equal(visibleTufts(-0.12, 1.62), 102955)
  assert.ok(samples < 9 * 9 * 49 * 49)
  const generated = samples
  assert.equal(visibleTufts(-0.12, 17), 0)
  climate.value.w = 1
  assert.equal(visibleTufts(-0.12, 1.62), 0)
  climate.value.w = 0
  assert.equal(visibleTufts(-0.12, 1.62), 102955)
  assert.equal(samples, generated)
})

test('seasonal drifts sample only the displayed prefix and preserve ground slopes', (t) => {
  const scene = new T.Scene()
  const { autumn, snow } = weather
  t.after(() => Object.assign(weather, { autumn, snow }))
  weather.snow = 0
  weather.autumn = 0
  let samples = 0
  const draw = leafBanks(
    scene,
    {
      paved: () => false,
      surface: (x, z) => {
        samples++
        return 0.25 * x - 0.5 * z
      },
    },
    [{ x: 0, z: 0, scale: 1 }],
  )
  draw()
  const g = scene.children[0].geometry
  const { leafAt, lean } = g.attributes
  const first = g.instanceCount
  assert.ok(first > 0)
  assert.equal(samples, first * 3)
  assert.equal(lean.getX(0), 0.25)
  assert.equal(lean.getY(0), -0.5)
  const original = Array.from({ length: first }, (_, i) => new T.Vector4().fromBufferAttribute(leafAt, i))
  weather.autumn = 1
  draw()
  assert.ok(g.instanceCount > first)
  const after = samples
  weather.snow = 1
  draw()
  assert.equal(g.instanceCount, 0)
  weather.snow = weather.autumn = 0
  draw()
  assert.equal(g.instanceCount, first)
  assert.equal(samples, after)
  original.forEach((v, i) => assert.deepEqual(new T.Vector4().fromBufferAttribute(leafAt, i), v))
})

test('turning and crossing a grid line keep visible windrows', (t) => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const { autumn, snow } = weather
  t.after(() => Object.assign(weather, { autumn, snow }))
  weather.snow = 0
  weather.autumn = 1
  const trees = []
  for (let i = -6; i <= 6; i++)
    for (const row of [0, 1]) trees.push({ x: i * 9 + row * 5, z: 47 + row * 16, scale: 1.09 })
  const draw = leafBanks(
    scene,
    { paved: (_, z) => (z > 48 && z < 51) || (z > 60 && z < 63), surface: () => 1 },
    trees,
  )
  const g = scene.children[0].geometry
  const { leafAt } = g.attributes
  camera.position.set(14.1, 1.6, 55)
  draw(camera)
  // Reproduce a stand dense enough to overflow the original fixed buffer.
  const count = g.instanceCount
  assert.ok(count > 14000)
  const version = leafAt.data.version
  camera.rotateY(Math.PI)
  draw(camera)
  assert.equal(g.instanceCount, count)
  assert.equal(leafAt.data.version, version)
  const retained = new Set()
  for (let i = 0; i < count; i++) {
    const x = leafAt.getX(i)
    if (Math.hypot(x - 16.3, leafAt.getZ(i) - 55) < 21) retained.add(x)
  }
  camera.position.x = 16.3
  draw(camera)
  for (let i = 0; i < g.instanceCount; i++) retained.delete(leafAt.getX(i))
  assert.equal(retained.size, 0)
})
