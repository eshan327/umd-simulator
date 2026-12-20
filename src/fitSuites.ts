import { mapFiles } from './mapFiles'
import { namedFittings } from './namedFittings'
import { recordingStudio } from './studios'
import { Masonry } from './archMesh'
import { libraryFurniture } from './libraryFurniture'
import { libraryRooms } from './libraryRooms'
import { washroom } from './washrooms'
import { labFurniture } from './labFurniture'
import { campusServices } from './campusServices'
import type { program } from './interiorProgram'
import { furnishings } from './interiorFurniture'
import type { interiorMaterials } from './interiorMaterials'
import type { Seat } from './world'
import type { Suite } from './roomPlan'

type Block = (x: number, z: number, w: number, d: number) => void
type Plan = ReturnType<typeof program>
type Materials = ReturnType<typeof interiorMaterials>
type Fit = ReturnType<typeof furnishings>
const ink = 0x35393b
const studio = libraryRooms.find((r) => r.number === '1100A')!

export function fitSuites(
  b: Masonry,
  m: Materials,
  fit: Fit,
  block: Block,
  seats: Seat[],
  marker: (x: number, z: number, w: number, d: number, title: string) => void,
  code: string,
  floor: string,
  layout: Plan,
) {
  const { theme, ceiling: h } = layout
  const plan = layout.mapped
  const { plain, wood, rug, metal, glass, lamp } = m
  const trim = theme.modern ? 0x626970 : code === 'MCK' ? 0x888277 : theme.wood
  const plaster = code === 'ESJ' ? 0xeae8de : code === 'MCK' ? 0xe2ddca : 0xdfd9c9
  // Closed volumes face the indicated corridor only. Do not assign a
  // student-accessible room or invented number to these doors.
  for (const [x1, z1, x2, z2, faces] of plan.blocks) {
    const x = (x1 + x2) / 2,
      z = (z1 + z2) / 2,
      w = x2 - x1,
      d = z2 - z1
    block(x, z, w, d)
    b.box(plain, plaster, x, h / 2, z, w, h, d)
    b.box(metal, ink, x, 0.071, z, w + 0.042, 0.142, d + 0.042)
    for (const face of faces) {
      const side = face === 'E' || face === 'W',
        sign = face === 'E' || face === 'S' ? 1 : -1
      const length = side ? d : w
      if (length < 1.4) continue
      const count = Math.max(1, Math.round(length / 4.4))
      const doors = new Masonry()
      doors.box(wood, trim, 0, 2.31, 0.021, length, 0.049, 0.061)
      for (let j = 0; j < count; j++) {
        const u = length * ((j + 0.5) / count - 0.5)
        doors.box(metal, ink, u, 1.08, 0.043, 1.093, 2.16, 0.094)
        doors.box(wood, trim, u, 1.039, 0.094, 0.964, 2.075, 0.05)
        doors.box(metal, ink, u - 0.341, 1.517, 0.12, 0.129, 0.731, 0.034)
        doors.box(metal, 0xb6afa3, u + 0.361, 1.004, 0.133, 0.084, 0.226, 0.026)
        doors.box(metal, 0xaca99e, u + 0.304, 1.025, 0.18, 0.175, 0.027, 0.068)
        doors.box(metal, 0x928f83, u, 0.102, 0.123, 0.94, 0.185, 0.01)
      }
      b.append(
        doors,
        side ? x + (sign * w) / 2 : x,
        0,
        side ? z : z + (sign * d) / 2,
        side ? (sign * Math.PI) / 2 : sign < 0 ? Math.PI : 0,
      )
    }
  }
  // Use one local frame for furniture, collisions, seat approaches and the door
  // plaques. Carrels on the two returns of the U turn with the outer wall.
  for (const r of plan.suites) {
    const { w, d, s, use, number: n, lib } = r,
      k = r.rotate ?? 0
    const { x, z } = r
    const at = (u: number, v: number) => (k ? [x - k * v, z + k * u] : [x + u, z + v])
    const place: Block = (u, v, width, depth) => {
      const [X, Z] = at(u, v)
      block(X, Z, k ? depth : width, k ? width : depth)
    }
    const batch = new Masonry()
    const wall = (u: number, v: number, width: number, depth: number) => {
      batch.box(plain, plaster, u, h / 2, v, width, h, depth)
      batch.box(metal, ink, u, 0.058, v, width + 0.019, 0.118, depth + 0.019)
      place(u, v, width, depth)
    }
    const quiet = lib?.kind === 'carrel'
    const common =
      use === '650' || use === '420' || use === '430' || (code === 'MCK' && !lib && use === '410')
    const translucent =
      lib?.kind === 'group' ||
      lib?.id === '1221A' ||
      lib?.id === '1100A' ||
      lib?.kind === 'booth' ||
      lib?.kind === 'meeting' ||
      (code === 'ESJ' && !use.startsWith('030') && use !== '530')
    const door = Math.min(w - 0.32, quiet ? 0.957 : 1.155),
      a = (w - door) / 2,
      front = (-s * d) / 2
    const angle = (s === 1 ? Math.PI : 0) - (k * Math.PI) / 2
    marker(x, z, k ? d : w, k ? w : d, r.title)
    if (code === 'MCK' && ['1135', '1200'].includes(n)) continue // Main counter and open periodicals wing in libraryInterior.
    batch.box(
      use.startsWith('030') ? m.tile : rug,
      use.startsWith('030') ? 0xcac4b6 : quiet ? 0x777268 : theme.modern ? 0x777978 : 0x827e72,
      0,
      0.004,
      0,
      w - 0.083,
      0.009,
      d - 0.08,
      1.83,
    )
    const [bx, bz] = at(0, -front + s * 1.05)
    // A shallow meeting room has no clearance for the feet of a
    // freestanding whiteboard. Mount it on a low backing below the transom.
    const backed = d < 5.4 && ['350', '110A', '680'].includes(use)
    const perimeter = !plan.wings.some(([a, p, c, q]) => bx > a && bx < c && bz > p && bz < q)
    if (!common) {
      for (const sign of [-1, 1]) {
        const u = sign * (w + door) * 0.25
        if (translucent && a > 0.48) {
          batch.box(glass, 0xe2e8e6, u, 1.253, front, a, 2.46, 0.029)
          for (const y of [0.063, 1.17, 1.24, 2.395])
            batch.box(
              metal,
              y > 1 && y < 2 ? 0xc5c9c6 : trim,
              u,
              y,
              front,
              a,
              y > 1 && y < 2 ? 0.037 : 0.117,
              0.072,
            )
          for (let j = 1; j < a / 1.32; j++)
            batch.box(metal, trim, sign * (door / 2 + j * 1.32), 1.214, front, 0.054, 2.428, 0.076)
          batch.box(plain, plaster, u, (h + 2.45) / 2, front, a, h - 2.45, 0.094)
          place(u, front, a, 0.096)
        } else wall(u, front, a, 0.106)
        batch.box(metal, trim, (sign * door) / 2, 1.08, front, 0.061, 2.16, 0.148)
        wall(sign * (w / 2 - 0.026), 0, 0.062, d)
      }
      if (lib?.kind === 'portico') {
        // Pair of open glazed leaves between 2109 and the portico.
        // Give the outer approach its own reveals, hinges and sill.
        for (const sign of [-1, 1]) {
          wall(sign * (w + 2) * 0.25, -front, (w - 2) * 0.5, 0.096)
          const u = sign * 1.015,
            v = -front - 0.51
          batch.box(wood, 0x694635, u, 1.095, -front, 0.127, 2.19, 0.23)
          batch.box(glass, 0xc2cbce, u, 1.19, v, 0.028, 1.62, 0.846)
          for (const t of [-1, 1]) batch.box(wood, 0x754f3b, u, 1.08, v + t * 0.438, 0.067, 2.125, 0.103)
          batch.box(wood, 0x754f3b, u, 0.215, v, 0.069, 0.394, 0.97)
          batch.box(wood, 0x754f3b, u, 2.055, v, 0.069, 0.161, 0.97)
          batch.box(metal, 0xaaa999, u, 0.107, v, 0.075, 0.174, 0.944)
          batch.box(metal, 0x888476, u, 1.021, v, 0.12, 0.085, 0.907)
          for (const y of [0.23, 1.02, 1.89])
            batch.box(metal, 0x9e9487, u, 0.03 + y, -front - 0.108, 0.149, 0.116, 0.077)
          place(u, v, 0.118, 0.98)
        }
        batch.box(wood, 0x694635, 0, 2.19, -front, 2.174, 0.112, 0.23)
        batch.box(metal, 0xa29b88, 0, 0.009, -front, 2, 0.014, 0.22)
        batch.box(metal, ink, 1.33, 1.39, -front + 0.063, 0.303, 0.168, 0.025)
        m.sign(n, x + 1.33, 1.402, z - front + 0.08, 0.255, 0.092, 0)
        batch.box(plain, plaster, 0, (h + 2.19) / 2, -front, 2, h - 2.19, 0.103)
      } else if (backed && perimeter) {
        batch.box(plain, plaster, 0, 1.115, -front, w, 2.23, 0.096)
        place(0, -front, w, 0.096)
      } else if (!quiet && (use.startsWith('030') || !perimeter)) wall(0, -front, w, 0.096)
      batch.box(plain, plaster, 0, (h + 2.16) / 2, front, door, h - 2.16, 0.11)
      batch.box(metal, trim, 0, 2.149, front, door + 0.062, 0.085, 0.145)
      batch.box(metal, 0xa79e88, 0, 0.008, front, door, 0.016, 0.173)
      const hand = parseInt(n, 10) % 2 === 0 ? -1 : 1
      const pu = hand * (door / 2 + Math.min(0.184, a * 0.49))
      if (/^B?\d/.test(n)) {
        const pw = Math.min(0.254, a * 0.88)
        batch.box(metal, ink, pu, 1.405, front - s * 0.085, pw, 0.145, 0.034)
        const [A, B] = at(pu, front - s * 0.106)
        m.sign(n, A, 1.421, B, pw * 0.95, 0.087, angle)
      }
      if (w > 3.1 && !quiet && d > 3.85 && !lib && !/^(210|220|410A|030)/.test(use)) {
        // Open leaves tuck against the jamb. Keep the full walking channel free.
        const u = -hand * (door / 2 + 0.071),
          v = front + s * 0.55
        batch.box(wood, trim, u, 1.044, v, 0.046, 2.066, 0.976)
        batch.box(metal, ink, u, 1.018, v + s * 0.367, 0.066, 0.224, 0.104)
        batch.box(metal, 0xb8b8b4, u + 0.012, 1.038, v + s * 0.319, 0.199, 0.026, 0.177)
        batch.box(metal, 0xaaa79c, u, 0.129, v, 0.055, 0.192, 0.96)
        place(u, v, 0.087, 0.98)
      }
      if (d < 4.5 || w < 4.5) {
        batch.box(metal, 0x9b9b92, 0, h - 0.076, 0, Math.min(1.15, w - 0.29), 0.105, 0.376)
        batch.box(lamp, 0xfff6e4, 0, h - 0.136, 0, Math.min(1.09, w - 0.35), 0.021, 0.31)
      }
    }
    if (k) {
      const temp: Seat[] = []
      const local = {
        ...m,
        shadow: (u: number, v: number, a: number, b: number) => {
          const [X, Z] = at(u, v)
          m.shadow(X, Z, b, a)
        },
      }
      const rotated = furnishings(batch, local, theme, place, temp, layout.seed + layout.index * 17, h, floor)
      furnish(batch, local, rotated, place, temp, 0, 0)
      for (const q of temp) {
        const [X, Z] = at(q.x, q.z),
          [standX, standZ] = at(q.standX, q.standZ)
        seats.push({ ...q, x: X, z: Z, standX, standZ, yaw: q.yaw - (k * Math.PI) / 2 })
      }
    }
    b.append(batch, x, 0, z, (-k * Math.PI) / 2)
    if (!k) furnish(b, m, fit, block, seats, x, z)
    function furnish(b: Masonry, m: Materials, fit: Fit, block: Block, seats: Seat[], x: number, z: number) {
      if (use.startsWith('030')) washroom(b, m, block, x, z, w, d, s, use, code)
      else if (r.title.endsWith(' · One Button Studio'))
        recordingStudio(b, m, block, code, x, s, w, d, s * z - d / 2, h)
      else if (lib) libraryFurniture(b, m, fit, block, x, z, w, d, s, lib, seats)
      else if (namedFittings(b, m, fit, block, x, z, code, r, seats)) return
      else if (use === '530') libraryFurniture(b, m, fit, block, x, z, w, d, s, studio, seats)
      else if (['210W', '210D', '220', '220C', '410A', '550'].includes(use) && floor !== 'Loft')
        labFurniture(b, m, fit, block, x, z, w, d, s, code, n, use)
      else if (
        (code === 'LEE' && n === '1135') ||
        (code === 'MIT' && n === '0115') ||
        (code === 'MCK' && ['1137', '2100S'].includes(n))
      ) {
        const service =
          code === 'LEE' ? 'billing' : code === 'MIT' ? 'financialAid' : n === '1137' ? 'cafe' : 'equipment'
        campusServices(b, m, block, seats, service, x, s, w, d, s * z - d / 2, h)
      } else populate(b, m, fit, block, x, z, code, r, perimeter && !backed)
    }
  }
}

