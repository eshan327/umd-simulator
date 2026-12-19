import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'
import { bakeCrowd, crowdLayer } from '../src/studentCrowd.ts'
import { studentCount } from '../src/studentLife.ts'
import { frameCount } from '../src/studentAnimation.ts'

// Exercise the actual Three attributes with a small dummy body and no GPU.
test('stationary students update their poses without sending the whole roster', async (t) => {
  if (MeshoptSimplifier.supported) await MeshoptSimplifier.ready
  const parent = new T.Group()
  const g = new T.BoxGeometry()
  const poses = Array.from({ length: frameCount }, () => new T.Matrix4())
  const asset = {
    g,
    indices: g.index,
    material: new T.MeshBasicMaterial(),
    heads: poses,
    bags: poses,
    stepTime: 1,
    idleTime: 2,
  }
  const layer = crowdLayer(parent, [asset], new T.Mesh(), new T.Mesh(), new T.Mesh(), new T.Mesh())
  const body = parent.children.find((m) => m.geometry.attributes.fibers)
  const { fibers, clothing, complexion } = body.geometry.attributes
  const attributes = [fibers, clothing, complexion, body.instanceMatrix]
  const count = 48
  const people = Array.from({ length: count }, (_, i) => ({
    p: { x: i * 0.7, z: i % 3, yaw: Math.PI, seat: {}, person: { index: i } },
    look: {
      tint: 0xff5000 + i,
      tone: 0xfde1bc,
      hairColor: i + 1,
      model: 0,
      style: 1,
      visibleColor: i + 1,
      scale: 0.94,
      build: 1.04,
    },
  }))
  function draw(time) {
    layer.start()
    for (const { p, look } of people) layer.draw(p, look, 0.45, time, 'lecture', true)
    layer.finish()
  }
  const clear = () => attributes.forEach((a) => a.clearUpdateRanges())
  draw(0)
  assert.equal(body.count, count)
  assert.equal(body.instanceMatrix.count, studentCount)
  for (const attr of attributes)
    assert.deepEqual(attr.updateRanges, [{ start: 0, count: count * attr.itemSize }])
  const hat = parent.children.find((m) => m.instanceColor)
  const id = hat.instanceColor.version
  clear()
  const before = clothing.getW(0)
  draw(0.02)
  assert.notEqual(clothing.getW(0), before)
  assert.equal(hat.instanceColor.version, id)
  assert.deepEqual(clothing.updateRanges, [{ start: 0, count: count * 4 }])
  for (const attr of [fibers, complexion, body.instanceMatrix]) assert.deepEqual(attr.updateRanges, [])
  const bytes = (attrs) => attrs.reduce((n, a) => n + a.array.byteLength, 0)
  t.diagnostic(
    `Seated body attributes per frame: ${count * 16} bytes vs ${bytes(attributes)} bytes for full buffers`,
  )
  clear()
  // A portal may miss several renders. Its pending range must still include
  // the first slot that changed, even when the crowd subsequently shrinks.
  people[39].p.x += 0.4
  draw(0.04)
  assert.deepEqual(body.instanceMatrix.updateRanges, [{ start: 39 * 16, count: 16 }])
  people.length = 5
  const first = people.shift()
  people.push(first)
  draw(0.06)
  assert.deepEqual(body.instanceMatrix.updateRanges, [{ start: 0, count: 40 * 16 }])
  assert.deepEqual(fibers.updateRanges, [{ start: 0, count: 5 * 4 }])
  const actual = new T.Matrix4()
  for (let i = 0; i < people.length; i++) {
    assert.equal(fibers.getW(i), people[i].p.person.index + 1)
    body.getMatrixAt(i, actual)
    assert.equal(actual.elements[12], Math.fround(people[i].p.x))
    const expected = new T.Color(people[i].look.visibleColor)
    assert.equal(hat.instanceColor.getZ(i), Math.fround(expected.b))
  }
  people.length = 0
  draw(0.08)
  assert.ok(parent.children.every((m) => !m.visible && m.count === 0))
})

