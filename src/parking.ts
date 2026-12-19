import * as T from 'three'
import { elevation, seeded } from './world.ts'

// Hand-set rows fitted to the mapped 1202 lot surfaces. Real paint, vehicle
// positions and parking restrictions are unknown. Keep the drive aisles open.
export const bays: [number, number, number, boolean][] = [
  [254, -49.6, 18, false],
  [274.25, -59.5, 11, false],
  [-13, 94, 6, true],
  [-24, 94, 6, true],
  [-203, 133.5, 12, true],
  [-193, 133.5, 12, true],
  [-149, -132, 15, false],
  [-149, -146, 15, false],
  [-233, 77, 10, true],
  [-243, 77, 10, true],
  [105, -137, 5, false],
  [105, -127.5, 5, false],
]
export const spacing = 2.75

const paints = [
  0x243145, 0x495051, 0x7a1b22, 0x275066, 0x192627, 0xddddcf, 0xa4abb0, 0x383b42, 0x273a39, 0x9e3423,
]
export function parked() {
  const random = seeded(30583)
  const cars = []
  for (const [x, z, n, across] of bays) {
    for (let i = 0; i < n; i++) {
      if (random() < 0.39) continue
      const u = i * spacing + (random() - 0.5) * 0.31,
        v = (random() - 0.5) * 0.34
      cars.push({
        x: x + (across ? v : u),
        z: z + (across ? u : v),
        yaw: (across ? Math.PI / 2 : 0) + (random() > 0.25 ? 0 : Math.PI) + 0.066 * (random() - 0.5),
        paint: paints[Math.floor(random() * paints.length)],
        wagon: random() < 0.46,
        size: 0.923 + random() * 0.107,
      })
    }
  }
  return cars
}

