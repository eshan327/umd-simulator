import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Masonry, pattern } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { program } from './interiorProgram'
import type { Seat } from './world'
type Finish = ReturnType<typeof interiorMaterials>
type Plan = ReturnType<typeof program>
type Block = (x: number, z: number, w: number, d: number) => void

// Each section is a soffit drop, return width, painted trim, base and
// inlaid border. Use the same cross-hall routes and full doorway widths.
const sections: Record<string, [number, number, number, number, number]> = {
  MMH: [0.403, 1.014, 0xddd3c3, 0x684a39, 0x765144],
  TYD: [0.517, 1.081, 0xe4d0a0, 0x5c483e, 0x8d715d],
  WDS: [0.384, 0.776, 0xddd6bd, 0x72614a, 0x8a715d],
  SKN: [0.523, 0.956, 0xdaddd3, 0x47544b, 0x858b7c],
  TLF: [0.254, 0.572, 0xdad8cb, 0x49584a, 0x5d7863],
  KEY: [0.403, 0.971, 0xe8dbbd, 0x614635, 0x8a6247],
  CHC: [0.676, 0.674, 0xe1d9ce, 0x635342, 0xb58d64],
  JMZ: [0.386, 0.888, 0xe1d6cb, 0x6d574f, 0xb58d64],
  SYM: [0.49, 0.838, 0xdfdecb, 0x4a5749, 0x667965],
  LEE: [0.764, 0.86, 0xcbd4d5, 0x374650, 0x67787b],
  MIT: [0.534, 0.766, 0xe1dbcf, 0x684433, 0xc39163],
  ADM: [0.3, 0.56, 0xefe1c4, 0x64543f, 0x9c916d],
  HJP: [0.357, 0.55, 0xe2dacb, 0x604a36, 0xbc865e],
  ESJ: [0.221, 0.53, 0xe2ddd6, 0x5a554c, 0xb7834d],
}
export function hallFittings(
  b: Masonry,
  m: Finish,
  code: string,
  plan: Plan,
  aisle: number,
  cross: number,
  bridge: number,
  block: Block,
  seats?: Seat[],
) {
  const spec = sections[code]
  if (!spec || plan.loft) return
  const { ceiling: h, entry, index, roomWidth: w, columns, twinWings, theme } = plan
  const { metal, plain, rug, wood, tile, lamp, glass } = m
  const [drop, returnWidth, paint, base, inlay] = spec
  const gold = 0xa38b62,
    iron = 0x303638,
    silver = 0xa6a49a,
    ivory = 0xf2eddf
  const wing = aisle + (twinWings ? 3.22 : 0),
    W = wing + plan.plan.extent
  const sides = [-1, 1],
    first = index === 0
  const miller = code === 'ADM',
    key = code === 'KEY',
    tyd = code === 'TYD',
    mount = code === 'MMH',
    woods = code === 'WDS',
    terra = code === 'TLF'
  const ceiling = h - drop
  function solid(x: number, z: number, w: number, d: number) {
    block(x, z, w, d)
    m.shadow(x, z, w + 0.18, d + 0.18)
  }
  // One local bench, looking toward -Z. The return position is in front
  // of the seat so the player stands up clear of upholstery and mouldings.
  function settee(
    x: number,
    z: number,
    yaw: number,
    count: number,
    color: number,
    kind: 'leather' | 'wood' | 'vinyl' = 'vinyl',
  ) {
    const a = new Masonry()
    const hard = kind === 'wood',
      leather = kind === 'leather'
    const width = hard ? 0.582 : leather ? 0.702 : 0.651,
      span = count * width + 0.148
    const depth = hard ? 0.563 : leather ? 0.828 : 0.683
    const edge = hard ? base : iron
    const cushion = (
      x: number,
      y: number,
      z: number,
      w: number,
      t: number,
      d: number,
      c: number,
      r: number,
    ) => {
      a.geometry(leather ? plain : rug, c, new RoundedBoxGeometry(w, t, d, 1, r).translate(x, y, z))
    }
    for (const q of sides) {
      for (const k of sides)
        a.box(
          hard ? wood : metal,
          edge,
          q * (span * 0.5 - 0.145),
          0.18,
          k * (depth * 0.5 - 0.083),
          0.059,
          0.34,
          0.069,
        )
      if (leather) cushion(q * (span * 0.5 - 0.058), 0.405, 0.01, 0.118, 0.443, depth, color, 0.048)
      else {
        a.box(metal, iron, q * (span * 0.5 - 0.048), 0.437, 0.061, 0.035, 0.393, 0.044)
        a.box(wood, base, q * (span * 0.5 - 0.048), 0.635, 0.019, 0.071, 0.044, depth - 0.09)
      }
    }
    a.box(leather ? plain : metal, leather ? color : edge, 0, 0.34, 0, span - 0.112, 0.121, depth - 0.023)
    if (hard)
      for (let i = 0; i < 7; i++) {
        a.box(wood, theme.wood, 0, 0.427, i * 0.078 - 0.236, span - 0.129, 0.049, 0.07)
        a.box(wood, theme.wood, 0, 0.515 + i * 0.054, 0.235 + i * 0.004, span - 0.127, 0.047, 0.046)
      }
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (let j = 0; j < count; j++) {
      const u = (j - (count - 1) * 0.5) * width
      if (!hard) {
        cushion(u, 0.433, -0.049, width - 0.018, 0.113, depth - 0.112, color, 0.039)
        cushion(u, 0.681, depth * 0.5 - 0.083, width - 0.019, 0.478, 0.157, color, 0.057)
        if (leather)
          for (let k = -1; k <= 1; k++)
            a.box(plain, 0x522729, u + k * 0.166, 0.731, depth * 0.5 - 0.162, 0.022, 0.023, 0.008)
      }
      seats?.push({
        x: x + c * u - 0.061 * s,
        z: z - s * u - 0.061 * c,
        y: hard ? 0.455 : 0.49,
        yaw,
        standX: x + c * u - s * (depth * 0.5 + 0.518),
        standZ: z - s * u - c * (depth * 0.5 + 0.518),
      })
    }
    b.append(a, x, 0, z, yaw)
    solid(x, z, Math.abs(c) * span + Math.abs(s) * depth, Math.abs(c) * depth + Math.abs(s) * span)
  }
  function lowTable(x: number, z: number, round = false) {
    if (round) {
      b.rod(metal, iron, [x, 0.025, z], [x, 0.485, z], 0.047, 8)
      b.rod(metal, iron, [x, 0.018, z], [x, 0.053, z], 0.268, 20)
      b.rod(wood, theme.wood, [x, 0.46, z], [x, 0.512, z], 0.334, 24)
    } else {
      b.box(wood, base, x, 0.472, z, 0.625, 0.082, 0.642)
      b.box(wood, base, x, 0.133, z, 0.489, 0.046, 0.529)
      for (const a of sides)
        for (const q of sides) b.box(wood, base, x + a * 0.245, 0.23, z + q * 0.252, 0.053, 0.45, 0.054)
    }
    const papers = new Masonry()
    for (let i = 0; i < 3; i++) {
      const y = 0.522 + i * 0.017
      papers.box(plain, ivory, i * 0.012, y, 0, 0.221, 0.016, 0.299)
      papers.box(plain, [0x44635a, 0x9f6340, 0x504a43][i], i * 0.012, y + 0.009, 0, 0.226, 0.003, 0.302)
    }
    papers.box(plain, 0xb5935c, 0.018, 0.567, -0.077, 0.179, 0.003, 0.057)
    b.append(papers, x - 0.049, 0, z + 0.033, 0.21)
    b.rod(plain, ivory, [x + 0.167, 0.515, z - 0.119], [x + 0.167, 0.652, z - 0.119], 0.046, 12)
    b.rod(plain, iron, [x + 0.167, 0.65, z - 0.119], [x + 0.167, 0.673, z - 0.119], 0.052, 12)
    solid(x, z, 0.655, 0.655)
  }
  // A narrow fan convector with individually modelled fins, below the sash.
  function convector(q: number) {
    const x = q * (W - 0.314)
    b.box(plain, 0xbcb9ae, x, 0.263, 0, 0.344, 0.44, 2.247)
    b.box(metal, iron, x - q * 0.173, 0.235, 0, 0.014, 0.246, 2.064)
    for (let n = 0; n < 9; n++)
      b.box(metal, 0xa29f93, x - q * 0.19, 0.126 + n * 0.027, 0, 0.035, 0.017, 2.066)
    b.box(plain, paint, x, 0.505, 0, 0.423, 0.051, 2.319)
    b.box(metal, 0x55534a, x, 0.533, 0, 0.208, 0.012, 1.938)
    for (let n = -19; n <= 19; n++) b.box(metal, silver, x, 0.541, n * 0.049, 0.215, 0.012, 0.026)
    solid(x, 0, 0.421, 2.329)
  }
  function drinkCase(x: number, z: number, yaw: number, accent: number) {
    const a = new Masonry()
    a.box(metal, 0x2a3034, 0, 0.968, 0, 1.026, 1.88, 0.846)
    a.box(plain, accent, 0, 1.024, 0.429, 0.945, 1.708, 0.027)
    a.box(plain, 0x26262c, -0.091, 1.206, 0.446, 0.701, 1.188, 0.036)
    a.box(lamp, 0xe5eeef, -0.091, 1.842, 0.452, 0.675, 0.055, 0.023)
    for (let j = 0; j < 5; j++) {
      const v = 0.62 + j * 0.234
      a.box(metal, silver, -0.091, v, 0.486, 0.697, 0.028, 0.089)
      for (let k = 0; k < 6; k++) {
        const u = k * 0.109 - 0.37,
          color = [0x932725, 0x5c91a9, 0xdec45d, 0x5b7f41, 0xc2d2d7][(j + Math.floor(k / 3)) % 5]
        a.rod(plain, color, [u, v + 0.02, 0.492], [u, v + 0.163, 0.492], 0.044, 8)
        a.rod(plain, ivory, [u, v + 0.072, 0.492], [u, v + 0.095, 0.492], 0.045, 8)
        a.rod(plain, color, [u, v + 0.157, 0.492], [u, v + 0.192, 0.492], 0.024, 7)
        a.rod(plain, iron, [u, v + 0.19, 0.492], [u, v + 0.204, 0.492], 0.022, 7)
      }
    }
    a.box(glass, 0xabc5c0, -0.09, 1.215, 0.548, 0.701, 1.209, 0.009)
    a.box(plain, iron, 0.363, 1.258, 0.472, 0.165, 0.513, 0.087)
    a.box(plain, 0x859ba1, 0.363, 1.414, 0.52, 0.129, 0.131, 0.015)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++)
        a.box(plain, silver, 0.325 + k * 0.04, 1.295 - j * 0.045, 0.524, 0.029, 0.025, 0.016)
    a.box(plain, iron, -0.085, 0.337, 0.459, 0.651, 0.205, 0.072)
    a.box(metal, 0x7c8583, -0.085, 0.412, 0.503, 0.615, 0.025, 0.035)
    a.box(metal, iron, 0, 0.091, 0.417, 0.924, 0.158, 0.047)
    b.append(a, x, 0, z, yaw)
    solid(x, z, 1.07, 1.07)
  }

  // Side bays absorb the depth of the return ducts. Preserve at least
  // 2.6 m headroom and a wide pass-through under each structural rib.
  const beam = Math.max(2.61, ceiling - 0.038),
    half = Math.min(0.71, returnWidth * 0.59)
  for (const side of sides) {
    const span = W - wing - 0.248,
      center = side * (wing + span * 0.5)
    const r = code === 'ESJ' || code === 'HJP'
    const panel = woods || terra || code === 'SKN' || mount || tyd || code === 'SYM' || code === 'JMZ'
    for (const facing of sides) {
      const z = facing * (cross - returnWidth * 0.5)
      b.box(plain, paint, center, h - drop * 0.5, z, span, drop, returnWidth)
      b.box(plain, 0xcfcec5, center, ceiling - 0.015, z, span, 0.029, returnWidth + 0.014)
      b.box(
        metal,
        r ? iron : inlay,
        center,
        ceiling + 0.032,
        facing * (cross - returnWidth - 0.009),
        span,
        0.036,
        0.025,
      )
      if (r || code === 'LEE' || code === 'CHC') {
        b.box(
          lamp,
          0xfff5dc,
          center,
          ceiling - 0.034,
          facing * (cross - returnWidth + 0.11),
          span - 0.09,
          0.011,
          0.049,
        )
      }
      if (!miller) {
        // Inlays in the terrazzo run parallel to the room fronts.
        const line = facing * (cross - (r ? 0.613 : 0.88))
        b.box(tile, inlay, center, 0.0022, line, span, 0.0023, key ? 0.126 : 0.074)
        if (key || woods || code === 'SKN' || mount)
          b.box(plain, base, center, 0.0022, line - facing * 0.129, span, 0.0028, 0.014)
      }
      if (plan.elbow && side === 1 && facing === -1) continue
      if (!panel) continue
      // Reserve the inner four metres of each bay for the door, its
      // latch-side plaque, frame, sidelights and approach. No graphic decals.
      const hall = side === -1 ? plan.halls?.west : plan.halls?.east
      if (hall && facing === 1) continue
      const rail = tyd ? 0.712 : woods ? 0.881 : terra ? 0.769 : 0.907
      for (let j = 0; j < columns; j++) {
        if(!plan.plan.reserved.has([j,facing,side].join('/')))continue
        const size = w * 0.5 - 2.087
        if (size < 0.635) continue
        for (const offset of sides) {
          const u = side * (wing + w * (j + 0.5) + offset * (w - size) * 0.5)
          const edge = facing * (cross - 0.108)
          const lower = mount ? 0xcbc0ac : woods ? 0xb7a589 : terra ? 0xb3bbae : tyd ? 0xe8d09b : 0xc5c6ba
          b.box(plain, lower, u, (0.126 + rail) * 0.5, edge, size, rail - 0.126, 0.045)
          b.box(wood, base, u, rail, edge, size, 0.049, 0.086)
          b.box(plain, paint, u, rail + 0.032, edge, size, 0.019, 0.064)
          if (woods || code === 'SKN') {
            const n = Math.max(1, Math.round(size / 0.377))
            for (let k = 1; k < n; k++)
              b.box(plain, paint, u + (k / n - 0.5) * size, 0.487, edge - facing * 0.026, 0.011, 0.644, 0.015)
          }
          if (tyd && entry) {
            b.box(plain, 0xe5c893, u, (rail + 2.48) * 0.5, facing * (cross - 0.093), size, 2.48 - rail, 0.023)
          }
          if (offset === 1 && size > 1.34) {
            const p = u - 0.11 * side
            b.box(plain, ivory, p, 0.393, facing * (cross - 0.141), 0.091, 0.135, 0.027)
            for (const v of [0.365, 0.42])
              b.box(plain, 0x555557, p, v, facing * (cross - 0.157), 0.036, 0.015, 0.007)
          }
        }
      }
    }
    // Structural returns break the perspective at room boundaries. They
    // stay well outside the two east-west pedestrian tracks.
    const n = columns * (w > 11.7 ? 2 : 1)
    for (let j = 0; j <= n; j++) {
      const u = side * (wing + 0.363 + ((span - 0.747) * j) / n)
      if (key || miller || mount || code === 'SKN' || (j + index) % 2 === 0 || j === 0) {
        const t = mount ? 0.265 : key ? 0.378 : 0.183
        b.box(plain, paint, u, (beam + h) * 0.5, 0, t, h - beam, 2 * cross - 0.169)
        b.box(plain, ivory, u, beam, 0, t + 0.073, 0.062, 2 * cross - 0.199)
        if (key || terra || code === 'SYM')
          for (const q of sides) {
            b.box(plain, 0xc7bca8, u + (q * t) / 2, beam + 0.049, 0, 0.057, 0.053, 2 * cross - 0.241)
          }
        if (tyd || mount || miller) {
          for (const q of sides) {
            b.rod(metal, base, [u, beam - 0.039, q * 1.276], [u, beam - 0.027, q * 1.276], 0.086, 14)
            b.rod(lamp, 0xfff2d8, [u, beam - 0.042, q * 1.276], [u, beam - 0.039, q * 1.276], 0.069, 12)
          }
        }
      }
      if (j % (n / columns) !== 0 || j === n) continue
      for (const q of sides) {
        if (plan.elbow && side === 1 && q === -1) continue
        if(!plan.plan.reserved.has([j * columns / n,q,side].join('/')))continue
        // An auditorium spans multiple bays with a single door on their seam.
        if (q === 1 && (side < 0 ? plan.halls?.west : plan.halls?.east)) continue
        if (
          j === 0 &&
          ['KEY', 'MMH', 'TLF', 'WDS', 'SKN', 'CHC', 'ADM', 'MIT', 'SYM', 'JMZ', 'HJP'].includes(code)
        )
          continue
        const z = q * (cross - half * 0.5)
        b.box(plain, paint, u, ceiling * 0.5, z, 0.313, ceiling, half)
        b.box(plain, base, u, 0.081, z, 0.354, 0.162, half + 0.058)
        b.box(plain, ivory, u, ceiling - 0.119, z, 0.365, 0.095, half + 0.06)
        solid(u, z, 0.351, half + 0.058)
      }
    }
    if ((woods || terra || mount || code === 'SKN' || code === 'SYM' || key) && (index + side + 1) % 2 === 1)
      convector(side)
    else if (!miller && !r && w > 6.91) {
      // Perch below the window. The outer edge stays inside the sill.
      const kind = code === 'CHC' ? 'leather' : key || woods ? 'wood' : 'vinyl'
      settee(
        side * (W - 0.682),
        0,
        (side * Math.PI) / 2,
        w > 10.111 ? 3 : 2,
        code === 'CHC' ? 0x802734 : theme.color,
        kind,
      )
    }
  }

  // A thin bronze valance over the original opening and shallow return
  // blocks make each junction read as a change of room at walking height.
  function frame(z: number, half: number, head: number, trim: number) {
    b.box(plain, paint, 0, (head + h) * 0.5, z, 2 * half + 0.412, h - head, 0.336)
    b.box(plain, trim, 0, head + 0.061, z, 2 * half + 0.48, 0.083, 0.373)
    b.box(plain, ivory, 0, head + 0.122, z, 2 * half + 0.524, 0.037, 0.393)
    for (const side of sides) {
      const x = side * (half + 0.103)
      b.box(plain, paint, x, head * 0.5, z, 0.206, head, 0.338)
      b.box(wood, trim, x, 0.106, z, 0.277, 0.212, 0.381)
      b.box(wood, trim, x, head - 0.08, z, 0.29, 0.145, 0.386)
      b.box(plain, ivory, x, head - 0.176, z, 0.306, 0.049, 0.402)
      solid(x, z, 0.27, 0.388)
    }
  }
  function pendent(x: number, z: number, baseY: number, wide: boolean) {
    const radius = wide ? 0.327 : 0.173
    b.rod(metal, iron, [x, h - 0.071, z], [x, h, z], 0.091, 12)
    b.rod(metal, base, [x, h - 0.07, z], [x, baseY + 0.217, z], 0.013, 7)
    b.rod(metal, base, [x, baseY + 0.181, z], [x, baseY + 0.233, z], radius + 0.012, 18)
    b.rod(lamp, 0xffe8be, [x, baseY, z], [x, baseY + 0.184, z], radius, 22)
    b.rod(metal, base, [x, baseY + 0.009, z], [x, baseY - 0.016, z], radius + 0.012, 21)
    b.rod(lamp, 0xffe3aa, [x, baseY - 0.016, z], [x, baseY - 0.02, z], radius - 0.012, 20)
    if (!wide)
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3
        b.box(
          metal,
          base,
          x + radius * Math.cos(a),
          baseY + 0.091,
          z + radius * Math.sin(a),
          0.011,
          0.201,
          0.011,
        )
      }
  }

  const start = bridge - 4.49
  function sillWork(x: number, z: number, yaw: number, amount: number) {
    const top = new Masonry(),
      width = amount * 0.864
    top.box(wood, theme.wood, 0, 0.752, 0, width, 0.052, 0.499)
    top.box(metal, iron, 0, 0.711, 0, width - 0.036, 0.037, 0.443)
    for (const q of sides) {
      top.box(metal, iron, q * (width * 0.5 - 0.099), 0.364, 0.042, 0.053, 0.723, 0.343)
      top.box(metal, silver, q * (width * 0.5 - 0.099), 0.047, 0.042, 0.087, 0.079, 0.389)
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (let i = 0; i < amount; i++) {
      const u = (i - (amount - 1) / 2) * 0.864
      top.box(metal, iron, u, 0.781, 0.139, 0.148, 0.011, 0.066)
      top.box(plain, ivory, u, 0.787, 0.139, 0.102, 0.005, 0.036)
      top.box(wood, theme.wood, u, 0.464, -0.561, 0.446, 0.056, 0.364)
      for (const q of sides)
        for (const k of sides)
          top.rod(
            metal,
            iron,
            [u + k * 0.188, 0.016, -0.561 + q * 0.155],
            [u + k * 0.157, 0.442, -0.561 + q * 0.131],
            0.021,
            6,
          )
      seats?.push({
        x: x + c * u - s * 0.561,
        z: z - s * u - c * 0.561,
        y: 0.492,
        yaw: yaw + Math.PI,
        standX: x + c * u - s * 1.25,
        standZ: z - s * u - c * 1.25,
      })
    }
    b.append(top, x, 0, z, yaw)
    solid(
      x - 0.242 * s,
      z - 0.242 * c,
      Math.abs(c) * width + Math.abs(s) * 0.991,
      Math.abs(s) * width + Math.abs(c) * 0.991,
    )
  }
  if (tyd && entry) {
    // The Faculty Voice, Winter 2017–18 p. 5 shows gold walls and deep
    // burgundy seating in Tydings. UMD lists upholstered lounge 1198.
    const end = start - 0.29,
      length = end - cross
    const center = cross + length / 2
    b.box(rug, 0xc0ab8b, 0, 0.004, center, 9.782, 0.007, length)
    for (const side of sides) {
      const x = side * (aisle - (side === 1 ? 0.237 : 0.143))
      b.box(plain, 0xe7cb85, x, h / 2, center, side < 0 ? 0.02 : 0.044, h - 0.02, length)
      b.box(wood, 0x67462f, x - side * 0.036, 0.866, center, 0.061, 0.057, length)
      for (let i = 0; i < 3; i++) {
        if (side < 0 && i === 1) continue // existing cork noticeboard
        const z = cross + (length * (i + 0.5)) / 3
        const art = new Masonry()
        art.box(wood, base, 0, 1.896, 0, 1.021, 1.298, 0.077)
        art.box(plain, ivory, 0, 1.896, 0.05, 0.937, 1.218, 0.029)
        m.art(art, 0, 1.896, 0.067, 0.831, 1.036)
        b.append(art, x - side * 0.05, 0, z, (-side * Math.PI) / 2)
      }
      const u = 3.52 * side
      settee(u, center + 0.5, (side * Math.PI) / 2, 3, 0x782b30, 'leather')
      lowTable(u, center - 1.107)
      settee(u, center - 2.091, (side * Math.PI) / 2, 1, 0x64252a, 'leather')
      settee(side * 2.555, -cross + 0.729, Math.PI, 2, 0x77282a, 'leather')
    }
  } else if (tyd && first) {
    // Tydings' vending lobby was catalogued near 0102.
    for (let j = 0; j < 3; j++)
      drinkCase(aisle - 0.78, bridge - 5.523 - j * 1.101, -Math.PI / 2, [0x476476, 0x9c2a29, 0x414d50][j])
  }
  if (mount && plan.halls?.hub) {
    // Floor-mounted posts underpin the freestanding waveform in landmarks().
    const exhibitX = aisle + (w - 3.45) * 0.25
    const exhibitZ = cross - 0.48
    for (const q of sides) {
      const x = exhibitX + q * 0.852
      b.box(metal, iron, x, 0.386, exhibitZ, 0.061, 0.772, 0.066)
      b.box(metal, iron, x, 0.024, exhibitZ, 0.193, 0.048, 0.39)
      b.box(metal, gold, x, 0.646, exhibitZ, 0.068, 0.028, 0.077)
    }
    m.shadow(exhibitX, exhibitZ, 2.17, 0.61)
    // Upholstered benches with side tables at the documented 1399 atrium.
    const mid = (start + cross) * 0.5
    for (const q of sides) {
      const x = q * 3.77
      settee(x, mid + 1.76, (q * Math.PI) / 2, 3, 0x5d727a)
      settee(x, mid - 1.76, (q * Math.PI) / 2, 3, 0x526974)
      lowTable(x, mid, true)
      lowTable(x, mid + 3.39, true)
      // The original faceted fan auditorium inspired the fanned acoustic
      // blades. Stop short of the actual side doors, which stay accessible.
      for (let j = 0; j < 13; j++) {
        const fin = new Masonry(),
          pitch = (j - 6) * 0.061
        fin.box(wood, j % 3 === 1 ? 0xa46b44 : 0xb4845c, 0, h - 0.22, 0, 0.068, 0.383, 3.732)
        b.append(fin, q * (1.859 + j * 0.278), 0, mid, -pitch * q * 0.35)
      }
      for (const z of [mid - 2.567, mid + 2.567]) pendent(q * 3.53, z, 2.562, true)
      const reach = aisle - 3.442
      b.box(wood, 0x654434, q * (2.663 + reach * 0.5), 1.554, -cross + 0.123, reach, 2.914, 0.089)
      for (let j = 0; j < 27; j++) {
        const u = 2.68 + ((j + 0.5) * reach) / 27
        b.box(wood, theme.wood, q * u, 1.529, -cross + 0.184, reach / 44, 2.863, 0.093)
      }
      b.box(plain, 0x4f6369, q * 3.966, 1.659, -cross + 0.243, 1.665, 1.231, 0.056)
      b.box(metal, gold, q * 3.966, 1.659, -cross + 0.274, 1.464, 0.02, 0.017)
    }
    frame(-cross + 0.184, 2.703, 2.635, 0x784835)
  }
  if (code === 'SKN') {
    if (first) {
      // 0200 hallway. The historical vending listing and current campus
      // inventory identify machines here, with no current model specified.
      const z = -cross + 0.702
      drinkCase(2.466, z, 0, 0x903132)
      drinkCase(3.568, z, 0, 0x406674)
    } else if (entry) {
      settee(-2.758, 3.961, -Math.PI / 2, 2, 0x554658)
      lowTable(-2.758, 2.802)
      settee(2.768, 3.585, Math.PI / 2, 3, 0x605268)
      frame(-cross + 0.377, 2.67, 2.614, 0x858678)
      for (const u of [-2.131, 0, 2.131]) pendent(u, 1.223, 2.59, false)
    }
  }
  if (woods && entry) {
    // The anthropology department occupies Woods' first floor. Slim
    // vitrines carry original specimen studies beside the older ceramics.
    for (const q of sides) {
      const x = 2.812 * q,
        z = 3.715
      settee(x, z, (q * Math.PI) / 2, 2, base, 'wood')
      b.box(wood, base, x + q * 0.364, 0.988, z, 0.126, 1.888, 1.647)
      b.box(plain, 0xe8dbc3, x + q * 0.281, 1.428, z, 0.053, 0.883, 1.506)
      for (let j = -2; j <= 2; j++) {
        const height = 0.119 + 0.027 * Math.sin(j * 2 + q)
        for (const u of [1.294, 1.619]) {
          b.geometry(
            plain,
            (j + q) % 2 === 0 ? 0xaa8961 : 0x956449,
            new T.IcosahedronGeometry(1, 0)
              .scale(0.044, height, 0.077)
              .rotateX(j * 0.08)
              .translate(x + q * 0.227, u, z + 0.278 * j),
          )
          b.box(plain, 0xfcf3db, x + 0.19 * q, u - 0.145, z + 0.278 * j, 0.008, 0.026, 0.117)
        }
      }
      b.box(glass, 0xe9ede6, x + q * 0.165, 1.438, z, 0.012, 0.863, 1.494)
      b.box(metal, gold, x + q * 0.164, 1.903, z, 0.153, 0.019, 1.568)
      b.box(lamp, 0xffeacc, x + q * 0.164, 1.89, z, 0.071, 0.008, 1.539)
    }
    for (const z of [0.974, -3.4]) pendent(0, z, 2.613, true)
  }
  if (key && entry) {
    for (const q of sides) {
      settee(q * 2.944, 4.459, (q * Math.PI) / 2, 3, base, 'wood')
      lowTable(q * 2.944, 2.997, true)
      // Narrow the visible connector with coffered plaster and
      // layered painted mouldings. The center door remains unobstructed.
      b.box(plain, paint, q * 2.147, 2.654, -bridge + 2.749, 0.218, 0.447, 3.158)
      b.box(plain, paint, q * 2.13, h - 0.221, -bridge + 3.745, 0.334, 0.444, 6.415)
    }
    frame(-bridge + 4.285, 2.037, 2.638, base)
    for (const z of [-bridge + 2.819, -bridge + 5.927, 1.377]) pendent(0, z, 2.458, false)
  }
  if (code === 'CHC' && entry) {
    // Chincoteague lounge interior, The Faculty Voice p. 4.
    for (let j = 0; j < 54; j++) {
      const x = (j - 26.5) * 0.19
      b.box(
        wood,
        [0xa67853, 0xb98560, 0xbd895e, 0xb88555][j % 4],
        x,
        0.0035,
        1.162,
        0.1895,
        0.005,
        8.863,
        1.5,
      )
    }
    for (const q of sides) settee(q * 3.121, 3.448, (q * Math.PI) / 2, 3, 0x842a34, 'leather')
  }
  if (code === 'JMZ' && entry) {
    sillWork(0, -cross + 0.561, Math.PI, 4)
    for (const q of sides) {
      b.box(wood, 0x976c51, q * 3.971, 0.852, -cross + 0.257, 2.253, 1.651, 0.153)
      for (let i = 0; i < 6; i++)
        b.box(plain, 0xb8825b, q * (3.115 + i * 0.328), 0.931, -cross + 0.341, 0.025, 1.217, 0.019)
    }
  }
  if (code === 'HJP' && entry) {
    settee(-2.425, 6.469, -Math.PI / 2, 3, 0x3b5c64)
    lowTable(-2.361, 8.017, true)
    settee(2.631, 8.235, Math.PI / 2, 2, 0x704640)
    lowTable(2.632, 6.992, true)
  }
  if (code === 'LEE' && entry) {
    for (const q of sides) settee(q * 3.363, 3.767, (q * Math.PI) / 2, 3, 0x4b626b)
  }
  if (code === 'MIT' && entry) {
    settee(3.432, 3.717, Math.PI / 2, 3, 0x985948)
    settee(-3.412, 3.634, -Math.PI / 2, 2, 0x51595d)
    lowTable(-3.41, 4.719)
  }

  if (terra && entry) {
    // Environmental art, literature and gathering space are documented
    // in UMD's CEDAR Gallery account. These botanical studies are original.
    const print = m.surfaceMap(
      pattern(768, 512, (ctx, rand) => {
        ctx.fillStyle = '#dbc89e'
        ctx.fillRect(0, 0, 768, 512)
        for (let j = 0; j < 2; j++) {
          ctx.save()
          ctx.translate(384 * j, 0)
          ctx.fillStyle = j ? '#35584f' : '#184351'
          ctx.fillRect(11, 11, 362, 490)
          ctx.fillStyle = j ? '#cf8450' : '#e3bc78'
          ctx.beginPath()
          ctx.arc(j ? 122 : 261, 108, 62, 0, 2 * Math.PI)
          ctx.fill()
          for (let k = 0; k < 12; k++) {
            ctx.beginPath()
            ctx.strokeStyle = k % 3 === 0 ? '#d5cb92' : '#aec39a'
            ctx.lineWidth = 2.2
            const x = 92 + rand() * 199,
              y = 140 + rand() * 280
            ctx.moveTo(202, 479)
            ctx.quadraticCurveTo(165, 337, x, y)
            ctx.stroke()
            for (let i = 0; i < 10; i++) {
              ctx.save()
              ctx.translate(x + (203 - x) * i * 0.036, y + (479 - y) * i * 0.036)
              ctx.rotate((i % 2 === 0 ? 1 : -1) * (0.22 + rand() * 0.87))
              ctx.fillStyle = ['#719067', '#94aa81', '#c0be73', '#b09049', '#a6bb92'][Math.floor(rand() * 5)]
              ctx.beginPath()
              ctx.ellipse(0, -21, 4 + rand() * 11, 12 + rand() * 21, 0, 0, Math.PI * 2)
              ctx.fill()
              ctx.restore()
            }
          }
          ctx.restore()
        }
        for (let i = 0; i < 13500; i++) {
          ctx.fillStyle = rand() < 0.427 ? '#1f130c25' : '#f7eeb51b'
          ctx.fillRect(rand() * 768, rand() * 512, 1.2, 1.2)
        }
      }),
    )
    for (const q of sides) {
      const x = 2.49 * q,
        z = 3.469
      b.box(wood, base, x, 1.112, z, 1.156, 2.221, 0.156)
      b.box(plain, ivory, x, 1.421, z + 0.091, 1.046, 1.426, 0.036)
      const a = q < 0 ? 0 : 0.5
      b.face(
        print,
        0xffffff,
        [
          [x - 0.461, 0.803, z + 0.114],
          [x + 0.461, 0.803, z + 0.114],
          [x + 0.461, 2.033, z + 0.114],
          [x - 0.461, 2.033, z + 0.114],
        ],
        [
          [a, 0],
          [a + 0.5, 0],
          [a + 0.5, 1],
          [a, 1],
        ],
      )
      b.box(wood, theme.wood, x, 0.314, z, 1.189, 0.628, 0.437)
      b.box(wood, base, x, 0.632, z, 1.232, 0.049, 0.469)
      for (let j = -4; j <= 4; j++) {
        const y = 0.242 + 0.075 * Math.cos(j * 3 + q)
        b.box(
          wood,
          [0x7e4c39, 0x656139, 0x86704d][(j + 6) % 3],
          x + j * 0.097,
          0.331,
          z + 0.23,
          0.087,
          y + 0.289,
          0.036,
        )
      }
      solid(x, z, 1.24, 0.485)
      b.rod(metal, base, [x, h, z + 0.47], [x, h - 0.367, z + 0.47], 0.015, 7)
      b.rod(metal, iron, [x, h - 0.354, z + 0.462], [x, h - 0.531, z + 0.392], 0.066, 12)
      b.rod(lamp, ivory, [x, h - 0.53, z + 0.391], [x, h - 0.544, z + 0.386], 0.054, 10)
    }
    settee(-2.854, -5.062, -Math.PI / 2, 3, 0x5c735b)
    lowTable(-2.851, -3.533, true)
  }
  if (code === 'SYM' && entry) {
    // A seed drawer cabinet and work surface for the plant exhibit.
    const x = aisle - 0.494,
      z = 8.584
    b.box(wood, 0x855837, x, 0.449, z, 0.652, 0.897, 2.71)
    b.box(plain, 0xd6c8ad, x, 0.934, z, 0.729, 0.074, 2.789)
    for (let i = -4; i <= 4; i++)
      for (let j = 0; j < 5; j++) {
        const u = z + i * 0.29,
          y = 0.139 + j * 0.161
        b.box(wood, j % 2 ? 0xb1885c : 0xa1744d, x - 0.34, y, u, 0.046, 0.151, 0.279)
        b.box(metal, gold, x - 0.376, y, u, 0.035, 0.039, 0.09)
        b.box(plain, ivory, x - 0.391, y + 0.036, u, 0.012, 0.026, 0.08)
      }
    solid(x, z, 0.748, 2.812)
    for (let i = -3; i <= 3; i++) {
      const t = z + 0.336 * i
      b.rod(plain, 0x875032, [x, 0.968, t], [x, 1.146, t], 0.116, 12)
      b.rod(plain, 0x453729, [x, 1.144, t], [x, 1.154, t], 0.104, 12)
      for (let j = 0; j < 6; j++) {
        const a = j * 1.041 + i * 0.36
        b.geometry(
          plain,
          [0x4c6a37, 0x526b2f, 0x7e934b][j % 3],
          new T.SphereGeometry(1, 6, 4)
            .scale(0.054, 0.179, 0.021)
            .rotateX(0.658 + j * 0.037)
            .rotateY(a)
            .translate(x + 0.086 * Math.sin(a), 1.263, t + 0.086 * Math.cos(a)),
        )
      }
    }
    settee(-2.826, 8.934, -Math.PI / 2, 3, 0x5d6b45)
    lowTable(-2.827, 7.372, true)
  }
}