test('distant walkers retain hair, backpack, ground contact and a hand-held umbrella', async () => {
  // Bake a moving hand and a seated head into the real pose atlas. No
  // WebGL context, downloads or game clock needed.
  const root = new T.Group()
  const body = new T.SkinnedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  const joints = {}
  for (const name of ['chest', 'head', 'hand_R']) {
    joints[name] = new T.Bone()
    body.add(joints[name])
  }
  body.bind(new T.Skeleton(Object.values(joints)))
  root.add(body)
  const actor = {
    root,
    bone: (name) => joints[name],
    mixer: {
      stopAllAction() {},
      setTime(t) {
        joints.hand_R.position.set(0, t, 0)
      },
    },
    play: () => ({ getClip: () => ({ duration: 1 }) }),
  }
  const asset = await bakeCrowd(
    actor,
    (reading, attentive) => () => {
      joints.head.position.y = attentive ? 1.3 : reading ? 1.1 : 1.2
    },
    () => {},
    () => {
      joints.hand_R.position.x = 0.3
    },
  )
  const group = new T.Group()
  const props = Array.from({ length: 4 }, () => new T.Mesh())
  const layer = crowdLayer(group, [asset], ...props)
  const [packs, shade, books, rain] = props.map((m) =>
    group.children.find((o) => o.geometry === m.geometry),
  )
  const torso = group.children.find((o) => o.geometry.attributes.clothing)
  const look = {
    model: 0,
    scale: 1,
    build: 1,
    tint: 0x818181,
    tone: 0xffffff,
    hairColor: 0x62290f,
    style: 1,
    visibleColor: 0x663399,
    pack: 0x116633,
    canopy: 0x445599,
  }
  const motion = { person: { index: 0 }, x: 0, z: 0, yaw: 0, gait: 0.13 }
  const matrix = new T.Matrix4()
  function position(mesh) {
    mesh.getMatrixAt(0, matrix)
    return new T.Vector3().setFromMatrixPosition(matrix)
  }
  const draw = (mode) => {
    layer.start()
    layer.draw(motion, look, 0, 2, mode, !!motion.seat)
    layer.finish()
    assert.equal(torso.count, 1)
    assert.equal(packs.count, 1)
    return torso.geometry.attributes.clothing.getW(0)
  }
  for (const d of [14.99, 15.01, 17.99, 18.01, 74.99, 75.01, 198]) {
    motion.z = d
    const dry = draw('dry')
    assert.equal(rain.visible, false)
    const wet = draw('rain')
    assert.ok(wet > dry)
    assert.ok(Math.abs(wet - dry - Math.round(wet - dry)) < 1e-4, 'preserve the walking phase')
    assert.equal(rain.count, 1)
    assert.equal(shade.count, 1)
    assert.equal(group.children.filter((m) => m.visible).length, 5)
    assert.ok(position(rain).distanceTo(new T.Vector3(0.3, 0.172, d + 0.003)) < 1e-4)
  }
  motion.gait = NaN
  const wetIdle = draw('rain')
  assert.ok(Number.isFinite(wetIdle))
  assert.ok(Math.abs(position(rain).y - 0.4118) < 1e-4)
  motion.seat = {}
  const reading = draw('read')
  assert.equal(books.count, 1)
  assert.equal(shade.count, 0)
  assert.equal(rain.count, 0)
  const hat = group.children.find((m) => m.visible && ![books, packs, torso].includes(m))
  assert.ok(Math.abs(position(hat).y - 1.1) < 1e-5)
  assert.ok(Math.abs(position(packs).y + 0.29) < 1e-5)
  const resting = draw('rest')
  assert.equal(books.count, 0)
  assert.ok(Math.abs(position(hat).y - 1.2) < 1e-5)
  const lecture = draw('lecture')
  assert.ok(Math.abs(position(hat).y - 1.3) < 1e-5)
  assert.equal(new Set([reading, resting, lecture]).size, 3)
})
