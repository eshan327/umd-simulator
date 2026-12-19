import type { Masonry } from './archMesh'
import type { furnishings } from './interiorFurniture'
import type { interiorMaterials } from './interiorMaterials'
import type { LibraryRoom } from './libraryRooms'
import type { Seat } from './world'

const charcoal = 0x282c30,
  steel = 0x797e7e,
  oak = 0xbb8657,
  cherry = 0x835036
const cream = 0xe4dcc5,
  moss = 0x57685e,
  blue = 0x3e596c,
  red = 0x8e3734
const signs = [-1, 1]
type Block = (x: number, z: number, w: number, d: number) => void

// Measured room areas and published furniture descriptions, with estimated
// dimensions. Local (0, 0) is the middle of the entrance. V points into the room.
export function libraryFurniture(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  block: Block,
  x: number,
  z: number,
  w: number,
  d: number,
  s: number,
  r: LibraryRoom,
  seats: Seat[] = [],
) {
  const { metal, plain, wood, rug, lamp } = m
  const half = w / 2,
    Z = (v: number) => z + s * (v - d / 2)
  type Material = Parameters<Masonry['box']>[0]
  function box(mat: Material, c: number, u: number, h: number, v: number, a: number, bh: number, t: number) {
    b.box(mat, c, x + u, h, Z(v), a, bh, t)
  }
  function rod(
    mat: Material,
    c: number,
    u: number,
    y: number,
    v: number,
    p: number,
    h: number,
    q: number,
    radius: number,
    n = 7,
  ) {
    b.rod(mat, c, [x + u, y, Z(v)], [x + p, h, Z(q)], radius, n)
  }
  function solid(u: number, v: number, a: number, t: number) {
    block(x + u, Z(v), a, t)
    m.shadow(x + u, Z(v), a, t)
  }
  // Transfer positions are kept on the entrance side of each group of seats.
  // Limit registrations to seats with a generous approach, even on narrow layouts.
  function sit(u: number, v: number, dx: number, dv: number, sx: number, sv: number, y = 0.48) {
    if (Math.abs(sx) > half - 0.39 || sv < 0.34 || sv > d - 0.39) return
    seats.push({ x: x + u, y, z: Z(v), yaw: Math.atan2(dx, s * dv), standX: x + sx, standZ: Z(sv) })
  }
  function chair(u: number, v: number, dx: number, dv: number, color: number, frame = charcoal) {
    const mat = frame === charcoal ? metal : wood
    box(rug, color, u, 0.43, v, 0.465, 0.096, 0.45)
    box(mat, frame, u, 0.37, v, 0.46, 0.046, 0.443)
    for (const a of signs) {
      box(mat, frame, u + 0.186 * (dx + a * dv), 0.47, v + 0.186 * (dv + a * dx), 0.036, 0.917, 0.036)
      box(mat, frame, u + 0.186 * (-dx + a * dv), 0.18, v + 0.186 * (-dv + a * dx), 0.037, 0.36, 0.037)
    }
    box(mat, frame, u + 0.21 * dx, 0.77, v + 0.21 * dv, dx ? 0.047 : 0.45, 0.35, dx ? 0.45 : 0.047)
    box(rug, color, u + 0.175 * dx, 0.765, v + 0.175 * dv, dx ? 0.043 : 0.39, 0.295, dx ? 0.39 : 0.043)
    solid(u, v, 0.47, 0.47)
  }
  function desk(u: number, v: number, a: number, t: number, c = oak, h = 0.753) {
    box(wood, c, u, h - 0.026, v, a, 0.052, t)
    box(metal, steel, u, h - 0.063, v, a - 0.066, 0.026, t - 0.057)
    for (const side of signs) {
      const p = u + side * (a / 2 - 0.085)
      box(metal, charcoal, p, h / 2 - 0.026, v, 0.048, h - 0.054, 0.115)
      box(metal, charcoal, p, 0.035, v, 0.065, 0.07, t - 0.06)
    }
    solid(u, v, a, t)
  }
  function computer(u: number, v: number, width = 0.524) {
    box(metal, steel, u, 0.771, v, 0.256, 0.035, 0.16)
    box(metal, steel, u, 0.912, v, 0.083, 0.27, 0.06)
    box(plain, charcoal, u, 1.094, v, width, 0.334, 0.039)
    box(plain, 0x466078, u, 1.1, v - 0.021, width - 0.026, 0.289, 0.005)
    box(plain, 0xb5c9cb, u - 0.04, 1.1, v - 0.026, width * 0.56, 0.226, 0.004)
    for (let j = 0; j < 4; j++)
      box(plain, blue, u - 0.06, 1.16 - j * 0.033, v - 0.029, width * (0.33 - 0.033 * j), 0.011, 0.003)
    box(metal, 0x464b4c, u, 0.766, v - 0.22, 0.38, 0.023, 0.121)
    for (let j = 0; j < 4; j++) box(plain, charcoal, u, 0.78, v - 0.25 + j * 0.023, 0.343, 0.007, 0.016)
    box(plain, steel, u + 0.247, 0.772, v - 0.2, 0.061, 0.04, 0.079)
  }
  function notebook(u: number, v: number, c = red) {
    box(plain, c, u, 0.767, v, 0.192, 0.027, 0.252)
    box(plain, cream, u, 0.783, v, 0.18, 0.008, 0.235)
    box(metal, 0x323b45, u + 0.067, 0.793, v, 0.009, 0.011, 0.145)
  }
  function panel(u: number, a: number, screen: boolean) {
    const h = screen ? a * 0.565 : 1.02
    box(metal, screen ? charcoal : steel, u, 1.68, d - 0.096, a, h, 0.088)
    box(plain, screen ? 0x22303a : 0xe1e3da, u, 1.68, d - 0.145, a - 0.057, h - 0.057, 0.016)
    // The outer wall is glazed on several floors. The screen and whiteboard
    // therefore share posts below the frame, even at the end of a window bay.
    if (
      r.kind === 'group' ||
      r.kind === 'instruction' ||
      r.kind === 'events' ||
      r.kind === 'meeting' ||
      r.id === '2111'
    )
      for (const side of signs) {
        const edge = u + side * a * 0.347
        box(metal, steel, edge, 0.814, d - 0.077, 0.048, 1.622, 0.043)
        box(metal, charcoal, edge, 0.051, d - 0.119, 0.096, 0.089, 0.19)
      }
    if (screen) {
      box(lamp, 0x85b6a4, u + 0.34 * a, 1.68 - h / 2 + 0.014, d - 0.143, 0.024, 0.006, 0.01)
    } else {
      box(metal, steel, u, 1.15, d - 0.181, a, 0.033, 0.137)
      for (let j = 0; j < 3; j++)
        box(plain, [blue, red, charcoal][j], u + (j - 1) * 0.137, 1.18, d - 0.199, 0.111, 0.018, 0.016)
    }
  }
  function sideScreen(side: number, v: number, a: number) {
    box(metal, charcoal, side * (half - 0.092), 1.76, v, 0.07, a * 0.59, a)
    box(plain, 0x1c2a36, side * (half - 0.133), 1.76, v, 0.017, a * 0.59 - 0.055, a - 0.058)
  }
  function shelves(u: number, a: number, low: number, v = d - 0.21) {
    for (const y of [low, low + 0.325]) box(wood, cherry, u, y, v, a, 0.034, 0.265)
    for (const side of signs) box(wood, oak, u + side * (a / 2 - 0.02), low + 0.16, v, 0.038, 0.326, 0.265)
    const n = 3 + ((r.position + Number(r.level)) % 6)
    for (let j = 0; j < n; j++) {
      const h = 0.187 + 0.016 * ((j + r.position * 3) % 6)
      box(
        plain,
        [blue, red, cream, moss, cherry][(j + r.position) % 5],
        u + (r.position % 2 ? 1 : -1) * (a / 2 - 0.081 - 0.045 * j),
        low + 0.017 + h / 2,
        v,
        0.039,
        h,
        0.181,
      )
    }
  }
  if (r.kind === 'carrel' || r.id === 'focus') {
    const focus = r.id === 'focus',
      pair = r.capacity === 2
    const depth = Math.min(0.615, d * 0.255),
      a = Math.min(w - 0.22, focus ? 1.24 : 1.95)
    const v = d - depth - 0.082
    desk(0, v + depth / 2, a, depth, focus ? cream : oak)
    if (focus) {
      panel(0, Math.min(w - 0.25, 1.08), false)
      const l = -a * 0.35
      rod(metal, charcoal, l, 0.75, v + 0.235, l, 1.13, v + 0.235, 0.021)
      box(lamp, 0xffefcd, l + 0.086, 1.134, v + 0.235, 0.211, 0.03, 0.051)
    } else {
      shelves(0, a, 1.4)
      box(plain, cream, 0, 0.89, d - 0.076, 0.155, 0.086, 0.023)
      for (const j of signs) box(plain, steel, j * 0.037, 0.89, d - 0.091, 0.034, 0.049, 0.014)
      if (!r.limited && r.position % 3 === 1) notebook(a * 0.206, v + depth * 0.43, moss)
      const side = r.position % 2 ? 1 : -1
      box(wood, cherry, side * (half - 0.066), 1.64, d * 0.43, 0.041, 0.086, 0.358)
      for (const j of signs)
        box(metal, steel, side * (half - 0.114), 1.637, d * 0.43 + j * 0.107, 0.08, 0.015, 0.021)
    }
    // A short room needs an offset seat to let someone step through the door.
    const cv = v - 0.233
    const offset = pair ? Math.min(a * 0.331, 0.566) : d < 2.24 ? Math.min(a * 0.319, 0.56) : 0
    for (const side of pair ? signs : [1]) {
      const u = offset * side
      chair(u, cv, 0, -1, focus ? blue : [moss, 0x655851, blue][r.position % 3], focus ? charcoal : cherry)
      if (!r.limited) sit(u, cv, 0, -1, u * 0.47, Math.max(0.351, cv - 0.654))
    }
    return
  }
  if (r.id === 'conversation') {
    const span = Math.min(1.09, d * 0.47),
      v = d - span * 0.5 - 0.102
    for (const side of signs) {
      const u = side * (half - 0.32)
      box(rug, blue, u, 0.324, v, 0.464, 0.317, span)
      box(rug, blue, u + side * 0.172, 0.756, v, 0.122, 0.614, span)
      box(metal, charcoal, u, 0.092, v, 0.426, 0.179, span - 0.05)
      solid(u, v, 0.47, span)
      sit(u, v, side, 0, u * 0.51, v - span * 0.5 - 0.43)
    }
    desk(0, v, Math.max(0.25, Math.min(w - 1.21, 0.65)), span * 0.57, cream)
    return
  }
  if (r.kind === 'reflection') {
    const a = Math.min(1.57, w - 0.36)
    for (const k of signs) box(metal, charcoal, k * (a / 2 - 0.153), 0.2, d - 0.44, 0.061, 0.39, 0.37)
    for (let j = 0; j < 6; j++) box(wood, cherry, 0, 0.442, d - 0.645 + j * 0.08, a, 0.067, 0.066)
    solid(0, d - 0.44, a, 0.47)
    sit(0, d - 0.44, 0, 1, 0, d - 1.21, 0.477)
    box(wood, cherry, -half + 0.113, 1.14, d * 0.545, 0.062, 1.96, d * 0.642)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const v = d * (0.36 + j * 0.15),
          h = 0.568 + i * 0.349
        for (let k = 0; k < 5; k++) {
          const a = k * Math.PI * 0.4
          rod(
            plain,
            i % 2 ? 0x936043 : 0xc6a571,
            -half + 0.151,
            h,
            v,
            -half + 0.153,
            h + 0.129 * Math.cos(a),
            v + 0.129 * Math.sin(a),
            0.024,
            5,
          )
        }
      }
    return
  }
  if (r.id === '1100A') {
    // Standing video station. Fluted backing, key lights and tripod face the subject.
    const a = Math.min(2.74, w * 0.68)
    box(rug, 0x314752, 0, 1.35, d - 0.118, a, 2.48, 0.123)
    for (let i = 0; i < 19; i++)
      box(rug, 0x3a515f, ((i - 9) * a) / 20, 1.35, d - 0.197, a * 0.026, 2.472, 0.06)
    for (const side of signs) {
      const u = side * (half - 0.393),
        v = d * 0.603
      rod(metal, charcoal, u, 0.05, v, u, 1.99, v, 0.019)
      for (const k of signs) rod(metal, charcoal, u, 0.36, v, u - k * 0.255, 0.032, v, 0.014)
      box(metal, charcoal, u, 2.01, v, 0.44, 0.339, 0.094)
      box(lamp, 0xfff4e1, u, 2.01, v + 0.053, 0.401, 0.302, 0.019)
      solid(u, v, 0.492, 0.365)
    }
    const u = -w * 0.219,
      v = d * 0.338
    for (let j = 0; j < 3; j++) {
      const t = (2 * Math.PI * j) / 3
      rod(metal, steel, u, 1.351, v, u + 0.36 * Math.cos(t), 0.028, v + 0.31 * Math.sin(t), 0.018)
    }
    box(plain, charcoal, u, 1.477, v, 0.235, 0.196, 0.294)
    rod(metal, charcoal, u, 1.477, v + 0.144, u, 1.477, v + 0.26, 0.078, 13)
    rod(plain, blue, u, 1.477, v + 0.254, u, 1.477, v + 0.268, 0.056, 13)
    rod(metal, steel, u, 1.561, v, u, 1.661, v, 0.013)
    rod(plain, charcoal, u, 1.657, v - 0.071, u, 1.657, v + 0.183, 0.026)
    solid(u, v, 0.717, 0.63)
    const p = w * 0.224
    desk(p, v, Math.min(w * 0.355, 1.22), 0.692, cherry, 1.02)
    box(plain, charcoal, p, 1.08, v, 0.309, 0.12, 0.216)
    box(metal, steel, p + 0.091, 1.141, v + 0.061, 0.047, 0.008, 0.021)
    box(plain, charcoal, p + 0.091, 1.146, v + 0.061, 0.039, 0.004, 0.013)
    rod(plain, 0xb92b33, p, 1.14, v, p, 1.18, v, 0.053, 14)
    box(metal, charcoal, p, 1.379, v - 0.211, 0.411, 0.279, 0.047)
    box(plain, blue, p, 1.379, v - 0.181, 0.363, 0.244, 0.021)
    return
  }
  if (r.id === '2102') {
    const v = d * 0.591
    for (let i = -1; i <= 1; i++) desk(i * 0.72, v, 0.711, 1.09, oak)
    computer(0, v + 0.206)
    for (const side of signs)
      for (const row of signs) {
        const u = 0.673 * side,
          t = v + row * 0.438
        rod(metal, charcoal, u, 0.752, t, u - side * 0.12, 1.298, t, 0.016)
        rod(metal, charcoal, u - side * 0.12, 1.298, t, u, 1.128, t + row * 0.144, 0.012)
        rod(plain, charcoal, u, 1.126, t + row * 0.144, u, 1.008, t + row * 0.187, 0.044, 9)
        for (const k of signs) box(rug, charcoal, u + k * 0.067, 0.79, t - row * 0.174, 0.044, 0.068, 0.085)
        box(metal, steel, u, 0.816, t - row * 0.209, 0.148, 0.012, 0.014)
        chair(u, v + 0.84 * row, 0, row, blue)
        if (row < 0) sit(u, v - 0.84, 0, -1, u, v - 1.486)
      }
    for (const side of signs) {
      box(plain, charcoal, side * 0.386, 0.879, v + 0.22, 0.154, 0.251, 0.162)
      rod(plain, steel, side * 0.386, 0.844, v + 0.139, side * 0.386, 0.844, v + 0.129, 0.051, 12)
      for (let i = -1; i <= 1; i++)
        box(rug, i === 0 ? blue : 0x535559, side * (half - 0.09), 1.48, v + 0.682 * i, 0.108, 1.37, 0.54)
    }
    return
  }
  if (r.id === '2104' || r.id === '1103' || r.id === '6119' || r.kind === 'family' || r.kind === 'service') {
    const memory = r.id === '2104',
      family = r.kind === 'family'
    const n = memory
      ? 1
      : family
        ? 2
        : Math.min(r.kind === 'service' ? 2 : 4, Math.max(1, Math.floor((w - 0.34) / 1.15)))
    const a = Math.min((w - 0.34) / n, memory ? 2.24 : 1.465)
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) * 0.5) * a
      desk(u, d - 0.515, a - 0.02, 0.75, cream)
      computer(u - (memory ? 0.376 : 0), d - 0.392, r.id === '1103' ? 0.726 : 0.557)
      chair(u, d - 1.183, 0, -1, blue)
      sit(u, d - 1.183, 0, -1, u, d - 1.883)
      if (memory) {
        for (let j = 0; j < 2; j++) {
          box(plain, charcoal, 0.463, 0.825 + j * 0.145, d - 0.48, 0.524, 0.133, 0.314)
          box(plain, steel, 0.441, 0.833 + j * 0.145, d - 0.641, 0.311, 0.031, 0.013)
          box(lamp, 0x8ccaad, 0.667, 0.816 + j * 0.145, d - 0.644, 0.025, 0.012, 0.009)
        }
        shelves(0, a, 1.52)
      }
    }
    if (family) {
      const u = -half + 0.85,
        v = d * 0.355
      desk(u, v, 0.945, 0.591, cream, 0.518)
      for (const side of signs) {
        box(rug, 0x2f6990, u, 0.25, v + side * 0.531, 0.369, 0.12, 0.323)
        box(plain, 0x285d8a, u, 0.372, v + side * 0.668, 0.343, 0.598, 0.053)
        solid(u, v + side * 0.531, 0.38, 0.344)
      }
      for (let j = 0; j < 5; j++)
        box(
          plain,
          [red, blue, 0xcb9223, moss, cream][j],
          u - 0.323 + 0.162 * j,
          0.57,
          v + 0.063 * (j % 2),
          0.102,
          0.103,
          0.105,
        )
      fit.books(x + half - 0.84, Z(0.522), 1.21, true)
    } else if (!memory && w > 3.7) {
      if (r.kind === 'service') {
        fit.chair(x - half + 0.83, Z(1.03), -s, true)
        fit.plant(x + half - 0.537, Z(0.726), 0.814)
      } else for (const side of signs) fit.books(x + side * (half - 0.842), Z(0.537), 1.28, true)
    }
    return
  }
  if (r.id === '1221') {
    panel(0, Math.min(2.66, w * 0.39), false)
    const a = Math.min(w * 0.642, 4.86)
    desk(0, d - 0.476, a, 0.641)
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * a * 0.189
      chair(u, d - 1.097, 0, -1, moss)
      sit(u, d - 1.097, 0, -1, u, d - 1.81)
      box(plain, cream, u, 0.88, d - 0.094, 0.128, 0.073, 0.051)
    }
    for (const side of signs) {
      const u = x + side * w * 0.258
      for (let row = 0; row < 2; row++) {
        const v = d * (0.218 + row * 0.32)
        desk(u - x, v, 1.568, 0.741, cherry, 0.415)
        for (const back of signs)
          for (const k of signs) fit.chair(u + k * 0.479, Z(v + back * 0.894), s * back, true)
      }
    }
    return
  }
  if (r.kind === 'group' || r.id === '2111') {
    const long = r.id === '2111'
    const a = Math.min(w - 1.21, long ? 1.44 : 1.04),
      length = Math.min(d - 1.73, long ? 3.95 : 2.294)
    const v = d - 0.427 - length / 2
    const corner = r.id.charCodeAt(r.id.length - 1)
    const tone = [blue, 0x5d6870, 0x535e60, 0x576678][corner % 4]
    desk(0, v, a, length, long ? cream : [0xd6c6a4, 0xd9cfbb, 0xd4c2a8][corner % 3])
    const sideWall = corner % 2 === 0 ? 1 : -1
    // Display lead, table grommet, power outlets and a cable tray.
    box(metal, charcoal, 0, 0.756, v + length * 0.321, 0.171, 0.012, 0.105)
    box(metal, steel, 0, 0.636, v, 0.211, 0.076, length - 0.14)
    box(plain, cream, 0, 0.51, d - 0.075, 0.282, 0.153, 0.036)
    for (const k of signs) box(plain, steel, 0.069 * k, 0.51, d - 0.097, 0.036, 0.066, 0.012)
    rod(metal, charcoal, -w * 0.203, 1.362, d - 0.132, -w * 0.203, 0.487, d - 0.121, 0.012)
    rod(metal, charcoal, -w * 0.203, 0.487, d - 0.121, 0, 0.49, d - 0.125, 0.012)
    if (!long) {
      // Acoustic panels on the side returns and a wall control near the entry.
      for (let j = 0; j < 3; j++) {
        const wall = sideWall * (w / 2 - 0.085)
        const panelV = d * (0.32 + 0.185 * j)
        box(metal, steel, wall, 1.566, panelV, 0.055, 1.177, d * 0.157)
        box(
          rug,
          [0xb4ac96, 0x989e95, 0x94999d, 0xb6b1a7][(corner + j) % 4],
          wall - sideWall * 0.026,
          1.566,
          panelV,
          0.061,
          1.165,
          d * 0.153,
        )
      }
      box(plain, cream, -sideWall * (w / 2 - 0.068), 1.147, 0.423, 0.039, 0.135, 0.084)
      box(plain, steel, -sideWall * (w / 2 - 0.092), 1.147, 0.423, 0.017, 0.076, 0.046)
      if (corner % 3 !== 0) {
        const u = a * 0.256
        box(metal, steel, u, 0.77, v + 0.398, 0.334, 0.029, 0.223)
        box(metal, charcoal, u, 0.881, v + 0.505, 0.332, 0.222, 0.015)
        box(plain, 0x677984, u, 0.881, v + 0.494, 0.319, 0.202, 0.011)
        box(plain, charcoal, u, 0.79, v + 0.441, 0.315, 0.011, 0.104)
      }
    }
    panel(-w * 0.203, Math.min(w * 0.436, 1.543), true)
    panel(w * 0.233, Math.min(w * 0.35, 1.743), false)
    const n = Math.min(long ? 7 : 4, Math.max(2, Math.floor(length / 0.543)))
    for (const side of signs)
      for (let j = 0; j < n; j++) {
        const t = v + ((j + 0.5) / n - 0.5) * length,
          u = side * (a / 2 + 0.275)
        chair(u, t, side, 0, tone)
        if (j === 0) sit(u, t, side, 0, side * 0.19, t - 0.73)
        else if (half - Math.abs(u) > 1.156) sit(u, t, side, 0, u + 0.646 * side, t)
      }
    notebook(-a * 0.227, v + 0.045, r.position % 2 ? blue : red)
    if (long) sideScreen(1, d * 0.59, 1.493)
    return
  }
  if (r.kind === 'portico' || r.kind === 'meeting') {
    const terrace = r.kind === 'portico',
      rows = terrace ? 4 : 2
    const pitch = (d - (r.id === '2113' ? 1.31 : 0.64)) / rows
    const radius = Math.max(
      0.31,
      Math.min(terrace ? 0.462 : 0.595, (pitch - 0.982) * 0.47, (w - 3.45) * 0.235),
    )
    const cols = Math.min(half - radius - 0.56, Math.max(w * 0.275, radius + 1.204))
    for (const side of signs)
      for (let row = 0; row < rows; row++) {
        if (r.id === '2105' && side > 0 && row === 1) continue
        const u = side * cols,
          v = 0.352 + pitch * (row + 0.5)
        rod(wood, oak, u, 0.695, v, u, 0.754, v, radius, 18)
        rod(metal, charcoal, u, 0.055, v, u, 0.692, v, 0.057)
        rod(metal, steel, u, 0.025, v, u, 0.07, v, 0.272, 11)
        solid(u, v, radius * 2, radius * 2)
        const offset = radius + 0.244
        for (const k of signs) {
          chair(u + offset * k, v, k, 0, blue)
          chair(u, v + k * offset, 0, k, blue)
        }
        sit(u - side * offset, v, -side, 0, u - side * (offset + 0.66), Math.max(1.39, v))
        if (terrace && row % 2 === 0) notebook(u, v)
      }
    if (terrace) {
      const u = -half + 0.435
      box(wood, cherry, u, 0.551, d - 0.29, 0.512, 1.055, 0.37)
      box(wood, oak, u, 1.106, d - 0.29, 0.581, 0.061, 0.439)
      solid(u, d - 0.29, 0.581, 0.439)
    } else {
      panel(0, Math.min(w * 0.453, 1.983), true)
      if (r.id === '2105') {
        sideScreen(1, d * 0.57, 1.785)
        for (const side of signs) panel(side * w * 0.337, 1.193, false)
      } else {
        const u = half - 0.752
        desk(u, d - 0.524, 1.092, 0.668)
        computer(u, d - 0.412)
      }
    }
    return
  }
  // Individual stations, teaching labs and presentation seating. Split each
  // row at a central aisle, maintaining walk-up seats in every row.
  const quiet = r.kind === 'study',
    hall = r.kind === 'events',
    projector = r.id === '4109'
  const screens: Record<string, number> = { '6101': 3, '6103': 2, '6107': 4 }
  const count = screens[r.id] ?? 1
  if (!quiet) {
    panel(0, Math.min(w * 0.46, hall || projector ? 3.931 : 2.391), true)
    if (!hall && !projector) panel(-w * 0.345, Math.min(w * 0.194, 1.961), false)
    for (let j = 1; j < count; j++) sideScreen(j % 2 === 1 ? 1 : -1, j === 3 ? d * 0.28 : d * 0.714, 1.803)
    if (projector || hall) {
      const u = -w * 0.275
      desk(u, d - 0.93, 1.147, 0.689, cherry, 1.086)
      box(plain, charcoal, u, 1.319, d - 0.93, 0.46, 0.304, 0.037)
      rod(metal, steel, u, 1.092, d - 0.93, u, 1.28, d - 0.93, 0.029)
      rod(plain, charcoal, u + 0.417, 1.091, d - 0.93, u + 0.38, 1.451, d - 0.817, 0.015)
      if (projector) {
        box(plain, cream, 0, 2.535, d * 0.455, 0.429, 0.155, 0.331)
        rod(plain, charcoal, 0.11, 2.523, d * 0.455 + 0.148, 0.11, 2.523, d * 0.455 + 0.21, 0.048)
        rod(metal, steel, 0, 2.611, d * 0.455, 0, 2.946, d * 0.455, 0.018)
      }
    }
  }
  const n = r.capacity ?? 14
  const front = quiet ? 0.334 : hall || projector ? 2.39 : 1.449
  const width = half - 0.902
  const cols = Math.max(1, Math.floor(width / (quiet ? 1.09 : 0.676)))
  const rows = Math.max(1, Math.min(Math.floor((d - front) / 1.62), Math.ceil(n / (2 * cols))))
  const per = Math.min(cols, Math.ceil(n / (2 * rows)))
  const pitch = Math.min(width / per, quiet ? 1.244 : 0.859)
  const a = per * pitch
  for (let j = 0; j < rows; j++)
    for (const side of signs) {
      const v = 1.397 + j * ((d - front - 1.484) / Math.max(1, rows - 1)),
        u = side * (0.684 + a / 2)
      const tables = quiet ? per : Math.ceil(per / 3)
      for (let k = 0; k < tables; k++) {
        const p = u + ((k + 0.5) / tables - 0.5) * a
        desk(p, v, a / tables - 0.027, 0.604, quiet ? oak : hall ? cherry : cream)
        if (quiet) {
          const span = a / tables - 0.02
          box(wood, oak, p, 1.058, v + 0.287, span, 0.607, 0.039)
          for (const sign of signs)
            box(wood, oak, p + sign * (span / 2 - 0.018), 0.698, v, 0.031, 1.329, 0.589)
          box(wood, oak, p, 1.271, v + 0.144, span, 0.034, 0.274)
          box(metal, charcoal, p + 0.21, 0.843, v + 0.26, 0.168, 0.082, 0.024)
        }
        if ((j + k + (side + 1) / 2) % 5 === 0) notebook(p, v)
      }
      for (let k = 0; k < per; k++) {
        const p = u + (k - (per - 1) * 0.5) * pitch
        const inner = side === 1 ? k : per - 1 - k
        if ((j * 2 + (side === 1 ? 1 : 0)) * per + inner >= n) continue
        chair(p, v - 0.558, 0, -1, quiet ? moss : hall ? red : blue, quiet ? cherry : charcoal)
        if (inner === 0) sit(p, v - 0.558, 0, -1, side * 0.218, v - 0.558)
      }
    }
}
