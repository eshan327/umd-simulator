import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Masonry, pattern, type Point } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import { seeded, type Seat } from './world'
type Finish = ReturnType<typeof interiorMaterials>
type Block = (x: number, z: number, w: number, d: number) => void
type Service = 'conference' | 'billing' | 'financialAid' | 'equipment' | 'cafe'

// In this local frame the glazed gallery is behind v=0. The whole room
// rotates together, including seat directions, standing points and footprints.
export function campusServices(
  parent: Masonry,
  m: Finish,
  block: Block,
  seats: Seat[],
  service: Service,
  x: number,
  s: number,
  w: number,
  d: number,
  cross: number,
  h: number,
) {
  const b = new Masonry(),
    turn = s < 0 ? Math.PI : 0
  const { metal, wood, plain, rug, glass, lamp } = m
  const ink = 0x2c3033,
    cream = 0xeae6db,
    nickel = 0xa3a69e,
    walnut = 0x75402a,
    brass = 0xb59a61
  const world = (u: number, v: number) => ({
    x: x + s * u,
    z: s * (cross + v),
  })
  function solid(u: number, v: number, width: number, depth: number) {
    const p = world(u, v)
    block(p.x, p.z, width, depth)
    m.shadow(p.x, p.z, width, depth)
  }
  const cup = (
    a: T.Material,
    color: number,
    u: number,
    y: number,
    v: number,
    rt: number,
    rb: number,
    t: number,
  ) => {
    b.geometry(a, color, new T.CylinderGeometry(rt, rb, t, 14).translate(u, y, v))
  }
  const box = (
    a: Masonry,
    mat: T.Material,
    tint: number,
    u: number,
    y: number,
    v: number,
    width: number,
    t: number,
    length: number,
    r: number,
  ) => {
    a.geometry(mat, tint, new RoundedBoxGeometry(width, t, length, 1, r).translate(u, y, v))
  }
  function chair(
    u: number,
    v: number,
    heading: number,
    color: number,
    mode: 'swivel' | 'bench' | 'cafe' = 'bench',
  ) {
    const a = new Masonry(),
      swivel = mode === 'swivel',
      cafe = mode === 'cafe'
    const width = cafe ? 0.442 : swivel ? 0.535 : 0.603
    box(a, cafe ? wood : rug, color, 0, 0.436, 0, width, 0.083, 0.464, 0.027)
    box(
      a,
      cafe ? wood : rug,
      color,
      0,
      swivel ? 0.765 : 0.696,
      0.22,
      width,
      swivel ? 0.604 : 0.41,
      0.075,
      0.031,
    )
    if (swivel) {
      for (let i = 0; i < 8; i++)
        a.box(plain, 0x292625, 0, 0.554 + i * 0.06, 0.259, width - 0.063, 0.006, 0.005)
      a.rod(metal, nickel, [0, 0.078, 0], [0, 0.426, 0], 0.051, 8)
      for (let j = 0; j < 5; j++) {
        const angle = j * Math.PI * 0.4,
          p = 0.256 * Math.sin(angle),
          q = 0.256 * Math.cos(angle)
        a.rod(metal, nickel, [0, 0.114, 0], [p, 0.078, q], 0.022, 5)
        a.rod(plain, ink, [p - 0.019, 0.044, q], [p + 0.019, 0.044, q], 0.042, 8)
      }
    } else {
      for (const side of [-1, 1])
        for (const end of [-1, 1]) {
          a.box(
            cafe ? wood : metal,
            cafe ? walnut : ink,
            side * (width / 2 - 0.042),
            0.21,
            end * 0.189,
            0.038,
            0.405,
            0.041,
          )
        }
    }
    if (!cafe)
      for (const side of [-1, 1]) {
        const left = side * width * 0.5
        a.box(metal, swivel ? nickel : ink, left, 0.54, 0.019, 0.024, 0.219, 0.035)
        a.box(plain, ink, left, 0.653, 0.021, 0.046, 0.041, 0.353)
      }
    const du = Math.sin(heading),
      dv = Math.cos(heading)
    b.append(a, u, 0, v, heading)
    solid(u, v, width + 0.025, width + 0.016)
    const stand = world(u + du * 0.715, v + dv * 0.715)
    seats.push({
      ...world(u, v),
      y: 0.478,
      yaw: heading + turn,
      standX: stand.x,
      standZ: stand.z,
    })
  }
  function kiosk(u: number, y: number, v: number) {
    b.box(metal, ink, u, y + 0.025, v, 0.301, 0.037, 0.231)
    b.box(metal, ink, u, y + 0.154, v, 0.072, 0.289, 0.076)
    b.box(plain, ink, u, y + 0.329, v, 0.593, 0.356, 0.052)
    b.box(plain, 0x435968, u, y + 0.329, v + 0.029, 0.562, 0.327, 0.009)
    b.box(plain, 0x868a84, u, y + 0.318, v - 0.027, 0.117, 0.016, 0.004)
    for (let j = 0; j < 11; j++)
      b.box(plain, 0x171b1c, u - 0.177 + j * 0.035, y + 0.21, v - 0.028, 0.017, 0.029, 0.007)
    b.box(plain, ink, u, y + 0.016, v + 0.24, 0.393, 0.025, 0.116)
    b.box(plain, 0x555856, u + 0.286, y + 0.019, v + 0.243, 0.066, 0.037, 0.091)
  }
  function counter(
    u: number,
    v: number,
    length: number,
    depth: number,
    y: number,
    color: number,
    stone = cream,
  ) {
    b.box(wood, color, u, y * 0.5, v, length - 0.087, y - 0.046, depth - 0.072)
    b.box(plain, stone, u, y - 0.03, v, length, 0.06, depth)
    b.box(metal, ink, u, 0.067, v, length - 0.077, 0.119, depth - 0.053)
    b.box(wood, 0x513422, u, y - 0.076, v - depth * 0.5 + 0.023, length - 0.045, 0.032, 0.032)
    const n = Math.max(2, Math.round(length / 0.615))
    for (let i = 1; i < n; i++)
      b.box(
        wood,
        0x634533,
        u + (i / n - 0.5) * (length - 0.093),
        y * 0.49,
        v - depth * 0.5 + 0.031,
        0.011,
        y - 0.173,
        0.017,
      )
    solid(u, v, length, depth)
  }
  function folder(u: number, v: number, y: number, angle: number, light = false) {
    const a = new Masonry()
    a.box(plain, light ? 0xbaaf95 : ink, 0, 0, 0, 0.243, 0.021, 0.326)
    a.box(plain, 0xf2eee4, 0, 0.013, 0, 0.213, 0.008, 0.297)
    for (let i = 0; i < 6; i++)
      a.box(
        plain,
        0x999183,
        -0.016 + 0.008 * Math.cos(i),
        0.018,
        -0.081 + 0.026 * i,
        0.122 + 0.015 * Math.sin(i),
        0.001,
        0.004,
      )
    a.rod(metal, 0x414c5a, [0.05, 0.026, -0.085], [0.104, 0.026, 0.04], 0.006, 6)
    b.append(a, u, y + 0.013, v, angle)
  }
  function pamphlets(u: number, y: number, v: number) {
    for (let j = 0; j < 3; j++) {
      const x = u + (j - 1) * 0.14
      b.box(plain, [0x823733, 0x556a78, 0x417374][j], x, y + 0.116, v, 0.126, 0.203, 0.034)
      b.box(plain, cream, x, y + 0.168, v - 0.019, 0.091, 0.021, 0.003)
      for (let k = 0; k < 3; k++)
        b.box(plain, 0xb7bdc1, x, y + 0.136 - k * 0.014, v - 0.019, 0.084 - k * 0.013, 0.004, 0.003)
    }
    b.box(glass, 0xd9e2e4, u, y + 0.054, v - 0.027, 0.443, 0.112, 0.035)
    b.box(metal, ink, u, y + 0.011, v, 0.449, 0.021, 0.136)
  }
  if (service === 'conference') {
    // The OACS illustration shows six chairs, a laptop and five portfolios.
    const center = d * 0.495
    cup(metal, 0x888a85, 0, 0.052, center, 0.441, 0.491, 0.082)
    cup(metal, nickel, 0, 0.389, center, 0.116, 0.158, 0.65)
    cup(metal, 0x777c7c, 0, 0.706, center, 0.952, 0.939, 0.07)
    cup(plain, 0xf6f6f3, 0, 0.751, center, 0.959, 0.959, 0.036)
    solid(0, center, 1.872, 1.872)
    for (let k = 0; k < 6; k++) {
      const angle = (k * Math.PI) / 3 + Math.PI / 2,
        dx = Math.sin(angle),
        dz = Math.cos(angle)
      chair(dx * 1.313, center + dz * 1.313, angle, k === 1 ? 0xae3734 : 0x333334, 'swivel')
      if (k === 1) {
        const a = new Masonry()
        a.box(metal, nickel, 0, 0.788, 0, 0.374, 0.019, 0.256)
        a.box(plain, ink, 0, 0.802, -0.025, 0.338, 0.007, 0.146)
        a.box(plain, 0x737779, 0, 0.805, 0.082, 0.125, 0.005, 0.042)
        a.box(metal, 0xa3a5a5, 0, 0.927, -0.116, 0.374, 0.251, 0.014)
        a.box(plain, 0x344451, 0, 0.927, -0.107, 0.349, 0.229, 0.007)
        b.append(a, 0.646 * dx, 0, center + 0.646 * dz, angle)
      } else folder(0.672 * dx, center + 0.672 * dz, 0.769, angle)
    }
    cup(plain, ink, 0, 0.799, center, 0.122, 0.141, 0.052)
    cup(lamp, 0x76c6da, 0, 0.823, center, 0.027, 0.032, 0.008)
    const x = -w / 2 + 0.498
    counter(x, center, 0.536, 2.636, 0.818, 0x845638)
    b.box(metal, ink, x - 0.093, 1.032, center, 0.113, 0.441, 0.562)
    b.box(plain, ink, x, 1.718, center, 0.088, 1.139, 1.982)
    b.box(plain, 0x22333e, x + 0.047, 1.718, center, 0.01, 1.078, 1.925)
    b.box(metal, ink, x + 0.062, 2.33, center, 0.135, 0.103, 0.208)
    b.rod(plain, 0x41494d, [x + 0.091, 2.335, center], [x + 0.162, 2.335, center], 0.046, 10)
    b.rod(plain, 0x13232e, [x + 0.16, 2.335, center], [x + 0.169, 2.335, center], 0.032, 10)
  } else if (service === 'billing') {
    // Student Financial Services. Three work positions share a low writing ledge.
    const v = d * 0.641,
      width = Math.min(w - 0.8, 6.15)
    counter(0, v, width, 0.954, 0.978, 0x956a48, 0xddd9ca)
    for (let i = -1; i <= 1; i++) {
      const u = (i * width) / 3
      kiosk(u + 0.285, 0.978, v + 0.101)
      b.box(metal, ink, u - 0.37, 1.04, v - 0.234, 0.181, 0.119, 0.166)
      b.box(plain, 0x7fa2a6, u - 0.37, 1.103, v - 0.234, 0.131, 0.014, 0.114)
      b.box(plain, 0xd4d4ce, u - 0.487, 1.09, v + 0.091, 0.247, 0.223, 0.344)
      b.box(plain, ink, u - 0.487, 1.175, v - 0.076, 0.192, 0.035, 0.018)
      if (!i) folder(u, v - 0.282, 0.98, 0.084)
    }
    for (const q of [-1, 1]) {
      const u = (q * width) / 6
      b.box(glass, 0xb6d4db, u, 1.367, v, 0.027, 0.803, 1.023)
      b.box(metal, nickel, u, 1.774, v, 0.043, 0.042, 1.032)
      b.box(metal, nickel, u, 1.367, v - 0.511, 0.044, 0.803, 0.033)
      chair(q * (w / 2 - 1.356), 2.36, (q * Math.PI) / 2, 0x425359)
      chair(q * (w / 2 - 1.356), 3.027, (q * Math.PI) / 2, 0x546165)
      const x = q * 0.958
      for (const v of [2.217, 3.782]) {
        cup(metal, ink, x, 0.042, v, 0.151, 0.177, 0.072)
        cup(metal, nickel, x, 0.469, v, 0.024, 0.029, 0.849)
        cup(plain, ink, x, 0.934, v, 0.054, 0.054, 0.13)
      }
      b.box(rug, 0x763a42, x, 0.917, 3, 0.016, 0.056, 1.558)
      solid(x, 3, 0.321, 1.89)
    }
    pamphlets(2.846, 0.978, v - 0.296)
  } else if (service === 'financialAid') {
    // Financial Aid. Keep an open middle route between small consultation desks.
    for (const side of [-1, 1]) {
      const u = side * w * 0.236,
        v = d * 0.621
      counter(u, v, 2.429, 0.857, 0.777, 0x947151, 0xc7bea6)
      kiosk(u + 0.535 * side, 0.777, v + 0.062)
      folder(u - 0.152 * side, v - 0.076, 0.777, side * 0.142, true)
      pamphlets(u - 0.792 * side, 0.777, v + 0.145)
      chair(u, v + 0.755, 0, 0x454849, 'swivel')
      for (const a of [-1, 1]) chair(u + 0.404 * a, v - 0.766, Math.PI, 0x595969)
      const px = u + side * 1.296
      b.box(rug, 0x94a098, px, 0.676, v, 0.085, 1.337, 1.771)
      b.box(metal, 0x777975, px, 1.376, v, 0.098, 0.062, 1.788)
      for (const k of [-1, 1]) b.box(metal, 0x696665, px, 0.689, v + k * 0.881, 0.108, 1.378, 0.042)
      solid(px, v, 0.108, 1.813)
    }
    counter(-w / 2 + 0.918, 1.038, 1.199, 0.483, 1.056, walnut)
    pamphlets(-w / 2 + 0.918, 1.056, 1.038)
  } else if (service === 'equipment') {
    const v = d * 0.54
    counter(0, v, 5.726, 0.98, 0.965, 0x965533, 0xe8e6df)
    for (const q of [-1, 1]) {
      kiosk(q * 1.648, 0.965, v + 0.09)
      const u = q * 3.226
      for (const side of [-1, 1])
        for (const end of [-1, 1])
          b.box(metal, ink, u + 1.052 * side, 0.37, 4.2 + 0.366 * end, 0.066, 0.74, 0.066)
      b.box(plain, 0xeae9e0, u, 0.729, 4.2, 2.34, 0.06, 0.949)
      solid(u, 4.2, 2.34, 0.949)
      for (const side of [-1, 1]) {
        chair(u + 0.56 * side, 3.408, Math.PI, 0x3a444c, 'swivel')
        const a = u + side * 0.56
        b.box(metal, nickel, a, 0.775, 4.2, 0.386, 0.028, 0.259)
        b.box(plain, ink, a, 0.792, 4.234, 0.344, 0.01, 0.147)
        b.box(metal, 0x94999f, a, 0.894, 4.325, 0.385, 0.244, 0.016)
        b.box(plain, 0x263e50, a, 0.894, 4.315, 0.365, 0.221, 0.007)
      }
    }
    pamphlets(0.53, 0.965, v - 0.19)
    folder(-0.488, v - 0.19, 0.965, 0.123)
    const rack = v + 2.762
    for (const u of [-1.74, 0, 1.74]) {
      counter(u, rack, 1.702, 0.721, 0.835, walnut)
      b.box(wood, walnut, u, 1.486, rack + 0.337, 1.701, 1.338, 0.049)
      for (const q of [-1, 1]) b.box(wood, walnut, u + q * 0.83, 1.486, rack, 0.041, 1.338, 0.671)
      for (let k = 0; k < 3; k++) {
        const y = 0.835 + k * 0.44
        b.box(wood, walnut, u, y + 0.419, rack, 1.699, 0.042, 0.683)
        if (u <= 0)
          for (let j = 0; j < 7; j++) {
            const a = u - 0.61 + j * 0.204
            b.box(metal, 0x474a4a, a, y + 0.166, rack, 0.053, 0.331, 0.481)
            b.box(metal, nickel, a + 0.014, y + 0.166, rack - 0.244, 0.022, 0.329, 0.012)
            b.box(lamp, 0x99c494, a - 0.009, y + 0.279, rack - 0.244, 0.009, 0.026, 0.01)
          }
        else
          for (let j = 0; j < 5; j++) {
            const a = u - 0.604 + j * 0.302
            box(b, plain, ink, a, y + 0.091, rack, 0.228, 0.169, 0.128, 0.021)
            b.rod(plain, ink, [a, y + 0.09, rack], [a, y + 0.09, rack - 0.214], 0.076, 14)
            b.rod(metal, nickel, [a, y + 0.09, rack - 0.214], [a, y + 0.09, rack - 0.24], 0.072, 14)
            b.rod(plain, 0x19222c, [a, y + 0.09, rack - 0.24], [a, y + 0.09, rack - 0.249], 0.063, 14)
          }
      }
    }
    for (const u of [3.62, 4.787]) {
      const v = rack - 1.775
      solid(u, v, 1.01, 1.01)
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3
        b.rod(metal, ink, [u + 0.484 * Math.cos(a), 0.013, v + 0.484 * Math.sin(a)], [u, 1.245, v], 0.025, 6)
      }
      cup(metal, nickel, u, 1.299, v, 0.03, 0.03, 0.352)
      b.box(plain, ink, u, 1.505, v, 0.137, 0.107, 0.164)
      b.rod(metal, ink, [u, 1.496, v], [u + 0.067, 1.439, v - 0.345], 0.016, 6)
    }
    const u = -4.251
    counter(u, rack, 1.927, 0.786, 0.868, 0x464b4c)
    box(b, plain, 0x6e7175, u, 1.041, rack, 1.883, 0.368, 0.677, 0.081)
    b.box(plain, ink, u, 1.013, rack - 0.341, 1.56, 0.07, 0.035)
    b.box(plain, cream, u, 0.724, rack - 0.419, 1.284, 0.552, 0.014)
    for (let j = 0; j < 8; j++)
      b.box(
        plain,
        0x467783,
        u - 0.427 + j * 0.117,
        0.717,
        rack - 0.427,
        0.072,
        0.159 + 0.109 * Math.sin(j),
        0.005,
      )
  } else if (service === 'cafe') {
    // 1137 is seating, 1135 is the smaller shop beyond the wooden glazed front.
    const v = d + 2.49
    b.box(metal, 0xbab8aa, 0, 1.326, v, 1.131, 0.52, 0.453)
    b.box(metal, ink, 0, 1.288, v - 0.235, 1.046, 0.253, 0.028)
    for (let i = -1; i <= 1; i++) {
      const u = i * 0.306
      b.rod(metal, 0xd5d3c8, [u, 1.318, v - 0.281], [u, 1.452, v - 0.281], 0.054, 8)
      b.rod(metal, ink, [u, 1.359, v - 0.286], [u + 0.071, 1.359, v - 0.426], 0.021, 6)
      b.box(lamp, 0xb2df99, u, 1.485, v - 0.231, 0.06, 0.033, 0.021)
      b.rod(plain, cream, [u, 1.079, v - 0.291], [u, 1.172, v - 0.291], 0.052, 12)
    }
    for (const s of [-1, 1]) {
      const u = s * 1.635
      b.box(plain, ink, u, 1.211, v, 0.244, 0.322, 0.28)
      b.rod(glass, 0xb7b1a2, [u, 1.378, v], [u, 1.62, v], 0.105, 14)
      b.rod(wood, 0x4b3121, [u, 1.383, v], [u, 1.551, v], 0.099, 14)
      b.rod(metal, ink, [u, 1.62, v], [u, 1.642, v], 0.118, 14)
    }

    counter(0, v, 4.49, 1.05, 1.052, walnut)
    for (const q of [-1, 1]) {
      counter(q * 2.914, v, 1.321, 1.05, 1.052, walnut)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 6; j++) {
          const u = q * (2.449 + i * 0.312),
            y = 0.218 + j * 0.138
          b.box(wood, 0x81452a, u, y, v - 0.503, 0.296, 0.126, 0.057)
          b.box(metal, brass, u, y, v - 0.539, 0.117, 0.058, 0.021)
          b.box(plain, cream, u, y + 0.009, v - 0.551, 0.086, 0.023, 0.006)
          b.box(metal, brass, u, y - 0.016, v - 0.56, 0.098, 0.018, 0.025)
        }
      for (const a of [2.286, 3.534]) b.box(wood, walnut, q * a, h / 2, v, 0.121, h, 0.316)
      b.box(glass, 0xb0c7ca, 2.901 * q, 1.703, v, 1.216, 1.285, 0.041)
      b.box(wood, walnut, 2.903 * q, 1.703, v, 0.059, 1.29, 0.08)
      b.box(wood, walnut, 2.908 * q, 1.853, v, 1.218, 0.067, 0.08)
      for (const a of [2.72, 3.056]) {
        const u = q * a
        cup(metal, nickel, u, 1.283, v - 0.226, 0.111, 0.109, 0.461)
        cup(plain, ink, u, 1.542, v - 0.226, 0.097, 0.117, 0.059)
        b.box(plain, ink, u, 1.201, v - 0.364, 0.043, 0.044, 0.113)
      }
    }
    const top = Math.min(2.98, h - 0.033)
    b.box(wood, walnut, 0, (top + 2.316) * 0.5, v, 7.181, top - 2.316, 0.335)
    b.box(wood, 0x8d593d, 0, 2.323, v, 7.219, 0.085, 0.393)
    b.box(wood, walnut, 0, (h + 2.315) / 2, d + 0.13, 9.24, h - 2.315, 0.29)
    for (const side of [-1, 1]) {
      const u = 2.845 * side
      b.box(glass, 0xb6c2c1, u, 1.18, d + 0.09, 3.52, 2.36, 0.041)
      for (let j = 0; j < 7; j++)
        b.box(wood, walnut, side * (1.08 + j * 0.585), 1.16, d + 0.09, j % 2 ? 0.041 : 0.112, 2.32, 0.124)
      for (let j = 0; j < 8; j++)
        b.box(wood, walnut, u, 0.11 + j * 0.315, d + 0.09, 3.58, j ? 0.04 : 0.22, 0.117)
      solid(u, d + 0.09, 3.58, 0.125)
      b.box(wood, walnut, side * 4.59, h / 2, v, 0.12, h, 4.9)
      solid(side * 4.59, v, 0.12, 4.9)
    }
    b.box(m.tile, 0xac7b56, 0, 0.005, v, 9.2, 0.01, 4.9, 1.56)
    // Storefront photo linked in docs/library-rooms.md shows both lines.
    const logo = m.surfaceMap(
      pattern(512, 128, (ctx) => {
        ctx.fillStyle = '#4a291c'
        ctx.fillRect(0, 0, 512, 128)
        ctx.fillStyle = '#f3d5ad'
        ctx.font = 'italic 96px Georgia, serif'
        ctx.textAlign = 'center'
        ctx.fillText('footnotes', 256, 81)
        ctx.fillStyle = '#34683b'
        ctx.fillRect(62, 92, 388, 36)
        ctx.fillStyle = '#fff3d6'
        ctx.font = '23px Georgia, serif'
        ctx.fillText('C A F E', 256, 118)
      }),
    )
    b.face(
      logo,
      0xffffff,
      [
        [1.03, 2.39, d - 0.025],
        [-1.03, 2.39, d - 0.025],
        [-1.03, top - 0.043, d - 0.025],
        [1.03, top - 0.043, d - 0.025],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    )
    for (const q of [-1, 1])
      for (const depth of [3.023, 5.976]) {
        const u = q * 2.769
        cup(metal, ink, u, 0.049, depth, 0.261, 0.309, 0.068)
        cup(metal, ink, u, 0.392, depth, 0.043, 0.055, 0.684)
        cup(wood, 0x9a6039, u, 0.748, depth, 0.461, 0.461, 0.054)
        solid(u, depth, 0.893, 0.893)
        for (const side of [-1, 1]) chair(u + side * 0.765, depth, (side * Math.PI) / 2, 0x74412b, 'cafe')
        cup(plain, cream, u + 0.156, 0.84, depth, 0.047, 0.038, 0.13)
        cup(plain, ink, u + 0.156, 0.911, depth, 0.048, 0.051, 0.015)
        cup(metal, ink, u, (h + 2.173) * 0.5, depth, 0.006, 0.006, h - 2.173)
        cup(metal, 0x644537, u, 2.163, depth, 0.077, 0.194, 0.219)
        cup(lamp, 0xffdea6, u, 2.057, depth, 0.183, 0.183, 0.013)
      }
    // The 21 by 8 ft biowall is inset just beside the seating area.
    const x = w / 2 - 0.55,
      z = d * 0.5,
      rng = seeded(314)
    b.box(plain, 0x20341e, x, 1.496, z, 0.173, 2.439, 6.4)
    b.box(metal, ink, x - 0.111, 0.162, z, 0.51, 0.324, 6.544)
    b.box(metal, ink, x - 0.142, 2.733, z, 0.547, 0.082, 6.542)
    b.box(lamp, 0xfff0d2, x - 0.373, 2.689, z, 0.061, 0.018, 6.325)
    solid(x - 0.135, z, 0.68, 6.533)
    for (let i = 0; i < 1750; i++) {
      const u = x - 0.11 - rng() * 0.124,
        y = 0.399 + rng() * 2.236,
        v = z + (rng() - 0.5) * 6.277
      const band = Math.sin(v * 2.39 + y * 3.5) + Math.sin(v * 1.53 - y * 3.73) + rng() * 0.73
      const color = band > 1.45 ? 0x83a549 : band > 0.54 ? 0x46723b : band > -0.5 ? 0x2a5529 : 0x607b33
      const dv = (rng() - 0.5) * 0.258,
        dy = 0.064 + rng() * 0.119
      const base: Point = [x - 0.071, y, v],
        tip: Point = [u - 0.105, y - dy, v + dv]
      const l: Point = [u, y - 0.022 + dv * 0.4, v + dv * 0.382 - 0.068],
        r: Point = [u, y - 0.022 - dv * 0.4, v + dv * 0.382 + 0.068]
      b.face(plain, color, [base, l, tip])
      b.face(plain, color, [base, tip, r])
    }
  }
  parent.append(b, x, 0, s * cross, turn)
}
