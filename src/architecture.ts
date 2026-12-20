import { exteriorStep } from './exteriorStep'
import { stampDoors } from './northSite'
import type { buildNorth } from './northDistrict'
import { esjLandings } from './esjLandings'
import { porchFinishes, wallLantern } from './porchFinishes'
import { sundial } from './sundial'
import { courtDetails } from './archCourts'
import { mallRoofs, roofSurfaces } from './mallRoofs'
import { roofDetails } from './roofDetails'
import * as THREE from 'three'
import { skinAt } from './facades'
import { annexWall, glassAnnex } from './archAnnex'
import { dialSupport, dialX, dialY, dialZ, dialRadius, terrainSurface, flights } from './approach'
import { exteriorDoors, type DoorAssembly } from './exteriorDoors'
import { entries, millerPortico, coversWindow } from './archEntries'
import shells from '../study/data/shells.json'
import { Masonry, materials, pattern, columnFinish, type Point } from './archMesh'

type Palette = ReturnType<typeof materials>
type Position = [number, number]
type Ground = (x: number, z: number) => number
type Obstacle = [number, number, number, number]
const PORTICO = 458078
const shellX = -212.74,
  shellZ = 0.48,
  shellY = 13.58,
  yaw = 0.009
const offWhite = 0xfffbf1,
  bone = 0xeae3d3,
  shadow = 0xada38e,
  iron = 0x273334

// County walls are pairs of triangles. Match those with identical vertical
// and horizontal extents before laying out openings. Gables and returns of
// different heights keep their own faces, even if they share an eave.
function wallPairs(xyz: number[]) {
  const pairs = new Map<number, number>()
  const first = new Map<string, number>()
  for (let i = 0; i < xyz.length; i += 9) {
    const ends = new Set<string>(),
      levels = new Set<number>()
    for (let j = i; j < i + 9; j += 3) {
      ends.add(xyz[j] + ',' + xyz[j + 2])
      levels.add(xyz[j + 1])
    }
    if (ends.size !== 2 || levels.size !== 2) continue
    const key = [...ends].sort().join('/') + '~' + [...levels].sort().join('/')
    const match = first.get(key)
    if (match === undefined) first.set(key, i)
    else {
      pairs.set(i, match)
      pairs.set(match, i)
    }
  }
  return pairs
}

