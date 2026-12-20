import { esjInterior } from './esjInterior'
import { climate } from './environment'
import { galleryOpen } from './stampPlan'
import { stampInterior } from './stampInterior'
import { libraryInterior } from './libraryInterior'
import { librarySetback } from './libraryPlan'
import { fitSuites } from './fitSuites'
import { mappedInterior } from './mappedInterior'
import * as T from 'three'
import { Masonry } from './archMesh'
import type { CampusBuilding } from './campus'
import { weather } from './conditions'
import type { Seat } from './world'
import { hallDetails } from './interiorFeatures'
import { additionalExits, toGround } from './doorFrame'
import { entryInteriors } from './entryInteriors'
import { furnishings } from './interiorFurniture'
import { interiorMaterials } from './interiorMaterials'
import { program } from './interiorProgram'

/** Row one is nearest the doors. Bank and seat numbers increase along the local X axis. */
export type IndoorSeat = Seat & {
  room?: string
  row?: number
  bank?: number
  seat?: number
  approach?: { x: number; z: number }[]
  aisleIndex?: number
  aisleEnd?: -1 | 1
}

type IndoorTransition = {
  x: number
  z: number
  label: string
  kind: 'exit' | 'stairs' | 'lift'
  yaw?: number
  doorId?: string
  accessible?: boolean
}
type Rect = { x: number; z: number; w: number; d: number }
// The floor map and closed-car obstacle share a front edge with the moving doors.
export const liftBarrier = { center: 0.8, width: 1.849 }
const ink = 0x253039,
  ivory = 0xf3ecdd
// Visible blinds in the room photographs. The proportions are estimates of
// the typical deployment, not live readings. All leave a view through the sash.
const shades: Record<string, number> = {
  'JMZ 0103': 0.31,
  'JMZ 0118': 0.27,
  'JMZ 1104': 0.32,
  'JMZ 1120': 0.37,
  'JMZ 2122': 0.38,
  'JMZ 2123': 0.44,
  'JMZ 2206': 0.35,
  'JMZ 3120': 0.35,
  'KEY 0117': 0.38,
  'ESJ 1215': 0.36,
  'SKN 1112': 0.43,
  'SKN 1115': 0.32,
  'SYM 0209': 0.41,
  'TYD 0111': 0.38,
  'TYD 2102': 0.31,
  'WDS 1127': 0.32,
}
const inside = (q: Rect, x: number, z: number, r = 0) =>
  Math.abs(q.x - x) < q.w * 0.5 + r && Math.abs(q.z - z) < q.d * 0.5 + r
