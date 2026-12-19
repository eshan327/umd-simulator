import { crossroads } from './featureExhibits'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import type { program } from './interiorProgram'

// These small original exhibits and fittings interpret the activities of the
// departments. They are not reproductions of university art or signage.
export function landmarks(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  building: CampusBuilding,
  layout: ReturnType<typeof program>,
  aisle: number,
  cross: number,
  D: number,
) {
  const { wood, metal, plain, glass, rug, lamp } = m
  const { code } = building
  const { theme, entry, index, ceiling: h, roomWidth: w } = layout
  if (!entry && code !== 'MCK' && !(code === 'JMZ' && index === 2)) return
  const { color, wood: timber } = theme
  const stone = 0xece6d4,
    ink = 0x283134,
    bronze = 0xaf884b
  const side = layout.twinWings ? 3.22 : 0
  // First corridor reveal beside a room opening. Every addition is in the
  // solid half of the corridor bay, leaving the signs and doorway visible.
  const mount = aisle + side + (w - 3.45) * 0.25,
    z = -cross + 0.455
  const pedestal = (x: number, d: number, length: number) => {
    b.box(wood, timber, x, 0.427, d, length, 0.824, 0.457)
    b.box(metal, ink, x, 0.087, d, length + 0.019, 0.142, 0.476)
    b.box(plain, stone, x, 0.848, d, length + 0.064, 0.05, 0.529)
    b.box(lamp, stone, x, 0.812, d + 0.242, length, 0.019, 0.021)
    m.shadow(x, d, length + 0.256, 0.635)
    fit.solid(x, d, length + 0.065, 0.555)
  }
  if (code === 'ADM' && entry) {
    // A small section model of the Mall, with the library at the west end.
    const x = mount
    pedestal(x, z, 2.562)
    b.box(plain, 0x778b47, x, 0.893, z, 2.438, 0.041, 0.44)
    b.box(plain, 0xc7b98d, x, 0.917, z, 2.304, 0.011, 0.087)
    b.box(plain, 0x78b4ba, x + 0.213, 0.933, z, 0.48, 0.025, 0.064)
    for (let k = 0; k < 10; k++) {
      for (const s of [-1, 1]) {
        const u = x - 0.936 + 0.202 * k,
          d = z + s * 0.133
        b.rod(wood, 0x4e3426, [u, 0.912, d], [u, 1.021, d], 0.009, 5)
        b.geometry(
          plain,
          k % 4 === 0 ? 0x857f35 : 0x416639,
          new T.IcosahedronGeometry(0.043, 1).translate(u, 1.035, d),
        )
      }
    }
    for (const s of [-1, 1]) {
      const u = x + s * 1.096
      b.box(plain, 0xaa5d42, u, 1.021, z, 0.191, 0.21, 0.386)
      b.box(plain, 0x645348, u, 1.134, z, 0.207, 0.04, 0.397)
      for (let i = -2; i <= 2; i++) {
        b.rod(
          plain,
          stone,
          [u - s * 0.111, 0.912, z + i * 0.063],
          [u - s * 0.111, 1.125, z + i * 0.063],
          0.016,
          7,
        )
      }
    }
    // Tiny balustrade, steps, cupola and fountain plumes in the scale model.
    for (let i = 0; i < 5; i++)
      b.box(plain, stone, x - 1.017 + 0.018 * i, 0.966 - 0.009 * i, z, 0.057, 0.012, 0.196)
    for (let i = 0; i < 4; i++)
      b.rod(plain, 0xc1dfed, [x + 0.041 + i * 0.107, 0.941, z], [x + 0.041 + i * 0.107, 0.968, z], 0.005, 5)
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI * 0.25
      b.rod(
        plain,
        stone,
        [x + 1.098 + 0.026 * Math.cos(a), 1.143, z + 0.026 * Math.sin(a)],
        [x + 1.098 + 0.026 * Math.cos(a), 1.213, z + 0.026 * Math.sin(a)],
        0.006,
        5,
      )
    }
    b.geometry(metal, 0x49736e, new T.ConeGeometry(0.045, 0.061, 8).translate(x + 1.098, 1.236, z))
    b.box(glass, 0xe3f3ff, x, 1.075, z, 2.481, 0.426, 0.489)
  } else if (code === 'JMZ') {
    // Listening stations with felt screens, headphones and a compact audio interface.
    const x = -mount - 1.543
    pedestal(x, z, 2.566)
    for (const s of [-1, 1]) {
      const u = x + s * 0.611
      b.box(rug, color, u, 1.358, z - 0.247, 1.191, 0.954, 0.083)
      b.box(metal, ink, u, 1.031, z - 0.079, 0.081, 0.274, 0.111)
      b.box(plain, ink, u, 1.249, z - 0.077, 0.582, 0.374, 0.036)
      b.box(plain, 0x537483, u, 1.249, z - 0.052, 0.527, 0.333, 0.021)
      for (let k = -10; k <= 10; k++) {
        const v = k * 0.021
        b.box(
          plain,
          stone,
          u + v,
          1.257,
          z - 0.037,
          0.012,
          0.031 + 0.181 * Math.abs(Math.sin(k * 0.724 + s)) * (1 - Math.abs(v) * 2.3),
          0.009,
        )
      }
      const line = new T.TorusGeometry(0.102, 0.016, 6, 16, Math.PI).translate(u + 0.335, 1.132, z + 0.007)
      b.geometry(metal, 0x414344, line)
      for (const a of [-1, 1]) b.box(plain, ink, u + 0.335 + 0.102 * a, 1.111, z + 0.007, 0.049, 0.104, 0.087)
      b.box(metal, ink, u, 0.912, z + 0.087, 0.395, 0.068, 0.118)
      for (let n = -2; n <= 2; n++)
        b.box(metal, 0xafab98, u + n * 0.052, 0.915, z + 0.153, 0.023, 0.023, 0.017)
    }
  } else if (code === 'HJP' && entry) {
    // The timber-backed display faces into the Global Commons, clear of both side doors.
    const x = -aisle - w + 0.151,
      d = cross + layout.depth * 0.5
    crossroads(b, m, x, d, h)
    fit.solid(x + 0.091, d, 0.252, 5.76)
    // Small suspended textiles, based on the bunting in Maryland Global's atrium view.
    for (let i = 0; i < 23; i++) {
      const x = (i - 11) * 0.392
      const y = (u: number) => h - 0.568 + 0.009 * u * u
      b.rod(
        metal,
        ink,
        [x - 0.196, y(x - 0.196), -cross + 0.145],
        [x + 0.196, y(x + 0.196), -cross + 0.145],
        0.005,
        4,
      )
      b.box(
        rug,
        [0x884139, 0xe8ba53, 0x36717a, 0x6f8f5b, 0x374268, 0x973131, 0xe1ccac][i % 7],
        x,
        y(x) - 0.124,
        -cross + 0.145,
        0.153,
        0.248,
        0.016,
      )
    }
  } else if (code === 'SYM') {
    const x = -mount
    pedestal(x, z, 1.643)
    for (let n = -1; n <= 1; n++) {
      const u = x + n * 0.486
      b.box(wood, 0x916741, u, 1.331, z - 0.087, 0.465, 0.744, 0.081)
      b.box(plain, 0xf0e5c4, u, 1.331, z - 0.039, 0.435, 0.711, 0.027)
      b.rod(wood, 0x735b2e, [u - 0.051, 1.099, z - 0.011], [u + 0.056, 1.657, z - 0.011], 0.0064, 5)
      for (let j = 0; j < 8; j++) {
        const s = j % 2 === 0 ? 1 : -1
        b.geometry(
          plain,
          [0x557237, 0x8b843b, 0x315432][(index + j) % 3],
          new T.SphereGeometry(0.054, 8, 5)
            .scale(0.527 + n * 0.12, 1.39, 0.174)
            .rotateZ(-s * 0.893)
            .translate(u - 0.048 + j * 0.011 + s * 0.062, 1.127 + j * 0.066, z + 0.003),
        )
      }
      b.box(plain, 0xb5a175, u + 0.124, 1.029, z - 0.011, 0.14, 0.065, 0.016)
    }
  } else if (code === 'CHC') {
    // Long continuous map cabinets under a latitude/longitude relief.
    const x = mount
    pedestal(x, z, 1.88)
    for (let k = 0; k < 5; k++) {
      b.box(wood, 0x8e6947, x, 0.194 + k * 0.128, z + 0.236, 1.755, 0.106, 0.048)
      for (const s of [-1, 1])
        b.box(metal, bronze, x + s * 0.536, 0.195 + k * 0.128, z + 0.279, 0.127, 0.031, 0.053)
    }
    b.rod(metal, bronze, [x, 0.884, z], [x, 1.166, z], 0.047, 10)
    b.geometry(plain, 0x3a686e, new T.SphereGeometry(0.321, 26, 21).translate(x, 1.379, z))
    for (let k = 0; k < 8; k++)
      b.geometry(
        metal,
        0xbaa871,
        new T.TorusGeometry(0.325, 0.006, 4, 28)
          .rotateY(k * 0.3927)
          .rotateZ(0.412)
          .translate(x, 1.379, z),
      )
    for (let i = -2; i <= 2; i++)
      b.geometry(
        metal,
        0xccac65,
        new T.TorusGeometry(Math.sqrt(0.324 ** 2 - (i * 0.104) ** 2), 0.004, 4, 32)
          .rotateX(Math.PI / 2)
          .translate(0, i * 0.104, 0)
          .rotateZ(0.412)
          .translate(x, 1.379, z),
      )
    for (const t of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const u = x + t * 0.579 + k * 0.027
        b.rod(
          plain,
          0xeae2cb,
          [u, 0.911 + k * 0.067, z - 0.178],
          [u, 0.911 + k * 0.067, z + 0.175],
          0.036,
          10,
        )
        b.rod(wood, 0x774534, [u, 0.911 + k * 0.067, z - 0.011], [u, 0.911 + k * 0.067, z + 0.017], 0.037, 10)
      }
  } else if (code === 'KEY') {
    const x = mount
    pedestal(x, z, 1.963)
    for (const s of [-1, 1]) {
      const frame = new Masonry()
      frame.box(wood, timber, 0, 0, 0, 0.698, 0.848, 0.071)
      frame.box(plain, 0xf5e1b9, 0, 0, 0.044, 0.623, 0.771, 0.027)
      for (let k = 0; k < 12; k++)
        frame.box(
          plain,
          0x866e54,
          -0.031 + 0.031 * Math.sin(k),
          0.283 - k * 0.042,
          0.066,
          0.347 + 0.111 * Math.cos(k),
          0.008,
          0.013,
        )
      frame.rod(plain, 0x924032, [0.165, -0.256, 0.064], [0.165, -0.256, 0.079], 0.042, 16)
      b.append(frame, x + s * 0.441, 1.359, z - 0.074, -s * 0.119)
    }
  } else if (code === 'WDS') {
    const x = -mount
    pedestal(x, z, 1.612)
    for (let k = 0; k < 5; k++) {
      const u = x - 0.616 + k * 0.306,
        y = 0.895
      for (let j = 0; j < 6; j++)
        b.box(
          plain,
          [0x553a2e, 0x7e5534, 0xb57346, 0x946d50, 0xd3a26b, 0xb88866][j],
          u,
          y + 0.042 + j * 0.087,
          z,
          0.307,
          0.087,
          0.312,
        )
      for (let j = 0; j < 12; j++)
        b.geometry(
          plain,
          0xe0c392,
          new T.IcosahedronGeometry(0.013 + (j % 3) * 0.009).translate(
            u + 0.11 * Math.cos(k * 2 + j),
            y + 0.276 + 0.2 * Math.sin(j * 7),
            z + 0.149,
          ),
        )
    }
    b.box(glass, 0xebf7f5, x, 1.174, z, 1.581, 0.607, 0.397)
  } else if (code === 'TLF') {
    // Side reference shelf flanking the link to Key. Leave the centerline open.
    if (entry)
      for (const s of [-1, 1]) {
        const x = s * (aisle - 0.929)
        fit.books(x, -D + 0.518, 1.419)
      }
  } else if (code === 'MMH') {
    const x = mount,
      d = cross - 0.48
    // Acoustic baffles arranged as a standing waveform beside the central theatre.
    b.box(wood, timber, x, 1.404, d, 2.093, 1.314, 0.146)
    for (let i = -13; i <= 13; i++) {
      const v = Math.sin((i + index) * 0.547) * Math.cos(i * 0.104)
      b.box(
        rug,
        Math.abs(v) > 0.636 ? 0xc7c19e : color,
        x + i * 0.069,
        1.515,
        d - 0.113,
        0.049,
        0.192 + 0.778 * Math.abs(v),
        0.163,
      )
    }

    fit.solid(x, d, 2.14, 0.415)
  } else if (code === 'SKN') {
    const x = -mount
    pedestal(x, z, 1.939)
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 0.56
      b.box(plain, stone, u, 0.936, z, 0.353, 0.115, 0.356)
      b.rod(plain, stone, [u, 0.992, z], [u, 1.648, z], 0.099, 16)
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6,
          v = u + 0.099 * Math.cos(a),
          t = z + 0.099 * Math.sin(a)
        b.rod(plain, 0xcebfa4, [v, 0.998, t], [v, 1.628, t], 0.009, 4)
      }
      b.box(plain, stone, u, 1.701, z, 0.319, 0.071, 0.316)
      b.rod(plain, 0xe5d2b1, [u, 1.598, z], [u, 1.672, z], 0.127 + i * 0.014, 14)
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
    const x = mount
    pedestal(x, z, 1.984)
    for (let k = 0; k < 4; k++) {
      const u = x - 0.635 + k * 0.422
      for (let j = 0; j < 3; j++) {
        const y = 0.991 + 0.139 * j,
          d = z + 0.137 - 0.113 * j
        b.box(plain, [0x903436, 0x475c6b, 0x667758, 0xd29a45][(j + k) % 4], u, y, d, 0.244, 0.272, 0.032)
        b.box(plain, stone, u, y + 0.077, d + 0.018, 0.182, 0.03, 0.006)
        for (let n = 0; n < 4; n++)
          b.box(
            plain,
            0xefe7d2,
            u + 0.008 * n,
            y + 0.036 - 0.016 * n,
            d + 0.019,
            0.165 - 0.016 * n,
            0.006,
            0.005,
          )
        b.box(plain, 0xe5e3d6, u + 0.005, y + 0.138, d, 0.237, 0.009, 0.026)
        b.box(glass, 0xa8c6cf, u, y - 0.079, d + 0.043, 0.337, 0.136, 0.039)
        b.box(metal, ink, u, y - 0.138, d + 0.043, 0.367, 0.026, 0.091)
      }
    }
  } else if (code === 'MCK') {
    if (entry) {
      // Espresso machine and two grinders on the café worktop.
      const cafe = layout.plan.suites.find((r) => r.number === '1137')!
      const x = aisle + cafe.x,
        d = cross + cafe.z + 1.42
      b.box(metal, 0xbab8aa, x, 1.326, d, 1.131, 0.52, 0.453)
      b.box(metal, ink, x, 1.288, d - 0.235, 1.046, 0.253, 0.028)
      for (let i = -1; i <= 1; i++) {
        const u = x + i * 0.306
        b.rod(metal, 0xd5d3c8, [u, 1.318, d - 0.281], [u, 1.452, d - 0.281], 0.054, 8)
        b.rod(metal, ink, [u, 1.359, d - 0.286], [u + 0.071, 1.359, d - 0.426], 0.021, 6)
        b.box(lamp, 0xb2df99, u, 1.485, d - 0.231, 0.06, 0.033, 0.021)
        b.rod(plain, stone, [u, 1.079, d - 0.291], [u, 1.172, d - 0.291], 0.052, 12)
      }
      for (const s of [-1, 1]) {
        const u = x + s * 1.635
        b.box(plain, ink, u, 1.211, d, 0.244, 0.322, 0.28)
        b.rod(glass, 0xb7b1a2, [u, 1.378, d], [u, 1.62, d], 0.105, 14)
        b.rod(wood, 0x4b3121, [u, 1.383, d], [u, 1.551, d], 0.099, 14)
        b.rod(metal, ink, [u, 1.62, d], [u, 1.642, d], 0.118, 14)
      }
    } else if (index === 3) {
      fit.readingCarpet(0, -cross - layout.depth / 2, 2 * aisle, layout.depth)
    }
  }
}
