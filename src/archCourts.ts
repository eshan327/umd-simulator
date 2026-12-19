import { westApproach } from './archAnnex'
import * as T from 'three'
import { Masonry, type materials } from './archMesh'
import { terrainSurface } from './approach'
import type { Seat } from './world'
import { seeded } from './world'

type Palette = ReturnType<typeof materials>
type Rect = [number, number, number, number]
const white = 0xece7de
const clay = 0xe7cfc0

// Two high retaining walls and the low edge between McKeldin's stair flights.
// Each row is center X, Z, depth, width and elevation of the top of its coping.
export const borders: [number, number, number, number, number][] = [
  [-186.49, -10.863, 0.474, 9.402, 13.19],
  [-186.49, 10.773, 0.474, 9.402, 13.19],
  [-187.943, -15.383, 2.46, 0.429, 13.152],
  [-187.943, 15.293, 2.46, 0.429, 13.152],
  // Keep a central opening to the modeled grass slope and a clear
  // transverse landing between the two historic side approaches.
  [-179.516, -4.162, 0.42, 5.606, 11.814],
  [-179.516, 3.972, 0.42, 5.212, 11.814],
  // Administration plaza, back wall and returns on the upper terrace.
  [174.48, -4.278, 0.51, 13.86, 1.842],
  [169.716, -4.522, 0.463, 10.752, 0.948],
  [167.933, -9.673, 3.112, 0.446, 0.939],
  [167.933, 0.623, 3.112, 0.446, 0.939],
]
export const chairSites = [
  [172.31, -0.846, 1.746],
  [172.04, 0.649, 1.405],
  [135.44, -39.65, 2.912],
  [133.84, -39.37, 3.496],
  [101.272, 35.93, 0.317],
  [99.747, 35.889, -0.071],
]
export function courtDetails(b: Masonry, m: Palette, obstacles: Rect[]) {
  const block = (x: number, z: number, d: number, w: number) =>
    obstacles.push([x - d * 0.5, z - w * 0.5, x + d * 0.5, z + w * 0.5])
  westApproach(b, m, block)
  for (const [x, z, d, w, cap] of borders) {
    const h = cap - (terrainSurface(x, z) ?? cap - 0.7) + 0.77
    block(x, z, d + 0.071, w + 0.071)
    b.box(m.brick, clay, x, cap - 0.086 - h * 0.5, z, d, h, w, 3.45)
    b.box(m.solid, 0x94806e, x, cap - 0.103, z, d + 0.033, 0.042, w + 0.033)
    const run = w > d,
      count = Math.ceil(Math.max(w, d) / 1.318)
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count - 0.5
      b.box(
        m.stone,
        k % 3 === 0 ? 0xe2dbcb : white,
        x + (run ? 0 : t * d),
        cap - 0.044,
        z + (run ? t * w : 0),
        run ? d + 0.089 : d / count - 0.008,
        0.096,
        run ? w / count - 0.008 : w + 0.089,
      )
    }
  }
  for (const s of [-1, 1]) {
    for (const [x, z, top] of [
      [-186.49, -0.045 + s * 6.442, 13.313],
      [-186.49, -0.045 + s * 15.367, 13.281],
      [-179.516, -0.193 + s * 6.542, 11.903],
    ]) {
      block(x, z, 0.706, 0.704)
      b.box(m.brick, 0xf5dfd3, x, top - 1.314, z, 0.651, 2.412, 0.651, 3.45)
      b.box(m.stone, white, x, top - 0.064, z, 0.752, 0.128, 0.752)
      b.box(m.stone, 0xdbcdb6, x, top - 0.166, z, 0.661, 0.097, 0.663)
    }
  }
  // County pad 24621 has an oblique 6.68 x 3.29 m inner ring.
  // Set the low curb on this line, aligning the bed with the lawn's axis.
  const bed = new Masonry()
  const random = seeded(24621)
  const cx = 164.878,
    cz = -4.409
  block(cx, cz, 6.98, 3.745)
  bed.box(m.solid, 0x4e382c, 0, 0.403, 0, 6.68, 0.197, 3.29)
  for (const s of [-1, 1]) {
    bed.box(m.brick, clay, 0, 0.397, s * 1.657, 6.88, 0.322, 0.244, 3.41)
    bed.box(m.brick, clay, s * 3.329, 0.397, 0, 0.235, 0.322, 3.089, 3.41)
    bed.box(m.stone, white, 0, 0.599, s * 1.657, 6.934, 0.104, 0.293)
    bed.box(m.stone, white, s * 3.329, 0.599, 0, 0.289, 0.104, 3.061)
  }
  // Restrained relief for the memorial plaque. No invented dedication.
  bed.box(m.stone, 0xb8aa95, 0.412, 0.597, 0, 1.024, 0.214, 1.457)
  const insert = (d: number, w: number, y: number, tint: number) =>
    bed.geometry(m.metal, tint, new T.BoxGeometry(d, 0.032, w).rotateZ(0.236).translate(0.41, y, 0))
  insert(0.973, 1.343, 0.774, 0xa88a59)
  insert(0.916, 1.281, 0.789, 0x31312b)
  for (let i = 0; i < 132; i++) {
    const x = random() * 6.07 - 3.035,
      z = random() * 2.832 - 1.416
    if (Math.abs(x - 0.41) < 0.611 && Math.abs(z) < 0.88) continue
    const plant = new T.IcosahedronGeometry(1, 0).scale(
      0.12 + random() * 0.184,
      0.091 + random() * 0.133,
      0.119 + random() * 0.121,
    )
    bed.geometry(
      m.solid,
      random() < 0.5 ? 0x617331 : 0x3e5223,
      plant.rotateY(random() * 6).translate(x, 0.535, z),
    )
    for (let k = 0; k < 4; k++) {
      const y = 0.677 + random() * 0.12
      bed.geometry(
        m.solid,
        [0xc05f46, 0xe1aa39, 0x992324, 0xebd69d][i % 4],
        new T.IcosahedronGeometry(0.038 + random() * 0.017, 0)
          .scale(1, 0.766, 1)
          .translate(x + random() * 0.13, y, z + random() * 0.128),
      )
    }
  }
  b.append(bed, cx, 0, cz, 0.0356)
  // A bronze medallion centers the higher wall, above the hedge.
  const z = -4.45
  b.rod(m.metal, 0xac8e51, [174.16, 1.376, z], [174.242, 1.376, z], 0.296, 32)
  b.rod(m.metal, 0x414139, [174.139, 1.376, z], [174.17, 1.376, z], 0.279, 32)
  for (let i = -2; i <= 2; i++)
    b.box(m.metal, 0x9a8157, 174.136, 1.39, z + i * 0.046, 0.014, 0.246 - 0.021 * i * i, 0.02)
  // Slatted Adirondack chairs. Local front is -Z, matching camera yaw.
  const seat = new Masonry()
  const yellow = 0xe9b530,
    highlight = 0xffce42,
    gold = 0xb98120
  const board = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt: number,
    tint = yellow,
  ) => seat.geometry(m.solid, tint, new T.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z))
  for (const side of [-1, 1]) {
    board(side * 0.319, 0.228, 0.006, 0.046, 0.119, 0.851, 0.493, gold)
    board(side * 0.339, 0.284, -0.211, 0.056, 0.638, 0.126, 0, yellow)
    board(side * 0.351, 0.615, -0.054, 0.15, 0.049, 0.742, 0.018, highlight)
    board(side * 0.314, 0.487, 0.209, 0.055, 0.481, 0.079, 0.237, yellow)
    for (const y of [0.341, 0.543])
      seat.rod(m.metal, 0x967856, [side * 0.37, y, -0.214], [side * 0.365, y, -0.214], 0.01, 6)
  }
  for (let j = -3; j <= 3; j++) {
    const h = 0.732 - j * j * 0.013
    board(j * 0.084, 0.337 + h * 0.48, 0.214 + h * 0.132, 0.076, h, 0.039, 0.261, j % 2 ? yellow : highlight)
    const z = j * 0.079
    board(0, 0.392 - z * 0.184, z - 0.038, 0.611, 0.047, 0.069, 0.18, j % 2 ? yellow : highlight)
  }
  board(0, 0.347, -0.293, 0.668, 0.098, 0.048, 0.12, yellow)
  board(0, 0.565, 0.317, 0.713, 0.079, 0.049, 0.18, gold)
  board(0, 0.855, 0.385, 0.639, 0.062, 0.041, 0.18, gold)
  const chairs: Seat[] = []
  for (const [x, z, yaw] of chairSites) {
    const y = terrainSurface(x, z)
    b.append(seat, x, y, z, yaw)
    block(x, z, 0.956, 0.932)
    chairs.push({
      x,
      z,
      y: y + 0.414,
      yaw,
      standX: x - 0.957 * Math.sin(yaw),
      standZ: z - 0.957 * Math.cos(yaw),
    })
  }
  return chairs
}
