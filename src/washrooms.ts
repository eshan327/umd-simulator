import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'

type Finish = ReturnType<typeof interiorMaterials>
type Block = (x: number, z: number, w: number, d: number) => void
const china = 0xeeeeda,
  steel = 0xadb2ad,
  ink = 0x242b2e,
  pearl = 0xf4f4eb

// The wall is z=0 in each module. Negative z projects into the room.
// Use the floor's existing material batches, including contact shading.
function round(
  b: Masonry,
  mat: T.Material,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r: number,
) {
  b.geometry(mat, color, new RoundedBoxGeometry(w, h, d, 1, r).translate(x, y, z))
}

function basin(a: Masonry, m: Finish, width: number, count: number, compact: boolean, kitchen = false) {
  const { plain, metal, wood, tile, lamp } = m
  const depth = compact ? 0.385 : 0.527,
    spacing = width / count
  if (kitchen) {
    a.box(wood, 0xb88a57, 0, 0.432, -0.223, width - 0.023, 0.75, 0.436)
    for (const q of [-1, 1]) {
      a.box(wood, 0xcca876, q * width * 0.245, 0.444, -0.449, width * 0.474, 0.692, 0.023)
      a.box(metal, steel, q * 0.044, 0.656, -0.481, 0.019, 0.132, 0.054)
    }
  } else {
    a.box(metal, 0x707b7f, 0, 1.523, -0.042, width - 0.052, 1.055, 0.057)
    a.box(metal, 0xa9c0c2, 0, 1.523, -0.076, width - 0.084, 1.026, 0.013)
    a.box(plain, 0xefeae0, 0, 2.124, -0.093, width - 0.066, 0.104, 0.139)
    a.box(lamp, 0xfff6df, 0, 2.108, -0.165, width - 0.102, 0.057, 0.012)
    for (let i = 1; i < count; i++)
      a.box(metal, 0xc4c4b8, i * spacing - width * 0.5, 1.52, -0.091, 0.009, 1.04, 0.019)
  }
  // Rim, recessed bowls, sensor faucets, drain traps and soap.
  a.box(tile, 0xc7c6bf, 0, 0.806, -depth / 2, width, 0.066, depth)
  a.box(tile, 0xb4b8b3, 0, 0.735, -depth + 0.025, width, 0.106, 0.048)
  a.box(tile, 0xd0d2cb, 0, 0.901, -0.031, width, 0.138, 0.055)
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) / 2) * spacing,
      v = -depth * 0.607
    const bowlW = Math.min(spacing * 0.731, 0.46)
    const finish = kitchen ? metal : plain
    a.geometry(
      finish,
      kitchen ? steel : pearl,
      new T.CylinderGeometry(0.5, 0.39, 0.148, 14).scale(bowlW, 1, depth * 0.696).translate(u, 0.781, v),
    )
    a.geometry(
      finish,
      kitchen ? 0x60696c : 0xc1c7bf,
      new T.CylinderGeometry(0.48, 0.48, 0.008, 14)
        .scale(bowlW * 0.846, 1, depth * 0.578)
        .translate(u, 0.857, v),
    )
    a.rod(metal, 0x62696b, [u, 0.859, v], [u, 0.864, v], 0.022, 8)
    a.rod(metal, steel, [u, 0.83, -0.121], [u, 1.003, -0.121], 0.024, 7)
    a.rod(metal, steel, [u, 0.997, -0.12], [u, 0.987, v + 0.017], 0.022, 7)
    a.rod(metal, ink, [u, 0.987, v + 0.017], [u, 0.959, v + 0.017], 0.011, 6)
    if (!kitchen) {
      a.rod(metal, steel, [u, 0.565, v], [u, 0.724, v], 0.022, 6)
      a.rod(metal, steel, [u, 0.567, v], [u, 0.567, 0], 0.022, 6)
    }
    const soap = u + Math.min(0.26, spacing * 0.365)
    a.box(plain, 0xe0e7e4, soap, 0.961, -0.087, 0.092, 0.178, 0.091)
    a.box(metal, ink, soap, 0.896, -0.141, 0.074, 0.026, 0.016)
  }
}

