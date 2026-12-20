import * as T from 'three'
import { Masonry } from './archMesh'
import type { ExteriorDoor } from './exteriorDoors'
import { liftEdge, type Level } from './transit'
import { floorDatum, toGround } from './portals'
import { elevation } from './world'

// Match each interior reveal to its actual pair of moving exterior doors.
export function entryHardware(r: Level, d: ExteriorDoor) {
  const { building: b, floor } = r
  const group = new T.Group(),
    blocks = new Masonry()
  const trim = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.47,
    metalness: 0.32,
  })
  const finish = {
    academic: 0x443935,
    science: 0x313f41,
    library: 0x534132,
    commons: 0x353939,
    admin: 0x413531,
  }[b.kind]
  if (floor !== 'Loft') {
    const button = new Masonry()
    const x = -0.028,
      a = 1.16
    button.box(trim, 0xb0aaa2, x, 1.17, a, 0.035, 0.36, 0.114)
    for (const t of [-1, 1]) {
      const h = 1.17 + t * 0.065
      button.rod(trim, 0x282a2c, [x - 0.024, h, a], [x - 0.018, h, a], 0.033, 16)
      button.rod(trim, 0xd3cebb, [x - 0.026, h, a], [x - 0.024, h, a], 0.025, 16)
      for (const s of [-1, 1])
        button.rod(
          trim,
          0x282420,
          [x - 0.028, h + 0.01 * t, a],
          [x - 0.028, h - 0.006 * t, a + 0.012 * s],
          0.0028,
          5,
        )
    }
    blocks.append(button, liftEdge(r), 0, r.zCore, r.coreSign < 0 ? Math.PI : 0)
  }
  // Sunken rooms get a short, recessed light well, with cast-stone
  // retaining cheeks and a drainage strip. Only add it at windows below
  // the local ground line, never across a courtyard or an entry.
  const datum = floorDatum(r, d)
  if (datum < d.y)
    for (const q of r.windows) {
      if (
        Math.abs(q.x) < r.width / 2 - 0.05 &&
        Math.abs(q.z) < r.depth / 2 - 0.05 &&
        Math.abs(q.z - r.bridge) > 0.05
      )
        continue
      const pos = toGround(d, q.x - r.originX, q.z - r.originZ)
      const sill = q.y - q.height / 2
      const rise = elevation(pos.x, pos.z) - datum - sill
      if (rise < 0.08) continue
      const w = q.width + 0.11,
        depth = 0.73
      const top = Math.min(0.31, rise * 0.28, q.height * 0.21)
      const well = new Masonry()
      well.box(trim, 0x83796b, 0, -0.133, -depth * 0.5, w, 0.112, depth)
      well.box(trim, 0xaaa497, 0, top * 0.5 - 0.05, -depth, w, top + 0.14, 0.13)
      well.box(trim, 0xc7bfb0, 0, top, -depth, w + 0.04, 0.05, 0.19)
      for (const s of [-1, 1]) {
        well.box(
          trim,
          0x978d7a,
          s * w * 0.5,
          top * 0.5 - 0.05,
          -depth * 0.5,
          0.075,
          top + 0.14,
          depth,
        )
        well.box(trim, 0xc2b9a7, s * w * 0.5, top, -depth * 0.5, 0.103, 0.05, depth)
      }
      for (let i = 0; i < 4; i++)
        well.box(trim, 0x49483d, 0, -0.072, -0.34 - i * 0.045, w - 0.08, 0.016, 0.023)
      blocks.append(well, q.x, sill, q.z, q.yaw)
    }
  if (d.floor === floor) {
    const w = d.halfWidth,
      h = d.height
    for (const s of [-1, 1]) {
      if (w < 1.52)
        blocks.box(trim, finish, (1.52 + w) * 0.5 * s, h * 0.5, r.bridge, 1.52 - w, h, 0.106)
      blocks.box(trim, 0xa69a86, s * (w + 0.028), h * 0.5, r.bridge - 0.06, 0.054, h, 0.042)
    }
    if (h < 2.88) blocks.box(trim, finish, 0, (2.88 + h) / 2, r.bridge, 3.05, 2.88 - h, 0.106)
    blocks.box(trim, 0x8d8272, 0, 0.011, r.bridge - 0.048, 2 * w, 0.023, 0.132)
  }
  blocks.finish(group, 'Door reveals and call button')
  r.scene.add(group)
  return () => {
    group.removeFromParent()
    group.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose()
    })
    trim.dispose()
  }
}
