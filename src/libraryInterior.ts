import { pattern, type Masonry } from './archMesh'
import type { furnishings } from './interiorFurniture'
import type { interiorMaterials } from './interiorMaterials'
import type { program } from './interiorProgram'

type Rect = (x: number, z: number, w: number, d: number) => void
export function libraryInterior(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  block: Rect,
  marker: (x: number, z: number, w: number, d: number, label: string) => void,
  layout: ReturnType<typeof program>,
  floor: string,
) {
  const { ceiling: h } = layout
  const { plain, wood, rug, metal, glass, lamp } = m
  const ivory = 0xe8e6de,
    ink = 0x353941,
    oak = 0x9b6240

  // The long east block and shorter north/south returns create different study
  // areas on each level. Place furniture in the open bays between numbered rooms.
  if (floor !== '1') {
    if (floor === '2') return
    if (floor === '4') {
      marker(30.84, 17.39, 10, 25, 'Reading Room')
      for (const x of [27, 28.25, 33.4, 34.65]) fit.chair(x, 32.68, 1, true)
      return
    }
    if (floor === '6' || floor === '7')
      for (const side of [-1, 1]) {
        const z = side < 0 ? -17.51 : -17.29
        for (const end of [-1, 1]) {
          const x = 25.47 * side
          fit.chair(x, z + end * 0.843, end, true)
          b.box(rug, 0x5a6971, x, 0.92, z + end * 1.197, 1.174, 1.36, 0.106)
          block(x, z + end * 1.197, 1.174, 0.106)
        }
      }
    const [x, z] = floor === '5' ? [14, 26.2] : floor === '6' ? [31, 20.6] : [-30.9, 12.7]
    marker(x, z, 10, 4, 'Quiet study')
    for (const dx of [-3, 0, 3]) fit.table(x + dx, z, 'light')
    if (floor !== '6') {
      for (const dx of [-3.2, -1.9, 1.9, 3.2]) fit.chair(x + dx, z + 3.22, 1, true)
      for (const dx of [-4.78, 4.78]) fit.plant(x + dx, z + 3.1, 0.84)
    }
    return
  }
  // Inner glass line of the projecting vestibule. Two outward lanes share
  // the entry with the wider central approach through the book detectors.
  for (const side of [-1, 1]) {
    for (const edge of [1.06, 2.41]) {
      const x = side * edge,
        z = 32.13
      b.box(metal, ink, x, 0.094, z, 0.152, 0.188, 0.669)
      b.box(glass, 0xc5d0ce, x, 0.817, z, 0.051, 1.31, 0.524)
      b.box(metal, 0x827d71, x, 1.494, z, 0.092, 0.061, 0.555)
      b.box(lamp, 0x7ee999, x, 1.507, z + 0.28, 0.055, 0.021, 0.01)
      for (const k of [-1, 1]) b.box(metal, 0x9c978c, x, 0.831, z + k * 0.261, 0.076, 1.34, 0.048)
      block(x, z, 0.154, 0.671)
    }
    const x = side * 4.39
    b.box(glass, 0xdce5e1, x, 1.24, 32.49, 3.65, 2.45, 0.035)
    for (let i = 0; i < 4; i++) b.box(wood, oak, side * (2.56 + i * 1.22), 1.24, 32.49, 0.1, 2.48, 0.139)
    for (const y of [0.12, 1.05, 2.43]) b.box(wood, oak, x, y, 32.49, 3.73, 0.104, 0.148)
    block(x, 32.49, 3.74, 0.14)
  }
  b.box(plain, ivory, 0, (h + 2.46) / 2, 32.49, 12.48, h - 2.46, 0.27)
  b.box(wood, oak, 0, 2.46, 32.49, 12.48, 0.081, 0.32)

  function column(x: number, z: number) {
    b.box(plain, ivory, x, h / 2, z, 0.54, h, 0.544)
    b.box(metal, ink, x, 0.092, z, 0.557, 0.184, 0.559)
    block(x, z, 0.56, 0.56)
    m.shadow(x, z, 0.65, 0.65)
  }
  for (const x of [-24.35, -6.36, 4.42, 24.4])
    for (const z of [12.47, 25.53]) column(x === 4.42 && z === 12.47 ? 2.47 : x, z)
  // The printed wall behind the single desks faces inward into quiet study.
  const letters = m.surfaceMap(
    pattern(768, 96, (ctx) => {
      ctx.fillStyle = '#eae9df'
      ctx.fillRect(0, 0, 768, 96)
      ctx.fillStyle = '#434646'
      ctx.font = 'bold 85px Arial,sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Q   U   I   E   T', 384, 80)
    }),
  )
  b.face(
    letters,
    0xffffff,
    [
      [-27.145, 2.331, 11.91],
      [-27.145, 2.331, 16.37],
      [-27.145, 2.908, 16.37],
      [-27.145, 2.908, 11.91],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  )
  for (const z of [9.35, 18.92]) fit.table(-31.87, z)
  // The guide shows a printer bank opposite the public computers. Add
  // wheeled drawers under the glass bed and a raised feeder at the rear.
  for (const x of [-16.7, -15.59, -14.48]) {
    b.box(plain, 0xd8d7cd, x, 0.511, -1.366, 0.923, 0.882, 0.79)
    b.box(metal, ink, x, 0.076, -1.366, 0.896, 0.116, 0.747)
    for (let j = 0; j < 3; j++) {
      b.box(plain, ivory, x, 0.232 + j * 0.173, -0.969, 0.878, 0.159, 0.042)
      b.box(metal, ink, x, 0.268 + j * 0.173, -0.937, 0.311, 0.037, 0.025)
    }
    b.box(metal, ink, x, 0.803, -0.952, 0.771, 0.15, 0.041)
    b.box(glass, 0x9bacb0, x, 0.952, -1.366, 0.867, 0.041, 0.753)
    b.box(plain, ivory, x, 1.054, -1.373, 0.886, 0.176, 0.739)
    b.box(metal, ink, x - 0.128, 1.154, -1.427, 0.537, 0.041, 0.526)
    b.box(plain, 0xa2bbbf, x + 0.237, 1.031, -0.979, 0.212, 0.093, 0.028)
    block(x, -1.366, 0.927, 0.82)
    m.shadow(x, -1.366, 1.062, 0.965)
  }
  for (const x of [-20.61, -11.74, -9.62]) {
    b.box(wood, 0x6b4634, x, 1.629, -1.883, 1.083, 1.303, 0.069)
    m.art(b, x, 1.629, -1.844, 1.01, 1.223)
  }

  marker(0, 20.1, 9.2, 8.31, 'Popular reading')
  b.box(rug, 0x837d70, 0, 0.004, 20.1, 9.2, 0.009, 8.31, 1.85)
  for (const side of [-1, 1]) {
    for (const z of [17.57, 22.84]) fit.books(side * 3.11, z, 2.76, true)
    for (const dx of [2.53, 3.68]) fit.chair(side * dx, 20.2, 1, true)
    fit.plant(side * 4.68, 22.81, 0.78)
  }
  // Service counter wraps the corner beside the open computer floor.
  // The service offices themselves have a separate, closed footprint.
  marker(5.4, 6.3, 3.6, 12.55, 'Library Services Desk')
  for (const [x, z, w, d] of [
    [5.74, 5.11, 0.91, 10.88],
    [7.93, 11.03, 5.29, 0.938],
  ]) {
    b.box(wood, oak, x, 0.5, z, w, 0.966, d)
    b.box(metal, ink, x, 0.065, z, w + 0.016, 0.132, d + 0.016)
    b.box(plain, ivory, x, 1.012, z, w + 0.111, 0.066, d + 0.111)
    block(x, z, w + 0.111, d + 0.111)
    m.shadow(x, z, w + 0.39, d + 0.286)
  }
  for (let j = 0; j < 12; j++) {
    const z = 0.1 + j * 0.907
    b.box(wood, 0x72422a, 5.276, 0.54, z, 0.026, 0.856, 0.021)
    if (j % 3 !== 1) continue
    b.box(metal, ink, 5.68, 1.069, z, 0.202, 0.045, 0.414)
    b.box(metal, ink, 5.68, 1.211, z, 0.056, 0.254, 0.076)
    b.box(metal, ink, 5.57, 1.421, z, 0.069, 0.382, 0.673)
    b.box(plain, 0x394248, 5.606, 1.421, z, 0.011, 0.349, 0.647)
    b.box(metal, ink, 5.991, 1.056, z, 0.135, 0.022, 0.424)
  }
  b.box(plain, ink, 6.024, h - 0.3, 5.16, 1.61, 0.6, 11.21)
  b.box(plain, ink, 7.87, h - 0.3, 11.28, 5.302, 0.6, 1.04)
  m.sign('Library Services', 5.211, h - 0.303, 6.19, 3.945, 0.504, -Math.PI / 2)
  m.sign('Library Services', 7.87, h - 0.303, 11.812, 3.945, 0.504)
  for (const z of [1.36, 5.57, 9.77]) {
    b.box(wood, 0x845134, 9.23, 0.535, z, 0.802, 1.069, 3.68)
    for (const y of [0.21, 0.53, 0.85])
      for (let i = 0; i < 6; i++) {
        const v = z + (i - 2.5) * 0.599
        b.box(wood, 0xb57855, 8.812, y, v, 0.033, 0.307, 0.576)
        b.box(metal, ink, 8.776, y + 0.057, v, 0.038, 0.021, 0.17)
      }
    block(9.23, z, 0.91, 3.69)
  }
  // Two self-check screens beside the main approach, between the public
  // computers and staff desk. Leave a clear sightline to the west opening.
  for (const z of [4.23, 6.24]) {
    const x = -2.74
    b.box(metal, ink, x, 0.45, z, 0.66, 0.9, 1.12)
    b.box(plain, ivory, x, 0.931, z, 0.784, 0.064, 1.16)
    b.box(metal, ink, x - 0.2, 1.161, z, 0.115, 0.394, 0.098)
    b.box(metal, ink, x - 0.194, 1.423, z, 0.092, 0.515, 0.786)
    b.box(plain, 0x42636a, x - 0.144, 1.423, z, 0.014, 0.477, 0.743)
    b.box(metal, 0x695e55, x + 0.061, 0.968, z, 0.307, 0.011, 0.334)
    block(x, z, 0.795, 1.17)
  }
  // Transom and paired open leaves between the east and west blocks.
  // The narrow mullions leave four independent passages at the joint.
  for (const [x, w] of [
    [-15.76, 22.48],
    [6.8, 5.96],
  ]) {
    b.box(plain, ivory, x, h / 2, -2, w, h, 0.188)
    b.box(metal, ink, x, 0.085, -2, w, 0.17, 0.204)
    block(x, -2, w, 0.205)
  }
  b.box(plain, ivory, -0.35, (h + 2.334) / 2, -2, 8.36, h - 2.334, 0.204)
  for (const x of [-4.47, -2.89, -1.23, 1.28, 3.762]) {
    b.box(metal, ink, x, 1.18, -2, 0.113, 2.36, 0.198)
    if (Math.abs(x) > 1.8) {
      b.box(glass, 0xb1c7ce, x, 1.18, -2.558, 0.041, 2.192, 1.01)
      b.box(metal, ink, x, 1.18, -3.074, 0.069, 2.235, 0.072)
      for (const y of [0.113, 1.048, 2.274]) b.box(metal, ink, x, y, -2.558, 0.089, 0.072, 1.072)
      block(x, -2.558, 0.12, 1.11)
    }
    block(x, -2, 0.12, 0.208)
  }

  // The Forum's orange and red wall graphic and the study lounge make the
  // transition to open seating at the end of the long periodicals aisle.
  const mural = m.surfaceMap(
    pattern(768, 448, (ctx) => {
      ctx.fillStyle = '#f4f0e8'
      ctx.fillRect(0, 0, 768, 448)
      const band = (offset: number, tint: string) => {
        ctx.strokeStyle = tint
        ctx.lineWidth = 83
        ctx.beginPath()
        ctx.moveTo(-14, 147 + offset)
        ctx.bezierCurveTo(200, 387 + offset, 309, 293 + offset, 390, 185 + offset)
        ctx.bezierCurveTo(466, 79 + offset, 670, 269 + offset, 780, 7 + offset)
        ctx.stroke()
      }
      band(-52, '#f7b610')
      band(26, '#cf1734')
      band(102, '#2e3a5c')
      ctx.fillStyle = '#28262c'
      ctx.font = 'bold 60px Arial,sans-serif'
      ctx.fillText('Idea Forum', 375, 82, 313)
    }),
  )
  b.face(
    mural,
    0xffffff,
    [
      [-6.025, 0.162, -12.011],
      [-2.45, 0.162, -12.011],
      [-2.45, 2.32, -12.011],
      [-6.025, 2.32, -12.011],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  )
  b.box(metal, ink, -5.14, 1.822, -11.962, 1.35, 0.793, 0.061)
  m.sign('Financial Wellness Hub', -5.14, 1.822, -11.922, 1.302, 0.294)
  for (const x of [-5.42, -4.32, -3.22]) fit.chair(x, -11.413, -1, true)
  marker(8.78, -16, 11.9, 13.6, 'Open study')
  b.box(rug, 0x77736e, 12.32, 0.004, -19.3, 28, 0.009, 34, 1.95)
  for (const z of [-6.36, -26.91])
    for (const x of [4.41, 6.26, 11.24, 13.09, 18.07, 19.92]) fit.table(x, z, 'computer', z < -20 ? -1 : 1)
  for (const x of [6.34, 13.12, 20.02]) {
    for (const z of [-12.32, -17.23, -22.14]) {
      for (const dx of [-0.89, 0.89]) fit.table(x + dx, z)
    }
    for (const z of [-9, -24.3]) {
      b.box(metal, 0xd2ccbf, x, h - 0.156, z, 0.301, 0.245, 15.184)
      b.box(lamp, 0xfff5d8, x, h - 0.292, z, 0.252, 0.031, 15.141)
    }
  }
  for (const x of [2.65, 10.04, 16.8, 24.47]) for (const z of [-9.47, -24.82]) column(x, z)
  for (const x of [3.66, 4.8, 8.81, 9.95, 14.57, 15.71]) fit.chair(x, -30.38, -1, true)
  // Sloped front lips and individual issue pockets distinguish the light
  // metal newspaper racks from the spine-out shelving at the rear.
  for (const z of [-8.24, -15.67, -23.1, -30.53]) {
    block(26.47, z, 0.696, 6.754)
    b.box(metal, 0xb4ad99, 26.65, 1.173, z, 0.27, 2.346, 6.748)
    for (let j = 0; j < 5; j++) {
      const y = 0.22 + j * 0.412
      b.box(metal, 0xc4beaa, 26.443, y, z, 0.545, 0.05, 6.748)
      b.box(metal, 0xdfd9c9, 26.14, y + 0.059, z, 0.054, 0.129, 6.748)
      for (let k = 0; k < 19; k++) {
        const v = z + (k - 9) * 0.347
        if ((k + 5 * j) % 7 === 0) continue
        const color = [ivory, 0xe3d4ba, 0xd9c8a9, 0x9aa4a6, 0xf6f3ea][(j + k) % 5]
        b.box(plain, color, 26.277, y + 0.178, v, 0.116, 0.302, 0.253)
        b.box(plain, (j + k) % 2 ? ink : 0x6e3231, 26.215, y + 0.276, v, 0.009, 0.036, 0.213)
      }
    }
    for (let j = -3; j <= 3; j++) b.box(metal, 0xc1bcaa, 26.413, 1.173, z + j * 1.12, 0.562, 2.346, 0.036)
  }
  for (const x of [-18, -10, -2, 6, 14, 22]) fit.books(x, -34.91, 6.49)
}