function populate(
  b: Masonry,
  m: Materials,
  fit: Fit,
  block: Block,
  x: number,
  z: number,
  code: string,
  r: Suite,
  windowBehind: boolean,
) {
  const { w, d, s, number: n, use } = r
  const { wood, metal, plain, rug } = m
  const edge = z + s * (d / 2 - 0.19),
    oak = code === 'ESJ' ? 0xbaa686 : 0x96633e
  const stock = use === '420' || use === '430'
  const meeting = use === '350' || use === '110A' || use === '680' || use === '210D'
  const waiting = use === '650'
  const counter = ['630', '635', '660'].includes(use)
  const office = use.startsWith('31') && !meeting
  const board = meeting || office || counter
  const reading = code === 'MCK' && n === '4100'
  if (board) {
    const length = Math.min(w - 0.44, office ? 1.21 : counter ? 2.34 : 3.93)
    // Fit a mobile frame where the exterior sash is behind the board.
    // On solid walls the same brackets connect directly to the backing.
    for (const k of [-1, 1]) {
      const u = x + k * length * 0.397
      if (windowBehind) {
        b.box(metal, 0x737574, u, 0.568, edge, 0.052, 1.015, 0.056)
        b.box(metal, ink, u, 0.091, edge, 0.063, 0.049, 0.436)
        for (const end of [-1, 1]) {
          const v = edge + 0.175 * end
          b.rod(metal, ink, [u - 0.026, 0.05, v], [u + 0.026, 0.05, v], 0.046, 7)
        }
        block(u, edge, 0.075, 0.435)
        m.shadow(u, edge, 0.139, 0.478)
      } else {
        for (const height of [1.133, 2.067])
          b.box(metal, ink, u, height, edge + 0.083 * s, 0.068, 0.07, 0.165)
      }
    }
    b.box(metal, ink, x, 1.61, edge, length, 1.169, 0.076)
    b.box(
      plain,
      office ? 0xb69975 : counter ? 0x243234 : 0xe2e6dd,
      x,
      1.61,
      edge - s * 0.041,
      length - 0.071,
      1.095,
      0.016,
    )
    if (meeting) {
      b.box(metal, 0x999995, x, 1.027, edge - s * 0.089, length, 0.05, 0.144)
      for (let i = -1; i < 2; i++)
        b.box(
          plain,
          [0x364d77, 0x373531, 0x923732][i + 1],
          x + i * 0.152,
          1.063,
          edge - s * 0.091,
          0.126,
          0.022,
          0.02,
        )
    } else {
      for (let i = -1; i <= 1; i++) {
        const u = x + i * length * 0.293
        b.box(plain, counter ? 0x344843 : 0xf1ead3, u, 1.61, edge - s * 0.059, length * 0.257, 0.59, 0.01)
        for (let j = 0; j < 6; j++)
          b.box(
            plain,
            counter ? 0xdedac4 : ink,
            u,
            1.79 - 0.068 * j,
            edge - s * 0.071,
            length * (0.192 - ((i + j) % 3) * 0.016),
            j ? 0.012 : 0.041,
            0.008,
          )
      }
    }
  }
  // Departmental conference rooms use the measured envelope to determine
  // leaf count, chairs, projection and the clearance behind the back row.
  if (meeting && w > 3.52 && d > 4.15) {
    const pieces = Math.max(2, Math.min(10, Math.floor((w - 1.84) / 0.783)))
    const length = pieces * 0.783
    const t = z + s * 0.182
    const span = Math.min(1.387, 0.93 + 0.08 * (pieces - 2))
    const dark = code === 'ADM' || code === 'TYD' || code === 'KEY' || code === 'CHC'
    const stripe = dark ? 0x674331 : 0x918981
    b.box(wood, stripe, x, 0.707, t, length + 0.036, 0.071, span + 0.027)
    m.shadow(x, t, length + 0.31, span + 0.23)
    block(x, t, length + 0.04, span + 0.04)
    for (let j = 0; j < pieces; j++) {
      const a = x + (j + 0.5 - pieces * 0.5) * 0.783
      b.box(wood, dark ? 0x9e6545 : 0xd9c6a5, a, 0.752, t, 0.781, 0.038, span)
      if ((j + pieces) % 3 === 0 || j === 1) {
        b.box(metal, ink, a, 0.775, t, 0.237, 0.012, 0.121)
        b.box(metal, 0x90908b, a, 0.781, t, 0.21, 0.007, 0.093)
        for (let k = 0; k < 2; k++) b.box(plain, ink, a - 0.044 + 0.088 * k, 0.785, t, 0.05, 0.007, 0.048)
      }
      for (const k of [-1, 1]) {
        fit.chair(a, t + k * (span * 0.5 + 0.308), k)
        if ((j + k + n.charCodeAt(n.length - 1)) % 5 === 0) {
          b.box(plain, stripe, a, 0.793, t + k * span * 0.294, 0.273, 0.043, 0.331)
          b.box(plain, 0xe4dfd4, a, 0.817, t + k * span * 0.294, 0.254, 0.008, 0.316)
          b.box(plain, ink, a + 0.179, 0.783, t + k * span * 0.294, 0.012, 0.02, 0.152)
        }
      }
    }
    for (let j = 0; j <= Math.ceil(pieces / 3); j++) {
      const u = x + length * 0.78 * (j / Math.ceil(pieces / 3) - 0.5)
      b.box(wood, stripe, u, 0.337, t, 0.117, 0.674, span * 0.76)
      b.box(metal, ink, u, 0.04, t, 0.159, 0.076, span * 0.813)
    }
    if (w > 4.53 && d > 4.8) {
      const sign = Number(n[0]) % 2 ? 1 : -1
      const u = x + sign * (w / 2 - 0.117)
      const screen = Math.min(2.38, d * 0.412)
      b.box(metal, ink, u, 1.624, t, 0.11, screen * 0.56, screen)
      b.box(plain, 0x28303a, u - sign * 0.061, 1.624, t, 0.023, screen * 0.56 - 0.06, screen - 0.06)
      b.box(metal, ink, u, 1.624 + screen * 0.28, t, 0.142, 0.054, 0.171)
      b.box(plain, 0x649474, u - sign * 0.078, 1.624 + screen * 0.28, t, 0.012, 0.022, 0.026)
    }
    if (w > 6.2 && d > 5.41) {
      fit.plant(x + w * 0.5 - 0.566, edge - s * 0.449, 1.044)
      fit.books(x - w * 0.5 + 1.495, edge - s * 0.274, 2.21, true)
    }
    return
  }
  // Four paired banks facing across the aisles. The fifth run holds
  // narrow vertical compartments. The detached ramp-side group is pending.
  if (code === 'MCK' && n === '4200') {
    for (const [i, unit] of mapFiles.entries()) {
      const { x: u, z: v, width: a, depth: length, top, face, drawers, slots } = unit
      const front = u + (face * a) / 2
      const finish = [0x99998a, 0x918975, 0x85847d, 0x9d9a8b][i % 4]
      b.box(metal, ink, u, 0.056, v, a - 0.086, 0.108, length - 0.082)
      b.box(metal, finish, u, (top + 0.106) / 2, v, a - 0.008, top - 0.106, length - 0.007)
      b.box(wood, 0xb08b60, u, top + 0.011, v, a, 0.022, length)
      block(u + face * 0.03, v, a + 0.06, length)
      m.shadow(u, v, a + 0.072, length + 0.06)
      if (drawers) {
        const pitch = (top - 0.114) / drawers
        for (let j = 0; j < drawers; j++) {
          const y = 0.114 + pitch * (j + 0.5)
          b.box(metal, 0xb1ab97, front + face * 0.012, y, v, 0.028, pitch - 0.009, length - 0.052)
          for (const k of [-1, 1])
            b.box(metal, 0x544f47, front + face * 0.041, y, v + k * 0.37, 0.042, 0.022, 0.156)
          b.box(plain, 0xeae4d1, front + face * 0.029, y, v, 0.008, 0.037, 0.205)
        }
      } else if (slots) {
        // The thin returns avoid filling the aisle with the side of one
        // enormous drawer. Rolled media and labels are representative.
        const pitch = length / slots
        for (let j = 0; j < slots; j++) {
          const t = v + (j + 0.5) * pitch - length / 2
          b.box(plain, ink, front + face * 0.002, (top + 0.12) / 2, t, 0.016, top - 0.18, pitch - 0.013)
          for (let k = -1; k <= 1; k++) {
            const h = 0.69 + 0.106 * Math.sin(i + k * 6.94 + j * 2.05)
            b.box(
              wood,
              k === 1 ? 0xbfa57f : 0xe4d9c3,
              front + face * 0.03,
              0.157 + h / 2,
              t + k * 0.052,
              0.04,
              h,
              0.039,
            )
          }
        }
      } else {
        // The slim cabinets are recorded as single objects.
        b.box(metal, 0xb1ab97, front + face * 0.012, (top + 0.12) / 2, v, 0.031, top - 0.155, length - 0.052)
        b.box(metal, ink, front + face * 0.041, top * 0.59, v, 0.038, 0.167, 0.023)
      }
    }
    for (const side of [-1, 1]) fit.books(x + side * w * 0.231, z + s * (d / 2 - 0.564), w * 0.341, true)
    return
  }
  if (stock) {
    const count = Math.max(1, Math.floor((d - 0.43) / 1.94))
    const span = (w - 4.13) / 2
    for (let j = 0; j < count; j++) {
      const t = z + s * (d / 2 - 0.581 - j * 1.94)
      if (span > 1.35) for (const k of [-1, 1]) fit.books(x + k * (0.974 + span / 2), t, span)
      else fit.books(x, t, w - 0.64, w < 4)
    }
    return
  }
  if (counter || office) {
    const tint = code === 'ADM' ? 0x643f29 : code === 'ESJ' ? 0x6a7368 : code === 'HJP' ? 0x51646c : 0x82523b
    const width = Math.min(w - 0.69, counter ? 4 : 2.41)
    const v = z + s * d * 0.136
    b.box(wood, oak, x, 0.438, v, width, 0.866, 0.688)
    b.box(plain, 0xe3d8c5, x, 0.89, v, width + 0.112, 0.066, 0.753)
    block(x, v, width + 0.13, 0.766)
    m.shadow(x, v, width + 0.38, 0.894)
    b.box(metal, ink, x, 0.987, v, 0.372, 0.081, 0.253)
    b.box(metal, ink, x, 1.133, v, 0.089, 0.327, 0.068)
    b.box(plain, ink, x, 1.248, v, 0.56, 0.329, 0.096)
    b.box(plain, 0x718b99, x, 1.25, v + s * 0.051, 0.524, 0.294, 0.018)
    // Service points differ in size. Add a work surface, cables, a file
    // return at one end and a floor-standing printer in the larger offices.
    const hand = n.charCodeAt(n.length - 1) % 2 ? 1 : -1
    for (const t of [-1, 1]) {
      b.box(wood, tint, x + t * (width * 0.5 - 0.082), 0.446, v - s * 0.354, 0.087, 0.826, 0.037)
      b.box(metal, 0x928977, x + t * (width * 0.5 - 0.082), 0.406, v - s * 0.376, 0.008, 0.727, 0.008)
    }
    b.box(wood, tint, x, 0.133, v - s * 0.35, width - 0.035, 0.144, 0.029)
    if (w > 3.25) {
      const left = x + hand * 0.509
      b.box(plain, ink, left, 1.033, v, 0.128, 0.212, 0.125)
      for (let j = -2; j <= 2; j++)
        b.box(
          plain,
          [0x5d6d74, ink, 0x77291a, 0x33313e, 0xae8856][j + 2],
          left + 0.019 * j,
          1.153 + 0.014 * (j % 3),
          v + 0.012 * (j % 2),
          0.013,
          0.149,
          0.014,
        )
      b.box(metal, 0x857e70, x, 0.945, v + s * 0.18, 0.383, 0.021, 0.127)
      for (let j = 0; j < 4; j++) b.box(plain, ink, x, 0.96, v + s * (0.139 + 0.026 * j), 0.343, 0.012, 0.019)
      b.box(plain, ink, x + 0.253, 0.953, v + s * 0.179, 0.065, 0.037, 0.095)
    }
    if (office && w > 4.57 && d > 4.23) {
      const bx = x + hand * (w * 0.5 - 0.471),
        bz = edge - s * 0.373
      b.box(plain, 0xcac8bf, bx, 0.489, bz, 0.653, 0.889, 0.56)
      b.box(metal, ink, bx, 0.963, bz, 0.602, 0.068, 0.51)
      b.box(plain, 0xbcbab4, bx, 1.043, bz, 0.641, 0.107, 0.535)
      b.box(plain, ink, bx, 1.095, bz, 0.445, 0.025, 0.278)
      b.box(plain, 0xe6dfcb, bx + 0.026, 1.115, bz, 0.326, 0.022, 0.217)
      for (let i = 0; i < 3; i++) {
        b.box(plain, 0xaaa79e, bx, 0.193 + i * 0.186, bz - s * 0.284, 0.58, 0.173, 0.015)
        b.box(plain, ink, bx, 0.233 + i * 0.186, bz - s * 0.296, 0.206, 0.022, 0.018)
      }
      b.box(plain, ink, bx, 0.815, bz - s * 0.283, 0.499, 0.137, 0.024)
      b.box(plain, 0xbcd1c5, bx + 0.187, 1.042, bz - s * 0.278, 0.164, 0.067, 0.031)
      block(bx, bz, 0.671, 0.592)
      m.shadow(bx, bz, 0.77, 0.716)
    }
    if (w > 3.2)
      for (const t of [-1, 1]) {
        b.box(plain, 0xe8dfcf, x + t * 0.73, 0.941, v, 0.23, 0.034, 0.311)
        b.box(plain, office ? 0x713b35 : 0x4c766b, x + t * 0.73, 0.965, v, 0.237, 0.014, 0.311)
      }
    if (d > 4.63 && w > 3.42) {
      for (const k of [-1, 1]) fit.chair(x + k * 0.804, v - s * 1.008, -s)
      if (d > 5.77) fit.chair(x, v + s * 0.785, s)
    }
    if (d > 5.67 && w > 5.85) {
      fit.plant(x - w / 2 + 0.57, edge - s * 0.546, 1.07)
      fit.bench(x + Math.sign(x || r.x) * (w / 2 - 0.55), z - s * 0.766, 3)
    }
    return
  }
  const computers = code === 'MCK' && ['1100', '2100P', '2100Q'].includes(n)
  const circle = waiting || r.number === '2101' || r.number === '0201'
  const publicComputers = computers && n === '1100'
  const count = publicComputers ? 4 : Math.max(1, Math.floor((w - 0.48) / (circle ? 4.11 : 3.84)))
  const rows = publicComputers ? 4 : Math.max(1, Math.floor((d - 0.65) / (circle ? 4.51 : 3.98)))
  if (reading) fit.readingCarpet(x, z, w - 0.11, d - 0.11)
  if (w < 3.27 || d < 3.89) {
    if (w > 2.25 && d > 2.77) fit.table(x, z + s * (d / 2 - 0.78), 'computer', -s)
    else fit.chair(x, edge - s * 0.46, s, w > 2.2)
    return
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < count; i++) {
      if (publicComputers && i > 1 && j < 2) continue // L-shaped bank on the first-floor guide.
      const u = x + w * ((i + 0.5) / count - 0.5)
      const v = z + s * ((d - 0.48) * ((j + 0.5) / rows - 0.5) + 0.185)
      if (waiting && (i + j) % 2 === 0) {
        for (const sign of [-1, 1]) fit.chair(u, v + sign * 1.023, sign, true)
        b.box(wood, oak, u, 0.442, v, 1.06, 0.064, 0.624)
        b.box(metal, ink, u, 0.218, v, 0.105, 0.416, 0.151)
        block(u, v, 1.06, 0.63)
        m.shadow(u, v, 1.174, 0.858)
      } else
        fit.table(
          u,
          v,
          computers
            ? 'computer'
            : circle && w / count > 3.87 && d / rows > 4.34
              ? 'round'
              : reading
                ? 'light'
                : 'desk',
          s,
        )
      if (reading) fit.pendant(u, v, 2.476)
    }
  if (w > 6.54 && d > 5.15 && !reading) fit.plant(x - w / 2 + 0.538, z + s * (d / 2 - 0.592), 0.887)
  if (code === 'ESJ' && use === '210D') {
    for (let i = 0; i < 7; i++)
      b.box(
        rug,
        [0xb38c35, 0xb94839, 0x79937d][i % 3],
        x - 0.961 + i * 0.311,
        1.65 - (i % 2) * 0.18,
        edge - s * 0.07,
        0.185,
        0.165,
        0.024,
      )
  }
}
