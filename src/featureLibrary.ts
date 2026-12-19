import * as T from 'three'
import { Masonry, pattern } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { Seat } from './world'

// Fourth floor. The official Reading Room photograph shows dark timber,
// trestle stretchers, a twin bronze desk light and an outlet below each arm.
export function readingFurniture(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  block: (x: number, z: number, w: number, d: number) => void,
  seats: Seat[],
  ceiling: number,
  random: () => number,
) {
  const { metal, lamp, plain, wood } = m
  const bronze = 0x60452e,
    walnut = 0x633822,
    edge = 0x4d2a1c
  let carpet: T.Material | undefined
  function readingCarpet(x: number, z: number, w: number, d: number) {
    carpet ??= m.surfaceMap(
      pattern(512, 512, (ctx, r) => {
        ctx.fillStyle = '#4b525c'
        ctx.fillRect(0, 0, 512, 512)
        for (let j = -1; j <= 4; j++)
          for (let i = -1; i <= 4; i++) {
            const x = i * 128 + (j % 2 ? 64 : 0),
              y = j * 128
            ctx.lineWidth = 1.8
            for (let k = 0; k < 8; k++) {
              ctx.strokeStyle = (j + i) % 2 ? '#bda57989' : '#9d9c93a0'
              const a = (k * Math.PI) / 4
              ctx.beginPath()
              ctx.moveTo(x, y)
              ctx.bezierCurveTo(
                x + 35 * Math.cos(a - 0.66),
                y + 35 * Math.sin(a - 0.66),
                x + 53 * Math.cos(a),
                y + 53 * Math.sin(a),
                x + 23 * Math.cos(a + 0.16),
                y + 23 * Math.sin(a + 0.16),
              )
              ctx.stroke()
            }
          }
        for (let k = 0; k < 90000; k++) {
          ctx.fillStyle = r() > 0.49 ? '#1d21294d' : '#a39f8c51'
          ctx.fillRect(r() * 512, r() * 512, 1, 2)
        }
      }),
      0.94,
    )
    b.box(carpet, 0xffffff, x, 0.0075, z, w - 0.17, 0.004, d - 0.17, 2.78)
  }
  function pendant(x: number, z: number) {
    const base = Math.min(2.48, ceiling - 0.36)
    b.geometry(
      lamp,
      0xfff7e8,
      new T.SphereGeometry(0.347, 20, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
        .scale(1, 0.51, 1)
        .translate(x, base, z),
    )
    b.rod(metal, bronze, [x, base - 0.008, z], [x, base + 0.021, z], 0.351, 20)
    b.rod(metal, bronze, [x, base - 0.194, z], [x, base - 0.159, z], 0.048, 8)
    b.rod(metal, bronze, [x, ceiling - 0.042, z], [x, ceiling - 0.007, z], 0.116, 12)
    for (let j = 0; j < 4; j++) {
      const t = (j * Math.PI) / 2
      b.rod(
        metal,
        bronze,
        [x + 0.077 * Math.sin(t), ceiling - 0.026, z + 0.077 * Math.cos(t)],
        [x + 0.331 * Math.sin(t), base, z + 0.331 * Math.cos(t)],
        0.008,
        5,
      )
    }
  }
  function table(x: number, z: number) {
    const w = 3.74,
      d = 1.216
    block(x, z, w, d)
    m.shadow(x, z, w, d)
    b.box(wood, walnut, x, 0.724, z, w, 0.075, d)
    b.box(wood, edge, x, 0.674, z, w - 0.044, 0.037, d - 0.035)
    b.box(wood, edge, x, 0.157, z, w - 0.286, 0.101, 0.118)
    for (const side of [-1, 1]) {
      const u = x + side * 1.693
      b.box(wood, edge, u, 0.064, z, 0.147, 0.112, 1.081)
      b.box(wood, walnut, u, 0.359, z, 0.113, 0.621, 0.707)
      b.box(wood, edge, x, 0.617, z + side * 0.532, w - 0.213, 0.112, 0.052)
      const pole = x + 0.932 * side
      b.box(metal, bronze, pole, 0.802, z, 0.41, 0.083, 0.129)
      b.rod(metal, bronze, [pole, 0.816, z], [pole, 1.294, z], 0.017, 10)
      b.rod(metal, bronze, [pole - 0.425, 1.273, z], [pole + 0.425, 1.273, z], 0.016, 8)
      for (const a of [-1, 1]) {
        const head = pole + a * 0.419
        b.rod(metal, bronze, [head, 1.211, z], [head, 1.29, z], 0.044, 10)
        b.geometry(lamp, 0xffedcc, new T.CylinderGeometry(0.067, 0.143, 0.105, 14).translate(head, 1.171, z))
        b.rod(metal, bronze, [head, 1.113, z], [head, 1.124, z], 0.145, 14)
        b.rod(lamp, 0xffeccb, [head, 1.108, z], [head, 1.119, z], 0.137, 14)
        b.box(plain, 0x2d2620, pole, 0.802, z + a * 0.066, 0.194, 0.059, 0.008)
        for (const k of [-1, 1])
          b.box(plain, 0xb1ad9d, pole + k * 0.062, 0.802, z + a * 0.071, 0.03, 0.025, 0.006)
      }
      for (let i = 0; i < 4; i++) {
        const cx = x + (i - 1.5) * 0.923,
          cz = z + side * (0.904 + random() * 0.049)
        block(cx, cz, 0.51, 0.51)
        m.shadow(cx, cz, 0.59, 0.54)
        seats.push({
          x: cx,
          y: 0.475,
          z: cz,
          yaw: side > 0 ? 0 : Math.PI,
          standX: cx,
          standZ: cz + side * 0.693,
        })
        b.box(wood, walnut, cx, 0.444, cz, 0.488, 0.062, 0.492)
        for (const a of [-1, 1]) {
          b.box(wood, edge, cx + a * 0.209, 0.226, cz - side * 0.191, 0.047, 0.437, 0.047)
          b.box(wood, walnut, cx + a * 0.209, 0.473, cz + side * 0.211, 0.048, 0.926, 0.052)
          b.box(wood, edge, cx + a * 0.209, 0.189, cz, 0.023, 0.038, 0.401)
        }
        for (let k = -2; k <= 2; k++)
          b.box(wood, walnut, cx + k * 0.067, 0.711, cz + side * 0.22, 0.035, 0.43, 0.027)
        b.box(wood, walnut, cx, 0.929, cz + side * 0.221, 0.482, 0.086, 0.059)
        if (random() < 0.34) {
          const v = z + side * 0.324
          b.box(plain, random() > 0.52 ? 0x334a57 : 0x7b4435, cx, 0.767, v, 0.362, 0.009, 0.261)
          for (const k of [-1, 1]) {
            b.box(plain, 0xf7f0dd, cx + 0.086 * k, 0.778, v, 0.169, 0.016, 0.246)
            for (let n = 0; n < 7; n++)
              b.box(
                plain,
                0x999480,
                cx + 0.086 * k,
                0.787,
                v - 0.081 + n * 0.024,
                0.092 + random() * 0.044,
                0.001,
                0.004,
              )
          }
          b.rod(plain, 0x263547, [cx + 0.222, 0.77, v - 0.07], [cx + 0.247, 0.77, v + 0.083], 0.006, 5)
        }
      }
    }
  }
  return { readingCarpet, pendant, table }
}
