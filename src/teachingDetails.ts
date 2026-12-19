import { Masonry, pattern } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
type Finish = ReturnType<typeof interiorMaterials>
const black = 0x282b2b,
  milk = 0xedeee9

/** Carpet appears as angular modular sections in the Provost's 6Round photograph.
 * Use a continuous texture to keep the seats and pedestals on the same plane. */
export function studioFloor(b: Masonry, m: Finish, width: number, depth: number, rear: number, x = 0, s = 1) {
  const fabric = pattern(512, 512, (g, random) => {
    g.fillStyle = '#797974'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const a = random()
        g.save()
        g.translate(i * 64 + 32, j * 64 + 32)
        g.rotate(Math.floor(random() * 4) * Math.PI * 0.5)
        g.fillStyle = ['#868880', '#696b66', '#767871', '#82837b', '#7d7c79'][Math.floor(a * 5)]
        g.fillRect(-32, -32, 64, 64)
        g.fillStyle = random() < 0.46 ? '#ffffff18' : '#302e2e42'
        g.beginPath()
        g.moveTo(-32, -32)
        g.lineTo(-8, -32)
        g.lineTo(32, 8)
        g.lineTo(32, 32)
        g.lineTo(7, 32)
        g.lineTo(-32, -7)
        g.fill()
        g.fillStyle = '#2426240f'
        for (let k = -32; k < 32; k += 2) g.fillRect(k, -32, 0.8, 64)
        g.restore()
      }
    for (let i = 0; i < 51000; i++) {
      g.fillStyle = random() < 0.5 ? '#ffffff1a' : '#160f0d27'
      g.fillRect(random() * 512, random() * 512, 1.7, 1.58)
    }
  })
  b.box(
    m.surfaceMap(fabric, 0.93),
    0xffffff,
    x,
    0.001,
    s * (rear + depth / 2),
    width - 0.304,
    0.004,
    depth - 0.21,
    4.88,
  )
}

export function classroomCeiling(
  b: Masonry,
  m: Finish,
  width: number,
  depth: number,
  rear: number,
  h: number,
  tiered: boolean,
) {
  const { metal, lamp, plain } = m
  // The light coves flank a suspended center. Narrow black slots alternate
  // with the white linear lights. Recessed spots graze the writing surfaces.
  const center = rear + depth / 2
  b.box(plain, 0xededeb, 0, h - 0.063, center, width - 1.28, 0.126, depth - 1.24)
  for (const s of [-1, 1]) {
    b.box(lamp, 0xfffbf0, 0, h - 0.026, center + s * (depth / 2 - 0.541), width - 1, 0.024, 0.137)
    b.box(lamp, 0xfffbf0, s * (width / 2 - 0.561), h - 0.023, center, 0.115, 0.021, depth - 1.03)
    for (let i = 0; i < 9; i++) {
      const x = ((i - 4) * (width - 2.1)) / 8,
        z = center + s * (depth / 2 - 0.987)
      b.rod(metal, 0x707476, [x, h - 0.136, z], [x, h - 0.112, z], 0.099, 10)
      b.rod(lamp, 0xfffff6, [x, h - 0.148, z], [x, h - 0.135, z], 0.076, 10)
    }
  }
  for (let i = 0; i < 9; i++) {
    const offset = (i - 4) * (tiered ? depth : width) * 0.088,
      slot = i % 2 === 0
    const strip = (d: number, y: number, w: number, t: number, color: number, light = false) => {
      const line = new Masonry()
      const length = (tiered ? width : depth) - 3.95
      line.box(light ? lamp : metal, color, 0, h - y, 0, w, t, length)
      b.append(line, tiered ? 0 : d, 0, center + (tiered ? d : 0), tiered ? Math.PI / 2 : 0)
    }
    if (slot) {
      strip(offset, 0.13, 0.065, 0.016, 0x343536)
      strip(offset, 0.142, 0.013, 0.013, 0x9a9e9e)
    } else {
      strip(offset, 0.144, 0.124, 0.058, 0xbabdbd)
      strip(offset, 0.172, 0.082, 0.014, 0xfafdff, true)
    }
  }
}

