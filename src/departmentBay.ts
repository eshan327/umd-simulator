import * as T from 'three'
import type { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { Room, Wing } from './interiorProgram'

type Kit = {
  block: (x: number, z: number, w: number, d: number) => void
  table: (x: number, z: number, kind: 'desk' | 'round' | 'computer' | 'light', direction: number) => void
  chair: (x: number, z: number, direction: number, wide: boolean) => void
  books: (x: number, z: number, w: number, low?: boolean) => void
  plant: (x: number, z: number, k: number) => void
  bench: (x: number, z: number, count: number) => void
  folio: (x: number, z: number, y: number, kind: number, w: number, d: number) => void
  cylinder: (
    x: number,
    y: number,
    z: number,
    rt: number,
    rb: number,
    h: number,
    color: number,
    material?: T.Material,
  ) => void
}

// Interpretive furnishings only. Numbered classrooms, library rooms, public
// service destinations and the Edward St. John commons have separate models.
export function departmentBay(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  theme: Wing,
  floor: string,
  kit: Kit,
  room: Room,
  x: number,
  s: number,
  w: number,
  d: number,
  cross: number,
) {
  const { title, style } = room
  if (room.teaching || w < 7.25 || d < 6.78 || /^B?\d/.test(title)) return false
  const subject = theme.name
  const finance = subject === 'Student financial services' || subject === 'Enrollment services'
  const administration = subject === 'University administration'
  const humanities = subject === 'Humanities' || subject === 'Arts & humanities'
  const audio = subject === 'World languages' || subject === 'Language & hearing'
  const service = style === 'service' && (title === 'Student information' || title === 'Information')
  const reading =
    style === 'reading' &&
    (finance ||
      administration ||
      title === 'Quiet study' ||
      title === 'Window study' ||
      title === 'Study tables')
  const office = title === 'Consultation' || service
  const visitor = finance || administration
  const project =
    style === 'studio' ||
    (style === 'seminar' &&
      (title === 'Project room' || title === 'Group study' || theme.subjects.includes(title)))
  if (!office && !project && !reading && style !== 'lounge' && style !== 'gallery') return false

  // A stable layout for every floor, hand and room. The clear central aisle
  // runs the full length of the room, continuing the approach from the hall.
  let key = Math.round(Math.abs(x) * 41) + (s > 0 ? 13 : 31)
  for (const c of subject + title + floor) key = (key * 31 + c.charCodeAt(0)) % 65521
  const hand = key % 2 ? 1 : -1,
    pattern = (key >> 1) % 5
  const left = x - hand * w * 0.254,
    right = x + hand * w * 0.254
  const at = (v: number) => s * (cross + v)
  const { wood, plain, metal, rug, lamp } = m
  const { block, chair, table, books, plant, folio, cylinder } = kit
  const ink = 0x303739,
    ivory = 0xe8e3d5,
    pale = 0xcecaba,
    nickel = 0x9b9e97
  const accent = [theme.color, 0x4c6966, 0x8a523b, 0x375169, 0xb08a43][pattern]
  const back = d - Math.max(2.16, d * 0.264),
    near = Math.max(1.97, d * 0.252)
  const solid = (u: number, z: number, width: number, depth: number) => {
    block(u, z, width, depth)
    m.shadow(u, z, width + 0.12, depth + 0.12)
  }
  function drawers(u: number, z: number, wide: boolean) {
    const width = wide ? 1.51 : 0.765,
      n = wide ? 3 : 4,
      height = n * 0.237 + 0.15
    solid(u, z, width, 0.537)
    b.box(metal, ink, u, 0.064, z, width - 0.095, 0.117, 0.456)
    b.box(wood, theme.wood, u, height / 2 + 0.036, z, width, height - 0.072, 0.512)
    for (let i = 0; i < n; i++) {
      const y = 0.235 + 0.237 * i
      b.box(plain, wide ? 0xa18e75 : 0xacaeaa, u, y, z - s * 0.259, width - 0.045, 0.22, 0.017)
      b.box(metal, nickel, u, y + 0.036, z - s * 0.282, 0.183, 0.034, 0.043)
      b.box(plain, ink, u, y + 0.028, z - s * 0.305, 0.149, 0.009, 0.004)
    }
    b.box(wood, theme.wood, u, height, z, width + 0.046, 0.04, 0.549)
    const count = 2 + pattern
    for (let j = 0; j < count; j++) {
      const a = u + (j - (count - 1) * 0.5) * 0.084,
        h = 0.275 + 0.014 * ((key + j) % 4)
      b.box(rug, [ink, accent, 0x486052][j % 3], a, height + 0.02 + h / 2, z, 0.078, h, 0.23)
      b.box(plain, ivory, a, height + 0.202, z - s * 0.117, 0.047, 0.111, 0.006)
      cylinder(a, height + 0.027 + h, z, 0.018, 0.018, 0.012, nickel, metal)
    }
  }

  function copier(u: number, z: number) {
    solid(u, z, 0.88, 0.719)
    b.box(plain, ink, u, 0.093, z, 0.616, 0.172, 0.534)
    b.box(plain, pale, u, 0.45, z, 0.699, 0.65, 0.633)
    for (let i = 0; i < 3; i++) {
      const y = 0.237 + 0.192 * i
      b.box(plain, ivory, u, y, z - s * 0.323, 0.686, 0.184, 0.026)
      b.box(plain, ink, u, y + 0.028, z - s * 0.336, 0.206, 0.027, 0.027)
    }
    b.box(plain, ink, u, 0.843, z + s * 0.171, 0.683, 0.186, 0.293)
    b.box(plain, ivory, u - 0.271, 0.828, z, 0.133, 0.212, 0.59)
    b.box(plain, ivory, u, 0.996, z, 0.787, 0.137, 0.671)
    b.box(metal, ink, u, 1.079, z, 0.727, 0.041, 0.59)
    b.box(plain, ivory, u - 0.042, 1.146, z, 0.526, 0.096, 0.437)
    b.box(plain, ink, u + 0.131, 1.001, z - s * 0.375, 0.24, 0.118, 0.087)
    b.box(plain, 0x527682, u + 0.131, 1.001, z - s * 0.421, 0.21, 0.088, 0.006)
    b.box(plain, 0xfefbf3, u + 0.033, 0.79, z - s * 0.164, 0.259, 0.023, 0.311)
  }

  function lampStand(u: number, z: number) {
    solid(u, z, 0.39, 0.39)
    cylinder(u, 0.036, z, 0.172, 0.192, 0.065, ink, metal)
    cylinder(u, 0.778, z, 0.015, 0.019, 1.525, nickel, metal)
    cylinder(u, 1.528, z, 0.19, 0.268, 0.34, 0xe6d6b3, rug)
    cylinder(u, 1.36, z, 0.226, 0.217, 0.024, 0xfff2cf, lamp)
  }
  function guests(u: number, v: number, paired: boolean) {
    const z = at(v)
    const offset = paired ? 0.552 : 0
    b.box(rug, pattern % 2 ? 0x59665f : 0x796758, u, 0.011, z, paired ? 2.51 : 1.66, 0.007, 2.91, 1.37)
    for (const diff of paired ? [-offset, offset] : [0]) chair(u + diff, at(v + 0.525), s, true)
    const t = at(v - 0.431)
    solid(u, t, 0.89, 0.89)
    cylinder(u, 0.217, t, 0.063, 0.115, 0.378, ink, metal)
    cylinder(u, 0.052, t, 0.246, 0.273, 0.087, ink, metal)
    cylinder(u, 0.426, t, 0.438, 0.44, 0.057, theme.wood, wood)
    b.box(rug, accent, u - 0.046, 0.478, t, 0.264, 0.044, 0.315)
    b.box(plain, ivory, u - 0.046, 0.504, t, 0.254, 0.011, 0.291)
    if (paired) lampStand(u + (u > x ? 1 : -1) * 1.239, at(v - 0.277))
  }
  function files(u: number, z: number) {
    // Shallow, overlapping holders reveal the coloured tops of the forms.
    solid(u, z, 1.186, 0.564)
    b.box(wood, theme.wood, u, 0.633, z, 1.146, 1.256, 0.318)
    for (let j = 0; j < 3; j++) {
      const y = 0.427 + j * 0.285
      for (let k = 0; k < 4; k++) {
        const a = u + (k - 1.5) * 0.263
        b.box(
          plain,
          [accent, 0xe7d8bc, 0x4f716c, 0x925b46][(j + k) % 4],
          a,
          y + 0.103,
          z - s * 0.181,
          0.224,
          0.252,
          0.043,
        )
        b.box(plain, ivory, a, y + 0.082, z - s * 0.207, 0.203, 0.125, 0.012)
      }
      b.box(wood, theme.wood, u, y, z - s * 0.207, 1.166, 0.096, 0.152)
    }
  }
  function workspace(u: number, v: number, visitorChair: boolean) {
    const z = at(v)
    table(u, z, 'computer', s)
    b.box(wood, theme.wood, u, 0.441, z - s * 0.316, 1.61, 0.46, 0.071)
    for (let i = 0; i < 3; i++) {
      b.box(
        plain,
        i === 1 ? accent : ivory,
        u - 0.569,
        0.774 + 0.023 * i,
        z + s * (0.093 - i * 0.015),
        0.267,
        0.021,
        0.313,
      )
    }
    cylinder(u + 0.538, 0.849, z, 0.062, 0.051, 0.18, accent, rug)
    for (let k = 0; k < 4; k++)
      b.rod(
        plain,
        k % 2 ? 0xb8893d : ink,
        [u + 0.53, 0.866, z],
        [u + 0.492 + k * 0.027, 0.98 + k * 0.022, z + 0.029 * Math.sin(k)],
        0.006,
        5,
      )
    if (visitorChair) chair(u, at(v - 0.922), -s, true)
  }
  function pinBoard(u: number, v: number) {
    const z = at(v)
    solid(u, z, 1.99, 0.614)
    for (const a of [-0.848, 0.848]) {
      b.box(metal, ink, u + a, 0.063, z, 0.061, 0.077, 0.601)
      b.box(metal, nickel, u + a, 0.998, z, 0.038, 1.927, 0.041)
    }
    b.box(metal, ink, u, 1.433, z, 1.982, 1.203, 0.075)
    b.box(rug, pattern % 2 ? 0x525c62 : 0xa48b66, u, 1.433, z - s * 0.044, 1.938, 1.153, 0.016)
    for (let i = 0; i < 6; i++) {
      const a = u + ((i % 3) - 1) * 0.54,
        y = 1.187 + 0.486 * Math.floor(i / 3) + 0.027 * Math.sin(i + key)
      b.box(plain, ivory, a, y, z - s * 0.059, 0.411, 0.39, 0.008)
      if ((i + pattern) % 3 === 0) {
        for (let j = 0; j < 6; j++) {
          const n = 0.052 + 0.173 * (0.5 + 0.5 * Math.sin(j * 1.97 + i + key))
          b.box(
            plain,
            j % 3 ? accent : 0x9e6049,
            a + (j - 2.5) * 0.052,
            y - 0.128 + n * 0.5,
            z - s * 0.067,
            0.033,
            n,
            0.006,
          )
        }
      } else {
        b.box(rug, [theme.color, 0x7f966e, 0x976c57][i % 3], a, y + 0.037, z - s * 0.066, 0.326, 0.216, 0.006)
        b.box(plain, 0x807967, a - 0.044, y - 0.131, z - s * 0.066, 0.23, 0.013, 0.006)
      }
      cylinder(a, y + 0.195, z - s * 0.071, 0.013, 0.012, 0.013, accent)
    }
  }

  function exhibit(u: number, v: number) {
    const z = at(v)
    const top = 0.891
    solid(u, z, 1.912, 1.028)
    b.box(wood, theme.wood, u, 0.392, z, 1.751, 0.756, 0.885)
    b.box(plain, ink, u, 0.8, z, 1.831, 0.057, 0.94)
    b.box(plain, 0xdcccb0, u, 0.856, z, 1.9, 0.07, 1.017)
    const center = u - 0.308,
      bronze = 0xab8556
    const history = humanities || subject === 'Teaching & research'
    folio(u + 0.557, z, top + 0.003, history ? 2 + (key % 2) : key % 2, 0.49, 0.629)
    if (administration) {
      // Scale study of a brick academic building on a model lawn.
      b.box(rug, 0x737a4a, center, 0.917, z, 1.109, 0.047, 0.751)
      const wings = title !== 'Campus buildings'
      for (const k of wings ? [-1, 1] : [0]) {
        const a = center + 0.281 * k
        b.box(plain, 0x974e39, a, 1.031, z, wings ? 0.462 : 0.93, 0.189, 0.361)
        b.box(plain, ink, a, 1.139, z, wings ? 0.495 : 0.96, 0.035, 0.391)
        for (let j = 0; j < (wings ? 4 : 8); j++)
          b.box(
            plain,
            ivory,
            a - 0.168 + j * 0.108 - (wings ? 0 : 0.224),
            1.052,
            z - 0.185 * s,
            0.036,
            0.083,
            0.013,
          )
      }
      b.box(plain, 0xad664c, center, 1.094, z, 0.346, 0.308, 0.45)
      b.box(plain, ivory, center, 1.248, z, 0.382, 0.041, 0.585)
      for (let i = -2; i <= 2; i++)
        cylinder(center + 0.075 * i, 1.087, z - s * 0.266, 0.012, 0.016, 0.298, ivory)
      cylinder(center, 1.339, z, 0.045, 0.048, 0.148, ivory)
      cylinder(center, 1.446, z, 0.0, 0.063, 0.083, ink)
    } else if (subject === 'Anthropology') {
      // Field recording sheets with distinct earthenware profiles.
      for (let j = -1; j <= 1; j++) {
        const a = center + j * 0.329,
          local = z + 0.076 * j
        const height = 0.139 + 0.055 * ((key + j + 3) % 3)
        const paint = [0x995435, 0x805b42, 0xb78152][j + 1]
        cylinder(a, top + height * 0.5, local, 0.127, 0.078, height, paint)
        cylinder(a, top + height + 0.047, local, 0.061, 0.127, 0.094, paint)
        cylinder(a, top + height + 0.118, local, 0.072, 0.061, 0.051, paint)
        cylinder(a, top + height + 0.143, local, 0.054, 0.056, 0.009, 0x4f352a)
        cylinder(a, top + height - 0.015, local, 0.131, 0.128, 0.023, 0x583834)
      }
    } else if (subject === 'Agriculture & natural resources') {
      // Trays of individual seedlings with varied foliage.
      b.box(plain, 0x5a4130, center, 0.953, z, 1.057, 0.119, 0.726)
      for (let j = 0; j < 12; j++) {
        const a = center + ((j % 4) - 1.5) * 0.244,
          c = z + (Math.floor(j / 4) - 1) * 0.207
        const height = 0.122 + 0.135 * (1 + Math.sin(key + j * 0.957))
        cylinder(a, 1.066, c, 0.082, 0.057, 0.11, 0xad603d)
        cylinder(a, 1.124, c, 0.076, 0.076, 0.009, 0x4d3425)
        b.rod(plain, 0x687339, [a, 1.118, c], [a, 1.119 + height, c], 0.006, 5)
        for (const side of [-1, 1])
          b.geometry(
            plain,
            [0x5c7c3d, 0x8f9d40, 0x344927][j % 3],
            new T.SphereGeometry(1, 6, 4)
              .scale(0.037, 0.099, 0.026)
              .rotateZ(-side * 0.613)
              .translate(a + 0.042 * side, 1.063 + height + 0.034 * side, c),
          )
      }
    } else if (audio) {
      // A listening station with padded headphones and a gooseneck mic.
      b.box(plain, ink, center, 0.921, z, 0.554, 0.056, 0.41)
      b.rod(metal, nickel, [center, 0.924, z], [center, 1.319, z], 0.018)
      b.rod(metal, ink, [center, 1.312, z - 0.13], [center, 1.312, z + 0.13], 0.025)
      b.geometry(
        rug,
        ink,
        new T.TorusGeometry(0.136, 0.023, 6, 18, Math.PI).translate(center, 1.218, z - 0.061 * s),
      )
      for (const a of [-1, 1]) {
        b.geometry(
          rug,
          accent,
          new T.SphereGeometry(1, 10, 8)
            .scale(0.054, 0.098, 0.082)
            .translate(center + a * 0.128, 1.191, z - 0.061 * s),
        )
        b.geometry(
          plain,
          ink,
          new T.SphereGeometry(1, 10, 8)
            .scale(0.031, 0.094, 0.08)
            .translate(center + a * 0.096, 1.191, z - 0.061 * s),
        )
      }
      cylinder(center + 0.377, 0.931, z, 0.086, 0.1, 0.077, ink)
      b.rod(metal, ink, [center + 0.377, 0.958, z], [center + 0.33, 1.212, z - 0.078 * s], 0.011)
      b.geometry(
        rug,
        0x484849,
        new T.SphereGeometry(0.044, 10, 7).translate(center + 0.33, 1.212, z - 0.078 * s),
      )
    } else if (history) {
      // A folio and a study model for classics, arts or humanities.
      b.box(rug, theme.color, center, 0.923, z, 0.884, 0.06, 0.698)
      for (const side of [-1, 1]) {
        b.box(plain, 0xe8d5b5, center + side * 0.206, 0.982, z, 0.404, 0.061, 0.661)
        folio(center + side * 0.206, z, 1.015, 2 + Number(side > 0), 0.39, 0.63)
      }
      for (const side of [-1, 1]) {
        b.rod(
          metal,
          bronze,
          [center + side * 0.321, 0.894, z + s * 0.393],
          [center + side * 0.321, 1.199, z + s * 0.393],
          0.014,
        )
      }
      b.box(metal, bronze, center, 1.213, z + s * 0.393, 0.782, 0.044, 0.064)
      b.box(lamp, 0xffebd8, center, 1.188, z + s * 0.387, 0.742, 0.01, 0.048)
    } else {
      // Tabletop atlas and a tilted globe on brass pivots.
      cylinder(center, 0.94, z, 0.181, 0.206, 0.092, theme.wood, wood)
      cylinder(center, 1.104, z, 0.035, 0.063, 0.267, bronze, metal)
      b.geometry(plain, 0x4e777a, new T.SphereGeometry(0.296, 20, 14).translate(center, 1.311, z))
      for (let j = -2; j <= 2; j++)
        b.geometry(
          metal,
          0x93ad93,
          new T.TorusGeometry(Math.sqrt(0.296 ** 2 - (j * 0.093) ** 2), 0.0037, 4, 24)
            .rotateX(Math.PI / 2)
            .rotateZ(0.41)
            .translate(center - j * 0.037, 1.311 + j * 0.085, z),
        )
      for (let i = 0; i < 7; i++)
        b.geometry(
          metal,
          0x93ad93,
          new T.TorusGeometry(0.295, 0.0034, 4, 24)
            .rotateY((i * Math.PI) / 7)
            .rotateZ(0.41)
            .translate(center, 1.311, z),
        )
      b.geometry(metal, bronze, new T.TorusGeometry(0.341, 0.012, 5, 24).translate(center, 1.311, z))
    }
  }

  // Keep tables away from both the windows and their standing points.
  // In deeper wings, the extra work surface is offset from the side door.
  if (office) {
    workspace(left, back, true)
    if (service) {
      files(right, at(near))
      guests(right, back, true)
      drawers(left, at(1.23), pattern % 2 === 0)
    } else {
      copier(right + 0.519, at(d - 0.689))
      drawers(right - 0.587, at(d - 0.624), false)
      guests(right, near, false)
      plant(left, at(1.14), 1.06)
    }
  } else if (style === 'gallery') {
    if (finance) {
      files(right, at(near))
      guests(left, near, pattern % 2 === 0)
      if (pattern === 1 || title === 'Campus life') pinBoard(left, back)
      else workspace(left, back, false)
      if (pattern % 2) copier(right, at(back))
      else drawers(right, at(back), true)
    } else {
      exhibit(left, back)
      if (title === 'Research displays' || pattern === 1 || pattern === 2) pinBoard(right, back)
      else guests(right, back, pattern !== 4)
      if (pattern === 3 || title === 'Plant collection') exhibit(right, near)
      else if (pattern === 4) books(right, at(near), 1.95, true)
      else plant(right + 0.3, at(near - 0.53), 1.18)
      if (pattern === 0 || pattern === 4) pinBoard(left, near)
      else guests(left, near, false)
    }
  } else if (style === 'lounge') {
    // The long wall carries a bank of guest seats in waiting rooms.
    const waiting = visitor && title !== 'Study lounge'
    if (waiting) {
      const side = Math.sign(x)
      const inner = x - side * w * 0.247
      kit.bench(x + side * (w / 2 - 0.651), at(2.76), 3 + (pattern % 3))
      guests(inner, back, pattern !== 3)
      if (pattern === 2 || title === 'Reception') workspace(x + side * w * 0.243, back, false)
      else files(x + side * w * 0.23, at(back + 0.416))
      if (pattern % 2) drawers(inner, at(near - 0.19), true)
      else plant(inner, at(near - 0.28), 1.21)
    } else {
      guests(left, back, pattern !== 2)
      if (pattern === 0 || pattern === 3) books(right, at(d - 0.619), w * 0.264, true)
      else if (pattern === 2) lampStand(right, at(d - 1.093))
      else plant(right, at(d - 1.076), 1.16)
      table(right, at(near), w > 8.51 && d > 9.25 && pattern % 2 ? 'round' : 'light', s)
      if (pattern === 0 || pattern === 1) plant(left, at(near - 0.166), 0.88)
      else if (pattern === 2) files(left, at(near))
      else guests(left, near, false)
    }
  } else if (reading) {
    workspace(left, back, visitor)
    if (visitor) {
      files(left, at(near))
      if (pattern % 2) copier(right, at(d - 0.85))
      else drawers(right, at(d - 0.625), true)
      guests(right, near, true)
    } else {
      table(left, at(near), 'light', s)
      books(right, at(back + 0.462), w * 0.346, false)
      if (pattern === 0 || pattern === 2) table(right, at(near), 'desk', s)
      else guests(right, near, true)
    }
  } else {
    // Hands-on work on one side and a shared crit table opposite.
    if (style === 'studio' || title === 'Project room' || d < 7.15) exhibit(right, back)
    else table(right, at(back), w > 9.2 && d > 9.25 ? 'round' : 'desk', s)
    if (pattern === 2 || pattern === 3) workspace(left, near, false)
    else table(left, at(near), 'desk', s)
    if (pattern % 2 || title === 'Project studio' || d < 7.15) pinBoard(left, back)
    else table(left, at(back), audio ? 'computer' : 'desk', s)
    if (pattern === 0) guests(right, near, false)
    else table(right, at(near), w > 8.61 && d > 9.25 && pattern === 4 ? 'round' : 'desk', s)
  }
  if (d >= 11.73) {
    const outer = x + Math.sign(x) * w * 0.254,
      inner = x - Math.sign(x) * w * 0.232
    if (project || reading) table(outer, at(d * 0.503), audio ? 'computer' : 'desk', s)
    else guests(outer, d * 0.503, true)
    if (style === 'gallery' || project) pinBoard(inner, d * 0.507)
    else plant(inner, at(d * 0.53), 1.19)
  }
  return true
}