function facade(
  city: Masonry,
  m: Palette,
  id: number,
  color: number,
  p: THREE.Vector3,
  q: THREE.Vector3,
  top: number,
  height: Ground,
) {
  const bottom = p.y,
    dx = q.x - p.x,
    dz = q.z - p.z,
    width = Math.hypot(dx, dz)
  const ux = dx / width,
    uz = dz / width
  const point = (u: number, v: number, d = 0): Point => [p.x + ux * u - uz * d, v, p.z + uz * u + ux * d]
  const face = (left: number, right: number, y0: number, y1: number, d = 0): Point[] => [
    point(left, y0, d),
    point(right, y0, d),
    point(right, y1, d),
    point(left, y1, d),
  ]
  let belt = -Infinity
  const wall = (left: number, right: number, y0: number, y1: number) => {
    if (right <= left || y1 <= y0) return
    if (y0 < belt) {
      city.face(m.stone, 0xd9d0c3, face(left, right, y0, Math.min(belt, y1)), undefined, 2.1)
      y0 = belt
    }
    if (y1 > y0) city.face(m.brick, color, face(left, right, y0, y1), undefined, 3.45)
  }
  const skin = skinAt(id, (p.z + q.z) / 2)
  if (skin) color = skin.brick
  if (annexWall(id, (p.x + q.x) / 2, (p.z + q.z) / 2)) {
    wall(0, width, bottom, top)
    return
  }
  // Miller's end projections are solid brick only below the first floor.
  // Retain all three surveyed edges (and their original collision footprint).
  if (id === 458070 && Math.min(p.x, q.x) < 205.4 && Math.abs(p.z + 5) > 16) {
    const deck = 4.07
    wall(0, width, bottom, deck)
    if (width < 5) return
    const depth = p.z < 0 ? 2.89 : 2.63
    const recessed = (v: THREE.Vector3) => new THREE.Vector3(v.x + uz * depth, deck, v.z - ux * depth)
    facade(city, m, id, color, recessed(p), recessed(q), top, height)
    const x = (p.x + q.x) * 0.5,
      z = (p.z + q.z) * 0.5
    const b = new Masonry()
    const grade = height(x, z)
    const trim = (u: number, y: number, v: number, d: number, h: number, w: number, c = offWhite) =>
      b.box(m.solid, c, u, y, v, d, h, w)
    trim(-depth * 0.5, deck - 0.07, 0, depth + 0.27, 0.19, width + 0.27, bone)
    // Ground-level sash and arched service door below the colonnade.
    trim(0.041, grade + 1, 0, 0.11, 2.14, 1.23)
    for (const sign of [-1, 1]) {
      const v = sign * width * 0.318
      b.front(m.glass, 0xe6e8df, 0.064, grade + 1.34, v, 1.19, 1.48)
      for (const j of [-1, 1]) {
        trim(0.085, grade + 1.34, v + j * 0.606, 0.106, 1.59, 0.092)
        trim(0.081, grade + 1.34 + j * 0.758, v, 0.112, 0.09, 1.19)
        trim(0.111, grade + 1.34 + j * 0.34, v, 0.052, 0.032, 1.16)
      }
      for (const row of [0, 1, 2])
        trim(0.11, grade + 0.39 + row * 0.612, sign * 0.277, 0.035, 0.495, 0.445, bone)
      trim(0.112, grade + 1.34, v, 0.04, 1.46, 0.038)
      trim(0.117, grade + 1.34, v, 0.046, 0.057, 1.17)
      trim(0.091, grade + 1.01, sign * 0.65, 0.157, 2.17, 0.117, bone)
      b.box(
        m.brick,
        color,
        -depth + 0.01,
        (deck + top) / 2,
        sign * (width / 2 - 0.08),
        0.23,
        top - deck,
        0.16,
        3.45,
      )
    }
    const fan = grade + 2.064
    b.geometry(
      m.solid,
      bone,
      new THREE.TorusGeometry(0.65, 0.061, 5, 20, Math.PI).rotateY(Math.PI / 2).translate(0.098, fan, 0),
    )
    b.geometry(
      m.glass,
      0xd8dbd9,
      new THREE.CircleGeometry(0.62, 20, 0, Math.PI).rotateY(Math.PI / 2).translate(0.072, fan, 0),
    )
    for (const j of [-3, -1, 1, 3]) {
      const v = (j * (width - 0.99)) / 6
      const shaft = new THREE.LatheGeometry(
        [
          [0.453, deck + 0.126],
          [0.453, deck + 0.223],
          [0.357, deck + 0.296],
          [0.332, deck + 0.362],
          [0.289, 10.476],
          [0.341, 10.52],
          [0.327, 10.58],
          [0.438, 10.776],
          [0.438, 10.849],
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        16,
      )
      const shade = columnFinish(shaft, 0.332, v)
      b.geometry(m.solid, offWhite, shaft.translate(-0.38, 0, v), shade)
      trim(-0.38, deck + 0.083, v, 0.925, 0.168, 0.925, bone)
      trim(-0.38, 10.919, v, 0.94, 0.168, 0.94)
      trim(-depth + 0.115, 7.552, v, 0.275, 6.961, 0.732, bone)
    }
    // Raised copper gable covers the lidar hip. Separate rake mouldings
    // leave a dark reveal around the white triangular field.
    const half = width / 2 + 0.273,
      rise = p.z < 0 ? 2.226 : 1.957,
      eave = top + 0.102
    for (const [y, h, over, c] of [
      [11.038, 0.142, 0.192, bone],
      [11.382, 0.568, 0.157, offWhite],
      [11.685, 0.106, 0.245, shadow],
      [11.792, 0.153, 0.328, offWhite],
    ])
      trim(-depth / 2, y, 0, depth + 2 * over, h, width + 2 * over, c)
    b.face(m.stone, offWhite, [
      [0.14, eave, half],
      [0.14, eave, -half],
      [0.14, eave + rise, 0],
    ])
    for (const sign of [-1, 1]) {
      const angle = sign * Math.atan2(rise, half)
      const slope = Math.hypot(rise, half)
      for (const [u, y, d, h, c] of [
        [-2.28, 0.061, 5.175, 0.139, 0x668c86],
        [0.215, -0.086, 0.248, 0.179, offWhite],
        [0.197, -0.238, 0.167, 0.067, shadow],
      ])
        b.geometry(
          u < 0 ? m.metal : m.solid,
          c,
          new THREE.BoxGeometry(d, h, slope + 0.043)
            .rotateX(angle)
            .translate(u, eave + rise / 2 + y, (sign * half) / 2),
        )
    }
    city.append(b, x, 0, z, Math.PI + Math.atan2(ux, uz))
    return
  }
  const grade = Math.min(height(p.x, p.z), height(q.x, q.z))
  const base = Math.max(bottom, grade) + 0.14
  const floors = Math.max(1, Math.round((top - base) / (skin?.storey ?? 4.14)))
  const bays = Math.max(1, Math.round(width / (skin?.bay ?? 3.51)))
  const bay = width / bays,
    storey = (top - base) / floors
  const half = Math.min(0.93, bay * (skin?.half ?? 0.227)),
    aperture = Math.min(2.74, storey * 0.621)
  if (width < 2.35 || top - base < 3.66) {
    wall(0, width, bottom, top)
    return
  }
  const sill = base + (storey - aperture) * 0.55
  // A second, flush entrance at the west end of Lee. On this frontage
  // the photographed surround sits directly in a single sash bay.
  const leeEnd = skin?.code === 'LEE' && (p.x + q.x) * 0.5 < 209 && width > 14 && width < 17
  if (leeEnd) {
    const [x, , z] = point(width / 2, 0)
    const y = height(x, z)
    const panel = new Masonry()
    panel.box(m.solid, offWhite, 0.124, 1.413, 0, 0.221, 2.913, 2.568)
    for (const s of [-1, 1]) {
      panel.box(m.stone, 0xe3dccd, 0.217, 1.317, s * 1.132, 0.23, 2.614, 0.196)
      panel.front(m.glass, 0xe1e5dc, 0.243, 1.773, s * 0.521, 0.748, 1.19)
      panel.box(m.solid, offWhite, 0.265, 1.773, s * 0.521, 0.043, 1.192, 0.039)
      panel.box(m.solid, offWhite, 0.27, 1.773, s * 0.521, 0.054, 0.046, 0.754)
      panel.box(m.metal, iron, 0.198, 2.042, s * 1.739, 0.173, 0.441, 0.19)
      panel.box(m.lamp, bone, 0.293, 2.043, s * 1.739, 0.092, 0.328, 0.14)
      panel.box(m.solid, 0xb5aa98, 0.237, 0.572, s * 0.521, 0.035, 0.602, 0.776)
      panel.rod(m.metal, iron, [0.294, 0.856, s * 0.131], [0.294, 1.184, s * 0.131], 0.018)
    }
    panel.box(m.solid, 0x756f64, 0.243, 1.231, 0, 0.046, 2.441, 0.028)
    panel.box(m.stone, bone, 0.19, 2.904, 0, 0.459, 0.144, 2.853)
    panel.face(m.stone, offWhite, [
      [0.261, 2.965, 1.347],
      [0.261, 2.965, -1.347],
      [0.261, 3.515, 0],
    ])
    city.append(panel, x, y, z, Math.PI + 0.0186)
  }
  if (skin && floors > 1) {
    const pale = ['KEY', 'TYD', 'MMH'].includes(skin.code)
    const band = sill + aperture + (storey - aperture) * 0.36
    if (pale) belt = band
    const course = (y: number, d: number, half: number) => {
      const [a, b, c, e] = face(0, width, y - half, y + half, d)
      const [f, g, h, i] = face(0, width, y - half, y + half, -0.011)
      city.face(m.stone, pale ? 0xe9dfd0 : 0xe0d4c7, [a, b, c, e])
      city.face(m.solid, 0xc1b49d, [e, c, h, i])
      city.face(m.solid, 0x887968, [a, f, g, b])
    }
    if (pale || ['ADM', 'JMZ', 'WDS', 'CHC', 'MIT', 'SKN', 'LEE'].includes(skin.code))
      course(band, 0.11, 0.109)
    if (['HJP', 'SKN'].includes(skin.code)) course(band + storey, 0.085, 0.076)
    if (width > 14 && skin.head !== 'modern') {
      for (const u of [0.294, width - 0.294]) {
        const [x, , z] = point(u, 0),
          grade = height(x, z)
        if (grade > top - 1 || coversWindow(x, grade + 1, z)) continue
        // Folded rainwater leaders with straps aligned to the masonry.
        const base = point(u, grade + 0.113, 0.092),
          cap = point(u, top - 0.146, 0.092)
        city.rod(m.metal, 0x554c41, base, cap, 0.065, 6)
        city.rod(m.metal, 0x433d34, base, point(u, grade + 0.088, 0.251), 0.069, 6)
        for (let y = grade + 0.63; y < top - 0.362; y += 3.45)
          city.face(m.metal, 0x857568, face(u - 0.108, u + 0.108, y - 0.027, y + 0.027, 0.156))
      }
    }
  }
  // The county shell has no mouldings. A narrow painted reveal frames
  // each sash. The surrounding lintel material follows the photographs,
  // including the wedge keystones on Patterson's long brick wings.
  const trimHead = (y1: number, left: number, right: number, pale: boolean) => {
    if (!skin || skin.head === 'modern') return
    const c = skin.code
    const keyed = !pale && (c === 'HJP' || c === 'SYM')
    const row = !pale && (keyed || ['ESJ', 'TLF', 'SKN', 'KEY', 'WDS', 'MMH', 'JMZ', 'CHC'].includes(c))
    if (row) {
      // A shallow brick jack arch. The individual bricks fan out towards
      // the upper bed joint, leaving the painted frame visible beneath.
      const l = left - 0.039,
        r = right + 0.039,
        w = r - l
      const n = Math.max(7, Math.round(w / 0.139))
      const y0 = y1 + 0.056,
        dy = keyed ? 0.244 : 0.211
      for (let k = 0; k < n; k++) {
        const a = k / n,
          b = (k + 1) / n
        city.face(m.solid, k % 3 === 1 ? 0x98523b : k % 3 === 2 ? 0x8b4336 : 0x854638, [
          point(l + w * a + 0.004, y0, 0.021),
          point(l + w * b - 0.004, y0, 0.021),
          point(l + w * b + 0.258 * (b - 0.5) - 0.004, y0 + dy, 0.021),
          point(l + w * a + 0.258 * (a - 0.5) + 0.004, y0 + dy, 0.021),
        ])
      }
    }
    city.face(
      m.stone,
      pale ? 0xd6cdbd : skin.paint,
      face(left - 0.053, right + 0.053, y1, y1 + (row ? 0.052 : 0.083), 0.046),
    )
    // Continue the painted head through the shadowed reveal.
    city.face(m.solid, 0xa59987, [
      point(left, y1, 0.046),
      point(left, y1, -0.151),
      point(right, y1, -0.151),
      point(right, y1, 0.046),
    ])
    if (keyed) {
      const u = (left + right) / 2
      const h = c === 'HJP' ? 0.391 : 0.31
      const a = point(u - 0.092, y1 + 0.007, 0.114)
      const b = point(u + 0.092, y1 + 0.007, 0.114)
      const d = point(u - 0.152, y1 + h, 0.126)
      const e = point(u + 0.152, y1 + h, 0.126)
      city.face(m.stone, bone, [a, b, e, d])
      city.face(m.stone, offWhite, [d, e, point(u + 0.152, y1 + h, 0.004), point(u - 0.152, y1 + h, 0.004)])
      city.face(m.stone, shadow, [b, a, point(u - 0.092, y1, 0.018), point(u + 0.092, y1, 0.018)])
    }
  }
  // Cut each opening through the brickwork. A pane placed centimetres
  // over an unbroken wall competes with it in the depth buffer down the Mall.
  wall(0, width, bottom, sill)
  const starts = new Array<number>(floors).fill(0)
  for (let j = 0; j < floors; j++) {
    const y0 = sill + j * storey
    wall(0, width, y0 + aperture, j + 1 === floors ? top : sill + (j + 1) * storey)
  }
  for (let i = 0; i < bays; i++) {
    const center = (i + 0.5) * bay,
      left = center - half,
      right = center + half
    const [x, , z] = point(center, 0)
    const local = height(x, z)
    for (let j = 0; j < floors; j++) {
      const y0 = sill + j * storey,
        y1 = y0 + aperture
      // On the sloping wings a portion of the lowest aperture can
      // be below grade. Keep the visible section above the hillside.
      if (y1 < local + 0.51 || coversWindow(x, (y0 + y1) / 2, z)) continue
      if (leeEnd && !j && Math.abs(center - width * 0.5) < 1.5) continue
      // A rear wall intersects the short side return at Tydings.
      if (skin?.code === 'TYD' && z > 120.45 && z < 121.45 && x > -146.89 && x < -141.63 && y1 < 29.35)
        continue
      const modern = skin?.head === 'modern'
      const band = modern ? 0 : 2
      const room = Math.abs(Math.round(23 * x + 31 * z + 137 * y0)) % 1021
      city.face(m.glass, 0xffffff, face(left, right, y0, y1, -0.154), [
        [room, band],
        [room + 1, band],
        [room + 1, band + 1],
        [room, band + 1],
      ])
      const l = left - 0.083,
        r = right + 0.083
      const paint = skin?.paint ?? offWhite
      wall(starts[j], left, y0, y1)
      starts[j] = right
      const [a, b, c, d] = face(left, right, y0, y1)
      const [e, f, g, h] = face(left, right, y0, y1, -0.155)
      city.face(m.brick, 0xc2ada1, [a, e, h, d], undefined, 3.45)
      city.face(m.brick, 0xb2a092, [f, b, c, g], undefined, 3.45)
      if (!skin || modern) city.face(m.solid, 0x766859, [h, g, c, d])
      if (modern) {
        const depth = -0.095
        for (const u of [left, center, right])
          city.face(m.metal, paint, face(u - 0.038, u + 0.038, y0, y1, depth))
        for (const h of [y0, y1 - 0.48, y1])
          city.face(m.metal, paint, face(left, right, h - 0.038, h + 0.038, depth))
      }
      if (!modern && skin) {
        trimHead(y1, left, right, y1 < belt)
        // A narrow face turns back into the exterior reveal. The meeting
        // rail in upper windows is already resolved in the glass material.
        for (const sign of [-1, 1]) {
          const x = sign < 0 ? left : right
          city.face(m.solid, paint, face(x - 0.043, x + 0.043, y0, y1, 0.023))
          const reveal: Point[] = [
            point(x - sign * 0.043, y0, 0.023),
            point(x - sign * 0.043, y1, 0.023),
            point(x - sign * 0.043, y1, -0.146),
            point(x - sign * 0.043, y0, -0.146),
          ]
          city.face(m.solid, sign < 0 ? 0xc1bbaa : 0xafa793, sign < 0 ? reveal.reverse() : reveal)
        }
      }
      if (j) {
        // One cap and a bevelled projecting sill on the distant storeys.
        if (!skin || modern) city.face(m.stone, 0xe6dccc, face(l, r, y1, y1 + 0.132, 0.064))
        city.face(m.stone, 0xd8cdbc, [
          point(l, y0 - 0.125, 0.042),
          point(r, y0 - 0.125, 0.042),
          point(r, y0, 0.135),
          point(l, y0, 0.135),
        ])
        city.face(m.stone, bone, [point(l, y0, 0.135), point(r, y0, 0.135), f, e])
        continue
      }
      // Deep sash units in the lower course. Match the nearby stiles and
      // meeting rail to the slimmer bars of the distant window mask.
      if (!modern) {
        for (const u of [left + 0.047, center, right - 0.047]) {
          const w = u === center ? 0.018 : 0.038
          city.face(m.solid, paint, face(u - w, u + w, y0, y1, -0.094))
          for (const v of [u - w, u + w]) {
            const side = [
              point(v, y0, -0.152),
              point(v, y0, -0.094),
              point(v, y1, -0.094),
              point(v, y1, -0.152),
            ]
            city.face(m.solid, 0xb6ad98, v > u ? side.reverse() : side)
          }
        }
        for (const v of [y0 + 0.04, y0 + aperture * 0.5, y1 - 0.04]) {
          city.face(m.solid, paint, face(left, right, v - 0.037, v + 0.037, -0.082))
          city.face(m.solid, 0xaca592, [
            point(left, v - 0.037, -0.15),
            point(right, v - 0.037, -0.15),
            point(right, v - 0.037, -0.082),
            point(left, v - 0.037, -0.082),
          ])
        }
      }
      // A sloping nose, end caps and dark drip edge read even in shade.
      const [s, t, u, v] = face(l, r, y0 - 0.137, y0 - 0.018, 0.139)
      const [w, k, n, o] = face(l, r, y0 - 0.137, y0 + 0.019, -0.16)
      city.face(m.stone, bone, [s, t, u, v])
      city.face(m.stone, offWhite, [v, u, n, o])
      city.face(m.stone, shadow, [w, k, t, s])
      city.face(m.stone, bone, [w, s, v, o])
      city.face(m.stone, bone, [t, k, n, u])
      if (!skin || modern) city.face(m.stone, 0xe7dccc, face(l, r, y1, y1 + 0.153, 0.035))
      if (!skin || modern)
        city.face(m.solid, 0x938579, [d, c, point(right, y1, 0.035), point(left, y1, 0.035)])
    }
    if (i > 0 && bay > 2.92 && Math.abs(Math.floor(29 * x + 19 * z)) % 18 === 1) {
      const mid = center - bay * 0.5
      const [ix, , iz] = point(mid, 0),
        ground = height(ix, iz)
      if (!coversWindow(ix, ground + 1, iz)) {
        const hw = Math.min(0.94, bay * 0.5 - half - 0.06)
        const hh = 3.6 + 1.52 * Math.sin(x * 31 + z)
        const flip = i % 2
        city.face(m.ivy, 0xffffff, face(mid - hw, mid + hw, ground - 0.22, ground + hh, 0.029), [
          [flip, 0],
          [1 - flip, 0],
          [1 - flip, 1],
          [flip, 1],
        ])
      }
    }
  }
  starts.forEach((start, j) => {
    const y0 = sill + j * storey
    wall(start, width, y0, y0 + aperture)
  })
}

function makeDistrict(scene: THREE.Scene, m: Palette, height: Ground, leaves: DoorAssembly) {
  const city = new Masonry()
  const surfaces = roofSurfaces(m.textured)
  mallRoofs(city, m, surfaces)
  roofDetails(city, m)
  glassAnnex(city, m)
  const obstacles: {
    bounds: Obstacle
    floor: Position[][]
    walls: Obstacle[]
  }[] = []
  for (const shell of shells) {
    const floor: Position[][] = [],
      walls: Obstacle[] = []
    const a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3()
    const normal = new THREE.Vector3()
    const lib = shell.id === PORTICO
    const xyz = shell.xyz
    const wallsByPair = wallPairs(xyz)
    const foundations = new Set<string>()
    const bounds: Obstacle = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = 0; i < xyz.length; i += 9) {
      // County triangles wind inward. Reverse once rather than drawing back faces.
      a.fromArray(xyz, i)
      b.fromArray(xyz, i + 6)
      c.fromArray(xyz, i + 3)
      THREE.Triangle.getNormal(a, b, c, normal)
      const vertices = [a, b, c]
      const pts: Point[] = vertices.map((q) => [q.x, q.y, q.z])
      const east = Math.max(a.x, b.x, c.x)
      // Replace the low-detail portico and east wall, keeping the mansard roof.
      if (lib && (east > -209 || (normal.x > 0.95 && normal.y < 0.1 && east > -214))) continue
      if (shell.id === 458070 && normal.y < 0.05 && vertices.some((v) => millerPortico(v.x, v.z))) continue
      for (const v of vertices) {
        bounds[0] = Math.min(bounds[0], v.x)
        bounds[2] = Math.max(bounds[2], v.x)
        bounds[1] = Math.min(bounds[1], v.z)
        bounds[3] = Math.max(bounds[3], v.z)
      }
      if (normal.y < -0.9) {
        floor.push(vertices.map((v) => [v.x, v.z]))
        continue
      }
      if (Math.abs(normal.y) > 0.025) {
        // Match the slate courses to the eaves even on steep mansards.
        // Quantize the bearing to keep adjacent, rounded triangles aligned.
        const slope = Math.hypot(normal.x, normal.z)
        if (slope < 0.06 && normal.y > 0 && skinAt(shell.id, a.z))
          city.face(surfaces.membrane, lib ? 0xf7efe0 : 0xd9dad9, pts, undefined, 12.04)
        else if (slope < 0.06) city.face(m.slate, 0xe2ddda, pts, undefined, 3.7)
        else {
          const bearing = Math.round(Math.atan2(normal.z, normal.x) * 100) * 0.01
          const sin = Math.sin(bearing),
            cos = Math.cos(bearing)
          city.face(
            m.slate,
            0xffffff,
            pts,
            vertices.map((v) => [
              (v.z * cos - v.x * sin) / 3.7,
              (v.y * slope - (v.x * cos + v.z * sin) * normal.y) / 3.7,
            ]),
          )
        }
        continue
      }
      const color = [0xeee2d3, 0xfffadd, 0xe7ddd8, 0xffe9d5][shell.id % 4]
      const top = Math.max(a.y, b.y, c.y),
        bottom = Math.min(a.y, b.y, c.y)
      const tower = shell.id === 458083 && bottom > 35
      const paired = wallsByPair.has(i) && top - bottom > 4.9 && !tower
      if (shell.id === 458083 && bottom > 26.96 && top < 30.36 && normal.z > 0.97 && east < -75 && east > -78)
        city.face(m.slate, 0xf2f4ef, pts, undefined, 3.7)
      else if (tower) city.face(m.solid, offWhite, pts)
      else if (!paired) city.face(m.brick, color, pts, undefined, 3.45)
      for (let j = 0; j < 3; j++) {
        const p = vertices[j],
          q = vertices[(j + 1) % 3]
        if (Math.abs(p.y - q.y) > 0.02) continue
        const len = Math.hypot(q.x - p.x, q.z - p.z)
        if (len < 0.015) continue
        const base = p.y < (a.y + b.y + c.y) / 3
        if (base) {
          if (paired) facade(city, m, shell.id, color, p, q, top, height)
          // Gables and penthouses share the wall edge below them. Extending
          // them to grade again created a second coplanar rear facade.
          const footprint = [p.x + ',' + p.z, q.x + ',' + q.z].sort().join('/')
          if (foundations.has(footprint)) continue
          foundations.add(footprint)
          walls.push([p.x, p.z, q.x, q.z])
          const y = Math.min(p.y, height(p.x, p.z), height(q.x, q.z)) - 1.4
          city.face(
            m.brick,
            0xb8a698,
            [
              [p.x, p.y, p.z],
              [p.x, y, p.z],
              [q.x, y, q.z],
              [q.x, q.y, q.z],
            ],
            undefined,
            3.45,
          )
        }
        if (len < 1.15) continue
        const y = p.y + (base ? 0.17 : -0.13)
        const trim = new THREE.BoxGeometry(len + 0.18, base ? 0.49 : 0.38, base ? 0.19 : 0.42)
        trim.rotateY(-Math.atan2(q.z - p.z, q.x - p.x))
        trim.translate((p.x + q.x) / 2, y, (p.z + q.z) / 2)
        city.geometry(m.solid, base ? 0xb1a391 : 0xf1eadb, trim)
      }
    }
    obstacles.push({ bounds, floor, walls })
  }
  const porches = entries(city, m, height, leaves)
  const landings = esjLandings(city, m, leaves)
  // Door instances belong to one shared batch even when the façade is asleep.
  for (const { x, z, y, yaw, floor } of stampDoors) {
    const b = new Masonry(),
      angle = yaw - Math.PI / 2
    leaves.trim(b, { x, z, angle, depth: 1.54, width: 3.89 }, 'SSU', 0, y, 0.95, 2.56, floor)
    city.append(b, x, 0, z, angle)
  }
  porchFinishes(city, m, height)
  city.finish(scene, 'Campus · surveyed façades and rooflines')
  return { obstacles, porches, surfaces, landings }
}

