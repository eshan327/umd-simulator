import type { Masonry, materials } from './archMesh'

// Registration keyed by county shell, with a second band for the linked
// halls sharing one shell. Bay pitches and trim are visual estimates.
type Skin = {
  code: string
  bay: number
  storey: number
  brick: number
  paint: number
  half: number
  head: 'key' | 'flat' | 'row' | 'modern'
}
const skins: Record<string, Skin> = {}
function register(
  code: string,
  bay: number,
  storey: number,
  brick: number,
  paint: number,
  half: number,
  head: Skin['head'],
) {
  skins[code] = { code, bay, storey, brick, paint, half, head }
}
register('MCK', 3.33, 3.81, 0xfff6ed, 0xe0ded5, 0.216, 'row')
register('ADM', 3.58, 4.22, 0xffefe0, 0xf6f4e7, 0.228, 'key')
register('JMZ', 3.24, 4.1, 0xeed5c7, 0xdad6c7, 0.225, 'key')
register('HJP', 3.46, 4.21, 0xffe3d3, 0xeae6d9, 0.217, 'row')
register('ESJ', 3.46, 4.52, 0xfde9dc, 0xe6e5db, 0.237, 'row')
register('ESJ-NEW', 3.63, 4.91, 0xf5e2d6, 0xdcded6, 0.289, 'modern')
register('SYM', 3.12, 4.01, 0xeecfc0, 0xfff8e9, 0.211, 'flat')
register('CHC', 3.61, 4.32, 0xf0d8c4, 0xf9f8ec, 0.223, 'key')
register('KEY', 3.69, 3.98, 0xffe5d7, 0xe8e1cd, 0.218, 'key')
register('WDS', 3.11, 3.92, 0xe7d2c1, 0xf1e4d8, 0.217, 'flat')
register('MMH', 3.54, 4.06, 0xf4e1de, 0xede6d9, 0.244, 'row')
register('TYD', 3.22, 3.88, 0xffeee8, 0xd1d1c9, 0.239, 'flat')
register('LEE', 3.52, 4.1, 0xffe8dd, 0xd3d3cb, 0.227, 'flat')
register('MIT', 3.74, 4.04, 0xf6e6d9, 0xeae3d7, 0.222, 'row')
register('TLF', 3.37, 3.98, 0xeed5c4, 0xe2ddcb, 0.213, 'row')
register('SKN', 3.43, 4.19, 0xf9dac9, 0xe9e7dc, 0.214, 'key')
const shells: Record<number, string> = {
  458078: 'MCK',
  458070: 'ADM',
  457937: 'JMZ',
  458083: 'HJP',
  458092: 'ESJ',
  458093: 'ESJ-NEW',
  458069: 'SYM',
  458090: 'CHC',
  458085: 'KEY',
  458086: 'WDS',
  458074: 'MMH',
  458067: 'TYD',
  458077: 'LEE',
  458076: 'MIT',
}
export function skinAt(id: number, z: number) {
  return skins[id === 458085 && z > 114 ? 'TLF' : id === 458086 && z > 110 ? 'SKN' : shells[id]]
}
// The modern wing has its own facade treatment but shares ESJ's interior.
// Conversely, two county meshes each contain parts of two different halls.
export function shellBuilding(id: number, z: number) {
  const code = skinAt(id, z)?.code
  return code === 'ESJ-NEW' ? 'ESJ' : code
}
type Palette = ReturnType<typeof materials>
// Distinct entrance surrounds follow the photographed porch types. Secondary
// hardware, relief patterns and joins are interpreted at close walking scale.
export function surround(
  b: Masonry,
  m: Palette,
  code: string,
  back: number,
  base: number,
  span: number,
  top: number,
  apron: number,
) {
  const white = 0xf3eddf,
    lead = 0x29312f,
    brass = 0xb0925c
  const box = (u: number, v: number, w: number, h: number, tint: number, d = 0.416, thick = 0.074) =>
    b.box(m.solid, tint, back + d, base + v, u, thick, h, w)
  const rod = (u: number, v: number, r: number, tint: number, d = 0.452) =>
    b.rod(m.metal, tint, [back + d, base + v, u], [back + d + 0.048, base + v, u], r, 16)
  const height = top - base
  // Mortised stops and beveled surround, with a separate threshold grate
  // at each approach. Keep the swing arc and center aisle clear.
  for (const side of [-1, 1]) {
    box(side * 1.102, 1.361, 0.129, 2.721, white, 0.283, 0.137)
    box(side * 1.214, 0.162, 0.192, 0.324, 0xb3a68a, 0.249, 0.206)
    for (const y of [0.28, 2.687]) box(side * 1.097, y, 0.207, 0.081, white, 0.301, 0.219)
    for (const offset of [0.311, 0.329, 0.347]) box(side * 1.093, 1.5, 0.105, 2.228, 0xc3c0ac, offset, 0.011)
  }
  const grate = back + 0.65
  b.box(m.metal, 0x4f5149, grate, base + 0.006, 0, 0.133, 0.009, 2.09)
  for (let k = -21; k <= 21; k++)
    b.box(m.metal, 0x8a8778, grate, base + 0.012, k * 0.048, 0.128, 0.007, 0.014)
  const lamp = (u: number, y: number, metal = lead) => {
    box(u, y, 0.134, 0.413, metal, 0.24, 0.18)
    box(u, y - 0.18, 0.081, 0.073, metal, 0.444, 0.352)
    b.box(m.lamp, white, back + 0.61, base + y, u, 0.154, 0.331, 0.155)
    for (const s of [-1, 1]) {
      box(u, y + s * 0.178, 0.235, 0.057, metal, 0.61, 0.248)
      box(u + s * 0.085, y, 0.022, 0.34, metal, 0.692, 0.022)
    }
    rod(u, y + 0.253, 0.047, metal, 0.596)
  }
  const cornice = (h: number, w: number) => {
    for (const [k, width, color] of [
      [0, w - 0.18, 0xc4bba9],
      [0.096, w, white],
      [0.187, w + 0.117, 0xede5da],
    ])
      box(0, h + k, width, 0.093, color, 0.355 + k / 3, 0.389 + k)
  }
  const screen = (u: number, y: number, w: number, h: number) => {
    box(u, y, w, h, lead, 0.208, 0.141)
    for (let i = -3; i <= 3; i++) box(u, y + (i * h) / 8, w * 0.92, 0.024, 0x8f8877, 0.293, 0.084)
    for (const s of [-1, 1]) box(u + s * w * 0.5, y, 0.056, h + 0.052, white, 0.245, 0.11)
  }
  for (const s of [-1, 1]) {
    switch (code) {
      case 'ADM':
        lamp(1.339 * s, 2.25, 0x39322a)
        // A deeper soffit, recessed square coffers and pendant supports.
        for (let j = 0; j < 3; j++) {
          b.box(m.stone, white, back + 2.4, top - 0.104, s * (0.73 + j * 2.35), 4.749, 0.144, 0.149)
          b.box(m.solid, 0xe2d6c4, back + 0.65 + j * 1.74, top - 0.109, 0, 0.147, 0.141, span * 1.92)
        }
        break
      case 'JMZ':
        lamp(s * 1.66, 2.43)
        for (let j = 0; j < 5; j++) box(s * 1.238, 0.61 + 0.43 * j, 0.097, 0.373, 0xc7bda4, 0.257, 0.13)
        break
      case 'HJP':
        for (let j = 0; j < 6; j++) box(s * (1.066 + 0.039 * j), 1.48, 0.022, 2.36, white, 0.366, 0.055)
        lamp(s * 1.526, 2.215)
        break
      case 'SYM':
        for (let j = 0; j < 7; j++)
          box(s * 1.149, 0.295 + 0.386 * j, j % 2 ? 0.201 : 0.293, 0.357, 0xe2d8c7, 0.277, 0.103)
        screen(s * 1.781, 0.31, 0.883, 0.464)
        break
      case 'CHC':
        lamp(s * 1.61, 2.071, brass)
        box(s * 1.171, 1.491, 0.211, 2.3, 0xe8e0cc, 0.312, 0.19)
        break
      case 'KEY':
        lamp(s * 1.737, 2.246)
        for (let j = 0; j < 7; j++) box(s * 1.186, 0.4 + j * 0.35, 0.267, 0.335, 0xe5ddca, 0.297, 0.194)
        for (let j = 0; j < 3; j++) box(s * (1.241 - 0.074 * j), 2.71, 0.057, 0.211, 0xc6b596, 0.43, 0.211)
        break
      case 'WDS':
        screen(s * 3.89, 0.293, 0.986, 0.456)
        box(s * 1.205, 1.51, 0.181, 2.361, 0xbeb59b, 0.226, 0.134)
        break
      case 'MMH':
        box(s * 1.276, 1.42, 0.243, 2.771, white, 0.28, 0.192)
        lamp(s * 1.44, 2.15, 0x504231)
        break
      case 'TYD':
        lamp(s * 1.641, 2.483)
        screen(s * 3.064, 0.282, 1.16, 0.465)
        box(s * 1.304, 1.496, 0.122, 2.793, 0xdcceb4, 0.317, 0.187)
        break
      case 'LEE':
        // Horizontal panes and slender flanking lights.
        box(s * 1.283, 1.43, 0.104, 2.85, lead, 0.249, 0.12)
        b.box(m.lamp, white, back + 0.332, base + 1.778, s * 1.283, 0.054, 0.817, 0.091)
        break
      case 'MIT':
        lamp(s * 1.494, 2.241)
        for (let i = 0; i < 4; i++) box(s * (1.303 + 0.06 * i), 1.448, 0.041, 2.725, white, 0.291, 0.164)
        break
      case 'TLF':
        screen(s * 2.59, 0.282, 0.719, 0.427)
        box(s * 1.203, 1.474, 0.243, 2.779, 0xd6c8ad, 0.242, 0.156)
        break
      case 'SKN':
        lamp(s * 1.564, 2.222, 0x514937)
        for (let j = 0; j < 4; j++) box(s * (1.17 + j * 0.051), 1.598, 0.035, 2.297, 0xf8eddd, 0.347, 0.092)
        break
      case 'ESJ':
        // Dark metal screen framed against the retained light stone work.
        box(s * 1.219, 1.362, 0.158, 2.691, 0x3c494f, 0.307, 0.158)
        for (let j = 0; j < 4; j++) box(s * 1.219, 0.414 + j * 0.664, 0.185, 0.026, 0xe0dbcb, 0.398, 0.036)
        b.box(m.lamp, white, back + 0.396, base + 1.586, s * 1.219, 0.034, 0.797, 0.065)
        break
    }
  }
  if (['MIT', 'LEE', 'SKN'].includes(code)) cornice(3.69, code === 'MIT' ? 3.41 : 2.925)
  if (['KEY', 'TYD', 'MMH'].includes(code)) cornice(4.015, code === 'KEY' ? 3.607 : 3.192)
  if (code === 'ADM' || code === 'HJP') {
    // Disc and surrounding rosette in the shadow of the entablature.
    rod(0, 4.343, 0.331, 0x746040)
    rod(0, 4.343, 0.283, brass, 0.504)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      rod(0.231 * Math.cos(a), 4.343 + 0.231 * Math.sin(a), 0.024, white, 0.56)
    }
  }
  if (height > 7 && code === 'ESJ')
    for (let i = 0; i < 4; i++)
      b.box(m.metal, 0x454e53, apron - 0.5 - 0.252 * i, top - 0.197, 0, 0.151, 0.123, span * 1.77)
}
