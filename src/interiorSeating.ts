import * as T from 'three'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'
import type { Hall } from './interiorProgram'

// All seat locations, including the interior of each 0130 bank, share the
// object used by the player and the moving tablet hardware.
export function seating(
  scene: T.Scene,
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  seats: IndoorSeat[],
  block: (x: number, z: number, w: number, d: number) => void,
  origin: number,
  orientation: 1 | -1,
  rear: number,
  width: number,
  depth: number,
  hall: Hall,
  code: string,
  first: number,
  pitch: number,
  grade: (z: number) => number,
) {
  const { plain, wood, metal } = m,
    { capacity, rows } = hall
  const flip = orientation === 1 ? 0 : Math.PI,
    edge = width / 2
  const tyd = code === 'TYD',
    round = hall.seats === 'round',
    mobile = hall.seats === 'mobile',
    group = hall.seats === 'group',
    fixed = hall.seats === 'tablet'
  const coal = 0x25272b,
    steel = 0x97999b,
    cinema = code === 'JMZ',
    workshop = code === 'ESJ' && !round,
    blackDesk = workshop && hall.number === '2208',
    textile: Record<string, number> = {
      SYM: 0xaa3639,
      MMH: 0x53738b,
      HJP: 0xb6272a,
      KEY: 0x793136,
      SKN: 0x632432,
    },
    woodTrim: Record<string, number> = {
      SYM: 0x986746,
      MMH: 0xd4a569,
      KEY: 0xbf8449,
      SKN: 0xab6835,
    },
    padded = code in textile,
    meshBack = code === 'ESJ' && hall.number !== '1224',
    shell =
      code === 'ESJ' || code === 'WDS' ? 0x25292b : cinema ? 0x242323 : padded ? textile[code] : hall.color
  const chair = new Masonry()
  const half = tyd ? 0.213 : mobile ? 0.211 : 0.225
  // Bent back with a shallow wrap at the flanks, reclining toward the top.
  function shellPoint(side: number, v: number): [number, number, number] {
    return [
      side * half,
      0.492 + v * 0.451 - (v > 0.9 ? 0.05 : 0) * Math.pow(side, 6),
      -0.188 - 0.05 * v + side * side * 0.047,
    ]
  }
  for (let j = 0; j < 6; j++) {
    const a = (j - 3) / 3,
      c = a + 1 / 3
    const back = (u: number, v: number): [number, number, number] => {
      const p = shellPoint(u, v)
      p[2] -= 0.032
      return p
    }
    // A strip of open weave runs inside the rigid ESJ backrest frame.
    const handle = meshBack && j > 0 && j < 5
    const runs = handle
      ? [
          [0, 0.126],
          [0.909, 1],
        ]
      : [[0, 1]]
    for (const [lo, hi] of runs) {
      chair.face(plain, shell, [shellPoint(a, lo), shellPoint(c, lo), shellPoint(c, hi), shellPoint(a, hi)])
      chair.face(plain, workshop ? 0x262829 : padded ? 0x38383a : shell, [
        back(c, lo),
        back(a, lo),
        back(a, hi),
        back(c, hi),
      ])
    }
    if (handle) {
      // Both faces are present so the grid also reads from the lectern.
      for (let k = 0; k < 14; k++) {
        const lo = 0.124 + k * 0.0565,
          hi = lo + 0.038
        const aa = back(a, lo),
          cc = back(c, lo),
          dd = back(c, hi),
          bb = back(a, hi)
        chair.face(plain, 0x393c3e, [cc, aa, bb, dd])
        chair.face(plain, 0x353738, [aa, cc, dd, bb])
      }
      chair.face(plain, coal, [back(c, 0.125), back(c - 0.036, 0.125), back(c - 0.036, 0.93), back(c, 0.93)])
    }
    chair.face(plain, round ? 0x34363a : workshop ? 0x444849 : tyd ? 0x9b9c9b : shell, [
      back(a, 1),
      shellPoint(a, 1),
      shellPoint(c, 1),
      back(c, 1),
    ])
  }
  for (const s of [-1, 1]) {
    chair.box(plain, round ? shell : coal, s * half, 0.59, -0.18, 0.026, 0.286, 0.055)
    chair.box(plain, padded ? 0x303032 : shell, s * half, 0.795, -0.19, 0.024, 0.192, 0.04)
    if (!round)
      chair.rod(
        plain,
        steel,
        [s * (half - 0.018), 0.581, -0.192],
        [s * (half - 0.018), 0.581, -0.22],
        0.012,
        6,
      )
  }
  if (code === 'WDS') {
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        chair.rod(plain, 0x90979d, [0.241 * k, 0.016, 0.216 * j], [0.182 * k, 0.448, 0.173 * j], 0.016, 6)
        chair.rod(plain, coal, [0.241 * k, 0.006, 0.216 * j], [0.241 * k, 0.036, 0.216 * j], 0.02, 6)
      }
  } else if (mobile || round) {
    chair.box(plain, coal, 0, 0.245, 0, 0.08, 0.367, 0.08)
    for (let k = 0; k < 5; k++) {
      const t = (k * 2 * Math.PI) / 5,
        dx = 0.245 * Math.cos(t),
        dz = 0.245 * Math.sin(t)
      chair.rod(plain, steel, [0, 0.147, 0], [dx, 0.085, dz], 0.021, 4)
      chair.rod(plain, coal, [dx - 0.025, 0.041, dz], [dx + 0.025, 0.041, dz], 0.041, 8)
    }
  } else {
    chair.box(plain, coal, 0, 0.029, -0.107, 0.331, 0.042, 0.202)
    chair.box(plain, coal, 0, 0.234, -0.109, 0.091, 0.425, 0.082)
    chair.box(plain, coal, 0, 0.415, -0.124, half * 2 + 0.035, 0.066, 0.084)
    for (const s of [-1, 1]) chair.box(plain, steel, s * 0.131, 0.055, -0.107, 0.025, 0.014, 0.025)
  }
  if (!fixed) {
    // Rolled cushion edge and a separate metal pan. Seat height stays at 0.509 m.
    chair.box(plain, coal, 0, 0.415, 0.012, 2 * half - 0.036, 0.047, 0.396)
    const skin = cinema
      ? 0x813c3a
      : round
        ? 0x99b74f
        : ['1224', '2204'].includes(hall.number)
          ? 0x9f2633
          : shell
    chair.box(plain, skin, 0, 0.468, -0.009, 2 * half, 0.082, 0.364)
    chair.rod(plain, skin, [-half, 0.468, 0.173], [half, 0.468, 0.173], 0.041, 8)
  }
  if (fixed || mobile) {
    chair.box(plain, coal, 0.231, 0.533, -0.088, 0.034, 0.274, 0.064)
    chair.box(plain, coal, 0.232, 0.662, -0.064, 0.041, 0.035, 0.242)
    chair.rod(plain, steel, [0.207, 0.551, -0.042], [0.247, 0.551, -0.042], 0.034, 8)
    if (!fixed) {
      chair.rod(plain, coal, [0.232, 0.66, 0.032], [0.232, 0.729, 0.202], 0.017, 6)
      chair.box(plain, 0xe0d8c8, 0.123, 0.746, 0.281, 0.271, 0.027, 0.264)
    }
  }
  function instances(parts: Masonry, name: string) {
    const group = new T.Group()
    parts.finish(group, name)
    const mesh = group.children[0] as T.Mesh
    const out = new T.InstancedMesh(mesh.geometry, mesh.material, capacity)
    out.name = name
    out.rotation.y = flip
    out.position.x = origin
    scene.add(out)
    return out
  }
  const chairs = instances(chair, code + ' ' + hall.number + ' · seating')
  const positions: T.Matrix4[] = [],
    occupants: IndoorSeat[] = []
  function place(x: number, z: number, angle = 0) {
    const pose = new T.Matrix4().makeRotationY(angle).setPosition(x, grade(z), z)
    const i = positions.length
    chairs.setMatrixAt(i, pose)
    if (padded) chairs.setColorAt(i, new T.Color().setScalar(0.926 + 0.091 * Math.abs(Math.sin(i * 23.9))))
    positions.push(pose)
  }
  const local = (x: number, z: number) => ({
    x: origin + orientation * x,
    z: z * orientation,
  })
  function add(x: number, z: number, yaw: number, u: number, v: number, attrs: Partial<IndoorSeat> = {}) {
    const stand = local(u, v)
    const q = {
      ...local(x, z),
      y: grade(z) + 0.511,
      yaw: yaw + flip,
      standX: stand.x,
      standZ: stand.z,
      room: hall.number,
      ...attrs,
    }
    occupants[positions.length - 1] = q
    seats.push(q)
  }
  const tracks: { left: number; right: number; z: number; slope: number }[] = []
  const rowObstacles: {
    x: number
    z: number
    half: number
    tangent: number
  }[] = []
  if (tyd) {
    // 18 rows. Angled outer banks and a very shallow center chevron.
    // Short returns around the rear columns and two front mobility spaces.
    const stride = 0.504,
      inner = 4.704,
      angle = 0.122
    const woodBand = (x: number, z: number, w: number, tangent: number) => {
      const p = (d: number, t: number): [number, number, number] => {
        const v = z + t + d * tangent
        return [x + d, grade(v) + 0.008, v]
      }
      b.face(plain, 0x473f37, [p(-w / 2, -0.389), p(-w / 2, 0.244), p(w / 2, 0.244), p(w / 2, -0.389)])
      b.face(plain, 0x292724, [p(-w / 2, -0.285), p(-w / 2, 0.077), p(w / 2, 0.077), p(w / 2, -0.285)])
      rowObstacles.push({ x, z: z - 0.113, half: w * 0.5, tangent })
    }
    for (let j = 0; j < rows; j++) {
      const rz = rear + first + j * pitch
      for (let k = -1; k <= 1; k++) {
        const side = k !== 0
        const n = side ? (j === 0 || j === 2 || j === rows - 1 ? 6 : 7) : j >= 5 && j <= 8 ? 15 : 14
        const x0 = side ? k * (inner + (j === 2 ? stride : 0) + (n * stride) / 2) : 0
        const curve = (x: number) => (side ? 0.088 + angle * (Math.abs(x) - inner) : Math.abs(x) * 0.025)
        if (side) woodBand(x0, rz + curve(x0), n * stride, k * angle)
        else
          for (const s of [-1, 1]) {
            const x = s * n * stride * 0.25
            woodBand(x, rz + curve(x), n * stride * 0.5, s * 0.025)
          }
        for (let i = 0; i < n; i++) {
          const x = x0 + (i - (n - 1) * 0.5) * stride,
            z = rz + curve(x)
          const tangent = side ? k * angle : (Math.sign(x) || -1) * 0.025
          const yaw = -Math.atan(tangent)
          place(x, z, yaw)
          const end = i < n / 2 ? -1 : 1
          const aisle = side
            ? k * (k === end ? 8.642 : j === 2 ? 4.906 : 4.194)
            : end * (j === 2 || j === 1 ? 3.861 : 4.169)
          const u = x,
            v = z + pitch * 0.5 - 0.113
          const approach = [local(aisle, v + (aisle - u) * tangent), local(u, v)]
          if (j === 2 && side && k !== end)
            approach.unshift(local(k * 4.157, rz + 0.413), local(k * 4.474, rz + 0.381))
          const middle = Math.floor((n - 1) / 2)
          if (i === middle || i === middle + 1) {
            const path = [...approach.slice(0, -1), local(x0, rz + curve(x0) + pitch * 0.5 - 0.113)]
            for (let p = 1; p < path.length; p++) {
              const a = path[p - 1],
                c = path[p]
              tracks.push({
                left: Math.min(a.x, c.x),
                right: Math.max(a.x, c.x),
                z: a.x < c.x ? a.z : c.z,
                slope: (a.z - c.z) / (a.x - c.x),
              })
            }
          }
          add(x, z, Math.PI + yaw, u, v, {
            row: j + 1,
            bank: k + 2,
            seat: i + 1,
            aisleIndex: Math.min(i, n - 1 - i),
            aisleEnd: end,
            approach,
          })
          // Small enamel number on the back. Digits share the room signage atlas.
          const a = Math.PI + yaw
          m.sign(
            String(i + 1),
            origin + x + Math.sin(a) * 0.273,
            grade(z) + 0.831,
            z + Math.cos(a) * 0.273,
            0.064,
            0.035,
            a,
          )
        }
      }
    }
    for (const s of [-1, 1]) {
      const x = s * 4.36,
        z = rear + first + pitch * 2 - 0.018,
        y = grade(z)
      const h = 3.2
      b.box(plain, 0xe9e3d9, x, (h + y) / 2, z, 0.364, h - y, 0.252)
      b.box(wood, 0x735141, x, y + 0.103, z, 0.397, 0.215, 0.269)
      b.box(plain, 0xe0ded2, x, h - 0.076, z, 0.491, 0.152, 0.502)
      block(x, z, 0.397, 0.27)
    }
  } else if (round) {
    for (let j = 0; j < 5; j++) {
      const n = j % 2 === 0 ? 4 : 5,
        z = rear + 2.281 + j * 3.206
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * 3.434
        b.geometry(metal, 0x878783, new T.CylinderGeometry(0.714, 0.714, 0.061, 28).translate(x, 0.722, z))
        b.geometry(plain, 0xf6f5f1, new T.CylinderGeometry(0.715, 0.715, 0.038, 28).translate(x, 0.752, z))
        b.rod(metal, steel, [x, 0, z], [x, 0.71, z], 0.117, 12)
        b.rod(metal, 0x777674, [x, 0.006, z], [x, 0.033, z], 0.357, 18)
        b.rod(metal, 0x868a8a, [x, 0.765, z], [x, 0.887, z], 0.145, 8)
        b.rod(plain, coal, [x, 0.886, z], [x, 0.899, z], 0.119, 8)
        block(x, z, 1.397, 1.397)
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3,
            dx = Math.sin(a),
            dz = Math.cos(a)
          const u = x + dx * 1.023,
            v = z + dz * 1.023
          b.box(plain, 0x484d51, x + dx * 0.139, 0.82, z + dz * 0.139, 0.067, 0.055, 0.056)
          place(u, v, a + Math.PI)
          block(u, v, 0.532, 0.532)
          add(u, v, a, x + dx * 1.658, z + dz * 1.658, {
            row: j + 1,
            bank: k + 1,
            seat: i + 1,
          })
        }
      }
    }
  } else {
    const bisected = code === 'HJP' || code === 'SKN'
    const banks = mobile || bisected ? 2 : group ? 4 : capacity / rows > 14 ? 3 : 2
    const gap = mobile ? 0.816 : bisected ? 1.436 : group ? 1.197 : 1.012
    const perRow = Math.ceil(capacity / rows)
    const stride = Math.min(
      mobile ? 0.791 : fixed ? 0.642 : 0.827,
      (width - (mobile ? 1.152 : 2.22) - gap * (banks - 1)) / perRow,
    )
    const arc = code === 'KEY' || code === 'MMH'
    for (let j = 0; j < rows; j++) {
      const total = Math.floor(capacity / rows) + (j < capacity % rows ? 1 : 0)
      let left = -(total * stride + (banks - 1) * gap) * 0.5
      for (let k = 0; k < banks; k++) {
        const n =
          code === 'KEY'
            ? k === 1
              ? total - 2 * Math.floor(total * 0.28)
              : Math.floor(total * 0.28)
            : Math.floor(total / banks) + (k < total % banks ? 1 : 0)
        const w = n * stride - 0.022,
          x = left + n * stride * 0.5
        const frontTables = cinema && j >= rows - 3
        const rake = frontTables
          ? (0.18 * x * x) / (edge * edge)
          : code === 'MMH'
            ? (0.47 * x * x) / (edge * edge) - (j ? 0.12 : 0)
            : arc
              ? (0.163 * Math.abs(x)) / edge
              : 0
        const z = rear + first + j * pitch + rake,
          y = grade(z)
        for (let i = 0; i < n; i++) {
          const u = x + (i - (n - 1) / 2) * stride
          const angle = frontTables
            ? (-0.055 * u) / edge
            : code === 'MMH'
              ? (-0.26 * u) / edge
              : arc
                ? (-0.148 * u) / edge
                : 0
          const bend =
            frontTables || code === 'MMH'
              ? ((frontTables ? 0.18 : 0.47) * (u * u - x * x)) / (edge * edge)
              : 0
          place(u, z + bend, angle)
          if (cinema) {
            if (frontTables) {
              for (let band = 0; band < 8; band++)
                b.box(
                  plain,
                  0x121414,
                  u,
                  grade(z + bend) + 0.589 + band * 0.039,
                  z + bend - 0.257,
                  0.314,
                  0.015,
                  0.049,
                )
            } else {
              b.box(m.rug, 0x923f3b, u, y + 0.717, z - 0.145, 0.437, 0.422, 0.099)
              b.box(plain, 0x222222, u, y + 0.718, z - 0.227, 0.447, 0.442, 0.088)
              b.box(metal, 0x232324, u + 0.242, y + 0.531, z, 0.035, 0.263, 0.042)
              b.box(plain, 0x262627, u + 0.242, y + 0.673, z, 0.055, 0.045, 0.33)
            }
          }
          if (i === 0 || i === n - 1) {
            const s = i === 0 ? -1 : 1
            if (woodTrim[code]) {
              const sideX = u + s * (half + 0.023)
              const panel = new Masonry()
              panel.box(wood, woodTrim[code], 0, 0.369, 0, 0.046, 0.611, 0.348, 0.618)
              panel.box(plain, 0x2d2b29, 0, 0.692, 0, 0.063, 0.043, 0.397)
              for (const a of [-1, 1])
                panel.rod(metal, steel, [-0.026, 0.226, a * 0.093], [0.026, 0.226, a * 0.093], 0.012, 6)
              b.append(panel, sideX, grade(z + bend), z + bend, angle)
            }
            const outside = (k === 0 && i === 0) || (k === banks - 1 && i === n - 1)
            const stand = outside ? s * (edge - 0.223 + Math.abs(x) + w / 2) * 0.5 : x + s * (w + gap) * 0.5
            add(u, z + bend, Math.PI + angle, stand, z, {
              row: j + 1,
              bank: k + 1,
              seat: i + 1,
            })
          }
        }
        const table = !mobile && !fixed && (!cinema || frontTables)
        block(x, z + (table ? 0.172 : 0.058), w, table ? 0.966 : 0.62)
        if (frontTables) {
          // The leading three arcs have continuous laminate tabletops in the WRA photos.
          for (let i = 0; i < n; i++) {
            const u = x + (i - (n - 1) * 0.5) * stride,
              v = z + (0.18 * (u * u - x * x)) / (edge * edge),
              base = grade(v)
            const panel = new Masonry()
            panel.box(metal, coal, 0, 0.727, 0.46, stride + 0.008, 0.036, 0.398)
            panel.box(plain, 0xd5c4a8, 0, 0.75, 0.46, stride + 0.008, 0.026, 0.393)
            panel.box(plain, 0xa6957b, 0, 0.599, 0.621, stride + 0.01, 0.216, 0.026)
            if (i === 0 || i === n - 1 || i === Math.floor(n * 0.5)) {
              panel.box(metal, coal, 0, 0.338, 0.447, 0.054, 0.801, 0.127)
              panel.box(metal, coal, 0, -0.042, 0.447, 0.091, 0.05, 0.329)
            }
            b.append(panel, u, base, v, (-0.36 * u) / (edge * edge))
          }
        } else if (table) {
          const pieces = group ? Math.max(1, Math.round(n / 3)) : 1
          for (let i = 0; i < pieces; i++) {
            const sw = w / pieces,
              u = x + (i - (pieces - 1) * 0.5) * sw
            b.box(
              workshop ? plain : wood,
              blackDesk ? 0x38383a : workshop ? 0xd3d4ce : 0xdcbc8e,
              u,
              y + 0.743,
              z + 0.466,
              sw - 0.03,
              0.051,
              0.403,
            )
            b.box(
              plain,
              blackDesk ? 0xe2e0db : workshop ? 0x5b6266 : 0x857e74,
              u,
              y + 0.587,
              z + 0.626,
              sw - 0.081,
              0.239,
              0.044,
            )
            for (const s of [-1, 1])
              b.box(metal, coal, u + s * (sw / 2 - 0.121), y + 0.353, z + 0.499, 0.055, 0.735, 0.202)
            b.box(metal, coal, u, y + 0.773, z + 0.587, 0.285, 0.023, 0.074)
            b.box(m.lamp, 0xfbf9e6, u, y + 0.788, z + 0.587, 0.061, 0.011, 0.027)
          }
        }
        if (padded) {
          const row = (x: number, v: number): [number, number, number] => [x, grade(v) + 0.008, v]
          b.face(plain, 0x393432, [
            row(x - w / 2, z - 0.206),
            row(x - w / 2, z + 0.195),
            row(x + w / 2, z + 0.195),
            row(x + w / 2, z - 0.206),
          ])
        } else if (!mobile) b.box(plain, group ? 0x292b2c : 0x464038, x, y + 0.005, z, w, 0.01, 0.47)
        left += n * stride + gap
      }
    }
  }
  if (positions.length !== capacity) throw Error('Incorrect seat count in ' + chairs.name)
  const blocked = (x: number, wz: number, r: number) => {
    const z = wz * orientation
    if (!tyd || Math.abs(x - origin) > edge || z < rear || z > rear + depth) return false
    for (const q of rowObstacles) {
      const dx = (x - origin) * orientation - q.x
      if (Math.abs(dx) > q.half + r) continue
      if (Math.abs(z - q.z - q.tangent * dx) < 0.156 + r * Math.hypot(1, q.tangent)) return true
    }
    return false
  }

  // The empty row leaves about 3 cm of lateral tolerance around a player.
  // Guide a sideways step along the seating rows, including
  // the jog around the two rear columns. Standing still never moves the player.
  const slideRow = (x: number, z: number, dx: number, dz: number) => {
    if (
      Math.abs(dx) < 0.00001 ||
      Math.abs(dx) < Math.abs(dz) ||
      Math.abs(x - origin) > edge ||
      z * orientation < rear ||
      z * orientation > rear + depth
    )
      return
    const next = x + dx
    for (const path of tracks) {
      if (next < path.left || next > path.right) continue
      const correction = path.z + (next - path.left) * path.slope - z
      if (Math.abs(correction) > 0.092) continue
      const amount = Math.min(1, Math.hypot(dx, dz) / Math.hypot(dx, correction))
      return { x: x + dx * amount, z: z + correction * amount }
    }
  }
  let update = (_time: number) => {}
  if (fixed) {
    const cushion = new Masonry(),
      tablet = new Masonry()
    cushion.box(plain, tyd ? 0x626569 : padded ? shell : coal, 0, -0.016, 0.057, 0.416, 0.065, 0.305)
    cushion.box(plain, tyd ? 0x939695 : shell, 0, 0.018, 0.063, 0.424, 0.061, 0.316)
    if (!tyd) cushion.rod(plain, shell, [-0.211, 0.002, 0.215], [0.211, 0.002, 0.215], 0.044, 8)
    tablet.box(plain, tyd ? 0xb7a183 : coal, -0.117, 0.009, 0.143, 0.241, 0.024, 0.28)
    tablet.box(plain, coal, -0.094, -0.012, 0.12, 0.161, 0.021, 0.211)
    tablet.box(plain, steel, 0, -0.049, 0.016, 0.031, 0.128, 0.044)
    const pads = instances(cushion, 'Hinged cushions')
    const desks = instances(tablet, 'Tablet arms')
    const transform = new T.Matrix4(),
      hinge = new T.Matrix4(),
      turn = new T.Matrix4()
    const states = new Float32Array(capacity).fill(-1)
    let lastTime = -1
    update = (time: number) => {
      let change = false
      const dt = lastTime < 0 ? 1 : T.MathUtils.clamp(time - lastTime, 0, 0.1)
      lastTime = time
      for (let i = 0; i < capacity; i++) {
        const old = states[i],
          target = occupants[i]?.occupied ? 1 : 0
        if (old === target) continue
        const value = old < 0 ? target : T.MathUtils.clamp(target, old - dt * 3.4, old + dt * 3.4)
        states[i] = value
        change = true
        transform
          .copy(positions[i])
          .multiply(hinge.makeTranslation(0, 0.445, -0.094))
          .multiply(turn.makeRotationX(-1.455 * (1 - value)))
        pads.setMatrixAt(i, transform)
        transform
          .copy(positions[i])
          .multiply(hinge.makeTranslation(0.236, 0.733, 0.011))
          .multiply(turn.makeRotationZ(1.53 * (1 - value)))
          .multiply(hinge.makeRotationY(1.53 * (value - 1)))
        desks.setMatrixAt(i, transform)
      }
      if (change) pads.instanceMatrix.needsUpdate = desks.instanceMatrix.needsUpdate = true
    }
    update(0)
  }
  return { blocked, update, slideRow: tyd ? slideRow : undefined }
}