function capital(b: Masonry, m: Palette, x: number, z: number) {
  // Rotated mouldings and paired volutes on the upper façade.
  const profile = [
    [0, 4.88],
    [0.69, 4.88],
    [0.69, 5.06],
    [0.61, 5.08],
    [0.56, 5.18],
    [0.51, 5.2],
    [0.5, 5.28],
    [0.5, 5.36],
    [0.475, 5.39],
    [0.44, 11.76],
    [0.46, 11.79],
    [0.51, 11.83],
    [0.46, 11.9],
    [0.45, 12.09],
    [0.56, 12.37],
    [0.62, 12.43],
    [0.63, 12.51],
    [0.61, 12.55],
    [0.65, 12.61],
    [0, 12.61],
  ]
  const column = new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    32,
  )
  const columnLight = columnFinish(column, 0.475, z * 0.617)
  b.geometry(m.solid, offWhite, column.translate(x, 0, z), columnLight)
  for (let i = 0; i < 18; i++) {
    const angle = (i * Math.PI) / 9
    b.rod(
      m.solid,
      0xedeadf,
      [x + 0.457 * Math.cos(angle), 5.46, z + 0.457 * Math.sin(angle)],
      [x + 0.416 * Math.cos(angle), 11.68, z + 0.416 * Math.sin(angle)],
      0.029,
      5,
    )
  }
  for (const dz of [-0.47, 0.47]) {
    const scroll = new THREE.TorusGeometry(0.117, 0.048, 5, 14)
    b.geometry(m.solid, bone, scroll.rotateY(Math.PI / 2).translate(x + 0.57, 12.4, z + dz))
  }
  for (let i = 0; i < 10; i++) {
    const t = i * Math.PI * 0.2
    const g = new THREE.OctahedronGeometry(0.143)
    g.scale(0.64, 1.46, 0.61)
      .rotateX(0.41)
      .translate(x + 0.492 * Math.cos(t), 12.163, z + 0.492 * Math.sin(t))
    b.geometry(m.solid, offWhite, g)
  }
  b.box(m.stone, offWhite, x, 4.82, z, 1.44, 0.21, 1.44)
  b.box(m.solid, offWhite, x, 12.69, z, 1.39, 0.17, 1.39)
}

