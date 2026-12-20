import { exteriorStep } from './exteriorStep'
import { railBlocked, southwest, hornbake, eastRamp } from './esjGrade.ts'
import { Masonry, type materials } from './archMesh'
import { additionalExits, projectSill, atDoor } from './doorFrame'
import type { DoorAssembly, ExteriorDoor } from './exteriorDoors'
import { esjFloors } from './esjPlan'

// On the hill the concourse and the upper west lobby meet different landings.
// The plan supplies the aperture. Exterior trim, animation and the approach
// consume the same world sill, including the rotation of the original porch.
export function esjLandings(city: Masonry, m: ReturnType<typeof materials>, leaves: DoorAssembly) {
  ramps(city, m)
  const pairs: ExteriorDoor[] = []
  for (const base of leaves.doors.slice()) {
    if (base.code !== 'ESJ') continue
    for (const o of additionalExits(base.code, base.floor)) {
      const { x, z, y, yaw } = projectSill(base, esjFloors[base.floor].bridge, o)
      const angle = yaw - Math.PI / 2,
        b = new Masonry()
      const west = base.floor === '1',
        court = o.id === 'ESJ-G-southwest'
      const depth = court ? 2.96 : west ? 1.52 : 1.08
      const w = o.halfWidth
      const frame = 0x35434b
      leaves.trim(b, { x, z, angle, depth, width: 2 * w + 1.74 }, base.code, 0, y, w, o.height, base.floor, o)
      const d = leaves.doors.at(-1)!
      pairs.push(d)
      // Recessed glazing, steel stops, threshold drain and operator plate.
      for (const s of [-1, 1]) {
        b.box(m.metal, frame, -depth * 0.5, y + 1.49, s * (w + 0.13), depth, 2.98, 0.094)
        b.box(m.stone, 0xe8e4da, -0.22, y + 1.54, s * (w + 0.44), 0.34, 3.08, 0.54)
        b.front(m.glass, 0xb2caca, -0.023, y + 1.41, s * (w + 0.41), 0.49, 2.37)
        b.box(m.metal, frame, -0.039, y + 1.45, s * (w + 0.695), 0.14, 2.89, 0.085)
        if (o.accessible && s === -1) {
          b.box(m.metal, 0xd9dcda, 0.011, y + 1.01, s * (w + 0.47), 0.062, 0.31, 0.204)
          b.box(m.solid, 0x155281, 0.047, y + 1.01, s * (w + 0.47), 0.018, 0.245, 0.17)
          b.rod(
            m.metal,
            0xe4e7ee,
            [0.053, y + 1.02, s * (w + 0.47)],
            [0.069, y + 1.02, s * (w + 0.47)],
            0.058,
            12,
          )
        }
      }
      b.box(m.glass, 0xb4d0d7, -0.041, y + 2.824, 0, 0.09, 0.339, w * 2 + 0.18)
      b.box(m.metal, frame, -0.24, y + 3.053, 0, 1.85, 0.104, 2 * w + 1.64)
      b.box(m.solid, 0xd7d5cf, -0.25, y + 3.154, 0, 1.92, 0.104, 2 * w + 1.68)
      b.box(m.stone, 0xd3cbbf, 0.28, y - 0.085, 0, 1.61, 0.17, 2 * w + 1.51)
      for (let i = 0; i < 5; i++)
        b.box(m.metal, 0x696864, 0.52 + i * 0.019, y + 0.002, 0, 0.01, 0.006, 2 * w + 0.1)
      if (court) {
        // Sheltered landing in front of the below-grade lounge.
        b.box(m.stone, 0xeae4dc, -1.42, y + 3.43, 0, 4.24, 0.46, 10.2)
        for (const s of [-1, 1]) {
          b.box(m.stone, 0xe0dacf, -1.6, y + 1.6, s * 3.34, 2.97, 3.26, 3.39)
          for (let j = 0; j < 4; j++) {
            const u = s * (2.07 + j * 0.84)
            b.front(m.glass, 0x9eb6bc, -0.064, y + 1.57, u, 0.812, 2.8)
            b.box(m.metal, frame, -0.057, y + 1.6, u - 0.409, 0.143, 3.21, 0.045)
          }
        }
      }
      city.append(b, x, 0, z, angle)
    }
  }
  return {
    blocked(x: number, z: number, r: number) {
      if (railBlocked(x, z, r)) return true
      for (const d of pairs) {
        if (Math.abs(x - d.x) > 6 || Math.abs(z - d.z) > 6) continue
        const p = atDoor(d, { x, z }),
          court = d.id === 'ESJ-G-southwest'
        if (Math.abs(p.x) < (court ? 5 : 1.56) + r && p.z < 0.025 + r && p.z > -(court ? 3.45 : 1.45) - r)
          return true
      }
      return false
    },
    surface(x: number, z: number) {
      for (const d of pairs) {
        if (Math.abs(x - d.x) > 4 || Math.abs(z - d.z) > 4) continue
        const p = atDoor(d, { x, z })
        if (p.z < -0.74 || p.z > 3.5 || Math.abs(p.x) > 2.35) continue
        const w = Math.max(0, Math.min(1, (3.5 - p.z) / 2.41, (2.35 - Math.abs(p.x)) / 0.73))
        return { w, y: d.y }
      }
    },
  }
}

