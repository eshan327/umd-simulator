import * as T from 'three'
import { Masonry, type Point, type materials } from './archMesh'
import { fronts, stairSection, type Facade } from './entryGrade'

type Paint = ReturnType<typeof materials>
type Stair = ReturnType<typeof stairSection>
const bone = 0xe4ddcc,
  ivory = 0xf9f6eb,
  lead = 0x29312e,
  joint = 0x998e7b

// Pressed hoods, corner stiles and a suspended finial. Five of the buildings
// have the lanterns set high on the wall or on the face of the arcade.
// The matching library lights are set into limestone between the three arches.
export function wallLantern(b: Masonry, m: Paint, x: number, y: number, z: number, scale: number) {
  const black = 0x242924
  const part = (g: T.BufferGeometry, c = black) =>
    b.geometry(m.metal, c, g.scale(scale, scale, scale).translate(x, y, z))
  const rim = (radius: number, other: number, height: number, v: number) =>
    part(new T.CylinderGeometry(radius, other, height, 4).rotateY(Math.PI / 4).translate(0, v, 0))
  rim(0.06, 0.246, 0.145, 0.282)
  rim(0.25, 0.25, 0.046, 0.194)
  rim(0.196, 0.08, 0.113, -0.24)
  rim(0.215, 0.215, 0.035, -0.183)
  for (const v of [-0.33, 0.381]) part(new T.SphereGeometry(0.046, 7, 5).translate(0, v, 0), 0x665a40)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) part(new T.BoxGeometry(0.021, 0.402, 0.022).translate(0.131 * s, 0, 0.131 * k))
    part(new T.BoxGeometry(0.262, 0.014, 0.019).translate(0, 0.097, 0.13 * s))
  }
  part(new T.BoxGeometry(0.021, 0.016, 0.28).translate(0.131, 0.097, 0))
  b.box(m.lamp, 0xffedbf, x, y, z, scale * 0.242, scale * 0.351, scale * 0.242)
}

