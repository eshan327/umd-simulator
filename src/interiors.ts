import { theatre } from './interiorTheatre'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import { weather } from './conditions'
import type { Seat } from './world'
import { hallDetails } from './interiorFeatures'
import { furnishings } from './interiorFurniture'
import { interiorMaterials } from './interiorMaterials'
import { program, roomSpan } from './interiorProgram'

/** Row one is nearest the doors. Bank and seat numbers increase along the local X axis. */
export type IndoorSeat = Seat & {
  occupied?: boolean
  room?: string
  row?: number
  bank?: number
  seat?: number
  approach?: { x: number; z: number }[]
  aisleIndex?: number
  aisleEnd?: -1 | 1
}

export type IndoorTransition = {
  x: number
  z: number
  label: string
  kind: 'exit' | 'stairs' | 'lift'
  yaw?: number
}
type Rect = { x: number; z: number; w: number; d: number }
type Point = { x: number; z: number }
const ink = 0x253039,
  ivory = 0xf3ecdd
const inside = (q: Rect, x: number, z: number, r = 0) =>
  Math.abs(q.x - x) < q.w * 0.5 + r && Math.abs(q.z - z) < q.d * 0.5 + r
// These original local-coordinate rooms represent public destinations. Keep their geometry,
// collision data and graphics resources together and release them on a floor change.
export function createInterior(building: CampusBuilding, floor: string) {
  const scene = new T.Scene()
  const layout = program(building, floor)
  const { theme, entry, index, seed, loft, columns, roomWidth, depth, ceiling: h, rooms, name } = layout
  const { twinWings, court, elbow } = layout
  const { halls } = layout
  const auditorium = halls?.hub
  const link = floor === '1' && (building.code === 'TLF' || building.code === 'KEY')
  const library = building.code === 'MCK',
    admin = building.kind === 'admin'
  const terrace = library && floor === '2',
    below = floor === 'B'
  const { modern, wood: timber } = theme
  const polished = building.code === 'ADM' || building.code === 'KEY'
  const commons = building.code === 'ESJ'
  const walls = polished ? 0xe9dfd1 : commons ? 0xf7f5ee : library ? 0xece9db : 0xe8e6de
  const casing = polished ? 0x6d4936 : commons ? 0x444a4c : library ? 0x6d716a : modern ? 0x586065 : 0x978e7f
  // Representative finishes by wing. These values are deliberately independent
  // of the room names and the floor's furniture random seed.
  const finishes: Record<string, [number, number, number]> = {
    // hallway tile, joint spacing in metres, fixture temperature tint
    MCK: [0xcac6ba, 0.61, 0xfff4e1],
    ADM: [0xc6b9a3, 0.91, 0xffeedb],
    JMZ: [0xbeb3a5, 0.305, 0xfff5e4],
    HJP: [0xb4b6b3, 0.76, 0xeff6ff],
    ESJ: [0xb4b4b0, 1.22, 0xf2faff],
    SYM: [0xa8aa99, 0.305, 0xfff4dd],
    CHC: [0xabb1b5, 0.61, 0xf2f8ff],
    KEY: [0xb8aa97, 0.76, 0xfff0dd],
    WDS: [0xb7a791, 0.305, 0xfff1de],
    MMH: [0xb5afa8, 0.46, 0xfff4df],
    TYD: [0xacb0ab, 0.61, 0xf9f9f0],
    LEE: [0xaaa9a5, 0.61, 0xf6fbff],
    MIT: [0xc3bdb2, 0.46, 0xfff9e8],
    TLF: [0xb7ab9f, 0.305, 0xfff1d8],
    SKN: [0xb6b8aa, 0.305, 0xfff7ed],
  }
  const [floorTone, joint, bulb] = finishes[building.code]
  const aisle = auditorium
    ? roomSpan(auditorium, depth) / 2
    : loft
      ? 4.56
      : library
        ? 6.26
        : modern
          ? 5.91
          : 5.44
  const cross = loft ? 2.61 : library ? 3.64 : 3.12
  const W = aisle + columns * roomWidth + (twinWings ? 3.22 : 0),
    D = cross + depth
  const stackFloor = library && ['3', '5', '6', '7'].includes(floor)
  const openStudy = library && floor !== '2'
  // A short connecting hall links two full-length teaching wings at Jiménez.
  const bridge = twinWings && !court ? cross + 6.16 : D,
    rear = twinWings ? -cross : -D
  const flank = twinWings ? 3.22 : 0
  const openEntry = terrace || entry || loft || (commons && floor === 'G')
  const pier = 1.84
  const sill = below ? h - 1.345 : index === 0 && !entry ? 1.07 : 0.71
  const b = new Masonry()
  const m = interiorMaterials(
    b,
    theme,
    W,
    D,
    h,
    index,
    aisle,
    cross,
    building.yaw,
    bridge,
    openEntry ? 0 : aisle - pier,
    !link && !auditorium && !twinWings,
    sill,
  )
  const { plain, wood, tile, rug, metal, glass, sign, shadow, lamp } = m
  const obstacles: Rect[] = [],
    seats: IndoorSeat[] = [],
    markers: (Rect & { label: string })[] = []
  const block = (x: number, z: number, w: number, d: number) => obstacles.push({ x, z, w, d })
  const marker = (x: number, z: number, w: number, d: number, label: string) =>
    markers.push({ x, z, w, d, label })
  const fit = furnishings(b, m, theme, block, seats, seed + index * 17, h)
  const point = (x: number, z: number) => ({ x, z })
  const transitions: IndoorTransition[] = []
  const lobby = entry ? building.name : floor === 'Loft' ? name : 'Floor ' + floor
  const spawn = {
    x: 0,
    z: bridge - 3.16,
    yaw: 0,
    pitch: twinWings || loft || D < 12.01 ? -0.01 : -0.08,
  }

  // Different floor finishes distinguish each wing from the shared circulation route.
  const slab = (x: number, z: number, w: number, d: number) => {
    b.box(tile, floorTone, x, -0.13, z, w, 0.26, d, joint * 4)
    b.box(m.ceiling, 0xebe9e4, x, h + 0.09, z, w, 0.18, d, 2.44)
  }
  // Tile each wing separately. Sloped rooms provide their own mesh from the
  // entrance threshold down to the stage, with no flat surface through the seating.
  const centerBack = auditorium ? -cross : rear
  slab(0, (centerBack + bridge) / 2, 2 * aisle, bridge - centerBack)
  for (const s of [-1, 1]) {
    const attached = s === -1 ? halls?.west : halls?.east
    const start = elbow && s === 1 ? -cross : -D,
      end = attached ? cross : D
    slab((s * (aisle + W)) / 2, (start + end) / 2, W - aisle, end - start)
    if (attached && flank) slab(s * (aisle + flank / 2), (cross + D) / 2, flank, depth)
  }
  // Prefabricated window bays allow long views across the tree line from each wing.
  function windowRun(x: number, z: number, length: number, angle: number) {
    const wall = new Masonry(),
      n = m.bays(length, x === 0 || z === 0)
    const head = h - 0.445,
      winH = head - sill
    for (let i = 0; i < n; i++) {
      const gap = length / n,
        center = -length / 2 + (i + 0.5) * gap
      const edge = gap * (modern ? 0.12 : 0.28),
        width = gap - edge
      const trim = modern ? ink : ivory
      wall.box(plain, ivory, center, sill / 2, 0, gap, sill, 0.22)
      wall.box(plain, ivory, center, (h + head) / 2, 0, gap, h - head, 0.22)
      for (const t of [-1, 1]) {
        wall.box(
          plain,
          ivory,
          center + t * (width * 0.5 + edge * 0.25),
          sill + winH / 2,
          0,
          edge * 0.5,
          winH,
          0.219,
        )
        wall.box(metal, trim, center + t * width * 0.5, sill + winH / 2, 0.038, 0.079, winH, 0.153)
      }
      m.windowPane(
        x + center * Math.cos(angle),
        (sill + head) / 2,
        z - center * Math.sin(angle),
        width,
        winH,
        angle,
      )
      // Recessed stop beads and the underside of the lintel show at grazing angles.
      for (const y of [sill, head]) wall.box(metal, trim, center, y, 0.028, width, 0.072, 0.144)
      wall.box(plain, modern ? 0xd0cfc8 : 0xe2dbca, center, sill, 0.061, width + 0.22, 0.074, 0.35)
      wall.box(plain, modern ? 0x817f7b : 0xb7a996, center, sill - 0.059, 0.116, width + 0.129, 0.053, 0.071)
      wall.box(metal, trim, center, sill + winH * 0.5, 0.032, 0.058, winH, 0.113)
      if (!below) wall.box(metal, trim, center, head - 0.56, 0.02, width, 0.062, 0.106)
      if (!modern && !below) {
        const bars = winH < 2.25 ? 1 : 2
        for (let k = 1; k <= bars; k++)
          wall.box(metal, trim, center, sill + ((winH - 0.56) * k) / (bars + 1), 0.016, width, 0.036, 0.067)
        for (const side of [-1, 1])
          wall.box(metal, trim, center + side * width * 0.25, sill + winH * 0.5, 0.01, 0.038, winH, 0.068)
      }
      if (!below && i % 3 === (index + seed) % 3) {
        const cloth = 0.14 + 0.106 * (1 + Math.sin(center * 2.35 + index))
        wall.box(rug, 0xe3dfcf, center, head - cloth / 2, 0.118, width, cloth, 0.033)
        wall.box(metal, 0x98958b, center, head - cloth, 0.129, width, 0.021, 0.039)
      }
      wall.box(plain, ink, center, 0.079, 0.115, gap, 0.16, 0.035)
    }
    b.append(wall, x, 0, z, angle)
  }
  // Terminate each run on a partition line. Otherwise some room dividers
  // would butt into the middle of a pane, particularly at the cross hall.
  for (const side of [-1, 1]) {
    const wing = side < 0 ? halls?.west : halls?.east
    const angle = (-side * Math.PI) / 2
    windowRun(side * W, 0, 2 * cross, angle)
    if (!wing) windowRun(side * W, (D + cross) / 2, depth, angle)
    if (elbow && side === 1) {
      windowRun(aisle, -(D + cross) / 2, depth, angle)
      windowRun((W + aisle) / 2, -cross, W - aisle, 0)
    } else windowRun(side * W, -(D + cross) / 2, depth, angle)
    for (const end of [-1, 1]) {
      if (elbow && side === 1 && end < 0) continue
      const yaw = end > 0 ? Math.PI : 0
      if (flank) windowRun(side * (aisle + flank / 2), end * D, flank, yaw)
      // Lecture walls enclose their own wing. Avoid extra window openings
      // behind a teaching wall or an opaque acoustic panel.
      if (end > 0 && wing) continue
      for (let col = 0; col < columns; col++) {
        const center = side * (aisle + flank + (col + 0.5) * roomWidth)
        windowRun(center, end * D, roomWidth, yaw)
      }
    }
  }
  // A window at the landing identifies floors with no exterior doorway.
  // Keep solid returns directly behind the lift and stair enclosures.
  if (!openEntry) {
    windowRun(0, bridge, 2 * (aisle - pier), Math.PI)
    for (const side of [-1, 1]) {
      const x = side * (aisle - pier / 2)
      b.box(plain, walls, x, h / 2, bridge, pier, h, 0.22)
      b.box(plain, ink, x, 0.079, bridge - 0.115, pier, 0.16, 0.035)
    }
  } else {
    for (const s of [-1, 1]) {
      b.box(plain, walls, s * (aisle + 1.72) * 0.5, 1.432, bridge, aisle - 1.72, 2.86, 0.26)
      b.box(plain, ivory, s * 1.685, 1.44, bridge, 0.278, 2.88, 0.278)
      b.box(metal, ink, s * (aisle + 1.72) * 0.5, 0.087, bridge - 0.132, aisle - 1.72, 0.174, 0.023)
      b.box(metal, ink, s * 1.52, 1.451, bridge, 0.083, 2.9, 0.127)
    }
    b.box(plain, ivory, 0, (h + 2.91) * 0.5, bridge, aisle * 2, h - 2.91, 0.29)
    b.box(metal, ink, 0, 2.905, bridge, aisle * 2, 0.111, 0.32)
  }
  const exitLabel = entry ? 'Exit to McKeldin Mall' : 'Return to McKeldin Mall'
  if (openEntry && !terrace) {
    b.box(plain, ivory, 0, 2.684, bridge - 0.152, 0.363, 0.183, 0.078)
    sign('EXIT', 0, 2.684, bridge - 0.196, 0.337, 0.158, Math.PI)
  }
  transitions.push({ kind: 'exit', x: 0, z: bridge - 0.729, label: exitLabel, yaw: Math.PI })
  if (openEntry && !terrace) {
    const w = commons ? 3.09 : library ? 2.76 : 2.2 + (seed % 4) * 0.19,
      d = commons ? 1.83 : 0.88 + (seed % 3) * 0.18
    b.box(plain, 0x292a28, 0, 0.004, bridge - d / 2 - 0.064, w + 0.036, 0.008, d + 0.036)
    b.box(rug, modern ? 0x484f50 : 0x514d47, 0, 0.011, bridge - d / 2 - 0.064, w, 0.007, d)
    for (let j = 0; j < d - 0.048; j += 0.038)
      b.box(rug, 0x434545, 0, 0.016, bridge - 0.089 - j, w - 0.033, 0.003, 0.011)
  }
  if (terrace) {
    b.box(tile, 0xd1cbbd, 0, -0.155, bridge + 2.127, 10.43, 0.31, 4.49)
    for (const x of [-4.69, -3.4, -1.59, 1.59, 3.4, 4.69]) {
      b.rod(plain, ivory, [x, 0, bridge + 3.99], [x, h + 0.37, bridge + 3.99], 0.314, 18)
      b.box(plain, ivory, x, 0.138, bridge + 3.99, 0.84, 0.278, 0.84)
      block(x, bridge + 3.99, 0.85, 0.85)
    }
    b.box(plain, ivory, 0, h + 0.2, bridge + 2.2, 10.613, 0.4, 4.64)
    for (let i = -27; i <= 27; i++) b.box(metal, ink, i * 0.18, 0.564, bridge + 4.15, 0.031, 1.12, 0.04)
    for (const y of [0.18, 1.11]) b.box(metal, ink, 0, y, bridge + 4.15, 10.14, 0.069, 0.08)
    for (const a of [-1, 1]) {
      b.box(plain, ivory, a * 5, 0.482, bridge + 2.08, 0.261, 0.964, 4.17)
      b.box(plain, ivory, a * 3.28, 0.83, bridge + 0.277, 3.46, 1.66, 0.181)
    }
    marker(0, bridge + 2.2, 11, 4.4, 'Covered portico')
  }

  // Stair landing and lift flank the incoming visitor. The floor switch takes place
  // at a walkable interaction point and leaves the connecting halls unobstructed.
  const zCore = bridge - 2.573,
    stairStart = -aisle + 1.75
  if (!loft) {
    for (const a of [-1, 1]) {
      const edge = (aisle - 1.82) * a
      for (const dz of [-1.48, 1.48]) {
        b.box(plain, ivory, a * (aisle - 0.917), h * 0.5, zCore + dz, 1.81, h, 0.142)
        block(a * (aisle - 0.917), zCore + dz, 1.81, 0.144)
      }
      // The finish overlaps the stencil by a few millimetres. At a glancing
      // angle there must be no line of sight into the neighbouring wing.
      const head = Math.min(h - 0.82, 2.39),
        half = a === 1 ? 1.226 : 1.396
      b.box(plain, walls, a * (aisle - 0.917), (head + h) / 2, zCore, 1.811, h - head, 2.88)
      for (const s of [-1, 1]) {
        const strip = 1.45 - half
        b.box(metal, ink, edge + a * 0.068, head * 0.5, zCore + s * (half + strip * 0.5), 0.167, head, strip)
      }
      b.box(metal, ink, edge + a * 0.068, head + 0.025, zCore, 0.167, 0.056, 2.87)
      if (a === 1) {
        block(edge + 0.8, zCore, 1.849, 2.88)
        transitions.push({ kind: 'lift', label: 'Elevator', x: edge - 0.923, z: zCore, yaw: 0.606 })
      } else {
        for (const dz of [-1.187, 1.187]) block(stairStart - 0.822, zCore + dz, 2.02, 0.087)
        transitions.push({
          kind: 'stairs',
          label: 'Stairs',
          x: stairStart - 0.396,
          z: zCore,
          yaw: -0.663,
        })
      }
    }
  }

  if (twinWings) {
    windowRun(0, rear, 2 * aisle, 0)
    block(0, rear, 0.1 + 2 * aisle, 0.21)
    for (const s of [-1, 1]) {
      if (!court) windowRun(s * aisle, (D + bridge) / 2, D - bridge, (s * Math.PI) / 2)
      windowRun(s * aisle, (-D + rear) / 2, D + rear, (s * Math.PI) / 2)
      if (!court) block(s * aisle, (D + bridge) / 2, 0.18, D - bridge)
      block(s * aisle, (-D + rear) / 2, 0.18, D + rear)
      block(s * aisle, (bridge + cross) / 2, 0.18, bridge - cross)
      b.box(plain, walls, s * aisle, h / 2, (bridge + cross) / 2, 0.255, h, bridge - cross)
      // Tree crowns are visible across both open courts on the upper levels.
      if (court && s > 0) continue
      const level = -0.248 - index * 3.71
      const z = s < 0 ? (rear - D) / 2 : (D + bridge) / 2
      b.box(plain, 0x768945, 0, level - 0.15, z, 2 * aisle, 0.3, s < 0 ? D + rear : D - bridge)
      // A sheltered brick return and landscaped beds anchor the courtyard
      // view between wings. Foliage stays below the upper study windows.
      const wallZ = s * D
      b.box(plain, 0x8a604f, 0, level + 0.741, wallZ, 2 * aisle, 1.48, 0.234)
      b.box(plain, 0xbbb5a6, 0, level + 1.486, wallZ, 2 * aisle, 0.09, 0.353)
      b.box(tile, 0xc3b9ac, 0, level + 0.014, z, 1.841, 0.025, s < 0 ? D + rear : D - bridge)
      for (const j of [-1, 1]) {
        const u = j * (aisle - 0.865)
        b.box(plain, 0x866053, u, level + 0.217, z, 1.572, 0.461, (s < 0 ? D + rear : D - bridge) - 0.23)
        for (let k = 0; k < 34; k++) {
          const p = u + 0.304 * Math.sin(k * 4.9),
            q = z + ((k + 0.5) / 34 - 0.5) * ((s < 0 ? D + rear : D - bridge) - 0.99)
          b.geometry(
            plain,
            [0x596b43, 0x475834, 0x63713c][k % 3],
            new T.IcosahedronGeometry(0.393 + 0.137 * Math.cos(k * 0.91))
              .scale(1, 1.34, 1.12)
              .translate(p, level + 0.728, q),
          )
        }
      }
    }
  }
  function partition(
    x: number,
    z: number,
    length: number,
    angle: number,
    door: boolean,
    glazed: boolean,
    title: string,
  ) {
    const a = new Masonry(),
      opening = door ? (glazed ? 3.45 : 2.79) : 0
    const side = (length - opening) * 0.5
    const lintel = Math.min(h - 0.22, 2.75)
    function wall(u: number, w: number) {
      if (glazed && w > 1.26) {
        a.box(plain, ivory, u, 0.392, 0, w, 0.784, 0.179)
        a.face(glass, 0xffffff, [
          [u - w * 0.5, 0.79, 0],
          [u + w * 0.5, 0.79, 0],
          [u + w * 0.5, lintel, 0],
          [u - w * 0.5, lintel, 0],
        ])
        for (const p of [-0.5, 0, 0.5]) a.box(metal, ink, u + p * w, lintel / 2, 0, 0.063, lintel, 0.171)
        a.box(metal, ink, u, 0.832, 0, w, 0.12, 0.177)
      } else {
        a.box(plain, walls, u, lintel / 2, 0, w, lintel, 0.18)
        if (polished) {
          a.box(wood, 0x6b4836, u, 0.416, 0.097, w, 0.832, 0.029)
          a.box(wood, 0x80573e, u, 0.879, 0.099, w, 0.051, 0.064)
        }
        if (w > 2.65 && Math.sin(u + x * 4.15 + z * 1.238) > 0.41) {
          const frame = modern ? ink : timber
          a.box(wood, frame, u, 1.943, 0.126, 1.285, 1.335, 0.066)
          a.box(plain, 0xe1d7c4, u, 1.943, 0.177, 1.182, 1.233, 0.03)
          m.art(a, u, 1.943, 0.202, 1.022, 1.083)
        }
      }
      a.box(metal, ink, u, 0.062, 0.1, w, 0.125, 0.037)
      block(
        x + Math.cos(angle) * u,
        z - Math.sin(angle) * u,
        Math.abs(Math.cos(angle)) > 0.5 ? w : 0.214,
        Math.abs(Math.cos(angle)) > 0.5 ? 0.214 : w,
      )
    }
    for (const k of [-1, 1]) {
      wall((length - side) * 0.5 * k, side)
      if (door) a.box(plain, casing, k * opening * 0.5, lintel / 2, 0, 0.177, lintel, 0.33)
    }
    a.box(plain, walls, 0, (h + lintel) / 2, 0, length, h - lintel, 0.2)
    a.box(plain, casing, 0, lintel - 0.053, 0.032, length, 0.126, 0.26)
    // Restrict identification to numbered rooms. Keep the small latch-side
    // plate and tactile strip below eye level.
    const number = title.match(/^B?\d{4}\b/)?.[0]
    if (door && number) {
      const u = opening * 0.5 + 0.259
      a.box(metal, ink, u, 1.415, 0.133, 0.217, 0.177, 0.073)
      sign(
        number,
        x + u * Math.cos(angle) + 0.172 * Math.sin(angle),
        1.433,
        z - u * Math.sin(angle) + 0.172 * Math.cos(angle),
        0.195,
        0.098,
        angle,
      )
      for (let k = 0; k < 8; k++)
        a.box(metal, ivory, u - 0.058 + 0.013 * k, 1.361, 0.171, 0.004, 0.005, 0.004)
    }
    b.append(a, x, 0, z, angle)
  }
  const stages: ReturnType<typeof theatre>[] = []
  let roomIndex = 0
  for (let j = 0; j < columns; j++) {
    for (const s of [1, -1])
      for (const k of [-1, 1]) {
        if (elbow && s < 0 && k > 0) continue
        const hall = k === -1 ? halls?.west : halls?.east
        if (hall && s === 1) {
          if (j === 0) {
            const w = roomSpan(hall, depth),
              x = k * (aisle + flank + w / 2)
            // The two ESJ halls have distinct floor areas and a shared corridor.
            // Close off the residual wall bay beyond the narrower room.
            const remaining = roomWidth * columns - w
            if (remaining > 0.01) {
              const u = k * (W - remaining * 0.5)
              slab(u, cross + depth * 0.5, remaining, depth)
              b.box(plain, ivory, u, h * 0.5, cross, remaining, h, 0.218)
              b.box(plain, ivory, u, h * 0.5, D, remaining, h, 0.218)
              b.box(plain, ivory, k * W, h * 0.5, (D + cross) * 0.5, 0.218, h, depth)
              block(u, cross + depth * 0.5, remaining, depth)
            }
            stages.push(theatre(scene, b, m, seats, block, x, cross, w, depth, h, hall, building.code))
            const title = rooms[roomIndex++].title
            marker(x, cross + depth / 2, w, depth, title)
            partition(
              x,
              cross,
              w,
              Math.PI,
              true,
              false,
              hall.number + (title === hall.number ? '' : '   ·   ' + title),
            )
          }
          continue
        }
        const nr = roomIndex++,
          room = rooms[nr % rooms.length]
        const x = k * (aisle + flank + roomWidth * (j + 0.5)),
          z = s * (cross + depth * 0.5)
        const glazed = modern || ['lounge', 'portico', 'cafe', 'computer'].includes(room.style)
        marker(x, z, roomWidth, depth, room.title)
        const open =
          openStudy && (s < 0 || room.style === 'stack' || (floor === '4' && room.style === 'reading'))
        if (!open) partition(x, s * cross, roomWidth, s === 1 ? Math.PI : 0, true, glazed, room.title)
        if (j === 0 && !open) {
          const sideDoor = !(auditorium && s < 0) && room.style !== 'fan' && (s !== 1 || depth >= 11.4)
          partition(
            k * (aisle + flank),
            z,
            depth,
            (-k * Math.PI) / 2,
            sideDoor,
            glazed && (s === -1 || room.style === 'cafe' || modern),
            room.title,
          )
        } else if (j > 0 && !open)
          partition(k * (aisle + flank + roomWidth * j), z, depth, (-k * Math.PI) / 2, false, false, '')
        b.box(
          room.style === 'cafe' ? tile : rug,
          room.style === 'cafe' ? 0xb6a994 : modern ? 0x7a7974 : 0x838984,
          x,
          0.002,
          z,
          roomWidth - 0.15,
          0.008,
          depth - 0.13,
          2.17,
        )
        fit.decorate(room, x, s, roomWidth, depth, cross)
      }
  }
  // The cross gallery stays clear on both sides of the central island.
  const deskWidth = loft ? 2.82 : 4.31
  if (library && entry) {
    // The public floor guide puts popular books and seating on the entrance
    // axis, with the desk to one side. Keep the central line of travel open.
    fit.welcome(-4.281, -0.42, 2.993)
    marker(-4.281, -0.42, 3.25, 2.86, 'Library Services Desk')
    marker(0, cross + 2.43, 7.92, 6.94, 'Popular reading')
    for (const s of [-1, 1]) {
      fit.books(s * 1.762, -0.42, 1.732, true)
      fit.chair(s * 1.366, 3.281 + s * 0.124, -1, true)
      fit.chair(s * 2.574, 3.281, -1, true)
      fit.chair(s * 1.366, 5.928, 1, true)
      fit.chair(s * 2.574, 5.928 - s * 0.14, 1, true)
      const x = s * 2.025
      b.rod(wood, 0xa97552, [x, 0.413, 4.593], [x, 0.472, 4.593], 0.541, 28)
      b.rod(metal, ink, [x, 0.014, 4.593], [x, 0.424, 4.593], 0.078, 8)
      b.rod(metal, ink, [x, 0.003, 4.593], [x, 0.029, 4.593], 0.314, 14)
      block(x, 4.593, 1.086, 1.086)
      shadow(x, 4.593, 1.292, 1.292)
      for (let k = 0; k < 3; k++)
        b.box(
          wood,
          [0x26725a, 0x94513c, 0x374965][k],
          x + 0.008 * k,
          0.495 + k * 0.036,
          4.586,
          0.204,
          0.036,
          0.305,
        )
    }
    fit.plant(3.641, -0.48, 1.494)
  } else if ((admin && entry) || (library && floor === '2')) fit.welcome(0, -0.42, deskWidth)
  else if (library) {
    fit.books(0, -0.42, deskWidth, true)
  }
  if (admin && entry) fit.plant(-(deskWidth * 0.5 + 0.625), -0.411, 1.277)
  if (openStudy) {
    windowRun(0, -D, 2 * aisle, 0)
    const count = Math.max(2, Math.floor((depth - 0.18) / 4.192))
    b.box(rug, 0x80857d, 0, 0.002, -cross - depth * 0.5, 2 * aisle - 0.154, 0.008, depth - 0.13, 2.17)
    for (const k of [-1, 1]) {
      const x = k * 3.11
      for (let j = 0; j < count; j++) {
        const z = -cross - (depth * (j + 0.5)) / count
        fit.table(x, z, 'light')
        fit.pendant(x, z, Math.max(2.42, h - 0.994))
      }
      if (stackFloor) {
        // Double-sided ranges line the entrance onto each stacks floor.
        for (let j = 0; j < Math.floor((depth - 5.74) / 2.21); j++)
          fit.books(k * 3.845, cross + 1.48 + j * 2.21, 3.63)
      }
      fit.plant(k * (aisle - 0.86), -D + 0.92, 1.29)
    }
    const caption = stackFloor ? 'Quiet study' : floor === '4' ? 'Reading Room' : 'Open study'
    marker(0, -cross - depth / 2, 2 * aisle, depth, caption)
  } else if (auditorium) {
    stages.push(
      theatre(scene, b, m, seats, block, 0, cross, 2 * aisle, depth, h, auditorium, building.code, -1),
    )
    marker(0, -cross - depth / 2, 2 * aisle, depth, auditorium.number + ' · Lecture hall')
    partition(0, -cross, 2 * aisle, 0, true, false, auditorium.number + '   ·   Lecture hall')
  } else if (link) {
    const target = building.code === 'TLF' ? 'Francis Scott Key Hall' : 'Taliaferro Hall'
    b.box(wood, timber, 0, (h + 2.452) / 2, -D, 2 * aisle, h - 2.452, 0.259)
    b.box(plain, ink, 0, 2.684, -D + 0.155, 3.521, 0.592, 0.153)
    for (const side of [-1, 1]) {
      b.box(wood, timber, (side * (aisle + 1.5)) / 2, 1.227, -D, aisle - 1.5, 2.454, 0.259)
      b.box(plain, ink, side * 1.577, 1.227, -D + 0.155, 0.313, 2.454, 0.153)
      b.box(plain, ivory, side * 1.76, 1.526, -D + 0.235, 0.127, 3.051, 0.209)
      fit.plant(side * 2.593, -D + 0.714, 1.517)
    }
    marker(0, -D + 1.44, 4, 3, 'Connector to ' + target)
  } else if (!twinWings) {
    // Let daylight define the end of the gallery.
    windowRun(0, -D, 2 * aisle, 0)
    for (const s of [-1, 1]) {
      fit.plant(s * (aisle - 0.91), -D + 1.024, 1.32)
      fit.chair(s * 1.614, -D + 2.54, -1, true)
      if (D > 13) {
        fit.chair(s * (aisle - 1.43), -cross - 1.41, 1, true)
        fit.chair(s * (aisle - 1.43), cross + 1.39, -1, true)
      }
    }
  }
  if (library && entry) {
    fit.books(-3.338, D - 6.128, 2.473, true)
    fit.books(3.411, D - 5.389, 1.664, true)
  } else if (library && floor === '2') {
    fit.table(-3.697, D - 6.592, 'computer')
  }
  if (!twinWings && !auditorium) marker(0, -D + 2.26, 2 * aisle, 4.42, 'Lounge')
  marker(0, -0.523, 2 * aisle, 3.09, name)

  // Edge courses stop at each cross corridor. Their small height offsets
  // avoid depth fighting with the ground and the ribs of the entrance mat.
  const vintage = ['WDS', 'TLF', 'SYM', 'MMH', 'JMZ', 'SKN'].includes(building.code)
  if (polished || vintage) {
    const offset = polished ? 0.51 : 0.31
    for (const sign of [-1, 1]) {
      const u = sign * (aisle - offset)
      for (const [start, end] of [
        [rear + 0.19, -cross],
        [cross, bridge - 4.18],
      ]) {
        if (end <= start) continue
        const center = (start + end) * 0.5,
          length = end - start
        b.box(
          tile,
          polished ? 0x877565 : 0x86837a,
          u,
          0.0006,
          center,
          polished ? 0.152 : 0.08,
          0.001,
          length,
          joint * 4,
        )
        if (polished) b.box(metal, 0xad956f, u - sign * 0.14, 0.001, center, 0.019, 0.002, length)
      }
    }
  }
  const slot = ['HJP', 'CHC', 'LEE'].includes(building.code)
  if (entry && (polished || slot || building.code === 'TLF')) {
    // Recessed lights over the cross hall and shallow beams between structural bays.
    for (const sign of [-1, 1]) {
      const z = sign * (cross - 0.44)
      b.box(plain, walls, 0, h - 0.137, z, 2 * aisle - 0.36, 0.27, 0.443)
      b.box(plain, polished ? 0xe3d8bd : 0xd3d4d0, 0, h - 0.269, z, 2 * aisle - 0.36, 0.04, 0.517)
      for (let n = -2; n <= 2; n++) {
        const x = n * 1.68
        b.rod(metal, 0x565752, [x, h - 0.293, z], [x, h - 0.285, z], 0.103, 16)
        b.rod(lamp, bulb, [x, h - 0.294, z], [x, h - 0.293, z], 0.078, 16)
      }
    }
  }
  // Fixture sizes follow the proportion of the acoustic panels.
  for (let x = 0; x <= W - 0.32; x += 3.66)
    for (let z = 0; z < D - 0.2; z += 3.66) {
      for (const i of x === 0 ? [1] : [-1, 1])
        for (const j of z === 0 ? [1] : [-1, 1]) {
          const u = x * i,
            v = z * j
          if (
            (v > cross && ((halls?.west && u < -aisle - flank) || (halls?.east && u > aisle + flank))) ||
            (auditorium && Math.abs(u) < aisle && v < -cross)
          )
            continue
          if (elbow && u > aisle && v < -cross) continue
          if (twinWings && Math.abs(u) < aisle && (v < rear || v > bridge)) continue
          const led = (commons || slot) && Math.abs(u) < aisle
          const panel = library || building.code === 'WDS' || building.code === 'JMZ'
          const w = led ? (slot ? 0.185 : 0.121) : panel ? 1.194 : 0.575,
            d = led ? (slot ? 1.82 : 2.88) : panel ? 0.563 : 1.191
          b.box(plain, 0xb4b4ad, u, h - 0.016, v, w, 0.036, d)
          if (vintage && !panel) {
            b.box(metal, 0xb7b9b5, u, h - 0.057, v, w, 0.076, d)
            for (const side of [-1, 1])
              b.box(lamp, bulb, u + side * 0.124, h - 0.102, v, 0.161, 0.017, d - 0.094)
          } else {
            b.box(lamp, bulb, u, h - 0.038, v, w - 0.051, 0.018, d - 0.051)
            if (!led && building.code === 'TYD')
              b.box(metal, 0x9e9d96, u, h - 0.053, v, 0.042, 0.019, d - 0.042)
          }
          if (!led && Math.abs(u) > 1 && Math.abs(v) < bridge - 2) {
            b.box(plain, 0x888c88, u, h - 0.014, v + 1.243, 0.458, 0.029, 0.484)
            for (let j = -3; j <= 3; j++)
              b.box(plain, 0xc2c4bd, u, h - 0.032, v + 1.243 + j * 0.061, 0.437, 0.016, 0.047)
          }
        }
    }
  for (const s of [-1, 1]) {
    // A shallow concrete bulkhead and skirting around the structural piers.
    b.box(plain, walls, aisle * s, h - 0.155, (bridge + rear) / 2, 0.414, 0.31, bridge - rear)
    for (const side of [-1, 1]) {
      const x = (aisle - 0.39) * s,
        z = (cross - 0.435) * side
      if (commons) {
        b.rod(plain, 0xbab9b4, [x, 0, z], [x, h, z], 0.288, 18)
        b.rod(metal, 0x808580, [x, 0.002, z], [x, 0.137, z], 0.307, 18)
      } else {
        b.box(plain, walls, x, h * 0.5, z, 0.547, h, 0.547)
        b.box(plain, polished ? 0x675042 : 0x6a6b64, x, 0.071, z, 0.572, 0.142, 0.572)
        if (polished) b.box(wood, 0x755945, x, 0.444, z, 0.565, 0.637, 0.565)
      }
      block(x, z, 0.578, 0.578)
      shadow(x, z, 0.926, 0.907)
    }
  }
  hallDetails(b, m, fit, building, layout, aisle, cross, D)
  b.finish(scene, building.code + ' · ' + floor)
  const ambient = new T.HemisphereLight(0xfff6e8, 0xdad5c8, 1.48)
  const key = new T.DirectionalLight(0xffeed9, 1.36)
  key.position.set(-3, 8, 4)
  const bounce = new T.DirectionalLight(0xe2eaf0, 0.447)
  bounce.position.set(2, 2, -3)
  const glow = new T.PointLight(0xffdfa8, 15, 10, 2)
  glow.position.set(0, h - 0.711, 1.36)
  scene.add(ambient, key, bounce, glow)
  function blocked(x: number, z: number, r: number) {
    if (elbow && x > aisle - 0.13 - r && z < -cross + 0.13 + r) return true
    if (twinWings && Math.abs(x) < aisle + r && (z < rear + r || z > bridge - 0.17 - r)) return true
    if (terrace && z > D - 0.21 - r) {
      if (
        z > D + 4.079 - r ||
        Math.abs(x) > 4.824 - r ||
        (Math.abs(z - D) < 0.236 + r && Math.abs(x) > 1.44 - r)
      )
        return true
    } else if (Math.abs(x) > W - 0.156 - r || Math.abs(z) > D - 0.168 - r) return true
    for (const stage of stages) if (stage.blocked(x, z, r)) return true
    for (const item of obstacles) if (inside(item, x, z, r)) return true
    return false
  }
  function surface(x: number, z: number) {
    for (const { grade } of stages) {
      const y = grade(x, z)
      if (y !== undefined) return y
    }
    return fit.surface(x, z)
  }
  function zone(x: number, z: number) {
    if (!loft && Math.abs(z - zCore) < 1.46 && Math.abs(x) > aisle - 3.31 && Math.abs(x) < aisle + 0.11)
      return x < 0 ? 'Stair landing' : 'Elevator lobby'
    if (twinWings && Math.abs(x) > aisle && Math.abs(x) < aisle + flank)
      return x < 0 ? 'West wing' : 'East wing'
    for (const area of markers) if (inside(area, x, z)) return area.label
    return Math.abs(x) > aisle ? 'Cross hall' : lobby
  }
  // Each lane uses a collision-free corridor, including a straight path from the front doors.
  const lanes = [
    [point(0, bridge - 0.849), point(0, 1.822)],
    [point(-W + 1.091, 1.427), point(W - 1.091, 1.427)],
    [point(W - 1.131, -1.783), point(-W + 1.131, -1.783)],
    [point(-3.663, -D + 3.51), point(-3.663, 1.097)],
    [point(3.663, -D + 3.51), point(3.663, 1.097)],
  ]
  if (twinWings)
    for (const s of [-1, 1]) {
      const x = s * (aisle + flank / 2)
      lanes.push([point(x, -D + 1), point(x, D - 1)])
    }
  if (openStudy) lanes.push([point(0, -D + 1.432), point(0, -2.24)])
  const clearLane = (lane: Point[]) => {
    const [a, q] = lane,
      n = Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) * 4)
    for (let i = 0; i <= n; i++)
      if (blocked(a.x + ((q.x - a.x) * i) / n, a.z + ((q.z - a.z) * i) / n, 0.311)) return false
    return true
  }
  function update(_time: number, _camera: T.PerspectiveCamera) {
    for (const stage of stages) stage.update(_time)
    m.update()
    key.intensity = 0.47 + 0.64 * weather.day
    glow.intensity = 7 + 4 * weather.night
    ambient.intensity = 1.15 + 0.43 * weather.day
  }
  function dispose() {
    for (const item of scene.children)
      if (item instanceof T.Mesh) {
        if (item instanceof T.InstancedMesh) item.dispose()
        item.geometry.dispose()
      }
    m.dispose()
    scene.clear()
  }
  return {
    scene,
    windows: m.windows,
    markers,
    bridge,
    aisle,
    zCore,
    ceiling: h,
    width: 2 * W,
    depth: 2 * D,
    spawn,
    blocked,
    surface,
    seats: seats.filter((p) => !blocked(p.standX, p.standZ, p.room ? 0.26 : 0.3)),
    transitions,
    zone,
    slideRow: stages.find((room) => room.slideRow)?.slideRow,
    lanes: lanes.filter(clearLane),
    update,
    dispose,
  }
}
export type Interior = ReturnType<typeof createInterior>
