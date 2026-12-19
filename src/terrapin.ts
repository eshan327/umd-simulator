import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { granite } from './fountain'
import { weather } from './conditions'
import { elevation } from './world'

const x = -198.6,
  z = 3.8
export const marker = { x, z, width: 1.53, depth: 1.09 }
export const nearBronze = (px: number, pz: number) => Math.hypot(px - x - 0.61, pz - z) < 1.69

// An original natural-history study of a diamondback terrapin. Elliptical
// shell sections share a single surface so the engraved scutes stay attached.
export function terrapin(scene: T.Scene) {
  const base = elevation(x, z)
  const sculpture = new T.Group()
  sculpture.position.set(x, base, z)
  scene.add(sculpture)
  const limestone = new T.MeshStandardMaterial({
    color: 0xefe2cf,
    roughness: 0.86,
    map: granite(),
    bumpMap: granite(),
    bumpScale: 0.002,
  })
  const pedestal = [
    new RoundedBoxGeometry(1.53, 0.32, 1.09, 2, 0.015).translate(0, 0.009, 0),
    new RoundedBoxGeometry(1.42, 0.062, 0.99, 2, 0.016).translate(0, 0.17, 0),
    new RoundedBoxGeometry(1.28, 0.672, 0.86, 2, 0.012).translate(0, 0.517, 0),
    new RoundedBoxGeometry(1.38, 0.058, 0.94, 2, 0.01).translate(0, 0.86, 0),
    new RoundedBoxGeometry(1.49, 0.102, 1.04, 3, 0.017).translate(0, 0.937, 0),
  ]
  const stone = new T.Mesh(mergeGeometries(pedestal), limestone)
  stone.castShadow = stone.receiveShadow = true
  sculpture.add(stone)
  const parts: T.BufferGeometry[] = []
  const bronze = 0x795135,
    dark = 0x3e3026,
    patina = 0x516050
  function add(g: T.BufferGeometry, hex: number) {
    const color = new T.Color(hex)
    const c = []
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const p = pos.getX(i),
        q = pos.getY(i),
        r = pos.getZ(i)
      const v =
        0.94 + 0.11 * Math.sin(73 * p + q) * Math.cos(56 * r - q) + 0.085 * Math.cos(294 * q + 73 * p)
      c.push(color.r * v, color.g * v, color.b * v)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    parts.push(g)
  }
  function oval(
    a: number,
    b: number,
    c: number,
    u: number,
    v: number,
    w: number,
    color = bronze,
    r = 0,
  ) {
    add(new T.SphereGeometry(1, 24, 14).scale(u, v, w).rotateZ(r).translate(a, b, c), color)
  }
  function line(p: number[][], radius: number, color = dark) {
    const curve = new T.CatmullRomCurve3(p.map((a) => new T.Vector3(...a)))
    add(new T.TubeGeometry(curve, p.length * 2, radius, 5), color)
  }
  add(new T.CylinderGeometry(0.52, 0.55, 0.038, 60).scale(1.22, 1, 0.82).translate(0, 1.005, 0), dark)
  oval(-0.09, 1.17, 0, 0.46, 0.137, 0.341, patina)
  const shell = (angle: number, t: number) => {
    const f = Math.sin(t),
      a = Math.cos(angle)
    return [
      -0.093 + 0.513 * a * f,
      1.22 + 0.271 * Math.cos(t) - 0.023 * a * a * f,
      0.374 * Math.sin(angle) * f * (1 - 0.092 * a),
    ]
  }
  const dome = new T.SphereGeometry(1, 72, 34, 0, Math.PI * 2, 0, Math.PI * 0.524)
  const uv = dome.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const a = (1 - uv.getX(i)) * 2 * Math.PI + Math.PI,
      t = (1 - uv.getY(i)) * Math.PI * 0.524
    const [u, v, w] = shell(a, t)
    dome.attributes.position.setXYZ(i, u, v, w)
  }
  dome.computeVertexNormals()
  add(dome, 0x856140)
  // Concentric growth lines each have a narrow polished edge.
  const arc = (a: number, b: number, t: number, steps = 28) =>
    Array.from({ length: steps + 1 }, (_, i) => shell(a + ((b - a) * i) / steps, t))
  for (const t of [0.43, 0.94, 1.35, 1.55]) {
    line(arc(0, 2 * Math.PI, t, 88), 0.0056, dark)
    line(arc(0, 2 * Math.PI, t - 0.026, 88), 0.0031, 0xaa8151)
  }
  for (const [lo, hi, count] of [
    [0.43, 0.94, 8],
    [0.94, 1.35, 12],
    [1.35, 1.57, 24],
  ]) {
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.5) * Math.PI * 2) / count
      line([shell(a, lo), shell(a + 0.033, (lo + hi) * 0.5), shell(a, hi)], 0.0046, dark)
      if (count < 20)
        for (const r of [0.43, 0.74]) {
          const mid = (lo + hi) * 0.5
          line(
            Array.from({ length: 15 }, (_, i) => {
              const angle = (i * Math.PI) / 7
              return shell(
                a + ((1 + r * Math.cos(angle)) * Math.PI) / count,
                mid + Math.sin(angle) * r * (hi - lo) * 0.5,
              )
            }),
            0.0017,
            0x62472f,
          )
        }
    }
  }
  // Neck, beak, orbital ridges, forelegs, webbed hind feet and claws.
  oval(0.406, 1.25, 0, 0.211, 0.095, 0.099, bronze, 0.407)
  oval(0.547, 1.344, 0, 0.142, 0.101, 0.105, 0x996538, 0.08)
  oval(0.639, 1.343, 0, 0.077, 0.059, 0.082, 0xca934b, 0.096)
  for (const side of [-1, 1]) {
    oval(0.576, 1.377, 0.082 * side, 0.044, 0.033, 0.023, 0xb0814c)
    oval(0.585, 1.378, 0.099 * side, 0.018, 0.016, 0.01, 0x2c2019)
    oval(0.691, 1.372, 0.034 * side, 0.009, 0.006, 0.006, dark)
    line(
      [
        [0.587, 1.316, side * 0.093],
        [0.657, 1.316, side * 0.076],
        [0.709, 1.327, 0],
      ],
      0.003,
    )
    oval(0.284, 1.144, 0.229 * side, 0.14, 0.084, 0.098, bronze, -0.4)
    oval(0.356, 1.093, 0.285 * side, 0.124, 0.063, 0.087, patina, -0.27)
    oval(-0.361, 1.122, 0.197 * side, 0.125, 0.087, 0.102, patina, 0.43)
    oval(-0.462, 1.081, 0.238 * side, 0.121, 0.064, 0.089, bronze, 0.21)
    for (let i = -2; i <= 2; i++) {
      const offset = i * 0.027
      for (const s of [-1, 1]) {
        const k = s < 0 ? -0.487 : 0.381,
          w = side * (s < 0 ? 0.224 : 0.285) + offset
        line(
          [
            [k, 1.081, w],
            [k + 0.057 * s, 1.052, w + offset * 0.22],
            [k + 0.124 * s, 1.027, w + offset * 0.51],
          ],
          0.011,
          0x906238,
        )
      }
    }
  }
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.53 })
  // Sky highlights remain visible on the polished shell under the portico trees.
  metal.onBeforeCompile = (s) => {
    s.uniforms.ambientSky = { value: weather.horizon }
    s.fragmentShader =
      'uniform vec3 ambientSky;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float canopy=sin(ray.z*27.)*.052+sin(ray.x*13.)*.075;
    float gloss=smoothstep(.18,.45,ray.y+canopy);
    vec3 tint=vec3(.067,.052,.032)+diffuseColor.rgb*.74;
    outgoingLight+=ambientSky*tint*(.086+.78*gloss+pow(max(0.,ray.y),6.)*.47);
    #include <opaque_fragment>`,
      )
  }
  const body = new T.Mesh(mergeGeometries(parts), metal)
  body.castShadow = body.receiveShadow = true
  sculpture.add(body)
}
