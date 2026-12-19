import * as T from 'three'
import { projection, type Lectern } from './lecture'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { Seat } from './world'
import type { Hall } from './interiorProgram'

// One instanced mesh per teaching room. Aisle chairs have an adjacent clear
// standing space for visitors and students. Rotate rear-facing halls together
// with their seats, collision boxes, signs and floor elevations.
export function theatre(
  scene: T.Scene,
  parent: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  seats: Seat[],
  barrier: (x: number, z: number, w: number, d: number) => void,
  origin: number,
  rear: number,
  width: number,
  depth: number,
  h: number,
  hall: Hall,
  code: string,
  orientation: 1 | -1 = 1,
) {
  const { plain, wood, metal, rug, lamp } = m
  const b = new Masonry(),
    flip = orientation === 1 ? 0 : Math.PI
  const center = 0
  const block = (x: number, z: number, w: number, d: number) =>
    barrier(origin + orientation * x, orientation * z, w, d)
  const sign = (text: string, x: number, y: number, z: number, w: number, h: number, yaw: number) =>
    m.sign(text, origin + orientation * x, y, orientation * z, w, h, yaw + flip)
  const { capacity, rows, profile } = hall
  const flat = profile === 'flat',
    tiered = profile === 'tiered',
    tyd = code === 'TYD'
  const round = hall.seats === 'round',
    mobile = hall.seats === 'mobile',
    group = hall.seats === 'group'
  const charcoal = 0x252a30,
    gray = hall.color,
    walnut = group ? 0x65554b : 0x855634,
    white = 0xf1f0e9
  const ramp = depth - 4.276,
    bottom = flat ? 0 : tiered ? -rows * 0.136 : tyd ? -2.647 : -ramp * 0.117
  const firstRow = 2.05,
    step = (ramp - 3.01) / (rows - 1)
  const grade = (z: number) =>
    tiered
      ? -0.136 * T.MathUtils.clamp(Math.floor((z - rear - firstRow) / step + 0.5) + 1, 0, rows)
      : bottom * T.MathUtils.clamp((z - rear) / ramp, 0, 1)
  const edge = width / 2,
    front = rear + depth
  const a = center - edge,
    c = center + edge
  if (tiered) {
    let from = rear
    for (let k = 0; k <= rows; k++) {
      const to = k === rows ? rear + ramp : rear + firstRow + step * (k - 0.5)
      const y = -k * 0.136
      b.box(
        rug,
        group ? 0x5b5956 : 0x7f7063,
        0,
        y - 0.085,
        (from + to) / 2,
        width,
        0.17,
        to - from,
        2.272,
      )
      b.box(metal, 0x97774d, 0, y - 0.01, to - 0.019, width, 0.025, 0.041)
      from = to
    }
  } else
    b.face(
      rug,
      0x6f6b66,
      [
        [a, 0, rear],
        [a, bottom, rear + ramp],
        [c, bottom, rear + ramp],
        [c, 0, rear],
      ],
      undefined,
      2.43,
    )
  b.box(
    rug,
    0x6f6b66,
    center,
    bottom - 0.078,
    (front + rear + ramp) / 2,
    width,
    0.156,
    depth - ramp,
    2.43,
  )
  b.box(plain, white, center, h + 0.111, rear + depth / 2, width, 0.222, depth)
  b.box(plain, white, center, (bottom + h) / 2, front - 0.234, width, h - bottom, 0.234)
  for (const side of [-1, 1]) {
    const x = center + side * (edge - 0.23)
    b.box(plain, white, x, (bottom + h) / 2, rear + depth / 2, 0.284, h - bottom, depth)
    block(x, rear + depth / 2, 0.303, depth)
    for (const offset of [0.127, 1.11]) {
      for (const [z1, z2] of [
        [rear, rear + ramp],
        [rear + ramp, front],
      ]) {
        const length = Math.hypot(z2 - z1, grade(z2) - grade(z1))
        const g = new T.BoxGeometry(0.075, 0.166, length)
        b.geometry(
          wood,
          walnut,
          g
            .rotateX(Math.atan2(grade(z1) - grade(z2), z2 - z1))
            .translate(x - side * 0.166, (grade(z1) + grade(z2)) / 2 + offset, (z1 + z2) / 2),
        )
      }
    }
    const bays = Math.round(depth / 2.88)
    for (let j = 0; j < bays; j++) {
      const z = rear + ((j + 0.5) * depth) / bays
      b.box(
        wood,
        walnut,
        x - side * 0.164,
        (grade(z) + h + 1.11) / 2,
        z,
        0.074,
        h - grade(z) - 1.11,
        0.127,
      )
      b.box(metal, charcoal, x - side * 0.287, grade(z) + 2.794, z, 0.224, 0.717, 0.392)
    }
  }
  if (group || round) {
    const r = Math.min(width, depth) * 0.419
    for (const size of [r * 0.79, r]) {
      b.geometry(
        lamp,
        0xf8efde,
        new T.TorusGeometry(size, 0.059, 6, 64)
          .rotateX(Math.PI / 2)
          .translate(0, h - 0.489, rear + depth * 0.492),
      )
    }
    for (let j = 0; j < 46; j++) {
      const angle = (Math.PI * j) / 23
      b.geometry(
        wood,
        walnut,
        new T.BoxGeometry(0.17, 0.92, 0.172)
          .rotateY(-angle)
          .translate(r * Math.cos(angle), h - 0.46, rear + depth * 0.492 + r * Math.sin(angle)),
      )
    }
  }
  const chair = new Masonry()
  // Folded-steel supports, cushions, molded back, armrests and a pale writing tablet.
  if (round || mobile) {
    for (const a of [-1, 1])
      for (const s of [-1, 1]) {
        chair.box(plain, charcoal, a * 0.212, 0.233, s * 0.179, 0.045, 0.386, 0.045)
        chair.box(plain, 0x393b3a, a * 0.212, 0.048, s * 0.179, 0.083, 0.096, 0.083)
      }
  } else {
    chair.box(plain, charcoal, 0, 0.083, 0, 0.478, 0.046, 0.31)
    chair.box(plain, charcoal, 0, 0.214, 0, 0.152, 0.44, 0.152)
  }
  chair.box(plain, gray, 0, 0.448, 0, 0.489, 0.12, 0.451)
  // Molded backs curve at the shoulders, with a slight reclining angle.
  const cushion = new T.Shape()
  cushion.moveTo(-0.247, 0.53)
  cushion.lineTo(0.247, 0.53)
  cushion.lineTo(0.247, 0.841)
  cushion.quadraticCurveTo(0.247, 0.973, 0.131, 0.981)
  cushion.lineTo(-0.131, 0.981)
  cushion.quadraticCurveTo(-0.247, 0.973, -0.247, 0.841)
  cushion.closePath()
  chair.geometry(
    plain,
    gray,
    new T.ExtrudeGeometry(cushion, { depth: 0.093, curveSegments: 3, bevelEnabled: false })
      .rotateX(-0.088)
      .translate(0, 0, -0.213),
  )
  chair.box(plain, charcoal, 0, 0.476, -0.218, 0.446, 0.136, 0.094)
  for (const s of [-1, 1]) {
    chair.box(plain, charcoal, s * 0.264, 0.559, 0.027, 0.057, 0.277, 0.075)
    chair.box(plain, charcoal, s * 0.264, 0.68, 0.033, 0.08, 0.062, 0.409)
  }
  if (hall.seats === 'tablet') {
    chair.box(plain, 0x949299, 0.271, 0.731, 0.267, 0.048, 0.111, 0.127)
    chair.box(plain, 0xc3beb4, 0.163, 0.779, 0.316, 0.264, 0.043, 0.267)
  }
  const source = new T.Group()
  chair.finish(source, 'Tablet chair')
  const mesh = source.children[0] as T.Mesh
  const chairs = new T.InstancedMesh(mesh.geometry, mesh.material, capacity)
  chairs.name = code + ' ' + hall.number + ' · seating'
  const transform = new T.Matrix4()
  let count = 0
  const place = (x: number, z: number, y: number, angle = 0) => {
    transform.makeRotationY(angle).setPosition(x, y, z)
    chairs.setMatrixAt(count, transform)
    if (code === 'HJP' && count % 3 === 1) chairs.setColorAt(count, new T.Color(0.041, 0.042, 0.037))
    count++
  }
  const candidates: Seat[] = []
  if (round) {
    for (let j = 0; j < 5; j++) {
      const n = j % 2 === 0 ? 4 : 5,
        z = rear + 2.412 + (j * (ramp - 4.046)) / 4
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * 5.12
        b.geometry(
          wood,
          0xcfb392,
          new T.CylinderGeometry(0.825, 0.825, 0.085, 24).translate(x, 0.732, z),
        )
        b.rod(metal, charcoal, [x, 0, z], [x, 0.712, z], 0.088, 8)
        block(x, z, 1.59, 1.59)
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3,
            dx = Math.sin(a),
            dz = Math.cos(a),
            u = x + dx * 1.178,
            v = z + dz * 1.178
          place(u, v, 0, a + Math.PI)
          block(u, v, 0.61, 0.61)
          candidates.push({
            x: u,
            y: 0.511,
            z: v,
            yaw: a,
            standX: x + dx * 1.978,
            standZ: z + dz * 1.978,
          })
        }
      }
    }
  } else {
    const banks = capacity / rows > 17 ? 4 : 2
    const max = Math.ceil(capacity / rows / banks)
    const stride = tyd
      ? 0.671
      : Math.min(
          mobile ? 1.028 : group ? 0.817 : 0.785,
          (width - 2.866 - 1.268 * (banks - 1)) / (banks * max),
        )
    const gap = tyd ? 1.302 : 1.251
    const bankWidth = max * stride
    const left = -0.5 * (banks * bankWidth + (banks - 1) * gap)
    const all: Seat[][] = []
    for (let j = 0; j < rows; j++) {
      const z = rear + firstRow + j * step,
        y = grade(z)
      const rowSeats = Math.floor(capacity / rows) + (j < capacity % rows ? 1 : 0)
      const ends: Seat[] = []
      for (let k = 0; k < banks; k++) {
        let n = Math.floor(rowSeats / banks) + (k < rowSeats % banks ? 1 : 0)
        if (tyd) n = (k === 1 || k === 2) && j < 11 ? 7 : 6
        const u = tyd
          ? (k > 1 ? 1 : -1) * ((k === 0 || k === 3 ? 7.023 : 1.026) + (n - 1) * stride * 0.5)
          : left + bankWidth * 0.5 + k * (bankWidth + gap)
        for (let i = 0; i < n; i++) {
          const x = u + (i - (n - 1) / 2) * stride
          place(x, z, y)
          if (i === 0 || i === n - 1) {
            ends.push({
              x,
              y: y + 0.511,
              z,
              yaw: Math.PI,
              standX: x + (i === 0 ? -1 : 1) * (stride * 0.5 + 0.408),
              standZ: z,
            })
          }
        }
        const table = hall.seats !== 'tablet'
        const w = n * stride - 0.031
        block(u, z + (table ? 0.269 : 0.069), w, table ? 1.078 : 0.718)
        if (group || mobile) {
          // Shared work surfaces divide into teams, with light task strips and power outlets.
          const pieces = mobile ? n : Math.max(1, Math.round(n / 3))
          const sw = w / pieces
          for (let i = 0; i < pieces; i++) {
            const x = u + (i - (pieces - 1) * 0.5) * sw
            b.box(wood, group ? 0x654c37 : 0xc6a174, x, y + 0.751, z + 0.551, sw - 0.062, 0.076, 0.517)
            b.box(plain, group ? 0x414448 : 0x797b79, x, y + 0.527, z + 0.746, sw - 0.118, 0.344, 0.069)
            for (const sign of [-1, 1])
              b.box(
                metal,
                charcoal,
                x + sign * (sw / 2 - 0.141),
                y + 0.343,
                z + 0.589,
                0.082,
                0.776,
                0.36,
              )
            if (group) {
              b.box(metal, 0x222425, x, y + 0.801, z + 0.703, 0.322, 0.026, 0.087)
              b.box(lamp, white, x, y + 0.816, z + 0.704, 0.096, 0.009, 0.029)
            }
          }
        } else if (table) {
          b.box(wood, 0xc79f77, u, y + 0.752, z + 0.552, w, 0.083, 0.546)
          b.box(wood, walnut, u, y + 0.53, z + 0.768, w, 0.365, 0.075)
          for (const s of [-1, 1]) {
            b.box(metal, charcoal, u + s * (w / 2 - 0.142), y + 0.339, z + 0.555, 0.092, 0.775, 0.427)
          }
        }
        const x0 = u - w * 0.5,
          x1 = u + w * 0.5
        b.face(plain, 0x474441, [
          [x0, grade(z - 0.239) + 0.009, z - 0.239],
          [x0, grade(z + 0.212) + 0.009, z + 0.212],
          [x1, grade(z + 0.212) + 0.009, z + 0.212],
          [x1, grade(z - 0.239) + 0.009, z - 0.239],
        ])
      }
      all.push(ends)
    }
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < all[j].length; k++) candidates.push(all[(j * (tyd ? 7 : 1) + k * 3) % rows][k])
  }
  for (const q of candidates) {
    seats.push({
      ...q,
      x: origin + orientation * q.x,
      z: q.z * orientation,
      standX: origin + orientation * q.standX,
      standZ: q.standZ * orientation,
      yaw: q.yaw + flip,
    })
  }
  if (count !== chairs.count) throw Error('Incorrect seat count in ' + chairs.name)
  chairs.rotation.y = flip
  chairs.position.x = origin
  scene.add(chairs)
  for (let k = -3; k <= 3; k++) {
    if (mobile && k % 2 !== 0) continue
    const u = center + (k * (width - 0.95)) / 7
    for (let j = 0; j < 4; j++) {
      const z = rear + ((j + 0.5) * depth) / 4
      b.box(metal, 0x9b9c97, u, h - 0.063, z, 0.512, 0.119, depth * 0.2063)
      for (const side of [-1, 1])
        b.box(lamp, white, u + side * 0.104, h - 0.132, z, 0.145, 0.03, depth * 0.201)
    }
  }
  const stage = front - 1.395
  const lectern: Lectern = {
    x: origin + orientation * (mobile ? -2.741 : 0),
    y: mobile ? 0 : bottom + 0.44,
    z: orientation * (mobile ? front - 0.89 : stage + 0.643),
    yaw: flip + Math.PI,
    course: '',
  }
  ;(scene.userData.lecterns ??= []).push(lectern)
  const projectionMaterial = m.screen(projection(code, hall.number, lectern))
  function screen(x: number, y: number, z: number, w: number, h: number) {
    b.face(
      projectionMaterial,
      0xffffff,
      [
        [x + w / 2, y - h / 2, z],
        [x - w / 2, y - h / 2, z],
        [x - w / 2, y + h / 2, z],
        [x + w / 2, y + h / 2, z],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    )
  }
  if (mobile) {
    const z = front - 0.519
    b.box(plain, charcoal, 0, 2.018, z, 5.147, 2.377, 0.114)
    screen(0, 2.018, z - 0.102, 4.977, 2.197)
    for (const s of [-1, 1]) {
      const x = (edge - 1.668) * s
      b.box(metal, charcoal, x, 1.666, z, 2.101, 1.524, 0.092)
      b.box(plain, 0xdce5e0, x, 1.666, z - 0.041, 2.026, 1.441, 0.072)
      b.box(metal, 0x6f7373, x, 0.923, z - 0.096, 2.201, 0.031, 0.11)
    }
    b.box(metal, charcoal, -2.741, 0.541, z - 1.005, 1.003, 1.094, 0.653)
    b.box(wood, walnut, -2.741, 1.127, z - 1.005, 1.145, 0.083, 0.829)
    block(-2.741, z - 1.005, 1.183, 0.847)
    block(0, z, width, 0.302)
    parent.append(b, origin, 0, 0, flip)
    return () => undefined
  }
  b.box(wood, walnut, center, bottom + 0.204, stage, width - 0.911, 0.408, 2.769)
  b.box(wood, 0xb78857, center, bottom + 0.418, stage, width - 0.882, 0.044, 2.83)
  for (let k = 0; k < 2; k++)
    b.box(
      wood,
      walnut,
      center,
      bottom + 0.073 * (k + 1),
      stage - 2.027 + 0.386 * k,
      3.24,
      0.146 * (k + 1),
      0.428,
    )
  if (code === 'MMH') {
    for (const s of [-1, 1])
      for (let i = 0; i < 13; i++) {
        const x = s * (edge - 0.51 - i * 0.155),
          z = front - 3.43 + i * 0.24
        b.box(wood, walnut, x, (h + bottom) / 2, z, 0.328, h - bottom, 0.351)
        b.box(lamp, white, x - s * 0.171, h - 0.34, z, 0.058, 0.019, 0.343)
        block(x, z, 0.361, 0.381)
      }
  }
  for (const s of width > 20 ? [-1, 1] : [0]) {
    const x = center + s * 4.624
    const screenZ = front - 0.483
    b.box(plain, charcoal, x, bottom + (flat ? 2.77 : 3.723), screenZ, 7.393, 4.058, 0.17)
    screen(x, bottom + (flat ? 2.77 : 3.723), screenZ - 0.114, 7.215, 3.896)
    const pz = rear + depth * 0.542
    b.box(metal, charcoal, x, h - 0.497, pz, 0.06, 0.991, 0.06)
    b.box(plain, white, x, h - 1.061, pz, 0.625, 0.236, 0.557)
    b.rod(lamp, white, [x + 0.168, h - 1.061, pz + 0.253], [x + 0.168, h - 1.061, pz + 0.342], 0.09, 12)
    if (s !== 0) b.box(metal, charcoal, center + s * 9.786, bottom + 3.334, screenZ, 0.493, 1.573, 0.644)
  }
  b.box(wood, walnut, center, bottom + 1.003, stage, 0.989, 1.137, 0.622)
  b.box(plain, charcoal, center, bottom + 1.611, stage, 1.162, 0.083, 0.804)
  sign('Maryland', center, bottom + 1.171, stage - 0.325, 0.806, 0.187, Math.PI)
  block(center, stage, 1.144, 0.843)
  block(center, front - 0.291, width, 0.704)
  for (const s of [-1, 1]) block(center + s * (edge / 2 + 0.761), stage - 1.396, edge - 1.557, 0.049)
  parent.append(b, origin, 0, 0, flip)
  return (wx: number, wz: number) => {
    const x = (wx - origin) * orientation,
      z = wz * orientation
    if (Math.abs(x - center) >= edge || z < rear) return undefined
    if (z > stage - 1.419) return bottom + 0.44
    if (Math.abs(x - center) < 1.62 && z > stage - 2.249)
      return bottom + (0.44 * (z - stage + 2.249)) / 0.83
    return grade(z)
  }
}
