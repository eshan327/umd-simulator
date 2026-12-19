import { studios } from './studios'
import { departmentBay } from './departmentBay'
import { campusServices } from './campusServices'
import { folios } from './featureExhibits'
import { readingFurniture } from './featureLibrary'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import { seeded, type Seat } from './world'
import type { Room, Wing } from './interiorProgram'
type Block = (x: number, z: number, w: number, d: number) => void
export function furnishings(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  theme: Wing,
  block: Block,
  seats: Seat[],
  seed: number,
  h: number,
  floor = '',
) {
  const { plain, wood, metal, lamp, rug, shadow } = m
  const rng = seeded(seed + 17)
  const library = theme.name === 'University Libraries',
    esj = theme.name === 'Learning & Teaching Center'
  const reading = readingFurniture(b, m, block, seats, h, rng),
    classic = library && floor === '4'
  const dark = 0x262e34,
    timber = theme.wood,
    brass = 0xc4914c
  function cylinder(
    x: number,
    y: number,
    z: number,
    rt: number,
    rb: number,
    height: number,
    tint: number,
    material: T.Material = plain,
  ) {
    b.geometry(material, tint, new T.CylinderGeometry(rt, rb, height, 16).translate(x, y, z))
  }
  function plant(x: number, z: number, k = 1) {
    cylinder(x, 0.26 * k, z, 0.288 * k, 0.214 * k, 0.524 * k, 0xcbc3a8)
    cylinder(x, 0.53 * k, z, 0.269 * k, 0.269 * k, 0.04, 0x342b20)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.39996
      const r = (0.11 + rng() * 0.23) * k,
        top = (0.78 + rng() * 0.56) * k
      const u = x + r * Math.cos(a),
        v = z + r * Math.sin(a)
      b.rod(plain, 0x405521, [x, 0.52 * k, z], [u, top, v], 0.012, 4)
      const g = new T.SphereGeometry(1, 6, 4).scale(0.118 * k, 0.268 * k, 0.042 * k)
      g.rotateZ(0.47 + rng() * 0.64).rotateY(-a + Math.PI)
      b.geometry(plain, [0x657b2e, 0x2f4e26, 0x819c47][i % 3], g.translate(u, top, v))
    }
    shadow(x, z, 0.69 * k, 0.69 * k)
    block(x, z, 0.51 * k, 0.51 * k)
  }
  const folio = folios(b, m)
  const tiers: { x: number; z: number; w: number; d: number; h: number }[] = []
  function surface(x: number, z: number) {
    for (const t of tiers) if (Math.abs(t.x - x) < t.w / 2 && Math.abs(t.z - z) <= t.d / 2) return t.h
    return 0
  }
  function chair(x: number, z: number, s: number, wide = false, lift = 0) {
    // Local +Z is behind the seat. Keep a clear point for getting up.
    const w = wide ? 0.87 : 0.52,
      back = wide ? 0.63 : 0.48
    const color = wide
      ? (esj ? [0xac3836, 0x216d78, 0x4e636f, 0x869b55] : [theme.color, 0x586160, 0x6a797e, 0x756d63])[
          Math.floor(rng() * 4)
        ]
      : rng() < 0.56
        ? dark
        : 0x686963
    if (wide) {
      b.geometry(
        rug,
        color,
        new RoundedBoxGeometry(0.816, 0.191, 0.617, 1, 0.053).translate(x, lift + 0.398, z),
      )
      b.geometry(
        rug,
        color,
        new RoundedBoxGeometry(0.841, 0.593, 0.162, 1, 0.052)
          .rotateX(0.093 * s)
          .translate(x, lift + 0.695, z + s * 0.234),
      )
      b.box(plain, 0x3e3d3b, x, lift + 0.26, z, 0.823, 0.088, 0.533)
    } else {
      b.box(rug, color, x, lift + 0.43, z, w, 0.122, back, 1)
      b.box(rug, color, x, lift + 0.71, z + s * (back * 0.5 - 0.028), w - 0.03, 0.51, 0.085, 1)
    }
    for (const i of [-1, 1]) {
      b.box(metal, dark, x + i * (w / 2 - 0.053), lift + 0.213, z + s * 0.18, 0.04, 0.38, 0.04)
      b.box(metal, dark, x + i * (w / 2 - 0.053), lift + 0.213, z - s * 0.18, 0.04, 0.38, 0.04)
      if (wide)
        b.geometry(
          rug,
          color,
          new RoundedBoxGeometry(0.126, 0.383, 0.62, 1, 0.043).translate(x + i * 0.408, lift + 0.473, z),
        )
    }
    shadow(x, z, w, back)
    block(x, z, w + 0.025, back + 0.03)
    seats.push({
      x,
      y: lift + 0.5,
      z,
      standX: x,
      standZ: z + s * (back / 2 + 0.44),
      yaw: s === 1 ? 0 : Math.PI,
    })
  }
  function bench(x: number, z: number, count: number) {
    const side = Math.sign(x)
    const span = count * 0.622
    // Replaceable upholstery sections share a metal rail and a power channel.
    for (const k of [-1, 1]) {
      const v = z + k * (span * 0.5 - 0.291)
      b.box(metal, dark, x, 0.214, v, 0.096, 0.394, 0.082)
      b.box(metal, dark, x, 0.033, v, 0.493, 0.053, 0.089)
    }
    b.box(wood, 0x7b6859, x, 0.364, z, 0.571, 0.089, span)
    b.box(metal, dark, x, 0.26, z, 0.133, 0.125, span - 0.087)
    for (let j = 0; j < count; j++) {
      const v = z + (j - (count - 1) / 2) * 0.622
      b.geometry(rug, 0x736965, new RoundedBoxGeometry(0.543, 0.096, 0.607, 1, 0.031).translate(x, 0.455, v))
      b.geometry(
        rug,
        0x706460,
        new RoundedBoxGeometry(0.094, 0.443, 0.605, 1, 0.038)
          .rotateZ(-0.076 * side)
          .translate(x + 0.241 * side, 0.685, v),
      )
      b.box(metal, 0x272a29, x - 0.292 * side, 0.361, v, 0.029, 0.045, 0.124)
      b.box(plain, 0x9e9b92, x - 0.317 * side, 0.361, v, 0.014, 0.016, 0.043)
      seats.push({
        x,
        y: 0.503,
        z: v,
        yaw: (side * Math.PI) / 2,
        standX: x - side * 0.832,
        standZ: v,
      })
    }
    shadow(x, z, 0.638, span)
    block(x, z, 0.638, span)
  }
  function monitor(x: number, z: number, s: number) {
    b.box(metal, dark, x, 0.777, z, 0.33, 0.046, 0.215)
    b.box(metal, dark, x, 0.92, z, 0.078, 0.324, 0.071)
    b.box(plain, dark, x, 1.105, z, 0.63, 0.386, 0.048)
    b.box(plain, 0x345169, x, 1.105, z + 0.026 * s, 0.594, 0.35, 0.006)
    b.box(plain, 0xa5bcc3, x + 0.07, 1.122, z + 0.031 * s, 0.37, 0.226, 0.006)
    for (let i = 0; i < 3; i++)
      b.box(plain, 0x335372, x + 0.044, 1.156 - 0.054 * i, z + 0.035 * s, 0.248, 0.009, 0.004)
    b.box(metal, 0x41474c, x, 0.774, z + s * 0.226, 0.392, 0.024, 0.115)
  }
  function readingLight(x: number, z: number) {
    cylinder(x, 0.789, z, 0.111, 0.123, 0.042, brass, metal)
    b.rod(metal, brass, [x, 0.79, z], [x, 1.215, z], 0.021, 7)
    b.box(lamp, 0xffffff, x, 1.17, z, 0.376, 0.052, 0.204)
    b.geometry(
      plain,
      0x134739,
      new T.CylinderGeometry(0.133, 0.133, 0.41, 12, 1, false, 0, Math.PI)
        .rotateZ(Math.PI / 2)
        .rotateX(-Math.PI / 2)
        .translate(x, 1.2, z),
    )
  }
  function table(
    x: number,
    z: number,
    kind: 'round' | 'class' | 'light' | 'computer' | 'desk' = 'desk',
    s = 1,
    aisleSide = 0,
  ) {
    if (classic && kind === 'light' && (Math.abs(x) < 6.2 || (x < 0 && z > 0))) return reading.table(x, z)
    const circle = kind === 'round',
      w = circle ? 1.28 : 1.78,
      d = circle ? 1.28 : kind === 'class' ? 0.639 : 0.91
    shadow(x, z, w, d)
    block(x, z, w, d)
    if (circle) {
      cylinder(x, 0.724, z, 0.64, 0.64, 0.07, timber, wood)
      cylinder(x, 0.35, z, 0.059, 0.091, 0.68, dark, metal)
      cylinder(x, 0.055, z, 0.347, 0.37, 0.09, dark, metal)
    } else {
      b.box(wood, timber, x, 0.718, z, w, 0.083, d)
      for (const i of [-1, 1]) {
        const u = x + i * (w / 2 - 0.153)
        b.box(metal, dark, u, 0.372, z, 0.069, 0.633, 0.11)
        b.box(metal, dark, u, 0.037, z, 0.081, 0.071, d - 0.066)
      }
    }
    if (kind === 'computer') monitor(x, z - s * 0.146, s)
    if (kind === 'light') readingLight(x, z)
    if (kind !== 'computer') {
      const u = x + 0.16 + rng() * 0.21
      b.box(plain, rng() > 0.5 ? theme.color : 0x414d36, u, 0.784, z, 0.213, 0.041, 0.278)
      b.box(plain, 0xfaf5e2, u, 0.811, z, 0.2, 0.013, 0.257)
      if (kind !== 'class') {
        cylinder(x - 0.317, 0.833, z, 0.043, 0.032, 0.145, 0xf2e4cf)
        cylinder(x - 0.317, 0.91, z, 0.044, 0.045, 0.015, 0x362921)
      }
    }
    const distance = d * 0.5 + 0.305
    chair(x, z + s * distance, s)
    if (aisleSide) {
      const seat = seats[seats.length - 1]
      seat.standX = x + aisleSide * 0.74
      seat.standZ = seat.z + s * 0.15
    }
    if (kind !== 'class' && kind !== 'computer') chair(x, z - s * distance, -s)
    if (circle) {
      // Side chairs complete each four-person group.
      for (const side of [-1, 1]) {
        const u = x + side * 0.93
        b.box(rug, theme.color, u, 0.427, z, 0.49, 0.108, 0.49)
        b.box(rug, theme.color, u + side * 0.23, 0.712, z, 0.073, 0.51, 0.49)
        for (const j of [-1, 1]) b.box(metal, dark, u, 0.206, z + j * 0.182, 0.44, 0.4, 0.03)
        shadow(u, z, 0.55, 0.55)
        block(u, z, 0.51, 0.5)
        seats.push({
          x: u,
          y: 0.488,
          z,
          standX: u + 0.68 * side,
          standZ: z,
          yaw: (side * Math.PI) / 2,
        })
      }
    }
  }
  function books(x: number, z: number, w: number, low = false) {
    const top = low ? 1.194 : 2.072
    const steel = library && !low,
      frame = steel ? metal : wood,
      paint = steel ? 0xa29986 : timber
    b.box(frame, steel ? 0x493f36 : timber, x, top / 2, z, w, top, 0.54)
    if (steel) {
      b.box(metal, 0x554f47, x, 0.049, z, w, 0.098, 0.59)
      for (const s of [-1, 1]) {
        const end = x + s * (w * 0.5 - 0.02)
        b.box(metal, paint, end, top * 0.5, z, 0.041, top, 0.62)
        b.box(metal, 0xb4aa97, end + s * 0.024, top * 0.5, z, 0.012, top - 0.184, 0.497)
        b.box(metal, 0x665e53, end + s * 0.033, 0.082, z, 0.012, 0.127, 0.583)
      }
    }
    for (const s of [-1, 1]) {
      const p = z + s * 0.284,
        a = x - w / 2 + 0.05,
        c = x + w / 2 - 0.05
      const t = top - 0.084,
        start = rng(),
        run = w / (1.404 + rng() * 0.507)
      b.face(
        m.shelf,
        0xffffff,
        s === 1
          ? [
              [a, 0.114, p],
              [c, 0.114, p],
              [c, t, p],
              [a, t, p],
            ]
          : [
              [c, 0.114, p],
              [a, 0.114, p],
              [a, t, p],
              [c, t, p],
            ],
        [
          [start, 0],
          [start + run, 0],
          [start + run, low ? 1 : 1.5],
          [start, low ? 1 : 1.5],
        ],
      )
    }
    for (let a = x - w / 2 + 0.02; a <= x + w / 2; a += 1.18)
      b.box(frame, paint, a, top / 2, z, 0.045, top, 0.617)
    // Shelf edges project beyond the printed spines. Offset the uprights
    // and cloth-covered end volumes to break up long runs at eye height.
    for (const s of [-1, 1]) {
      const n = low ? 4 : 6
      for (let i = 0; i < n; i++) {
        const y = 0.118 + ((top - 0.199) * i) / n
        b.box(frame, steel ? 0xb3a992 : 0x9a7c57, x, y, z + s * 0.293, w, 0.033, 0.052)
        for (let k = 0; k < Math.round(w * 0.93); k++) {
          const u = x + (rng() - 0.5) * (w - 0.39),
            height = 0.128 + rng() * 0.103
          b.box(
            plain,
            [0x4c4b41, 0x703f37, 0x556467, 0x966a44][(i + k) % 4],
            u,
            y + height * 0.5 + 0.014,
            z + s * 0.304,
            0.039 + rng() * 0.034,
            height,
            0.052,
          )
          b.box(plain, 0xe2dcc1, u, y + 0.051, z + s * 0.334, 0.029, 0.043, 0.006)
        }
      }
    }
    b.box(frame, paint, x, top, z, w + 0.073, 0.065, 0.65)
    block(x, z, w, 0.647)
    shadow(x, z, w, 0.73)
  }
  function welcome(x: number, z: number, w: number, direction = 1) {
    b.box(wood, timber, x, 0.493, z, w, 0.97, 0.96)
    b.box(plain, 0xdcd0ba, x, 1, z, w + 0.08, 0.104, 1.03)
    for (let k = -w * 0.5 + 0.413; k < w * 0.5; k += 0.739)
      b.box(wood, 0x796453, x + k, 0.495, z + 0.499 * direction, 0.017, 0.88, 0.032)
    b.box(metal, dark, x, 0.061, z + 0.487 * direction, w, 0.114, 0.027)

    for (const k of [-1, 1]) {
      const u = x + k * w * 0.27
      b.box(metal, dark, u, 1.17, z, 0.051, 0.24, 0.061)
      b.box(metal, 0x343838, u, 1.392, z, 0.565, 0.33, 0.047)
      b.box(metal, 0x58626a, u, 1.338, z + 0.04 * direction, 0.166, 0.09, 0.045)
    }
    block(x, z, w + 0.08, 1.033)
    shadow(x, z, w + 0.52, 1.53)
  }
  function livingWall(x: number, z: number, s: number, w: number) {
    b.box(wood, timber, x, 1.79, z, w, 2.65, 0.17)
    b.box(plain, 0x294230, x, 1.8, z - s * 0.09, w - 0.14, 2.5, 0.1)
    for (let j = 0; j < 225; j++) {
      const u = x + (rng() - 0.5) * (w - 0.29),
        y = 0.68 + rng() * 2.23
      const a = new T.IcosahedronGeometry(0.143 + rng() * 0.114, 0).scale(0.92, 1.25, 0.84).rotateZ(rng() * 3)
      b.geometry(
        plain,
        [0x4f7822, 0x556c2b, 0x375820, 0x9fa94d, 0x254323][j % 5],
        a.translate(u, y, z - s * 0.17),
      )
    }
    for (let k = 0; k < 4; k++) {
      const u = x - w * 0.37 + k * w * 0.246
      b.rod(plain, 0x244716, [u, 0.58, z - s * 0.31], [u + 0.08, 0.21 - rng() * 0.1, z - s * 0.31], 0.048, 4)
    }
    block(x, z, w, 0.65)
  }
  function pendant(x: number, z: number, base: number, k = 1) {
    if (classic) return reading.pendant(x, z)
    b.rod(metal, dark, [x, base, z], [x, h, z], 0.016, 6)
    cylinder(x, base, z, 0.09 * k, 0.278 * k, 0.207 * k, theme.color)
    cylinder(x, base - 0.11 * k, z, 0.237 * k, 0.233 * k, 0.041, lamp.color.getHex(), lamp)
  }
  function decorate(r: Room, x: number, signZ: number, w: number, d: number, cross: number) {
    if (studios(b, m, block, seats, table, r.title, x, signZ, w, d, cross, h)) return
    if (campusServices(b, m, block, seats, r.title, x, signZ, w, d, cross, h, floor)) return
    if (
      !library &&
      !esj &&
      departmentBay(
        b,
        m,
        theme,
        floor,
        { block, chair, table, books, plant, bench, folio, cylinder },
        r,
        x,
        signZ,
        w,
        d,
        cross,
      )
    )
      return
    const s = signZ,
      center = s * (cross + d * 0.5),
      far = s * (cross + d - 0.56)
    const spacing = w * 0.254
    const study = r.style === 'reading',
      cafe = r.style === 'cafe'
    if (r.style === 'stack') {
      for (let depth = 2.15; depth < d - 1.04; depth += 2.19) {
        for (const side of [-1, 1]) {
          const u = x + side * w * 0.267,
            z = s * (cross + depth)
          books(u, z, w * 0.355)
        }
      }
    } else if (cafe || r.style === 'service') {
      if (cafe) livingWall(x, far, s, Math.min(5.5, w - 0.7))
      const v = center + s * 1.42
      welcome(x, v, Math.min(w - 0.8, 4.41), -s)
      if (cafe) {
        const shelfWidth = 4.72
        b.box(wood, timber, x, 1.22, far - s * 0.51, shelfWidth, 0.125, 0.51)
        for (let j = 0; j < 10; j++) {
          const u = x - 1.88 + j * 0.322
          cylinder(u, 1.354, far - s * 0.56, 0.058, 0.041, 0.135, 0xf5eee3)
          cylinder(u, 1.43, far - s * 0.56, 0.061, 0.062, 0.019, 0x392319)
        }

        block(x, far - s * 0.52, shelfWidth, 0.49)
        for (const i of [-1, 1]) cylinder(x + i * 0.73, 1.143, v, 0.058, 0.046, 0.18, 0xece2d2)
      }
      for (const side of [-1, 1]) table(x + side * spacing, center - s * 1.53, 'round')
      for (const side of [-1, 1]) pendant(x + side, v, 2.6)
    } else if (r.style === 'lecture' || r.style === 'computer' || r.style === 'studio') {
      const board = far - s * 0.45
      b.box(metal, dark, x, 1.749, board, 3.92, 2.06, 0.133)
      b.box(plain, 0xf4f2df, x, 1.749, board - s * 0.081, 3.78, 1.936, 0.032)
      for (let k = 0; k < 5; k++)
        b.box(plain, 0x5c7376, x - 0.59, 2.33 - k * 0.253, board - s * 0.11, 0.53 + rng() * 1.77, 0.019, 0.01)
      for (const side of [-1, 1]) b.box(metal, dark, x + side * 1.64, 0.593, board, 0.072, 1.16, 0.068)
      block(x, board, 3.92, 0.26)
      // In 2100 students pull out toward the center aisle. The space directly
      // behind the seat would trap them between the chair and the next table.
      const seminar = r.title === '2100'
      const n = seminar ? 3 : Math.min(5, Math.max(2, Math.floor((d - 2.62) / 2.25)))
      const first = seminar ? 1.81 : 2.1
      const pitch = seminar ? 1.98 : (d - 4.9) / (n - 1)
      for (let j = 0; j < n; j++)
        for (const a of [-1, 1]) {
          const z = s * (cross + first + j * pitch)
          table(
            x + a * spacing,
            z,
            r.style === 'computer' ? 'computer' : r.style === 'studio' ? 'desk' : 'class',
            -s,
            seminar ? -a : 0,
          )
        }
    } else if (r.style === 'gallery' || r.style === 'maps') {
      for (const a of [-1, 1]) {
        const u = x + a * spacing
        for (const side of [-1, 1]) {
          const z = center + side * d * 0.236
          b.box(wood, timber, u, 0.413, z, 2.36, 0.81, 1.21)
          // Collections sit beneath the glass lid with a light rail on the inner edge.
          b.box(plain, 0xddd1ae, u, 0.832, z, 2.318, 0.029, 1.169)
          b.box(m.glass, 0xffffff, u, 1.056, z, 2.311, 0.431, 1.161)
          for (const s of [-1, 1]) {
            b.box(metal, brass, u, 1.27, z + s * 0.575, 2.348, 0.034, 0.031)
            b.box(metal, brass, u + 1.159 * s, 1.27, z, 0.032, 0.034, 1.185)
            b.box(lamp, 0xffefdb, u, 1.242, z + s * 0.558, 2.309, 0.008, 0.014)
            for (const t of [-1, 1])
              b.box(metal, brass, u + 1.146 * s, 1.043, z + t * 0.567, 0.029, 0.46, 0.029)
          }
          const maps = r.style === 'maps'
          for (let j = 0; j < 3; j++) {
            const cx = u + (j - 1) * 0.707
            const cover = [0x7b412e, 0x485956, 0x665139, 0x533736][Math.floor(4 * rng())]
            if (j === 1 && !maps) {
              cylinder(cx, 0.881, z, 0.211, 0.212, 0.063, 0x73543b, wood)
              cylinder(cx, 0.982, z, 0.109, 0.164, 0.151, 0xb79863, metal)
              cylinder(cx, 1.094, z, 0.085, 0.112, 0.084, 0x987143, metal)
              cylinder(cx, 1.145, z, 0.127, 0.084, 0.044, 0xc0a57b, metal)
            } else {
              const w = 0.493 + 0.111 * rng(),
                d = 0.494 + rng() * 0.222
              b.box(plain, cover, cx, 0.864, z, w + 0.034, 0.035, d + 0.034)
              b.box(plain, 0xe4d5ab, cx, 0.913, z, w, 0.066, d)
              folio(cx, z, 0.948, (maps ? 0 : 2) + Math.floor(rng() * 2), w - 0.014, d - 0.018)
              b.box(plain, 0xd6c797, cx, 0.948, z, 0.006, 0.003, d)
            }
            b.box(plain, 0xf9f1d7, cx, 0.858, z + side * 0.448, 0.263, 0.019, 0.082)
            for (let l = 0; l < 3; l++)
              b.box(
                plain,
                0x8e8b80,
                cx,
                0.869,
                z + side * (0.431 + 0.016 * l),
                0.202 - 0.019 * l,
                0.002,
                0.005,
              )
          }
          block(u, z, 2.36, 1.21)
          shadow(u, z, 2.42, 1.31)
        }
      }
    } else if (study || r.style === 'portico' || r.style === 'seminar') {
      const mainReading = classic && r.title === 'Reading Room'
      if (mainReading) reading.readingCarpet(x, center, w, d)
      const round = r.style === 'portico'
      const rows = round ? 4 : d > 11 ? 3 : 2
      for (let j = 0; j < rows; j++)
        for (const a of [-1, 1]) {
          const v = center + (j - (rows - 1) / 2) * ((d - (round ? 1.31 : d < 7.5 ? 1.526 : 0.56)) / rows)
          table(x + a * spacing, v, study ? 'light' : round ? 'round' : 'desk')
          if (mainReading) reading.pendant(x + a * spacing, v)
          if (round && a === 1) pendant(x + a * spacing, v, 2.49, 0.93)
        }
    } else {
      for (const a of [-1, 1]) {
        const u = x + a * spacing
        for (const j of [-1, 1]) chair(u, center + 1.24 * j, j, true)
        cylinder(u, 0.36, center, 0.52, 0.517, 0.103, timber, wood)
        cylinder(u, 0.18, center, 0.091, 0.26, 0.31, dark, metal)
        shadow(u, center, 1.19, 1.19)
        block(u, center, 1.08, 1.08)
        books(u, far, w * 0.33, true)
      }
    }
    plant(x + w * 0.5 - 0.62, s * (cross + 0.72), 0.88)
  }
  return {
    folio,
    readingCarpet: reading.readingCarpet,
    bench,
    solid: block,
    surface,
    tiers,
    decorate,
    plant,
    books,
    chair,
    welcome,
    pendant,
    table,
    livingWall,
  }
}