// Build an actual semicircular opening, including the inner reveal. The space
// beneath the arc stays clear all the way back to the glass and the handles.
function arcade(b: Masonry, m: Palette, x: number, z: number, start: number, r: number, top: number) {
  const n = 24
  const point = (a: number, rad: number, d: number): Point => [
    x + d,
    start + Math.sin(a) * rad,
    z + Math.cos(a) * rad,
  ]
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI) / n,
      e = ((i + 1) * Math.PI) / n
    const p = point(a, r, 0),
      q = point(e, r, 0)
    b.face(m.stone, bone, [p, q, [x, top, q[2]], [x, top, p[2]]])
    b.face(m.stone, shadow, [p, point(a, r, -0.98), point(e, r, -0.98), q])
    const h = i === 11 || i === 12 ? 0.14 : 0.08
    b.face(m.stone, i % 3 ? offWhite : bone, [
      point(a + 0.006, r, h),
      point(e - 0.006, r, h),
      point(e - 0.006, r + 0.23, h),
      point(a + 0.006, r + 0.23, h),
    ])
    b.face(m.stone, shadow, [point(a, r, h), p, q, point(e, r, h)])
  }
}

function makeLibrary(scene: THREE.Scene, m: Palette, blocks: Obstacle[], leaves: DoorAssembly) {
  const b = new Masonry()
  const stone = (x: number, y: number, z: number, d: number, h: number, w: number, tint = offWhite) =>
    b.box(m.stone, tint, x, y, z, d, h, w)
  const trim = (x: number, y: number, z: number, d: number, h: number, w: number, tint = offWhite) =>
    b.box(m.solid, tint, x, y, z, d, h, w)
  const glazing = (x: number, y: number, z: number, w: number, h: number, tint: number) => {
    b.front(m.glass, tint, x, y, z, w, h)
    for (const s of [-1, 1]) {
      trim(x + 0.064, y, z + (s * w) / 2, 0.175, h + 0.13, 0.096, bone)
      trim(x + 0.064, y + (s * h) / 2, z, 0.175, 0.111, w + 0.15, bone)
    }
    trim(x + 0.018, y, z, 0.068, h, 0.052)
    for (const v of [-0.333, -0.167, 0, 0.167, 0.333])
      trim(x + 0.016, y + h * v, z, 0.052, v === 0 ? 0.058 : 0.028, w)
    for (const v of [-0.25, 0.25]) trim(x + 0.014, y, z + w * v, 0.046, h, 0.027)
  }
  // The portico and wings follow the local façade azimuth of the county model.
  function wing(z: number, w: number, x: number, ends: boolean) {
    b.box(m.brick, 0xfff6ed, x - 0.1, 8.53, z, 0.28, 19.82, w, 3.57)
    stone(x + 0.04, 1.48, z, 0.3, 5.95, w, 0xe1d7c5)
    for (let k = 0; k < 7; k++) trim(x + 0.196, 0.38 + k * 0.621, z, 0.017, 0.022, w, 0xa79989)
    for (let k = 0; k < 6; k++) {
      const course = 0.38 + k * 0.621
      for (let u = -w / 2 + (k % 2 ? 0.82 : 1.631); u < w / 2 - 0.039; u += 1.631)
        trim(x + 0.198, course + 0.309, z + u, 0.017, 0.608, 0.015, 0xb9ad9c)
    }
    // A fine drip moulding terminates the rusticated limestone base.
    trim(x + 0.258, 4.342, z, 0.146, 0.065, w, 0x948777)
    stone(x + 0.257, 4.387, z, 0.214, 0.082, w, 0xd6cbb9)
    // A continuous run of low sash windows is visible through the
    // landscaping on the older winter photographs. The two projecting
    // wings retain bronze grilles below their single tall window.
    const bays = ends ? 1 : 6
    for (let i = 0; i < bays; i++) {
      const u = ends ? z : z + ((i - 2.5) * w) / 6
      if (!ends) {
        stone(x + 0.216, 2.215, u, 0.127, 2.67, 1.767, 0xc2b7a5)
        glazing(x + 0.301, 2.176, u, 1.429, 2.208, 0xc2d0d1)
        trim(x + 0.311, 3.474, u, 0.202, 0.187, 1.926, bone)
        trim(x + 0.309, 1.002, u, 0.331, 0.153, 1.893, bone)
        for (const sign of [-1, 1]) trim(x + 0.31, 2.205, u + 0.859 * sign, 0.127, 2.347, 0.109, 0xe8dec9)
        continue
      }
      stone(x + 0.211, 1.283, u, 0.077, 0.687, 1.456, 0xd4c6ae)
      trim(x + 0.258, 1.283, u, 0.057, 0.532, 1.309, 0x3b3c34)
      for (let j = -3; j <= 3; j++) trim(x + 0.293, 1.283 + j * 0.062, u, 0.054, 0.025, 1.274, 0x746d5a)
      trim(x + 0.314, 1.283, u, 0.052, 0.515, 0.019, iron)
    }
    // The dominant white entablature crosses the third storey, below a short attic level.
    for (const [y, depth, h, shade] of [
      [0.21, 0.3, 0.31, shadow],
      [0.43, 0.25, 0.13, bone],
      [4.49, 0.28, 0.19, bone],
      [4.67, 0.34, 0.17, offWhite],
      [4.8, 0.41, 0.08, shadow],
      [12.73, 0.31, 0.12, bone],
      [12.93, 0.41, 0.23, offWhite],
      [13.49, 0.34, 0.94, offWhite],
      [14.02, 0.46, 0.08, shadow],
      [14.12, 0.5, 0.12, offWhite],
      [14.33, 0.63, 0.17, bone],
      [14.52, 0.83, 0.19, offWhite],
      [18.14, 0.26, 0.1, bone],
      [18.29, 0.39, 0.19, offWhite],
      [18.42, 0.52, 0.08, shadow],
    ])
      trim(x, y, z, depth * 2, h, w + depth * 0.46, shade)
    for (let i = 0.16; i < w; i += 0.327) trim(x + 0.535, 14.19, z - w / 2 + i, 0.18, 0.13, 0.118)
    for (let i = 0; i < (ends ? 1 : 6); i++) {
      const u = ends ? z : z + ((i - 2.5) * w) / 6
      for (const y of ends ? [6.96, 11.14] : [6.96, 11.14, 16.18]) {
        const wh = y > 15 ? 2.18 : 2.64,
          ww = y > 15 ? 1.26 : 1.43
        // Frame the opening with separate shadow rails. A dark solid
        // rectangle just behind the glass showed through at long range.
        for (const side of [-1, 1]) {
          trim(x + 0.071, y, u + side * (ww / 2 + 0.07), 0.082, wh + 0.23, 0.14, 0x493833)
          trim(x + 0.071, y + side * (wh / 2 + 0.0575), u, 0.082, 0.115, ww, 0x493833)
        }
        glazing(x + 0.172, y, u, ww, wh, (i * 11 + Math.floor(y)) % 4 === 1 ? 0xd1cbc1 : 0xecf4f3)
        stone(x + 0.22, y - wh * 0.5 - 0.086, u, 0.36, 0.111, ww + 0.27)
        b.box(m.brick, 0xceb19b, x + 0.09, y + wh * 0.5 + 0.164, u, 0.16, 0.192, ww + 0.21, 3.35)
      }
    }
    if (ends) {
      // Tall side columns and a recessed limestone panel in place of the attic windows.
      for (const sign of [-1, 1]) capital(b, m, x + 0.52, z + sign * 3.41)
      stone(x + 0.12, 16.25, z, 0.22, 1.97, 5.87, 0xe5d5c2)
      for (const sign of [-1, 1]) {
        stone(x + 0.24, 16.25 + sign * 0.937, z, 0.14, 0.125, 5.89)
        stone(x + 0.24, 16.25, z + sign * 2.884, 0.14, 1.9, 0.121)
      }
      stone(x + 0.26, 16.25, z, 0.107, 1.31, 5.25, 0xe1d8c9)
      for (const sign of [-1, 1]) {
        trim(x + 0.309, 16.25 + sign * 0.71, z, 0.036, 0.057, 5.424, 0xad9e89)
        trim(x + 0.308, 16.25, z + sign * 2.693, 0.04, 1.43, 0.059, 0xb3a48f)
      }
    }
  }
  for (const s of [-1, 1]) {
    wing(s * 17.03, 20.04, 0.01, false)
    wing(s * 32.14, 10.44, 1.09, true)
    b.box(m.brick, 0xdecbb4, 0.55, 8.53, s * 27.01, 1.22, 19.82, 0.23, 3.57)
    blocks.push([-0.12, Math.min(7 * s, 27.1 * s), 0.41, Math.max(7 * s, 27.1 * s)])
    blocks.push([0.98, Math.min(27 * s, 37.25 * s), 1.44, Math.max(27 * s, 37.25 * s)])
  }
  // Roof plant, louvred screens and ducts break up the long horizontal profile.
  for (const [x, z, w, h] of [
    [-5.8, -10.5, 4.3, 1.82],
    [-7.8, -16, 3.25, 2.01],
    [-5.4, 7.45, 1.17, 1.46],
    [-7.8, -30, 2.4, 1.12],
    [-9.7, 14.86, 1.3, 1.23],
  ]) {
    trim(x, 23.16 + h / 2, z, 3.02, h, w, 0xb4bdbf)
    trim(x, 23.19 + h, z, 3.21, 0.069, w + 0.17, 0x78848c)
    trim(x + 1.53, 23.18 + h * 0.56, z, 0.087, 0.7 * h, w * 0.84, 0x424c50)
    for (let k = 0; k < 6; k++)
      trim(x + 1.604, 23.18 + h * (0.28 + k * 0.11), z, 0.056, 0.072, w * 0.87, 0x94a1a4)
  }
  b.rod(m.metal, 0xc4c9c8, [-4.11, 23.57, -18], [-4.11, 23.57, -4], 0.208)
  b.box(m.brick, 0xaea095, 0, 8.65, 0, 0.22, 19.4, 14.1, 3.57)
  // Roof sill above the back wall and the fenestration seen between columns.
  trim(0.035, 18.14, 0, 0.65, 0.46, 14.5)
  stone(0.11, 8.61, 0, 0.32, 7.61, 3.19, 0xe3dacf)
  for (const z of [-3.69, 0, 3.69]) {
    const wx = z === 0 ? 0.338 : 0.228
    for (const y of [7.13, 11.03]) glazing(wx, y, z, 1.66, 2.5, 0xd9dddd)
    // Small black wrought iron balconies, each set within a column bay.
    stone(7.73, 4.96, z, 1.1, 0.14, 2.59, 0xb4b2a9)
    for (const t of [-1, 1]) b.box(m.metal, iron, 7.69, 5.97, z + 1.27 * t, 1.05, 0.061, 0.055)
    for (const y of [5.06, 5.71, 5.96]) b.box(m.metal, iron, 8.21, y, z, 0.047, 0.052, 2.6)
    for (let k = -7; k <= 7; k++) {
      b.box(m.metal, iron, 8.21, 5.56, z + k * 0.175, 0.042, 1.05, 0.034)
      if (k % 2 === 0) b.box(m.metal, 0x474138, 8.22, 5.81, z + k * 0.175, 0.065, 0.096, 0.065)
    }
  }
  // Suspended three-light lantern.
  b.rod(m.metal, iron, [5.75, 10.07, 0], [5.75, 12.64, 0], 0.034)
  for (const u of [-0.62, 0, 0.62]) {
    b.rod(m.metal, iron, [5.75, 10.37, 0], [5.75, 9.84, u], 0.046)
    b.box(m.metal, iron, 5.75, 9.78, u, 0.37, 0.14, 0.37)
    b.box(m.lamp, offWhite, 5.75, 9.48, u, 0.274, 0.49, 0.274)
    for (const sign of [-1, 1]) b.box(m.metal, iron, 5.9, 9.48, u + sign * 0.141, 0.043, 0.52, 0.035)
    b.box(m.metal, iron, 5.75, 9.2, u, 0.34, 0.12, 0.34)
  }

  const archWidth = 0.976
  const spacing = 3.354
  // Stone walls along either side of the entry vestibule.
  for (const s of [-1, 1]) {
    stone(4.24, 2.13, s * 6.93, 7.57, 5.12, 0.53)
    blocks.push([0.1, s * 6.93 - 0.27, 8.05, s * 6.93 + 0.27])
    for (let k = 1; k < 7; k++) trim(3.97, 0.635 * k, s * 7.196, 7.69, 0.014, 0.012, shadow)
    for (const x of [2.01, 4.66]) capital(b, m, x, s * 6.48)
  }
  stone(3.99, 4.54, 0, 8.39, 0.46, 14.72)
  stone(3.93, 4.83, 0, 8.78, 0.16, 15.02)
  for (const dz of [-spacing, 0, spacing]) {
    arcade(b, m, 8.02, dz, 2.335, archWidth, 4.4)
    const back = 4.36
    // A dark recessed vestibule with metal kickplates, transoms and paired doors.
    trim(back - 0.19, 2.22, dz, 0.12, 4.44, spacing, 0x323d3e)
    for (const edge of [-1, 1]) {
      b.box(m.metal, iron, back + 0.125, 2.13, dz + edge * 1.45, 0.185, 4.13, 0.19)
      b.box(m.metal, 0xbb9c72, back + 0.176, 0.96, dz + edge * 1.12, 0.106, 0.064, 0.74)
    }
    if (dz === 0) {
      leaves.trim(
        b,
        { x: shellX, z: shellZ, angle: yaw, originY: shellY },
        'MCK',
        back + 0.153,
        0,
        0.868,
        2.445,
      )
      b.front(m.glass, 0xdaeeeb, back + 0.034, 3.204, 0, 2.84, 1.344)
      for (const edge of [-1, 1]) b.front(m.glass, 0xdaeeeb, back + 0.034, 1.283, edge * 1.181, 0.464, 2.431)
    } else b.front(m.glass, 0xdaeeeb, back + 0.034, 1.98, dz, 2.84, 3.9)
    for (const dy of [0.1, 2.52, 2.66, 3.83])
      if (dz !== 0 || dy > 2) b.box(m.metal, iron, back + 0.122, dy, dz, 0.13, 0.088, 2.97)
    for (const v of [-1.42, -0.87, 0, 0.87, 1.42]) {
      const transom = dz === 0 && Math.abs(v) < 1
      b.box(
        m.metal,
        0x475045,
        back + 0.12,
        transom ? 3.197 : 1.97,
        dz + v,
        0.09,
        transom ? 1.377 : 3.91,
        0.075,
      )
    }
    for (const s of [-1, 1]) {
      if (dz !== 0) {
        b.box(m.metal, 0x967a52, back + 0.088, 0.19, dz + 0.418 * s, 0.1, 0.27, 0.77)
        b.rod(
          m.metal,
          0xdac19a,
          [back + 0.26, 0.83, dz + 0.124 * s],
          [back + 0.26, 1.46, dz + 0.124 * s],
          0.028,
        )
        for (const h of [0.92, 1.37])
          b.rod(m.metal, 0xc09b62, [back + 0.13, h, dz + 0.124 * s], [back + 0.26, h, dz + 0.124 * s], 0.022)
      }
      stone(5.94, 2.12, dz + 1.673 * s, 3.01, 4.24, 0.34, 0xc4baa6)
      blocks.push([4.27, dz + 1.673 * s - 0.17, 7.45, dz + 1.673 * s + 0.17])
    }
    b.box(m.solid, 0x38372d, 5.9, 4.279, dz, 0.8, 0.12, 0.69)
    b.box(m.lamp, 0xffdfae, 5.9, 4.201, dz, 0.71, 0.08, 0.6)
  }
  blocks.push([-0.2, -7.15, 4.65, 7.15])
  for (const s of [-1, 1]) {
    for (const [u, w] of [
      [spacing / 2, spacing - archWidth * 2],
      [(7.23 + spacing + archWidth) / 2, 7.23 - spacing - archWidth],
    ]) {
      stone(7.52, 2.2, s * u, 1, 4.4, w)
      stone(7.57, 0.25, s * u, 1.28, 0.51, w + 0.18, bone)
      stone(7.6, 2.39, s * u, 1.25, 0.19, w + 0.15)
      for (let i = 0; i < 9; i++) {
        trim(8.026, 0.64 + i * 0.414, u * s, 0.013, 0.012, w, 0xae9d85)
        trim(8.027, 0.847 + i * 0.414, u * s + ((i % 2) - 0.5) * w * 0.364, 0.012, 0.41, 0.012, 0xc4b9a4)
      }
      blocks.push([6.96, s * u - w / 2 - 0.09, 8.22, s * u + w / 2 + 0.09])
      // Black hooded lanterns with a short bracket on the limestone joints.
      b.box(m.metal, iron, 8.092, 2.073, s * u, 0.167, 0.403, 0.113)
      b.rod(m.metal, iron, [8.108, 2.172, s * u], [8.305, 2.245, s * u], 0.032, 6)
      wallLantern(b, m, 8.304, 2.052, u * s, 0.979)
    }
  }
  // Paired corner shafts, central bays open onto the library windows.
  for (const z of [-6.41, -5.1, -1.68, 1.68, 5.1, 6.41]) capital(b, m, 7.28, z)
  for (const [y, d, h, w, color] of [
    [12.88, 8.46, 0.25, 14.51, bone],
    [13.07, 8.66, 0.16, 14.69, offWhite],
    [13.64, 8.5, 1.01, 14.62, offWhite],
    [14.2, 8.68, 0.12, 14.78, bone],
    [14.39, 8.8, 0.24, 15.16, offWhite],
    [14.68, 9.05, 0.24, 15.61, bone],
    [14.9, 9.27, 0.2, 15.91, offWhite],
  ])
    stone(3.92, y, 0, d, h, w, color)
  for (let i = -20; i <= 20; i++) trim(8.37, 14.53, 0.374 * i, 0.252, 0.214, 0.145)
  for (const k of [1.18, 3.32, 5.46, 7.48]) trim(k, 12.71, 0, 0.18, 0.22, 13.6, bone)
  for (const k of [-6.8, -3.4, 0, 3.4, 6.8]) trim(3.95, 12.709, k, 8, 0.229, 0.18, bone)
  const letters = m.textured(
    pattern(2048, 160, (ctx) => {
      ctx.font = '100px Georgia,serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = '#8b8a72'
      ctx.shadowOffsetY = 3
      ctx.shadowBlur = 3
      ctx.fillStyle = '#453c2f'
      const text = 'MCKELDIN LIBRARY'
      for (let i = 0; i < text.length; i++)
        ctx.fillText(text[i], 1024 + (i - (text.length - 1) * 0.5) * 120, 86)
    }),
  )
  // Preserve average stroke coverage as the inscription drops below a
  // pixel. A small depth bias keeps the engraved mask on the frieze.
  letters.transparent = true
  letters.depthWrite = false
  letters.polygonOffset = true
  letters.polygonOffsetUnits = -1
  b.front(letters, 0xfff9f0, 8.181, 13.65, 0, 11.38, 0.836)
  // Pediment and sloping cornice, with a louvered round opening.
  const front = 8.21,
    rise = 3.26
  b.face(m.stone, 0xf8f8f5, [
    [front, 15, 7.94],
    [front, 15, -7.94],
    [front, 15 + rise, 0],
  ])
  for (const s of [-1, 1]) {
    for (const [offset, w, h, c] of [
      [0, 0.19, 0.29, offWhite],
      [-0.28, 0.109, 0.17, bone],
      [0.18, 0.12, 0.19, 0x696d6b],
    ]) {
      const edge = new THREE.BoxGeometry(w + 0.32, h, Math.hypot(7.99, rise))
      edge.rotateX(Math.atan2(rise * s, 7.99)).translate(8.18 + offset, 15 + rise / 2 + offset, 3.99 * s)
      b.geometry(m.solid, c, edge)
    }
    for (let k = 0.172; k < 7.03; k += 0.314) {
      const y = 15 + rise * (1 - k / 7.99) - 0.36
      trim(8.28, y, s * k, 0.125, 0.13, 0.146, 0xe1dcd1)
    }
    const roof = new THREE.BoxGeometry(8.56, 0.23, Math.hypot(8.01, rise))
    roof.rotateX(Math.atan2(rise * s, 8.01)).translate(4.06, 15 + rise / 2, 4 * s)
    b.geometry(m.solid, 0x606263, roof)
  }
  b.rod(m.solid, iron, [8.17, 16.26, 0], [8.255, 16.26, 0], 0.718, 36)
  for (const radius of [0.71, 0.87]) {
    b.geometry(
      m.solid,
      offWhite,
      new THREE.TorusGeometry(radius, 0.083, 7, 40).rotateY(Math.PI / 2).translate(8.282, 16.26, 0),
    )
  }
  for (let i = -5; i <= 5; i++)
    trim(8.277, 16.26 + i * 0.108, 0, 0.045, 0.045, 2 * Math.sqrt(0.39 - i * i * 0.0117), 0x92928b)
  // Entry slab and short flight. The longer steps down to the lawn are separate.
  b.box(m.paving, 0xdbcdb6, 4.41, -0.53, 0, 9.36, 1.06, 14.85)
  for (let i = 0; i < 4; i++) {
    exteriorStep(
      b,
      'library',
      [9.3 + i * 0.44, -0.141 - i * 0.152, 0],
      0.44,
      14.75,
      0.858 - i * 0.152,
      [m.stone, 0xe4d8c7],
      [m.solid, bone],
    )
  }
  for (const s of [-1, 1]) {
    for (const x of [8.59, 9.23, 10.58, 11.1]) {
      const y = Math.min(0, -0.38 * (x - 9.07))
      b.rod(m.metal, iron, [x, y - 0.12, s * 6.52], [x, y + 0.94, s * 6.52], 0.038)
    }
    b.rod(m.metal, iron, [8.59, 0.94, s * 6.52], [9.08, 0.94, s * 6.52], 0.042)
    b.rod(m.metal, iron, [9.08, 0.94, s * 6.52], [11.1, 0.172, s * 6.52], 0.042)
    blocks.push([8.56, s * 6.52 - 0.04, 11.16, s * 6.52 + 0.04])
    blocks.push([7.79, s * 7.31 - 0.076, 10.7, s * 7.31 + 0.076])
  }
  const lib = new THREE.Group()
  lib.position.set(shellX, shellY, shellZ)
  lib.rotation.y = yaw
  b.finish(lib, 'McKeldin Library · front elevation')
  scene.add(lib)
}

