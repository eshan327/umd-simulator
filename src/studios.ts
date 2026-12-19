import { Masonry, pattern } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import { elevation } from './world'
type Block = (x: number, z: number, w: number, d: number) => void

// All three One Button studios use dimensions from their fitted suite.
// Local +z points from the door toward the curtain.
export function recordingStudio(
  parent: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  block: Block,
  code: string,
  x: number,
  s: number,
  w: number,
  d: number,
  cross: number,
  h: number,
) {
  const library = code === 'MCK',
    tydings = code === 'TYD'
  const b = new Masonry(),
    turn = s === 1 ? 0 : Math.PI
  const { metal, plain, lamp, rug, glass, wood } = m
  const oak = 0xc49563,
    steel = 0x989b98,
    ink = 0x27292c,
    charcoal = 0x41454a,
    ivory = 0xeae9e1
  const accent = library ? 0x405464 : tydings ? 0x733c3c : 0x296469
  const point = (u: number, v: number) => ({ x: x + s * u, z: s * (cross + v) })
  const solid = (u: number, v: number, width: number, depth: number) => {
    const p = point(u, v)
    block(p.x, p.z, width, depth)
    m.shadow(p.x, p.z, width + 0.08, depth + 0.08)
  }
  cross -= 1.82
  function wheel(u: number, v: number) {
    b.rod(metal, ink, [u - 0.031, 0.05, v], [u + 0.031, 0.05, v], 0.047, 7)
    b.box(metal, steel, u, 0.09, v, 0.035, 0.047, 0.052)
  }
  function worktable(u: number, v: number, width: number, depth: number, top = 0.765) {
    b.box(wood, oak, u, top - 0.04, v, width, 0.067, depth)
    b.box(plain, ivory, u, top - 0.007, v, width + 0.008, 0.014, depth + 0.008)
    for (const q of [-1, 1]) {
      const a = u + q * (width * 0.5 - 0.148)
      b.box(metal, steel, a, top / 2, v, 0.063, top - 0.163, 0.112)
      b.box(metal, steel, a, 0.122, v, 0.064, 0.05, depth - 0.069)
      for (const end of [-1, 1]) wheel(a, v + end * (depth * 0.5 - 0.103))
    }
    solid(u, v, width, depth)
  }
  function notes(u: number, v: number, color: number, y = 0.765) {
    b.box(plain, color, u, y + 0.012, v, 0.251, 0.024, 0.327)
    b.box(plain, ivory, u, y + 0.028, v, 0.217, 0.011, 0.297)
    for (let j = 0; j < 8; j++)
      b.box(
        plain,
        0x676b73,
        u - 0.017,
        y + 0.034,
        v - 0.095 + j * 0.023,
        0.108 + 0.039 * Math.sin(j),
        0.0015,
        0.003,
      )
    b.rod(metal, ink, [u + 0.082, y + 0.039, v - 0.054], [u + 0.036, y + 0.039, v + 0.09], 0.005, 5)
  }
  const profile = Array.from({ length: 601 }, (_, j) => elevation(-190 + (380 * j) / 600, 4.4))
  const high = Math.max(...profile),
    range = Math.max(0.01, high - Math.min(...profile))
  const slide = m.surfaceMap(
    pattern(768, 432, (c) => {
      c.fillStyle = '#163944'
      c.fillRect(0, 0, 768, 432)
      c.fillStyle = '#f2ece1'
      c.font = 'bold 33px Georgia'
      c.fillText('The Mall in profile', 52, 65)
      c.fillStyle = '#aac4c4'
      c.font = '21px sans-serif'
      c.fillText(`380 m across campus  ·  ${range.toFixed(1)} m of relief`, 54, 101)
      for (let k = 0; k < 6; k++) c.fillRect(73, 147 + k * 42, 621, 1)
      c.lineWidth = 6
      c.strokeStyle = '#77b4bc'
      c.beginPath()
      for (let i = 0; i <= 600; i++) c.lineTo(79 + i, 156 + (189 * (high - profile[i])) / range)
      c.stroke()
      c.fillText('West', 72, 395)
      c.fillText('East', 598, 395)
    }),
  )
  function display(u: number, v: number, y: number, width: number) {
    const height = (width * 9) / 16
    b.box(plain, ink, u, y, v, width + 0.068, height + 0.068, 0.091)
    b.box(lamp, 0x61b69e, u + width * 0.47, y - height * 0.5 - 0.017, v - 0.046, 0.012, 0.006, 0.003)
    b.face(
      slide,
      0xffffff,
      [
        [u + width / 2, y - height / 2, v - 0.047],
        [u - width / 2, y - height / 2, v - 0.047],
        [u - width / 2, y + height / 2, v - 0.047],
        [u + width / 2, y + height / 2, v - 0.047],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    )
  }
  const width = w - 0.194
  const edge = (width + 0.115) / 2,
    front = 1.88,
    back = front + d - 0.164,
    pitch = (back - front - 0.394) / 7,
    dz = (back - 9.141) * 0.642,
    mark = -0.15,
    slats = Math.min(5, Math.floor((edge - 1.426) / 0.214)),
    top = Math.min(h - 0.14, 2.927)
  const shell = library ? 0x7d563e : tydings ? 0x846f5c : 0xa8835b
  b.box(rug, 0x53565c, 0, 0.012, (back + front) / 2, edge * 2, 0.012, back - front)
  b.box(plain, 0xd7d8d0, 0, top, (back + front) / 2, edge * 2 + 0.11, 0.095, back - front)
  b.box(plain, 0xbdbdb8, 0, top / 2, back, 2 * edge + 0.118, top, 0.113)
  solid(0, back - 0.172, 2 * edge + 0.118, 0.46)
  b.box(wood, shell, 0, top - 0.231, front, 2 * edge, 0.46, 0.119)
  for (const q of [-1, 1]) {
    const u = q * edge
    b.box(plain, 0xd3d0c5, u, top / 2, (back + front) / 2, 0.115, top, back - front)
    solid(u, (back + front) / 2, 0.135, back - front)
    const center = q * (edge + 1.154) * 0.5,
      span = edge - 1.154
    b.box(wood, shell, center, 1.228, front, span, 2.462, 0.111)
    b.box(glass, 0xb6cdd2, center, 1.611, front - 0.075, span - 0.236, 1.169, 0.024)
    b.box(rug, accent, center, 1.611, front - 0.056, span - 0.258, 1.142, 0.029)
    b.box(metal, steel, center, 1.01, front - 0.091, span - 0.192, 0.043, 0.112)
    for (let j = -slats; j <= slats; j++)
      b.box(wood, shell, center + j * 0.107, 1.613, front - 0.078, 0.051, 1.084, 0.025)
    solid(center, front, span, 0.161)
    b.box(wood, shell, 1.147 * q, 1.234, front, 0.105, 2.468, 0.205)
    for (let j = 0; j < 7; j++) {
      const v = front + 0.197 + (j + 0.5) * pitch
      b.box(rug, (j + q) % 3 === 0 ? accent : charcoal, u - q * 0.084, 1.57, v, 0.098, 2.023, pitch - 0.077)
      b.box(wood, shell, u - q * 0.102, 0.344, v, 0.052, 0.371, pitch - 0.032)
    }
    // Two adjustable softboxes directed at the presentation position.
    const soft = new Masonry()
    soft.box(metal, ink, 0, 0, 0, 0.592, 0.406, 0.153)
    soft.box(plain, 0xfdf7e9, 0, 0, 0.084, 0.532, 0.353, 0.02)
    soft.box(lamp, 0xfff5e5, 0, 0, 0.101, 0.511, 0.334, 0.017)
    for (const end of [-1, 1]) {
      soft.box(metal, ink, end * 0.316, 0.144, 0, 0.024, 0.324, 0.061)
      soft.box(metal, ink, 0, end * 0.222, 0.071, 0.596, 0.025, 0.17)
      soft.box(metal, ink, end * 0.306, 0, 0.076, 0.018, 0.423, 0.176)
    }
    soft.box(metal, ink, 0, 0.305, 0, 0.658, 0.027, 0.081)
    soft.rod(metal, steel, [0, 0.315, 0], [0, 0.48, 0], 0.023, 8)
    b.append(soft, q * (edge - 0.846), 2.437, 4.134 + dz * 0.39, -q * 0.717)
  }
  // Folded curtain, a presentation display and discreet floor marks.
  for (let j = 0; j < 64; j++) {
    const x = edge * ((j + 0.5) / 32 - 1)
    b.box(rug, j % 2 ? charcoal : 0x282b31, x, 1.456, back - 0.17 + 0.05 * (j % 2), edge / 31, 2.788, 0.063)
  }
  display(0, back - 0.347, 1.656, Math.min(3.03, width - 0.54))
  for (const q of [-1, 1]) b.box(plain, 0xbeb883, mark + q * 0.167, 0.02, 6.653 + dz, 0.042, 0.00249, 0.245)
  // Ceiling boom and long interference tube, aimed down towards the mark.
  b.rod(metal, ink, [mark, 2.9, 5.821 + dz], [mark, 2.621, 5.821 + dz], 0.027, 8)
  b.rod(plain, ink, [mark, 2.694, 5.689 + dz], [mark, 2.391, 6.16 + dz], 0.043, 10)
  for (let j = 0; j < 7; j++) {
    const t = j * 0.032
    b.rod(
      metal,
      steel,
      [mark, 2.566 - t * 0.641, 5.892 + dz + t],
      [mark, 2.561 - t * 0.641, 5.899 + dz + t],
      0.044,
      8,
    )
  }
  // A fixed camera looks into the room, with a confidence monitor below.
  const camera = -0.797,
    focus = 3.142
  b.box(metal, ink, camera, 0.04, focus, 0.465, 0.068, 0.468)
  b.rod(metal, ink, [camera, 0.042, focus], [camera, 1.531, focus], 0.051, 9)
  b.box(plain, ink, camera, 1.547, focus, 0.36, 0.231, 0.417)
  b.rod(metal, ink, [camera, 1.556, focus + 0.187], [camera, 1.556, focus + 0.366], 0.107, 14)
  b.rod(metal, steel, [camera, 1.556, focus + 0.362], [camera, 1.556, focus + 0.384], 0.111, 14)
  b.rod(plain, 0x18394c, [camera, 1.556, focus + 0.38], [camera, 1.556, focus + 0.391], 0.094, 14)
  b.box(lamp, 0x83c1b9, camera + 0.112, 1.58, focus - 0.211, 0.018, 0.015, 0.006)
  b.box(plain, ink, camera, 1.174, focus + 0.04, 0.726, 0.428, 0.079)
  b.box(plain, 0x263947, camera, 1.174, focus + 0.081, 0.685, 0.391, 0.007)
  solid(camera, focus, 0.74, 0.542)
  // USB dock, start/stop control and cue cards on the standing console.
  const cart = -edge + 0.797
  worktable(cart, 6.553 + dz, 1.108, 0.723, 1.034)
  notes(cart - 0.285, 6.533 + dz, accent, 1.034)
  b.box(plain, ink, cart + 0.197, 1.076, 6.497 + dz, 0.335, 0.083, 0.248)
  b.rod(metal, steel, [cart + 0.167, 1.115, 6.497 + dz], [cart + 0.167, 1.132, 6.497 + dz], 0.067, 18)
  b.rod(plain, 0xaf2530, [cart + 0.167, 1.132, 6.497 + dz], [cart + 0.167, 1.153, 6.497 + dz], 0.053, 16)
  b.box(metal, steel, cart + 0.301, 1.12, 6.52 + dz, 0.056, 0.007, 0.026)
  b.box(plain, ink, cart + 0.301, 1.125, 6.52 + dz, 0.043, 0.009, 0.018)
  b.box(plain, ink, cart + 0.24, 1.173, 6.814 + dz, 0.394, 0.277, 0.039)
  b.box(plain, 0x27454d, cart + 0.24, 1.173, 6.79 + dz, 0.358, 0.242, 0.013)
  b.rod(plain, 0xc83141, [cart + 0.24, 1.173, 6.786 + dz], [cart + 0.24, 1.173, 6.776 + dz], 0.036, 11)
  parent.append(b, x, 0, s * cross, turn)
}