function ramps(b: Masonry, m: ReturnType<typeof materials>) {
  const s = southwest,
    h = hornbake,
    a = eastRamp
  const rail = (x: number, y: number, z: number, u: number, v: number, w: number) => {
    for (const height of [0.69, 0.935])
      b.rod(m.metal, 0x707879, [x, y + height, z], [u, v + height, w], 0.025, 10)
    const count = Math.ceil(Math.hypot(x - u, z - w) / 1.72)
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        px = x + t * (u - x),
        py = y + t * (v - y),
        pz = z + t * (w - z)
      b.rod(m.metal, 0x777e81, [px, py - 0.16, pz], [px, py + 0.93, pz], 0.023, 9)
      b.rod(m.metal, 0x464948, [px, py, pz], [px, py + 0.039, pz], 0.057, 9)
    }
  }
  for (const sign of [-1, 1]) {
    const x = s.x + sign * s.half,
      edge = h.x + sign * h.half,
      z = a.z + sign * a.half
    rail(x, s.lower, s.foot, x, s.upper, s.top)
    rail(edge, h.upper, h.end, edge, h.lower, h.start)
    rail(a.start, a.lower, z, a.end - 0.98, a.upper, z)
  }
  // Cast-concrete runs with transverse joints and stone nosings.
  for (let i = 0; i < 24; i++) {
    const t = i / 24,
      u = (i + 1) / 24
    const corner = (f: number, side: number): [number, number, number] => [
      s.x + side * s.half,
      s.lower + (s.upper - s.lower) * f + 0.014,
      s.foot + (s.top - s.foot) * f,
    ]
    b.face(m.paving, i % 3 ? 0xd1cabd : 0xcec8be, [corner(t, -1), corner(u, -1), corner(u, 1), corner(t, 1)])
    b.rod(m.stone, 0x8e897f, corner(t, -1), corner(t, 1), 0.008, 5)
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 8,
      u = (i + 1) / 8
    const corner = (f: number, side: number): [number, number, number] => [
      a.start + (a.end - a.start) * f,
      a.lower + (a.upper - a.lower) * f + 0.016,
      a.z + side * a.half,
    ]
    b.face(m.paving, 0xd2cdc3, [corner(t, -1), corner(t, 1), corner(u, 1), corner(u, -1)])
    b.rod(m.stone, 0x918b84, corner(t, -1), corner(t, 1), 0.008, 5)
  }
  const span = (h.start - h.end) / h.count
  for (let i = 0; i < h.count; i++) {
    const z = h.start - span * (i + 0.5),
      y = h.lower + ((h.upper - h.lower) * (i + 1)) / h.count
    exteriorStep(
      b,
      'hornbake',
      [h.x, y, z],
      span,
      2 * h.half + 0.08,
      0.326,
      [m.stone, 0xd5cec2],
      [m.metal, 0x9d9a92],
    )
  }
}
