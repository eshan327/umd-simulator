import { landmarks } from './interiorLandmarks'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import type { program } from './interiorProgram'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import { seeded } from './world'

type Palette = ReturnType<typeof interiorMaterials>
const brass = 0xc39f58,
  ivory = 0xf5efdf,
  iron = 0x233234

// Materials in each entrance continue the architectural vocabulary of that precinct.
// These details are a visual interpretation, not an inventory of campus artworks.
export function hallDetails(
  b: Masonry,
  m: Palette,
  fit: ReturnType<typeof furnishings>,
  building: CampusBuilding,
  layout: ReturnType<typeof program>,
  aisle: number,
  cross: number,
  D: number,
) {
  const { plain, wood, metal, lamp, rug } = m
  const { seed, index, theme, entry, loft, ceiling: h } = layout
  const { color, wood: walnut } = theme
  const { code } = building
  landmarks(b, m, fit, building, layout, aisle, cross, D)
  const rand = seeded(seed * 337 + index * 1089)
  // Day-to-day corridor fittings have different positions and finishes
  // in a brick academic wing, a study floor and a glass atrium.
  const deep = layout.depth > 10.081
  const clear = layout.twinWings || layout.halls?.west
  if (clear && deep && code !== 'JMZ') {
    const x = -aisle + 0.297,
      z = cross + 1.92
    for (let j = 0; j < 3; j++) {
      const p = z + j * 0.581
      b.box(plain, [0x54564d, 0x476284, 0x466456][j], x, 0.405, p, 0.443, 0.793, 0.557)
      b.box(metal, 0x999c94, x, 0.823, p, 0.467, 0.047, 0.567)
      b.box(plain, 0x242923, x, 0.853, p, 0.298, 0.016, 0.356)
      b.box(metal, 0x626460, x + 0.223, 0.686, p, 0.012, 0.022, 0.478)
      m.shadow(x, p, 0.481, 0.674)
    }
    fit.solid(x, z + 0.584, 0.46, 1.732)
  }
  if ((layout.halls?.west || layout.twinWings) && layout.depth > 8.8 && code !== 'JMZ') {
    const x = -(aisle - 0.081),
      z = cross + layout.depth * (code === 'ESJ' ? 0.305 : 0.371)
    // Brushed aluminum notice frame with individual thumbtacks and paper edges.
    b.box(metal, 0x6b6966, x, 1.542, z, 0.104, 1.154, 2.031)
    b.box(rug, 0xa48667, x + 0.057, 1.542, z, 0.048, 1.101, 1.969)
    for (let k = 0; k < 13; k++) {
      const u = z - 0.791 + (k % 6) * 0.307 + 0.07 * rand(),
        v = 1.827 - Math.floor(k / 6) * 0.307 + rand() * 0.073
      const tone = [0xf3f2e7, 0xe8daa5, 0xf3e9dd, 0xddddd1, 0xc8d8db][k % 5]
      const t = x + 0.086 + k * 0.003
      b.box(plain, tone, t, v, u, 0.003, 0.294, 0.219)
      b.box(plain, k % 4 === 1 ? color : 0x535557, t + 0.002, v + 0.083, u, 0.002, 0.033, 0.159)
      for (let l = 0; l < 6; l++)
        b.box(plain, 0x777871, t + 0.002, v + 0.023 - l * 0.014, u, 0.002, 0.003, 0.102 + 0.076 * rand())
      b.box(plain, k % 2 ? 0x962d28 : 0x255169, t + 0.005, v + 0.127, u, 0.007, 0.012, 0.012)
    }
  }
  if ((code === 'TYD' && layout.twinWings) || (code === 'ESJ' && layout.halls?.west)) {
    if (code === 'ESJ' && entry) {
      fit.table(3.341, cross + 5.764, 'round')
      fit.table(3.341, cross + 10.241, 'round')
    } else {
      fit.bench(aisle - 0.557, cross + 6.135, 4)
      if (entry) fit.bench(aisle - 0.557, cross + 9.125, 3)
    }
    const x = -aisle + 0.371,
      z = cross + layout.depth * 0.594
    b.box(metal, 0x969d9f, x - 0.115, 1.052, z, 0.265, 1.596, 0.589)
    b.box(metal, 0x484e4f, x + 0.028, 1.367, z, 0.096, 0.702, 0.459)
    b.box(metal, 0xabb2b0, x + 0.07, 1.339, z, 0.032, 0.518, 0.396)
    b.box(metal, 0x484d50, x + 0.133, 1.592, z, 0.126, 0.056, 0.148)
    b.box(lamp, 0x7ad6a4, x + 0.082, 1.689, z, 0.014, 0.012, 0.061)
    for (const d of [0, 0.611]) {
      const y = d === 0 ? 0.925 : 0.785
      b.box(metal, 0x868d8a, x, y - 0.124, z + d, 0.481, 0.219, 0.501)
      b.box(metal, 0xbcbfb9, x, y, z + d, 0.506, 0.035, 0.518)
      b.box(plain, 0x6f7573, x + 0.036, y + 0.019, z + d, 0.351, 0.009, 0.398)
      b.rod(metal, 0xaeb3b3, [x + 0.162, y, z + d + 0.158], [x + 0.134, y + 0.087, z + d + 0.122], 0.023, 8)
      fit.solid(x, z + d, 0.509, 0.523)
      m.shadow(x, z + d, 0.592, 0.633)
    }
  }
  if (code === 'ESJ' && !loft) {
    // Suspended glass ribbons over the arcade, with fine steel suspension rods.
    for (const s of [-1, 1]) {
      const x = s * (aisle - 1.218)
      for (let i = 0; i < 7; i++) {
        const z = -D + 1.824 + (i * (D * 2 - 3.68)) / 7
        b.box(m.glass, 0xc5e7ea, x, h - 1.072, z, 0.097, 1.48, 2.977)
        for (const a of [-1, 1])
          b.rod(metal, iron, [x, h - 1.832, z + a * 1.344], [x, h, z + a * 1.344], 0.022, 5)
        b.box(metal, iron, x, h - 1.831, z, 0.128, 0.061, 3.04)
        b.box(lamp, ivory, x, h - 1.88, z, 0.081, 0.03, 2.92)
      }
    }
  }
  if (code === 'TYD' || (code === 'ESJ' && !loft) || code === 'JMZ') {
    // Full-height acoustic returns on one side. Leave the main axis open.
    const wall = aisle - 0.169,
      limit = code === 'JMZ' ? cross + 1.91 : D - 4.7
    const n = Math.max(1, Math.floor((limit - cross - 0.6) / 1.193))
    if (layout.twinWings || layout.halls?.east)
      for (let k = 0; k < n; k++) {
        const z = cross + 1.122 + k * 1.193
        b.box(rug, k % 5 === 1 ? 0xa3a49f : 0xb4b3a9, wall, h * 0.503, z, 0.055, h - 0.648, 1.162)
        b.box(plain, 0x615e57, wall, 0.072, z, 0.074, 0.144, 1.193)
      }
  }
  if (code === 'SYM') {
    for (const side of [-1, 1])
      for (let k = 0; k < 5; k++) {
        fit.plant(side * (0.38 + k * 0.866), -cross + 0.693, 0.852 + 0.094 * k)
      }
  }
  if (code === 'WDS') {
    // Ceramic forms in the side cases by the gallery.
    for (const s of [-1, 1]) {
      const u = s * 2.47,
        z = -cross - 2.58
      b.box(wood, walnut, u, 0.513, z, 0.899, 1.025, 0.898)
      b.box(plain, ivory, u, 1.055, z, 0.94, 0.071, 0.94)
      b.box(m.glass, ivory, u, 1.551, z, 0.923, 0.951, 0.919)
      b.box(metal, brass, u, 2.034, z, 0.943, 0.033, 0.931)
      const profile = [
        [0, 1.09],
        [0.18, 1.09],
        [0.134, 1.151],
        [0.284, 1.47],
        [0.294, 1.58],
        [0.117, 1.662],
        [0.093, 1.82],
        [0.147, 1.883],
        [0.132, 1.9],
      ]
      b.geometry(
        plain,
        s === 1 ? 0x9f4c2b : 0xa2916c,
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          20,
        ).translate(u, 0, z),
      )
      m.shadow(u, z, 1.06, 1.06)

      fit.solid(u, z, 0.943, 0.936)
    }
  }
  if (['MIT', 'LEE'].includes(code) && entry) {
    for (let i = 0; i < (code === 'MIT' ? 3 : 2); i++) {
      const u = (i - (code === 'MIT' ? 1 : 0.5)) * 2.22,
        z = -cross - 2.97
      b.box(metal, iron, u, 0.672, z, 0.565, 1.324, 0.42)
      b.box(plain, color, u, 0.423, z + 0.184, 0.432, 0.667, 0.077)
      b.box(plain, iron, u, 1.554, z, 0.724, 0.733, 0.113)
      b.box(plain, 0x94adbe, u, 1.554, z + 0.061, 0.665, 0.663, 0.022)

      for (let j = 0; j < 3; j++) b.box(plain, 0xf3eee9, u, 1.49 - 0.069 * j, z + 0.079, 0.422, 0.034, 0.014)
      m.shadow(u, z, 0.705, 0.532)
      fit.solid(u, z, 0.773, 0.51)
    }
  }
}
