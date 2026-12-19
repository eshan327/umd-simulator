import * as THREE from 'three'
import { Masonry, materials, pattern } from './archMesh'

type Facade = {
  name: string
  x: number
  z: number
  angle: number
  width: number
  eave: number
  ridge: number
  columns: number
  depth: number
  style?: 'brick' | 'fluted' | 'lintel' | 'glass' | 'arcade' | 'flat'
  steps?: number
}
const north = Math.PI / 2 + 0.024,
  south = -Math.PI / 2 + 0.024
// The origin of each section is the centre of its surveyed gable. Heights are in the grade grid datum.
const fronts: Facade[] = [
  {
    name: 'THOMAS V. MILLER, JR. ADMINISTRATION BUILDING',
    x: 204.4,
    z: -5.2,
    angle: Math.PI + 0.022,
    width: 14.77,
    eave: 12.08,
    ridge: 15.11,
    columns: 6,
    depth: 4.85,
  },
  {
    name: 'FRANCIS SCOTT KEY HALL',
    x: -72.1,
    z: 80.37,
    angle: north,
    width: 15.56,
    eave: 22.1,
    ridge: 25.8,
    columns: 6,
    depth: 2.3,
  },
  {
    name: 'WOODS HALL',
    x: 36.9,
    z: 77.9,
    angle: north,
    width: 13.49,
    eave: 17.5,
    ridge: 19.7,
    columns: 4,
    depth: 2.34,
  },
  {
    name: 'SYMONS HALL',
    x: 126.73,
    z: -84.4,
    angle: south,
    width: 9.72,
    eave: 15.1,
    ridge: 18.5,
    columns: 6,
    depth: 1.9,
  },
  {
    name: 'H. J. PATTERSON HALL',
    x: -82.36,
    z: -88.9,
    angle: south,
    width: 10.64,
    eave: 27,
    ridge: 30.4,
    columns: 6,
    depth: 2.08,
  },
  {
    name: 'JUAN RAMÓN JIMÉNEZ HALL',
    x: -198.1,
    z: -72.36,
    angle: south,
    width: 11.8,
    eave: 28.2,
    ridge: 32.2,
    columns: 4,
    depth: 2.08,
  },
  {
    name: 'CHINCOTEAGUE HALL',
    x: -195.95,
    z: 72.4,
    angle: north,
    width: 11.79,
    eave: 28.5,
    ridge: 31.9,
    columns: 4,
    depth: 2.49,
    style: 'arcade',
    steps: 9,
  },
  {
    name: 'MARIE MOUNT HALL',
    x: 130.36,
    z: 76.4,
    angle: north,
    width: 10.7,
    eave: 14.8,
    ridge: 19.08,
    columns: 4,
    depth: 1.85,
  },
  {
    name: 'EDWARD ST. JOHN LEARNING AND TEACHING CENTER',
    x: 32,
    z: -81.22,
    angle: south,
    width: 12.88,
    eave: 18.77,
    ridge: 21.7,
    columns: 6,
    depth: 2.24,
    style: 'fluted',
  },
  {
    name: 'MILLARD E. TYDINGS HALL',
    x: -151,
    z: 117.48,
    angle: north,
    width: 9.48,
    eave: 28.827,
    ridge: 31.3,
    columns: 4,
    depth: 2.22,
    style: 'flat',
    steps: 5,
  },
  {
    name: 'CLARENCE M. MITCHELL, JR. BUILDING',
    x: 239,
    z: -70.75,
    angle: south,
    width: 15.36,
    eave: 10.23,
    ridge: 14.8,
    columns: 4,
    depth: 2.39,
    style: 'lintel',
    steps: 3,
  },
  {
    name: 'LEE BUILDING',
    x: 242,
    z: 57.19,
    angle: north,
    width: 12.41,
    eave: 11.14,
    ridge: 13.6,
    columns: 6,
    depth: 1.93,
    style: 'lintel',
    steps: 3,
  },
  {
    name: 'TALIAFERRO HALL',
    x: -71,
    z: 142.64,
    angle: south,
    width: 14.57,
    eave: 25.47,
    ridge: 28.52,
    columns: 6,
    depth: 2.08,
    style: 'flat',
  },
  {
    name: 'SKINNER BUILDING',
    x: 38,
    z: 141,
    angle: south + 0.01,
    width: 15.04,
    eave: 24.255,
    ridge: 27,
    columns: 6,
    depth: 2.06,
    style: 'brick',
  },
  // The recessed wings are set back about two metres from the main south face.
  {
    name: 'ACADEMY LOFT',
    x: 21,
    z: -83.28,
    angle: south,
    width: 4.34,
    eave: 0,
    ridge: 0,
    columns: 0,
    depth: 1.47,
    style: 'glass',
    steps: 2,
  },
  {
    name: 'GROUND ENTRANCE',
    x: 44,
    z: -83.63,
    angle: south,
    width: 4.34,
    eave: 0,
    ridge: 0,
    columns: 0,
    depth: 1.47,
    style: 'glass',
    steps: 2,
  },
]
const ivory = 0xfffdf5,
  trim = 0xe4dbce,
  lead = 0x1d292c,
  sandstone = 0xc7b9a7

