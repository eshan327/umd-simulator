import * as T from 'three'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'
import type { TeachingRoom } from './teachingRooms'
import type { teachingFit } from './teachingFit'
import { studioFloor } from './teachingDetails'
import { teachingGroups } from './teachingGroups'

type Tier = { x: number; z: number; w: number; d: number; h: number }
type Finish = ReturnType<typeof interiorMaterials>
type Barrier = (x: number, z: number, w: number, d: number) => void

// The same floor can carry several finishes. These are tint estimates from
// the numbered layouts indexed in docs/room-photos.md, before the tile grain.
const floorColors: Record<string, number> = {
  'JMZ 2123': 0x94a5b0,
  'KEY 0102': 0xd2c3a7,
  'KEY 0117': 0xded7c4,
  'KEY 0123': 0xc79c54,
  'KEY 0126': 0xc6ae8e,
  'SKN 1115': 0xd2cfc0,
  'SYM 0215': 0xa7abaa,
  'WDS 1131': 0xc19a5c,
  'HJP 2242': 0x4b4c50,
}

// Local +Z is the front of the chair. Build only one set of molded shells,
// writing tablets and tubular frames per room and instance the whole unit.
function chairModel(m: Finish, style: TeachingRoom['style'], code: string, color: number, seed: number) {
  const b = new Masonry(),
    p = m.plain
  const arm = style !== 'table' && style !== 'fixedTable'
  const eye = (style === 'eyeTablet' && code !== 'MMH') || style === 'fixedTable' || style === 'table'
  const fixed = style === 'tieredTablet' || (style === 'fixedTablet' && code !== 'JMZ')
  const steel = eye || (code === 'KEY' && seed !== 123) || fixed ? 0x383a3a : 0xa9aaab
  const rod = (a: [number, number, number], c: [number, number, number], r = 0.014) =>
    b.rod(p, steel, a, c, r, 7)
  for (const k of [-1, 1]) {
    const u = 0.197 * k
    if (!fixed && !eye) {
      rod([u, 0.43, -0.134], [u * 1.1, 0.037, -0.241])
      rod([u, 0.434, 0.149], [u * 1.1, 0.036, 0.206])
      if (
        code === 'JMZ' ||
        code === 'SYM' ||
        code === 'WDS' ||
        (code === 'TYD' && seed === 111) ||
        code === 'KEY'
      )
        rod([u * 1.1, 0.034, -0.241], [u * 1.1, 0.034, 0.209])
      else for (const z of [-0.241, 0.206]) b.box(p, 0x23262a, u * 1.1, 0.026, z, 0.041, 0.042, 0.042)
    }
    rod([u, 0.425, 0.038], [u, 0.571, -0.204])
    rod([u, 0.571, -0.204], [u, 0.794, -0.262])
  }
  if (fixed || eye) {
    rod([0, 0, 0], [0, 0.425, 0], 0.059)
    if (eye && arm) {
      b.rod(p, 0x585b5a, [0, 0.12, 0], [0, 0.149, 0], 0.24, 16)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        rod(
          [0.231 * Math.cos(a), 0.149, 0.231 * Math.sin(a)],
          [0.231 * Math.cos(a), 0.23, 0.231 * Math.sin(a)],
          0.009,
        )
      }
      b.geometry(
        p,
        0x595b5a,
        new T.TorusGeometry(0.231, 0.014, 5, 18).rotateX(Math.PI / 2).translate(0, 0.23, 0),
      )
    }
    if (eye)
      for (let j = 0; j < 5; j++) {
        const u = 0.248 * Math.cos(j * Math.PI * 0.4),
          v = 0.248 * Math.sin(j * Math.PI * 0.4)
        rod([0, 0.134, 0], [u, 0.075, v], 0.025)
        b.box(p, 0x292a2b, u, 0.045, v, 0.076, 0.079, 0.056)
      }
    else b.box(p, steel, 0, 0.026, 0, 0.287, 0.048, 0.269)
  }
  // A curved open back and a rolled leading edge, with a narrow finger grip.
  for (let k = 0; k < 6; k++) {
    const u = (k - 2.5) * 0.075
    const part = new Masonry()
    part.box(p, color, 0, 0.72, 0, 0.079, 0.272, 0.037)
    part.box(p, color, 0, 0.59, 0.02, 0.079, 0.078, 0.034)
    if (k < 2 || k >= 4) part.box(p, color, 0, 0.873, -0.003, 0.079, 0.039, 0.039)
    part.box(p, color, 0, 0.907, -0.005, 0.079, 0.046, 0.043)
    b.append(part, u, -u * u * 0.54, -0.255 + u * u * 0.97, -u * 1.84)
  }
  b.box(p, color, 0, 0.455, 0.012, 0.439, 0.061, 0.381)
  if (style === 'tieredTablet') {
    b.box(p, 0x7f3141, 0, 0.484, 0.031, 0.425, 0.066, 0.407)
    for (const k of [-1, 1]) {
      b.box(p, 0xa3774d, k * 0.244, 0.361, -0.046, 0.04, 0.583, 0.345)
      b.box(p, 0x323435, k * 0.244, 0.66, -0.026, 0.058, 0.034, 0.385)
    }
  }
  b.rod(p, color, [-0.213, 0.455, 0.196], [0.213, 0.455, 0.196], 0.034, 9)
  for (const k of [-1, 1]) b.rod(p, color, [k * 0.211, 0.476, -0.181], [k * 0.211, 0.464, 0.171], 0.025, 7)
  if (arm) {
    rod([-0.196, 0.421, -0.083], [-0.245, 0.688, 0.034], 0.018)
    rod([-0.245, 0.688, 0.034], [-0.199, 0.711, 0.359], 0.016)
    b.box(
      p,
      eye && code === 'JMZ' ? 0xe6e4df : fixed ? 0xbca07b : 0xe3c997,
      -0.107,
      0.74,
      0.287,
      0.337,
      0.026,
      0.313,
    )
    b.box(
      p,
      eye && code === 'JMZ' ? 0xe6e4df : fixed ? 0xbca07b : 0xe3c997,
      -0.228,
      0.74,
      0.044,
      0.095,
      0.026,
      0.178,
    )
  }
  const group = new T.Group()
  b.finish(group, 'Furniture')
  return (group.children[0] as T.Mesh).geometry
}

