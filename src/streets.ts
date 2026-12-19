import { bays, spacing } from './parking'
import * as T from 'three'
import paving from '../study/data/paving.json'
import { extraPaving } from './extension'

// The county layer mixes narrow paths, parking and roadway. Markings,
// curb tones and links from mapped sidewalks to doorsteps are illustrative.
export function pavementDetails(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.scale(1, -1)
  type XY = [number, number]
  function line(points: XY[], width: number, color: string) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.beginPath()
    for (const [x, z] of points) ctx.lineTo(x, z)
    ctx.stroke()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'square'
  const concrete = '#ff0000',
    brick = '#00ff00'
  // The library's projecting stone porch sits over a cut in the survey.
  line(
    [
      [-204, 0.4],
      [-210, 0.4],
    ],
    13.6,
    concrete,
  )
  line(
    [
      [-151.3, 104],
      [-150.9, 117.8],
    ],
    3.45,
    brick,
  )
  line(
    [
      [242, 51],
      [242, 57.7],
    ],
    3.35,
    concrete,
  )
  line(
    [
      [239, -65],
      [239, -71.2],
    ],
    3.35,
    concrete,
  )
  line(
    [
      [-71.1, 142.4],
      [-71, 149.7],
      [-65.1, 153.3],
    ],
    3.15,
    brick,
  )
  line(
    [
      [37.95, 140.8],
      [38, 144.4],
    ],
    3.5,
    concrete,
  )
  // Two further connections serve the ESJ ground and loft doors.
  line(
    [
      [21, -78.7],
      [20.9, -83.3],
    ],
    2.95,
    concrete,
  )
  line(
    [
      [44.1, -77.3],
      [43.95, -83.7],
    ],
    2.95,
    concrete,
  )
  const yellow = '#ff54ff',
    white = '#ffffff'
  for (const p of [...paving, ...extraPaving]) {
    if (p.code !== 1201 && p.code !== 1202) continue
    // Stop curbs at artificial GIS clip lines where adjacent tiles meet.
    for (const ring of p.xy) {
      ctx.beginPath()
      for (let i = 1; i < ring.length; i++) {
        const [x, n] = ring[i - 1],
          [u, m] = ring[i]
        if (
          (Math.abs(n - m) < 0.08 && Math.abs(Math.abs(n) - 120) < 0.09) ||
          (Math.abs(x - u) < 0.08 && (Math.abs(x + 290) < 0.09 || Math.abs(x - 310) < 0.09))
        )
          continue
        ctx.moveTo(x, -n)
        ctx.lineTo(u, -m)
      }
      ctx.lineWidth = p.code === 1201 ? 0.23 : 0.16
      ctx.strokeStyle = p.surface === 'Concrete' ? concrete : '#c50051'
      ctx.stroke()
    }
  }
  for (const [x, z, count, across] of bays) {
    ctx.save()
    ctx.translate(x, z)
    if (across) ctx.rotate(Math.PI / 2)
    for (let i = 0; i <= count; i++) {
      const u = (i - 0.5) * spacing
      line(
        [
          [u, -2.49],
          [u, 2.49],
        ],
        0.138,
        white,
      )
    }
    ctx.restore()
  }
  // Centre lines follow the major bends, interrupted at crossings.
  for (const offset of [-0.14, 0.14]) {
    line(
      [
        [185.7 + offset, -98],
        [184.4 + offset, -65],
        [185.2 + offset, -23],
      ],
      0.127,
      yellow,
    )
    line(
      [
        [186.1 + offset, 12],
        [187.8 + offset, 84],
        [188.8 + offset, 150],
      ],
      0.127,
      yellow,
    )
    line(
      [
        [-237, -172.4 + offset],
        [-151, -173 + offset],
        [-6, -174.4 + offset],
        [59, -175.1 + offset],
      ],
      0.125,
      yellow,
    )
    line(
      [
        [-317 + offset, 129],
        [-293 + offset, 148],
        [-269 + offset, 169],
        [-248 + offset, 192],
      ],
      0.14,
      yellow,
    )
  }
  function crossing(x: number, z: number, angle: number, length: number) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(angle)
    for (let i = -length / 2 + 0.34; i < length / 2; i += 0.82)
      line(
        [
          [i, -1.74],
          [i, 1.74],
        ],
        0.39,
        white,
      )
    ctx.restore()
  }
  crossing(185.3, -5.4, -0.023, 16.8)
  crossing(184.5, -63.3, -0.023, 7.4)
  crossing(187.5, 55.4, -0.023, 7.4)
  crossing(-184.4, -172.9, 1.56, 7.2)
  crossing(-37.5, -174.1, 1.56, 7.2)
  crossing(65, 166.6, 1.525, 5.6)
  ctx.restore()
}

