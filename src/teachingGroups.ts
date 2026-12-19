import * as T from 'three'
import { Masonry, type Point } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'

type Finish = ReturnType<typeof interiorMaterials>
type Format = 'round' | 'media' | 'eyeTable'
type Block = (x: number, z: number, w: number, d: number) => void

// The instructor and AV end is positive v. The left and right banks stay in
// the same coordinate frame even where the door is on the opposite wall.
export function teachingGroups(
  b: Masonry,
  m: Finish,
  seats: IndoorSeat[],
  block: Block,
  x: number,
  s: number,
  w: number,
  depth: number,
  cross: number,
  h: number,
  code: string,
  number: string,
  capacity: number,
  style: Format,
  scene?: T.Scene,
): void {
  const { plain, metal, wood, lamp } = m
  const round = style === 'round',
    media = style === 'media'
  const linked = code === 'JMZ' && style === 'eyeTable'
  const ink = 0x303236,
    chrome = 0x8d9394
  const edge = w / 2,
    end = depth - 1.58,
    roomSeed = parseInt(number.replace(/\D/g, ''), 10) || 0
  const az = (v: number) => s * (cross + v)
  function solid(u: number, v: number, width: number, length: number) {
    block(x + u, az(v), width, length)
    m.shadow(x + u, az(v), width, length)
  }
  const patterson = code === 'HJP',
    sled = code === 'MMH'
  const shell = media ? 0x282b30 : linked ? 0x848783 : sled ? 0xb33736 : patterson ? 0x292b2c : 0xb62730
  const fabric = media
    ? number === 'B0320'
      ? 0x282b30
      : 0x853247
    : linked
      ? 0x777a78
      : patterson
        ? 0x353738
        : sled
          ? 0xa22a32
          : shell
  const prototype = groupChair(m, shell, fabric, round && code === 'ESJ', media, sled, patterson)

  // With a scene, keep a single chair mesh on the GPU and instance all
  // positions. The geometry-only route also supports headless floor planning.
  let chairs: T.InstancedMesh | undefined,
    seatIndex = 0
  if (scene) {
    const group = new T.Group()
    prototype.finish(group, 'Seminar chair')
    const base = group.children[0] as T.Mesh
    chairs = new T.InstancedMesh(base.geometry, base.material, capacity)
    chairs.name = code + ' ' + number + ' · seating'
    scene.add(chairs)
  }
  // An access point is on the clear side of the chair, next to the middle
  // aisle. Reserve one or two places in each bank for use by the player.
  function chair(u: number, v: number, du: number, dv: number, access?: number) {
    // Floor contacts stay on their planned grid while the swivel seats have
    // slightly different resting angles. The camera uses that same heading.
    const yaw = Math.atan2(du, dv * s) + (sled ? 0 : 0.081 * Math.sin(u * 8.144 + v * 6.978 + roomSeed))
    if (chairs)
      chairs.setMatrixAt(seatIndex++, new T.Matrix4().makeRotationY(yaw).setPosition(x + u, 0, az(v)))
    else b.append(prototype, x + u, 0, az(v), yaw)
    const size = media ? 0.558 : 0.49
    solid(u, v, size, size)
    if (access !== undefined) {
      seats.push({
        x: x + u,
        z: az(v),
        y: 0.48,
        yaw,
        standX: x + access,
        standZ: az(v),
      })
    }
  }
  function outlet(a: Masonry, u: number, y: number, v: number) {
    a.box(metal, 0x626365, u, y, v, 0.182, 0.014, 0.082)
    for (const k of [-1, 1]) a.box(plain, ink, u + k * 0.054, y + 0.008, v, 0.044, 0.006, 0.036)
    a.box(lamp, 0x91c191, u, y + 0.009, v, 0.008, 0.005, 0.009)
  }
  function station(u: number, v: number) {
    // A small offset teaching station keeps the centerline walkable.
    b.box(wood, 0xae835f, x + u, 0.475, az(v), 0.833, 0.94, 0.457)
    b.box(metal, ink, x + u, 0.982, az(v), 0.912, 0.057, 0.534)
    b.box(metal, ink, x + u, 0.081, az(v), 0.853, 0.148, 0.473)
    b.box(plain, 0x36393a, x + u, 0.56, az(v - 0.236), 0.687, 0.511, 0.021)
    for (let k = 0; k < 5; k++)
      b.box(metal, 0x232728, x + u, 0.727 - k * 0.081, az(v - 0.251), 0.59, 0.046, 0.015)
    b.box(metal, ink, x + u, 1.137, az(v), 0.049, 0.281, 0.051)
    b.box(plain, ink, x + u, 1.293, az(v), 0.547, 0.326, 0.042)
    b.box(plain, 0x364951, x + u, 1.293, az(v + 0.023), 0.518, 0.291, 0.011)
    b.box(metal, ink, x + u, 1.029, az(v + 0.161), 0.387, 0.025, 0.116)
    solid(u, v, 0.914, 0.535)
  }
  // The Provost's ESJ 6Round guide specifies a screen on every wall. The
  // 25Live layouts for HJP show a second projection wall in 2242 and smaller
  // writing panels in 2217. Keep the rear roller above the door casing.
  function groupDisplays(rows: number) {
    const esj = code === 'ESJ'
    const center = az(depth / 2)
    if (esj || (patterson && number === '2217')) {
      const count = esj ? rows : 3
      const span = esj ? Math.min(2.693, (depth - 0.98) / count - 0.194) : 1.234
      for (const side of [-1, 1]) {
        const u = x + side * (w / 2 - 0.153)
        for (let i = 0; i < count; i++) {
          const z = az(0.49 + (i + 0.5) * (depth - 0.98) / count)
          b.box(metal, 0x979a97, u, 1.546, z, 0.049, 1.077, span)
          b.box(plain, 0xedece5, u - side * 0.027, 1.546, z, 0.017, 1.026, span - 0.051)
          b.box(metal, 0x979a97, u - side * 0.054, 1.018, z, 0.113, 0.026, span)
        }
      }
    }
    if (!esj && !(patterson && number === '2242')) return
    const span = Math.min(3.156, Math.min(w, depth) * 0.288)
    const screen = (u: number, z: number, yaw: number, distance: number, drop: number) => {
      const a = new Masonry()
      // Local +Z faces into the room. Hang the lens toward the screen.
      const top = h - 0.527
      a.box(metal, 0xadada9, 0, top + 0.064, 0, span + 0.199, 0.144, 0.167)
      a.box(plain, 0xf2f1eb, 0, top - drop / 2, 0, span, drop, 0.019)
      a.box(metal, 0x36393a, 0, top - drop, 0, span + 0.032, 0.032, 0.044)
      for (const side of [-1, 1])
        a.box(metal, 0x686b6a, side * (span / 2 - 0.12), h - 0.202, 0, 0.046, 0.404, 0.055)
      a.box(metal, 0x777b78, 0, h - 0.286, distance, 0.042, 0.572, 0.042)
      a.box(plain, 0xe5e7e6, 0, h - 0.592, distance, 0.448, 0.138, 0.34)
      a.rod(
        metal,
        0x24282b,
        [0.113, h - 0.592, distance - 0.157],
        [0.113, h - 0.592, distance - 0.201],
        0.046,
        10,
      )
      b.append(a, u, 0, z, yaw)
    }
    if (esj) {
      const topClearance = h - 0.527 - 3.15
      screen(x, az(depth - 0.61), s > 0 ? Math.PI : 0, depth * 0.255, 0.843)
      screen(x, az(0.285), s > 0 ? 0 : Math.PI, depth * 0.255, Math.min(0.87, topClearance))
    }
    for (const side of esj ? [-1, 1] : [1])
      screen(x + side * (w / 2 - 0.289), center, (-side * Math.PI) / 2, w * 0.255, esj ? 1.146 : span * 0.563)
  }
  if (round) {
    const groups = Math.ceil(capacity / 6)
    const four = groups >= 9 && w >= 10.4
    const rows = four ? Math.ceil((groups + 1) / 4) + (depth > 21 ? 1 : 0) : Math.ceil(groups / 2)
    groupDisplays(rows)
    const pitch = (end - 1.06) / rows
    const centerGap = 1.21
    const spacing = (w - 0.668 - centerGap) / (four ? 4 : 2)
    const r = Math.min(
      patterson ? 0.769 : 0.713,
      (spacing / 2 - 0.372) / 0.866 - 0.284,
      pitch / 2 - 0.335 - 0.284,
    )
    const radius = Math.max(0.58, r),
      reach = radius + 0.284
    const table = new Masonry()
    table.rod(metal, 0x8a8983, [0, 0.012, 0], [0, 0.039, 0], 0.33, 16)
    table.rod(metal, chrome, [0, 0.038, 0], [0, 0.709, 0], 0.092, 8)
    table.rod(plain, patterson ? 0x665446 : 0x898886, [0, 0.701, 0], [0, 0.742, 0], radius, 32)
    table.rod(
      patterson ? wood : plain,
      patterson ? 0xe6c292 : 0xf1f0ed,
      [0, 0.742, 0],
      [0, 0.767, 0],
      radius + 0.003,
      32,
    )
    if (patterson) {
      // A shared central power pod protrudes above the maple laminate. Give
      // each seat an individual connection and keep the cable within the pier.
      table.rod(metal, 0x666762, [0, 0.767, 0], [0, 0.786, 0], 0.156, 24)
      table.rod(metal, 0x777a76, [0, 0.785, 0], [0, 0.881, 0], 0.148, 6)
      table.rod(plain, 0x444747, [0, 0.881, 0], [0, 0.892, 0], 0.147, 6)
      for (let k = 0; k < 6; k++) {
        const port = new Masonry()
        port.box(plain, 0x242526, 0, 0.832, 0.13, 0.086, 0.057, 0.012)
        for (const j of [-1, 1]) port.box(metal, 0x7d827d, j * 0.011, 0.835, 0.138, 0.004, 0.017, 0.006)
        port.box(plain, 0x080808, 0, 0.813, 0.138, 0.011, 0.006, 0.004)
        port.box(lamp, 0x8fa575, 0.031, 0.845, 0.139, 0.007, 0.007, 0.005)
        table.append(port, 0, 0, 0, (k * Math.PI) / 3 + Math.PI / 6)
      }
    } else {
      table.rod(metal, 0x878882, [0, 0.767, 0], [0, 0.781, 0], 0.131, 12)
      outlet(table, 0, 0.785, 0)
    }
    let left = capacity
    const teachingRow = Math.floor((rows - 1) / 2)
    // Keep the two outer lines continuous. Stagger inner tables about the
    // central console and leave a larger opening in the first cross aisle.
    const inside = groups - 2 * rows
    const from = 1.06 + pitch * 0.5
    const innerSlots = Array.from({ length: rows }, (_, j) => j).sort(
      (a, b) => Math.abs(a - teachingRow) - Math.abs(b - teachingRow),
    )
    const inner: number[][] = []
    for (let pass = 0; pass < 2; pass++)
      for (const j of innerSlots) {
        const a = (j % 2 ? 1 : -1) * (pass ? 1 : -1)
        if (j === teachingRow && a === -1) continue
        if (inner.length < inside) inner.push([j, a])
      }
    for (let j = 0; j < rows; j++)
      for (const a of [-1, 1]) {
        const hasInner = four && inner.some(([row, side]) => row === j && side === a)
        const emptyForStation = j === teachingRow && a === -1
        if (!four && groups < rows * 2 && emptyForStation) continue
        for (const near of hasInner ? [false, true] : [false]) {
          if (!left) break
          const dist = four
            ? hasInner || emptyForStation
              ? centerGap / 2 + spacing * (near ? 0.5 : 1.5)
              : edge * 0.571
            : Math.min(edge - 1.57, Math.max(2.655, edge * 0.486))
          const u = a * dist,
            v = from + j * pitch + (four && hasInner ? (near ? 0.174 : -0.174) : 0)
          b.append(table, x + u, 0, az(v), 0)
          solid(u, v, radius * 1.94, radius * 1.94)
          const count = Math.min(left, 6)
          for (let i = 0; i < count; i++) {
            const t = (i * 2 * Math.PI) / count
            const du = Math.sin(t),
              dv = Math.cos(t)
            const distance = reach + 0.023 * Math.sin((i + 1) * 5.28 + j * 1.343 + u)
            const cu = u + du * distance,
              cv = v + dv * distance
            const onAisle = (!hasInner || near) && !emptyForStation && i === (a < 0 ? 1 : 5)
            chair(cu, cv, du, dv, onAisle ? cu - a * 0.718 : undefined)
          }
          left -= count
        }
      }
    station(four ? -centerGap / 2 - spacing * 0.5 : -1.205, from + teachingRow * pitch)
    if (code === 'ESJ') {
      // Double-sided writing surfaces on A-frames seen in UMD's 6Round guide.
      const board = new Masonry()
      board.box(metal, 0x969c9a, 0, 1.327, 0, 1.219, 1.341, 0.052)
      board.box(plain, 0xf1f3ef, 0, 1.327, 0, 1.177, 1.302, 0.059)
      for (const k of [-1, 1]) {
        board.box(metal, 0xabb1b3, 0, 0.707, k * 0.052, 1.146, 0.029, 0.064)
        board.box(plain, k > 0 ? 0x913737 : 0x434744, k * 0.36, 0.74, k * 0.056, 0.128, 0.029, 0.02)
        const u = 0.605 * k
        for (const j of [-1, 1]) {
          board.rod(metal, 0xc2c7c7, [u, 0.102, j * 0.208], [u, 0.922, 0], 0.025, 5)
          board.box(plain, ink, u, 0.057, j * 0.21, 0.057, 0.078, 0.068)
        }
        board.box(metal, 0x969d9b, u, 0.105, 0, 0.063, 0.048, 0.474)
      }
      for (const side of [-1, 1]) {
        // Wheel the boards up against a sidewall in the open interval
        // between two table rows. The first row stays visible from the door.
        const v = 1.06 + (side < 0 ? 1 : rows - 1) * pitch
        const u = side * (edge - 0.666)
        b.append(board, x + u, 0, az(v), side * (Math.PI * 0.5 - 0.214 * s))
        solid(u, v, 0.793, 1.387)
        if (depth > 19) {
          const extra = 1.06 + (side < 0 ? rows - 2 : 2) * pitch
          b.append(board, x + u, 0, az(extra), side * (Math.PI * 0.5 + 0.187 * s))
          solid(u, extra, 0.79, 1.366)
        }
      }
    }
    return
  }
  if (media) {
    // Six places at a peninsula. One monitor and base unit serve a team.
    const rows = Math.ceil(capacity / 12)
    const pitch = (end - 1.04) / rows
    const length = Math.min(3.23, edge - 1.036)
    const slab = 0.979,
      offset = slab / 2 + 0.306,
      first = edge - 0.305
    const centerWood = number === '2309'
    const desk = new Masonry()
    // Both semicircular ends and the underside are visible when seated.
    const top: Point[] = [],
      radius = slab * 0.5
    for (const side of [-1, 1])
      for (let k = 0; k <= 12; k++) {
        const t = (k * Math.PI) / 12
        top.push([side * (length * 0.5 - radius + radius * Math.sin(t)), 0.7595, side * radius * Math.cos(t)])
      }
    desk.face(centerWood ? plain : wood, centerWood ? 0xf2f1eb : 0xd6b384, top)
    desk.face(plain, 0xbab9b2, top.map(([x, , z]): Point => [x, 0.706, z]).reverse())
    for (let i = 0; i < top.length; i++) {
      const u = top[i],
        v = top[(i + 1) % top.length]
      desk.face(plain, 0xdddcd7, [[u[0], 0.706, u[2]], [v[0], 0.706, v[2]], v, u])
    }
    desk.box(plain, ink, -length * 0.5 + 0.073, 0.401, 0, 0.13, 0.686, 0.535)
    desk.box(metal, chrome, -length * 0.5 + 0.016, 1.13, 0, 0.088, 0.89, 0.127)
    desk.box(plain, ink, -length * 0.5 + 0.084, 1.531, 0, 0.087, 0.768, 1.312)
    desk.box(plain, 0x1f292d, -length * 0.5 + 0.134, 1.531, 0, 0.018, 0.718, 1.257)
    desk.box(lamp, 0x8cdf95, -length * 0.5 + 0.146, 1.173, -0.561, 0.011, 0.012, 0.022)
    desk.box(plain, 0x49484b, -length * 0.5 + 0.24, 0.812, 0, 0.276, 0.106, 0.311)
    desk.box(plain, ink, -length * 0.5 + 0.39, 0.816, 0, 0.026, 0.052, 0.249)
    desk.box(plain, ink, -length * 0.5 + 0.513, 0.774, 0, 0.148, 0.022, 0.396)
    for (const a of [-1, 1]) {
      const t = a * (length / 2 - 0.254)
      desk.box(metal, chrome, t, 0.356, 0, 0.074, 0.654, 0.071)
      desk.box(metal, 0x888983, t, 0.057, 0, 0.099, 0.063, 0.823)
      for (const end of [-1, 1]) desk.box(plain, ink, t, 0.031, end * 0.383, 0.071, 0.054, 0.083)
      outlet(desk, a * 0.433, 0.765, 0)
    }
    let left = capacity
    for (let j = 0; j < rows; j++)
      for (const a of [-1, 1]) {
        if (!left) continue
        const u = a * (first - length * 0.5),
          v = 1.04 + (j + 0.5) * pitch
        b.append(desk, x + u, 0, az(v), a === 1 ? Math.PI : 0)
        solid(u, v, length, slab)
        if (number === 'B0320') {
          // In B0320 the writing surfaces are above the displays. In
          // 2309 they alternate with the monitors at standing height.
          const wall = x + a * (edge - 0.184)
          const span = Math.min(pitch - 0.15, 2.414)
          b.box(metal, chrome, wall, 2.472, az(v), 0.052, 0.965, span)
          b.box(plain, 0xf2f3f0, wall - a * 0.032, 2.472, az(v), 0.017, 0.921, span - 0.048)
          b.box(metal, 0x9b9f9d, wall - a * 0.045, 1.997, az(v), 0.085, 0.026, span)
        } else if (j + 1 < rows) {
          const z = az(v + pitch * 0.5),
            span = Math.min(pitch - 1.48, 2.284),
            u = x + a * (edge - 0.23)
          b.box(metal, chrome, u, 1.57, z, 0.057, 1.399, span)
          b.box(plain, 0xf2f3f0, u - a * 0.031, 1.57, z, 0.023, 1.35, span - 0.045)
          b.box(metal, 0x9b9f9d, u - a * 0.079, 0.916, z, 0.091, 0.028, span - 0.064)
          b.box(plain, 0x423a36, u - a * 0.093, 0.957, z - 0.277, 0.059, 0.053, 0.131)
          b.box(plain, 0xdad6cf, u - a * 0.087, 0.943, z + 0.215, 0.017, 0.025, 0.128)
        }
        // Movable worktables between the two banks on wider floor plates.
        if (first - length > 3.148 && j > 0 && j + 1 < rows) {
          const span = Math.min(2.664, first - length - 1.922)
          const center = a * (0.936 + span * 0.5)
          mobileTable(b, m, x + center, az(v), span, 0.676, centerWood ? 0xe0bb86 : 0xe4e0d8, centerWood)
          solid(center, v, span, 0.676)
        }
        for (const k of [-1, 1])
          for (let i = 0; i < 3 && left; i++) {
            const cu = a * (first - length + 0.416 + i * ((length - 1.082) / 2)),
              cv = v + k * offset
            chair(cu, cv, 0, k, i === 0 && k === -1 ? cu - a * 0.731 : undefined)
            left--
          }
      }
    return
  }
  // Eye2Eye uses mobile rectangular tables, coupled into long runs in
  // Jiménez 0205. Shorter tables seat opposite pairs in Marie Mount.
  if (linked) {
    const rows = Math.ceil(capacity / 7)
    const pitch = (end - 1.012) / rows
    const places = Math.ceil(capacity / rows / 2)
    const stride = Math.min(0.863, (edge - 0.993) / places)
    for (let j = 0; j < rows; j++) {
      const total = Math.floor(capacity / rows) + (j < capacity % rows ? 1 : 0)
      for (const a of [-1, 1]) {
        const count = a < 0 ? Math.ceil(total / 2) : Math.floor(total / 2)
        const length = count * stride,
          v = 1.012 + (j + 0.5) * pitch
        const u = a * (0.647 + length * 0.5)
        const parts = Math.ceil(count / 2)
        for (let k = 0; k < parts; k++)
          mobileTable(
            b,
            m,
            x + u + ((k - (parts - 1) * 0.5) * length) / parts,
            az(v),
            length / parts - 0.018,
            0.646,
            0xc4c5c4,
          )
        solid(u, v, length, 0.646)
        for (let i = 0; i < count; i++) {
          const cu = a * (0.647 + (i + 0.5) * stride)
          chair(cu, v - 0.614, 0, -1, i === 0 ? cu - a * 0.732 : undefined)
        }
      }
    }
  } else {
    const rows = Math.ceil(capacity / 8),
      pitch = (end - 0.989) / rows
    let left = capacity
    for (let j = 0; j < rows; j++)
      for (const a of [-1, 1]) {
        if (!left) continue
        const u = a * (edge * 0.43),
          v = 0.989 + (j + 0.5) * pitch
        mobileTable(b, m, x + u, az(v), 1.872, 0.847, 0xe7c397, true)
        solid(u, v, 1.872, 0.847)
        for (const k of [-1, 1])
          for (const i of [-1, 1]) {
            if (!left) break
            const cu = u + 0.454 * i
            chair(cu, v + k * 0.743, 0, k, i === -a && k === -1 ? cu - a * 0.748 : undefined)
            left--
          }
      }
  }
}