function stairs(scene: THREE.Scene, m: Palette, obstacles: Obstacle[]) {
  const b = new Masonry()
  const post = 0x343832
  for (const f of flights) {
    const { start, end, top, bottom, count, z, width } = f
    const run = (end - start) / count,
      rise = (top - bottom) / count
    for (let i = 0; i < count; i++) {
      const x = start + (i + 0.5) * run
      const y = top - rise * (i + 0.5)
      exteriorStep(
        b,
        'plaza',
        [x, y, z],
        run,
        width,
        0.44,
        [m.stone, i % 3 === 1 ? 0xd7d0c5 : 0xe0d9cd],
        [m.solid, 0xe9e4d8],
      )
      b.box(m.solid, 0x918a7e, x + run / 2 + 0.001, y - 0.049, z, 0.003, 0.018, width)
      for (let j = -width / 2 + 1.312; j < width / 2; j += 1.32)
        b.box(m.solid, 0x93897d, x, y + 0.001, z + j, run - 0.062, 0.003, 0.009)
      if (i === 0 || i === count - 1)
        for (const u of [0.046, 0.069, 0.092])
          b.box(m.solid, 0x867c70, x + run / 2 - u, y + 0.002, z, 0.009, 0.003, width - 0.024)
    }
    for (const offset of f.rails) {
      const u = z + offset
      for (const t of [-0.17 / (end - start), 0.07, 0.5, 0.93, 1 + 0.17 / (end - start)]) {
        const x = start + (end - start) * t
        const y = top - (top - bottom) * Math.max(0, Math.min(1, t))
        b.rod(m.metal, post, [x, y - 0.168, u], [x, y + 0.937, u], 0.027)
        b.rod(m.metal, post, [x, y - 0.061, u], [x, y + 0.016, u], 0.058)
      }
      for (const h of [0.47, 0.937]) {
        b.rod(m.metal, iron, [start - 0.17, top + h, u], [start, top + h, u], 0.034)
        b.rod(m.metal, iron, [start, top + h, u], [end, bottom + h, u], 0.034)
        b.rod(m.metal, iron, [end, bottom + h, u], [end + 0.17, bottom + h, u], 0.034)
      }
      obstacles.push([start - 0.194, u - 0.035, end + 0.194, u + 0.035])
    }
    for (const side of [-1, 1]) {
      const u = z + side * (width * 0.5 + 0.145)
      for (let i = 0; i < count; i += 2) {
        const n = Math.min(count - i, 2)
        const x = start + (i + n * 0.5) * run,
          y = top - i * rise
        b.box(m.brick, 0xf6e5cd, x, y - 0.334, u, run * n, 1.51, 0.461, 3.45)
        b.box(m.stone, bone, x, y + 0.456, u, run * n - 0.009, 0.087, 0.508)
        b.box(m.solid, shadow, x, y + 0.397, u, run * n, 0.028, 0.47)
      }
      obstacles.push([start, u - 0.254, end, u + 0.254])
    }
  }
  const chairs = courtDetails(b, m, obstacles)
  b.finish(scene, 'Library and Miller plazas · flights, walls and seating')
  return chairs
}

