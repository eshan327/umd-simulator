import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Shapes are relative to the GLB head joint. Both the close rig and distant
// batched skeleton carry the same accessories, anchored to the same bone.
const shapes = new Map<number, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>()
function accessory(style: number) {
  const parts: T.BufferGeometry[] = []
  function piece(g: T.BufferGeometry, x: number, y: number, z: number, tint = 1) {
    const packed = g
    const colors = new Float32Array(packed.attributes.position.count * 3).fill(tint)
    packed.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(packed.translate(x, y, z))
  }
  function oval(x: number, y: number, z: number, w: number, h: number, d: number, tint = 1, high = false) {
    piece(new T.SphereGeometry(1, high ? 16 : 8, high ? 10 : 5).scale(w, h, d), x, y, z, tint)
  }
  // Overlapping tapered locks soften the crown, fringe and the outline
  // behind the ears. Their ends turn inward instead of ending in a flat cap.
  function lock(points: T.Vector3[], width: number, tint: number) {
    const curve = new T.CatmullRomCurve3(points)
    const segments = 6,
      radialSegments = 5
    const geometry = new T.TubeGeometry(curve, segments, 1, radialSegments, false)
    const p = geometry.attributes.position
    for (let k = 0; k <= segments; k++) {
      const t = k / segments
      const center = curve.getPointAt(t)
      const r = width * (0.012 + 0.988 * Math.sin(Math.PI * Math.pow(t, 0.84)))
      for (let j = k * (radialSegments + 1); j < (k + 1) * (radialSegments + 1); j++) {
        p.setXYZ(
          j,
          center.x + (p.getX(j) - center.x) * r,
          center.y + (p.getY(j) - center.y) * r,
          center.z + (p.getZ(j) - center.z) * r,
        )
      }
    }
    // Share the longitudinal seam so the crowd simplifier can
    // collapse a narrow strand without preserving a false border.
    const indices = geometry.index!
    for (let j = 0; j < indices.count; j++) {
      const i = indices.getX(j)
      if (i % (radialSegments + 1) === radialSegments) indices.setX(j, i - radialSegments)
    }
    // TubeGeometry already provides continuous radial normals, including
    // both sides of the seam. Retain those through the taper.
    piece(geometry, 0, 0, 0, tint)
  }
  if (style === 1 || style === 2) {
    const knit = style === 2
    const dome = new T.SphereGeometry(1, 20, 8, 0, 2 * Math.PI, 0, 1.82).scale(
      0.094,
      knit ? 0.118 : 0.096,
      0.114,
    )
    piece(dome, 0, knit ? 0.094 : 0.107, -0.008)
    piece(
      new T.CylinderGeometry(0.096, 0.094, knit ? 0.036 : 0.016, 22).scale(1, 1, 1.19),
      0,
      knit ? 0.091 : 0.092,
      -0.008,
      0.82,
    )
    if (!knit) {
      piece(new T.SphereGeometry(1, 16, 5).scale(0.096, 0.007, 0.074).rotateX(0.09), 0, 0.091, 0.107, 0.91)
      oval(0, 0.202, 0.003, 0.011, 0.006, 0.011, 0.76)
      piece(new T.BoxGeometry(0.045, 0.015, 0.005), 0, 0.092, -0.121, 0.27)
      piece(new T.BoxGeometry(0.025, 0.015, 0.006).rotateX(-0.29), 0, 0.133, 0.102, 2.2)
    } else {
      piece(
        new T.TorusGeometry(0.094, 0.004, 5, 24).rotateX(Math.PI / 2).scale(1, 1, 1.19),
        0,
        0.109,
        -0.008,
        0.83,
      )
    }
  } else {
    // The front hairline sits above the brow, with short temples wrapping
    // around the ears. Longer cuts continue past the nape in separate locks.
    const curl = style === 6,
      long = style === 5 || style === 8,
      bun = style === 4
    const around = curl ? 42 : 38,
      rows = curl ? 16 : 14
    const positions: number[] = [],
      tones: number[] = [],
      indices: number[] = [],
      uv: number[] = []
    for (let k = 0; k <= rows + 1; k++) {
      const t = Math.min(1, k / rows)
      for (let i = 0; i < around; i++) {
        const angle = (i * 2 * Math.PI) / around
        const u = Math.sin(angle),
          v = Math.cos(angle)
        const front = T.MathUtils.smoothstep(v, 0.22, 0.98)
        const sides = T.MathUtils.smoothstep(1 - v, 0.27, 0.8)
        const nape = T.MathUtils.smoothstep(-v, -0.12, 1)
        const wavy = style === 8
        const part = 0.5 + 0.5 * Math.sin(6 * angle + 5 * t)
        // Hair follows the forward edge of the ear, then lifts clear of the lobe.
        const temple = Math.exp(-(((v - 0.345) * 5.25) ** 2))
        const edge =
          1.765 + 0.66 * nape - front * (style === 3 ? 0.22 : 0.366) + 0.082 * part + 0.116 * temple
        const phi = edge * (long ? Math.min(1, t * 1.48) : t)
        const strand = angle * (curl ? 13 : 9) + phi * 2.5 + 0.63 * Math.cos(5 * angle + 2 * t)
        const wave = Math.sin(strand) * Math.cos(phi * (curl ? 11 : 5) + angle)
        const ridge =
          0.0027 * Math.sin(5 * angle + phi) + 0.0021 * Math.cos(strand) + wave * (curl ? 0.004 : 0.0027)
        const sleeve = long ? T.MathUtils.smoothstep(t, 0.58, 1) * sides : 0
        const fall = sleeve * (wavy ? 0.18 : 0.122) * (0.91 + 0.073 * Math.cos(5 * angle) + 0.062 * wave)
        const sweep = style === 3 ? 0.021 : long ? -0.014 : 0.006
        // Bring all meridians to one common pole. Waviness increases
        // away from it so the crown stays closed when backlit.
        const volume =
          (curl ? 0.009 : long ? 0.006 : style === 3 ? 0.004 : 0.0) +
          ridge * T.MathUtils.smoothstep(phi, 0, 0.74) * 0.77
        const hem = T.MathUtils.smoothstep(t, 0.78, 1)
        // Fold the open rim back under the hairline and behind each ear.
        const tuck = k > rows ? 0.585 : 1
        const radius = Math.sin(phi) * (0.091 + volume - 0.013 * hem * (1 - sleeve)) * tuck
        const tail = (wavy ? 0.008 * Math.cos(19 * t + 4 * angle) : 0.002) * sleeve
        positions.push(
          (radius + tail + 0.011 * sleeve) * u + sweep * (1 - t) ** 2,
          0.091 + (0.106 + volume) * Math.cos(phi) * tuck + 0.0028 * wave * Math.sin(phi) - fall,
          -0.009 + v * (radius * 1.188 + tail) - (0.019 + 0.029 * nape) * sleeve,
        )
        const shade = (0.79 + 0.075 * Math.sin(strand) + 0.1 * wave + 0.18 * part - 0.25 * t) * tuck
        tones.push(shade, shade, shade)
        uv.push(i / around, t)
        if (k > 0) {
          const a = (k - 1) * around + i,
            b = (k - 1) * around + ((i + 1) % around)
          if (k > 1) indices.push(a, a + around, b)
          indices.push(k === 1 ? 0 : b, a + around, b + around)
        }
      }
    }
    const crown = new T.BufferGeometry()
    crown.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    crown.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
    crown.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    crown.setIndex(indices)
    crown.computeVertexNormals()
    parts.push(crown)
    // The two imported heads differ at the temples by up to a centimetre.
    // A soft inner layer fills the gap between the ear and the outer curls,
    // with short strands to interrupt a straight sideburn.
    for (const side of [-1, 1]) {
      const x = side * (curl ? 0.068 : 0.065)
      const root = new T.SphereGeometry(1, 12, 8).scale(0.018, 0.036, 0.031)
      const pos = root.attributes.position
      for (let j = 0; j < pos.count; j++) {
        // Narrow the sideburn as it turns toward the cheek.
        const end = 1 - T.MathUtils.smoothstep(pos.getY(j), -0.037, 0.025)
        pos.setX(j, pos.getX(j) * (1 - 0.27 * end) - side * 0.003 * end)
        pos.setZ(j, pos.getZ(j) * (1 - 0.37 * end) + 0.012 * end)
      }
      piece(root, x, 0.083, 0.005, 0.83)
      for (let j = 0; j < 3; j++) {
        const h = 0.046 + j * 0.006
        lock(
          [
            new T.Vector3(x, 0.132, 0.041),
            new T.Vector3(x * 1.168, 0.102, 0.026 + j * 0.006),
            new T.Vector3(x * 1.154, 0.073, 0.014 + j * 0.007),
            new T.Vector3(x * 1.05, h, 0.015 + j * 0.006),
          ],
          0.0061,
          0.912 + 0.037 * j,
        )
      }
    }
    const V = T.Vector3
    if (long) {
      for (let i = 0; i < 13; i++) {
        const a = 1.02 + (i * (Math.PI * 2 - 2.04)) / 12
        const reach = (style === 5 ? 0.113 : 0.159) + 0.04 * Math.sin(i * 38)
        const offset = Math.sin(i * 73) * 0.014
        const radial = (angle: number, h: number, r: number, d: number) =>
          new V(Math.sin(angle) * r, h, Math.cos(angle) * r * 1.08 - d)
        lock(
          [
            radial(a + 0.22, 0.194, 0.023, 0.009),
            radial(a + 0.04, 0.149, 0.08, 0.003),
            radial(a - 0.04, 0.08, 0.099, 0.008),
            radial(a + 0.09, 0.014, 0.095 + offset, 0.025),
            radial(a + 0.06, -reach * 0.54, 0.103, 0.046),
            radial(a - 0.07, -reach, 0.081 + offset, 0.065),
          ],
          0.009 + 0.002 * Math.cos(12 * i),
          0.85 + 0.13 * Math.sin(i * 13),
        )
      }
    } else if (style === 3 || style === 6) {
      const n = curl ? 16 : 10
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n
        const d = 0.005 * Math.cos(i * 8)
        const r = curl ? 0.103 : 0.095
        const knot = (angle: number, h: number, w: number) =>
          new V(w * Math.sin(angle), h, w * Math.cos(angle) * 1.125 - 0.008)
        const edge = 0.077 + 0.038 * Math.cos(a) + d
        lock(
          [
            knot(a - 0.94, 0.175, 0.024),
            knot(a - 0.52, 0.176 + d, 0.055),
            knot(a - 0.11, 0.151 + d, r * 0.794),
            knot(a + 0.081, 0.122 + d, r * 0.928),
            knot(a + 0.041, edge, r * 0.81),
          ],
          curl ? 0.0077 : 0.0061,
          0.919 + 0.071 * Math.cos(5 * a),
        )
      }
      if (!curl)
        for (let i = 0; i < 3; i++)
          lock(
            [
              new V(0.052, 0.166, 0.011),
              new V(0.018, 0.183 - i * 0.009, 0.056),
              new V(-0.039, 0.162 - i * 0.012, 0.078),
              new V(-0.071, 0.105 + i * 0.012, 0.058),
            ],
            0.009,
            0.906 + i * 0.063,
          )
    }
    if (bun) {
      oval(0.004, 0.171, -0.08, 0.057, 0.054, 0.062, 1.12, true)
      piece(new T.TorusGeometry(0.039, 0.009, 4, 16).rotateX(0.92), 0, 0.15, -0.069, 0.49)
    }
    if (style === 7) {
      oval(0.002, 0.075, -0.1, 0.038, 0.034, 0.054, 0.62)
      for (let i = -2; i <= 2; i++) {
        const s = i * 0.012
        piece(
          new T.SphereGeometry(1, 10, 7).scale(0.022, 0.127 - i * i * 0.009, 0.019).rotateX(0.22),
          s,
          -0.018,
          -0.142 + 0.007 * i * i,
          1 + i * 0.086,
        )
      }
    }
  }
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
  })
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vFiber;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFiber=position;')
    s.fragmentShader =
      'varying vec3 vFiber;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=vFiber;
      float sweep=atan(p.x,p.z+.009)+.54*p.y+.042*sin(p.y*27.+p.x*37.);
      float q=length(fwidth(p));
      float ribs=sin(63.*sweep+11.*sin(p.y*10.1)+3.*sin(11.*sweep+p.y*36.));
      float thread=sin(216.*sweep+5.*sin(p.y*41.+p.z*19.)+sin(38.*sweep));
      // Dark fibres still catch warm highlights under a diffuse sky.
      float dark=1.-smoothstep(.004,.073,dot(diffuseColor.rgb,vec3(.2,.7,.1)));
      diffuseColor.rgb+=vec3(.011,.0086,.0075)*dark;
      diffuseColor.rgb*=1.+(1.-smoothstep(.0009,.0036,q))*(.105*ribs+.092*thread);
    `,
      )
  }
  return new T.Mesh(mergeGeometries(parts), material)
}
export const styles = [1, 2, 3, 4, 5, 6, 7, 8]

// Slim acetate frames. The bridge clears the nose on both head shapes.
export function spectacles() {
  const bits: T.BufferGeometry[] = []
  const rod = (a: T.Vector3, b: T.Vector3, r: number) => {
    const g = new T.CylinderGeometry(r, r, a.distanceTo(b), 6, 1, true)
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
    )
    bits.push(g.translate(...a.clone().lerp(b, 0.5).toArray()))
  }
  const P = T.Vector3
  rod(new P(-0.012, 0.055, 0.111), new P(0.012, 0.055, 0.111), 0.0018)
  for (const side of [-1, 1]) {
    const shape = new T.TorusGeometry(0.024, 0.00175, 5, 24)
    const pos = shape.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i)
      pos.setXYZ(i, x * 1.12, y * 0.85 + 0.0017 * Math.cos(x * 107), pos.getZ(i) - x * side * 0.21)
    }
    bits.push(shape.translate(0.035 * side, 0.046, 0.105))
    rod(new P(0.06 * side, 0.049, 0.101), new P(0.074 * side, 0.05, 0.093), 0.0024)
    rod(new P(0.074 * side, 0.05, 0.093), new P(0.081 * side, 0.056, 0.001), 0.0021)
    rod(new P(0.081 * side, 0.056, 0.001), new P(0.078 * side, 0.036, -0.024), 0.002)
  }
  return new T.Mesh(mergeGeometries(bits), new T.MeshStandardMaterial({ color: 0x272327, roughness: 0.45 }))
}

export function headShape(style: number) {
  if (!shapes.has(style)) shapes.set(style, accessory(style))
  return shapes.get(style)!
}