// Two shared silhouettes. The painted shell and the glass, tyres, trim,
// mirrors and signals need only two draws per model, including all colours.
function automobile(wagon: boolean) {
  function batch() {
    const positions: number[] = [],
      colors: number[] = []
    function put(p: number[], hex: number) {
      positions.push(...p)
      const c = new T.Color(hex)
      for (let i = 0; i < p.length; i += 3) colors.push(c.r, c.g, c.b)
    }
    function add(g: T.BufferGeometry, hex: number) {
      const p = (g.index ? g.toNonIndexed() : g).getAttribute('position')
      put(Array.from(p.array), hex)
    }
    function panel(a: number[], b: number[], c: number[], d: number[], hex = 0xffffff) {
      put([...a, ...b, ...c, ...a, ...c, ...d], hex)
    }
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      hex: number,
      angle = 0,
    ) {
      add(new T.BoxGeometry(w, h, d).rotateX(angle).translate(x, y, z), hex)
    }
    function finish() {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      g.computeVertexNormals()
      return g
    }
    return { add, panel, box, finish }
  }
  const body = batch(),
    detail = batch(),
    dark = 0x14181c
  const belt = wagon ? 0.985 : 0.893,
    high = wagon ? 1.64 : 1.408
  // Each transverse section follows the bottom lip, sill, shoulder, and top.
  const sections = [
    [-2.23, 0.763, 0.47, belt - 0.063],
    [-2.08, 0.88, 0.41, belt],
    [-1.62, 0.932, 0.36, belt + 0.034],
    [0.73, 0.926, 0.35, belt],
    [1.69, 0.916, 0.34, belt - 0.037],
    [2.086, 0.871, 0.36, belt - 0.092],
    [2.22, 0.745, 0.43, belt - 0.135],
  ].map(([z, w, y, t]) => [
    [-w + 0.09, y - 0.1, z],
    [-w, y, z],
    [-w, t - 0.1, z],
    [-w + 0.074, t, z],
    [0, t + 0.026, z],
    [w - 0.074, t, z],
    [w, t - 0.1, z],
    [w, y, z],
    [w - 0.09, y - 0.1, z],
  ])
  for (let k = 1; k < sections.length; k++) {
    const a = sections[k - 1],
      b = sections[k]
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      body.panel(a[i], a[j], b[j], b[i])
    }
  }
  for (const section of [sections[0], sections.at(-1)!]) {
    for (let i = 0; i < 4; i++) body.panel(section[i], section[8 - i], section[7 - i], section[i + 1])
  }
  const rear = wagon ? -1.995 : -1.668
  const hatch = wagon ? -1.694 : -0.93
  const glass = 0x2a4252
  const window = (x: number) => [
    [0.844 * x, belt + 0.01, 1.239],
    [0.674 * x, high - 0.043, 0.355],
    [0.679 * x, high - 0.043, hatch],
    [0.84 * x, belt + 0.02, rear],
  ]
  const l = window(-1),
    r = window(1)
  detail.panel(l[0], r[0], r[1], l[1], 0x385369)
  detail.panel(l[3], r[3], r[2], l[2], 0x243546)
  body.box(0, high - 0.02, (hatch + 0.355) / 2, 1.383, 0.062, 0.386 - hatch, 0xffffff)
  for (const side of [-1, 1]) {
    const [a, b, c, d] = side < 0 ? l : r
    body.panel(a, b, c, d)
    // Set the two side windows slightly proud of the paint. Splitting
    // them leaves a visible pillar without co-planar trim or glass.
    const sidePoint = (u: number, v: number) =>
      a.map((av, i) => {
        const low = av + (d[i] - av) * u,
          top = b[i] + (c[i] - b[i]) * u
        return low + (top - low) * v + (i === 0 ? 0.015 * side : 0)
      })
    for (const [u, v] of [
      [0.036, 0.431],
      [0.482, 0.921],
    ]) {
      detail.panel(
        sidePoint(u, 0.061),
        sidePoint(u, 0.945),
        sidePoint(v, 0.945),
        sidePoint(v, 0.061),
        glass,
      )
    }
    detail.box(0.935 * side, belt - 0.084, -0.442, 0.016, 0.015, 2.43, 0xb5b6af)
    detail.box(0.934 * side, 0.545, -0.166, 0.008, 0.375, 0.012, 0x383d43)
    detail.box(side * 0.941, belt - 0.042, 0.88, 0.224, 0.1, 0.166, 0x242a2f)
    detail.box(side * 0.94, belt - 0.04, 0.793, 0.183, 0.076, 0.018, 0x708495)
    for (const z of [0.058, -0.907])
      detail.box(side * 0.922, belt - 0.124, z, 0.019, 0.024, 0.131, 0xb7b7b3)
    if (wagon) detail.box(0.57 * side, high + 0.046, -0.625, 0.042, 0.064, 1.87, 0x3b3c3c)
    detail.box(0.563 * side, belt - 0.219, 2.217, 0.344, 0.113, 0.034, 0xe3eeef)
    detail.box(0.749 * side, belt - 0.219, 2.194, 0.046, 0.111, 0.037, 0xe9bb5b)
    detail.box(0.58 * side, belt - 0.145, -2.235, 0.35, 0.132, 0.028, 0xc42c1b)
    detail.box(0.604 * side, belt - 0.156, -2.253, 0.101, 0.037, 0.012, 0xf4eff0)
    for (const z of [-1.403, 1.383]) {
      // Only the outside faces of the concentric rims are visible.
      const face = (r: number, x: number, tint: number) =>
        detail.add(
          new T.CircleGeometry(r, 14).rotateY((side * Math.PI) / 2).translate(side * x, 0.32, z),
          tint,
        )
      detail.add(
        new T.CylinderGeometry(0.344, 0.344, 0.22, 14, 1, true)
          .rotateZ(Math.PI / 2)
          .translate(side * 0.842, 0.32, z),
        0x17191d,
      )
      face(0.345, 0.955, 0x1f2124)
      face(0.221, 0.96, 0x9f9e9c)
      face(0.175, 0.965, 0x393e43)
      face(0.067, 0.978, 0xbfc1c2)
      for (let k = 0; k < 3; k++) {
        detail.add(
          new T.PlaneGeometry(0.378, 0.031)
            .rotateZ((k * Math.PI) / 3)
            .rotateY((side * Math.PI) / 2)
            .translate(0.973 * side, 0.32, z),
          0xa0a2a3,
        )
      }
    }
  }
  detail.box(0, 0.475, 2.218, 0.949, 0.191, 0.043, dark)
  for (let k = 0; k < 3; k++) detail.box(0, 0.419 + k * 0.052, 2.244, 0.932, 0.011, 0.007, 0x6f7677)
  for (const s of [-1, 1]) detail.box(0, 0.561, s * 2.257, 0.319, 0.13, 0.012, 0xd8dbcd)
  return { shell: body.finish(), trim: detail.finish() }
}

export function placeParking(
  scene: T.Scene,
  shade: (x: number, z: number, r: number, a: number) => void,
) {
  const paint = new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.39, side: T.DoubleSide })
  const glass = new T.MeshStandardMaterial({
    roughness: 0.39,
    metalness: 0.18,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const cars = parked(),
    blockers: { x: number; z: number; r: number }[] = []
  const dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    normal = new T.Vector3()
  for (const wagon of [false, true]) {
    const subset = cars.filter((c) => c.wagon === wagon)
    const { shell, trim } = automobile(wagon)
    const bodies = new T.InstancedMesh(shell, paint, subset.length)
    const details = new T.InstancedMesh(trim, glass, subset.length)
    subset.forEach(({ x, z, yaw, paint: tint, size }, i) => {
      normal
        .set(elevation(x - 1, z) - elevation(x + 1, z), 2, elevation(x, z - 1) - elevation(x, z + 1))
        .normalize()
      dummy.position.set(x, elevation(x, z), z)
      dummy.quaternion.setFromUnitVectors(up, normal)
      dummy.rotateY(yaw)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      bodies.setMatrixAt(i, dummy.matrix)
      details.setMatrixAt(i, dummy.matrix)
      bodies.setColorAt(i, new T.Color(tint))
      for (const v of [-1.407, 0, 1.407]) {
        const cx = x + Math.sin(yaw) * v * size,
          cz = z + Math.cos(yaw) * v * size
        blockers.push({ x: cx, z: cz, r: 0.967 * size })
        shade(cx, cz, 1.77, 0.86)
      }
    })
    bodies.castShadow = bodies.receiveShadow = details.receiveShadow = true
    scene.add(bodies, details)
  }
  return blockers
}
