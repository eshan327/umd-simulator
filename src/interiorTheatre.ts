import * as T from 'three'
import { projection, type Lectern } from './lecture'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'
import { teachingWall, classroomCeiling, studioFloor } from './teachingDetails'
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
  const esj = code === 'ESJ',
    collaborative = esj && tiered
  const charcoal = 0x252a30,
    walnut = group ? 0x65554b : 0x855634,
    white = 0xf1f0e9
  const ramp = depth - (mobile ? 1.32 : tyd ? 2.95 : 2.48),
    bottom = flat ? 0 : tiered ? -rows * 0.136 : tyd ? -1.91 : -ramp * 0.133
  const firstRow = tyd ? 1.66 : 1.584,
    step = tyd ? 0.865 : (ramp - firstRow - (mobile ? 0.53 : group ? 1.178 : 0.732)) / (rows - 1)
  // ESJ's collaborative tiers hold two rows apiece. A narrow intermediate
  // tread occurs after the second desk, keeping each individual rise at 136 mm.
  const breaks = Array.from({ length: rows }, (_, i) => {
    const firstSeat = rear + firstRow
    if (!collaborative || !i) return firstSeat + step * (i - 0.5)
    const after = i % 2 ? i : i - 1
    return firstSeat + after * step + (i % 2 ? 0.69 : 0.978)
  })
  const grade = (z: number) => {
    if (!tiered) return bottom * T.MathUtils.clamp((z - rear) / ramp, 0, 1)
    let level = 0
    while (level < breaks.length && z >= breaks[level]) level++
    return -0.136 * level
  }
  const edge = width / 2,
    front = rear + depth
  const a = center - edge,
    c = center + edge
  if (tiered) {
    let from = rear
    for (let k = 0; k <= rows; k++) {
      const to = k === rows ? rear + ramp : breaks[k]
      const y = -k * 0.136
      b.box(
        rug,
        collaborative ? 0x656a6c : code === 'KEY' ? 0x70655e : 0x756962,
        0,
        y - 0.085,
        (from + to) / 2,
        width,
        0.17,
        to - from,
        2.272,
      )
      b.box(metal, 0x97774d, 0, y - 0.01, to - 0.019, width, 0.025, 0.041)
      if (collaborative) {
        b.box(metal, 0xbaa064, 0, y - 0.055, to + 0.007, width, 0.092, 0.018)
        b.box(plain, 0x454c50, 0, y - 0.087, to + 0.019, width, 0.044, 0.021)
      }
      from = to
    }
  } else
    b.face(
      mobile ? m.tile : rug,
      code === 'WDS' ? 0xd2c6a8 : code === 'SYM' ? 0xb3a99c : round ? 0x787970 : tyd ? 0x746765 : 0x72716e,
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
    mobile ? m.tile : rug,
    code === 'WDS' ? 0xd2c6a8 : code === 'SYM' ? 0xb3a99c : 0x6f6b66,
    center,
    bottom - 0.078,
    (front + rear + ramp) / 2,
    width,
    0.156,
    depth - ramp,
    2.43,
  )
  b.box(
    esj ? plain : m.ceiling,
    esj ? 0xf4f5f4 : white,
    center,
    h + 0.111,
    rear + depth / 2,
    width,
    0.222,
    depth,
    2.44,
  )

  const skin =
    code === 'MMH' || code === 'SKN'
      ? 0xe9e5df
      : esj
        ? 0xedeff0
        : code === 'KEY'
          ? 0xe6dac3
          : code === 'HJP'
            ? 0xe3dbd2
            : 0xf2ede4
  const rail =
    code === 'JMZ'
      ? 0xaa764e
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
    const exposed = orientation === 1 && ((s === -1 && origin < 0) || (s === 1 && hall.number === '2208'))
    block(wall, rear + depth / 2, 0.229, depth)
    if (exposed) {
      const n = tyd ? 6 : round ? 5 : Math.max(2, Math.round(depth / 3.96)),
        unit = depth / n
      const sill = round ? 0.514 : tyd ? 1.16 : 0.735,
        head = h - (round ? 0.143 : 0.364)
      for (let j = 0; j < n; j++) {
        const z = rear + (j + 0.5) * unit
        const win = unit * (round ? 0.944 : code === 'WDS' ? 0.397 : tyd ? 0.58 : 0.79)
        const divided = code === 'SYM' || code === 'KEY'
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
        const drop =
          (head - sill) *
          (round ? 0.046 : code === 'WDS' ? 0.713 : (tyd ? 0.29 : 0.19) + 0.109 * Math.sin(j * 7.91))
        m.windowPane(origin + wall, (head + sill) / 2, z, win, head - sill, (-s * Math.PI) / 2, drop)
        for (const y of [sill, head]) b.box(metal, 0x4b5052, wall, y, z, 0.139, 0.074, win)
        if (head - sill > 2.26) b.box(metal, 0x4b5052, wall, head - 0.599, z, 0.104, 0.046, win)
        b.box(metal, 0x4b5052, wall, (head + sill) / 2, z, 0.139, head - sill, 0.055)
        b.box(plain, 0xe4dcc5, wall - s * 0.05, sill, z, 0.397, 0.07, win + 0.233)
        if (divided) {
          const finish = 0xf1eee0
          for (let k = -2; k <= 2; k++)
            b.box(
              plain,
              finish,
              wall + 0.092,
              (head + sill) / 2,
              z + k * win * 0.25,
              0.066,
              head - sill,
              Math.abs(k) === 1 ? 0.024 : 0.064,
            )
          for (let k = 0; k <= 4; k++)
            b.box(plain, finish, wall + 0.095, sill + (k * (head - sill)) / 4, z, 0.061, 0.039, win)
        }
        if (round || code === 'WDS') {
          // Thin voile remains translucent to the live outdoor view.
          const cloth = head - sill - 0.063
          for (let k = 0; k < 3; k++)
            b.box(
              m.glass,
              round ? 0xede7d9 : 0xd3b990,
              wall + 0.111 + k * 0.014,
              head - cloth / 2,
              z,
              0.01,
              cloth,
              win - 0.05,
            )
          b.box(metal, 0xa19786, wall + 0.127, head - cloth, z, 0.038, 0.035, win - 0.032)
          for (let k = 0; k <= 14; k++)
            b.box(
              plain,
              round ? 0xe1dfd8 : 0xc9b998,
              wall + 0.15,
              head - cloth / 2,
              z + ((k - 7) * (win - 0.05)) / 14,
              0.023,
              cloth,
              k % 2 ? 0.009 : 0.017,
            )
        }
        b.box(metal, charcoal, wall - s * 0.106, head - 0.023, z, 0.115, 0.153, win + 0.083)
        b.box(rug, dark, wall - s * 0.126, head - drop / 2, z, 0.021, drop, win - 0.028)
        b.box(metal, 0x86827b, wall - s * 0.126, head - drop, z, 0.047, 0.034, win - 0.018)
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
    if (code === 'WDS') {
      if (!exposed) {
        b.box(plain, 0xb3bbb9, exposedWall, h / 2, rear + depth / 2, 0.038, h, depth)
        for (let i = 0; i < 17; i++) {
          const y = 0.208 * (i + 0.5)
          for (let k = 0; k < 22; k++) {
            const z = rear + ((k + 0.5 + (i % 2) * 0.5) * depth) / 22
            if (z > front - 0.16) continue
            b.box(
              plain,
              (k + 3 * i) % 5 ? 0xcbd0cc : 0xc5ccc8,
              exposedWall - 0.024,
              y,
              z,
              0.023,
              0.201,
              depth / 22 - 0.007,
            )
          }
        }
      }
    } else if (!exposed && !esj) {
      const n = Math.round(depth / 2.5)
      for (let k = 0; k < n; k++) {
        const z = rear + ((k + 0.5) * depth) / n,
          y = grade(z)
        if (tyd) {
          b.box(plain, 0xddd9d0, exposedWall, y + 1.733, z, 0.053, 1.565, depth / n - 0.27)
          b.box(wood, 0x936449, exposedWall - s * 0.034, y + 1.029, z, 0.057, 0.046, depth / n - 0.239)
        } else if (code === 'SKN' && s > 0) {
          // Closed vertical louvers sit against the teaching core's blind wall.
          const span = depth / n - 0.473
          b.box(rug, 0x343638, exposedWall, y + 1.821, z, 0.057, 2.062, span)
          b.box(metal, 0x717273, exposedWall - 0.062, y + 2.871, z, 0.134, 0.082, span + 0.034)
          for (let i = 0; i < 15; i++) {
            const dz = z + span * ((i + 0.5) / 15 - 0.5)
            b.geometry(
              rug,
              i % 3 ? 0x56585c : 0x4c4e53,
              new T.BoxGeometry(0.021, 2.036, span / 14.43)
                .rotateY(0.44)
                .translate(exposedWall - 0.078, y + 1.825, dz),
            )
          }
        } else if (code === 'JMZ') {
          b.box(plain, 0xebdeca, exposedWall, (y + h) * 0.5, z, 0.047, h - y, depth / n - 0.024)
          b.box(wood, 0xae7347, exposedWall - s * 0.036, y + 0.48, z, 0.043, 0.95, depth / n - 0.025)
          if (k % 2 === 1) {
            b.box(metal, 0x775d48, exposedWall - s * 0.045, y + 2.184, z, 0.066, 0.496, 0.145)
            b.box(lamp, 0xfff1cf, exposedWall - s * 0.095, y + 2.181, z, 0.047, 0.401, 0.072)
          }
        } else {
          const acoustic: Record<string, number> = {
            HJP: 0xc6c0b5,
            KEY: 0xc6b8a8,
            MMH: 0x52667d,
            SYM: 0x763345,
            SKN: 0xa3a6a5,
            JMZ: 0xd1c2ac,
            WDS: 0xb2a386,
            TLF: 0xacb7b8,
          }
          b.box(rug, acoustic[code] ?? 0xd8d0bc, exposedWall, y + 1.812, z, 0.06, 1.224, depth / n - 0.213)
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
  if (round) studioFloor(b, m, width, depth, rear)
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
  if (round) {
    // The rear doorway into the classroom has a pair of wood leaves, held open.
    for (const s of [-1, 1]) {
      const x = s * 1.964,
        z = rear + 0.184
      b.box(wood, 0xba8658, x, 1.13, z, 1.166, 2.254, 0.052)
      b.box(metal, 0x8d918a, x + s * 0.494, 1.074, z + 0.039, 0.114, 0.037, 0.083)
      b.box(metal, 0x676c69, x - s * 0.365, 2.195, z + 0.041, 0.28, 0.071, 0.098)
      b.box(metal, 0xa9a69a, x, 0.149, z + 0.027, 1.147, 0.248, 0.011)
      block(x, z, 1.162, 0.066)
    }
  }
  if (esj) classroomCeiling(b, m, width, depth, rear, h, collaborative)
  else {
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
  }
  if (code === 'SKN') {
    for (let k = 1; k < 6; k++) {
      const z = rear + (k * depth) / 6
      b.box(plain, 0xe4e1d7, 0, h - 0.182, z, width - 0.318, 0.363, 0.348)
      b.box(plain, 0xd3cfc5, 0, h - 0.377, z, width - 0.331, 0.033, 0.363)
    }
  }
  const raised = !(round || mobile || flat || code === 'JMZ')
  const stageDepth = tyd ? 1.87 : 1.72
  const stage = front - stageDepth
  const rise = raised ? 0.301 : 0
  const teachingY = bottom + rise
  const consoleX = tyd
    ? -3.758
    : group
      ? -3.042
      : round
        ? 0
        : mobile
          ? -edge + 1.054
          : code === 'MMH'
            ? -2.088
            : -Math.min(2.94, edge * 0.46)
  const deskW = round ? 0.938 : mobile ? 0.874 : tyd ? 1.485 : 1.178
  const deskZ = round ? rear + 2.281 + 2 * 3.206 : front - (mobile ? 1.083 : 1.346)
  const lectern: Lectern = {
    x: origin + orientation * consoleX,
    y: teachingY,
    z: orientation * (round ? deskZ + 0.66 : front - 0.71),
    yaw: Math.PI + flip,
    course: '',
  }
  ;(scene.userData.lecterns ??= []).push(lectern)
  const projectionMaterial = m.screen(projection(code, hall.number, lectern))
  if (raised) {
    const gray = code === 'HJP'
    b.box(
      gray ? plain : wood,
      gray ? 0x666668 : 0x794629,
      0,
      bottom + 0.136,
      front - stageDepth / 2,
      width - 0.37,
      0.272,
      stageDepth,
    )
    b.box(
      gray ? rug : wood,
      gray ? 0x8c8b8b : 0xc3925e,
      0,
      bottom + 0.2865,
      front - stageDepth / 2,
      width - 0.351,
      0.029,
      stageDepth,
    )
    b.box(
      gray ? plain : wood,
      gray ? 0x747575 : 0xae7851,
      0,
      bottom + 0.076,
      stage - 0.162,
      3.163,
      0.152,
      0.342,
    )
    if (gray) {
      const x = 1.613
      for (const z of [stage - 0.269, stage + 0.044, stage + 0.751]) {
        const foot = z < stage ? bottom : teachingY
        b.rod(metal, 0x5c6164, [x, foot, z], [x, foot + 0.919, z], 0.032, 8)
        b.rod(metal, 0x82888c, [x, foot, z], [x, foot + 0.036, z], 0.081, 8)
      }
      b.rod(
        metal,
        0x555d60,
        [x, bottom + 0.919, stage - 0.269],
        [x, teachingY + 0.919, stage + 0.044],
        0.035,
        8,
      )
      b.rod(
        metal,
        0x555d60,
        [x, teachingY + 0.919, stage + 0.044],
        [x, teachingY + 0.919, stage + 0.751],
        0.035,
        8,
      )
      block(x, stage + 0.261, 0.112, 1.118)
    } else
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
  } else if (mobile && code !== 'WDS') {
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
  teachingWall(
    b,
    m,
    code,
    projectionMaterial,
    width,
    h,
    rear,
    teaching,
    teachingY,
    cy,
    w,
    round,
    grade,
    origin < 0 ? -1 : hall.number === '2208' ? 1 : 0,
    hall.number,
  )
  if (code === 'MMH') {
    const x = consoleX - 1.406
    b.box(wood, 0x91573d, x, teachingY + 0.741, deskZ, 1.462, 0.053, 0.664)
    for (const i of [-1, 1])
      for (const k of [-1, 1])
        b.box(metal, 0x343839, x + 0.61 * i, teachingY + 0.354, deskZ + 0.244 * k, 0.039, 0.714, 0.046)
    block(x, deskZ, 1.462, 0.665)
  }
  b.box(wood, walnut, consoleX, teachingY + 0.479, deskZ, deskW - 0.082, 0.959, 0.436)
  b.box(metal, charcoal, consoleX, teachingY + 0.985, deskZ, deskW, 0.064, 0.562)
  block(consoleX, deskZ, deskW, 0.562)
  b.box(metal, 0x515552, consoleX, teachingY + 0.054, deskZ, deskW - 0.054, 0.106, 0.478)
  b.box(metal, 0x373a3c, consoleX, teachingY + 0.48, deskZ - 0.222, deskW - 0.184, 0.63, 0.026)
  for (let k = 0; k < 7; k++) {
    const y = teachingY + 0.704 - k * 0.075
    b.box(metal, k === 0 ? 0x64686a : 0x242627, consoleX, y, deskZ - 0.242, deskW - 0.22, 0.059, 0.023)
    if (k < 3)
      b.box(
        lamp,
        k === 1 ? 0x81b9d7 : 0xb4c690,
        consoleX - deskW * 0.24,
        y,
        deskZ - 0.255,
        0.013,
        0.009,
        0.007,
      )
  }
  const mic = consoleX + deskW * 0.415
  b.rod(metal, charcoal, [mic, teachingY + 1.018, deskZ], [mic, teachingY + 1.355, deskZ + 0.054], 0.008, 5)
  b.rod(
    metal,
    charcoal,
    [mic, teachingY + 1.355, deskZ + 0.054],
    [mic - 0.092, teachingY + 1.398, deskZ + 0.146],
    0.014,
    6,
  )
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