// These original local-coordinate rooms represent public destinations. Keep their geometry,
// collision data and graphics resources together and release them on a floor change.
export function createInterior(building: CampusBuilding, floor: string) {
  const scene = new T.Scene()
  const layout = program(building, floor)
  const { theme, entry, index, seed, loft, ceiling: h, name } = layout
  const link = floor === '1' && (building.code === 'TLF' || building.code === 'KEY')
  const library = building.code === 'MCK',
    admin = building.kind === 'admin'
  const terrace = library && floor === '2',
    below = floor === 'B'
  const { modern, wood: timber } = theme
  const polished = building.code === 'ADM' || building.code === 'KEY'
  const commons = building.code === 'ESJ'
  const union = building.code === 'SSU'
  const miller = building.code === 'ADM'
  const walls = polished ? 0xe9dfd1 : commons ? 0xf7f5ee : library ? 0xece9db : modern ? 0xe2e4e1 : 0xe3ddcd
  const casing = polished ? 0x6d4936 : commons ? 0x444a4c : library ? 0x6d716a : modern ? 0x586065 : 0x978e7f
  // Representative finishes by wing. These values are deliberately independent
  // of the room names and the floor's furniture random seed.
  const finishes: Record<string, [number, number, number]> = {
    // hallway tile, joint spacing in metres, fixture temperature tint
    MCK: [0xcac6ba, 0.61, 0xfff4e1],
    SSU: [0xd3cdbf, 0.61, 0xfff9ea],
    ADM: [0xe1dec7, 0.64, 0xffeedb],
    JMZ: [0xbeb3a5, 0.305, 0xfff5e4],
    HJP: [0x74797a, 0.76, 0xeff6ff],
    ESJ: [0xdad8d1, 1.22, 0xf2faff],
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
  const { aisle, cross, bridge, halfWidth: W, halfDepth: D, spawn } = layout.frame
  const mapped = layout.mapped
  const openEntry = terrace || entry || loft || union || (commons && floor === 'G')
  const pier = 1.84
  const normalSill = below ? h - 1.345 : index === 0 && !entry ? 1.07 : 0.71
  const b = new Masonry()
  const m = interiorMaterials(
    b,
    theme,
    W,
    D,
    h,
    aisle,
    cross,
    building.yaw,
    bridge,
    openEntry ? 0 : aisle - pier,
    !link,
    normalSill,
    building.code,
  )
  const { plain, wood, tile, rug, metal, glass, sign, lamp } = m
  const obstacles: Rect[] = [],
    seats: IndoorSeat[] = [],
    markers: (Rect & { label: string })[] = []
  const block = (x: number, z: number, w: number, d: number) => obstacles.push({ x, z, w, d })
  const marker = (x: number, z: number, w: number, d: number, label: string) =>
    markers.push({ x, z, w, d, label })
  const fit = furnishings(b, m, theme, block, seats, seed + index * 17, h, floor)
  const transitions: IndoorTransition[] = []
  const lobby = entry ? building.name : floor === 'Loft' ? name : 'Floor ' + floor

  // Different floor finishes distinguish each wing from the shared circulation route.
  const slab = (x: number, z: number, w: number, d: number) => {
    b.box(tile, floorTone, x, -0.13, z, w, 0.26, d, joint * 4)
    b.box(commons || (miller && x === 0) ? plain : m.ceiling, 0xebe9e4, x, h + 0.09, z, w, 0.18, d, 2.44)
  }
  // Prefabricated window bays allow long views across the tree line from each wing.
  function windowRun(x: number, z: number, length: number, angle: number) {
    const code = building.code
    // Four divided lights along 1132, on the north face of the west wing.
    const westEnd = code === 'TYD' && floor === '1' && z > bridge && x > 0 && angle === Math.PI
    const wall = new Masonry(),
      n = westEnd ? 8 : m.bays(length, x === 0 || z === 0)
    const short = floor === 'G' && ['WDS', 'TLF', 'JMZ'].includes(code) && Math.abs(x) > aisle
    const sill = short ? h - (code === 'TLF' ? 1.35 : 1.641) : normalSill
    const head = h - 0.445,
      winH = head - sill
    for (let i = 0; i < n; i++) {
      const gap = length / n,
        center = -length / 2 + (i + 0.5) * gap
      // A long facade may serve more than one classroom. Check each window
      // separately, sampling a point just inside this side of the building.
      const px = x + center * Math.cos(angle) + Math.sin(angle) * 1.5
      const pz = z - center * Math.sin(angle) + Math.cos(angle) * 1.5
      const room = mapped.classrooms.find((r) => Math.abs(px - r.x) < r.w / 2 && Math.abs(pz - r.z) < r.d / 2)
      const roomId = code + ' ' + room?.number
      const shade = shades[roomId]
      const edge = gap * (modern ? 0.12 : 0.28),
        width = gap - edge
      const divided = westEnd && room?.number === '1132'
      const trim = modern && !divided ? ink : ivory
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
      const roll = 0.106 * Math.sin(center * 2.35 + index)
      const cloth = below
        ? 0
        : shade
          ? winH * (shade + roll * 0.66)
          : i % 3 === (index + seed) % 3
            ? 0.246 + roll
            : 0
      m.windowPane(
        x + center * Math.cos(angle),
        (sill + head) / 2,
        z - center * Math.sin(angle),
        width,
        winH,
        angle,
        cloth,
      )
      // Recessed stop beads and the underside of the lintel show at grazing angles.
      for (const y of [sill, head]) wall.box(metal, trim, center, y, 0.028, width, 0.072, 0.144)
      wall.box(plain, modern ? 0xd0cfc8 : 0xe2dbca, center, sill, 0.061, width + 0.22, 0.074, 0.35)
      wall.box(plain, modern ? 0x817f7b : 0xb7a996, center, sill - 0.059, 0.116, width + 0.129, 0.053, 0.071)
      wall.box(metal, trim, center, sill + winH * 0.5, 0.032, 0.058, winH, 0.113)
      if (!below && !short) wall.box(metal, trim, center, head - 0.56, 0.02, width, 0.062, 0.106)
      if ((!modern || divided) && !below && !short) {
        const bars = winH < 2.25 ? 1 : 2
        for (let k = 1; k <= bars; k++)
          wall.box(metal, trim, center, sill + ((winH - 0.56) * k) / (bars + 1), 0.016, width, 0.036, 0.067)
        for (const side of [-1, 1])
          wall.box(metal, trim, center + side * width * 0.25, sill + winH * 0.5, 0.01, 0.038, winH, 0.068)
      }
      if (
        !modern &&
        ['SYM', 'SKN'].includes(code) &&
        Math.abs(x) > aisle &&
        Math.abs(z) === D &&
        i % 2 === 0
      ) {
        const span = Math.min(1.63, width - 0.074)
        wall.box(plain, 0xd6d1bf, center, 0.28, 0.172, span, 0.557, 0.139)
        for (let k = 0; k < 7; k++)
          wall.box(metal, 0x776e64, center, 0.322 + 0.027 * k, 0.245, span - 0.15, 0.011, 0.009)
        wall.box(metal, 0xe5decd, center, 0.561, 0.186, span + 0.029, 0.035, 0.173)
      }
      if (divided) {
        // Shallow, painted radiator cover below the sash.
        wall.box(plain, ivory, center, 0.276, 0.162, gap - 0.12, 0.428, 0.113)
        for (let j = 0; j < 4; j++)
          wall.box(metal, 0xadafa8, center, 0.36 + j * 0.023, 0.221, gap - 0.25, 0.009, 0.009)
      }
      if (cloth) {
        const linen = roomId === 'KEY 0117' ? 0x43474a : 0xe3dfcf
        wall.box(rug, linen, center, head - cloth / 2, 0.141, width, cloth, 0.018)
        wall.box(metal, 0x98958b, center, head - cloth, 0.145, width, 0.023, 0.039)
        if (shade) {
          wall.box(metal, 0xdad6c6, center, head + 0.021, 0.161, width + 0.122, 0.112, 0.091)
          const cord = center + width / 2 + 0.035
          const fall = Math.min(winH - 0.146, 1.47)
          for (const t of [-1, 1])
            wall.box(plain, 0xa79e8e, cord + t * 0.01, head - fall / 2, 0.161, 0.005, fall, 0.005)
          wall.box(plain, 0xc6bfaf, cord, head - fall, 0.16, 0.031, 0.06, 0.018)
          if (roomId === 'JMZ 0118')
            for (let y = 0.052; y < cloth; y += 0.045)
              wall.box(plain, 0xb9b7ae, center, head - y, 0.153, width, 0.008, 0.014)
        }
      }
      wall.box(plain, ink, center, 0.079, 0.115, gap, 0.16, 0.035)
    }
    b.append(wall, x, 0, z, angle)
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
  const exitLabel = union
    ? 'Exit to Campus Drive'
    : entry
      ? 'Exit to McKeldin Mall'
      : 'Return to McKeldin Mall'
  transitions.push({
    kind: 'exit',
    x: 0,
    z: bridge - 0.729,
    label: exitLabel,
    yaw: Math.PI,
  })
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
  const [originX, originZ] = mapped.outsideOrigin ?? [0, bridge + (library && !entry ? librarySetback : 0)]
  const [stairX, liftX, zCore] = mapped.core ?? [
    1.82 - aisle,
    aisle - 1.82,
    bridge - 2.573 - (library && entry ? librarySetback : 0),
  ]
  const { coreSign } = mapped
  const stairStart = stairX - coreSign * 0.07
  if (!loft) {
    for (const lift of [false, true]) {
      const edge = lift ? liftX : stairX,
        a = lift ? coreSign : -coreSign
      for (const dz of [-1.48, 1.48]) {
        b.box(plain, ivory, edge + a * 0.903, h * 0.5, zCore + dz, 1.81, h, 0.142)
        block(edge + a * 0.903, zCore + dz, 1.81, 0.144)
      }
      // The finish overlaps the stencil by a few millimetres. At a glancing
      // angle there must be no line of sight into the neighbouring wing.
      const head = Math.min(h - 0.82, 2.39),
        half = lift ? 1.226 : 1.396
      b.box(plain, walls, edge + a * 0.903, (head + h) / 2, zCore, 1.811, h - head, 2.88)
      for (const s of [-1, 1]) {
        const strip = 1.45 - half
        b.box(metal, ink, edge + a * 0.068, head * 0.5, zCore + s * (half + strip * 0.5), 0.167, head, strip)
      }
      b.box(metal, ink, edge + a * 0.068, head + 0.025, zCore, 0.167, 0.056, 2.87)
      b.box(plain, walls, edge + a * 1.83, h / 2, zCore, 0.145, h, 3.1)
      block(edge + a * 1.83, zCore, 0.145, 3.1)
      if (lift) {
        block(edge + a * liftBarrier.center, zCore, liftBarrier.width, 2.88)
        transitions.push({
          kind: 'lift',
          label: 'Elevator',
          x: edge - coreSign * 0.923,
          z: zCore,
          yaw: coreSign * 0.606,
        })
      } else {
        for (const dz of [-1.187, 1.187]) block(stairStart - coreSign * 0.822, zCore + dz, 2.02, 0.087)
        transitions.push({
          kind: 'stairs',
          label: 'Stairs',
          x: stairStart - coreSign * 0.396,
          z: zCore,
          yaw: -coreSign * 0.663,
        })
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
    freeSide = 0,
  ) {
    const a = new Masonry(),
      single = building.code === 'TYD' && title === '1132',
      opening = door ? (single ? 1.94 : glazed ? 3.45 : 2.79) : 0
    const side = (length - opening) * 0.5
    const lintel = Math.min(h - 0.22, commons ? 3.11 : modern ? 2.48 : 2.31)
    function wall(u: number, w: number) {
      if (glazed && w > 1.26) {
        a.box(plain, ivory, u, 0.392, 0, w, 0.784, 0.179)
        if (commons) {
          a.box(wood, 0xa97049, u, 0.435, 0.1, w, 0.71, 0.036)
          const count = Math.ceil(w / 0.072)
          for (let k = 0; k < count; k++)
            a.box(wood, 0x663b21, u + ((k + 0.5) / count - 0.5) * w, 0.45, 0.122, 0.015, 0.674, 0.014)
        }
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
          a.box(wood, miller ? 0xf6e5c2 : 0x6b4836, u, 0.416, 0.097, w, 0.832, 0.029)
          a.box(wood, miller ? 0xf9eccd : 0x80573e, u, 0.879, 0.099, w, 0.051, 0.064)
          const count = Math.max(1, Math.round(w / 0.907))
          for (let p = 0; p < count; p++) {
            const mid = u + ((p + 0.5) / count - 0.5) * w
            for (const k of [-1, 1]) {
              a.box(
                plain,
                miller ? 0xe2ceab : 0x8c6749,
                mid + (k * (w / count - 0.18)) / 2,
                0.461,
                0.117,
                0.031,
                0.524,
                0.025,
              )
              a.box(
                plain,
                miller ? 0xe2ceab : 0x8c6749,
                mid,
                0.461 + k * 0.254,
                0.117,
                w / count - 0.18,
                0.032,
                0.025,
              )
            }
          }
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
    if (door) {
      a.box(plain, casing, 0, lintel - 0.053, 0.032, opening + 0.19, 0.126, 0.26)
      const leaf = single ? 0.81 : glazed ? 0.615 : 0.498
      for (const s of [-1, 1]) {
        if (s === freeSide) continue
        const u = s * (opening - leaf) * 0.5
        const frame = glazed ? metal : wood,
          color = glazed ? 0x656a69 : timber
        const panel = building.code === 'WDS' && ['1127', '1131'].includes(title)
        const vented = building.code === 'JMZ' && ['1226', '3203'].includes(title)
        if (panel)
          for (let j = 0; j < 3; j++) {
            const y = [0.412, 1.053, 1.792][j],
              height = [0.402, 0.665, 0.583][j]
            a.box(wood, color, u, y, 0, leaf - 0.099, height + 0.14, 0.09)
            for (const k of [-1, 1]) {
              a.box(wood, 0x94643b, u + k * 0.134, y, 0, 0.032, height, 0.12)
              a.box(wood, 0x94643b, u, y + k * (height / 2 - 0.012), 0, 0.292, 0.03, 0.12)
            }
          }
        if (vented) {
          a.box(metal, 0x4b4035, u, 0.513, 0, leaf - 0.16, 0.443, 0.112)
          for (let k = 0; k < 14; k++) a.box(wood, timber, u, 0.314 + k * 0.031, 0, leaf - 0.18, 0.018, 0.142)
        }
        for (const hand of [-1, 1]) {
          a.box(metal, 0x8a857a, u - s * 0.146, 1.016, hand * 0.065, 0.081, 0.208, 0.041)
          a.rod(
            metal,
            0xb6b3a4,
            [u - s * 0.143, 1.052, hand * 0.096],
            [u + s * 0.031, 1.052, hand * 0.096],
            0.017,
            7,
          )
        }
        for (const p of [-1, 1])
          a.box(frame, color, u + (p * (leaf - 0.081)) / 2, lintel / 2, 0, 0.082, lintel, 0.089)
        a.box(frame, color, u, lintel - 0.17, 0, leaf, 0.18, 0.091)
        a.box(frame, color, u, glazed ? 0.111 : 0.476, 0, leaf, glazed ? 0.222 : 0.953, 0.092)
        if (!panel)
          a.box(
            glass,
            0xe6ebf0,
            u,
            (lintel + (glazed ? -0.04 : 0.692)) / 2,
            0,
            leaf - 0.161,
            lintel - (glazed ? 0.481 : 1.211),
            0.019,
          )
        a.box(metal, 0x818381, u, 0.153, 0.052, leaf - 0.074, 0.174, 0.017)
        block(
          x + Math.cos(angle) * u,
          z - Math.sin(angle) * u,
          angle % Math.PI === 0 ? leaf : 0.113,
          angle % Math.PI === 0 ? 0.113 : leaf,
        )
      }
      a.box(metal, 0x9e9e96, 0, 0.009, 0, opening, 0.011, 0.143)
    }
    // Restrict identification to numbered rooms. Keep the small latch-side
    // plate below eye level. Do not simulate tactile writing with random dots.
    const number = title.match(/^B?\d{4}[A-Z]?\b/)?.[0]
    if (door && number) {
      const u = (freeSide ? -freeSide : 1) * (opening * 0.5 + 0.259)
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
    }
    b.append(a, x, 0, z, angle)
  }
  const stamp = union
    ? stampInterior(b, m, fit, block, marker, floor, stairX, zCore, bridge, h, windowRun, seats)
    : undefined
  const openings = additionalExits(building.code, floor)
  for (const o of openings) {
    const p = toGround(o, 0, -0.88)
    transitions.push({
      kind: 'exit',
      x: p.x,
      z: p.z,
      yaw: o.yaw + Math.PI,
      doorId: o.id,
      label: o.mapLabel,
      accessible: o.accessible,
    })
    const trim = new Masonry()
    trim.box(plain, ivory, 0, (h + o.height) * 0.5, 0, 2 * o.halfWidth + 0.08, h - o.height, 0.25)
    trim.box(metal, ink, 0, o.height + 0.026, 0, 2 * o.halfWidth + 0.12, 0.088, 0.25)
    trim.box(rug, 0x424344, 0, 0.008, -0.79, o.halfWidth * 2 - 0.12, 0.016, 1.47)
    for (const s of [-1, 1])
      trim.box(metal, ink, s * (o.halfWidth + 0.016), o.height / 2, 0, 0.068, o.height, 0.2)
    b.append(trim, o.x, 0, o.z, o.yaw)
  }
  const { stages, lighting } = mappedInterior(
    mapped,
    building.code,
    scene,
    b,
    m,
    fit,
    seats,
    block,
    marker,
    stamp?.slab ?? slab,
    stamp?.edge ?? windowRun,
    partition,
    aisle,
    h,
    link,
    openings,
  )
  fitSuites(b, m, fit, block, seats, marker, building.code, floor, layout)
  if (commons) esjInterior(b, m, fit, block, mapped, floor, h)
  if (library) libraryInterior(b, m, fit, block, marker, layout, floor)
  // Keep the open path between the street, stairs and service counters.
  // Mitchell 1113 opens directly onto the lobby axis.
  if (admin && entry) {
    const [x, z, w] =
      building.code === 'MIT'
        ? [2.812, 0.52, 2.774]
        : building.code === 'ADM'
          ? [-3.534, -1.39, 3.26]
          : [0, -0.42, 4.31]
    fit.welcome(x, z, w)
    fit.plant(
      x + (building.code === 'MIT' ? 1 : -1) * (w / 2 + 0.61),
      building.code === 'MIT' ? 1.025 : z,
      1.277,
    )
  }
  if (link) {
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
  }
  marker(0, spawn.z, 2 * aisle, 4, name)

  // Edge courses stop at each cross corridor. Their small height offsets
  // avoid depth fighting with the ground and the ribs of the entrance mat.
  const vintage = ['WDS', 'TLF', 'SYM', 'MMH', 'JMZ', 'SKN'].includes(building.code)
  if (polished || vintage) {
    const offset = polished ? 0.51 : 0.31
    for (const sign of [-1, 1]) {
      const u = sign * (aisle - offset)
      for (const [start, end] of [
        [Math.max(-D + 0.19, -cross - 6), -cross],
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
            !lighting(u, v) ||
            (stamp && !stamp.lighting(u, v)) ||
            (commons && floor === '1' && Math.abs(v) < 3.6 && u > -18 && u < 39)
          )
            continue
          const led = commons || (slot && Math.abs(u) < aisle)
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
  if (!library && !commons && !union) {
    hallDetails(b, m, fit, building, layout, aisle, D)
    entryInteriors(b, m, building.code, layout, aisle, cross, bridge, block, seats)
  }
  const clock = stamp?.clock(scene)
  m.bakeLight(obstacles)
  b.finish(scene, building.code + ' · ' + floor)
  const doors = scene.children.length
  stamp?.leaves?.finish(scene, 'Gallery 1220 · closed')
  const panels = scene.children.slice(doors)
  const gallery = stamp?.gallery
  const ambient = new T.HemisphereLight(0xfff6e8, 0xdad5c8, 1.48)
  const key = new T.DirectionalLight(0xffeed9, 1.36)
  key.position.set(-3, 8, 4)
  const bounce = new T.DirectionalLight(0xe2eaf0, 0.447)
  bounce.position.set(2, 2, -3)
  const glow = new T.PointLight(0xffdfa8, 15, 10, 2)
  glow.position.set(0, h - 0.711, 1.36)
  scene.add(ambient, key, bounce, glow)
  // The floor guide and the player collision test only need nearby fixtures.
  const cells = new Map<number, Rect[]>()
  const bin = (v: number) => Math.floor(v * 0.25)
  for (const o of obstacles)
    for (let i = bin(o.x - o.w / 2 - 0.6); i <= bin(o.x + o.w / 2 + 0.6); i++)
      for (let j = bin(o.z - o.d / 2 - 0.6); j <= bin(o.z + o.d / 2 + 0.6); j++) {
        const k = i * 512 + j
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k)!.push(o)
      }
  function blocked(x: number, z: number, r: number) {
    if (terrace && z > D - 0.21 - r) {
      if (
        z > D + 4.079 - r ||
        Math.abs(x) > 4.824 - r ||
        (Math.abs(z - D) < 0.236 + r && Math.abs(x) > 1.44 - r)
      )
        return true
    } else if (Math.abs(x) > W - 0.156 - r || Math.abs(z) > D - 0.168 - r) return true
    for (const stage of stages) if (stage.blocked(x, z, r)) return true
    for (const item of r > 0.6 ? obstacles : (cells.get(bin(x) * 512 + bin(z)) ?? []))
      if (inside(item, x, z, r)) return true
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
    if (!loft && Math.abs(z - zCore) < 1.46) {
      const stairDepth = (stairX - x) * coreSign,
        liftDepth = (x - liftX) * coreSign
      if (stairDepth > -1.49 && stairDepth < 1.93) return 'Stair landing'
      if (liftDepth > -1.49 && liftDepth < 1.93) return 'Elevator lobby'
    }
    for (const area of markers) if (inside(area, x, z)) return area.label
    return Math.abs(x) > aisle ? 'Cross hall' : lobby
  }
  function update(_time: number, _camera: T.PerspectiveCamera) {
    if (gallery) {
      const closed =
        !galleryOpen(climate.date, climate.hour) && !gallery.hold(_camera.position.x, _camera.position.z)
      for (const panel of panels) panel.visible = closed
    }
    for (const stage of stages) stage.update(_time)
    clock?.(climate.hour)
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
    gallery,
    markers,
    originX,
    originZ,
    bridge,
    aisle,
    stairX,
    liftX,
    zCore,
    coreSign,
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
    update,
    dispose,
  }
}
export type Interior = ReturnType<typeof createInterior>
