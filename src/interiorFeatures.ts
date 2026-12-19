import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import type { program } from './interiorProgram'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import { seeded } from './world'
import { weather } from './conditions'

type Palette = ReturnType<typeof interiorMaterials>
const brass = 0xc39f58,
  ivory = 0xf5efdf,
  iron = 0x233234

// A relief exhibition faces the corridor on the solid sides of the lecture
// halls. Stay inside the depth of the window sills. All work shares the
// existing wood, brass, lettering and campus print batches.
function gallery(
  b: Masonry,
  m: Palette,
  layout: ReturnType<typeof program>,
  code: string,
  aisle: number,
  cross: number,
  D: number,
) {
  const { plain, wood, metal, lamp } = m
  const { theme, halls, ceiling: h } = layout
  for (const s of [-1, 1]) {
    const room = s < 0 ? halls?.west : halls?.east
    if (!room) continue
    const offset = aisle + (layout.twinWings ? 3.22 : 0) + 0.081
    const begin = cross + 0.24,
      end = D - (layout.twinWings ? 0.49 : 4.37)
    const length = end - begin
    if (length < 5) continue
    const center = (begin + end) / 2,
      angle = (-s * Math.PI) / 2
    const panel = new Masonry(),
      w = length / Math.max(2, Math.round(length / 4.22))
    const count = Math.round(length / w),
      science = code === 'ESJ' || code === 'HJP' || code === 'SYM'
    const frame = theme.modern ? iron : 0x5e3928
    const foot = theme.modern ? 0x996747 : theme.wood
    panel.box(wood, foot, 0, 0.491, 0.024, length, 0.982, 0.047)
    panel.box(metal, frame, 0, 0.084, 0.053, length, 0.154, 0.047)
    panel.box(metal, brass, 0, 0.918, 0.062, length, 0.032, 0.043)
    panel.box(wood, theme.wood, 0, 1, 0.064, length, 0.074, 0.077)
    panel.box(wood, theme.wood, 0, 3.298, 0.044, length, 0.14, 0.085)
    panel.box(lamp, ivory, 0, 3.212, 0.071, length, 0.023, 0.046)
    panel.box(plain, theme.color, 0, 3.507, 0.021, length, 0.259, 0.036)
    for (let i = 0; i <= count; i++) {
      const x = -length / 2 + i * w
      for (let j = -2; j <= 2; j++) {
        const u = x + j * 0.096
        if (Math.abs(u) > length * 0.5) continue
        panel.box(wood, j === 0 ? foot : theme.wood, u, h * 0.5, 0.054, 0.059, h - 0.088, 0.087)
      }
      if (i === count) continue
      const u = x + w * 0.5
      const artWidth = Math.min(3.24, w - 0.763)
      const number = s === 1 ? i : count - i - 1
      const kind = science ? (number + (s > 0 ? 1 : 0)) % 3 : 0
      const background = kind === 1 ? 0x134857 : kind === 2 ? 0x253341 : 0xefe4ce
      panel.box(metal, frame, u, 2.143, 0.041, artWidth, 1.891, 0.073)
      panel.box(plain, background, u, 2.143, 0.082, artWidth - 0.092, 1.802, 0.034)
      panel.box(metal, brass, u, 1.231, 0.094, artWidth - 0.147, 0.03, 0.028)
      if (kind === 0) {
        const size = Math.min(1.36, (artWidth - 0.35) * 0.5)
        for (const side of [-1, 1]) m.art(panel, u + (side * (size + 0.107)) / 2, 2.263, 0.104, size, size)
      } else if (kind === 1) {
        // Paired helices with alternating brass and enamel cross bars.
        const n = 36
        for (let k = 0; k < n; k++) {
          const point = (a: number, side: number): [number, number, number] => [
            u + (a / n - 0.5) * (artWidth - 0.403),
            2.262 + side * 0.545 * Math.sin((a * Math.PI) / 9),
            0.145 + side * 0.015 * Math.cos((a * Math.PI) / 9),
          ]
          for (const side of [-1, 1])
            panel.rod(plain, side > 0 ? 0xf1c16a : 0x8cded8, point(k, side), point(k + 1, side), 0.029, 5)
          if (k % 2 === 0) panel.rod(metal, ivory, point(k, -1), point(k, 1), 0.014, 4)
        }
      } else {
        for (let k = 0; k < 4; k++) {
          const orbit = new T.TorusGeometry(0.579, 0.012, 4, 42)
          orbit
            .scale(1.21, 0.544, 1)
            .rotateZ((k * Math.PI) / 4)
            .translate(u, 2.265, 0.144)
          panel.geometry(metal, ivory, orbit)
          const a = (k * Math.PI) / 2 + 0.41
          panel.geometry(
            plain,
            k % 2 ? 0x58baca : 0xdd9c43,
            new T.IcosahedronGeometry(0.056, 1).translate(
              u + 0.7 * Math.cos(a),
              2.265 + 0.55 * Math.sin(a),
              0.157,
            ),
          )
        }
        panel.geometry(
          plain,
          0xe9b04d,
          new T.SphereGeometry(0.132, 10, 8).scale(1, 1, 0.433).translate(u, 2.265, 0.145),
        )
        for (const side of [-1, 1])
          for (let k = 0; k < 7; k++) {
            panel.box(
              plain,
              k % 3 === 1 ? brass : ivory,
              u + side * artWidth * 0.365,
              1.846 + 0.139 * k,
              0.128,
              0.152 + 0.184 * Math.sin(0.524 * k),
              0.032,
              0.028,
            )
          }
      }
      const label =
        kind === 1 ? 'Double helix' : kind === 2 ? 'Atomic structure' : 'Maryland   ·   Campus studies'
      m.sign(
        label,
        s * (offset - 0.173),
        1.467,
        center + s * u,
        Math.min(1.78, artWidth - 0.2),
        0.22,
        angle,
        kind !== 0,
      )
    }
    b.append(panel, s * offset, 0, center, angle)
  }
}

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
  const { plain, wood, metal, lamp, rug, sign } = m
  const { seed, index, theme, entry, loft, ceiling: h } = layout
  const { color, wood: walnut } = theme
  const { code } = building
  gallery(b, m, layout, code, aisle, cross, D)
  const rand = seeded(seed * 337 + index * 1089)
  const ring = (r: number, y: number, z: number, mat: T.Material, tint: number, w: number) => {
    b.geometry(mat, tint, new T.TorusGeometry(r, w, 8, 48).rotateX(Math.PI / 2).translate(0, y, z))
  }
  // Recessed circle and fine brass inlays at the entrance.
  const middle = (D + cross) * 0.5 - 0.73
  if (!loft && (entry || code === 'MCK' || code === 'JMZ')) {
    const radial = code === 'MCK' || code === 'ADM' || code === 'JMZ'
    if (radial) {
      const r = Math.min(1.83, (D - cross) * 0.185)
      b.geometry(
        plain,
        entry ? 0xb9a98c : 0xaca799,
        new T.CircleGeometry(r, 48).rotateX(-Math.PI / 2).translate(0, 0.003, middle),
      )
      for (const k of [1, 0.833, 0.789]) ring(r * k, 0.007, middle, metal, k === 1 ? brass : 0x6c5841, 0.013)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          c = Math.cos(a),
          s = Math.sin(a),
          d = (i % 2 ? 0.38 : 0.705) * r
        b.face(plain, i % 2 ? ivory : color, [
          [0, 0.006, middle],
          [d * c, 0.006, middle + d * s],
          [0.19 * c + 0.204 * s, 0.006, middle + 0.19 * s - 0.204 * c],
        ])
        b.face(plain, i % 2 ? 0xa38658 : 0x695841, [
          [0, 0.006, middle],
          [0.19 * c - 0.204 * s, 0.006, middle + 0.19 * s + 0.204 * c],
          [d * c, 0.006, middle + d * s],
        ])
      }
    } else {
      const w = aisle * 0.476
      b.box(rug, theme.color, 0, 0.0032, middle, w, 0.006, D - cross - 3.12, 1.6)
      for (const s of [-1, 1])
        b.box(plain, brass, s * (w * 0.5 - 0.12), 0.007, middle, 0.033, 0.002, D - cross - 3.48)
    }
  }
  if (code === 'ESJ' || code === 'TYD' || code === 'HJP') {
    // Suspended baffles over the shared learning commons.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const x = (2.59 + 0.243 * i) * s,
          z = middle - 1.39 + 0.29 * i
        const g = new T.BoxGeometry(0.253, 0.183, 2.61).rotateX(s * 0.106)
        b.geometry(
          i % 3 === 0 ? plain : wood,
          i % 3 === 0 ? color : walnut,
          g.translate(x, h - 0.462 - 0.12 * Math.sin(i * 0.63), z),
        )
        for (const t of [-1, 1])
          b.rod(metal, iron, [x, h - 0.41, z + t * 0.97], [x, h, z + t * 0.97], 0.012, 4)
      }
    }
    if (code === 'HJP') {
      // Suspended globe of meridians over the crossing.
      for (let i = 0; i < 9; i++)
        b.geometry(
          metal,
          brass,
          new T.TorusGeometry(0.535, 0.014, 5, 24).rotateY((i * Math.PI) / 9).translate(0, h - 0.977, -0.418),
        )
      b.geometry(plain, 0x396976, new T.SphereGeometry(0.478, 18, 14).translate(0, h - 0.977, -0.418))
      b.rod(metal, iron, [0, h, -0.418], [0, h - 0.44, -0.418], 0.048)
    }
  }
  if (code === 'ESJ' && !loft) {
    // Suspended glass ribbons over the arcade, with fine steel suspension rods.
    for (const s of [-1, 1]) {
      const x = s * (aisle - 1.218)
      for (let i = 0; i < 8; i++) {
        const z = -D + 1.824 + (i * (D * 2 - 3.68)) / 7
        b.box(m.glass, 0xc5e7ea, x, h - 1.072, z, 0.097, 1.48, 2.977)
        for (const a of [-1, 1])
          b.rod(metal, iron, [x, h - 1.832, z + a * 1.344], [x, h, z + a * 1.344], 0.022, 5)
        b.box(metal, iron, x, h - 1.831, z, 0.128, 0.061, 3.04)
        b.box(lamp, ivory, x, h - 1.88, z, 0.081, 0.03, 2.92)
      }
    }
  }
  if (code === 'MCK' || code === 'ADM') {
    // A bright central drum. The library is cream and brass, Miller has a dark walnut reveal.
    const r = entry ? 2.735 : 2.31
    b.geometry(
      wood,
      walnut,
      new T.CylinderGeometry(r + 0.164, r + 0.1, 0.292, 48).translate(0, h - 0.146, -0.41),
    )
    b.geometry(plain, ivory, new T.CylinderGeometry(r, r, 0.152, 48).translate(0, h - 0.31, -0.41))
    ring(r - 0.056, h - 0.377, -0.41, lamp, ivory, 0.058)
    ring(r - 0.264, h - 0.394, -0.41, metal, brass, 0.029)
    if (entry) {
      for (const s of [-1, 1]) {
        for (const j of [-1, 1]) {
          const u = (aisle - 0.381) * s,
            z = (cross - 0.442) * j
          for (const y of [0.234, 1.382, h - 0.453]) b.box(metal, brass, u, y, z, 0.68, 0.082, 0.68)
          for (let i = 0; i < 5; i++) {
            const a = u + (i - 2) * 0.096
            b.box(plain, 0xebe2c5, a, (h + 1.03) * 0.5, z + 0.283, 0.05, h - 1.82, 0.049)
          }
        }
        const dz = cross - 1.153
        const tx = s * (aisle - 1.36)
        b.rod(metal, brass, [tx - 0.552, h - 0.47, dz], [tx + 0.552, h - 0.47, dz], 0.034)
        for (const dx of [-0.425, 0.425]) b.rod(metal, iron, [tx + dx, h, dz], [tx + dx, h - 0.47, dz], 0.016)
        b.box(rug, color, tx, h - 1.32, dz, 0.982, 1.69, 0.044)
        for (const k of [0, 1]) b.box(plain, brass, tx, h - 2.057 + 0.071 * k, dz + 0.028, 0.98, 0.039, 0.028)
        b.geometry(metal, brass, new T.TorusGeometry(0.291, 0.019, 6, 28).translate(tx, h - 1.286, dz + 0.04))
        for (let k = -1; k <= 1; k++)
          b.box(plain, ivory, tx + k * 0.113, h - 1.28, dz + 0.05, 0.062, 0.313 - 0.072 * Math.abs(k), 0.024)
        if (code === 'ADM') fit.plant(s * 3.96, -D + 2.65, 1.64)
      }
    }
  }
  if (['JMZ', 'CHC', 'TLF', 'KEY', 'SKN'].includes(code)) {
    // Paired timber arches across the gallery on the older academic wings.
    for (const z of [cross - 0.43, -cross + 0.43]) {
      const radius = aisle - 0.41
      let px = -radius,
        py = h - 0.988
      for (let i = 1; i <= 24; i++) {
        const u = i / 24,
          x = radius * (u * 2 - 1),
          y = h - 0.988 + 0.713 * 4 * u * (1 - u)
        b.rod(wood, walnut, [px, py, z], [x, y, z], 0.108, 8)
        b.rod(metal, brass, [px, py - 0.071, z], [x, y - 0.071, z], 0.027, 5)
        px = x
        py = y
      }
      for (const side of [-1, 1]) {
        b.box(wood, walnut, radius * side, h - 0.964, z, 0.805, 0.26, 0.783)
        b.box(metal, brass, radius * side, h - 1.081, z, 0.882, 0.052, 0.817)
      }
    }
  }
  if (code === 'SYM') {
    for (const side of [-1, 1])
      for (let k = 0; k < 5; k++) {
        fit.plant(side * (0.38 + k * 0.866), -cross + 0.457, 0.94 + 0.225 * k)
      }
  }
  if ((code === 'MMH' && !entry) || code === 'WDS') {
    // Botanical and material-culture displays behind the welcome counter.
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
      sign(code === 'WDS' ? 'Ceramics' : 'Collection', u, 0.799, z + 0.462, 0.712, 0.16)
      fit.solid(u, z, 0.943, 0.936)
    }
  }
  if (['MIT', 'LEE'].includes(code)) {
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * 2.22,
        z = -cross - 2.97
      b.box(metal, iron, u, 0.672, z, 0.565, 1.324, 0.42)
      b.box(plain, color, u, 0.423, z + 0.184, 0.432, 0.667, 0.077)
      b.box(plain, iron, u, 1.554, z, 0.724, 0.733, 0.113)
      b.box(plain, 0x94adbe, u, 1.554, z + 0.061, 0.665, 0.663, 0.022)
      sign('Check in', u, 1.703, z + 0.078, 0.601, 0.15)
      for (let j = 0; j < 3; j++) b.box(plain, 0xf3eee9, u, 1.49 - 0.069 * j, z + 0.079, 0.422, 0.034, 0.014)
      m.shadow(u, z, 0.705, 0.532)
      fit.solid(u, z, 0.773, 0.51)
    }
  }
  // Art shelf behind study rooms.
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.631,
      y = h - 0.219
    if (theme.modern && rand() < 0.59) b.box(plain, color, x, y, -D + 0.343, 0.481, 0.083, 0.104)
  }
}

