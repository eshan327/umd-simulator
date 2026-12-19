import { theatre } from './interiorTheatre'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import { weather } from './conditions'
import type { Seat } from './world'
import { hallDetails, porticoVista } from './interiorFeatures'
import { furnishings } from './interiorFurniture'
import { interiorMaterials } from './interiorMaterials'
import { program } from './interiorProgram'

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
  ivory = 0xf3ecdd,
  brass = 0xb2844a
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
  const { modern, color, wood: timber } = theme
  const aisle = auditorium
    ? building.code === 'SKN'
      ? 10.626
      : 9.51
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
  const b = new Masonry()
  const m = interiorMaterials(b, theme, W, D, h, index, aisle, cross, terrace)
  const { plain, wood, tile, rug, metal, glass, sign, shadow, lamp } = m
  const obstacles: Rect[] = [],
    seats: Seat[] = [],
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
    b.box(tile, modern ? 0xdedbd4 : 0xe3dacb, x, -0.13, z, w, 0.26, d, 3.84)
    b.box(plain, 0xe8e4dd, x, h + 0.09, z, w, 0.18, d)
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
  for (const s of [-1, 1]) {
    for (const x of [aisle - 0.6, aisle - 0.47]) {
      b.box(metal, brass, x * s, 0.002, (centerBack + bridge) / 2, 0.036, 0.004, bridge - centerBack - 0.11)
    }
    for (const a of [-1, 1])
      b.box(metal, brass, ((W + aisle) / 2) * a, 0.002, s * (cross - 0.48), W - aisle, 0.004, 0.053)
  }

  // Prefabricated window bays allow long views across the tree line from each wing.
  function windowRun(x: number, z: number, length: number, angle: number) {
    const wall = new Masonry(),
      n = Math.max(1, Math.round(length / (modern ? 4.14 : 3.34)))
    const sill = below ? h - 1.18 : index === 0 && !entry ? 1.07 : 0.71
    const head = h - 0.445,
      winH = head - sill
    for (let i = 0; i < n; i++) {
      const gap = length / n,
        center = -length / 2 + (i + 0.5) * gap
      const edge = gap * (modern ? 0.12 : 0.28),
        width = gap - edge
      const trim = modern ? ink : ivory
      wall.box(plain, ivory, center, sill / 2, 0, gap, sill, 0.22)
      wall.box(plain, ivory, center, h - 0.22, 0, gap, 0.45, 0.22)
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
      wall.box(wood, modern ? 0xb1a489 : timber, center, sill, 0.08, width + 0.36, 0.082, 0.433)
      wall.box(metal, trim, center, sill + winH * 0.5, 0.032, 0.058, winH, 0.113)
      wall.box(metal, trim, center, head - 0.56, 0.02, width, 0.062, 0.106)
      if (!modern) {
        wall.box(metal, trim, center, sill + 0.77, 0.016, width, 0.036, 0.067)
        wall.box(metal, trim, center, sill + 1.45, 0.016, width, 0.036, 0.067)
        for (const side of [-1, 1])
          wall.box(metal, trim, center + side * width * 0.25, sill + winH * 0.5, 0.01, 0.038, winH, 0.068)
      }
      if (i % 3 === (index + seed) % 3)
        wall.box(rug, 0xebe4d3, center, head - 0.168, 0.087, width, 0.336, 0.058)
      wall.box(plain, ink, center, 0.079, 0.115, gap, 0.16, 0.035)
    }
    b.append(wall, x, 0, z, angle)
  }
  for (const s of [-1, 1]) {
    if (elbow && s === 1) {
      windowRun(W, (D - cross) / 2, D + cross, -Math.PI / 2)
      windowRun(aisle, (-D - cross) / 2, D - cross, -Math.PI / 2)
      windowRun((W + aisle) / 2, -cross, W - aisle, 0)
    } else windowRun(s * W, 0, 2 * D, (-s * Math.PI) / 2)
    for (const t of [-1, 1])
      if (!(elbow && s < 0 && t > 0))
        windowRun(t * (W + aisle) * 0.5, s * D, W - aisle, s === 1 ? Math.PI : 0)
  }
  // The entrance and Mall-facing window wall are visible from the entire gallery.
  for (const s of [-1, 1]) {
    b.box(wood, timber, s * (aisle + 1.72) * 0.5, 1.432, bridge, aisle - 1.72, 2.86, 0.26)
    b.box(plain, ivory, s * 1.717, 1.44, bridge, 0.187, 2.88, 0.278)
    b.box(wood, ink, s * 2.98, 1.738, bridge - 0.141, 1.52, 1.52, 0.093)
    const key = loft ? 'Academy Loft' : building.name
    sign(s === 1 ? key : 'McKeldin Mall', s * 2.98, 1.76, bridge - 0.206, 1.45, 0.357, Math.PI, false)
  }
  b.box(plain, ivory, 0, (h + 2.91) * 0.5, bridge, aisle * 2, h - 2.91, 0.29)
  b.box(metal, ink, 0, 2.905, bridge, aisle * 2, 0.111, 0.32)
  for (const x of terrace ? [-1.52, 1.52] : [-1.52, -0.76, 0, 0.76, 1.52])
    b.box(metal, ink, x, 1.451, bridge, 0.083, 2.9, 0.127)
  if (!terrace) {
    b.box(glass, 0xffffff, 0, 1.398, bridge, 3.14, 2.797, 0.022)
    for (const s of [-1, 1]) b.box(metal, brass, 0.14 * s, 1.097, bridge - 0.127, 0.041, 0.537, 0.051)
    b.box(metal, ink, 0, 2.33, bridge, 3.197, 0.121, 0.14)
  }
  const exitLabel = entry ? 'Exit to McKeldin Mall' : 'Return to McKeldin Mall'
  sign(terrace ? 'Covered portico' : exitLabel, 0, 2.669, bridge - 0.129, 2.65, 0.375, Math.PI)
  transitions.push({ kind: 'exit', x: 0, z: bridge - 0.729, label: exitLabel, yaw: Math.PI })
  b.box(rug, 0x565457, 0, 0.004, bridge - 0.816, 3.46, 0.008, 1.633)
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
      const angle = (-a * Math.PI) / 2
      const edge = (aisle - 1.82) * a
      for (const dz of [-1.48, 1.48]) {
        b.box(plain, ivory, a * (aisle - 0.917), h * 0.5, zCore + dz, 1.81, h, 0.142)
        block(a * (aisle - 0.917), zCore + dz, 1.81, 0.144)
      }
      b.box(wood, timber, a * (aisle - 0.917), h - 0.41, zCore, 1.811, 0.821, 2.88)
      sign(
        a === -1 ? 'Stairs   ↑ ↓' : 'Elevator   ↑ ↓',
        edge - a * 0.027,
        h - 0.44,
        zCore,
        2.22,
        0.389,
        angle,
      )
      if (a === 1) {
        b.box(wood, 0x865333, edge + 0.051, (h - 0.8) * 0.5, zCore, 0.205, h - 0.8, 2.845)
        block(edge + 0.8, zCore, 1.849, 2.88)
        for (const side of [-1, 1]) {
          b.box(metal, 0x879296, edge - 0.072, 1.225, zCore + side * 0.441, 0.077, 2.451, 0.866)
          b.box(metal, 0x60666b, edge - 0.091, 1.24, zCore + side * 0.95, 0.124, 2.481, 0.127)
        }
        b.box(metal, ink, edge - 0.159, 1.277, zCore + 1.168, 0.064, 0.372, 0.128)
        for (const dy of [-0.081, 0.081])
          b.box(lamp, 0xffffff, edge - 0.195, 1.277 + dy, zCore + 1.168, 0.015, 0.045, 0.045)
        sign('▲  ' + floor, edge - 0.091, 2.627, zCore, 0.68, 0.217, angle)
        transitions.push({ kind: 'lift', label: 'Elevator', x: edge - 0.923, z: zCore, yaw: 0.606 })
      } else {
        for (let k = 0; k < 6; k++) {
          const rise = (k + 1) * 0.148,
            x = stairStart - 0.144 - 0.29 * k
          b.box(tile, 0xc3baab, x, rise / 2, zCore, 0.297, rise, 2.79)
          b.box(metal, 0x4e5052, x + 0.142, rise - 0.019, zCore, 0.031, 0.041, 2.812)
        }
        for (const dz of [-1.187, 1.187]) {
          b.rod(
            metal,
            brass,
            [stairStart + 0.23, 0.892, zCore + dz],
            [stairStart - 1.703, 1.92, zCore + dz],
            0.036,
          )
          for (const k of [0, 1.5])
            b.rod(
              metal,
              ink,
              [stairStart - k, k * 0.509, zCore + dz],
              [stairStart - k, 1 + k * 0.509, zCore + dz],
              0.026,
            )
          block(stairStart - 0.822, zCore + dz, 2.02, 0.087)
        }
        sign('LEVEL   ' + floor, -aisle + 0.132, 2.035, zCore, 1.64, 0.315, Math.PI / 2)
        transitions.push({ kind: 'stairs', label: 'Stairs', x: stairStart - 0.396, z: zCore, yaw: -0.663 })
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
      b.box(plain, ivory, s * aisle, h / 2, (bridge + cross) / 2, 0.255, h, bridge - cross)
      for (const z of [-D / 2, D / 2]) {
        const u = s * (aisle + flank / 2)
        sign(s < 0 ? 'West wing' : 'East wing', u, h - 0.573, z, 2.37, 0.375, z > 0 ? Math.PI : 0)
        for (const a of [-1, 1])
          b.rod(metal, ink, [u + a * 0.948, h - 0.573, z], [u + a * 0.948, h, z], 0.023, 5)
      }
      // Tree crowns are visible across both open courts on the upper levels.
      if (court && s > 0) continue
      const level = -0.248 - index * 3.71
      const z = s < 0 ? (rear - D) / 2 : (D + bridge) / 2
      b.box(plain, 0x768945, 0, level - 0.15, z, 2 * aisle, 0.3, s < 0 ? D + rear : D - bridge)
      for (const j of [-1, 1]) {
        const u = j * 2.731
        b.rod(wood, 0x70533c, [u, level, z], [u, level + 7.16, z], 0.194)
        for (let k = 0; k < 9; k++) {
          const x = u + 1.37 * Math.cos(k),
            y = level + 7.4 + k * 0.486
          b.geometry(
            plain,
            k % 3 === 0 ? 0x8e982d : 0x527844,
            new T.IcosahedronGeometry(1.945, 1).translate(x, y, z + Math.sin(k) * 0.971),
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
    const lintel = Math.min(h - 0.54, 2.94)
    function wall(u: number, w: number) {
      if (glazed && w > 1.26) {
        a.box(plain, ivory, u, 0.392, 0, w, 0.784, 0.179)
        a.box(glass, 0xffffff, u, (lintel + 0.79) * 0.5, 0, w, lintel - 0.79, 0.036)
        for (const p of [-0.5, 0, 0.5]) a.box(metal, ink, u + p * w, lintel / 2, 0, 0.063, lintel, 0.171)
        a.box(metal, ink, u, 0.832, 0, w, 0.12, 0.177)
      } else {
        a.box(plain, ivory, u, lintel / 2, 0, w, lintel, 0.18)
        a.box(wood, timber, u, 0.447, 0.097, w, 0.892, 0.029)
        a.box(wood, timber, u, 0.963, 0.1, w, 0.072, 0.063)
        if (w > 2) {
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
      if (door) a.box(wood, modern ? ink : timber, k * opening * 0.5, lintel / 2, 0, 0.177, lintel, 0.33)
    }
    a.box(plain, ivory, 0, (h + lintel) / 2, 0, length, h - lintel, 0.2)
    a.box(wood, modern ? ink : timber, 0, lintel - 0.053, 0.032, length, 0.126, 0.26)
    if (door) {
      a.box(plain, color, 0, lintel - 0.242, 0, opening, 0.319, 0.191)
      sign(
        title,
        x + 0.113 * Math.sin(angle),
        lintel - 0.245,
        z + 0.113 * Math.cos(angle),
        opening - 0.12,
        0.325,
        angle,
      )
      sign(
        'Main gallery',
        x - 0.113 * Math.sin(angle),
        lintel - 0.245,
        z - 0.113 * Math.cos(angle),
        opening - 0.12,
        0.325,
        angle + Math.PI,
      )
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
            const w = roomWidth * columns,
              x = k * (aisle + flank + w / 2)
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
        if (open) {
          const zTag = s * (cross + 0.262)
          sign(room.title, x, h - 0.58, zTag, 3.234, 0.407, s === 1 ? Math.PI : 0)
          for (const a of [-1, 1])
            b.rod(metal, ink, [x + a * 1.365, h - 0.582, zTag], [x + a * 1.365, h, zTag], 0.017, 5)
        } else partition(x, s * cross, roomWidth, s === 1 ? Math.PI : 0, true, glazed, room.title)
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
  if (entry || (library && floor === '2') || admin) fit.welcome(0, -0.42, deskWidth, name)
  else if (library) {
    fit.books(0, -0.42, deskWidth, true)
    sign(name, 0, 1.901, -0.42, 3.63, 0.481)
    for (const s of [-1, 1]) b.rod(metal, brass, [s * 1.61, 1.24, -0.47], [s * 1.61, 2.09, -0.47], 0.026)
  } else {
    b.box(wood, timber, 0, 0.77, -0.42, deskWidth * 0.83, 1.542, 0.48)
    sign(name, 0, 1.173, -0.163, deskWidth * 0.802, 0.406, 0, false)
    block(0, -0.42, deskWidth * 0.83, 0.49)
    shadow(0, -0.42, deskWidth * 0.85, 0.832)
  }
  const feature = library && entry ? 'Popular reading' : loft ? 'Academy Loft' : name
  for (const s of [-1, 1]) fit.plant(s * (deskWidth * 0.5 + 0.51), -0.45, 1.18)
  if (openStudy) {
    windowRun(0, -D, 2 * aisle, 0)
    const count = Math.max(2, Math.floor((depth - 0.18) / 4.192))
    b.box(rug, 0x80857d, 0, 0.002, -cross - depth * 0.5, 2 * aisle - 0.154, 0.008, depth - 0.13, 2.17)
    for (const k of [-1, 1]) {
      const x = k * 3.11
      for (let j = 0; j < count; j++) {
        const z = -cross - (depth * (j + 0.5)) / count
        fit.table(x, z, 'light')
        fit.pendant(x, z, h - 0.994)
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
    sign(caption, 0, h - 0.697, -cross - 0.42, 3.427, 0.456)
    for (const k of [-1, 1])
      b.rod(metal, ink, [k * 1.447, h - 0.699, -cross - 0.42], [k * 1.447, h, -cross - 0.42], 0.021, 5)
  } else if (auditorium) {
    stages.push(
      theatre(scene, b, m, seats, block, 0, cross, 2 * aisle, depth, h, auditorium, building.code, -1),
    )
    marker(0, -cross - depth / 2, 2 * aisle, depth, auditorium.number + ' · Lecture hall')
    partition(0, -cross, 2 * aisle, 0, true, false, auditorium.number + '   ·   Lecture hall')
  } else if (link) {
    const target = building.code === 'TLF' ? 'Francis Scott Key Hall' : 'Taliaferro Hall'
    b.box(wood, timber, 0, h / 2, -D, 2 * aisle, h, 0.259)
    b.box(plain, ink, 0, 1.485, -D + 0.155, 3.521, 2.97, 0.153)
    for (const side of [-1, 1]) {
      b.box(plain, 0x435c61, side * 0.815, 1.361, -D + 0.236, 1.551, 2.391, 0.027)
      b.box(metal, brass, side * 0.147, 1.13, -D + 0.317, 0.064, 0.612, 0.099)
      b.box(plain, ivory, side * 1.76, 1.526, -D + 0.235, 0.127, 3.051, 0.209)
      fit.plant(side * 2.593, -D + 0.714, 1.517)
    }
    sign('To ' + target, 0, 2.795, -D + 0.264, 3.364, 0.364)
    marker(0, -D + 1.44, 4, 3, 'Connector to ' + target)
  } else if (!twinWings) {
    // Raised-letter identification on an illuminated slatted backdrop at the far end.
    b.box(wood, timber, 0, h / 2, -D, 2 * aisle, h, 0.27)
    for (let x = -aisle + 0.06; x < aisle; x += 0.18)
      b.box(wood, 0x815039, x, h / 2, -D + 0.187, 0.077, h, 0.068)
    b.box(plain, color, 0, h * 0.56, -D + 0.24, aisle * 1.39, h * 0.68, 0.163)
    sign(building.name, 0, h * 0.63, -D + 0.353, aisle * 1.22, 0.805, 0, false)
    sign(theme.name, 0, h * 0.355, -D + 0.353, aisle * 0.893, 0.421)
    for (const s of [-1, 1]) {
      fit.plant(s * (aisle - 0.91), -D + 1.024, 1.32)
      b.box(lamp, 0xffebcd, s * aisle * 0.71, h * 0.56, -D + 0.345, 0.039, h * 0.655, 0.038)
      fit.chair(s * 1.614, -D + 2.54, -1, true)
      if (D > 13) {
        fit.chair(s * (aisle - 1.43), -cross - 1.41, 1, true)
        fit.chair(s * (aisle - 1.43), cross + 1.39, -1, true)
      }
    }
  }
  if (library && entry) {
    for (const s of [-1, 1]) fit.books(s * 3.339, D - 6.121, 2.072, true)
    sign(feature, 3.339, 1.572, D - 6.122, 2.057, 0.294)
    for (const s of [-1, 1])
      b.rod(metal, brass, [3.339 + s * 0.811, 1.248, D - 6.163], [3.339 + s * 0.811, 1.68, D - 6.163], 0.018)
  } else if (bridge > 14 && !stackFloor) {
    for (const s of [-1, 1]) fit.table(s * 3.72, D - 6.584, modern ? 'computer' : 'light')
  }
  if (!twinWings && !auditorium) marker(0, -D + 2.26, 2 * aisle, 4.42, 'Lounge')
  marker(0, -0.523, 2 * aisle, 3.09, name)

  // A layered ceiling grid casts a rhythm of colour down the room even on low settings.
  for (let x = 0; x <= W - 0.32; x += 3.91)
    for (let z = 0; z < D - 0.2; z += 3.91) {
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
          b.box(plain, 0xd5cdbb, u, h - 0.018, v, 1.83, 0.034, 0.437)
          b.box(lamp, 0xfffff5, u, h - 0.045, v, 1.724, 0.037, 0.32)
        }
    }
  for (const s of [-1, 1]) {
    for (const x of [aisle - 0.49, aisle - 0.83])
      b.box(
        wood,
        modern ? 0xb18460 : timber,
        x * s,
        h - 0.119,
        (bridge + rear) / 2,
        0.134,
        0.236,
        bridge - rear,
      )
    b.box(plain, 0xc5b8a2, aisle * s, h - 0.22, (bridge + rear) / 2, 0.365, 0.451, bridge - rear)
    b.box(lamp, 0xffebc8, (aisle - 0.14) * s, h - 0.447, (bridge + rear) / 2, 0.072, 0.019, bridge - rear)
    for (const side of [-1, 1]) {
      const x = (aisle - 0.39) * s,
        z = (cross - 0.435) * side
      b.box(plain, ivory, x, h / 2, z, 0.527, h, 0.527)
      b.box(wood, timber, x, 0.7, z, 0.562, 1.4, 0.562)
      b.box(metal, brass, x, 1.396, z, 0.592, 0.096, 0.592)
      b.box(wood, timber, x, h - 0.183, z, 0.819, 0.36, 0.819)
      block(x, z, 0.578, 0.578)
      shadow(x, z, 0.8, 0.8)
    }
  }
  for (let i = centerBack + 1.77; i < bridge - 0.63; i += 3.13) {
    b.box(wood, modern ? 0xc69d72 : timber, 0, h - 0.091, i, 2 * aisle, 0.18, 0.155)
    if (modern)
      for (let j = 1; j <= 5; j++) b.box(wood, 0xcca77c, 0, h - 0.054, i + 0.254 * j, 2 * aisle, 0.11, 0.061)
  }
  for (let x = -W + 1; x < W; x += 3.66) if (Math.abs(x) > aisle + 0.42) fit.pendant(x, 0, h - 0.827, 0.915)
  if (modern) {
    for (const [r, y] of [
      [1.377, h - 0.617],
      [0.948, h - 0.96],
      [0.62, h - 0.74],
    ]) {
      b.geometry(
        lamp,
        0xfff8d9,
        new T.TorusGeometry(r, 0.056, 6, 32).rotateX(Math.PI * 0.5).translate(0, y, -0.42),
      )
      for (const x of [-r, r]) b.rod(metal, ink, [x, y, -0.42], [x, h, -0.42], 0.009, 4)
    }
  } else for (let i = -2; i <= 2; i++) fit.pendant(i * 0.926, -0.465, h - 0.922 + 0.173 * Math.abs(i), 1.27)
  // Two-sided wayfinding, with the same orientation as the actual lift and stairwell.
  const guideZ =
    loft || D < 12.01 ? cross - 0.992 : twinWings && !court ? cross - 1.38 : Math.min(D - 5.59, cross + 2.54)
  const guideY = Math.min(h - 0.492, 3.39)
  for (const s of [-1, 1])
    b.rod(metal, ink, [s * 2.06, guideY, -0.032 + guideZ], [s * 2.06, h, guideZ], 0.017, 4)
  b.box(metal, ink, 0, guideY, guideZ, 4.58, 0.671, 0.121)
  sign(
    loft
      ? 'Project space'
      : library && entry
        ? '←   Computers        FootNotes Café   →'
        : entry
          ? building.name
          : building.code + '   /   ' + floor + '      ' + name,
    0,
    guideY,
    guideZ + 0.067,
    4.55,
    0.658,
  )
  sign(
    loft ? 'McKeldin Mall   ↑' : '←  Elevator     Exit  ↑    Stairs  →',
    0,
    guideY,
    guideZ - 0.067,
    4.55,
    0.65,
    Math.PI,
  )
  hallDetails(b, m, fit, building, layout, aisle, cross, D)
  b.finish(scene, building.code + ' · ' + floor)
  const ambient = new T.HemisphereLight(0xfff8ea, 0xe7d9ca, 1.48)
  const key = new T.DirectionalLight(0xffefd8, 1.36)
  key.position.set(-3, 8, 4)
  const bounce = new T.DirectionalLight(0xfff9ef, 0.57)
  bounce.position.set(2, 2, -3)
  const glow = new T.PointLight(0xffcd81, 15, 10, 2)
  glow.position.set(0, h - 0.711, 1.36)
  scene.add(ambient, key, bounce, glow)
  scene.background = new T.Color(0xc1d6dc)
  const vista = terrace ? porticoVista(scene, D) : null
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
    for (const item of obstacles) if (inside(item, x, z, r)) return true
    return false
  }
  function surface(x: number, z: number) {
    if (!loft && x < stairStart && x > -aisle && Math.abs(z - zCore) < 1.4)
      return Math.min(0.892, (stairStart - x) * 0.511)
    for (const grade of stages) {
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
    m.update()
    vista?.update()
    key.intensity = 0.56 + 0.8 * weather.day
    glow.intensity = 14 + 9 * weather.night
    ambient.intensity = 1.287 + 0.48 * weather.day
  }
  function dispose() {
    for (const item of scene.children)
      if (item instanceof T.Mesh) {
        if (item instanceof T.InstancedMesh) item.dispose()
        item.geometry.dispose()
      }
    vista?.dispose()
    m.dispose()
    scene.clear()
  }
  return {
    scene,
    markers,
    width: 2 * W,
    depth: 2 * D,
    spawn,
    blocked,
    surface,
    seats: seats.filter((p) => !blocked(p.standX, p.standZ, 0.3)),
    transitions,
    zone,
    lanes: lanes.filter(clearLane),
    update,
    dispose,
  }
}
export type Interior = ReturnType<typeof createInterior>