// A local symbol, so the signs work without a font or an extra texture load.
// Plates and posts are merged into one low-detail instanced draw.
export function crossingSigns(scene: T.Scene, yAt: (x: number, z: number) => number) {
  const positions: number[] = [],
    colors: number[] = [],
    normals: number[] = []
  function add(mesh: T.BufferGeometry, hex: number) {
    const g = mesh.index ? mesh.toNonIndexed() : mesh
    const color = new T.Color(hex)
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i))
      normals.push(n.getX(i), n.getY(i), n.getZ(i))
      colors.push(color.r, color.g, color.b)
    }
  }
  const grey = 0x777b76,
    ink = 0x171916,
    yellow = 0xdde52c
  add(new T.CylinderGeometry(0.033, 0.04, 3.29, 8).translate(0, 1.537, 0), grey)
  add(new T.CylinderGeometry(0.063, 0.085, 0.11, 10).translate(0, 0.035, 0), 0x535857)
  const y = 2.77
  for (const [size, z, color] of [
    [0.806, 0.049, grey],
    [0.799, 0.055, yellow],
    [0.76, 0.058, ink],
    [0.729, 0.061, yellow],
  ])
    add(new T.BoxGeometry(size, size, 0.01).rotateZ(Math.PI / 4).translate(0, y, z), color)
  function stroke(x: number, v: number, u: number, w: number, size: number) {
    add(
      new T.BoxGeometry(Math.hypot(u - x, w - v) + size * 0.37, size, 0.006)
        .rotateZ(Math.atan2(w - v, u - x))
        .translate((x + u) / 2, y + (v + w) / 2, 0.073),
      ink,
    )
  }
  add(new T.CircleGeometry(0.055, 12).translate(-0.04, y + 0.241, 0.077), ink)
  stroke(-0.025, 0.145, 0.036, -0.028, 0.106)
  stroke(-0.042, 0.151, -0.086, 0.057, 0.046)
  stroke(-0.086, 0.057, -0.186, 0.009, 0.045)
  stroke(0.003, 0.151, 0.125, 0.087, 0.052)
  stroke(0.125, 0.087, 0.127, -0.02, 0.045)
  stroke(0.032, -0.024, -0.125, -0.23, 0.068)
  stroke(0.05, -0.028, 0.108, -0.169, 0.069)
  stroke(0.108, -0.169, 0.189, -0.205, 0.061)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const poles = [
    [175, -2.5, 0],
    [194.65, -8.3, Math.PI],
    [189.4, -66.7, Math.PI],
    [192.5, 52, Math.PI],
    [-40, -179, -Math.PI / 2],
    [-34, -169.8, Math.PI / 2],
    [68, 162.6, Math.PI / 2],
  ]
  const signs = new T.InstancedMesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true }),
    poles.length,
  )
  signs.castShadow = signs.receiveShadow = true
  poles.forEach(([x, z, a], i) =>
    signs.setMatrixAt(i, new T.Matrix4().makeRotationY(a).setPosition(x, yAt(x, z), z)),
  )
  scene.add(signs)
  return poles.map(([x, z]) => ({ x, z, r: 0.09 }))
}