function mobileTable(
  b: Masonry,
  m: Finish,
  x: number,
  z: number,
  w: number,
  d: number,
  tint: number,
  maple = false,
) {
  const { metal, plain } = m
  b.box(metal, 0x65696a, x, 0.707, z, w, 0.031, d)
  b.box(maple ? m.wood : plain, tint, x, 0.739, z, w, 0.037, d, 1.16)
  b.box(metal, 0x7c8284, x, 0.502, z, w - 0.238, 0.119, 0.041)
  for (const a of [-1, 1]) {
    const u = x + a * (w * 0.5 - 0.127)
    b.box(metal, 0x939896, u, 0.391, z, 0.069, 0.643, 0.076)
    b.box(metal, 0x8e9699, u, 0.071, z, 0.077, 0.043, d - 0.019)
    for (const k of [-1, 1]) b.box(plain, 0x34363a, u, 0.036, z + k * (d / 2 - 0.062), 0.053, 0.071, 0.069)
  }
}

// One reusable shell per room. The front of the chair is local -Z.
function groupChair(
  m: Finish,
  shell: number,
  pad: number,
  handle: boolean,
  media: boolean,
  sled: boolean,
  task: boolean,
) {
  const a = new Masonry(),
    { plain } = m
  const rim = 0x28292b
  const p = (u: number, v: number, q = 0): Point => [
    u * (0.203 + 0.029 * v),
    0.457 + 0.444 * v - 0.054 * Math.pow(Math.abs(u), 6) * v,
    0.183 + 0.085 * v - 0.064 * u * u + q,
  ]
  for (let k = 0; k < 6; k++) {
    const u = (k - 3) / 3,
      t = u + 1 / 3
    const opening = (handle || sled) && (k === 2 || k === 3)
    const runs = opening
      ? [
          [0, 0.738],
          [0.863, 1],
        ]
      : [[0, 1]]
    for (const [lo, hi] of runs) {
      a.face(plain, shell, [p(u, lo), p(t, lo), p(t, hi), p(u, hi)])
      a.face(plain, shell, [p(t, lo, -0.023), p(u, lo, -0.023), p(u, hi, -0.023), p(t, hi, -0.023)])
    }
    a.face(plain, shell, [p(u, 1), p(t, 1), p(t, 1, -0.023), p(u, 1, -0.023)])
    if (opening) {
      a.face(plain, shell, [p(u, 0.738), p(t, 0.738), p(t, 0.738, -0.023), p(u, 0.738, -0.023)])
      a.face(plain, shell, [p(t, 0.863), p(u, 0.863), p(u, 0.863, -0.023), p(t, 0.863, -0.023)])
    }
  }
  for (const side of [-1, 1]) {
    const ends = [p(side, 0), p(side, 0, -0.023), p(side, 1, -0.023), p(side, 1)]
    a.face(plain, shell, side < 0 ? ends.reverse() : ends)
  }
  a.box(plain, rim, 0, 0.403, 0, 0.387, 0.059, 0.346)
  a.box(plain, pad, 0, 0.447, -0.019, 0.438, 0.064, 0.371)
  a.rod(plain, pad, [-0.219, 0.446, -0.201], [0.219, 0.446, -0.201], 0.032, 7)
  if (sled) {
    // Continuous bent steel skids with two narrow floor glides per side.
    for (const a0 of [-1, 1]) {
      const u = 0.215 * a0
      a.rod(plain, 0x969b9b, [u, 0.038, -0.214], [u, 0.038, 0.198], 0.017, 7)
      a.rod(plain, 0x969b9b, [u, 0.038, -0.214], [u, 0.419, -0.131], 0.017, 7)
      a.rod(plain, 0x969b9b, [u, 0.038, 0.198], [u, 0.421, 0.132], 0.017, 7)
      a.rod(plain, 0x969b9b, [u, 0.411, 0.132], [u, 0.411, -0.13], 0.017, 7)
      for (const k of [-1, 1]) a.box(plain, rim, u, 0.026, 0.146 * k, 0.044, 0.041, 0.059)
    }
    return a
  }
  if (media || task) {
    for (const k of [-1, 1]) {
      a.rod(plain, rim, [k * 0.233, 0.443, 0.097], [k * 0.244, 0.635, 0.038], 0.012, 5)
      a.box(plain, rim, k * 0.244, 0.64, 0, 0.041, 0.033, 0.261)
    }
  }
  if (task) {
    a.box(plain, 0x1b1d1d, 0, 0.578, 0.223, 0.075, 0.302, 0.043)
    a.box(plain, 0x202224, 0, 0.641, 0.247, 0.266, 0.074, 0.031)
    a.rod(plain, rim, [0, 0.344, 0], [0.165, 0.335, -0.042], 0.011, 6)
    a.box(plain, 0x27292b, 0.172, 0.331, -0.041, 0.082, 0.025, 0.051)
    a.rod(plain, rim, [0, 0.092, 0], [0, 0.231, 0], 0.068, 9)
  }
  a.rod(plain, 0x646569, [0, 0.082, 0], [0, 0.391, 0], 0.043, 7)
  for (let k = 0; k < 5; k++) {
    const t = k * Math.PI * 0.4,
      u = 0.218 * Math.cos(t),
      v = 0.218 * Math.sin(t)
    a.rod(plain, rim, [0, 0.122, 0], [u, 0.059, v], 0.019, 4)
    a.rod(plain, 0x222327, [u - 0.02, 0.034, v], [u + 0.02, 0.034, v], 0.034, 6)
  }
  return a
}