// Courses and joints are cut to the actual station of each tread.
// Decorative strips stop inside the existing stone cheeks.
function treadFinish(b: Masonry, m: Paint, p: Facade, stair: Stair) {
  const { count, apron, splitAt, landing, rise, span, stepEnd, radiusOffset } = stair
  const start = apron + 0.44
  const full = 2 * span
  const blocks = Math.round(full / 1.694)
  const turn = p.code === 'MIT'
  const curved = (z: number) => radiusOffset * (1 - (z / span) ** 2)
  for (let j = 0; j < count; j++) {
    const next = start + (j + 1) * 0.37 + (j >= splitAt ? landing : 0)
    const y = -(j + 1) * rise
    // A weathered dark reveal under the nosing. The tread edges are
    // brighter where runoff has carried the grit off the stone.
    if (!turn) {
      b.face(m.solid, 0xa79a86, [
        [next + 0.015, y - 0.056, span - 0.196],
        [next + 0.015, y - 0.056, -span + 0.196],
        [next + 0.015, y - 0.032, -span + 0.196],
        [next + 0.015, y - 0.032, span - 0.196],
      ])
    }
    for (let n = 1; n < blocks; n++) {
      const z = full * ((n + (j % 2) * 0.38) / blocks - 0.5)
      const t = next + curved(z)
      const w = 0.007
      const first = t - 0.365
      const edge = turn ? t - 0.031 : t - 0.002
      // Keep clear of the transition between the level landing and the riser.
      b.face(m.solid, joint, [
        [first, y + 0.003, z + w],
        [edge, y + 0.003, z + w],
        [edge, y + 0.003, z - w],
        [first, y + 0.003, z - w],
      ])
      if (!turn)
        b.face(m.solid, joint, [
          [t + 0.009, y - 0.138, z + w],
          [t + 0.009, y - 0.138, z - w],
          [t + 0.009, y - 0.027, z - w],
          [t + 0.009, y - 0.027, z + w],
        ])
    }
  }
  const base = -count * rise
  for (const s of [-1, 1]) {
    const u = (span - (count >= 7 && !turn ? 0.399 : 0.23)) * s
    // Cast shoes at either end of the existing rail. On the paired flights
    // there is also a short level section across the brick landing.
    const ends = [
      [start, 0],
      [stepEnd, base],
    ]
    if (landing)
      ends.push(
        [start + splitAt * 0.37, -splitAt * rise],
        [start + splitAt * 0.37 + landing, -splitAt * rise],
      )
    for (const [x, y] of ends) {
      b.rod(m.metal, lead, [x, y - 0.024, u], [x, y + 0.073, u], 0.069, 8)
      b.rod(m.metal, 0x47463c, [x, y + 0.068, u], [x, y + 0.098, u], 0.053, 8)
    }
    if (['KEY', 'WDS', 'MMH', 'JMZ', 'CHC', 'TYD', 'SKN', 'TLF'].includes(p.code)) {
      const z = s * (span - 0.12)
      const near = stair.back + 0.347
      const far = apron + 0.406
      const copies = Math.ceil((far - near) / 0.15)
      b.box(m.metal, lead, (near + far) / 2, 0.129, z, far - near, 0.039, 0.037)
      for (let i = 1; i < copies; i++) {
        b.box(m.metal, lead, near + ((far - near) * i) / copies, 0.495, z, 0.023, 0.743, 0.022)
      }
    }
    if (!landing) continue
    // The high flight of Key, Woods and Marie Mount has a wide,
    // jointed limestone coping with a drip edge above the landing.
    const run = splitAt * 0.37,
      drop = splitAt * rise,
      length = Math.hypot(run, drop)
    const angle = -Math.atan2(drop, run)
    const mid = s * (span - 0.193)
    const n = Math.ceil(run / 0.979)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const g = new T.BoxGeometry(length / n - 0.014, 0.084, 0.488).rotateZ(angle)
      b.geometry(m.stone, i % 2 ? bone : 0xe7dfce, g.translate(start + u * run, 0.279 - u * drop, mid))
    }
    b.box(m.stone, 0xddd1be, start + run, -drop + 0.198, mid, 0.51, 0.447, 0.525)
    b.box(m.stone, ivory, start + run, -drop + 0.437, mid, 0.556, 0.073, 0.574)
  }
}

// Elliptical fanlight, dark glass, radiating bars and layered archivolt.
// Draw in the +X plane so that the pane faces a visitor on the landing.
function fanlight(b: Masonry, m: Paint, x: number, y: number, w: number, h: number) {
  const pt = (i: number, k: number, d: number): Point => [
    x + d,
    y + h * Math.sin((i * Math.PI) / 24) * k,
    w * Math.cos((i * Math.PI) / 24) * k,
  ]
  for (let i = 0; i < 24; i++) {
    b.face(m.metal, 0x334449, [[x, y, 0], pt(i + 1, 1, 0), pt(i, 1, 0)])
    b.face(m.stone, ivory, [
      pt(i, 1, 0.037),
      pt(i + 1, 1, 0.037),
      pt(i + 1, 1.141, 0.037),
      pt(i, 1.141, 0.037),
    ])
    b.face(m.solid, 0xc1b59c, [
      pt(i, 1.141, 0.037),
      pt(i + 1, 1.141, 0.037),
      pt(i + 1, 1.141, -0.143),
      pt(i, 1.141, -0.143),
    ])
    b.face(m.solid, bone, [
      pt(i, 0.369, 0.026),
      pt(i + 1, 0.369, 0.026),
      pt(i + 1, 0.424, 0.026),
      pt(i, 0.424, 0.026),
    ])
  }
  for (let k = 3; k < 24; k += 3) b.rod(m.solid, bone, pt(k, 0.42, 0.029), pt(k, 1.011, 0.029), 0.016, 5)
  b.box(m.solid, bone, x, y - 0.02, 0, 0.179, 0.093, w * 2.325)
}

