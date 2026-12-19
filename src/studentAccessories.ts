import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Shapes are relative to the GLB head joint. Both the close rig and distant
// batched skeleton carry the same accessories, anchored to the same bone.
const shapes = new Map<number, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>()
function accessory(style: number) {
  const parts: T.BufferGeometry[] = []
  function piece(g: T.BufferGeometry, x: number, y: number, z: number, tint = 1) {
    const packed = g.index ? g.toNonIndexed() : g
    const colors = new Float32Array(packed.attributes.position.count * 3).fill(tint)
    packed.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(packed.translate(x, y, z))
  }
  function oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint = 1,
    high = false,
  ) {
    piece(new T.SphereGeometry(1, high ? 16 : 8, high ? 10 : 5).scale(w, h, d), x, y, z, tint)
  }
  if (style === 1 || style === 2) {
    const knit = style === 2
    const dome = new T.SphereGeometry(1, 18, 7, 0, 2 * Math.PI, 0, 1.72).scale(
      0.105,
      knit ? 0.105 : 0.085,
      0.116,
    )
    piece(dome, 0, knit ? 0.109 : 0.117, 0.003)
    piece(
      new T.CylinderGeometry(0.105, 0.104, knit ? 0.038 : 0.017, 18).scale(1, 1, 1.11),
      0,
      knit ? 0.107 : 0.111,
      0.002,
      0.82,
    )
    if (!knit) {
      piece(
        new T.SphereGeometry(1, 16, 5).scale(0.096, 0.007, 0.074).rotateX(0.09),
        0,
        0.104,
        0.107,
        0.91,
      )
      oval(0, 0.202, 0.003, 0.011, 0.006, 0.011, 0.76)
      piece(new T.BoxGeometry(0.045, 0.015, 0.005), 0, 0.112, -0.112, 0.27)
      piece(new T.BoxGeometry(0.029, 0.02, 0.006), 0, 0.141, 0.116, 2.2)
    } else {
      for (let i = 0; i < 26; i++) {
        const a = (i * Math.PI) / 13
        oval(0.103 * Math.sin(a), 0.105, 0.003 + 0.114 * Math.cos(a), 0.003, 0.017, 0.003, 0.67)
      }
    }
  } else if (style === 3) {
    // Taper the hairline high at the temples and lower toward the nape.
    // Fine irregular ridges follow the sweep of the cut, with a slightly
    // fuller crown above the part and a soft fringe over the forehead.
    const around = 48,
      rows = 18
    const positions: number[] = [],
      indices: number[] = [],
      tones: number[] = []
    for (let k = 0; k <= rows; k++) {
      const t = k / rows
      for (let i = 0; i < around; i++) {
        const angle = (i * 2 * Math.PI) / around
        const u = Math.sin(angle),
          v = Math.cos(angle)
        const edge =
          1.83 - 0.51 * v - 0.18 * u * u + 0.06 * Math.sin(5 * angle) + 0.026 * Math.cos(13 * angle)
        const phi = edge * t
        const strand = angle * 19 + phi * 4.2 + 0.62 * Math.sin(angle * 7 - phi)
        const curl = Math.sin(strand) * Math.cos(phi * 17 + angle * 5)
        const ripple = Math.sin(phi) * (0.007 * Math.cos(5 * angle + phi * 3) + 0.008 * curl)
        const r = Math.sin(phi) * (1 + ripple * 3 - 0.06 * Math.max(0, t - 0.72))
        positions.push(
          0.104 * u * r + 0.016 * (1 - t) ** 2,
          0.106 + 0.099 * Math.cos(phi) + ripple,
          -0.009 + 0.118 * v * r,
        )
        const tone = 0.72 + 0.13 * Math.sin(strand) + 0.16 * curl + 0.26 * (1 - t)
        tones.push(tone, tone, tone)
        if (k > 0) {
          const j = (k - 1) * around + i,
            next = (k - 1) * around + ((i + 1) % around)
          if (k > 1) indices.push(j, j + around, next)
          indices.push(next, j + around, next + around)
        }
      }
    }
    const crown = new T.BufferGeometry()
    crown.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    crown.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
    crown.setAttribute(
      'uv',
      new T.Float32BufferAttribute(new Float32Array((2 * positions.length) / 3), 2),
    )
    crown.setIndex(indices)
    crown.computeVertexNormals()
    parts.push(crown.toNonIndexed())
  } else {
    oval(0, 0.137, -0.02, 0.096, 0.077, 0.102, 1, true)
    oval(0, 0.102, -0.044, 0.091, 0.081, 0.089, 0.94, true)
    if (style === 4) {
      oval(0.006, 0.205, -0.078, 0.067, 0.054, 0.063, 1.1, true)
      oval(0.011, 0.175, -0.063, 0.047, 0.03, 0.043, 0.48)
    } else {
      oval(0, 0.014, -0.098, 0.099, 0.155, 0.055, 0.93, true)
      for (let i = -4; i <= 4; i++) {
        const shift = i / 4
        oval(
          0.078 * shift,
          0.012 + 0.014 * Math.sin(i),
          -0.101 + 0.024 * shift * shift,
          0.025,
          0.147,
          0.051,
          0.94 + 0.1 * Math.cos(i * 3),
          true,
        )
      }
    }
  }
  return new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }),
  )
}
export function headShape(style: number) {
  if (!shapes.has(style)) shapes.set(style, accessory(style))
  return shapes.get(style)!
}
