import * as T from 'three'
import { exteriorStep } from './exteriorStep'
import { westFlight } from './approach'
import { Masonry, type materials, pattern } from './archMesh'
type Palette = ReturnType<typeof materials>
const limestone = 0xe9e6df,
  white = 0xf6f8f7,
  aluminum = 0x8f9996,
  steel = 0x3b484e

// Survey shells 458093 and 458092 meet at a five-metre change of grade.
// The Campus Drive end faces Patterson, unlike the older south portico.
// Retain the county walls for collision. Replace their repetitive windows
// with two storeys of curtain wall and a lower glazed link at the return.
export function annexWall(id: number, x: number, z: number) {
  return (
    (id === 458093 &&
      ((z < -158 && x > 4 && x < 55) || (x < 4 && z < -121.6) || (x < 47 && z > -124.3 && z < -121))) ||
    (id === 458092 && x > 10.4 && x < 11.2 && z < -113.2)
  )
}
export function glassAnnex(city: Masonry, m: Palette) {
  const b = new Masonry()
  const bay = (
    mesh: Masonry,
    x: number,
    y: number,
    u: number,
    w: number,
    h: number,
    cols: number,
    rows: number,
    paint = aluminum,
  ) => {
    const dx = w / cols,
      dy = h / rows
    for (let i = 0; i < cols; i++) {
      const a = u - w / 2 + (i + 0.5) * dx
      for (let k = 0; k < rows; k++) mesh.front(m.glass, 0xaacada, x, y - h / 2 + (k + 0.5) * dy, a, dx, dy)
      mesh.box(m.metal, paint, x + 0.039, y, a - dx / 2, 0.085, h, 0.071)
    }
    mesh.box(m.metal, paint, x + 0.039, y, u + w / 2, 0.082, h, 0.071)
    for (let k = 0; k <= rows; k++) mesh.box(m.metal, paint, x + 0.06, y - h / 2 + k * dy, u, 0.094, 0.071, w)
  }
  // Tall western reading-room gable and a single narrow slot of daylight.
  for (const [u, w] of [
    [28.97, 6.863],
    [20.407, 1.679],
  ]) {
    for (const [y, h] of [
      [12.52, 4.77],
      [18.764, 4.912],
    ]) {
      b.box(m.stone, white, 0.094, y, u, 0.084, h + 0.341, w + 0.376)
      bay(b, 0.163, y, u, w, h, w > 2 ? 6 : 2, 3, white)
      if (w > 2)
        for (let j = -1; j <= 1; j++)
          b.box(m.solid, white, 0.203, y, u + (j * w) / 3, 0.147, h + 0.094, 0.136)
    }
  }
  b.box(m.stone, white, 0.077, 16.42, 20.407, 0.08, 14.014, 2.103)
  const peak = 28.55,
    eave = 23.61,
    w = 7.36
  b.face(
    m.brick,
    0xffeee3,
    [
      [0.214, eave, 29.254 + w],
      [0.214, eave, 29.254 - w],
      [0.214, peak, 29.254],
    ],
    undefined,
    3.45,
  )
  for (const sign of [-1, 1]) {
    const angle = Math.atan2((peak - eave) * sign, w),
      length = Math.hypot(w, peak - eave)
    for (const [x, depth, material, color] of [
      [0.203, 0.38, m.stone, white],
      [-9.38, 18.975, m.slate, 0xe5eaea],
    ] as const)
      b.geometry(
        material,
        color,
        new T.BoxGeometry(depth, 0.15, length + 0.17)
          .rotateX(angle)
          .translate(x, (peak + eave) / 2, 29.254 + (sign * w) / 2),
      )
  }
  // The four pale masonry fins divide three glazing bays, with slender
  // aluminium mullions on a finer rhythm set well behind the canopy.
  const low = 10.061,
    high = 21.513,
    stride = 2.722
  b.box(m.stone, 0xd4cbba, 0.085, 7.11, 4.41, 0.203, 5.952, 9.046)
  bay(b, 0.082, (low + high) / 2, 4.4, 8.24, high - low, 9, 4, white)
  for (let i = 0; i < 4; i++)
    b.box(m.stone, limestone, 0.217, (high + low) / 2, 0.317 + i * stride, 0.289, high - low, 0.633)
  b.box(m.solid, white, 0.193, 15.502, 4.41, 0.123, 0.424, 8.732)
  b.box(m.stone, white, 0.184, 22.508, 4.4, 0.353, 2.05, 8.821)
  for (const center of [1.67, 4.4, 7.126]) {
    for (const dir of [-1, 1]) {
      b.box(m.metal, white, 0.223, 11.443, center + dir * 0.989, 0.071, 2.775, 0.072)
      b.box(m.metal, steel, 0.261, 11.348, center + dir * 0.172, 0.044, 0.552, 0.044)
    }
    b.box(m.metal, white, 0.214, 12.817, center, 0.107, 0.086, 2.054)
  }
  b.box(m.stone, limestone, 0.228, 9.876, 4.414, 0.362, 0.376, 9.026)
  for (let k = 0; k < 12; k++) b.box(m.stone, 0xc6bfb6, 0.367, 22.568, 0.39 + 0.73 * k, 0.014, 1.913, 0.01)
  b.box(m.solid, white, 0.172, 23.624, 10.78, 0.348, 0.125, 21.764)
  const lettering = m.textured(
    pattern(1024, 206, (ctx) => {
      ctx.fillStyle = '#263133'
      ctx.textAlign = 'center'
      ctx.font = '68px Georgia,serif'
      ctx.fillText('EDWARD ST. JOHN', 512, 89)
      ctx.font = '38px Georgia,serif'
      ctx.fillText('LEARNING AND TEACHING CENTER', 512, 151)
    }),
  )
  lettering.transparent = true
  lettering.depthWrite = false
  lettering.polygonOffset = true
  lettering.polygonOffsetUnits = -1
  b.front(lettering, white, 0.39, 22.48, 4.4, 8.451, 1.691)
  // The glazed return along the atrium is visible from both approach levels.
  const south = new Masonry()
  bay(south, 0.134, 15.79, -14.37, 28.503, 11.512, 24, 4, aluminum)
  south.box(m.stone, limestone, 0.17, 22.49, -14.411, 0.376, 2.064, 28.725)
  for (const k of [0, 2.78, 5.56]) {
    south.box(m.stone, white, 0.256, 15.8, -k, 0.337, 11.547, 0.519)
  }
  for (const h of [9.872, 15.601, 21.379])
    south.box(m.metal, aluminum, 0.224, h, -14.373, 0.238, 0.193, 28.669)
  b.append(south, 0, 0, 0, Math.PI / 2)
  // North elevation along Campus Drive. Two courses of paired lights
  // and an almost continuous clerestory under the overhanging eave.
  const north = new Masonry()
  for (let i = 0; i < 16; i++) {
    const u = (i + 0.5) * 3.53
    for (const [y, h] of [
      [12.681, 4.441],
      [18.84, 3.72],
    ]) {
      if (i > 1 && i < 5 && y < 14) continue
      const w = i < 2 && y < 14 ? 1.62 : 1.377
      north.box(m.stone, white, 0.054, y, u, 0.156, h + 0.239, w + 0.267)
      bay(north, 0.143, y, u, w, h, 2, 3, white)
    }
    if (i > 7) bay(north, 0.127, 7.339, u, 1.745, 3.274, 2, 2, white)
  }
  north.box(m.stone, white, 0.063, 12.66, 12.348, 0.222, 4.967, 9.956)
  bay(north, 0.197, 12.741, 12.348, 9.676, 4.479, 9, 3, white)
  bay(north, 0.046, 22.161, 28.23, 56.137, 2.121, 51, 1, white)
  north.box(m.stone, white, 0.104, 20.984, 28.23, 0.265, 0.255, 56.578)
  north.box(m.stone, white, 0.109, 23.347, 28.23, 0.372, 0.332, 56.677)
  city.append(north, 2.402, 0, -158.358, Math.PI / 2 + 0.0247)
  // Reach the recessed wall at the foot of the grade, preserving the
  // pre-existing walk boundary instead of closing the lower courtyard.
  bay(b, -7.249, 10.308, -4.203, 8.102, 11.613, 6, 4, steel)
  b.box(m.metal, 0x9da697, -7.195, 15.992, -4.129, 0.462, 0.72, 8.32)
  for (const z of [-1.874, -5.81]) {
    b.box(m.metal, steel, -7.181, 6.092, z, 0.221, 3.063, 2.755)
    bay(b, -7.052, 6.094, z, 2.56, 2.911, 2, 1, aluminum)
  }
  b.box(m.metal, steel, -7.113, 7.748, -4.071, 0.811, 0.167, 7.827)
  b.box(m.metal, steel, -7.754, 24.671, 15.643, 5.09, 2.28, 8.492)
  for (let i = 0; i < 8; i++)
    b.box(m.metal, 0x697177, -5.159, 24.491 + 0.104 * i, 15.293, 0.086, 0.031, 5.202)
  city.append(b, 3.297, 0, -121.778, Math.PI + 0.0247)
}