// Reserve only the portion of the surveyed wall that a modeled portico covers.
// Include one half-bay of clearance at the sides so window trim cannot pierce the brick.
export function coversWindow(x: number, y: number, z: number) {
  for (const p of fronts) {
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx) > 11 || Math.abs(dz) > 11) continue
    const c = Math.cos(p.angle),
      s = Math.sin(p.angle)
    const front = c * dx - s * dz,
      lateral = s * dx + c * dz
    if (front < -p.depth - 1 || front > 1.22 || Math.abs(lateral) > p.width / 2 + 0.88) continue
    if (y < (p.style === 'glass' ? 11.5 : p.eave + 1.01)) return true
  }
  return false
}
// Cut back the solid projection of Miller's portico, preserving its surveyed roof and the wings.
export function millerPortico(x: number, z: number) {
  return x < 207 && Math.abs(z + 5.2) < 8
}

export function entries(
  city: Masonry,
  m: ReturnType<typeof materials>,
  ground: (x: number, z: number) => number,
) {
  // Patterson's lantern is set well behind the south-facing pediment.
  const bellX = -83.6,
    bellZ = -123.9
  for (const [h, r, depth] of [
    [36.9, 2.49, 0.25],
    [37.55, 2.27, 0.77],
    [38.11, 2.15, 0.16],
    [40.73, 2.12, 0.16],
    [40.96, 2.26, 0.25],
  ]) {
    city.box(m.solid, ivory, bellX, h, bellZ, 2 * r, depth, r * 2)
  }
  for (const sign of [-1, 1]) {
    city.box(m.metal, lead, bellX + sign * 1.79, 39.39, bellZ, 0.12, 2.51, 2.92)
    city.box(m.metal, lead, bellX, 39.39, bellZ + sign * 1.83, 2.94, 2.51, 0.12)
    for (const t of [-1.68, -1.22, 1.22, 1.68]) {
      for (const [dx, dz] of [
        [t, 1.88 * sign],
        [1.88 * sign, t],
      ])
        city.rod(m.solid, ivory, [bellX + dx, 38.15, bellZ + dz], [bellX + dx, 40.72, bellZ + dz], 0.158, 8)
    }
  }
  city.rod(m.metal, 0xd1ac66, [bellX, 43.45, bellZ], [bellX, 45.11, bellZ], 0.056)
  city.geometry(m.metal, 0xe7b94d, new THREE.SphereGeometry(0.206, 10, 8).translate(bellX, 43.65, bellZ))
  const sections = fronts.map((entry, i) => {
    const { x, z, angle, width: w, columns, depth: d, style, ridge } = entry
    const c = Math.cos(angle),
      s = Math.sin(angle),
      miller = i === 0
    const b = new Masonry()
    const span = w * 0.5
    const apron = miller ? 0 : d + 0.15
    const back = apron - d,
      front = apron - 0.2
    const count = entry.steps ?? (miller ? 7 : 4),
      run = 0.37 * count,
      stepEnd = apron + 0.44 + run,
      base = ground(x + stepEnd * c, z - stepEnd * s),
      rise = 0.14,
      upper = base + count * rise
    const sideDoor = style === 'glass',
      eave = sideDoor ? upper + 3.887 : entry.eave,
      top = eave - 0.98
    const columnRadius = Math.min(0.49, (top - upper) / 17.5, columns ? w / (columns * 4.7) : 0)
    // The entrance bay is wider than the window bays. Leave at least 1.5 m
    // between plinths and distribute the remaining columns evenly out to the ends.
    const shaft = (j: number) => {
      const q = j - (columns - 1) / 2
      const outer = span - 0.82
      const inner = Math.max(outer / (columns - 1), 0.757 + 1.42 * columnRadius)
      return Math.sign(q) * THREE.MathUtils.lerp(inner, outer, (Math.abs(q) - 0.5) / (columns / 2 - 1))
    }

    if (sideDoor) {
      // The glass side entrances have cantilevered canopies and no free-standing supports.
      b.box(m.stone, ivory, back, upper + 1.71, 0, 0.443, 3.42, w)
      b.box(m.metal, lead, back + 0.251, upper + 1.59, 0, 0.129, 3.18, w - 0.31)
      for (const sign of [-1, 1]) {
        for (const offset of [0.498, 1.415]) {
          b.front(
            m.glass,
            0xc0dfeb,
            back + 0.329,
            upper + 1.39,
            sign * offset,
            offset < 1 ? 0.903 : 0.789,
            2.37,
          )
          b.front(
            m.glass,
            0xc0dfeb,
            back + 0.329,
            upper + 2.872,
            sign * offset,
            offset < 1 ? 0.903 : 0.789,
            0.461,
          )
        }
        b.box(m.metal, 0xbda57c, back + 0.411, upper + 1.11, sign * 0.153, 0.133, 0.581, 0.041)
        b.rod(
          m.metal,
          lead,
          [back + 0.27, upper + 4.48, sign * 1.44],
          [apron, upper + 3.59, sign * 1.44],
          0.021,
        )
        b.box(m.lamp, ivory, back + 0.78, upper + 3.102, sign * 0.992, 0.124, 0.036, 0.894)
      }
      b.box(m.metal, lead, back + d / 2, upper + 3.197, 0, d + 0.677, 0.16, w + 0.342)
      b.box(m.solid, ivory, apron + 0.19, upper + 3.418, 0, 0.19, 0.502, w + 0.118)
      b.box(m.metal, lead, apron + 0.19, upper + 3.685, 0, 0.275, 0.112, w + 0.272)
      b.box(m.solid, 0x9d1822, apron + 0.31, upper + 3.153, 0, 0.054, 0.081, w + 0.321)
    } else {
      // Brick back wall, wood-framed fanlights and doors in the shadow of the porch.
      b.box(m.brick, 0xbfa898, back - 0.17, (eave + base) / 2 - 0.55, 0, 0.48, eave - base + 1.1, w, 3.45)
      const door = (u: number) => {
        b.box(m.stone, trim, back + 0.11, upper + 1.45, u, 0.21, 2.94, 2.38)
        if (style === 'lintel' || style === 'brick') {
          b.box(m.stone, ivory, back + 0.25, upper + 3.156, u, 0.35, 0.827, 2.479)
          b.box(m.metal, lead, back + 0.421, upper + 3.105, u, 0.06, 0.541, 2.061)
          for (const t of [-1, 0, 1])
            b.front(m.glass, 0xd4e8e9, back + 0.458, upper + 3.105, u + t * 0.661, 0.605, 0.463)
          b.box(m.solid, ivory, back + 0.301, upper + 3.603, u, 0.417, 0.139, 2.715)
        } else {
          b.rod(m.solid, ivory, [back + 0.13, upper + 2.8, u], [back + 0.3, upper + 2.8, u], 1.17, 24)
          b.rod(m.metal, lead, [back + 0.27, upper + 2.8, u], [back + 0.32, upper + 2.8, u], 1.02, 24)
        }
        b.box(m.metal, lead, back + 0.29, upper + 1.405, u, 0.17, 2.81, 2.08)
        for (const sign of [-1, 1]) {
          b.front(m.glass, 0xbdced3, back + 0.39, upper + 1.61, u + sign * 0.5, 0.86, 2.07)
          const handle = u + sign * 0.1
          for (const y of [1.01, 1.33])
            b.box(m.metal, 0x866c42, back + 0.453, upper + y, handle, 0.136, 0.034, 0.042)
          b.rod(
            m.metal,
            0xcdab67,
            [back + 0.516, upper + 0.976, handle],
            [back + 0.516, upper + 1.364, handle],
            0.022,
            8,
          )
          b.box(m.metal, 0x776349, back + 0.382, upper + 0.201, u + sign * 0.502, 0.018, 0.236, 0.89)
          b.box(m.metal, 0x576260, back + 0.389, upper + 0.437, u + sign * 0.502, 0.021, 0.05, 0.91)
        }
        b.box(m.metal, 0x384345, back + 0.396, upper + 1.388, u, 0.029, 2.716, 0.027)
        b.box(m.stone, ivory, back + 0.443, upper + 0.017, u, 0.195, 0.034, 2.12)
        if (style !== 'lintel' && style !== 'brick')
          for (let a = 0; a <= Math.PI; a += Math.PI / 6)
            b.rod(
              m.solid,
              sandstone,
              [back + 0.36, upper + 2.8, u],
              [back + 0.36, upper + 2.8 + 1.02 * Math.sin(a), u + 1.02 * Math.cos(a)],
              0.022,
              5,
            )
      }
      const window = (u: number, v: number) => {
        b.box(m.solid, trim, back + 0.15, v, u, 0.21, 2.39, 1.53)
        b.front(m.glass, 0xd8e9e8, back + 0.28, v, u, 1.31, 2.17)
        for (const dy of [-0.74, -0.37, 0, 0.37, 0.74])
          b.box(m.solid, trim, back + 0.302, v + dy, u, 0.05, 0.038, 1.33)
        b.box(m.solid, trim, back + 0.299, v, u, 0.062, 2.2, 0.048)
        b.box(m.stone, ivory, back + 0.22, v - 1.27, u, 0.39, 0.15, 1.73)
      }
      const arcade = style === 'arcade'
      const plinth = arcade ? upper + 4.56 : upper
      const spread = (w - 1.64) / (columns - 1)
      for (let j = 0; j < columns - 1; j++) {
        const u = (j - (columns - 2) / 2) * spread
        if (arcade || j === (columns - 2) / 2 || ((miller || i === 5) && Math.abs(u) <= spread * 1.1)) door(u)
        else window(u, upper + 1.87)
        window(u, top - 1.83)
        if (top - upper > 10.15) window(u, (top + upper) * 0.5 + 0.25)
      }

      if (arcade) {
        // Chincoteague has a stone arcade carrying the upper colonnade.
        for (let j = 0; j < columns; j++) {
          const u = shaft(j)
          for (let i = 0; i < 8; i++)
            b.box(
              m.stone,
              i % 2 === 0 ? 0xe2d7c5 : 0xeee5d7,
              front,
              upper + 0.168 + 0.336 * i,
              u,
              1.25,
              0.327,
              1.142,
            )
          b.box(m.solid, ivory, front, upper + 2.652, u, 1.381, 0.165, 1.32)
          if (j === columns - 1) continue
          const middle = (u + shaft(j + 1)) / 2
          // Radial cut stone voussoirs and a shallow projecting keystone.
          for (let k = -7; k <= 7; k++) {
            const angle = (k * Math.PI) / 15
            const g = new THREE.BoxGeometry(k === 0 ? 1.376 : 1.233, k === 0 ? 0.601 : 0.479, 0.292)
            b.geometry(
              m.stone,
              k === 0 ? ivory : trim,
              g
                .rotateX(angle)
                .translate(front, upper + 2.666 + 1.344 * Math.cos(angle), middle + 1.344 * Math.sin(angle)),
            )
          }
          for (const s of [-1, 1]) {
            b.box(m.stone, sandstone, front, upper + 3.423, middle + s * 1.607, 1.123, 1.63, 0.433)
            b.box(m.stone, trim, front, upper + 3.819, middle + s * 1.232, 1.112, 0.891, 0.484)
          }
        }
        b.box(m.stone, trim, front, upper + 4.258, 0, 1.26, 0.415, w)
        b.box(m.solid, ivory, front, upper + 4.477, 0, 1.523, 0.186, w + 0.263)
      }
      for (let j = 0; j < columns; j++) {
        const u = shaft(j),
          r = columnRadius
        if (style === 'brick') {
          b.box(m.brick, 0xe8d9cf, front, (top + plinth) / 2, u, r * 1.92, top - plinth, r * 1.92, 3.45)
          for (const y of [plinth + 0.354, top - 0.436])
            b.box(m.stone, ivory, front, y, u, 2.425 * r, 0.354, 2.425 * r)
        } else {
          const column = new THREE.LatheGeometry(
            [
              [1.32, plinth + 0.11],
              [1.32, plinth + 0.25],
              [1.14, plinth + 0.29],
              [1.12, plinth + 0.35],
              [1, plinth + 0.43],
              [0.84, top - 0.59],
              [0.96, top - 0.55],
              [0.91, top - 0.48],
              [1.15, top - 0.26],
              [1.28, top - 0.19],
              [1.28, top - 0.14],
            ].map(([scale, h]) => new THREE.Vector2(scale * r, h)),
            18,
          )
          b.geometry(m.solid, ivory, column.translate(front, 0, u))
        }
        b.box(m.stone, trim, front, plinth + 0.08, u, 2.84 * r, 0.16, 2.84 * r)
        b.box(m.solid, ivory, front, top - 0.1, u, 2.83 * r, 0.22, 2.83 * r)
        if (miller || style === 'fluted' || style === 'flat') {
          for (let k = 0; k < 16; k++) {
            const a = (k * Math.PI) / 8
            b.rod(
              m.solid,
              trim,
              [front + r * Math.cos(a), plinth + 0.5, u + r * Math.sin(a)],
              [front + r * 0.84 * Math.cos(a), top - 0.6, u + r * 0.84 * Math.sin(a)],
              0.023,
              5,
            )
          }
        }
      }
      for (const k of [-1, 0, 1]) {
        const x = back + d * 0.57,
          u = k * w * 0.321
        b.box(m.metal, lead, x, top - 0.105, u, 0.572, 0.133, 0.572)
        b.box(m.lamp, ivory, x, top - 0.169, u, 0.481, 0.041, 0.481)
      }
      // Roof fascia, cornice and a triangular tympanum. County side wings stay in place.
      for (const [y, h, ext, color] of [
        [top, 0.11, 0.3, trim],
        [top + 0.44, 0.77, 0.27, ivory],
        [eave - 0.14, 0.21, 0.51, trim],
        [eave, 0.12, 0.65, ivory],
      ]) {
        b.box(m.solid, color, apron - d / 2, y, 0, d + ext * 2, h, w + ext)
      }
      const relief = apron + 0.32
      const peak = ridge - eave
      if (style === 'flat') {
        b.box(m.stone, trim, apron - d / 2, eave + 0.317, 0, d + 0.427, 0.519, w + 0.073)
        b.box(m.solid, ivory, apron - d / 2, eave + 0.628, 0, d + 0.657, 0.141, w + 0.317)
        b.box(m.slate, 0xc2cad2, apron - d / 2, eave + 0.734, 0, d + 0.235, 0.083, w - 0.125)
      } else {
        b.face(m.stone, i === 2 ? 0xd9cbb7 : ivory, [
          [relief, eave, span],
          [relief, eave, -span],
          [relief, ridge, 0],
        ])
        for (const sign of [-1, 1]) {
          const slope = Math.atan2(sign * peak, span)
          const len = Math.hypot(span, peak)
          for (const [depth, fascia, h, style, color] of [
            [d + 0.64, apron - d / 2, 0.19, m.slate, 0xf0f3fb],
            [0.27, apron + 0.43, 0.36, m.solid, ivory],
          ] as const) {
            const g = new THREE.BoxGeometry(depth, h, len + 0.23)
            b.geometry(style, color, g.rotateX(slope).translate(fascia, eave + peak / 2, sign * span * 0.5))
          }
        }
      }
      for (let u = -span + 0.11; u < span; u += 0.34)
        b.box(m.solid, ivory, apron + 0.45, eave - 0.287, u, 0.21, 0.139, 0.117)
      if (!miller && style !== 'flat') {
        b.rod(m.solid, trim, [relief, eave + peak * 0.42, 0], [relief + 0.1, eave + peak * 0.42, 0], 0.61, 24)
        b.rod(
          m.metal,
          lead,
          [relief + 0.09, eave + peak * 0.42, 0],
          [relief + 0.15, eave + peak * 0.42, 0],
          0.486,
          24,
        )
        for (let k = -2; k < 3; k++)
          b.box(m.solid, sandstone, relief + 0.16, eave + peak * 0.42 + 0.141 * k, 0, 0.05, 0.039, 0.73)
      }
    }
    const radiusOffset = entry.name.includes('MITCHELL') ? 0.43 : 0
    b.box(m.stone, sandstone, back + d / 2, upper - 0.92, 0, d + 0.9, 1.84, w)
    for (let j = 0; j < count; j++) {
      const center = apron + 0.44 + (j + 0.5) * 0.37
      if (radiusOffset) {
        const y = upper - (j + 1) * rise
        const rounded = (px: number) => radiusOffset * (1 - (px / span) ** 2)
        for (let k = 0; k < 28; k++) {
          const left = (k / 28 - 0.5) * w,
            right = left + w / 28
          const x = center + 0.184 + rounded(left),
            q = center + 0.184 + rounded(right)
          const mid = (left + right) / 2
          b.box(m.stone, trim, center - 0.2, y - 0.56, mid, 0.08, 1.119, w / 28 + 0.002)
          b.face(m.stone, trim, [
            [x, y, left],
            [center - 0.17, y, left],
            [center - 0.17, y, right],
            [q, y, right],
          ])
          b.face(m.stone, trim, [
            [x, y, left],
            [q, y, right],
            [q, y - 1.12, right],
            [x, y - 1.12, left],
          ])
          b.rod(m.solid, ivory, [x, y, left], [q, y, right], 0.022, 5)
        }
      } else {
        b.box(m.stone, trim, center, upper - (j + 1) * rise - 0.56, 0, 0.38, 1.12, w)
        b.box(m.solid, ivory, center + 0.18, upper - (j + 1) * rise - 0.016, 0, 0.047, 0.032, w)
      }
    }
    const rails = [-span + 0.23, span - 0.23]
    if (miller) rails.push(-2.58, 2.58)
    for (const u of rails) {
      b.rod(m.metal, lead, [apron + 0.44, upper + 0.89, u], [stepEnd, base + 0.89, u], 0.038)
      for (const t of [0, 0.5, 1]) {
        const px = apron + 0.44 + run * t,
          py = upper - (upper - base) * t
        b.rod(m.metal, lead, [px, py - 0.21, u], [px, py + 0.89, u], 0.033)
      }
    }
    for (const sign of [-1, 1]) {
      const side = sign * (span - 0.12)
      b.rod(m.metal, lead, [back + 0.32, upper + 0.88, side], [apron + 0.42, upper + 0.88, side], 0.032)
      for (const px of [back + 0.33, apron + 0.41])
        b.rod(m.metal, lead, [px, upper, side], [px, upper + 0.88, side], 0.032)
      b.box(m.metal, lead, back + 0.36, upper + 2.51, sign * (span - 0.38), 0.33, 0.94, 0.38)
      b.box(m.lamp, ivory, back + 0.39, upper + 2.5, sign * (span - 0.38), 0.34, 0.61, 0.28)
    }
    city.append(b, x, 0, z, angle)
    return {
      x,
      z,
      eave,
      c,
      s,
      span,
      upper,
      base,
      back,
      apron,
      stepEnd,
      radiusOffset,
      front,
      shaft,
      columns,
      columnRadius,
      rails,
    }
  })
  // One atlas for the inscriptions.
  const letters = m.textured(
    pattern(2048, 128 * fronts.length, (ctx) => {
      ctx.fillStyle = '#fffdf7'
      ctx.fillRect(0, 0, 2048, 128 * fronts.length)
      ctx.font = 'bold 85px Georgia,serif'
      ctx.fillStyle = '#423d35'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      fronts.forEach((p, i) => ctx.fillText(p.name, 1024, i * 128 + 69, 1900))
    }),
  )
  fronts.forEach(({ x, z, width, angle, style }, i) => {
    const { eave } = sections[i],
      halfHeight = style === 'glass' ? 0.233 : 0.32
    const b = new Masonry()
    const r = 0.425 * width,
      y = eave - (style === 'glass' ? 0.469 : 0.54),
      f = sections[i].apron + 0.293
    const top = 1 - (i + 0.015) / fronts.length,
      bottom = top - 0.97 / fronts.length
    b.face(
      letters,
      ivory,
      [
        [f, y - halfHeight, r],
        [f, y - halfHeight, -r],
        [f, y + halfHeight, -r],
        [f, y + halfHeight, r],
      ],
      [
        [0, bottom],
        [1, bottom],
        [1, top],
        [0, top],
      ],
    )
    city.append(b, x, 0, z, angle)
  })
  function sample(x: number, z: number, r?: number) {
    for (const p of sections) {
      if (Math.abs(x - p.x) > 10 || Math.abs(z - p.z) > 10) continue
      const u = (x - p.x) * p.c - (z - p.z) * p.s,
        v = (x - p.x) * p.s + (z - p.z) * p.c
      const outer = p.stepEnd + p.radiusOffset * Math.max(0, 1 - (v / p.span) ** 2)
      if (u < p.back - 1 || u > outer + (r || 0) || Math.abs(v) > p.span + (r || 0)) continue
      if (r === undefined)
        return THREE.MathUtils.lerp(
          p.upper,
          p.base,
          THREE.MathUtils.clamp((u - p.apron - 0.44) / (outer - p.apron - 0.44), 0, 1),
        )
      if (u < p.back + 0.38 + r) return true
      if (u <= p.apron + 0.44 + r && Math.abs(v) > p.span - 0.16 - r) return true
      if (u > p.apron + 0.44 - r && p.rails.some((rail) => Math.abs(v - rail) < r + 0.04)) return true
      if (Math.abs(u - p.front) > 1.5 * p.columnRadius + r) continue
      for (let j = 0; j < p.columns; j++)
        if (Math.abs(v - p.shaft(j)) < 1.42 * p.columnRadius + r) return true
    }
  }
  return {
    blocked: (x: number, z: number, r: number) => sample(x, z, r) === true,
    surface: (x: number, z: number) => sample(x, z) as number | undefined,
  }
}
