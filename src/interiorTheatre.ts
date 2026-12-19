import * as T from 'three'
import { projection, type Lectern } from './lecture'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'
import { seating } from './interiorSeating'
import type { Hall } from './interiorProgram'

// Room-local +Z points toward the instructor. Reflect the whole layout when the hall is on the opposite side of the concourse.
export function theatre(
  scene: T.Scene,
  parent: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  seats: IndoorSeat[],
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
  const { rows, profile } = hall
  const flat = profile === 'flat',
    tiered = profile === 'tiered',
    tyd = code === 'TYD'
  const round = hall.seats === 'round',
    mobile = hall.seats === 'mobile',
    group = hall.seats === 'group'
  const charcoal = 0x252a30,
    walnut = group ? 0x65554b : 0x855634,
    white = 0xf1f0e9
  const ramp = depth - (mobile ? 1.32 : tyd ? 2.95 : 2.48),
    bottom = flat ? 0 : tiered ? -rows * 0.136 : tyd ? -1.91 : -ramp * 0.133
  const firstRow = tyd ? 1.66 : 1.584,
    step = tyd ? 0.865 : (ramp - firstRow - (mobile ? 0.53 : group ? 1.178 : 0.732)) / (rows - 1)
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
      b.box(rug, group ? 0x5b5956 : 0x7f7063, 0, y - 0.085, (from + to) / 2, width, 0.17, to - from, 2.272)
      b.box(metal, 0x97774d, 0, y - 0.01, to - 0.019, width, 0.025, 0.041)
      from = to
    }
  } else
    b.face(
      rug,
      round ? 0x787970 : tyd ? 0x746765 : 0x72716e,
      [
        [a, 0, rear],
        [a, bottom, rear + ramp],
        [c, bottom, rear + ramp],
        [c, 0, rear],
      ],
      undefined,
      2.43,
    )
  b.box(rug, 0x6f6b66, center, bottom - 0.078, (front + rear + ramp) / 2, width, 0.156, depth - ramp, 2.43)
  b.box(plain, white, center, h + 0.111, rear + depth / 2, width, 0.222, depth)

  const skin = code === 'MMH' || code === 'SKN' ? 0xe9e5df : group ? 0xd0ccc7 : 0xf2ede4
  const rail =
    code === 'JMZ'
      ? 0x355675
      : code === 'HJP'
        ? 0xa82427
        : code === 'WDS'
          ? 0x865637
          : group
            ? 0x303438
            : 0x83533c
  const teaching = front - 0.215
  b.box(plain, skin, 0, (bottom + h) / 2, teaching, width, h - bottom, 0.205)
  block(0, teaching, width, 0.244)
  for (const s of [-1, 1]) {
    const wall = (edge - 0.102) * s
    // West teaching rooms share the exterior wall. The two central auditoria
    // and the narrower ESJ east rooms face internal partitions on both sides.
    const exposed = s === -1 && orientation === 1 && origin < 0
    block(wall, rear + depth / 2, 0.229, depth)
    if (exposed) {
      const n = tyd ? 6 : round ? 5 : Math.max(2, Math.round(depth / 3.96)),
        unit = depth / n
      const sill = tyd ? 1.16 : 0.735,
        head = h - 0.364
      for (let j = 0; j < n; j++) {
        const z = rear + (j + 0.5) * unit
        const win = unit * (tyd ? 0.58 : 0.79)
        const dark = tyd ? 0x686969 : 0xa5a39b
        b.box(plain, skin, wall, (bottom + sill) / 2, z, 0.216, sill - bottom, unit)
        b.box(plain, skin, wall, (h + head) / 2, z, 0.216, h - head, unit)
        for (const p of [-1, 1]) {
          b.box(
            plain,
            skin,
            wall,
            (head + sill) / 2,
            z + (p * (unit + win)) / 4,
            0.216,
            head - sill,
            (unit - win) / 2,
          )
          b.box(metal, 0x4e5252, wall, (head + sill) / 2, z + (p * win) / 2, 0.139, head - sill, 0.053)
        }
        m.windowPane(origin + wall, (head + sill) / 2, z, win, head - sill, Math.PI / 2)
        for (const y of [sill, head]) b.box(metal, 0x4b5052, wall, y, z, 0.139, 0.074, win)
        if (head - sill > 2.26) b.box(metal, 0x4b5052, wall, head - 0.599, z, 0.104, 0.046, win)
        b.box(metal, 0x4b5052, wall, (head + sill) / 2, z, 0.139, head - sill, 0.055)
        b.box(plain, 0xe4dcc5, wall + 0.05, sill, z, 0.397, 0.07, win + 0.233)
        const cloth = (head - sill) * ((tyd ? 0.29 : 0.19) + 0.109 * Math.sin(j * 7.91))
        b.box(metal, charcoal, wall + 0.106, head - 0.023, z, 0.115, 0.153, win + 0.083)
        b.box(rug, dark, wall + 0.126, head - cloth / 2, z, 0.021, cloth, win - 0.028)
        b.box(metal, 0x86827b, wall + 0.126, head - cloth, z, 0.047, 0.034, win - 0.018)
      }
    } else b.box(plain, skin, wall, (bottom + h) / 2, rear + depth / 2, 0.205, h - bottom, depth)
    const exposedWall = wall - s * 0.117
    // Each baseboard meets its own floor profile. The toe-kick follows the slope.
    for (const offset of tyd ? [0.109] : [0.103, 0.976]) {
      for (const [a, c] of [
        [rear, rear + ramp],
        [rear + ramp, front],
      ]) {
        const rise = grade(a) - grade(c),
          run = c - a
        const g = new T.BoxGeometry(0.043, offset > 0.2 ? 0.061 : 0.173, Math.hypot(run, rise))
        b.geometry(
          wood,
          rail,
          g
            .rotateX(Math.atan2(rise, run))
            .translate(exposedWall, (grade(a) + grade(c)) / 2 + offset, (a + c) / 2),
        )
      }
    }
    if (!exposed) {
      const n = Math.round(depth / 2.5)
      for (let k = 0; k < n; k++) {
        const z = rear + ((k + 0.5) * depth) / n,
          y = grade(z)
        if (tyd) {
          b.box(plain, 0xddd9d0, exposedWall, y + 1.733, z, 0.053, 1.565, depth / n - 0.27)
          b.box(wood, 0x936449, exposedWall - s * 0.034, y + 1.029, z, 0.057, 0.046, depth / n - 0.239)
        } else {
          b.box(rug, group ? 0x525558 : 0xd8d0bc, exposedWall, y + 1.812, z, 0.06, 1.224, depth / n - 0.213)
          b.box(
            wood,
            rail,
            exposedWall - s * 0.029,
            y + 1.825,
            z - depth / (2 * n) + 0.142,
            0.062,
            1.285,
            0.084,
          )
        }
      }
    }
    if (tyd) {
      const corner = new Masonry()
      corner.box(plain, skin, 0, h * 0.5, 0, 1.476, h, 0.14)
      corner.box(wood, rail, 0, 0.098, 0, 1.476, 0.173, 0.159)
      b.append(corner, (edge - 0.62) * s, 0, rear + 0.619, (-s * Math.PI) / 4)
      block(s * (edge - 0.416), rear + 0.399, 0.609, 0.625)
      // Door leaves held against the return walls. Vision panels face into the row of sight.
      const door = new Masonry()
      const center = 0.191 * s
      door.box(wood, 0x966347, 0, 0.4905, 0, 1.278, 0.981, 0.074)
      door.box(wood, 0x966347, 0, 2.0265, 0, 1.278, 0.271, 0.074)
      for (const dir of [-1, 1]) {
        const width = 0.639 - 0.143 - dir * center
        door.box(wood, 0x966347, dir * (0.639 - width / 2), 1.436, 0, width, 0.91, 0.074)
        door.box(metal, 0x4d4a48, center + dir * 0.13, 1.436, 0, 0.027, 0.91, 0.091)
        door.box(metal, 0x4d4a48, center, 1.436 + dir * 0.44, 0, 0.231, 0.031, 0.091)
      }
      door.face(m.glass, white, [
        [center - 0.117, 1.01, 0],
        [center + 0.117, 1.01, 0],
        [center + 0.117, 1.862, 0],
        [center - 0.117, 1.862, 0],
      ])
      door.box(metal, 0xbab9aa, 0, 1.035, 0.055, 1.06, 0.061, 0.058)
      door.box(metal, 0xafaaa1, 0, 0.152, 0.057, 1.178, 0.237, 0.031)
      b.append(door, s * 2.074, 0, rear + 0.203, s * 0.07)
      block(s * 2.074, rear + 0.21, 1.278, 0.163)
    }
  }
  if (round) {
    // Modular carpet tiles with alternating grain and offset light green threads.
    for (let k = 0; k < 19; k++)
      for (let j = 0; j < 20; j++) {
        const x = ((k - 9) * (width - 0.53)) / 19,
          z = rear + 0.21 + ((j + 0.5) * (depth - 0.53)) / 20
        const stripe = (j + 3 * k) % 7
        b.box(
          rug,
          [0x8a887e, 0x777772, 0x7a7d73, 0x73736d, 0x7c8175, 0x727573, 0x777771][stripe],
          x,
          0.002,
          z,
          (width - 0.53) / 19,
          0.004,
          (depth - 0.53) / 20,
          1.11,
        )
        if (stripe === 1 || stripe === 3) b.box(rug, 0xb2bc85, x + 0.192, 0.006, z, 0.044, 0.003, 0.893)
      }
  }
  const bank = seating(
    scene,
    b,
    m,
    seats,
    block,
    origin,
    orientation,
    rear,
    width,
    depth,
    hall,
    code,
    firstRow,
    step,
    grade,
  )
  // Flush T-grid, diffusers and alternating return-air grilles.
  const nx = Math.round(width / (round ? 1.2 : 0.61)),
    nz = Math.round(depth / 1.22)
  const dx = width / nx,
    dz = depth / nz
  for (let k = 1; k < nx; k++)
    b.box(metal, 0xbab7aa, -edge + k * dx, h - 0.006, rear + depth * 0.5, 0.014, 0.018, depth)
  for (let j = 1; j < nz; j++) b.box(metal, 0xbab7aa, 0, h - 0.006, rear + j * dz, width, 0.018, 0.014)
  for (let k = 1; k < nx; k += round ? 2 : 4) {
    const x = -edge + (k + 0.5) * dx
    for (let j = 1; j < nz; j += 3) {
      const z = rear + (j + 0.5) * dz
      const w = round ? 0.136 : 0.503
      b.box(metal, 0xaba99f, x, h - 0.019, z, w + 0.074, 0.033, dz - 0.032)
      if (!round && (k + j) % 7 === 0) {
        b.box(plain, 0x6c6965, x, h - 0.036, z, w, 0.012, dz - 0.089)
        for (let i = -6; i <= 6; i++) b.box(metal, 0xbcbcb7, x, h - 0.049, z + i * 0.084, w, 0.013, 0.031)
      } else {
        b.box(lamp, 0xf3f9ff, x, h - 0.039, z, w, 0.015, dz - 0.082)
        if (round && j + 1 < nz) b.box(lamp, 0xf3f9ff, x, h - 0.039, z + dz, w, 0.015, dz + 0.086)
      }
    }
  }
  const raised = !(round || mobile || flat)
  const stageDepth = tyd ? 1.87 : 1.72
  const stage = front - stageDepth
  const rise = raised ? 0.301 : 0
  const teachingY = bottom + rise
  const consoleX = tyd
    ? -3.758
    : group
      ? -3.042
      : round
        ? -2.516
        : mobile
          ? -edge + 1.054
          : -Math.min(2.94, edge * 0.46)
  const lectern: Lectern = {
    x: origin + orientation * consoleX,
    y: teachingY,
    z: orientation * (front - 0.71),
    yaw: Math.PI + flip,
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

  if (raised) {
    b.box(wood, 0x794629, 0, bottom + 0.136, front - stageDepth / 2, width - 0.37, 0.272, stageDepth)
    b.box(wood, 0xc3925e, 0, bottom + 0.2865, front - stageDepth / 2, width - 0.351, 0.029, stageDepth)
    b.box(wood, 0xae7851, 0, bottom + 0.076, stage - 0.162, 3.163, 0.152, 0.342)
    for (let i = 0; i < 9; i++) {
      b.box(wood, 0x825534, 0, teachingY + 0.002, stage + i * 0.202, width - 0.408, 0.004, 0.008)
    }
    for (const [z, y] of [
      [stage - 0.329, 0.15],
      [stage, 0.299],
    ]) {
      b.box(metal, 0xa29c88, 0, bottom + y, z, 3.164, 0.011, 0.03)
    }
    for (const s of [-1, 1]) {
      block((s * (edge + 1.583)) / 2, stage, edge - 1.583, 0.052)
      if (code === 'MMH') {
        const panel = new Masonry()
        panel.box(wood, 0xa88567, 0, (h + bottom) / 2, 0, 2.353, h - bottom, 0.16)
        panel.box(plain, 0xceccc1, 0, bottom + 2.182, 0.092, 2.031, 1.537, 0.045)
        panel.box(lamp, 0xffefca, 0, h - 0.053, 0.108, 2.317, 0.042, 0.035)
        b.append(panel, (edge - 0.901) * s, 0, front - 1.078, (s * 3 * Math.PI) / 4)
        for (let i = 0; i < 7; i++)
          block((edge - 0.236 - 0.225 * i) * s, front - 1.873 + i * 0.226, 0.267, 0.287)
      }
    }
  }
  const w = tyd ? 4.981 : round ? 4.13 : mobile ? 2.775 : group ? 4.43 : Math.min(width * 0.446, 4.452)
  const cy = teachingY + (tyd ? 2.574 : mobile ? 1.966 : flat ? 2.082 : 2.368)
  if (tyd) {
    for (const s of [-1, 1]) {
      const u = s * (edge - 1.743)
      b.box(rug, 0x8f2534, u, (h + teachingY) / 2, teaching - 0.156, 3.071, h - teachingY, 0.125)
      b.box(wood, 0x67362c, u, teachingY + 0.136, teaching - 0.23, 3.072, 0.274, 0.07)
      const x = s * (edge - 0.954)
      b.box(metal, charcoal, x, teachingY + 1.091, teaching - 0.248, 1.035, 2.183, 0.085)
      b.box(wood, 0x935638, x, teachingY + 1.054, teaching - 0.297, 0.924, 2.108, 0.044)
      b.box(metal, 0xc3c1a8, x - s * 0.294, teachingY + 1.029, teaching - 0.356, 0.256, 0.046, 0.063)
      b.box(plain, 0x486473, x - s * 0.215, teachingY + 1.548, teaching - 0.327, 0.197, 0.69, 0.035)
      b.box(plain, charcoal, s * 6.64, teachingY + 2.257, teaching - 0.288, 1.671, 0.971, 0.108)
      b.box(plain, 0x161d20, s * 6.64, teachingY + 2.257, teaching - 0.352, 1.593, 0.896, 0.025)
      b.box(lamp, 0x91e887, s * 6.017, teachingY + 1.787, teaching - 0.36, 0.039, 0.013, 0.012)
      sign('EXIT', x, teachingY + 2.417, teaching - 0.345, 0.323, 0.152, Math.PI)
    }
    b.box(plain, 0xf3ede2, 0, cy, teaching - 0.114, 11.96, 3.998, 0.022)
    b.box(metal, 0x676865, 0, teachingY + 1.01, teaching - 0.174, 11.916, 0.047, 0.079)
    b.box(metal, 0xacada4, 0, h - 0.255, teaching - 0.145, 11.962, 0.112, 0.116)
    sign('EXIT', 0, 2.548, rear + 0.163, 0.335, 0.154, 0)
  } else {
    const wallWidth = Math.min(width - 0.752, w + Math.min(width * 0.4, 5.244))
    b.box(metal, 0x717571, 0, cy - 0.199, teaching - 0.118, wallWidth, 2.288, 0.081)
    b.box(plain, 0xe9ebdf, 0, cy - 0.199, teaching - 0.169, wallWidth - 0.068, 2.226, 0.035)
    b.box(metal, 0xadaea9, 0, cy - 1.297, teaching - 0.234, wallWidth, 0.04, 0.134)
    for (let k = 0; k < 4; k++)
      b.box(
        plain,
        [0xab4138, 0x273e53, 0x304f44, 0x262627][k],
        wallWidth * 0.41 + k * 0.145,
        cy - 1.257,
        teaching - 0.241,
        0.116,
        0.023,
        0.029,
      )
  }
  if (round) {
    for (const s of [-1, 1]) {
      const x = s * (edge - 1.547),
        z = front - 1.084
      b.box(metal, 0x899184, x, 1.36, z, 1.995, 1.222, 0.061)
      b.box(plain, 0xe1e8e5, x, 1.36, z - 0.036, 1.946, 1.167, 0.032)
      for (const k of [-1, 1]) {
        const u = x + k * 0.888
        b.box(metal, 0x616667, u, 0.429, z, 0.042, 0.748, 0.066)
        b.box(metal, 0x848886, u, 0.104, z, 0.074, 0.058, 0.577)
        for (const w of [-1, 1]) b.box(plain, charcoal, u, 0.049, z + w * 0.244, 0.066, 0.095, 0.078)
      }
      block(x, z, 1.995, 0.581)
    }
  }
  // One presentation on the teaching surface. Secondary equipment is dark at idle.
  const pz = rear + depth * 0.566
  if (!tyd) b.box(metal, charcoal, 0, cy, teaching - 0.253, w + 0.071, w * 0.539 + 0.071, 0.038)
  screen(0, cy, teaching - 0.302, w, w * 0.539)
  const projectors = tyd || group || round ? [-1, 1] : [0]
  for (const s of projectors) {
    const x = s * (tyd ? 2.567 : 2.051)
    b.box(metal, 0x767678, x, h - 0.207, pz, 0.047, 0.414, 0.047)
    b.box(plain, white, x, h - 0.484, pz, 0.514, 0.164, 0.401)
    b.rod(metal, charcoal, [x + 0.13, h - 0.488, pz + 0.198], [x + 0.13, h - 0.488, pz + 0.24], 0.055, 12)
    b.rod(lamp, 0xb8dafe, [x + 0.13, h - 0.488, pz + 0.238], [x + 0.13, h - 0.488, pz + 0.246], 0.037, 12)
    for (let k = 0; k < 8; k++)
      b.box(metal, 0x646462, x - 0.184 + k * 0.023, h - 0.475, pz - 0.205, 0.013, 0.075, 0.015)
  }
  const deskW = mobile ? 0.874 : tyd ? 1.485 : 1.178,
    deskZ = front - (mobile ? 1.083 : 1.346)
  b.box(wood, walnut, consoleX, teachingY + 0.479, deskZ, deskW - 0.082, 0.959, 0.436)
  b.box(metal, charcoal, consoleX, teachingY + 0.985, deskZ, deskW, 0.064, 0.562)
  block(consoleX, deskZ, deskW, 0.562)
  for (const k of tyd ? [-1, 1] : [0]) {
    const x = consoleX + k * 0.278
    b.box(metal, charcoal, x, teachingY + 1.105, deskZ, 0.039, 0.201, 0.056)
    b.box(plain, 0x22272a, x, teachingY + 1.299, deskZ, 0.521, 0.307, 0.044)
    b.box(plain, 0x374b51, x, teachingY + 1.299, deskZ + 0.025, 0.495, 0.281, 0.015)
    b.box(metal, 0x778184, x, teachingY + 1.299, deskZ - 0.024, 0.176, 0.025, 0.012)
  }
  parent.append(b, origin, 0, 0, flip)
  return {
    ...bank,
    grade: (wx: number, wz: number) => {
      const x = (wx - origin) * orientation,
        z = wz * orientation
      if (Math.abs(x) >= edge || z < rear || z > front) return undefined
      if (raised && z > stage) return teachingY
      if (raised && Math.abs(x) < 1.581 && z > stage - 0.334) return bottom + 0.152
      return grade(z)
    },
  }
}