// Clipped foundation plantings break up the long stone plinth. Reuse a single
// textured mesh and sun-facing vertex colours across the planting strips.
function plantings(scene: THREE.Scene, height: Ground, obstacles: Obstacle[]) {
  const cover = pattern(256, 256, (ctx, random) => {
    ctx.fillStyle = '#152818'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4600; i++) {
      const t = random()
      ctx.fillStyle = t < 0.27 ? '#9da645' : t < 0.48 ? '#6d7d31' : t < 0.85 ? '#394e26' : '#475a31'
      ctx.beginPath()
      ctx.ellipse(
        random() * 256,
        random() * 256,
        2 + random() * 6,
        1.55 + random() * 1.9,
        random() * Math.PI,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  })
  const geo = new THREE.SphereGeometry(1, 13, 9)
  const pos = geo.attributes.position
  const shades: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const wave = 1 + 0.043 * Math.sin(7 * x + 4 * z) * Math.cos(8 * y - 7 * x)
    pos.setXYZ(i, x * wave, y * wave, z * wave)
    const t = 0.65 + 0.54 * y
    shades.push(t, t, t)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
  const object = new THREE.Object3D()
  const bushes: THREE.Matrix4[] = []
  for (const s of [-1, 1]) {
    for (const [x, z0, z1] of [
      [-209.4, 17, 36],
      [-187.49, 7.36, 14.2],
      [-197, 7, 12],
      [-197, 18, 29],
    ]) {
      const za = z0 * s,
        zb = z1 * s
      obstacles.push([x - 0.61, Math.min(za, zb) - 0.58, x + 0.61, Math.max(za, zb) + 0.58])
      for (let z = z0; z <= z1; z += 0.73) {
        const t = Math.cos(z * 35 + x)
        const y = height(x, z * s)
        object.position.set(x + 0.09 * t, y + 0.4 + 0.09 * t, z * s)
        object.rotation.y = z * 4.33
        object.scale.set(0.89 + t * 0.06, 0.79 + t * 0.09, 0.86)
        object.updateMatrix()
        bushes.push(object.matrix.clone())
      }
    }
  }
  for (let z = -9.302; z < 0.43; z += 0.466) {
    const k = Math.sin(z * 18)
    object.position.set(173.624 + 0.035 * k, 1.146 + 0.031 * k, z)
    object.scale.set(0.522, 0.336 + 0.022 * k, 0.511)
    object.updateMatrix()
    bushes.push(object.matrix.clone())
  }
  obstacles.push([173.149, -9.68, 174.28, 0.647])
  const instances = new THREE.InstancedMesh(
    geo,
    new THREE.MeshLambertMaterial({ map: cover, vertexColors: true }),
    bushes.length,
  )
  bushes.forEach((matrix, index) => instances.setMatrixAt(index, matrix))
  instances.name = 'Library plaza · low planting beds'
  instances.castShadow = instances.receiveShadow = true
  scene.add(instances)
}

function intersects(x: number, z: number, r: number, blocks: Obstacle[]) {
  for (const rect of blocks) {
    if (x > rect[0] - r && x < rect[2] + r && z > rect[1] - r && z < rect[3] + r) return true
  }
  return false
}

function inTriangle(x: number, z: number, t: Position[]) {
  let positive = false,
    negative = false
  for (let j = 0; j < 3; j++) {
    const a = t[j],
      b = t[(j + 1) % 3]
    const cross = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])
    positive ||= cross > 0
    negative ||= cross < 0
  }
  return !positive || !negative
}

