import { Masonry, type materials, type Point } from './archMesh'
import shells from '../study/data/shells.json'

// In the county mesh, only a few pitched roofs retain their smaller projections.
// Intersect the upward facing triangles with a vertical line to seat each
// additional dormer on its own wing, even where two gables overlap.
function roofAt(id: number) {
  const p = shells.find((s) => s.id === id)!.xyz
  return (x: number, z: number) => {
    let y = -Infinity
    for (let i = 0; i < p.length; i += 9) {
      const dx = x - p[i],
        dz = z - p[i + 2]
      const ax = p[i + 3] - p[i],
        az = p[i + 5] - p[i + 2],
        bx = p[i + 6] - p[i],
        bz = p[i + 8] - p[i + 2]
      const det = ax * bz - az * bx
      if (det < 0.0001) continue
      const a = (dx * bz - dz * bx) / det,
        b = (dz * ax - dx * az) / det
      if (a >= -0.00001 && b >= -0.00001 && a + b <= 1.00001)
        y = Math.max(y, p[i + 1] * (1 - a - b) + p[i + 4] * a + p[i + 7] * b)
    }
    return y
  }
}

// Roof furniture is cosmetic. Use the same per-material batches and portal
// clipping planes as the surveyed roofs. All lengths are local metres.
export function roofDetails(city: Masonry, m: ReturnType<typeof materials>) {
  const white = 0xe3dfce,
    lead = 0x4b5357,
    zinc = 0x929994,
    rim = 0xadaea5,
    black = 0x363c3f
  const roof = (x: number, y: number, z: number, angle: number, draw: (b: Masonry) => void) => {
    const b = new Masonry()
    draw(b)
    city.append(b, x, y, z, angle)
  }
  // The little projecting gables are wedge shaped in side view. Their
  // cheeks run down into the roof plane and their caps cast real shadows.
  function dormer(x: number, y: number, z: number, yaw: number, w = 1.52, rise = 1.38, run = 2.65) {
    if (!Number.isFinite(y)) return
    roof(x, y, z, yaw, (b) => {
      const half = w / 2,
        peak = rise + 0.42
      b.face(m.solid, white, [
        [0, -0.29, half],
        [0, -0.29, -half],
        [0, rise, -half],
        [0, peak, 0],
        [0, rise, half],
      ])
      b.front(m.glass, 0xf3efe4, 0.023, rise * 0.48, 0, w - 0.292, rise - 0.247)
      b.box(m.solid, white, 0.047, 0.046, 0, 0.197, 0.115, w + 0.135)
      for (const s of [-1, 1]) {
        const side = s * half
        const cheek: Point[] = [
          [0, -0.28, side],
          [0, rise, side],
          [-run, rise, side],
          [-run, -0.28, side],
        ]
        const cover: Point[] = [
          [0.149, rise - 0.044, s * (half + 0.091)],
          [0.149, peak + 0.018, 0],
          [-run, peak + 0.018, 0],
          [-run, rise - 0.044, s * (half + 0.091)],
        ]
        b.face(m.metal, 0xb9b6aa, s > 0 ? cheek : cheek.reverse())
        b.face(m.metal, 0x818885, s > 0 ? cover : cover.reverse())
        const fascia: Point[] = [
          [0.151, rise - 0.063, s * (half + 0.096)],
          [0.151, peak - 0.061, 0],
          [0.151, peak + 0.028, 0],
          [0.151, rise + 0.024, s * (half + 0.096)],
        ]
        b.face(m.solid, white, s > 0 ? fascia : fascia.reverse())
      }
      b.face(m.solid, lead, [
        [-run, -0.28, -half],
        [-run, -0.28, half],
        [-run, rise, half],
        [-run, peak, 0],
        [-run, rise, -half],
      ])
    })
  }
  // Mostly flat roofs read at long range through the narrow bright
  // parapets, seams, and shadows around raised monitors and vents.
  function rimFrame(b: Masonry, w: number, d: number, h = 0.27) {
    for (const s of [-1, 1]) {
      b.box(m.solid, white, 0, h / 2, (s * d) / 2, w + 0.19, h, 0.18)
      b.box(m.solid, white, (s * w) / 2, h / 2, 0, 0.18, h, d - 0.18)
      b.box(m.metal, rim, 0, h + 0.028, (s * d) / 2, w + 0.27, 0.069, 0.286)
      b.box(m.metal, rim, (s * w) / 2, h + 0.028, 0, 0.288, 0.069, d - 0.285)
    }
  }
  function boxVent(b: Masonry, x: number, z: number, w: number, d: number, h: number, count = 0) {
    b.box(m.solid, lead, x, 0.118, z, w + 0.19, 0.28, d + 0.19)
    b.box(m.metal, zinc, x, h * 0.5 + 0.12, z, w, h - 0.19, d)
    b.box(m.metal, 0xc7c5b8, x, h + 0.022, z, w + 0.14, 0.124, d + 0.14)
    for (const s of [-1, 1]) {
      const l = z + s * (d / 2 + 0.021)
      b.box(m.solid, 0x46494a, x, h * 0.54 + 0.089, l, w - 0.228, h * 0.463, 0.047)
      for (let i = -1; i <= 1; i++)
        b.box(m.metal, rim, x, h * (0.54 + 0.12 * i) + 0.089, l + s * 0.032, w - 0.202, 0.043, 0.054)
    }
    for (let i = 0; i < count; i++) {
      const u = x + w * ((i + 0.5) / count - 0.5),
        r = Math.min(w / count, d) * 0.391
      b.rod(m.metal, black, [u, h + 0.074, z], [u, h + 0.171, z], r, 12)
      b.rod(m.metal, zinc, [u, h + 0.17, z], [u, h + 0.231, z], r * 0.211, 8)
    }
  }
  function cap(b: Masonry, x: number, z: number, w = 1, d = 0.92, h = 0.49) {
    b.box(m.solid, lead, x, h * 0.44, z, w, h, d)
    b.box(m.metal, 0xdbdbd0, x, h, z, w + 0.127, 0.132, d + 0.127)
  }
  function ridge(a: Point, b: Point, r = 0.138, color = lead) {
    city.rod(m.metal, color, a, b, r, 6)
  }

  // Tydings. The lower wings are two distinct rectangles. The recessed
  // mechanical court belongs to the high southern bar, west of its centre.
  for (const [x, y, z] of [
    [-171.67, 31.875, 113.16],
    [-131.13, 31.57, 112.22],
  ]) {
    roof(x, y, z, 0.024, (b) => {
      rimFrame(b, 17.61, 16.27, 0.298)
      boxVent(b, x < -150 ? -1.14 : -2.97, -3.42, 1.83, 1.23, 0.836, 1)
      for (let i = -3; i <= 3; i++) b.box(m.solid, 0xa8a69d, i * 2.34, 0.019, 0, 0.046, 0.049, 16.08)
    })
  }
  roof(-150.84, 39.19, 130.988, 0.022, (b) => {
    // The source makes the pitched returns very narrow. Continue each
    // slope inwards to frame a lighter, recessed centre.
    const shell = (w: number, d: number, h: number): Point[] => [
      [-w, h, -d],
      [-w, h, d],
      [w, h, d],
      [w, h, -d],
    ]
    const e = shell(29.221, 8.524, 0.036),
      r = shell(25.13, 4.344, 0.656)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4
      b.face(m.metal, lead, [e[j], e[k], [e[k][0], -0.086, e[k][2]], [e[j][0], -0.086, e[j][2]]])
      b.face(m.slate, 0xf7f1e7, [e[k], e[j], r[j], r[k]], undefined, 3.7)
      b.face(m.metal, lead, [r[k], r[j], [r[j][0], 0, r[j][2]], [r[k][0], 0, r[k][2]]])
    }
    const apex: Point = [0, 0.462, 10.213]
    b.face(m.brick, 0xffeee8, [[-6.976, -3.98, 10.213], [6.976, -3.98, 10.213], apex], undefined, 3.45)
    b.box(m.stone, white, 0, -3.975, 10.206, 14.146, 0.234, 0.429)
    for (const side of [-1, 1]) {
      const base: Point = [side * 6.976, -3.98, 10.213]
      const cap: Point[] = [apex, base, [side * 6.976, -3.98, 4.481], [0, 0.586, 4.481]]
      b.face(m.slate, 0xefeee5, side > 0 ? cap : cap.reverse(), undefined, 3.7)
      b.rod(m.solid, white, base, apex, 0.142, 6)
    }
    b.box(m.solid, 0x57595a, -6.78, 0.048, -0.25, 7.783, 0.091, 6.715)
    boxVent(b, -6.844, -0.207, 5.41, 3.117, 1.19, 2)
    for (const [x, z] of [
      [-24.16, -2.43],
      [-20.89, -2.35],
      [-13.624, 0.41],
      [0.559, 1.812],
      [4.824, 1.853],
      [20.63, -2.461],
      [22.644, -2.411],
      [22.69, -0.974],
    ])
      cap(b, x, z)
    for (let i = -5; i <= 5; i++) b.box(m.solid, 0xa6a399, i * 4.437, 0.022, 0, 0.059, 0.048, 8.734)
  })

  // The auditorium wing at Marie Mount has paired longitudinal galleries,
  // four diamond-shaped monitors and projecting lower, polygonal side roofs.
  roof(131.1, 19.378, 116.083, 0.025, (b) => {
    for (const side of [-1, 1]) {
      const x = side * 10.021
      b.box(m.metal, 0x666865, x, 0.261, 0.131, 1.751, 0.562, 19.37)
      b.box(m.metal, 0xb7bbb5, x, 0.603, 0.131, 1.943, 0.136, 19.565)
      b.box(m.solid, 0x424b50, x, 0.697, 0.131, 1.351, 0.086, 17.281)
      for (let i = -5; i <= 5; i++) b.box(m.metal, rim, x, 0.762, 0.131 + 1.614 * i, 1.418, 0.047, 0.08)
      for (const z of [-8.403, 8.691]) cap(b, x, z, 2.471, 1.637, 0.84)
      boxVent(b, x + side * 2.335, -3.336, 1.835, 5.234, 1.163)
      for (const z of [-5.526, -2.763, 0, 2.763, 5.526]) cap(b, side * 16.92, z, 1.125, 1.77, 0.366)
      b.box(m.solid, rim, side * 21.384, 0.121, 4.755, 0.184, 0.269, 36.513)
    }
    b.box(m.solid, white, 0, 0.128, 23.343, 42.913, 0.308, 0.185)
    b.box(m.solid, zinc, 0, 0.29, -19.389, 27.341, 0.687, 0.521)
    for (const x of [-4.563, -1.521, 1.521, 4.563]) {
      const frame = new Masonry()
      frame.box(m.metal, white, 0, 0.217, 0, 2.214, 0.441, 2.214)
      frame.box(m.metal, 0x495358, 0, 0.464, 0, 1.842, 0.137, 1.842)
      for (const side of [-1, 1]) {
        frame.box(m.metal, rim, 0, 0.548, side * 0.36, 1.875, 0.045, 0.058)
        frame.box(m.metal, rim, side * 0.36, 0.55, 0, 0.057, 0.045, 1.875)
      }
      b.append(frame, x, 0, -16.925, Math.PI / 4)
    }
  })
  const mount = roofAt(458074)
  for (let j = 0; j < 6; j++) {
    const z = 84.991 + 2.993 * j,
      x = 100.741 + 0.024 * (z - 85)
    dormer(x, mount(x, z), z, Math.PI + 0.024, 1.412, 1.17, 2.056)
  }
  for (let j = 0; j < 3; j++) {
    const z = 81.045 + 3.139 * j,
      x = 150.975 + 0.024 * (z - 85)
    dormer(x, mount(x, z), z, 0.024, 1.586, 1.26, 2.063)
  }

  // Three raised north lights on the Key roof. The hipped blocks across
  // the link have bright stepped coping, especially at the Taliaferro end.
  roof(-71.738, 27.303, 92.38, 0.022, (b) => {
    rimFrame(b, 24.284, 17.015)
    for (const x of [-7.86, 0, 7.86]) {
      const z = -5.381
      b.box(m.metal, lead, x, 0.668, z, 4.61, 1.346, 3.213)
      b.box(m.metal, 0xd2ccba, x, 1.356, z, 4.832, 0.158, 3.418)
      b.box(m.solid, black, x, 1.456, z, 4.156, 0.099, 2.911)
      for (let i = -2; i <= 2; i++) b.box(m.metal, rim, x + i * 0.817, 1.522, z, 0.053, 0.066, 2.932)
      for (let i = -2; i <= 2; i++)
        b.box(m.metal, 0xadad9f, x, 0.714 + i * 0.206, z + 1.614, 4.389, 0.074, 0.122)
      cap(b, x, 0.528, 1.617, 1.723, 0.425)
    }
    b.box(m.solid, rim, -9.12, 0.22, 4.928, 3.746, 0.462, 6.783)
  })
  for (const [x, y, z, w, d] of [
    [-71.22, 28.522, 130.594, 18.446, 17.527],
    [-49.144, 23.95, 128.511, 20.132, 14.19],
    [-93.37, 24.255, 131.06, 20.308, 11.389],
    [-94.624, 24.255, 116.479, 15.865, 16.411],
  ])
    roof(x, y, z, 0.026, (b) => rimFrame(b, w, d, 0.375))
  ridge([-97.76, 25.788, 131.12], [-89.06, 25.788, 130.87])
  ridge([-52.08, 26.716, 128.53], [-46.18, 26.716, 128.37])

  // Patterson's tall classroom roof straddles the lantern. The lower wing
  // and the older north extension have different pitches and sill heights.
  const hjp = roofAt(458083)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const z = -134.217 + j * 6.67
      const x = -83.25 + side * 7.993 + (z + 124) * 0.021
      dormer(x, hjp(x, z), z, 0.021 + (side < 0 ? Math.PI : 0), 2.112, 1.664, 3.638)
    }
    const x = -83.817 + side * 6.914
    dormer(x, hjp(x, -151.229), -151.229, 0.021 + (side < 0 ? Math.PI : 0), 2.12, 1.584, 3.757)
  }
  for (const z of [-111.555, -107.096, -102.636, -98.176]) {
    const x = -153.395 + 0.023 * (z + 107)
    dormer(x, hjp(x, z), z, Math.PI + 0.023, 1.891, 1.351, 3.333)
  }
  ridge([-83.57, 37.096, -139.44], [-82.95, 37.096, -108.21], 0.158)
  ridge([-136.64, 31.593, -96.16], [-102.74, 31.593, -96.91])
  roof(-116.079, 29.131, -105.064, 0.022, (b) => {
    b.box(m.solid, rim, 0, 0.137, -5.577, 41.363, 0.298, 0.198)
    boxVent(b, -16.293, -1.232, 2.926, 3.981, 1.175, 1)
    boxVent(b, -1.57, 1.114, 3.156, 2.914, 1.468, 1)
    for (const x of [-11.34, 7.69, 13.167, 17.446]) cap(b, x, -1.162, 1.183, 1.496, 0.568)
    b.box(m.metal, zinc, 4.158, 0.234, -1.162, 26.292, 0.494, 0.444)
  })

  // Miller's two intermediate wings are flattened to the eave line in
  // the shell. Restore both ridges and seam the shorter metal pitches.
  for (const [x, z] of [
    [215.116, -20.719],
    [215.727, 9.789],
  ]) {
    roof(x, 10.234, z, 0.022, (b) => {
      const a: Point = [0, 3.338, -7.93],
        c: Point = [0, 3.338, 7.93]
      for (const s of [-1, 1]) {
        const e: Point = [6.167 * s, 0, -7.93],
          f: Point = [6.167 * s, 0, 7.93]
        b.face(m.slate, 0xffefdd, s > 0 ? [a, c, f, e] : [a, e, f, c], undefined, 3.7)
        for (const end of [-1, 1]) {
          const g: Point[] = [
            [0, 0, 7.93 * end],
            [s * 6.167, 0, 7.93 * end],
            [0, 3.338, 7.93 * end],
          ]
          b.face(m.brick, 0xffefe2, s * end > 0 ? g : g.reverse(), undefined, 3.45)
        }
      }
      b.box(m.metal, lead, 0, 3.339, 0, 0.457, 0.185, 16.077)
      b.box(m.metal, rim, 0, 3.492, 0, 0.246, 0.129, 16.019)
    })
    for (let i = -1; i <= 1; i++) dormer(x + 4.415, 11.185, z + i * 3.259, 0.022, 1.79, 1.257, 3.258)
  }
  // Aged metal roofing on the matching north and south pavilions.
  const adm = shells.find((s) => s.id === 458070)!.xyz
  for (let i = 0; i < adm.length; i += 9) {
    const p = (j: number): Point => [adm[i + j], adm[i + j + 1] + 0.057, adm[i + j + 2]]
    const a = p(0),
      b = p(6),
      c = p(3)
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0.00001) continue
    if (Math.max(a[2], b[2], c[2]) < -27 || Math.min(a[2], b[2], c[2]) > 17)
      city.face(m.metal, 0x9daea5, [a, b, c])
  }
  roof(223.15, 15.11, -5.64, 0.024, (b) => {
    for (const side of [-1, 1]) {
      const cap: Point[] = [
        [0, 0.064, 0],
        [0, -2.994, side * 7.388],
        [-9.754, -2.994, side * 7.388],
        [-9.754, 0.064, 0],
      ]
      b.face(m.metal, 0xa6b7ad, side < 0 ? cap : cap.reverse())
      for (let j = 0; j < 14; j++)
        b.rod(m.metal, 0x788d86, [-0.726 * j, 0.071, 0], [-0.726 * j, -2.985, side * 7.381], 0.027, 4)
    }
  })
  ridge([204.42, 15.166, -5.19], [223.15, 15.166, -5.64], 0.14, 0x748b83)
  roof(226.651, 13.282, -5.792, 0.022, (b) => {
    rimFrame(b, 9.59, 19.155, 0.225)
    boxVent(b, 0.68, 0.2, 2.369, 8.703, 1.076)
    for (const z of [-6.865, -5.261, 5.423, 6.995]) cap(b, 0.618, z, 1.916, 0.891, 0.48)
  })

  // Symons has two long lines of dormers facing the court and east
  // walk. Leave a break at the projecting gable on the east elevation.
  const symons = roofAt(458069)
  for (let i = 0; i < 15; i++) {
    const z = -145.656 + 3.183 * i
    for (const side of [-1, 1]) {
      if (side > 0 && Math.abs(z + 124) < 6.382) continue
      const x = 140.813 + 0.027 * (z + 124) + 5.842 * side
      dormer(x, symons(x, z), z, 0.027 + (side < 0 ? Math.PI : 0), 1.483, 1.203, 2.614)
    }
  }
  for (const x of [109.804, 114.23, 118.653, 131.224, 135.648, 140.073]) {
    const z = -159.037 - 0.028 * (x - 124)
    dormer(x, symons(x, z), z, Math.PI / 2 + 0.028)
  }
  ridge([140.43, 20.327, -139.64], [141.33, 20.327, -107.84])
  ridge([103.03, 19.716, -152.72], [139.11, 19.716, -153.73])

  // Rear skylights of Jiménez, Chincoteague and Lee and the low attic
  // windows over Mitchell's paired wings. The Mall-facing groups already
  // modeled in archDetail.ts stay untouched.
  const rows: [number, number, number, number, number, number, number][] = [
    [457937, -212.541, -98.164, 8, 4.073, 0.01, -Math.PI / 2],
    [458090, -212.946, 88.587, 11, 3.396, 0.015, -Math.PI / 2],
    [458076, 220.944, -76.897, 4, 3.056, 0.024, -Math.PI / 2],
    [458076, 247.799, -77.536, 4, 3.056, 0.024, -Math.PI / 2],
  ]
  for (const [id, x0, z0, n, pitch, angle, yaw] of rows) {
    const top = roofAt(id)
    for (let j = 0; j < n; j++) {
      const x = x0 + j * pitch,
        z = z0 - j * pitch * angle
      dormer(x, top(x, z), z, yaw + angle, 1.44, 1.149, 2.693)
    }
  }
  for (const [x, z] of [
    [226.923, 67.314],
    [258.211, 66.686],
  ]) {
    roof(x, 14.501, z, 0.02, (b) => {
      b.box(m.metal, lead, 0, -1.045, -2.15, 23.196, 2.414, 4.026)
      b.box(m.metal, 0x968e86, 0, 0.211, -2.15, 23.296, 0.132, 4.127)
      for (const u of [-8.173, -1.167, 5.839]) cap(b, u, -2.15, 0.594, 0.936, 0.535)
    })
  }

  // Woods and Skinner share a single shell. Its lower hall is crowned
  // by a short glazed lantern, the southern bar by brick stack tops.
  ridge([30.93, 20.632, 88.33], [43.59, 20.632, 88.05])
  ridge([15.86, 27.954, 128.73], [60.3, 27.954, 126.82])
  for (const x of [18.935, 32.124, 44.618, 58.212]) {
    const z = 128.73 - 0.043 * (x - 15.86)
    city.box(m.brick, 0xf7e3d8, x, 27.688, z, 1.936, 1.677, 1.137, 3.45)
    city.box(m.stone, 0xe4d8c2, x, 28.59, z, 2.104, 0.151, 1.343)
    city.box(m.metal, lead, x, 28.696, z, 1.621, 0.092, 0.834)
  }
  roof(37.42, 18.768, 106.025, 0.029, (b) => {
    b.box(m.solid, white, 0, -0.282, 0, 1.161, 1.448, 1.185)
    b.box(m.metal, 0x69797e, 0, 0.571, 0, 1.003, 0.317, 1.032)
    b.box(m.metal, rim, 0, 0.767, 0, 1.287, 0.114, 1.324)
  })
}
