import type { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'

type Finish = ReturnType<typeof interiorMaterials>

// Fixtures are representative, with no room-specific plans or inventories embedded.
// https://chem.umd.edu/news/new-labs-catalyze-chemistry-learning
// https://anth.umd.edu/index.php/research/laboratories
// https://nfsc.umd.edu/news/nfsc350-campus-best-kept-lunch-secret-0
// https://enst.umd.edu/news/digging-her-own-path-success-how-enst-alum-karla-rosales-lobos-19-overcame-career-challenges
export function labFurniture(
  b: Masonry,
  m: Finish,
  fit: ReturnType<typeof furnishings>,
  block: (x: number, z: number, w: number, d: number) => void,
  x: number,
  z: number,
  w: number,
  d: number,
  s: number,
  code: string,
  number: string,
  usage: string,
) {
  const { plain, wood, metal, lamp, glass } = m
  const kind = usage.trim().toUpperCase()
  const wet = kind.startsWith('210W')
  const computers = kind.startsWith('220C')
  const demo = kind.startsWith('550')
  const study = kind.startsWith('410A')
  const dry = kind.startsWith('210D')
  const esj = code === 'ESJ',
    earth = code === 'HJP' || code === 'SYM',
    collection = code === 'WDS'
  const food = code === 'MMH' && (wet || demo)
  const open = kind.startsWith('220') && !computers
  const surface = food ? 0xa6adae : wet ? 0x343b3c : collection ? 0xc4a879 : study ? 0xc9a479 : 0xd4d2c7
  const veneer = earth ? 0xad7548 : code === 'MMH' ? 0xb58c65 : esj ? 0xe5bc85 : 0xc29562
  const steel = 0x8d999d,
    dark = 0x30383c,
    black = 0x1c2023,
    enamel = 0xe6e7df
  let sequence = 0
  for (const c of number) sequence = (sequence * 31 + c.charCodeAt(0)) % 197

  // v is measured in from the open doorway, independent of corridor orientation.
  const at = (v: number) => z + s * (v - d / 2)
  function box(
    mat: Parameters<Masonry['box']>[0],
    color: number,
    u: number,
    y: number,
    v: number,
    a: number,
    h: number,
    c: number,
  ) {
    b.box(mat, color, x + u, y, at(v), a, h, c, 1)
  }
  function support(u: number, v: number, a: number, c: number) {
    block(x + u, at(v), a, c)
    // Limit the projected contact patch to this room, especially along
    // the outer run of worktops next to a shared wall.
    const radius = (edge: number, size: number) => Math.min(size, Math.max(0.05, (edge - 0.29) / 0.87))
    m.shadow(x + u, at(v), radius(w / 2 - Math.abs(u), a), radius(Math.min(v, d - v), c))
  }
  function post(u: number, v: number, y: number, h: number, r: number, color: number) {
    b.rod(metal, color, [x + u, y, at(v)], [x + u, y + h, at(v)], r, 8)
  }
  function folio(u: number, v: number, y: number, i: number) {
    box(plain, [0x50747b, 0xac5946, 0x456184, 0xb89059][i % 4], u, y + 0.012, v, 0.229, 0.024, 0.278)
    box(plain, 0xf5f0dd, u + 0.007, y + 0.026, v, 0.208, 0.007, 0.266)
    box(plain, dark, u + 0.071, y + 0.034, v - 0.019, 0.009, 0.01, 0.159)
  }
  // Thin monitor with rear casing, adjustable stem and desktop input devices.
  function terminal(u: number, v: number, y: number, i: number, compact = false) {
    const depth = compact ? 0.08 : 0.157
    box(metal, dark, u, y + 0.012, v + depth, 0.249, 0.024, 0.183)
    box(metal, steel, u, y + 0.148, v + depth + 0.04, 0.072, 0.265, 0.041)
    box(plain, dark, u, y + 0.33, v + depth + 0.048, 0.29, 0.205, 0.057)
    box(plain, black, u, y + 0.33, v + depth, 0.558, 0.334, 0.044)
    const active = i % 5 !== 3
    box(
      active ? lamp : plain,
      active ? [0x486379, 0x425971, 0x386564][i % 3] : 0x283036,
      u,
      y + 0.334,
      v + depth - 0.024,
      0.525,
      0.291,
      0.006,
    )
    if (active) {
      box(lamp, 0xbed2d8, u - 0.042, y + 0.346, v + depth - 0.028, 0.291, 0.185, 0.004)
      box(lamp, 0x617580, u - 0.042, y + 0.43, v + depth - 0.031, 0.291, 0.019, 0.003)
      box(lamp, 0x869ea5, u - 0.15, y + 0.335, v + depth - 0.031, 0.067, 0.166, 0.003)
    }
    box(lamp, 0x73ceac, u + 0.235, y + 0.177, v + depth - 0.023, 0.007, 0.005, 0.003)
    box(plain, dark, u - 0.041, y + 0.014, v - 0.137, 0.389, 0.027, 0.137)
    box(plain, 0x52595b, u - 0.049, y + 0.029, v - 0.139, 0.36, 0.009, 0.112)
    box(plain, dark, u + 0.226, y + 0.02, v - 0.146, 0.061, 0.04, 0.098)
    if (!compact && (code === 'JMZ' || code === 'MMH')) {
      // Listening headsets on a dark freestanding hanger.
      box(metal, dark, u + 0.393, y + 0.014, v + 0.102, 0.132, 0.028, 0.129)
      post(u + 0.393, v + 0.102, y + 0.024, 0.24, 0.01, dark)
      b.rod(
        metal,
        dark,
        [x + u + 0.393, y + 0.26, at(v + 0.102)],
        [x + u + 0.393, y + 0.26, at(v + 0.018)],
        0.013,
        6,
      )
      box(plain, dark, u + 0.393, y + 0.272, v + 0.05, 0.159, 0.024, 0.041)
      for (const q of [-1, 1]) {
        box(plain, dark, u + 0.393 + 0.078 * q, y + 0.195, v + 0.05, 0.021, 0.149, 0.026)
        box(plain, black, u + 0.393 + 0.066 * q, y + 0.115, v + 0.05, 0.054, 0.094, 0.082)
      }
    }
  }
  function taskLight(u: number, v: number, y: number) {
    box(metal, dark, u, y + 0.014, v, 0.152, 0.028, 0.143)
    post(u, v, y + 0.024, 0.337, 0.012, dark)
    b.rod(metal, dark, [x + u, y + 0.356, at(v)], [x + u - 0.19, y + 0.409, at(v - 0.091)], 0.013, 6)
    box(metal, dark, u - 0.23, y + 0.398, v - 0.091, 0.193, 0.042, 0.071)
    box(lamp, 0xffedd3, u - 0.23, y + 0.375, v - 0.091, 0.163, 0.008, 0.055)
  }
  // Shallow trays with differently pigmented teaching samples.
  function tray(u: number, v: number, y: number, i: number) {
    box(plain, enamel, u, y + 0.019, v, 0.396, 0.038, 0.282)
    box(plain, 0x807263, u, y + 0.039, v, 0.374, 0.008, 0.26)
    const tones = collection
      ? [0xc6a177, 0xdeceb1, 0xb5ac9c, 0x9e775b]
      : [0xbd7d4d, 0x9a6441, 0x6c4936, 0xd8ac71]
    for (let j = 0; j < 4; j++) {
      const du = u + ((j % 2) - 0.5) * 0.18,
        dv = v + (Math.floor(j / 2) - 0.5) * 0.126
      post(du, dv, y + 0.042, 0.022 + ((i + j) % 3) * 0.012, 0.049, tones[(i + j) % 4])
    }
  }
  // Analytical balance on the work surface with a clear draft shield.
  function balance(u: number, v: number, y: number, side: number) {
    box(plain, enamel, u, y + 0.047, v, 0.267, 0.094, 0.31)
    box(plain, dark, u, y + 0.047, v + side * 0.157, 0.211, 0.058, 0.01)
    box(lamp, 0x98c4bb, u - 0.024, y + 0.047, v + side * 0.164, 0.106, 0.034, 0.006)
    box(plain, steel, u, y + 0.19, v - side * 0.114, 0.21, 0.241, 0.044)
    post(u, v - 0.007 * side, y + 0.094, 0.022, 0.081, steel)
    box(glass, 0xdceafa, u, y + 0.208, v - side * 0.012, 0.211, 0.215, 0.235)
    box(metal, steel, u, y + 0.325, v - side * 0.012, 0.229, 0.019, 0.248)
  }
  // Stainless cookware for the food science teaching spaces.
  function cookware(u: number, v: number, y: number) {
    post(u, v, y, 0.017, 0.112, dark)
    post(u, v, y + 0.017, 0.137, 0.109, steel)
    post(u, v, y + 0.154, 0.01, 0.114, enamel)
    post(u, v, y + 0.164, 0.024, 0.033, dark)
    for (const q of [-1, 1]) box(metal, dark, u + q * 0.118, y + 0.117, v, 0.061, 0.024, 0.046)
  }
  function bottles(u: number, v: number, y: number, i: number) {
    for (let j = 0; j < 3; j++) {
      const du = u + (j - 1) * 0.097,
        h = 0.106 + ((i + j) % 3) * 0.024
      post(du, v, y, h, 0.041, j === 0 ? 0x945531 : 0xb2c7c5)
      post(du, v, y + h, 0.022, 0.025, 0xd3ddda)
      post(du, v, y + h + 0.02, 0.024, 0.027, [0x355476, enamel, 0x7d3333][(i + j) % 3])
    }
  }

  function drawers(u: number, v: number, a: number, c: number, top: number, side: number) {
    box(plain, dark, u, 0.055, v, a - 0.058, 0.11, c - 0.068)
    box(wood, veneer, u, (top + 0.102) / 2, v, a, top - 0.102, c)
    const face = v + side * (c / 2 + 0.009)
    for (let j = 0; j < 3; j++) {
      const h = (top - 0.118) / 3
      box(wood, veneer, u, 0.109 + (j + 0.5) * h, face, a - 0.018, h - 0.009, 0.018)
      box(
        metal,
        steel,
        u,
        0.109 + (j + 0.758) * h,
        face + side * 0.019,
        Math.min(a * 0.56, 0.179),
        0.016,
        0.032,
      )
    }
  }
  function sink(u: number, v: number, y: number) {
    box(metal, steel, u, y + 0.006, v, 0.448, 0.012, 0.412)
    box(plain, 0x505b5f, u, y + 0.013, v, 0.388, 0.006, 0.365)
    post(u, v, y + 0.016, 0.009, 0.039, steel)
    post(u - 0.18, v + 0.157, y + 0.012, 0.262, 0.017, steel)
    b.rod(
      metal,
      steel,
      [x + u - 0.18, y + 0.264, at(v + 0.157)],
      [x + u - 0.055, y + 0.289, at(v + 0.034)],
      0.016,
      7,
    )
    post(u - 0.055, v + 0.034, y + 0.224, 0.072, 0.016, steel)
    for (const q of [-1, 1]) {
      post(u + 0.094 * q, v - 0.19, y + 0.014, 0.052, 0.018, steel)
      box(metal, q > 0 ? 0x9d4236 : 0x345d88, u + 0.094 * q, y + 0.076, v - 0.19, 0.081, 0.021, 0.025)
    }
  }
  function hood(u: number, v: number, a: number, y: number) {
    // Glazed sash, side jambs, recessed work surface and overhead valance.
    box(plain, 0xd3d6cf, u, 1.486, v + 0.335, a, 1.18, 0.056)
    for (const q of [-1, 1]) {
      box(plain, enamel, u + q * (a / 2 - 0.048), 1.479, v, 0.098, 1.181, 0.705)
      box(metal, steel, u + q * (a / 2 - 0.088), 1.448, v - 0.356, 0.022, 1.061, 0.018)
    }
    box(plain, enamel, u, 2.203, v, a, 0.376, 0.71)
    box(metal, steel, u, 2.508, v + 0.073, a * 0.55, 0.235, 0.411)
    box(plain, dark, u, 2.199, v - 0.358, a * 0.7, 0.082, 0.008)
    for (let i = 0; i < 3; i++) box(plain, steel, u, 2.168 + 0.031 * i, v - 0.364, a * 0.671, 0.009, 0.009)
    box(glass, 0xe3f5ef, u, 1.714, v - 0.318, a - 0.165, 0.601, 0.01)
    box(metal, steel, u, 1.416, v - 0.321, a - 0.174, 0.043, 0.043)
    box(lamp, 0xfff4df, u, 2.001, v - 0.029, a - 0.225, 0.027, 0.129)
    box(plain, dark, u + a / 2 - 0.044, 1.273, v - 0.361, 0.057, 0.231, 0.02)
    box(lamp, 0x82c8b6, u + a / 2 - 0.044, 1.315, v - 0.373, 0.038, 0.057, 0.007)
    bottles(u - 0.237, v + 0.043, y, sequence++)
    balance(u + 0.241, v + 0.107, y, -1)
  }
  function cabinet(u: number, v: number, a: number) {
    for (const q of [-1, 1]) box(metal, steel, u + q * (a / 2 - 0.046), 1.425, v + 0.134, 0.074, 1.053, 0.082)
    box(wood, veneer, u, 1.824, v, a, 0.91, 0.332)
    for (const q of [-1, 1]) {
      box(wood, veneer, u + q * a * 0.246, 1.824, v - 0.182, a * 0.485, 0.89, 0.038)
      box(metal, steel, u + q * 0.064, 1.622, v - 0.214, 0.021, 0.153, 0.031)
    }
    box(plain, dark, u, 1.353, v, a, 0.038, 0.32)
    box(lamp, 0xffefcf, u, 1.33, v - 0.091, a * 0.834, 0.008, 0.048)
  }

  // Teaching wall. Its outer bays are a single continuous collision footprint per
  // side. Nothing at floor level crosses the center aisle until the instructor desk.
  function rearWall(reserve: number) {
    const span = Math.min(w - 0.45, Math.max(1.04, Math.min(w * 0.403, 3.65)))
    const boardY = d < 3.3 ? 1.817 : 1.62
    const high = d < 3.3 ? 0.777 : 1.136
    box(metal, steel, 0, boardY, d - 0.076, span, high, 0.108)
    box(plain, 0xecefe8, 0, boardY, d - 0.138, span - 0.054, high - 0.049, 0.021)
    box(metal, steel, 0, boardY - high / 2, d - 0.153, span - 0.025, 0.028, 0.083)
    for (let i = 0; i < 3; i++)
      box(
        plain,
        [0x345d8a, 0x9b4933, black][i],
        -0.21 + i * 0.164,
        boardY - high / 2 + 0.023,
        d - 0.174,
        0.123,
        0.018,
        0.016,
      )
    if ((wet || dry) && span > 2.66 && sequence % 3 !== 1) {
      // A few faint strokes on the enamel surface, with no invented course text.
      const trace = (a: number, c: number, f: number, g: number) => {
        b.rod(
          plain,
          0x43698a,
          [x + a, boardY + c, at(d - 0.152)],
          [x + f, boardY + g, at(d - 0.152)],
          0.006,
          4,
        )
      }
      trace(-0.815, -0.23, -0.815, 0.334)
      trace(-0.815, -0.23, 0.198, -0.23)
      let y = -0.192
      for (let j = 0; j < 12; j++) {
        const next = 0.252 * Math.exp(-0.13 * (j - 5) ** 2) + 0.156 * Math.exp(-0.64 * (j - 9) ** 2) - 0.194
        trace(-0.784 + j * 0.077, y, -0.707 + j * 0.077, next)
        y = next
      }
    }
    if (demo && reserve > 1.25) {
      const a = Math.min(span, 2.61),
        v = d - 0.912
      support(0, v, a, 0.754)
      drawers(0, v, a - 0.115, 0.627, 0.833, -1)
      box(plain, dark, 0, 0.864, v, a, 0.074, 0.754)
      terminal(0, v, 0.901, sequence++, true)
      if (a > 1.58) cookware(-0.554, v, 0.901)
    }
    if (reserve < 0.96) return
    const width = (w - span) / 2 - 0.352
    if (width < 1.07) return
    const count = Math.max(1, Math.round(width / 1.56)),
      a = width / count
    for (const side of [-1, 1]) {
      const u = side * (span / 2 + 0.143 + width / 2),
        v = d - 0.559
      support(u, v, width, 0.789)
      box(food ? metal : plain, food || wet ? surface : 0x545754, u, 0.887, v, width, 0.059, 0.789)
      for (let i = 0; i < count; i++) {
        const t = u + side * (i - (count - 1) / 2) * a
        for (const q of [-1, 1]) drawers(t + (q * a) / 4, v, a / 2 - 0.034, 0.66, 0.859, -1)
        if (wet && esj && a >= 1.01) hood(t, v, a - 0.019, 0.9165)
        else {
          cabinet(t, v + 0.181, a - 0.031)
          if (wet && i === 0) sink(t, v - 0.02, 0.917)
          else if (food) cookware(t, v, 0.917)
          else if (earth || collection) tray(t, v, 0.917, sequence++)
          else if (study || computers) {
            // Shared document station under the storage cabinets.
            box(plain, 0x747a7a, t, 1.009, v, 0.46, 0.184, 0.353)
            box(plain, enamel, t, 1.123, v, 0.503, 0.057, 0.383)
            box(plain, dark, t, 1.035, v - 0.178, 0.349, 0.04, 0.011)
          } else balance(t, v, 0.917, -1)
        }
      }
    }
  }

  // Shared islands. The central supply raceway stops at the sink end and
  // students sit on both long sides with knee clearance under the worktop.
  function island(u: number, v: number, a: number, side: number) {
    const top = 0.814,
      depth = 1.254
    support(u, v, a, depth)
    box(food ? metal : plain, surface, u, top - 0.031, v, a, 0.062, depth)
    box(wood, veneer, u, 0.376, v, a - 0.084, 0.756, 0.253)
    for (const q of [-1, 1]) {
      box(wood, veneer, u + q * (a / 2 - 0.072), 0.388, v, 0.064, 0.768, depth - 0.104)
      box(metal, steel, u + q * (a / 2 - 0.072), 0.055, v, 0.072, 0.11, depth - 0.064)
      box(metal, steel, u, 0.711, v + q * 0.523, a - 0.172, 0.082, 0.052)
    }
    const basin = wet && a >= 1.764 ? 0.552 : 0
    const length = a - basin
    const mid = u + (side * basin) / 2
    if (basin) {
      const end = u - side * (a / 2 - 0.298)
      for (const q of [-1, 1]) drawers(end, v + q * 0.315, 0.414, 0.522, top - 0.061, q)
      sink(end, v, top)
    }
    if (wet) {
      box(metal, 0x8c918c, mid, top + 0.092, v, length - 0.045, 0.184, 0.129)
      box(plain, enamel, mid, top + 0.189, v, length - 0.031, 0.017, 0.138)
      if (esj && length >= 1.98) {
        // A suspended utility column ends in the island's spine.
        const duct = mid + side * (length / 2 - 0.169)
        box(metal, enamel, duct, 1.836, v, 0.139, 1.671, 0.122)
        box(metal, steel, duct, 2.686, v, 0.231, 0.041, 0.19)
      }
    }
    const places = Math.max(1, Math.min(4, Math.floor(length / 0.953)))
    for (let j = 0; j < places; j++) {
      const t = mid + ((j + 0.5) / places - 0.5) * length
      for (const q of [-1, 1]) {
        const i = sequence++
        fit.chair(x + t, at(v + q * 0.954), s * q)
        const line = v + q * 0.342
        if (wet) {
          box(plain, dark, t, 0.916, v + q * 0.071, 0.14, 0.097, 0.016)
          for (const k of [-1, 1]) box(plain, enamel, t + k * 0.031, 0.916, v + q * 0.083, 0.04, 0.047, 0.009)
        }
        if (food && i % 3 === 1) cookware(t, line, top)
        else if (food) folio(t, line, top, i)
        else if ((earth || collection) && i % 3 !== 1) tray(t, line, top, i)
        else if (wet && i % 5 === 1) balance(t, line, top, q)
        else if (wet && i % 5 === 3) bottles(t, line, top, i)
        else if (i % 4 !== 0) folio(t - 0.064, line, top, i)
      }
    }
  }

  function workbench(u: number, v: number, a: number, standing = false) {
    const depth = standing ? 0.46 : 0.758,
      top = standing ? 0.952 : 0.757
    support(u, v, a, depth)
    box(study ? wood : plain, surface, u, top - 0.027, v, a, 0.054, depth)
    if (standing) drawers(u, v, a - 0.074, depth - 0.084, top - 0.054, -1)
    else {
      box(metal, steel, u, 0.545, v + 0.277, a - 0.146, 0.232, 0.054)
      const sections = Math.ceil(a / 2.41)
      for (let i = 0; i <= sections; i++) {
        const t = u + (i / sections - 0.5) * (a - 0.14)
        box(metal, steel, t, 0.362, v + 0.132, 0.067, 0.697, 0.092)
        box(metal, dark, t, 0.039, v, 0.074, 0.068, depth - 0.104)
        box(metal, steel, t, top - 0.089, v, 0.061, 0.074, depth - 0.101)
      }
    }
    const spacing = study || dry ? 1.185 : 1.059
    const count = Math.max(1, Math.min(5, Math.floor(a / spacing)))
    const pitch = a / count
    for (let j = 0; j < count; j++) {
      const t = u + (j - (count - 1) / 2) * pitch,
        i = sequence++
      const compact = standing || pitch < 1.022
      if (!standing) fit.chair(x + t, at(v - 0.725), -s)
      if (computers || (dry && !collection && i % 3 !== 0) || (open && i % 2 === 0)) {
        terminal(t, v, top, i, compact)
        if (!compact && i % 2 === 1) {
          box(plain, dark, t - 0.363, top + 0.101, v + 0.138, 0.087, 0.202, 0.264)
          box(plain, black, t - 0.363, top + 0.161, v + 0.004, 0.059, 0.022, 0.008)
        }
      } else if (open && earth) tray(t, v, top, i)
      else if (wet || collection) tray(t, v, top, i)
      else {
        if ((study || open) && !compact) taskLight(t + 0.386, v + 0.173, top)
        if (i % 4 !== 3 || count === 1) folio(t - 0.163, v - 0.041, top, i)
        if (!standing && i % 3 === 2) {
          box(plain, dark, t + 0.126, top + 0.016, v + 0.096, 0.317, 0.032, 0.209)
          box(plain, black, t + 0.126, top + 0.132, v + 0.201, 0.317, 0.212, 0.019)
          box(lamp, 0x3e637b, t + 0.126, top + 0.132, v + 0.189, 0.297, 0.194, 0.008)
        }
      }
    }
  }

  // fit.chair registers a stand point 0.68 m behind the chair. Reserve a
  // further 0.44 m at either end of a paired row, and a clear central route.
  const aisle = 1.45
  const bank = Math.min(5.56, w / 2 - aisle / 2 - (w > 7 ? 0.68 : 0.265))
  if (bank < 0.975 || d < 2.656) {
    const standing = d < 2.656
    workbench(0, d - (standing ? 0.383 : 0.604), Math.min(4.67, w - 0.411), standing)
    if (d > 2.55) rearWall(0)
    return
  }

  const reserve = demo && d >= 4.63 ? 1.647 : d >= 5.54 && w >= 4.9 ? 1.113 : 0.216
  const floor = d - reserve
  const paired = (wet || collection || (dry && esj)) && floor >= 4.174
  const rows = Math.min(4, Math.max(1, Math.floor(floor / (paired ? 4.56 : 2.86))))
  const pitch = floor / rows
  rearWall(reserve)
  for (const side of [-1, 1]) {
    const u = (side * (aisle + bank)) / 2
    for (let row = 0; row < rows; row++) {
      const v = (row + 0.5) * pitch
      if (paired) island(u, v, bank, side)
      else workbench(u, v + 0.746, bank)
    }
  }
}