function arcade(b: Masonry, m: Paint, p: Facade, stair: Stair) {
  const { front, span } = stair
  const court = p.code === 'TYD'
  const level = court ? 3.422 : 3.805
  const railX = front + (court ? 0.578 : 0.07)
  const end = span - (court ? 0.062 : 0.739)
  const u = court ? 2.218 : (span - 0.82) / 3
  for (const s of [-1, 1]) {
    const z = u * s
    const lx = front + (court ? 0.709 : 0.714),
      ly = court ? 2.043 : 2.554
    wallLantern(b, m, lx, ly, z, 0.989)
    b.box(m.metal, lead, lx - 0.103, ly + 0.216, z, 0.268, 0.086, 0.102)
    // The balcony rails return from the outside posts into the brick.
    const a = stair.back + 0.193
    const n = Math.ceil((railX - a) / 0.166)
    for (const h of [0.122, 0.857])
      b.box(m.metal, lead, (a + railX) / 2, level + h, s * end, railX - a, 0.044, 0.041)
    for (let i = 0; i < n; i++)
      b.box(m.metal, lead, a + (i * (railX - a)) / n, level + 0.488, s * end, 0.024, 0.722, 0.023)
  }
  if (court) {
    // High Tydings court window sits between two scroll brackets.
    const y = p.eave - 0.98 - stair.upper - 0.991
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const w = 0.16 + 0.125 * Math.cos((j - 0.1) * 1.28)
        b.box(m.stone, bone, stair.back + 0.222, y + 0.3 - j * 0.249, side * (0.783 + w / 2), 0.167, 0.249, w)
      }
    }
    b.box(m.stone, ivory, stair.back + 0.241, y - 0.942, 0, 0.402, 0.145, 2.66)
  } else {
    // Recessed downlights beneath the three bays are easiest to see from
    // the base of the Chincoteague and Jiménez stairs.
    for (const z of [-2 * u, 0, 2 * u]) {
      const x = stair.back + p.depth * 0.438
      const y = p.eave - 0.98 - stair.upper
      b.box(m.solid, 0xebe7db, x, y - 0.213, z, 0.527, 0.063, 0.523)
      b.rod(m.lamp, ivory, [x, y - 0.261, z], [x, y - 0.234, z], 0.128, 10)
    }
  }
}

// Add the open railing shown at the base of H.J. Patterson's lantern.
// The surveyed peak rises through the platform along its long axis.
function cupola(city: Masonry, m: Paint) {
  const ledge = new Masonry()
  ledge.box(m.solid, ivory, 0, -0.109, 0, 5.99, 0.214, 7.89)
  ledge.box(m.solid, bone, 0, -0.242, 0, 5.77, 0.091, 7.65)
  ledge.box(m.solid, 0xe2ddce, 0, -1.526, 0, 5.393, 2.57, 7.205)
  for (let i = 0; i < 4; i++) {
    const face = new Masonry()
    const rx = i % 2 ? 3.835 : 2.881,
      rz = i % 2 ? 2.881 : 3.835
    face.box(m.solid, ivory, rx, 0.428, rz, 0.176, 0.928, 0.176)
    face.box(m.solid, bone, rx, 0.867, rz, 0.242, 0.115, 0.242)
    face.box(m.solid, ivory, rx, 0.402, 0, 0.158, 0.821, 0.172)
    for (const v of [0.082, 0.772]) face.box(m.solid, bone, rx, v, 0, 0.127, 0.084, 2 * rz)
    const n = Math.round(rz / 0.192)
    for (let s = 1 - n; s < n; s++) {
      if (s !== 0) face.box(m.solid, ivory, rx, 0.424, (s * rz) / n, 0.06, 0.627, 0.06)
    }
    for (const s of [-1, 1]) face.box(m.solid, bone, rx, 0.691, s * rz * 0.5, 0.092, 0.05, rz - 0.189)
    ledge.append(face, 0, 0, 0, (i * Math.PI) / 2)
  }
  city.append(ledge, -83.6, 37.167, -123.9, 0.021)
}

