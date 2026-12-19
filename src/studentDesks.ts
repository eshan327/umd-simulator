import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { studentCount } from './studentLife'
import type { Motion } from './studentMotion'
import { seeded } from './world'

// Small independent pages of notes and document windows. All text-like
// strokes are abstract ink. The content is synthetic, with no external UI.
function page(laptop: boolean, dark: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = laptop ? 320 : 640
  const ctx = canvas.getContext('2d')!,
    random = seeded(laptop ? 88 : 37)
  const ink = dark ? '#a3bbd8' : '#304d68'
  const background = dark ? '#273546' : '#f4eee0'
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 512, canvas.height)
  if (laptop) {
    ctx.fillStyle = dark ? '#1c2332' : '#354964'
    ctx.fillRect(0, 0, 512, 22)
    ctx.fillStyle = dark ? '#1b242f' : '#ced6de'
    ctx.fillRect(0, 22, 119, 298)
    ctx.fillStyle = ink
    for (let i = 0; i < 16; i++) ctx.fillRect(16, 38 + i * 13, 34 + random() * 51, 3)
    ctx.fillStyle = '#ac583a'
    ctx.fillRect(156, 43, 168, 11)
  } else {
    ctx.fillStyle = '#b7cbd4'
    for (let i = 0; i < 22; i++) ctx.fillRect(0, 35 + 26 * i, 512, 2)
    ctx.fillStyle = '#cc8574'
    ctx.fillRect(51, 0, 2, 640)
  }
  ctx.fillStyle = ink
  for (let i = 0; i < (laptop ? 16 : 20); i++) {
    let x = laptop ? 156 : 66
    const y = laptop ? 80 + i * 13 : 58 + i * 26
    const end = 280 + random() * 169
    while (x < end) {
      const count = 4 + Math.floor(random() * 7)
      if (laptop) ctx.fillRect(x, y, count * 5, 4)
      else for (let j = 0; j < count; j++) ctx.fillRect(x + j * 5, y - random() * 7, 4, 5 + random() * 6)
      x += count * 5 + 10
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function studyKit(parent: T.Group) {
  const parts: T.BufferGeometry[] = []
  function box(w: number, h: number, d: number, y: number, z: number, color: number, a = 0, x = 0) {
    const g = new T.BoxGeometry(w, h, d).rotateX(a).translate(x, y, z)
    const attr = new T.Float32BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    const c = new T.Color(color)
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b)
    parts.push(g.setAttribute('color', attr))
  }
  function batch(g: T.BufferGeometry, m: T.Material) {
    const set = new T.InstancedMesh(g, m, studentCount)
    set.name = 'Lecture notes'
    set.count = 0
    set.frustumCulled = false
    set.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(set)
    return set
  }
  const tilt = 0.294
  box(0.277, 0.011, 0.179, 0.006, 0, 0xb9bbbf)
  box(0.25, 0.003, 0.094, 0.012, 0.029, 0x282b30)
  box(0.081, 0.001, 0.056, 0.012, -0.048, 0x8e9299)
  box(0.274, 0.177, 0.007, 0.094, 0.111, 0x50545a, tilt)
  const machine = batch(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }),
  )
  parts.length = 0
  box(0.154, 0.006, 0.191, 0.004, 0, 0x494f66)
  box(0.008, 0.008, 0.155, 0.005, 0.001, 0x434862, 0, -0.085)
  const book = batch(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
  const notes = batch(
    new T.PlaneGeometry(0.151, 0.184).rotateX(-Math.PI / 2).translate(0, 0.008, 0),
    new T.MeshLambertMaterial({ map: page(false, false) }),
  )
  const screens = [false, true].map((dark) =>
    batch(
      new T.PlaneGeometry(0.258, 0.158).rotateY(Math.PI).rotateX(tilt).translate(0, 0.096, 0.106),
      new T.MeshBasicMaterial({ map: page(true, dark), color: 0xd8dadf }),
    ),
  )
  const groups = [machine, book, notes, ...screens]
  const transform = new T.Matrix4(),
    local = new T.Matrix4(),
    size = new T.Vector3()
  return {
    start() {
      for (const m of groups) m.count = 0
    },
    add(p: Motion) {
      const seat = p.seat,
        id = p.person.index
      if (!seat || seat.room !== '0130' || !seat.row || (p.seated ?? 1) < 0.67 || id % 4 === 1) return
      const laptop = (id * 7) % 11 < 6
      // TYD arm pivots at +.236 and unfolds toward the sitter. Align
      // accessories with the physical tablet, independent of body scale.
      transform.makeRotationY(seat.yaw + Math.PI).setPosition(seat.x, seat.y + 0.244, seat.z)
      const tilt = (((id * 23) % 13) - 6) * 0.014
      transform.multiply(
        local.makeRotationY(tilt).setPosition(laptop ? 0.079 : 0.108, 0, laptop ? 0.244 : 0.22),
      )
      transform.scale(size.setScalar(T.MathUtils.smoothstep(p.seated ?? 1, 0.67, 0.98)))
      const base = laptop ? machine : book
      const face = laptop ? screens[id % 2] : notes
      base.setMatrixAt(base.count++, transform)
      face.setMatrixAt(face.count++, transform)
    },
    finish() {
      for (const set of groups) {
        set.visible = !!set.count
        if (set.count) set.instanceMatrix.needsUpdate = true
      }
    },
  }
}