function nearWall(x: number, z: number, r: number, s: Obstacle) {
  const dx = s[2] - s[0],
    dz = s[3] - s[1]
  const progress = THREE.MathUtils.clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz), 0, 1)
  return (x - s[0] - dx * progress) ** 2 + (z - s[1] - dz * progress) ** 2 < r * r
}

export function createArchitecture(scene: THREE.Scene, height: Ground) {
  const m = materials(),
    porch: Obstacle[] = [],
    rails: Obstacle[] = []
  const leaves = exteriorDoors(scene, m)
  const district = makeDistrict(scene, m, height, leaves)
  let north: ReturnType<typeof buildNorth> | undefined
  function attachNorth(cell?: typeof north) {
    north = cell
  }
  makeLibrary(scene, m, porch, leaves)
  leaves.finish()
  const chairs = stairs(scene, m, rails)
  plantings(scene, height, rails)
  sundial(scene, m, dialY)
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const localX = (x: number, z: number) => (x - shellX) * cos - (z - shellZ) * sin
  const localZ = (x: number, z: number) => (x - shellX) * sin + (z - shellZ) * cos
  function blocked(x: number, z: number, r: number) {
    if (Math.abs(x - dialX) < 0.12 + r && z > dialZ - 2.84 - r && z < dialZ + 0.125 + r) return true
    const pass = leaves.passage(x, z, r)
    if (pass !== undefined) return !pass
    if (z < -135 && north?.blocked(x, z, r)) return true
    if (intersects(x, z, r, rails)) return true
    if (intersects(localX(x, z), localZ(x, z), r, porch)) return true
    if (district.porches.blocked(x, z, r) || district.landings.blocked(x, z, r)) return true
    for (const { bounds, floor, walls } of district.obstacles) {
      if (x < bounds[0] - r || x > bounds[2] + r || z < bounds[1] - r || z > bounds[3] + r) continue
      for (const t of floor) if (inTriangle(x, z, t)) return true
      for (const w of walls) if (nearWall(x, z, r, w)) return true
    }
    return false
  }
  function surface(x: number, z: number): number | undefined {
    if ((x - dialX) ** 2 + (z - dialZ) ** 2 < (dialRadius + 0.28) ** 2)
      return dialSupport(Math.hypot(x - dialX, z - dialZ))
    if (x < -201.5 && x > -213 && Math.abs(localZ(x, z)) < 7.42) {
      const u = localX(x, z)
      if (u <= 10.84) return shellY - THREE.MathUtils.clamp((u - 8.86) / 1.76, 0, 1) * 0.6
    }
    const landing = district.landings.surface(x, z)
    if (landing) return THREE.MathUtils.lerp(terrainSurface(x, z), landing.y, landing.w)
    return north?.surface(x, z) ?? district.porches.surface(x, z) ?? terrainSurface(x, z)
  }
  function update(seconds: number) {
    m.update(seconds)
    district.surfaces.update()
    north?.update(seconds)
  }
  return { surface, blocked, doors: leaves.doors, chairs, update, attachNorth }
}
