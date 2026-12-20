import * as T from 'three'
import type { IndoorSeat } from './interiors'
import { Masonry } from './archMesh'
import { terrazzo } from './interiorTextures'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import { branchWindow } from './stampBranch'
import { bookCenterFront } from './bookCenter'
import {
  bookCenter,
  stampBranch,
  galleryGate,
  stampCourt,
  stampDesk,
  stampGallery,
  stampRise,
} from './stampPlan'

type Rect = (x: number, z: number, w: number, d: number) => void
type Run = (x: number, z: number, length: number, yaw: number) => void

// See docs/stamp-interior.md. The same open bay is visible from the dining
// floor and the gallery walk. Keep the inactive level's furniture visual
// only, with one set of interactive seats owned by the current floor.
export function stampInterior(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  block: Rect,
  marker: (x: number, z: number, w: number, d: number, title: string) => void,
  floor: string,
  stairX: number,
  z: number,
  bridge: number,
  h: number,
  windows: Run,
  seats: IndoorSeat[],
) {
  const lower = floor === 'G'
  const { plain, wood, ceiling, metal, tile, glass, lamp } = m
  const x = stairX - 2.6
  const dining = lower ? 0 : -stampRise
  const balcony = dining + stampRise
  const white = 0xedece6,
    ink = 0x3b3b42,
    purple = 0x65547d
  const opening = (u: number, v: number) => Math.abs(u - x) < 4.7 && v > z - 30 && v < z - 4
  const lighting = (u: number, v: number) => !opening(u, v)

  // The mapped route abuts enclosed rooms. Only the exterior walls by
  // the two approaches should transmit exterior light or scenery.
  const edge: Run = (u, v, length, yaw) => {
    if (lower ? Math.abs(u - 4.2) < 0.01 : Math.abs(v - bridge) < 0.01) return windows(u, v, length, yaw)
    if (lower && yaw === Math.PI) {
      for (const front of [stampBranch, bookCenter]) {
        if (Math.abs(v - front.z) > 0.01 || Math.abs(u - front.x) + front.halfWidth >= length / 2) continue
        const left = u - length / 2,
          right = u + length / 2
        const start = front.x - front.halfWidth,
          end = front.x + front.halfWidth
        edge((left + start) / 2, v, start - left, yaw)
        edge((end + right) / 2, v, right - end, yaw)
        if (front === bookCenter) bookCenterFront(b, m, h, block)
        else branchWindow(b, m, h)
        return
      }
    }
    const w = yaw % Math.PI ? 0.22 : length,
      d = yaw % Math.PI ? length : 0.22
    b.box(plain, white, u, h / 2, v, w, h, d)
    b.box(metal, ink, u, 0.086, v, w + 0.03, 0.172, d + 0.03)
  }

  // Bake the bands into the terrazzo. Mipmaps then integrate distant
  // stripes along the concourse instead of sampling each as a hard edge.
  const inlay = lower
    ? m.tileVariant('stamp-book-center', (ctx, r) => {
        terrazzo(false)(ctx, r)
        ctx.globalCompositeOperation = 'multiply'
        ctx.fillStyle = '#cf9080'
        const pitch = ctx.canvas.width / 3
        const phase = x / 0.75 - Math.floor(x / 0.75)
        for (let i = -1; i <= 3; i++)
          ctx.fillRect((i + phase - 0.19) * pitch, 0, 0.38 * pitch, ctx.canvas.height)
        ctx.globalCompositeOperation = 'source-over'
      })
    : undefined
  // Split the generated floor tiles at the opening. The upper-level rail
  // is solid to pedestrians and transparent to a visitor looking down.
  const slab: Rect = (u, v, w, d) => {
    const cuts = (a: number, b: number, p: number, q: number) => [
      a,
      ...[p, q].filter((t) => t > a && t < b),
      b,
    ]
    const xs = cuts(u - w / 2, u + w / 2, x - 4.7, x + 4.7)
    const zs = cuts(v - d / 2, v + d / 2, z - 30, z - 4)
    if (inlay && v + d / 2 > z + 4) {
      for (const t of [x - 7.875, x + 7.875])
        if (t > xs[0] && t < xs.at(-1)!)
          xs.splice(
            xs.findIndex((n) => n >= t),
            0,
            t,
          )
      if (z + 4 > zs[0] && z + 4 < zs.at(-1)!)
        zs.splice(
          zs.findIndex((n) => n >= z + 4),
          0,
          z + 4,
        )
    }
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        const a = (xs[i - 1] + xs[i]) / 2,
          p = (zs[j - 1] + zs[j]) / 2
        const width = xs[i] - xs[i - 1],
          depth = zs[j] - zs[j - 1]
        const open = opening(a, p)
        const y = open ? dining : 0
        const roof = open ? balcony + 3.25 : h
        if (inlay && p > z + 4 && Math.abs(a - x) < 7.875)
          b.box(inlay, 0xc6b9ab, a, y - 0.13, p, width, 0.26, depth, 2.25)
        else b.box(tile, lower || open ? 0xc6b9ab : 0xd4d0c6, a, y - 0.13, p, width, 0.26, depth, 2.44)
        b.box(ceiling, white, a, roof + 0.09, p, width, 0.18, depth, 2.44)
      }
  }
  if (!lower) {
    block(x, z - 17, 9.46, 26.06)
    // Stop the dining walls halfway into the 0.26 m slab. Carrying them
    // above that slab would leave raised stripes on the Gallery floor.
    const wallHeight = stampRise - 0.13
    const wallY = dining + wallHeight / 2
    for (const s of [-1, 1]) {
      b.box(tile, 0xc6b9ab, x + s * 7.5, dining - 0.13, z - 17, 5.6, 0.26, 26, 2.44)
      b.box(tile, 0xc6b9ab, x, dining - 0.13, z - 17 + s * 15.1, 20.6, 0.26, 4.2, 2.44)
      b.box(plain, white, x + s * 10.2, wallY, z - 17, 0.18, wallHeight, 34.4)
      b.box(plain, white, x, wallY, z - 17 + s * 17.1, 20.6, wallHeight, 0.18)
    }
  }
  for (const s of [-1, 1]) {
    const u = x + s * 4.7
    const v = z - 17 + s * 13
    for (const y of [0.11, 1.13]) {
      b.box(metal, white, u, balcony + y, z - 17, 0.114, 0.092, 26)
      b.box(metal, white, x, balcony + y, v, 9.41, 0.092, 0.114)
    }
    for (let k = 0; k < 200; k++)
      b.box(metal, white, u, balcony + 0.62, z - 30 + k * 0.13, 0.026, 1.02, 0.026)
    for (let k = 0; k < 72; k++)
      b.box(metal, white, x - 4.68 + k * 0.13, balcony + 0.62, v, 0.026, 1.02, 0.026)
    // Keep the light fascia clear until the actual historical panels can be placed.
    b.box(plain, white, u, balcony - 0.81, z - 17, 0.23, 1.62, 26)
    b.box(plain, white, x, balcony - 0.81, v, 9.4, 1.62, 0.23)
    if (lower) {
      b.box(plain, white, u + s * 2.1, balcony + 1.62, z - 17, 0.13, 3.25, 26)
      b.box(plain, white, x, balcony + 1.62, v + s * 1.4, 13.8, 3.25, 0.13)
      b.box(ceiling, white, u + s * 1.05, balcony + 3.33, z - 17, 2.1, 0.16, 28.8)
      b.box(ceiling, white, x, balcony + 3.33, v + s * 0.7, 9.4, 0.16, 1.4)
      b.box(tile, white, u + s * 1.05, balcony - 0.13, z - 17, 2.1, 0.26, 28.8)
      b.box(tile, white, x, balcony - 0.13, v + s * 0.7, 9.4, 0.26, 1.4)
    }
    for (let i = 0; i <= 5; i++) {
      const p = z - 30 + i * 5.2
      b.box(plain, purple, u, dining + 3.8, p, 0.6, 7.6, 0.61)
      if (lower) block(u, p, 0.6, 0.61)
    }
  }

  // The dining photograph shows a shallow vault with continuous light at
  // the spring line. Keep it inside the existing structural ceiling.
  const curve = (u: number) => balcony + 3.19 - 0.49 * (u / 4.7) ** 2
  for (let i = 0; i < 20; i++) {
    const a = -4.7 + i * 0.47,
      e = a + 0.47
    b.face(plain, white, [
      [x + a, curve(a), z - 30],
      [x + e, curve(e), z - 30],
      [x + e, curve(e), z - 4],
      [x + a, curve(a), z - 4],
    ])
  }
  for (const s of [-1, 1]) {
    b.box(lamp, 0xfff9f0, x + s * 4.54, curve(4.54) - 0.05, z - 17, 0.23, 0.075, 26)
    const v = z - 17 + s * 13
    b.box(plain, white, x, balcony + 2.951, v, 9.41, 0.58, 0.07)
  }

  // A single analogue clock on the end fascia. Keep its moving hands in
  // both floor views. The small center artwork is unresolved.
  const clock = (scene: T.Scene) => {
    const y = balcony - 0.8,
      v = z - 29.87
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const point = (r: number): [number, number, number] => [x + r * Math.cos(a), y + r * Math.sin(a), v]
      b.rod(metal, ink, point(i % 3 === 0 ? 0.43 : 0.48), point(0.55), 0.016, 8)
    }
    const hand = (length: number, width: number, depth: number) => {
      const shape = new Masonry()
      shape.box(metal, ink, 0, length * 0.42, 0, width, length, 0.013)
      const group = new T.Group()
      shape.finish(group, 'Food court clock')
      const mesh = group.children[0]
      mesh.position.set(x, y, v + depth)
      scene.add(mesh)
      return mesh
    }
    const hourHand = hand(0.33, 0.041, 0.037)
    const minuteHand = hand(0.485, 0.028, 0.056)
    return (hour: number) => {
      hourHand.rotation.z = (-hour * Math.PI) / 6
      minuteHand.rotation.z = -hour * 2 * Math.PI
    }
  }

  // The dining field and tables line up with the previous floor's view.
  b.box(tile, 0x9f6459, x, dining + 0.003, z - 17, 9.32, 0.006, 25.95, 2.4)
  for (const v of [z - 19, z - 8.1]) b.box(tile, 0xcfc8be, x, dining + 0.009, v, 9.32, 0.004, 0.51, 2.4)
  for (let row = 0; row < 7; row++)
    for (const dx of [-3.22, -1.46, 1.46, 3.22]) {
      const u = x + dx,
        v = z - 27.6 + row * 3.55
      b.box(plain, 0x36333a, u, dining + 0.745, v, 0.89, 0.065, 0.83)
      b.box(metal, ink, u, dining + 0.38, v, 0.089, 0.72, 0.089)
      b.box(metal, ink, u, dining + 0.044, v, 0.55, 0.062, 0.55)
      if (lower) {
        block(u, v, 0.89, 0.83)
        m.shadow(u, v, 0.89, 0.83)
      }
      for (const side of [-1, 1]) {
        // Pale, open-backed dining chairs with narrow metal legs.
        const t = v + side * 0.74
        for (const k of [-1, 1]) {
          const a = u + k * 0.199
          b.rod(metal, ink, [a, dining, t - side * 0.19], [a, dining + 0.45, t - side * 0.16], 0.013, 7)
          b.rod(metal, ink, [a, dining, t + side * 0.19], [a, dining + 0.815, t + side * 0.214], 0.013, 7)
        }
        b.box(wood, 0xcca16a, u, dining + 0.463, t, 0.49, 0.049, 0.44)
        b.box(wood, 0xcca16a, u, dining + 0.777, t + side * 0.223, 0.5, 0.168, 0.041)
        if (lower) {
          m.shadow(u, t, 0.49, 0.44)
          block(u, t, 0.545, 0.51)
          seats.push({
            x: u,
            y: 0.488,
            z: t,
            standX: u,
            standZ: t + 0.68 * side,
            yaw: side === 1 ? 0 : Math.PI,
          })
        }
      }
    }
  const closed = (u: number, v: number, w: number, d: number) => {
    b.box(plain, white, u, h / 2, v, w, h, d)
    b.box(metal, ink, u, 0.079, v, w + 0.021, 0.158, d + 0.021)
    block(u, v, w, d)
  }
  // The staircase enclosure continues behind the existing core stencil.
  closed(x - 1.25, z, 3.85, 3.09)
  // Both levels see the counters below the fascia.
  for (const s of [-1, 1]) {
    const u = x + s * 8.74
    for (let i = 0; i < 4; i++) {
      const v = z - 26.8 + 6.45 * i
      const accent = 0x805638
      b.box(wood, accent, u, dining + 0.48, v, 1.1, 0.96, 6.18)
      b.box(plain, 0xe0d5c7, u, dining + 0.99, v, 1.19, 0.087, 6.23)
      b.box(plain, accent, u + s * 0.54, dining + 3.32, v, 2.6, 1.46, 6.34)
      b.box(lamp, 0xffe9b1, u, dining + 2.55, v, 0.56, 0.05, 5.72)
      b.box(wood, 0x764c33, u + s * 1.12, dining + 1.53, v, 0.14, 3.06, 6.34)
      b.box(metal, ink, u, dining + 1.24, v - 1.7, 0.16, 0.44, 0.14)
      b.box(metal, ink, u, dining + 1.48, v - 1.7, 0.14, 0.43, 0.63)
      b.box(glass, white, u - s * 0.39, dining + 1.4, v + 1.17, 0.026, 0.68, 3.2)
      for (const offset of [-0.41, 2.75])
        b.box(metal, ink, u - s * 0.39, dining + 1.4, v + offset, 0.04, 0.72, 0.04)
    }
    if (lower) block(u + s * (s > 0 ? 2.35 : 0.8), z - 17, s > 0 ? 5.95 : 2.82, 26.17)
  }
  if (lower) {
    marker(x, z - 17, 15.8, 26, stampCourt)
    // Pairs facing the corridor on the 2012 ground plan, at the two
    // retail units marked on the 2026 map. Keep the doors closed.
    const line = z + 4.2
    for (const [u, width] of [
      [-42.9, 4.42],
      [-38.65, 3.95],
      [-34.62, 3.81],
    ]) {
      b.box(metal, ink, u, 1.194, line + 0.146, width, 2.385, 0.067)
      for (const sign of [-1, 1]) {
        for (const j of [0, 1]) {
          const span = j === 0 ? 0.912 : width / 2 - 0.954
          const pane = u + sign * (j === 0 ? 0.465 : 0.94 + span / 2)
          b.box(metal, 0x414343, pane, 1.2, line + 0.19, span - 0.044, 2.27, 0.028)
          b.face(glass, white, [
            [pane - span / 2, 0.13, line + 0.219],
            [pane + span / 2, 0.13, line + 0.219],
            [pane + span / 2, 2.33, line + 0.219],
            [pane - span / 2, 2.33, line + 0.219],
          ])
          b.box(metal, 0xb4aea3, pane, 0.09, line + 0.197, span, 0.18, 0.066)
        }
        b.box(metal, 0xb4aea3, u + sign * 0.11, 1.13, line + 0.263, 0.033, 0.47, 0.046)
      }
      b.box(metal, 0x433d39, u, 2.44, line + 0.2, width, 0.135, 0.19)
      block(u, line + 0.15, width, 0.138)
    }
    for (const u of [-5.1, -12.4, -19.7, -27, -32.55, -36.6, -40.67, -45.08]) {
      b.box(plain, 0xe7e3de, u, h / 2, line + 0.21, 0.4, h, 0.5)
      block(u, line + 0.21, 0.4, 0.5)
    }
    return { slab, edge, clock, lighting }
  }

  // Gallery 1220 faces the balcony through a white mullioned partition.
  const gallery = galleryGate(stairX, z)
  const { wall, north, south, entrance } = gallery
  const center = (north + south) / 2
  const leaves = new Masonry()
  for (const side of [-1, 1]) {
    const v = entrance + side * 0.5625
    leaves.box(glass, white, wall, 1.18, v, 0.023, 2.3, 1.11)
    for (const y of [0.09, 0.81, 1.6, 2.32]) leaves.box(plain, white, wall, y, v, 0.091, 0.082, 1.125)
    for (const sign of [-1, 1]) leaves.box(plain, white, wall, 1.18, v + sign * 0.52, 0.093, 2.36, 0.081)
    leaves.box(metal, ink, wall - 0.081, 1.12, entrance + side * 0.121, 0.05, 0.4, 0.035)
  }
  marker(x + 10.8, center, 6.1, south - north - 0.35, stampGallery)
  marker(x + 7.5, z + 6.65, 6, 4.8, stampDesk)
  closed(x + 10.85, north, 6.3, 0.2)
  closed(x + 10.85, south, 6.3, 0.2)
  b.box(wood, 0xa47752, x + 10.83, 0.008, center, 6.21, 0.016, south - north - 0.21, 2.9)
  for (const [start, end] of [
    [north, entrance - 1.125],
    [entrance + 1.125, south],
  ]) {
    const v = (start + end) / 2,
      d = end - start
    block(wall, v, 0.105, d)
    b.box(glass, white, wall, 1.51, v, 0.017, 2.94, d)
    const count = Math.ceil(d / 0.88)
    for (let i = 0; i <= count; i++)
      b.box(plain, white, wall, h / 2, start + (i * d) / count, 0.113, h, 0.061)
    for (const y of [0.09, 0.81, 1.6, 2.39, 2.98]) b.box(plain, white, wall, y, v, 0.12, 0.068, d)
  }
  b.box(plain, white, wall, 3.11, center, 0.18, 0.29, south - north + 0.07)
  b.box(plain, white, wall, 2.69, entrance, 0.18, 0.66, 2.25)
  // Permanent track and pale piers only. Exhibitions change by date.
  for (let i = 0; i < 8; i++) {
    const v = north + 1.9 + i * 3.1
    b.box(metal, white, x + 12.49, 3.11, v, 0.17, 0.23, 0.18)
    b.box(lamp, white, x + 12.49, 2.99, v, 0.13, 0.015, 0.14)
    if (i % 2 === 0) closed(x + 10.55, v, 0.5, 0.51)
  }
  b.box(metal, white, x + 12.49, 3.22, center, 0.083, 0.067, 24)
  fit.welcome(x + 7.5, z + 5.25, 4.5)
  fit.bench(x - 6.92, z + 8.56, 4)
  return { slab, edge, clock, lighting, gallery, leaves }
}