function toilet(a: Masonry, m: Finish, compact = false) {
  const { plain, metal } = m
  const scale = compact ? 0.79 : 1
  a.geometry(
    plain,
    0xd5d8d3,
    new T.CylinderGeometry(0.161, 0.113, 0.288, 12)
      .scale(1, 1, 1.21 * scale)
      .translate(0, 0.151, -0.341 * scale),
  )
  a.geometry(
    plain,
    pearl,
    new T.CylinderGeometry(0.194, 0.144, 0.173, 14)
      .scale(1, 1, 1.34 * scale)
      .translate(0, 0.319, -0.404 * scale),
  )
  a.geometry(
    plain,
    0x9ca9a7,
    new T.CylinderGeometry(0.136, 0.138, 0.006, 12)
      .scale(1, 1, 1.26 * scale)
      .translate(0, 0.409, -0.405 * scale),
  )
  a.geometry(
    plain,
    0xe2e7dd,
    new T.TorusGeometry(0.16, 0.031, 5, 14)
      .rotateX(-Math.PI * 0.5)
      .scale(1, 0.741, 1.33 * scale)
      .translate(0, 0.423, -0.404 * scale),
  )
  a.box(plain, china, 0, 0.341, -0.127, 0.287, 0.153, 0.26)
  a.rod(metal, steel, [0, 0.37, -0.116], [0, 0.88, -0.116], 0.021, 7)
  a.rod(metal, steel, [0, 0.787, -0.116], [0, 0.898, -0.116], 0.051, 8)
  a.rod(metal, steel, [0, 0.839, -0.114], [0.157, 0.839, -0.114], 0.016, 6)
  a.rod(metal, steel, [0, 0.746, -0.114], [0, 0.746, -0.014], 0.022, 6)
  a.box(plain, ink, 0, 0.845, -0.168, 0.036, 0.023, 0.009)
}
function rails(a: Masonry, m: Finish, span: number) {
  const r = span * 0.42
  a.rod(m.metal, steel, [-r, 1.015, -0.102], [r, 1.015, -0.102], 0.018, 7)
  for (const sign of [-1, 1]) a.rod(m.metal, steel, [sign * r, 1.015, -0.102], [sign * r, 1.015, 0], 0.019, 7)
  const left = -span * 0.5 + 0.083
  a.rod(m.metal, steel, [left, 0.872, -1.12], [left, 0.872, -0.181], 0.019, 7)
  for (const v of [-1.12, -0.181]) a.rod(m.metal, steel, [left, 0.872, v], [left - 0.082, 0.872, v], 0.019, 7)
}
function trough(a: Masonry, m: Finish, pitch: number) {
  a.box(m.plain, china, 0, 0.78, -0.096, 0.33, 0.671, 0.175)
  a.geometry(
    m.plain,
    pearl,
    new T.CylinderGeometry(0.19, 0.127, 0.202, 10).scale(1, 1, 0.912).translate(0, 0.535, -0.206),
  )
  a.geometry(m.plain, 0xb3c1c3, new T.CylinderGeometry(0.136, 0.136, 0.01, 10).translate(0, 0.64, -0.211))
  a.rod(m.metal, steel, [0, 1.04, -0.09], [0, 1.327, -0.09], 0.021, 6)
  a.box(m.metal, steel, 0, 1.268, -0.08, 0.083, 0.135, 0.152)
  a.box(m.plain, ink, 0, 1.288, -0.159, 0.042, 0.027, 0.012)
  a.box(m.plain, 0x7d8989, pitch * 0.5 - 0.018, 1.103, -0.267, 0.033, 1.221, 0.533)
}