export function classroom(
  scene: T.Scene,
  b: Masonry,
  m: Finish,
  seats: IndoorSeat[],
  block: Barrier,
  tiers: Tier[],
  x: number,
  s: number,
  w: number,
  depth: number,
  cross: number,
  h: number,
  code: string,
  room: TeachingRoom,
  fit: ReturnType<typeof teachingFit>,
  corridorSide = -Math.sign(x),
) {
  const { number, style, capacity } = room
  const { plain, metal, wood, rug, tile, shadow } = m
  const seed = Number(number.replace('B', ''))
  const z = (t: number) => s * (cross + t)
  const dark = 0x292c30,
    chrome = 0xa2a4a3
  const esj = code === 'ESJ',
    key = code === 'KEY',
    jimenez = code === 'JMZ',
    skinner = code === 'SKN',
    tyd = code === 'TYD'
  const group = style === 'round' || style === 'media' || style === 'eyeTable'
  const table = style === 'fixedTable' || style === 'table'
  const tiered = style === 'tieredTablet'
  const eye = style === 'eyeTablet'
  const tlf = code === 'TLF',
    hm = code === 'MMH' && seed === 1304
  const carpet =
    esj ||
    group ||
    (eye && !hm && !tyd && seed !== 2207) ||
    tiered ||
    code === 'HJP' ||
    (tlf && seed < 1000) ||
    (tyd && (seed === 1101 || seed === 1102))
  const upperJimenez = jimenez && seed >= 2120 && seed <= 2125
  const floorTint =
    floorColors[code + ' ' + number] ??
    (carpet
      ? esj
        ? 0x757771
        : 0x636366
      : key
        ? 0xc09966
        : skinner || upperJimenez
          ? 0xaaaead
          : tyd
            ? 0xd3d0c4
            : 0xc9bba2)
  if (esj && (style === 'round' || style === 'media')) studioFloor(b, m, w, depth, cross, x, s)
  else
    b.box(
      carpet ? rug : tile,
      floorTint,
      x,
      0.002,
      z(depth / 2),
      w - 0.21,
      0.008,
      depth - 0.204,
      carpet ? 1.81 : key ? 1.83 : 1.22,
    )

  // The full model wing can extend considerably farther than the seating area.
  // Preserve the daylight alcove beyond the teaching partition in those bays.
  if (key && (seed === 102 || seed === 123)) {
    for (const k of [-1, 1]) {
      b.box(tile, 0x723d34, x + k * (w / 2 - 0.378), 0.007, z(depth / 2), 0.229, 0.004, depth - 0.521, 0.915)
      b.box(tile, 0x723d34, x, 0.007, z(depth / 2 + k * (depth / 2 - 0.376)), w - 0.984, 0.004, 0.229, 0.915)
    }
  }
  if (hm) {
    const unit = 0.623
    for (let j = 0; j < Math.floor((depth - 0.29) / unit); j++) {
      for (let k = j % 2; k < Math.floor((w - 0.29) / unit); k += 2) {
        b.box(
          tile,
          0x9e9178,
          x - w / 2 + 0.164 + unit * (k + 0.5),
          0.007,
          z(0.171 + unit * (j + 0.5)),
          unit - 0.004,
          0.002,
          unit - 0.004,
          1.246,
        )
      }
    }
  }
  const { rows, step, first, pitch } = fit

  const front = depth - (fit.across ? 0.202 : 0.317)
  const boarding = Math.min(
    w - (fit.across ? 1.35 : 2.16),
    esj ? 7.48 : skinner || (tyd && seed >= 1100) ? 6.48 : 5.186,
  )
  const end = fit.across ? w - 0.254 : Math.min(w - 1.27, boarding + 0.374)
  const esjColors: Record<string, number> = {
    '0215': 0x187e81,
    '1215': 0xa33237,
    '1309': 0xadbf34,
    '2309': 0xb1be46,
    '2212': 0x444947,
    B0320: 0x8a3543,
    B0322: 0x27777f,
    B0324: 0x27777f,
  }
  const wallTint = esj
    ? (esjColors[number] ?? 0xf0efeb)
    : tyd
      ? seed === 102 || seed === 2106
        ? 0xacbcc2
        : 0xb5b8b6
      : jimenez && seed === 3122
        ? 0x969fa1
        : 0xe6e1d4
  b.box(plain, wallTint, x, h / 2, z(front), end, h, 0.133)
  block(x, z(front), end, 0.178)
  b.box(metal, 0x484749, x, 0.069, z(front - 0.081), end, 0.138, 0.026)
  const board = Math.min(end - 0.182, boarding)
  const chalk =
    skinner ||
    code === 'SYM' ||
    (tlf && seed >= 1000) ||
    upperJimenez ||
    (jimenez && seed === 3120) ||
    (key && seed === 102)
  const modern = group || esj || eye
  const panelCount =
    (jimenez && [103, 120, 125, 1103, 1120, 2120, 2123, 3120, 3203].includes(seed)) ||
    (code === 'WDS' && seed === 1127)
      ? 1
      : (skinner && seed !== 104) || (code === 'SYM' && seed === 215) || (tlf && seed >= 1000)
        ? 1
        : modern
          ? 3
          : 2
  b.box(metal, chrome, x, 1.546, z(front - 0.104), board, 1.291, 0.059)
  for (let i = 0; i < panelCount; i++) {
    const u = x + board * ((i + 0.5) / panelCount - 0.5)
    b.box(
      plain,
      chalk ? (code === 'SYM' || seed === 3120 ? 0x3a554b : 0x373c3a) : 0xecf0eb,
      u,
      1.546,
      z(front - 0.138),
      board / panelCount - 0.032,
      1.23,
      0.032,
    )
  }
  b.box(metal, chrome, x, 0.919, z(front - 0.184), board, 0.045, 0.116)
  for (let i = 0; i < 4; i++)
    b.box(
      plain,
      chalk ? 0xccd2cb : [0x3b466d, 0x7d352a, 0x272725, 0x343639][i],
      x + board * (0.163 + 0.076 * i),
      0.952,
      z(front - 0.183),
      0.106,
      0.019,
      0.02,
    )
  b.box(plain, dark, x - board * 0.377, 0.97, z(front - 0.182), 0.162, 0.058, 0.068)
  if (esj && number === '1215') b.box(metal, 0x50585b, x, 0.811, z(front - 0.103), end - 0.049, 0.121, 0.067)
  // The surfaces and accessories here follow individual photographs, with
  // local coordinates so the same detail works in either wing.
  const sideWall = x + corridorSide * (w * 0.5 - 0.151)
  // In a transverse classroom the doorway lies along this wall. Start the
  // lining beyond its casing and keep the exterior wall clear of trim.
  const trimStart = fit.across ? 2.86 : 0.102
  const trimLength = depth - 0.102 - trimStart
  const trimCenter = z(trimStart + trimLength / 2)
  if (jimenez && seed === 120) {
    const over = z(depth * 0.712)
    b.box(plain, 0xd7d3c6, x, h - 0.185, over, w - 0.221, 0.372, 0.435)
    b.box(plain, 0xe7e3d9, x, h - 0.381, over, w - 0.218, 0.026, 0.46)
  }
  if (esj) {
    for (let j = -2; j <= 2; j++) {
      const u = x + (j * (w - 2.14)) / 5
      b.box(plain, 0xbabcb9, u, h - 0.117, z(depth / 2), 0.167, 0.178, depth - 1.005)
      b.box(m.lamp, 0xf8fbff, u, h - 0.207, z(depth / 2), 0.118, 0.015, depth - 1.034)
    }
    if (number === '2212') b.box(plain, 0x228385, x, h - 0.447, z(0.143), w - 0.291, 0.873, 0.033)
    else if (esjColors[number])
      b.box(plain, wallTint, sideWall, h - 0.813, z(depth / 2), 0.025, 1.559, depth - 0.272)
  }
  if ((key && (seed === 119 || seed === 121)) || (skinner && seed === 104)) {
    const color = skinner ? 0xf2f1e9 : 0x986b47
    b.box(skinner ? plain : wood, color, sideWall, 0.983, trimCenter, 0.068, 0.085, trimLength)
  }
  if (code === 'WDS' && seed === 1131) {
    // Stepped white crown in the room with the broad drop screen.
    for (const [offset, height, projection] of [
      [0.06, 0.12, 0.205],
      [0.151, 0.063, 0.134],
    ]) {
      b.box(plain, 0xf9f7ed, sideWall, h - offset, trimCenter, projection, height, trimLength)
      b.box(plain, 0xf9f7ed, x, h - offset, z(front - 0.073), end, height, projection)
    }
  }
  if (code === 'WDS' || hm) {
    const height = hm ? 2.415 : 1.081
    b.box(wood, hm ? 0xb28e6b : 0x926241, sideWall, height, trimCenter, 0.114, 0.099, trimLength)
    if (hm)
      for (let j = 0; j < 7; j++) {
        b.box(metal, 0x7c776e, sideWall, 2.86, z(((j + 0.5) * depth) / 7), 0.038, 0.641, depth / 7 - 0.214)
        b.box(
          plain,
          0xbcbeb8,
          sideWall + Math.sign(x) * 0.03,
          2.86,
          z(((j + 0.5) * depth) / 7),
          0.025,
          0.555,
          depth / 7 - 0.3,
        )
      }
  }
  if (tlf || code === 'SYM' || code === 'WDS' || jimenez || (key && seed === 121)) {
    // Painted CMU joints on the interior side wall.
    b.box(m.blockwork, 0xf4f0e4, sideWall, h / 2, trimCenter, 0.022, h - 0.01, trimLength, 1.632)
    b.box(metal, 0x544e47, sideWall - corridorSide * 0.02, 0.06, trimCenter, 0.022, 0.12, trimLength)
    if (jimenez && (seed === 2206 || seed === 2207)) {
      const length = Math.min(trimLength - 0.45, 3.36)
      b.box(metal, chrome, sideWall, 1.561, trimCenter, 0.073, 1.262, length)
      b.box(plain, 0xeceeea, sideWall - corridorSide * 0.044, 1.561, trimCenter, 0.024, 1.21, length - 0.055)
      b.box(metal, chrome, sideWall - corridorSide * 0.08, 0.936, trimCenter, 0.117, 0.041, length)
    }
    if (jimenez && seed === 2125) {
      b.box(metal, chrome, sideWall, 1.569, z(depth * 0.61), 0.067, 1.291, 3.518)
      b.box(plain, 0x3a554b, sideWall + Math.sign(x) * 0.042, 1.569, z(depth * 0.61), 0.019, 1.238, 3.466)
    }
  }
  if (tlf && seed === 110) {
    // Grille on the high painted masonry wall, with exposed surface conduit.
    const u = sideWall + Math.sign(x) * 0.043,
      v = z(depth * 0.516),
      y = Math.min(2.366, h - 0.681)
    b.rod(metal, 0xb5aea0, [u - 0.025, y, v], [u + 0.025, y, v], 0.347, 32)
    for (let j = -5; j <= 5; j++)
      b.box(
        plain,
        0x777566,
        u + 0.028 * Math.sign(x),
        y + 0.056 * j,
        v,
        0.016,
        0.021,
        2 * Math.sqrt(0.32 * 0.32 - (0.056 * j) ** 2),
      )
    b.rod(plain, 0xd2cabe, [u, h - 0.309, z(0.168)], [u, h - 0.309, z(depth - 0.15)], 0.037, 8)
    b.rod(plain, 0xbfb9ab, [u, h - 0.309, v], [u, y + 0.338, v], 0.019, 8)
  }
  // Digital clocks visible in the three Jiménez room photos in docs/room-photos.md.
  if (jimenez && [1226, 2207, 3203].includes(seed)) {
    const u = x + corridorSide * Math.min(2.17, w / 2 - 0.579)
    b.box(plain, 0x1b2120, u, 2.219, z(0.159), 0.491, 0.194, 0.107)
    m.sign('clock', u, 2.219, z(0.215), 0.437, 0.15, s === 1 ? 0 : Math.PI)
  }
  if (jimenez && [122, 2123].includes(seed)) {
    for (const d of [0.352, 0.474]) {
      const u = sideWall - 0.057 * corridorSide
      const v = z(fit.across ? front - d : d)
      b.rod(plain, 0xd3c9b9, [u, 0, v], [u, h, v], 0.039, 8)
      for (const y of [0.12, h - 0.32]) b.rod(metal, chrome, [u, y, v], [u, y + 0.057, v], 0.053, 8)
    }
  }
  if (code === 'WDS' && seed === 1127) {
    const u = x - w * 0.333
    b.box(plain, 0xdfdace, u, 0.894, z(depth - 0.245), 0.665, 0.367, 0.403)
    for (let j = 0; j < 11; j++)
      b.box(metal, 0x635f56, u - 0.051, 0.78 + j * 0.023, z(depth - 0.45), 0.482, 0.01, 0.012)
    for (const y of [0.843, 0.952])
      b.rod(metal, 0xa79b87, [u + 0.249, y, z(depth - 0.446)], [u + 0.249, y, z(depth - 0.468)], 0.036, 10)
  }
  if (tiered) {
    const u = x + 1.394,
      v = z(front - 0.469)
    b.box(metal, chrome, u, 1.374, v, 2.118, 1.22, 0.058)
    b.box(plain, 0x304d42, u, 1.374, v - s * 0.044, 2.053, 1.152, 0.04)
    for (const a of [-1, 1]) {
      b.box(metal, chrome, u + a * 0.956, 0.42, v, 0.037, 0.806, 0.053)
      b.box(metal, chrome, u + a * 0.956, 0.055, v, 0.075, 0.076, 0.522)
      const rail = x + a * (w * 0.5 - 0.327)
      for (let j = 0; j < rows; j++) {
        const y = (rows - 1 - j) * 0.101,
          t = first + j * pitch
        b.box(metal, 0x5f5b55, rail, y + 0.427, z(t), 0.042, 0.87, 0.039)
        if (j) b.rod(metal, 0x817e78, [rail, y + 0.874, z(t)], [rail, y + 0.975, z(t - pitch)], 0.028, 9)
      }
    }
    block(u, v, 2.118, 0.566)
  }
  if (!esj) {
    const u =
      key && seed !== 121
        ? x - 0.243 * board
        : x + (jimenez && [118, 1122, 2122].includes(seed) ? -0.18 * board : 0)
    const drop =
      (key && [100, 116, 119, 120, 123].includes(seed)) ||
      (code === 'WDS' && (seed === 104 || seed === 1131)) ||
      code === 'HJP'
        ? 1.51
        : 0.148
    const wide = (code === 'WDS' && seed === 1131) || (key && seed === 100) || (jimenez && seed === 118)
    const span = wide ? Math.min(3.22, w - 2 * Math.abs(u - x) - 0.57) : 2.348
    b.box(metal, 0xa3a198, u, 2.466, z(front - 0.216), span + 0.12, 0.133, 0.137)
    b.box(plain, 0xebe9e1, u, 2.404 - drop / 2, z(front - 0.216), span, drop, 0.016)
    b.box(metal, 0x292c2c, u, 2.41 - drop, z(front - 0.216), span + 0.015, 0.028, 0.042)
    if (key && seed === 120)
      for (const side of [-1, 1])
        b.box(
          plain,
          dark,
          u + side * (span / 2 - 0.025),
          2.404 - drop / 2,
          z(front - 0.216),
          0.051,
          drop,
          0.022,
        )
    const v = z(front - (jimenez && seed === 1103 ? 0.968 : Math.min(4.7, depth * 0.45)))
    const pole = key && seed === 125 ? 0.865 : 0.46
    const y = h - pole - 0.033
    b.box(metal, 0x797d7a, u, h - pole / 2, v, 0.062, pole, 0.062)
    b.box(plain, 0xdbdcd7, u, y, v, 0.405, 0.127, 0.32)
    b.rod(metal, dark, [u + 0.1, y, v + s * 0.143], [u + 0.1, y, v + s * 0.182], 0.045, 9)
    for (let l = 0; l < 7; l++)
      b.box(plain, 0x929391, u - 0.151 + l * 0.021, y, v - s * 0.163, 0.012, 0.063, 0.01)
    if (code === 'HJP' && number === '2217')
      for (const k of [-1, 1]) {
        const a = x + k * w * 0.316
        b.box(metal, chrome, a, h - 0.267, z(depth * 0.37), 0.039, 0.526, 0.039)
        b.box(plain, 0xd9d9d1, a, h - 0.56, z(depth * 0.37), 0.423, 0.141, 0.283)
        b.box(metal, dark, a, h - 0.56, z(depth * 0.37 + 0.138), 0.071, 0.069, 0.064)
      }
  } else if (style === 'eyeTablet') {
    b.box(metal, 0x83807b, x, 2.726, z(front - 0.194), 3.21, 0.179, 0.133)
    if (seed === 322) {
      b.box(plain, 0xeceee7, x, 1.83, z(front - 0.208), 3.1, 1.628, 0.028)
      b.box(metal, dark, x, 1.017, z(front - 0.21), 3.13, 0.032, 0.04)
    }
  } else if (style === 'media' || number === '1309') {
    for (const side of [-1, 1]) {
      const u = x + side * (number === '1309' ? 2.895 : board * 0.252)
      b.box(metal, 0x1f2021, u, 2.882, z(front - 0.126), 1.898, 1.11, 0.071)
      b.box(plain, 0x283039, u, 2.882, z(front - 0.173), 1.866, 1.063, 0.026)
    }
  }
  if (style !== 'round') {
    const u = x + (seed % 2 ? -1 : 1) * Math.min(w * 0.282, 2.957)
    const d = z(front - (group ? 0.73 : 1.02))
    // Auxiliary demonstration desks and instructor chairs visible in the
    // Jiménez, Skinner and Key room photographs. Keep the center open.
    const red = jimenez && [120, 1120, 1215].includes(seed)
    if (
      (red ||
        (jimenez && [1103, 1117, 1124, 2120, 2122].includes(seed)) ||
        (key && [103, 124, 126].includes(seed)) ||
        (skinner && seed === 1112)) &&
      w > 4.974
    ) {
      const q = 2 * x - u,
        v = z(front - 0.927)
      b.box(plain, 0x817972, q, 0.714, v, 1.139, 0.035, 0.524)
      b.box(plain, 0xe7dece, q, 0.743, v, 1.154, 0.031, 0.531)
      for (const k of [-1, 1]) {
        b.box(metal, chrome, q + k * 0.459, 0.363, v, 0.048, 0.719, 0.061)
        b.box(metal, dark, q + k * 0.459, 0.045, v, 0.074, 0.061, 0.454)
      }
      b.box(plain, 0x454d52, q, 0.782, v, 0.338, 0.037, 0.217)
      b.box(plain, 0xe7e4d1, q, 0.804, v, 0.311, 0.009, 0.19)
      if (red) {
        const p = z(front - 0.493)
        b.box(rug, 0xad2728, q, 0.473, p, 0.455, 0.083, 0.434)
        b.box(rug, 0xa42d31, q, 0.847, p + s * 0.179, 0.456, 0.439, 0.074)
        for (const k of [-1, 1]) {
          b.box(metal, dark, q + k * 0.164, 0.584, p + s * 0.176, 0.037, 0.376, 0.052)
        }
        b.box(metal, chrome, q, 0.078, p, 0.551, 0.045, 0.053)
        b.box(metal, chrome, q, 0.246, p, 0.076, 0.381, 0.076)
        b.box(metal, chrome, q, 0.078, p, 0.052, 0.045, 0.542)
      }
      shadow(q, v, 1.151, 0.53)
      block(q, v, 1.158, 0.541)
    }
    const black = (jimenez && seed === 1224) || (key && seed === 124)
    const stain = black ? dark : jimenez ? 0xe3e0d9 : esj ? 0xb4977b : 0x936642
    b.box(jimenez || black ? plain : wood, stain, u, 0.549, d, 0.766, 0.929, 0.568)
    b.box(plain, 0x343739, u, 1.037, d, 0.894, 0.054, 0.631)
    b.box(metal, dark, u, 1.179, d, 0.072, 0.272, 0.06)
    b.box(plain, dark, u, 1.332, d, 0.501, 0.293, 0.055)
    b.box(plain, 0x727576, u, 1.296, d - s * 0.035, 0.155, 0.028, 0.015)
    for (const side of [-1, 1]) {
      b.box(metal, dark, u + side * 0.31, 0.052, d, 0.061, 0.101, 0.48)
      b.box(plain, 0x655f58, u + side * 0.351, 0.582, d - s * 0.29, 0.009, 0.82, 0.017)
    }
    // Gooseneck, document surface and inset rack. Keep the far side
    // legible from the first bank even with the projector off.
    const mic = u + 0.317
    b.rod(metal, dark, [mic, 1.063, d], [mic, 1.316, d + s * 0.087], 0.009, 6)
    b.rod(metal, dark, [mic, 1.316, d + s * 0.087], [mic - 0.048, 1.375, d + s * 0.165], 0.009, 6)
    b.rod(plain, 0x252526, [mic - 0.048, 1.375, d + s * 0.165], [mic - 0.064, 1.393, d + s * 0.198], 0.019, 8)
    b.box(plain, 0xdad9ce, u - 0.147, 1.069, d + s * 0.172, 0.269, 0.009, 0.181)
    b.box(metal, 0x393e3e, u, 0.725, d - s * 0.29, 0.454, 0.241, 0.016)
    for (let k = 0; k < 4; k++) {
      b.box(metal, 0x202225, u, 0.647 + k * 0.054, d - s * 0.301, 0.433, 0.031, 0.008)
      b.box(
        plain,
        k === 2 ? 0x9bd8a9 : 0x74706c,
        u + 0.162,
        0.653 + k * 0.054,
        d - s * 0.308,
        0.017,
        0.011,
        0.006,
      )
    }
    shadow(u, d, 0.747, 0.561)
    block(u, d, 0.896, 0.651)
  }
  if (style === 'round' || style === 'media' || style === 'eyeTable') {
    teachingGroups(b, m, seats, block, x, s, w, depth, cross, h, code, number, capacity, style, scene)
    return
  }

  const color = hm
    ? 0x313235
    : eye
      ? 0x323537
      : tiered
        ? 0x575659
        : key
          ? seed === 117
            ? 0x783344
            : 0x3d3c36
          : skinner
            ? 0x393c3f
            : jimenez
              ? 0x292b2b
              : table
                ? 0x37383a
                : 0x373736
  const mesh = new T.InstancedMesh(chairModel(m, style, code, color, seed), plain, capacity)
  mesh.name = code + ' ' + number + ' · seating'
  scene.add(mesh)
  let i = 0
  function tier(a: number, t: number, lift: number) {
    const v = z((a + t) / 2)
    tiers.push({ x, z: v, w: w - 0.2, d: t - a, h: lift })
    b.box(rug, 0x535356, x, lift / 2, v, w - 0.215, lift, t - a, 2.01)
    b.box(metal, 0x998467, x, lift - 0.014, z(t), w - 0.216, 0.028, 0.044)
  }
  const rise = 0.101
  if (tiered) {
    const count = rows - 1,
      run = (first - 0.771) / count
    for (let j = 0; j < count; j++) tier(0.173 + j * run, 0.173 + (j + 1) * run, (j + 1) * rise)
  }
  for (let j = 0; j < rows; j++) {
    const total = Math.floor(capacity / rows) + Number(j < capacity % rows)
    const t = first + j * pitch,
      lift = tiered ? (rows - 1 - j) * rise : 0
    if (lift) tier(j ? t - pitch / 2 : first - 0.598, t + pitch / 2, lift)
    for (const side of [-1, 1]) {
      const n = Math.floor(total / 2) + Number(total % 2 === 1 && side === (j % 2 ? 1 : -1))
      const margin = 0.596,
        span = n * step,
        mid = x + side * (margin + span / 2)
      const length = table ? 1.056 : 0.711
      block(mid, z(t + (table ? 0.228 : 0.064)), span, length)
      if (!lift) shadow(mid, z(t + 0.056), span * 0.72, 0.633)
      for (let k = 0; k < n; k++) {
        const u = x + side * (margin + (k + 0.5) * step)
        const swing = table || tiered ? 0 : Math.sin(i * 17 + seed) * 0.105
        const angle = (s === 1 ? 0 : Math.PI) + swing - (eye ? 0.39 : 0) * s * side
        const v = z(t + swing * 0.31)
        mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(angle).setPosition(u, lift, v))
        mesh.setColorAt(i++, new T.Color().setScalar(0.92 + 0.074 * Math.cos(seed + i * 11)))
        const rowSpace = pitch - length
        const behind = !tiered && (!j || rowSpace >= 0.537)
        const standX = behind ? u : x + side * 0.17
        const standZ = behind ? z(t + (j ? (table ? 0.228 : 0.064) - pitch * 0.5 : -0.668)) : z(t)
        if (behind || k === 0) {
          seats.push({
            x: u,
            z: v,
            y: 0.496 + lift,
            yaw: angle + Math.PI,
            standX,
            standZ,
            approach: behind
              ? [
                  { x, z: standZ },
                  { x: standX, z: standZ },
                ]
              : undefined,
            room: number,
            row: j + 1,
            bank: side < 0 ? 1 : 2,
            seat: k + 1,
          })
        }
      }
      if (table) {
        const movable = style === 'table',
          parts = movable ? Math.ceil(n / 2) : 1
        for (let part = 0; part < parts; part++) {
          const len = span / parts - 0.021
          const u = mid + ((part + 0.5) / parts - 0.5) * span,
            v = z(t + 0.503)
          b.box(metal, dark, u, 0.706, v, len, 0.049, 0.503)
          const top = tyd ? (seed === 2106 ? 0xd8ab71 : 0xe6c796) : 0xc4b496
          b.box(wood, top, u, 0.742, v, len, 0.038, 0.509)
          if (!movable || (tyd && (seed === 2111 || seed === 2102)))
            for (let k = 0; k < Math.ceil(n / 2); k++) {
              const a = u + ((k + 0.5) / Math.ceil(n / 2) - 0.5) * len
              b.box(metal, 0x484748, a, 0.781, v + s * 0.153, 0.213, 0.045, 0.087)
              for (const q of [-1, 1])
                b.box(plain, 0x222223, a + q * 0.056, 0.803, v + s * 0.153, 0.049, 0.007, 0.037)
            }
          b.box(plain, 0x5e5c59, u, 0.558, v + s * 0.145, len - 0.124, 0.235, 0.031)
          for (const a of [-1, 1]) {
            const leg = u + a * (len * 0.5 - 0.139)
            b.box(metal, 0x585a5a, leg, 0.361, v, 0.058, 0.694, 0.144)
            b.box(metal, 0x494b4d, leg, 0.037, v, 0.087, 0.062, 0.421)
          }
        }
      }
    }
  }
}