// The stairs run beneath the bright parapet. The upper walkway follows
// its north face. Rail segments stop at both landings.
export function westApproach(
  b: Masonry,
  m: Palette,
  block: (x: number, z: number, d: number, w: number) => void,
) {
  const f = westFlight,
    rise = (f.top - f.bottom) / 32
  const wallZ = f.z - f.half - 0.367
  b.box(m.stone, 0xd7d3c9, -4.778, 7.197, wallZ, 16.17, 5.95, 0.717)
  b.box(m.solid, white, -4.778, f.top + 0.056, wallZ, 16.18, 0.174, 0.782)
  for (let i = 0; i < 16; i++) {
    const x = -12.353 + i * 1.01
    b.box(m.metal, 0xdddeda, x, f.top + 0.534, wallZ, 1.001, 0.959, 0.136)
    b.box(m.solid, 0xaea692, x - 0.505, 7.189, wallZ + 0.359, 0.017, 5.603, 0.011)
  }
  b.box(m.metal, white, -4.776, f.top + 1.019, wallZ, 16.241, 0.076, 0.164)
  block(-4.778, wallZ, 16.238, 0.771)
  const rail = (start: number, end: number, y: number, foot: number, z: number) => {
    const n = Math.ceil((end - start) / 1.19)
    for (let i = 0; i <= n; i++) {
      const x = start + ((end - start) * i) / n,
        v = y + ((foot - y) * i) / n
      b.rod(m.metal, aluminum, [x, v - 0.223, z], [x, v + 0.952, z], 0.036, 7)
    }
    for (const h of [0.293, 0.541, 0.933])
      b.rod(m.metal, aluminum, [start, y + h, z], [end, foot + h, z], h > 0.9 ? 0.04 : 0.019, 7)
  }
  for (const [start, top] of [
    [f.start, f.top],
    [f.restart, f.top - rise * 16],
  ]) {
    for (let i = 0; i < 16; i++) {
      const x = start + 0.2 + 0.4 * i,
        y = top - rise * (i + 0.5)
      exteriorStep(
        b,
        'west',
        [x, y, f.z],
        0.4,
        f.half * 2 + 0.128,
        0.786,
        [m.stone, limestone],
        [m.solid, white],
      )
      b.box(m.stone, limestone, x, y - 0.819, f.z + f.half + 0.086, 0.4, 2.093, 0.33)
    }
    for (const s of [-1, 1]) rail(start, start + 6.4, top, top - 16 * rise, f.z + s * (f.half - 0.126))
  }
  const midY = (f.top + f.bottom) / 2
  b.box(m.stone, limestone, (f.mid + f.restart) * 0.5, midY - 0.441, f.z, 1.4, 0.882, f.half * 2 + 0.147)
  b.box(m.stone, limestone, (f.mid + f.restart) * 0.5, midY - 0.862, f.z + f.half + 0.086, 1.4, 2.11, 0.33)
  for (const s of [-1, 1]) {
    const z = f.z + s * (f.half - 0.126)
    rail(f.mid + 0.011, f.restart - 0.011, midY, midY, z)
    block((f.start + f.end) / 2, z, f.end - f.start + 0.17, 0.169)
  }
}
