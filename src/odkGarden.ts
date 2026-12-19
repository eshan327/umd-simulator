import * as T from 'three'
import { seeded } from './world'
import { weather } from './conditions'

// A close fit to the small rectangular void in county polygon 188222. The
// fall of the Mall exposes more of the brick skirt on the fountain side.
export function odkGarden(scene: T.Scene) {
  const random = seeded(188222)
  const pos: number[] = [],
    colors: number[] = [],
    index: number[] = []
  const tint = new T.Color()
  function point(x: number, y: number, z: number, hex: number, value = 1) {
    const i = pos.length / 3
    pos.push(x, y, z)
    tint.setHex(hex).multiplyScalar(value)
    colors.push(tint.r, tint.g, tint.b)
    return i
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, hex: number, value = 1) {
    const start = pos.length / 3
    for (const k of [-1, 1])
      for (const [a, b] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ])
        point(x + w * 0.5 * a, y + h * 0.5 * k, z + d * 0.5 * b, hex, value * (k < 0 ? 0.49 : 1))
    index.push(start + 4, start + 5, start + 6, start + 4, start + 6, start + 7)
    for (let i = 0; i < 4; i++) {
      const a = start + i,
        b = start + ((i + 1) % 4)
      index.push(a, b, b + 4, a, b + 4, a + 4)
    }
  }
  block(0, -0.337, 0, 8.01, 0.534, 3.86, 0x3d291c)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++)
      block((i - 5.5) * 0.68, -0.044, side * 1.9, 0.674, 0.088, 0.225, 0xc8b99c, 0.85 + random() * 0.17)
    for (let i = 0; i < 6; i++)
      block(3.969 * side, -0.044, (i - 2.5) * 0.596, 0.223, 0.088, 0.591, 0xc8b99c, 0.85 + random() * 0.17)
    for (let row = 0; row < 6; row++) {
      const split = row % 2
      for (let i = 0; i < 40 + split; i++)
        block(
          Math.max(-3.91, Math.min(3.91, (i - 19.5 - split * 0.5) * 0.198)),
          -0.119 - 0.076 * row,
          side * 1.937,
          split && (i === 0 || i === 40) ? 0.095 : 0.194,
          0.071,
          0.07,
          0x924932,
          0.61 + random() * 0.48,
        )
      for (let i = 0; i < 20 + split; i++)
        block(
          3.997 * side,
          -0.119 - 0.076 * row,
          Math.max(-1.93, Math.min(1.93, (i - 9.5 - split * 0.5) * 0.198)),
          0.079,
          0.071,
          split && (i === 0 || i === 20) ? 0.096 : 0.195,
          0x874332,
          0.71 + random() * 0.46,
        )
    }
  }
  // Layered broadleaf rosettes, gold and red blooms. Keep their tops below
  // the sightline from the east end towards the dial and library.
  const leaves = [0x4e6529, 0x628031, 0x73802d, 0x3e5621]
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 9; j++) {
      const x = (i - 9.5) * 0.385 + (random() - 0.5) * 0.12,
        z = (j - 4) * 0.382 + (random() - 0.5) * 0.14
      const centre = Math.max(0, 1 - Math.hypot(x * 0.324, z * 0.89))
      const h = 0.165 + random() * 0.103 + 0.303 * centre
      const leaf = leaves[Math.floor(random() * 4)]
      for (let k = 0; k < 22; k++) {
        const angle = k * 2.4 + x + random() * 0.42,
          c = Math.cos(angle),
          s = Math.sin(angle)
        const r = 0.081 + 0.247 * Math.sqrt(k / 22),
          w = 0.047 + random() * 0.056
        const height = h * (1.15 - (0.72 * k) / 22) * (0.74 + 0.43 * random()),
          v = 0.72 + random() * 0.49
        const a = point(x, -0.085, z, leaf, 0.17)
        const b = point(x + c * r * 0.69 - w * s, height * 0.73, z + s * r * 0.69 + w * c, leaf, v * 0.81)
        const d = point(x + c * r, height, z + s * r, leaf, v * 1.31)
        const e = point(x + c * r * 0.62 + w * s, height * 0.85, z + s * r * 0.62 - w * c, leaf, v * 0.66)
        index.push(a, b, d, a, d, e)
      }
      const flower = j <= 1 || j >= 7 || i <= 1 || i >= 18 ? 0xffbb19 : centre > 0.4 ? 0xf8d843 : 0xe23a22
      for (let k = 0; k < 4; k++) {
        const a = k * 2.4 + x,
          d = 0.04 + random() * 0.128
        const u = x + d * Math.cos(a),
          v = z + d * Math.sin(a),
          y = h * (1.054 - 0.29 * d) + 0.019
        const width = 0.032 + 0.028 * random(),
          tip = point(u, y, v, 0xc4710b)
        for (let n = 0; n < 10; n++) {
          const alpha = a + (n * Math.PI) / 5
          const r = width * (n % 2 ? 0.57 : 1)
          point(
            u + r * Math.cos(alpha),
            y + random() * 0.013 + (n % 2 ? 0.006 : 0.027),
            v + r * Math.sin(alpha),
            flower,
            0.68 + random() * 0.44,
          )
        }
        for (let n = 0; n < 10; n++) index.push(tip, tip + 1 + ((n + 1) % 10), tip + 1 + n)
      }
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const winter = { value: 0 }
  const shrink = 'if(position.y>0.) transformed.y=mix(transformed.y,-.045+.17*position.y,dormant);'
  mat.onBeforeCompile = (s) => {
    s.uniforms.dormant = winter
    s.vertexShader =
      'uniform float dormant;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      ${shrink}
      if(position.y>0.)vColor.rgb=mix(vColor.rgb,vec3(.087,.052,.021),dormant);
      `,
      )
  }
  const mesh = new T.Mesh(geometry, mat)
  mesh.name = 'West fountain bed'
  mesh.position.set(-8.88, 5.648, -2.326)
  mesh.rotation.y = 0.0359
  // Winter pruning changes the silhouette in the shadow pass as well.
  mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  mesh.customDepthMaterial.onBeforeCompile = (s) => {
    s.uniforms.dormant = winter
    s.vertexShader =
      'uniform float dormant;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + shrink)
  }
  mesh.onBeforeShadow = mesh.onBeforeRender = () => {
    winter.value = weather.winter
  }
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  return { x: mesh.position.x, z: mesh.position.z, width: 8.25, depth: 4.16 }
}