/** Apply a single rigid turn to scene geometry, furniture, tiers, soft
 * shadows and every access point. +1 turns +Z toward +X on the floor. */
export function turnClassroom(
  scene: T.Scene,
  b: Masonry,
  m: Finish,
  seats: IndoorSeat[],
  block: Barrier,
  tiers: Tier[],
  u: number,
  v: number,
  sign: number,
) {
  const angle = (sign * Math.PI) / 2
  const group = new T.Scene(),
    local = new Masonry(),
    chairs: IndoorSeat[] = [],
    levels: Tier[] = []
  const transform = ({ x, z }: { x: number; z: number }) => ({ x: u + sign * z, z: v - sign * x })
  const bounds =
    (fn: Barrier): Barrier =>
    (x, z, w, d) =>
      fn(u + sign * z, v - sign * x, d, w)
  const kit: Finish = {
    ...m,
    shadow: bounds(m.shadow),
    sign: (text, x, y, z, w, h, a = 0) => m.sign(text, u + sign * z, y, v - sign * x, w, h, a + angle),
  }
  function finish() {
    b.append(local, u, 0, v, angle)
    for (const mesh of group.children.slice()) {
      const { x, z } = transform(mesh.position)
      mesh.position.set(x, mesh.position.y, z)
      mesh.rotation.y += angle
      scene.add(mesh)
    }
    // Keep the original seat object for the hinged cushion callbacks.
    for (const seat of chairs) {
      const stand = transform({ x: seat.standX, z: seat.standZ })
      Object.assign(seat, transform(seat), {
        standX: stand.x,
        standZ: stand.z,
        yaw: seat.yaw + angle,
        approach: seat.approach?.map(transform),
      })
      seats.push(seat)
    }
    for (const t of levels) tiers.push({ ...t, ...transform(t), w: t.d, d: t.w })
  }
  return { group, local, kit, chairs, block: bounds(block), levels, angle, finish }
}