// Separate feeding rooms follow the amenities described in UMD's graduate
// student guide. Room geometry and the artwork are original interpretations.
function feedingRoom(a: Masonry, m: Finish, solid: Block, w: number, d: number, code: string) {
  const { plain, wood, metal, rug } = m,
    library = code === 'MCK'
  // A shallow room gets a compact armchair offset to the side to keep
  // the centre reachable. Deeper rooms have space for a full lounge chair.
  const width = Math.min(0.785, w * 0.455, d < 2.105 ? Math.max(0.545, w / 2 - 0.361) : Infinity),
    depth = Math.min(0.803, w < 1.83 ? Math.max(0.462, d / 2 - 0.399) : 0.791)
  const u = -w / 2 + width * 0.5 + 0.066,
    v = d - 0.109 - depth * 0.5
  const cloth = library ? 0x485f72 : 0x447570
  for (const q of [-1, 1]) {
    for (const t of [-1, 1])
      a.box(wood, 0x7f5134, u + q * width * 0.384, 0.115, v + t * depth * 0.365, 0.052, 0.224, 0.052)
    round(a, rug, cloth, u + q * (width * 0.5 - 0.057), 0.422, v, 0.117, 0.505, depth - 0.065, 0.047)
  }
  round(a, rug, cloth, u, 0.283, v, width - 0.118, 0.208, depth - 0.054, 0.059)
  round(a, rug, library ? 0x586f82 : 0x54807f, u, 0.438, v - 0.068, width - 0.211, 0.135, depth - 0.12, 0.057)
  round(a, rug, cloth, u, 0.751, v + depth * 0.365, width - 0.03, 0.841, 0.194, 0.082)
  solid(u, v, width, depth)
  const fridgeW = Math.min(0.5, w * 0.312, d < 1.81 ? w / 2 - 0.4 : Infinity)
  const f = w * 0.5 - 0.08 - fridgeW * 0.5
  a.box(metal, 0x595b59, f, 0.395, d - 0.311, fridgeW, 0.74, 0.458)
  round(a, metal, 0xd6d7d2, f, 0.398, d - 0.559, fridgeW - 0.008, 0.721, 0.065, 0.026)
  a.box(plain, ink, f, 0.701, d - 0.597, fridgeW * 0.764, 0.041, 0.008)
  a.box(plain, ink, f, 0.049, d - 0.477, fridgeW * 0.94, 0.097, 0.137)
  const tableW = Math.max(
    fridgeW + 0.048,
    Math.min(1.16, w - width - 0.211, d < 1.81 ? w / 2 - 0.339 : Infinity),
  )
  const tableU = w / 2 - 0.053 - tableW * 0.5
  a.box(wood, 0xbb9466, tableU, 0.804, d - 0.335, tableW, 0.063, 0.578)
  a.box(wood, 0xa87e52, tableU - tableW * 0.5 + 0.014, 0.391, d - 0.314, 0.028, 0.762, 0.51)
  solid(tableU, d - 0.335, tableW, 0.578)
  for (const t of [-1, 1]) {
    const px = tableU + t * 0.092
    a.box(plain, pearl, px, 1.04, d - 0.027, 0.079, 0.127, 0.049)
    for (const q of [-1, 1]) a.box(plain, ink, px + q * 0.011, 1.052, d - 0.054, 0.006, 0.029, 0.007)
  }
  const artW = Math.min(0.721, w * 0.363)
  a.box(wood, 0x966542, u, 1.703, d - 0.042, artW, 0.713, 0.054)
  a.box(plain, 0xe6dfd0, u, 1.703, d - 0.071, artW - 0.041, 0.673, 0.008)
  for (let i = 0; i < 4; i++) {
    const r = artW * (0.231 - i * 0.045)
    const arc = new T.TorusGeometry(r, 0.021, 4, 18, Math.PI)
    a.geometry(plain, [0xab7254, 0xb9985e, 0x6b8f86, 0x6c717c][i], arc.translate(u, 1.65, d - 0.081))
  }
  // The library guide mentions blinds. Keep them on an uninterrupted
  // section of side wall to keep the entrance free.
  if (library && d > 2.58) {
    const length = Math.min(1.73, d - 1.36)
    a.box(plain, 0xc4c7be, w / 2 - 0.033, 1.666, d * 0.408, 0.032, 1.246, length)
    for (let i = 0; i < 23; i++)
      a.box(plain, 0xf3ebdc, w / 2 - 0.066, 1.083 + i * 0.053, d * 0.408, 0.054, 0.041, length - 0.042)
  }
  if (w > 2.76 && d > 2.64 && code !== 'ESJ' && !library) {
    const sink = new Masonry()
    basin(sink, m, 0.831, 1, false, true)
    a.append(sink, w / 2 - 0.059, 0, 0.849, Math.PI / 2)
    solid(w / 2 - 0.331, 0.849, 0.545, 0.831)
  }
}