function hall(b: Masonry, m: Paint, p: Facade, stair: Stair) {
  const { code } = p
  const { back } = stair
  const top = p.eave - 0.98 - stair.upper
  const block = (d: number, y: number, z: number, depth: number, h: number, w: number, tint = ivory) =>
    b.box(m.stone, tint, back + d, y, z, depth, h, w)
  const lamplight = (u: number, y: number, size: number) => {
    for (const s of [-1, 1]) {
      block(0.151, y, u * s, 0.184, 0.446, 0.161, lead)
      b.rod(m.metal, lead, [back + 0.151, y + 0.174, u * s], [back + 0.451, y + 0.236, u * s], 0.032, 6)
      wallLantern(b, m, back + 0.433, y, u * s, size)
    }
  }
  function panel(d: number, y: number, z: number, width: number, height: number) {
    block(d, y, z, 0.068, height, width, bone)
    for (const side of [-1, 1]) {
      block(d + 0.04, y, z + (side * (width - 0.054)) / 2, 0.066, height, 0.054)
      block(d + 0.04, y + (side * (height - 0.053)) / 2, z, 0.066, 0.053, width - 0.115)
    }
  }
  switch (code) {
    case 'ADM':
      // The shallow rectangular spandrels between the two rows of glazing
      // have inset round bosses, as photographed from the eastern plaza.
      for (const u of [-2.67, 0, 2.67]) {
        panel(0.346, 4.737, u, 1.981, 0.957)
        b.rod(m.stone, 0xd6c9b4, [back + 0.376, 4.737, u], [back + 0.446, 4.737, u], 0.358, 16)
        b.rod(m.stone, ivory, [back + 0.44, 4.737, u], [back + 0.474, 4.737, u], 0.284, 16)
        for (const side of [-1, 1]) panel(0.416, 4.737, u + side * 0.661, 0.459, 0.721)
      }
      break
    case 'HJP':
      // The campus entrance catalog and the oblique collegiate photo
      // both show the half-round fanlight above Patterson's paired leaves.
      block(0.548, 3.497, 0, 0.255, 1.517, 2.899)
      block(0.575, 4.323, 0, 0.286, 0.149, 3.07, bone)
      block(0.509, 4.439, 0, 0.471, 0.094, 3.29)
      fanlight(b, m, back + 0.688, 2.836, 1.041, 1.031)
      for (const s of [-1, 1]) block(0.628, 3.517, s * 1.321, 0.157, 1.45, 0.124, bone)
      break
    case 'WDS': {
      lamplight(2.728, 2.298, 1.138)
      // The primary entrance plate in Facilities' door study shows a
      // dentil course, an urn in the broken pediment and diamond muntins.
      block(0.52, 3.435, 0, 0.194, 0.09, 2.923)
      for (let k = -8; k <= 8; k++) block(0.507, 3.356, k * 0.166, 0.136, 0.086, 0.073, bone)
      block(0.693, 3.607, 0, 0.174, 0.152, 0.494, bone)
      b.geometry(
        m.stone,
        ivory,
        new T.LatheGeometry(
          [
            [0.154, 3.678],
            [0.086, 3.727],
            [0.074, 3.804],
            [0.167, 3.888],
            [0.184, 3.987],
            [0.131, 4.079],
            [0.173, 4.103],
            [0.143, 4.165],
            [0.021, 4.238],
            [0, 4.274],
          ].map(([r, v]) => new T.Vector2(r, v)),
          12,
        ).translate(back + 0.722, 0, 0),
      )
      for (const s of [-1, 1]) {
        const v = back + 0.678
        b.rod(m.stone, bone, [v, 3.525, s * 1.364], [v, 3.97, s * 0.323], 0.076, 7)
        b.rod(m.stone, ivory, [v, 3.962, s * 0.323], [v + 0.102, 3.962, s * 0.323], 0.118, 10)
      }
      for (const side of [-1, 1]) {
        block(0.177, 2.161, side * 1.489, 0.19, 4.325, 0.225)
        block(0.257, 4.218, side * 1.489, 0.191, 0.144, 0.327, bone)
      }
      break
    }
    case 'TLF':
      lamplight(1.721, 2.058, 0.912)
      for (const s of [-1, 1]) panel(0.281, 1.398, s * 1.213, 0.199, 2.163)
      break
    case 'SYM':
      // Carved swan-neck molding with a central drop high over the
      // Symons transom. This relief stands in for the actual carving.
      for (const s of [-1, 1]) {
        let a: Point = [back + 0.67, 3.58, s * 1.32]
        for (let i = 1; i <= 9; i++) {
          const t = i / 9
          const c: Point = [back + 0.67, 3.58 + 0.462 * t * t, s * (1.32 - 1.047 * t)]
          b.rod(m.stone, 0xd1ba96, a, c, 0.083, 6)
          a = c
        }
        b.rod(m.stone, ivory, a, [back + 0.758, a[1], a[2]], 0.126, 10)
      }
      b.rod(m.stone, 0xc9ad89, [back + 0.598, 4.002, 0], [back + 0.721, 4.002, 0], 0.178, 12)
      break
    case 'SKN':
      // The central upper opening carries a broad semicircular arch.
      // Keep it below the overhanging soffit, over the three sashes.
      fanlight(b, m, back + 0.354, top - 0.762, 1.595, 0.567)
      for (const s of [-1, 1]) block(0.274, top - 1.922, s * 1.728, 0.093, 2.381, 0.148, bone)
      break
    case 'LEE':
    case 'MIT':
      // Side pilasters with square cut bases and a narrow projecting crown.
      for (const s of [-1, 1]) {
        const u = (code === 'MIT' ? 1.617 : 1.424) * s
        block(0.207, 1.508, u, 0.21, 2.925, 0.176)
        block(0.265, 0.217, u, 0.209, 0.435, 0.263, bone)
        for (const h of [2.73, 2.824, 2.94]) block(0.282, h, u, 0.247, 0.065, 0.272)
      }
      block(0.319, 3.014, 0, 0.117, 0.108, code === 'MIT' ? 3.419 : 3.129)
      break
    case 'KEY':
      for (const side of [-1, 1]) {
        block(0.231, 1.868, 1.383 * side, 0.25, 3.624, 0.145)
        block(0.229, 3.526, 1.383 * side, 0.314, 0.189, 0.321, bone)
      }
      block(0.425, 3.311, 0, 0.184, 0.08, 2.812, bone)
      break
    case 'ESJ':
      // The central Mall-side lintel carries a much shallower stepped
      // ornament than the gable up at the cornice.
      for (const s of [-1, 1]) {
        block(0.227, 1.722, s * 1.463, 0.21, 3.312, 0.161)
        block(0.273, 3.391, s * 1.463, 0.307, 0.174, 0.316, bone)
      }
      block(0.538, 3.463, 0, 0.155, 0.151, 3.381)
      for (let i = -6; i <= 6; i++) block(0.521, 3.362, i * 0.229, 0.128, 0.104, 0.07, bone)
      break
    case 'MMH':
      block(0.201, 3.762, 0, 0.342, 0.613, 2.904, bone)
      panel(0.376, 3.765, 0, 2.837, 0.424)
      for (const s of [-1, 1]) panel(0.342, 1.593, s * 1.294, 0.191, 2.469)
      break
  }
}

export function porchFinishes(city: Masonry, m: Paint, ground: (x: number, z: number) => number) {
  cupola(city, m)
  for (const p of fronts) {
    if (p.style === 'glass') continue
    const stair = stairSection(p, ground)
    const b = new Masonry()
    treadFinish(b, m, p, stair)
    if (p.style === 'arcade' || p.code === 'TYD') arcade(b, m, p, stair)
    else hall(b, m, p, stair)
    city.append(b, p.x, stair.upper, p.z, p.angle)
  }
}
