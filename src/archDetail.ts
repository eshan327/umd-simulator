import * as T from 'three'
import type { Masonry, materials, Point } from './archMesh'
import type { Facade } from './entryGrade'

type Palette = ReturnType<typeof materials>
const cream = 0xf5efe3,
  bright = 0xfffdf4,
  shade = 0xc3b8a6,
  bronze = 0x333d3e
const pi = Math.PI

// Coordinates in this file follow the porch assembly. Positive X faces
// the visitor. Local Z is the distance along the front of the building.
export function details(b: Masonry, m: Palette, p: Facade) {
  const { code } = p
  const box = (x: number, y: number, z: number, d: number, h: number, w: number, c = cream) =>
    b.box(m.solid, c, x, y, z, d, h, w)
  const rod = (a: Point, c: Point, r: number, tint = cream) => b.rod(m.solid, tint, a, c, r, 6)
  const ring = (x: number, y: number, z: number, r: number, gauge: number, arc = 2 * pi, tint = cream) => {
    b.geometry(m.solid, tint, new T.TorusGeometry(r, gauge, 5, 32, arc).rotateY(pi / 2).translate(x, y, z))
  }
  const disk = (x: number, y: number, z: number, r: number, half = false) => {
    const arc = half ? pi : pi * 2
    const rim = (a: number): Point => [x, y + r * Math.sin(a), z + r * Math.cos(a)]
    const pts: Point[] = [[x, y, z]]
    for (let i = 32; i >= 0; i--) pts.push(rim((arc * i) / 32))
    b.face(m.metal, 0x35474c, pts)
    ring(x + 0.027, y, z, r + 0.031, 0.055, arc, bright)
    ring(x + 0.024, y, z, r + 0.117, 0.028, arc, shade)
    if (half) {
      ring(x + 0.038, y, z, r * 0.366, 0.021, arc)
      for (let i = 0; i <= 8; i++) {
        const a = (i * pi) / 8
        rod([x + 0.038, y, z], [x + 0.038, y + r * Math.sin(a), z + r * Math.cos(a)], 0.017)
      }
      box(x + 0.062, y - 0.056, z, 0.14, 0.105, 2 * r + 0.41)
    } else {
      for (const v of [-2, -1, 0, 1, 2]) {
        const a = v * r * 0.344,
          h = 2 * Math.sqrt(r * r - a * a)
        box(x + 0.049, y + a, z, 0.041, 0.028, h)
        box(x + 0.056, y, z + a, 0.036, h, 0.027)
      }
    }
  }
  const rakes = (
    x: number,
    y: number,
    z: number,
    r: number,
    rise: number,
    deep: number,
    thick: number,
    color: number,
  ) => {
    for (const s of [-1, 1]) {
      const slope = Math.atan2(rise * s, r)
      b.geometry(
        m.solid,
        color,
        new T.BoxGeometry(deep, thick, Math.hypot(r, rise) + 0.06)
          .rotateX(slope)
          .translate(x, y + rise / 2, z + (s * r) / 2),
      )
    }
  }
  function pediment(x: number, y: number, z: number, r: number, rise: number) {
    b.face(m.stone, cream, [
      [x, y, z + r],
      [x, y, z - r],
      [x, y + rise, z],
    ])
    box(x + 0.01, y - 0.055, z, 0.26, 0.117, 2 * r + 0.09)
    rakes(x + 0.05, y, z, r, rise, 0.16, 0.105, bright)
    rakes(x + 0.06, y - 0.075, z, r * 0.92, rise * 0.94, 0.12, 0.044, shade)
  }
  function shield(x: number, y: number, r: number, tint: number) {
    const v = (z: number, h: number): Point => [x, y + h * r, z * r]
    b.face(m.stone, tint, [v(0.51, 0), v(0, -0.46), v(-0.51, 0), v(-0.6, 0.73), v(0, 0.91), v(0.6, 0.73)])
    for (const s of [-1, 1]) {
      rod(v(0.56 * s, 0.71), v(0.51 * s, 0.02), 0.038 * r, shade)
      rod(v(0.51 * s, 0.02), v(0, -0.46), 0.038 * r, shade)
      for (let i = 0; i < 3; i++) {
        const a = (i + 0.5) * 0.142 * s
        box(x + 0.031, y + 0.33 * r, a * r, 0.063, 0.674 * r, 0.073 * r, shade)
      }
    }
  }
  function ornament(x: number, eave: number, peak: number) {
    const half = p.width * 0.5
    // A second rake, narrow bed moulding and individually spaced dentils.
    rakes(x + 0.169, eave - 0.196, 0, half - 0.45, peak * (1 - 0.45 / half), 0.117, 0.082, shade)
    for (const side of [-1, 1])
      for (let u = 0.17; u < half - 0.47; u += 0.29)
        box(x + 0.194, eave + peak * (1 - u / half) - 0.26, side * u, 0.115, 0.097, 0.111, bright)
    const y = eave + peak * 0.398
    if (['CHC', 'JMZ', 'KEY'].includes(code)) return
    if (['MMH', 'WDS', 'ESJ'].includes(code)) {
      disk(x + 0.02, eave + peak * 0.22, 0, Math.min(1.04, peak * 0.31), true)
      return
    }
    if (code !== 'SKN')
      disk(x + 0.016, y, 0, code === 'ADM' ? 0.545 : code === 'LEE' || code === 'MIT' ? 0.425 : 0.46)
    if (!['ADM', 'SKN', 'SYM'].includes(code)) return
    // Low-relief carving. Suggest the photographed shield and garlands,
    // without claiming a reconstruction of the university heraldry.
    const tint = code === 'SKN' ? 0xd7cdbc : 0xcaa87a
    const scale = code === 'ADM' ? 1.21 : code === 'SYM' ? 0.71 : 0.93
    if (code === 'SKN') shield(x + 0.147, y - 0.25, 0.99, tint)
    for (const s of [-1, 1]) {
      const point = (z: number, h: number): Point => [x + 0.152, y + scale * h, s * scale * z]
      const a = point(0.46, 0.45),
        c = point(0.93, 0.42),
        k = point(1.26, -0.063)
      rod(a, c, 0.073, tint)
      rod(c, k, 0.093, tint)
      rod(k, point(1.83, -0.267), 0.062, tint)
      rod(point(1.83, -0.267), point(2.09, -0.27), 0.058, tint)
      for (let i = 0; i < 11; i++) {
        const angle = i * 0.19
        const xyz = point(0.67 + i * 0.109, 0.34 - 0.68 * Math.sin(angle))
        b.geometry(
          m.solid,
          i % 3 === 0 ? shade : tint,
          new T.SphereGeometry(1, 7, 4)
            .scale(0.102, 0.093, 0.161)
            .rotateX((0.91 - angle) * s)
            .translate(...xyz),
        )
      }
      box(x + 0.096, y - 0.416 * scale, s * scale * 1.51, 0.199, 0.075, 1.553 * scale, tint)
      rod(point(0.48, -0.43), point(0.82, -0.58), 0.071, tint)
    }
  }
  function roof() {
    // Depth, spring line and pitch follow the local county roof planes.
    // Each dormer cheek continues into its slope to avoid an open side.
    const dormer = (x: number, y: number, z: number, type: 'shed' | 'gable' | 'round', size = 1) => {
      const w = 1.35 * size,
        h = 1.454 * size
      const round = type === 'round'
      box(x - 0.95, y + 0.46 * h, z, 1.94, h * 1.11, w, 0xd8d6ca)
      box(x + 0.052, y + h * 0.5, z, 0.111, h, w + 0.11)
      b.front(m.glass, 0xf7f2e8, x + 0.128, y + 0.51 * h, z, w * 0.83, h * 0.886)
      for (const s of [-1, 1]) box(x + 0.143, y + h * 0.5, z + s * w * 0.438, 0.095, h + 0.08, 0.093, bright)
      for (let j = 1; j <= 3; j++) box(x + 0.15, y + h * j * 0.25, z, 0.052, 0.042, w * 0.88)
      box(x + 0.15, y + h * 0.5, z, 0.052, h, 0.043)
      box(x + 0.102, y - 0.013, z, 0.321, 0.111, w + 0.205)
      if (round) {
        b.geometry(
          m.solid,
          cream,
          new T.CylinderGeometry(w * 0.52, w * 0.52, 1.82, 18)
            .rotateZ(pi * 0.5)
            .translate(x - 0.81, y + h, z),
        )
        disk(x + 0.146, y + h, z, w * 0.424, true)
      }
      if (type === 'gable') pediment(x + 0.195, y + h, z, w * 0.592, 0.389)
      if (!round) box(x - 0.896, y + h + 0.021, z, 2.27, 0.145, w + 0.23, bright)
      if (type === 'shed') box(x - 0.89, y + h + 0.121, z, 2.33, 0.066, w + 0.284, bronze)
    }
    const chimney = (x: number, y: number, z: number, wide = 0.958) => {
      b.box(m.brick, 0xded0c3, x, y - 1.69, z, 1.412, 3.38, wide, 3.45)
      b.box(m.brick, 0xffecda, x, y - 0.137, z, 1.538, 0.243, wide + 0.146, 3.45)
      box(x, y + 0.012, z, 1.46, 0.107, wide + 0.087, 0x83776b)
      box(x, y + 0.085, z, 1.22, 0.102, wide * 0.804, bronze)
    }
    for (const s of [-1, 1]) {
      if (code === 'CHC' || code === 'JMZ') {
        for (const u of [7.56, 11.07, 14.58])
          dormer(code === 'JMZ' ? -3.96 : -3.87, code === 'JMZ' ? 28.61 : 28.907, u * s, 'shed', 0.98)
      } else if (code === 'SYM') {
        for (const u of [6.53, 9.59, 12.65, 15.71, 18.77]) dormer(-2.89, 15.79, u * s, 'round', 0.84)
        chimney(-5.74, 20.045, s * 19.68, 1.143)
      } else if (code === 'WDS') {
        chimney(-6.39, 19.68, s * 10.86, 1.122)
      } else if (code === 'HJP') {
        dormer(-2.11, 27.61, s * 6.68, 'round', 0.88)
        dormer(-0.16, 27.532, s * 2.47, 'round', 0.875)
        if (s === 1) {
          const run = 3.884,
            rise = 3.489
          b.geometry(
            m.slate,
            0xf2f3f3,
            new T.BoxGeometry(Math.hypot(run, rise), 0.153, 10.943)
              .rotateZ(-Math.atan2(rise, run))
              .translate(0.412 - run / 2, 26.978 + rise / 2, 0),
          )
          box(0.357, 26.938, 0, 0.436, 0.236, 11.134)
        }
        if (s === 1) for (const u of [21, 31.5, 41.9, 52.2]) dormer(-2.21, 27.63, u, 'round', 0.892)
      } else if (code === 'MMH') {
        for (const u of [7.13, 10.55, 13.97, 17.39]) dormer(-3.22, 15.477, s * u, 'round', 0.86)
        chimney(-6.21, 20.36, s * 15.87)
      } else if (code === 'LEE') {
        for (const u of [9.55, 14.18, 18.81, 23.44, 28.07]) dormer(-3.19, 11.596, s * u, 'gable', 0.927)
      } else if (code === 'MIT') chimney(-8.18, 15.21, s * 24.74)
      else if (code === 'ESJ') chimney(-4.83, 20.93, s * 10.76)
      else if (code === 'SKN') {
        for (const u of [11.4, 22.8]) {
          box(-6.81, 25.36, s * u, 1.14, 0.98, 1.73, bronze)
          for (let k = 0; k < 4; k++) box(-6.22, 25.438 + 0.103 * k, s * u, 0.124, 0.041, 1.66, 0x878785)
          box(-6.81, 25.92, s * u, 1.35, 0.136, 1.99, 0x767369)
        }
      }
    }
  }
  function transom(x: number, y: number, u: number, w: number, height: number) {
    box(x, y, u, 0.16, height + 0.19, w + 0.19, bright)
    b.front(m.glass, 0xf2f2e5, x + 0.094, y, u, w, height)
    const n = Math.round(w / height)
    for (let k = 0; k < n; k++) {
      const l = u - w / 2 + (k * w) / n,
        r = l + w / n
      for (const s of [-1, 1])
        rod([x + 0.12, y + s * height * 0.49, l], [x + 0.12, y - s * height * 0.49, r], 0.013, cream)
    }
  }
  function balcony(x: number, y: number, span: number) {
    for (const h of [0.115, 0.857]) b.box(m.metal, bronze, x, y + h, 0, 0.05, 0.051, 2 * span)
    const count = Math.ceil((span * 2) / 0.151)
    for (let k = 0; k <= count; k++) {
      const u = -span + (2 * span * k) / count
      b.box(m.metal, bronze, x, y + 0.431, u, k % 6 === 0 ? 0.047 : 0.023, 0.869, k % 6 === 0 ? 0.047 : 0.023)
    }
  }
  return { roof, ornament, transom, pediment, balcony, shield, disk }
}