export function washroom(
  parent: Masonry,
  m: Finish,
  block: Block,
  x: number,
  z: number,
  w: number,
  d: number,
  s: number,
  usage: string,
  code = '',
) {
  const a = new Masonry(),
    W = w / 2,
    back = d - 0.063
  const { plain, metal, tile } = m
  const solid: Block = (u, v, width, depth) => {
    const X = x + s * u,
      Z = z + s * (v - d / 2)
    block(X, Z, width, depth)
    if (Math.min(width, depth) > 0.18) m.shadow(X, Z, width * 0.65, depth * 0.65)
  }
  const finish = () => parent.append(a, x, 0, z - (s * d) / 2, s === 1 ? 0 : Math.PI)
  if (usage === '030L') {
    feedingRoom(a, m, solid, w, d, code)
    finish()
    return
  }
  // Wainscot and a narrow tile liner wrap three walls. The hall-facing
  // wall stays clear of the door, latch, frame and any adjacent sidelights.
  const trim = usage === '030M' ? 0x5f8b83 : code === 'ESJ' ? 0x5b8380 : code === 'MCK' ? 0x8e7154 : 0x616d79
  for (const q of [-1, 1]) {
    a.box(tile, 0xf2efe8, q * (W - 0.022), 0.828, d / 2, 0.039, 1.656, d - 0.064, 0.616)
    a.box(plain, trim, q * (W - 0.025), 1.62, d / 2, 0.045, 0.061, d - 0.066)
    a.box(plain, 0x747774, q * (W - 0.024), 0.068, d / 2, 0.046, 0.125, d - 0.054)
  }
  a.box(tile, 0xf2efe8, 0, 0.828, d - 0.024, w - 0.063, 1.656, 0.042, 0.616)
  a.box(plain, trim, 0, 1.62, d - 0.029, w - 0.087, 0.061, 0.047)
  a.box(plain, 0x747774, 0, 0.068, d - 0.026, w - 0.089, 0.125, 0.046)
  const family = usage === '030M'
  const banked = usage === '030I' || usage === '030J'
  const multi = banked && w >= 2.75 && d >= 3.62
  const across = banked && w >= 4.12 && d >= 2.62 && d < 3.62
  const rightSink = w >= 2.13,
    compact = w < 2.46
  const sinks = across ? 2 : multi ? Math.max(1, Math.min(3, Math.floor((d - 2.22) / 0.824))) : 1
  const length = Math.min(sinks * 0.871, w * 0.405 * sinks, Math.max(0.634, d - (multi ? 2.04 : 0.67)))
  const counter = new Masonry()
  basin(counter, m, length, sinks, compact)
  const inset = compact ? 0.385 : 0.527
  if (rightSink) {
    const v = Math.min(0.38 + length * 0.5, d * 0.5)
    a.append(counter, W - 0.055, 0, v, Math.PI / 2)
    solid(W - 0.055 - inset * 0.5, v, inset, length)
  } else {
    const u = W - 0.068 - length * 0.5
    a.append(counter, u, 0, back, 0)
    solid(u, back - inset * 0.5, length, inset)
  }
  const short = d < 1.98
  if (!multi && !across) {
    const span = Math.min(1.41, w * (rightSink ? 0.57 : 0.51), d < 1.78 ? w - 1.083 : Infinity),
      u = -W + 0.065 + span * 0.5
    const fixture = new Masonry()
    toilet(fixture, m, short)
    rails(fixture, m, span)
    a.append(fixture, u, 0, back, 0)
    solid(u, back - (short ? 0.273 : 0.341), 0.406, short ? 0.546 : 0.682)
    a.box(metal, steel, -W + 0.115, 0.627, back - 0.682, 0.128, 0.243, 0.248)
    a.box(plain, ink, -W + 0.184, 0.579, back - 0.682, 0.014, 0.049, 0.182)
    if (family) {
      // Folded changing shelf, recessed hand pull, hinge and liner pocket.
      round(a, plain, 0xe8dfcb, -W + 0.115, 1.189, 0.71, 0.135, 0.605, 0.927, 0.056)
      a.box(plain, 0x595f60, -W + 0.185, 1.379, 0.71, 0.013, 0.051, 0.235)
      a.rod(metal, steel, [-W + 0.177, 0.907, 0.331], [-W + 0.177, 0.907, 1.089], 0.029, 7)
      a.box(plain, pearl, -W + 0.19, 1.154, 0.961, 0.016, 0.185, 0.192)
      solid(-W + 0.122, 0.71, 0.163, 0.94)
    }
  } else if (across) {
    // A wide, shallow room can keep its central aisle by rotating the
    // entire stall bank onto the side wall, opposite the basins.
    const bank = new Masonry()
    partitions(bank, (u, v, width, depth) => solid(W - v, d / 2 + 0.119 + u, depth, width), d - 0.238, w)
    a.append(bank, W, 0, d / 2 + 0.119, -Math.PI / 2)
  } else partitions(a, solid, w, d)
  function partitions(a: Masonry, solid: Block, w: number, d: number) {
    const W = w / 2,
      back = d - 0.063
    // A deeper end stall, ordinary stalls and optional open urinal bays
    // share a plumbing wall. The end gate stands open against its divider.
    const men = usage === '030I',
      urinals = men ? (w >= 4.98 ? 2 : 1) : 0
    const inner = w - 0.14,
      bank = inner - 0.784 * urinals
    const count = Math.max(1, Math.min(6, 1 + Math.floor((bank - 1.228) / 0.921)))
    const end = count === 1 ? bank : Math.min(1.548, bank - 0.905 * (count - 1))
    let start = -W + 0.07
    for (let i = 0; i < count; i++) {
      const pitch = i === 0 ? end : (bank - end) / (count - 1),
        u = start + pitch * 0.5
      const projection = i === 0 ? Math.min(1.719, d / 2 - 0.398) : 1.337
      const front = back - projection
      const wc = new Masonry()
      toilet(wc, m)
      if (i === 0) rails(wc, m, pitch)
      a.append(wc, u, 0, back, 0)
      solid(u, back - 0.346, 0.408, 0.692)
      const boundary = start + pitch
      a.box(plain, trim, boundary, 1.011, back - projection * 0.5, 0.037, 1.612, projection)
      solid(boundary, back - projection * 0.5, 0.047, projection)
      for (const t of [-1, 1]) {
        const post = u + t * (pitch * 0.5 - 0.042)
        a.box(plain, trim, post, 1.057, front, 0.082, 1.925, 0.088)
        a.box(metal, steel, post, 0.077, front, 0.092, 0.154, 0.099)
        if (i === 0) solid(post, front, 0.088, 0.099)
      }
      a.box(metal, steel, u, 2.014, front, pitch, 0.064, 0.061)
      const leaf = Math.min(0.82, pitch - 0.186)
      if (i === 0) {
        const hinge = start + 0.104
        a.box(plain, trim, hinge, 1.006, front + leaf / 2, 0.038, 1.576, leaf)
        solid(hinge, front + leaf / 2, 0.041, leaf)
        a.box(metal, steel, hinge + 0.039, 1.064, front + leaf - 0.058, 0.047, 0.086, 0.097)
      } else {
        a.box(plain, trim, u, 1.009, front, pitch - 0.182, 1.573, 0.038)
        a.box(metal, steel, u + pitch * 0.5 - 0.152, 1.046, front - 0.046, 0.077, 0.082, 0.062)
        solid(u, front, pitch, 0.109)
      }
      start = boundary
    }
    for (let j = 0; j < urinals; j++) {
      const u = start + 0.392 + j * 0.784
      const fixture = new Masonry()
      trough(fixture, m, 0.784)
      a.append(fixture, u, 0, back, 0)
      solid(u, back - 0.245, 0.783, 0.49)
    }
  }
  if (!across && !family && w > 2.21 && d > 2.05) {
    const v = Math.min(0.62, d * 0.29)
    a.box(metal, steel, -W + 0.115, 1.168, v, 0.139, 0.471, 0.303)
    a.box(plain, ink, -W + 0.193, 1.027, v, 0.019, 0.073, 0.229)
    a.box(plain, pearl, -W + 0.199, 0.962, v, 0.011, 0.097, 0.19)
    a.box(metal, 0x686e70, -W + 0.207, 0.298, v, 0.289, 0.592, 0.392)
    a.box(plain, ink, -W + 0.207, 0.596, v, 0.276, 0.009, 0.366)
    solid(-W + 0.207, v, 0.293, 0.397)
  }
  if (d > 3.2) {
    const v = d / 2 - 0.255
    a.box(metal, 0x979992, 0, 0.009, v, 0.144, 0.011, 0.144)
    for (let i = -3; i <= 3; i++) a.box(plain, ink, 0, 0.016, v + i * 0.018, 0.104, 0.004, 0.006)
  }
  finish()
}