// A low-detail eastern vista for the library's upper portico, scaled in metres.
// A separate mesh excludes the indoor ceiling shader and never creates another world or renderer.
export function porticoVista(scene: T.Scene, D: number) {
  const b = new Masonry(),
    rand = seeded(221)
  const stone = new T.MeshLambertMaterial({ vertexColors: true })
  const leaves = new T.MeshLambertMaterial({ vertexColors: true })
  const glazing = new T.MeshLambertMaterial({ color: 0x697b85, emissive: 0xe6a954, emissiveIntensity: 0 })
  const water = new T.MeshPhongMaterial({ color: 0x5796a4, specular: 0xd7f3ff, shininess: 78 })
  const y = (z: number) => -5.8 - Math.min(z * 0.056, 14)
  const slab = (x: number, z0: number, z1: number, w: number, col: number, offset = 0.01) => {
    // Follow the same grade break as the turf under the paths.
    if (z0 < 250 && z1 > 250) {
      slab(x, z0, 250, w, col, offset)
      slab(x, 250, z1, w, col, offset)
      return
    }
    const a = x - w * 0.5,
      c = x + w * 0.5
    b.face(stone, col, [
      [a, y(z0) + offset, D + z0],
      [a, y(z1) + offset, D + z1],
      [c, y(z1) + offset, D + z1],
      [c, y(z0) + offset, D + z0],
    ])
  }
  slab(0, 3, 452, 330, 0x698737)
  slab(0, 3, 31, 31, 0xcab6a1, 0.053)
  for (const s of [-1, 1]) {
    slab(s * 53, 11, 410, 4.3, 0xdacfc0, 0.08)
    slab(s * 3.83, 28, 418, 3.1, 0xd6c9b5, 0.08)
    for (let z = 35; z < 412; z += 14 + rand() * 4.2) {
      const x = s * (44 + rand() * 5),
        height = 9 + rand() * 5
      b.rod(stone, 0x564637, [x, y(z), D + z], [x, y(z) + height, D + z], 0.653, 7)
      for (let j = 0; j < 6; j++) {
        const crown = new T.IcosahedronGeometry(4 + rand() * 3.8, 1)
        crown.translate(x + rand() * 12 - 6, y(z) + height + rand() * 6, D + z + rand() * 7 - 3.51)
        b.geometry(leaves, rand() > 0.51 ? 0x8b9d39 : 0x53672c, crown)
      }
    }
    for (let n = 0; n < 5; n++) {
      const u = s * (76 + rand() * 4.27),
        z = 34 + n * 78,
        base = y(z)
      b.box(stone, 0x974b32, u, base + 8, D + z, 21, 18, 62)
      b.box(stone, 0xebe4d6, u, base + 17, D + z, 21.64, 0.597, 62.68)
      b.box(stone, 0x494949, u, base + 18.67, D + z, 20, 3.07, 60)
      for (let k = -8; k <= 8; k++)
        for (let j = 0; j < 4; j++)
          b.box(glazing, ivory, u - s * 10.56, base + 2.21 + j * 4.04, D + z + k * 3.35, 0.21, 2.51, 1.6)
    }
  }
  for (const z of [53, 187, 318]) slab(0, z, z + 3.66, 112, 0xd4caba, 0.12)
  for (let i = 0; i < 5; i++) {
    const z = 222 + 14.8 * i
    b.box(stone, 0xe3d4c6, 0, y(z) + 0.067, D + z, 5.65, 1.4, 14.81)
    b.box(water, ivory, 0, y(z) + 0.804, D + z, 4.79, 0.114, 14.63)
    b.box(stone, ivory, 0, y(z) + 0.81, D + z + 7.03, 5.53, 0.206, 0.79)
  }
  const end = D + 415
  b.box(stone, 0xa15037, 0, -14, end, 69, 13, 24)
  b.box(stone, 0x4b5157, 0, -6.755, end, 67, 1.453, 21)
  for (let i = -10; i <= 10; i++)
    for (let j = 0; j < 3; j++)
      b.box(glazing, ivory, 3.1 * i, -16.92 + j * 3.534, end - 12.1, 1.563, 2.42, 0.253)
  for (let i = 0; i < 6; i++)
    b.rod(stone, ivory, [-6.41 + i * 2.61, -19, end - 16], [-6.41 + i * 2.61, -7.12, end - 16], 0.518)
  b.box(stone, ivory, 0, -7, end - 14, 15.4, 1.6, 6.5)
  b.face(stone, ivory, [
    [7.5, -6.21, end - 17.01],
    [-7.5, -6.21, end - 17.01],
    [0, -3.14, end - 17.01],
  ])
  b.finish(scene, 'View from the portico')
  const leafFall = new T.Color(1.63, 0.976, 0.43)
  const earth = new T.Color(0.82, 0.9, 1)
  const bg = new T.Color()
  scene.background = bg
  scene.fog = new T.FogExp2(0xc9d8de, 0.0021)
  return {
    update() {
      bg.copy(weather.horizon)
      if (scene.fog) scene.fog.color.copy(bg)
      const intensity = 0.1 + 0.83 * weather.day
      stone.color.setScalar(intensity)
      leaves.color
        .set(0xffffff)
        .lerp(leafFall, weather.autumn * 0.67)
        .lerp(earth, weather.snow)
        .multiplyScalar(intensity)
      glazing.emissiveIntensity = 0.46 * weather.night
    },
    dispose() {
      for (const m of [stone, leaves, glazing, water]) m.dispose()
    },
  }
}
