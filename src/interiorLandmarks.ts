import { crossroads } from './featureExhibits'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import type { program } from './interiorProgram'

// Shared hall equipment and documented display structures.
export function landmarks(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  building: CampusBuilding,
  layout: ReturnType<typeof program>,
  aisle: number,
  D: number,
) {
  const { wood, metal, plain, glass, rug, lamp } = m
  const { code } = building
  const { theme, entry, index, ceiling: h } = layout
  if (!entry && !(code === 'JMZ' && index === 2)) return
  const { color, wood: timber } = theme
  const stone = 0xece6d4,
    ink = 0x283134
  // The listening stations and literature rack share this case.
  const pedestal = (x: number, d: number, length: number) => {
    b.box(wood, timber, x, 0.427, d, length, 0.824, 0.457)
    b.box(metal, ink, x, 0.087, d, length + 0.019, 0.142, 0.476)
    b.box(plain, stone, x, 0.848, d, length + 0.064, 0.05, 0.529)
    b.box(lamp, stone, x, 0.812, d + 0.242, length, 0.019, 0.021)
    m.shadow(x, d, length + 0.256, 0.635)
    fit.solid(x, d, length + 0.065, 0.555)
  }
  if (code === 'JMZ') {
    // Listening stations with felt screens, headphones and a compact audio interface.
    const x = -3.85,
      z = 12.81
    pedestal(x, z, 2.566)
    for (const s of [-1, 1]) {
      const u = x + s * 0.611
      b.box(rug, color, u, 1.358, z - 0.247, 1.191, 0.954, 0.083)
      b.box(metal, ink, u, 1.031, z - 0.079, 0.081, 0.274, 0.111)
      b.box(plain, ink, u, 1.249, z - 0.077, 0.582, 0.374, 0.036)
      b.box(plain, 0x1c2329, u, 1.249, z - 0.052, 0.527, 0.333, 0.021)
      const line = new T.TorusGeometry(0.102, 0.016, 6, 16, Math.PI).translate(u + 0.335, 1.132, z + 0.007)
      b.geometry(metal, 0x414344, line)
      for (const a of [-1, 1]) b.box(plain, ink, u + 0.335 + 0.102 * a, 1.111, z + 0.007, 0.049, 0.104, 0.087)
      b.box(metal, ink, u, 0.912, z + 0.087, 0.395, 0.068, 0.118)
      for (let n = -2; n <= 2; n++)
        b.box(metal, 0xafab98, u + n * 0.052, 0.915, z + 0.153, 0.023, 0.023, 0.017)
    }
  } else if (code === 'HJP' && entry) {
    // The timber-backed display faces into the Global Commons, clear of both side doors.
    const x = 9.827,
      d = 4.831
    const display = new Masonry()
    crossroads(display, m, 0, 0, h)
    b.append(display, x, 0, d, Math.PI)
    fit.solid(x - 0.097, d, 0.283, 5.76)
  } else if (code === 'TLF') {
    // Side reference shelf flanking the link to Key. Leave the centerline open.
    if (entry)
      for (const s of [-1, 1]) {
        const x = s * (aisle - 0.929)
        fit.books(x, -D + 0.518, 1.419)
      }
  }
  if (code === 'LEE' && entry) {
    // Communications rail with low privacy returns between consultation bays.
    for (let j = -1; j <= 1; j++) {
      const x = j * 1.53
      b.box(glass, 0x9fb5bc, x, 1.498, -0.391, 0.031, 0.867, 0.792)
      for (const k of [-1, 1]) b.box(metal, ink, x, 1.494, -0.391 + k * 0.384, 0.034, 0.879, 0.026)
      b.box(metal, ink, x, 1.923, -0.391, 0.053, 0.026, 0.813)
      if (j !== 0) {
        b.box(plain, 0xd6cebc, x * 0.516, 1.064, -0.109, 0.242, 0.021, 0.207)
        b.box(metal, 0x4f5855, x * 0.516, 1.087, -0.109, 0.174, 0.024, 0.134)
      }
    }
  } else if (code === 'MIT') {
    const x = 4.639,
      z = 1.69
    pedestal(x, z, 1.984)
    for (let k = 0; k < 4; k++) {
      const u = x - 0.635 + k * 0.422
      for (let j = 0; j < 3; j++) {
        const y = 0.991 + 0.139 * j,
          d = z + 0.137 - 0.113 * j
        b.box(plain, [0x903436, 0x475c6b, 0x667758, 0xd29a45][(j + k) % 4], u, y, d, 0.244, 0.272, 0.032)
        b.box(plain, 0xe5e3d6, u + 0.005, y + 0.138, d, 0.237, 0.009, 0.026)
        b.box(glass, 0xa8c6cf, u, y - 0.079, d + 0.043, 0.337, 0.136, 0.039)
        b.box(metal, ink, u, y - 0.138, d + 0.043, 0.367, 0.026, 0.091)
      }
    }
  }
}