export function teachingWall(
  b: Masonry,
  m: Finish,
  code: string,
  width: number,
  h: number,
  rear: number,
  teaching: number,
  floor: number,
  cy: number,
  size: number,
  round: boolean,
  grade: (z: number) => number,
  windowSide: -1 | 0 | 1,
  number: string,
) {
  const { plain, wood, metal, lamp, rug } = m
  const esj = code === 'ESJ',
    tyd = code === 'TYD',
    wide = esj && !round
  const edge = width / 2,
    depth = teaching - rear,
    center = rear + depth / 2
  const asset = (u: number, y: number, z: number, yaw: number, paint: (a: Masonry) => void) => {
    const a = new Masonry()
    paint(a)
    b.append(a, u, y, z, yaw)
  }
  const screen = (x: number, y: number, z: number, yaw: number, w: number) => {
    const a = w / 2,
      t = (w * 0.539) / 2
    asset(x, y, z, yaw, (p) => {
      p.box(metal, 0x4a4f51, 0, 0, -0.031, w + 0.067, t * 2 + 0.072, 0.056)
      p.box(metal, 0xd1d1c9, 0, t + 0.085, -0.011, w + 0.238, 0.114, 0.142)
      p.box(metal, 0x363b3d, 0, -t - 0.041, 0.017, w + 0.082, 0.028, 0.058)
      for (const sign of [-1, 1])
        p.box(metal, black, sign * (a + 0.056), t + 0.085, -0.008, 0.028, 0.108, 0.147)
      p.box(plain, 0xe6e5df, 0, 0, 0, w, t * 2, 0.01)
    })
  }
  const projector = (x: number, z: number, yaw: number) => {
    asset(x, h - 0.464, z, yaw, (p) => {
      p.box(metal, 0x777779, 0, 0.217, 0, 0.038, 0.45, 0.039)
      p.box(plain, 0xe9eae9, 0, 0, 0, 0.514, 0.164, 0.401)
      p.box(plain, 0x8d8f8d, 0, -0.064, 0, 0.517, 0.014, 0.403)
      p.rod(metal, black, [0.13, 0, 0.198], [0.13, 0, 0.24], 0.055, 12)
      p.rod(plain, 0x577284, [0.13, 0, 0.238], [0.13, 0, 0.246], 0.037, 12)
      for (let k = 0; k < 8; k++)
        p.box(metal, 0x5c5c5c, -0.184 + k * 0.023, 0.008, -0.202, 0.013, 0.075, 0.009)
      p.box(lamp, 0xbfd790, 0.141, 0.004, -0.203, 0.026, 0.016, 0.008)
    })
  }
  const markerBoard = (x: number, z: number, yaw: number, y: number, w: number) => {
    asset(x, y, z, yaw, (p) => {
      p.box(metal, 0x979895, 0, 0, 0, w, 1.34, 0.028)
      p.box(plain, 0xe7e8e2, 0, 0, 0.017, w - 0.043, 1.297, 0.014)
      p.box(metal, 0xa6a8a6, 0, -0.657, 0.05, w, 0.034, 0.106)
      for (let j = 0; j < 3; j++) {
        const u = w * 0.19 - j * 0.199
        p.box(plain, milk, u, -0.626, 0.065, 0.127, 0.024, 0.025)
        p.box(plain, [0x333638, 0x973d36, 0x375974][j], u + 0.056, -0.626, 0.065, 0.031, 0.028, 0.029)
      }
    })
  }
  if (round) {
    // Preserve the through-aisle behind the island. The rear screen is
    // intentionally off center to clear the original door opening.
    const teachingColor = 0xe8e6de
    b.box(plain, teachingColor, 0, h / 2, teaching - 0.132, width - 0.39, h, 0.056)
    for (const s of [-1, 1]) {
      b.box(metal, 0x797c74, s * (edge - 0.799) * 0.5, 0.824, teaching - 0.181, edge - 0.817, 0.179, 0.054)
      for (let j = 0; j < 2; j++) {
        const x = s * (3.828 + j * 3.01)
        markerBoard(x, teaching - 0.21, Math.PI, 1.496, 2.783)
      }
    }
    for (let j = 0; j < 5; j++) {
      const z = rear + ((j + 0.5) * depth) / 5
      markerBoard(edge - 0.257, z, -Math.PI / 2, 1.47, depth / 5 - 0.482)
      b.box(plain, 0x777b7e, edge - 0.228, 1.47, z + depth / 10 - 0.089, 0.041, 1.331, 0.318)
    }
    screen(0, 2.516, teaching - 0.274, Math.PI, 4.067)
    screen(-4.037, 2.733, rear + 0.302, 0, 3.445)
    projector(0, teaching - 4.05, 0)
    projector(-4.037, rear + 4.227, Math.PI)
    for (const s of [-1, 1]) {
      screen(s * (edge - 0.418), 2.74, center, (-s * Math.PI) / 2, 3.704)
      projector(s * (edge - 4.306), center, (s * Math.PI) / 2)
    }
  } else if (wide) {
    b.box(plain, 0xe7e8e3, 0, (floor + h) * 0.5, teaching - 0.141, width - 0.446, h - floor, 0.066)
    const upper = !number.startsWith('0')
    const woodPanels = !upper || number === '2208' || number === '2204'
    const pitch = (width - 1.225) / 3,
      w = Math.min(4.959, pitch - 0.64)
    for (const n of [-1, 0, 1]) {
      markerBoard(pitch * n, teaching - 0.215, Math.PI, floor + 1.323, pitch - 0.154)
      const x = upper ? n * 0.785 : n * pitch,
        y = floor + (upper ? 2.627 : 1.356),
        rw = upper ? 0.751 : 1.273
      b.box(plain, 0x282928, x, y, teaching - 0.32, rw, rw * 0.582, 0.12)
      b.box(plain, 0x1b2227, x, y, teaching - 0.391, rw - 0.064, rw * 0.582 - 0.064, 0.033)
      b.box(lamp, 0x7fb99a, x + rw * 0.363, y - rw * 0.291 + 0.012, teaching - 0.391, 0.021, 0.009, 0.014)
      if (!upper || n) {
        const u = n * (upper ? 3.743 : pitch)
        screen(u, Math.min(h - w * 0.27 - 0.211, floor + 2.01 + w * 0.27), teaching - 0.302, Math.PI, w)
        projector(u, teaching - 6.385, 0)
      }
    }
    for (const side of [-1, 1]) {
      const x = side * (edge - 0.239)
      if (side === windowSide) continue
      // Pairs of writing panels let each tier work independently.
      const count = Math.floor(depth / 3.03)
      for (let j = 0; j < count; j++) {
        const z = rear + ((j + 0.5) * depth) / count
        const y = grade(z)
        const drop = h - y
        const n = depth / count
        b.box(
          woodPanels ? wood : plain,
          woodPanels ? 0x996d4b : 0xeeeae2,
          x,
          (y + h) / 2,
          z,
          0.056,
          drop,
          n - 0.012,
          1.428,
        )
        markerBoard(x - side * 0.052, z, (-side * Math.PI) / 2, y + 1.457, n - 0.223)
      }
    }
    for (const s of [-1, 1])
      b.box(
        woodPanels ? wood : plain,
        woodPanels ? 0x966a4b : 0xeae7de,
        s * (edge * 0.5 + 1.007),
        1.941,
        rear + 0.167,
        edge - 2.096,
        3.665,
        0.046,
        1.372,
      )
    if (upper) {
      for (const s of [-1, 1])
        for (let i = 0; i < 2; i++) {
          const z = center + s * depth * (0.159 + 0.216 * i)
          const cove = new Masonry()
          cove.box(plain, 0xebebe9, 0, 0, 0, width - 0.816, 0.118, 0.414)
          cove.box(lamp, 0xf7fbff, 0, -0.053, -s * 0.238, width - 0.88, 0.042, 0.079)
          b.append(cove, 0, h - 0.18, z, 0)
        }
    }
  } else if (code === 'WDS') {
    for (const s of [-1, 1]) markerBoard(s * width * 0.21, teaching - 0.18, Math.PI, 1.554, width * 0.418)
    b.box(metal, 0xddd9d1, 0, 2.526, teaching - 0.262, 3.295, 0.148, 0.149)
    b.box(metal, 0x292b2b, 0, 2.404, teaching - 0.273, 3.241, 0.054, 0.068)
    projector(0, center, 0)
  } else if (code === 'SKN' || code === 'SYM') {
    // In the student view looking along +Z, the left board is at positive X.
    const skinner = code === 'SKN',
      pitch = skinner ? width * 0.425 : width * 0.402
    const board = (x: number) => {
      b.box(metal, 0x868883, x, floor + 1.691, teaching - 0.153, pitch - 0.161, 1.529, 0.075)
      b.box(plain, 0x323638, x, floor + 1.691, teaching - 0.196, pitch - 0.201, 1.464, 0.041)
      b.box(metal, 0xb6afa0, x, floor + 0.938, teaching - 0.224, pitch - 0.154, 0.04, 0.13)
      b.box(plain, 0x75614b, x - 0.991, floor + 0.975, teaching - 0.249, 0.19, 0.038, 0.067)
      b.box(plain, 0xe3dfd4, x - 0.532, floor + 0.971, teaching - 0.231, 0.128, 0.024, 0.023)
      b.box(lamp, 0xfff9e9, x, floor + 2.493, teaching - 0.238, pitch - 0.061, 0.045, 0.098)
    }
    board(pitch * 0.5)
    if (skinner) {
      board(-pitch * 0.5)
      b.box(wood, 0x885035, 0, floor + 0.442, teaching - 0.166, 2 * pitch + 0.21, 0.882, 0.112, 0.982)
      for (let j = -5; j <= 5; j++)
        b.box(wood, 0x523120, (j * pitch) / 6, floor + 0.443, teaching - 0.226, 0.014, 0.877, 0.018)
      b.box(wood, 0x653420, 0, floor + 0.09, teaching - 0.243, 2 * pitch + 0.218, 0.175, 0.044)
      b.box(plain, 0xedece8, 0, floor + 1.698, teaching - 0.163, 0.191, 1.562, 0.094)
      b.box(metal, 0xe6e1d9, 0, floor + 2.728, teaching - 0.192, 2 * pitch + 0.42, 0.144, 0.199)
      projector(0, center, 0)
    } else {
      screen(-pitch * 0.5, Math.min(h - 1.22, floor + 1.966), teaching - 0.276, Math.PI, pitch - 0.224)
      projector(-pitch * 0.5, center, 0)
    }
  } else if (code === 'KEY' || code === 'HJP' || code === 'MMH') {
    const key = code === 'KEY',
      patterson = code === 'HJP'
    const boardWidth = width * (key ? 0.736 : patterson ? 0.754 : 0.557)
    for (const side of [-1, 1])
      markerBoard(
        side * boardWidth * 0.25,
        teaching - 0.201,
        Math.PI,
        floor + 1.391,
        boardWidth * 0.5 - 0.036,
      )
    const span = key ? 4.169 : patterson ? 4.552 : 4.338
    for (const n of key ? [-1, 1] : [0]) {
      const x = n * 2.364
      screen(
        x,
        Math.min(h - span * 0.27 - 0.194, floor + 2.089 + span * 0.27),
        teaching - 0.34,
        Math.PI,
        span,
      )
      projector(x, center, 0)
    }
    if (code === 'MMH') {
      // A narrow control booth seen at the upper landing, clear of the central entrance.
      asset(-edge * 0.575, 0, rear + 0.179, 0, (p) => {
        const w = edge * 0.665
        p.box(wood, 0xa47750, 0, h * 0.5, 0, w, h, 0.071, 1.268)
        for (let i = -3; i <= 3; i++) p.box(wood, 0x654531, i * w * 0.14, h * 0.5, 0.042, 0.016, h, 0.019)
        p.box(metal, 0x292e32, 0, 1.708, 0.079, w - 0.444, 0.968, 0.048)
        p.box(plain, 0x465662, 0, 1.709, 0.108, w - 0.511, 0.875, 0.026)
        for (const s of [-1, 1]) p.box(metal, 0x282e31, s * w * 0.127, 1.72, 0.127, 0.042, 0.914, 0.021)
        p.box(wood, 0x795030, 0, 1.205, 0.133, w - 0.358, 0.067, 0.24)
      })
    }
  } else if (code === 'JMZ') {
    // WRA renovation photos show a low lectern and three lighted chalkboards,
    // with the two outboard cabinets canted towards the center of the room.
    const pitch = (width - 0.89) / 3
    for (const k of [-1, 0, 1]) {
      const turn = 0.12 * k
      asset(k * pitch, floor, teaching - 0.178 - Math.abs(k) * pitch * 0.059, Math.PI + turn, (p) => {
        p.box(plain, 0xe8ded2, 0, (h - floor) / 2, 0, pitch + 0.026, h - floor, 0.117)
        p.box(wood, 0xb7804c, 0, 0.497, 0.061, pitch, 0.994, 0.052, 1.29)
        for (let i = -2; i <= 2; i++)
          p.box(wood, 0x8c5630, (i * pitch) / 5, 0.481, 0.092, 0.012, 0.949, 0.013)
        p.box(metal, 0xc0bab0, 0, 1.769, 0.078, pitch - 0.472, 1.552, 0.095)
        p.box(plain, 0x2b2b2e, 0, 1.769, 0.138, pitch - 0.528, 1.492, 0.032)
        p.box(metal, 0xbeb5a0, 0, 1.024, 0.161, pitch - 0.451, 0.037, 0.146)
        p.box(metal, 0xf5f4ec, 0, 2.579, 0.146, pitch - 0.274, 0.09, 0.237)
        p.box(lamp, 0xfffbe7, 0, 2.534, 0.189, pitch - 0.338, 0.034, 0.16)
        // The WRA renovation pairs a retractable screen with each board.
        p.box(metal, 0xe2ded4, 0, 2.812, 0.151, pitch - 0.147, 0.153, 0.188)
        p.box(metal, 0x353637, 0, 2.731, 0.223, pitch - 0.284, 0.035, 0.047)
        for (const sign of [-1, 1])
          p.box(wood, 0xbb8550, sign * (pitch / 2 - 0.118), 1.854, 0.086, 0.079, 1.771, 0.093)
        p.box(plain, 0xd9d8d1, 0.847, 1.056, 0.188, 0.137, 0.028, 0.035)
        p.box(plain, 0x665444, -0.522, 1.072, 0.18, 0.234, 0.059, 0.059)
      })
      projector(k * pitch - Math.sin(turn) * (teaching - center), center, turn)
    }
  } else {
    // Tydings projects directly onto the wall.
    if (!tyd) screen(0, cy, teaching - 0.302, Math.PI, size)
    for (const k of tyd ? [-1, 1] : [0]) projector(k * 2.567, rear + depth * 0.566, 0)
  }
  // Speaker faces, mounting bars and driver rings give a visible scale
  // reference at the teaching end, even when every projector is idle.
  for (const side of [-1, 1]) {
    const x = side * (tyd ? 5.31 : edge - 0.561),
      y = h - (tyd ? 0.918 : 0.84)
    if (width < 7) continue
    asset(x, y, teaching - (code === 'JMZ' ? 0.721 : 0.29), Math.PI, (p) => {
      p.box(plain, 0x242629, 0, 0, 0.037, 0.334, 0.602, 0.234)
      p.box(rug, 0x38393b, 0, 0, 0.157, 0.305, 0.572, 0.014)
      for (const k of [-1, 1]) {
        p.rod(plain, 0x1e2223, [0, k * 0.131, 0.16], [0, k * 0.131, 0.177], k < 0 ? 0.117 : 0.076, 12)
        p.rod(plain, 0x393c3f, [0, k * 0.131, 0.176], [0, k * 0.131, 0.183], k < 0 ? 0.093 : 0.059, 12)
      }
    })
  }
}
