import type { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import type { MappedPlan } from './mappedPlan'

// Photograph references and assumptions in docs/esj-plan.md. The stair's
// exposed profile follows the landing. Inside the landing the shared stair
// handles walking, changes of floor and continuity with the upper level.
export function esjInterior(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  block: (x: number, z: number, w: number, d: number) => void,
  plan: MappedPlan,
  floor: string,
  h: number,
) {
  const { wood, plain, metal, lamp } = m
  const red = 0xc62334,
    stone = 0xd3c8be,
    steel = 0x9d9e9b,
    oak = 0xb87d50
  if (plan.core) {
    const [x, , z] = plan.core
    const x0 = x - 1.92,
      run = 3.54,
      depth = run + 1.32
    const risers = Math.round(h / 0.35)
    block(x0 - depth / 2, z, depth, 3.06)
    b.box(plain, stone, x0 - run - 0.66, h * 0.5 - 0.115, z, 1.32, 0.23, 3.02)
    for (const side of [-1, 1]) {
      const height = (t: number) => h * (side < 0 ? 1 - t / 2 : t / 2)
      const center = z + side * 0.75
      for (let i = 0; i < risers; i++) {
        const u = x0 - (run * (i + 0.5)) / risers,
          y = height((i + (side > 0 ? 1 : 0)) / risers)
        b.box(plain, stone, u, y - 0.13, center, run / risers + 0.007, 0.258, 1.49)
        b.box(metal, 0x5c5551, u + side * (run / risers / 2 - 0.036), y, center, 0.034, 0.009, 1.44)
      }
      for (const edge of [0, 1]) {
        const v = z + side * (0.064 + edge * 1.421)
        for (const f of [-1, 1]) {
          const w = v + f * 0.052
          b.face(plain, red, [
            [x0, height(0) - 0.32, w],
            [x0 - run, height(1) - 0.32, w],
            [x0 - run, height(1) + 1.04, w],
            [x0, height(0) + 1.04, w],
          ])
        }
        b.face(plain, 0xe0474d, [
          [x0, height(0) + 1.04, v - 0.052],
          [x0 - run, height(1) + 1.04, v - 0.052],
          [x0 - run, height(1) + 1.04, v + 0.052],
          [x0, height(0) + 1.04, v + 0.052],
        ])
        const rail = v + side * (edge ? -0.13 : 0.13)
        b.rod(metal, steel, [x0, height(0) + 0.884, rail], [x0 - run, height(1) + 0.884, rail], 0.03, 9)
        for (const t of [0.1, 0.5, 0.9])
          b.rod(
            metal,
            steel,
            [x0 - t * run, height(t) + 0.865, v],
            [x0 - t * run, height(t) + 0.865, rail],
            0.017,
            6,
          )
      }
      b.box(plain, red, x0 - run - 0.66, h * 0.5 + 0.36, z + side * 1.49, 1.35, 1.36, 0.11)
    }
    b.box(plain, red, x0 - depth, h * 0.5 + 0.36, z, 0.12, 1.36, 3.06)
    for (const s of [-1, 1]) {
      b.box(plain, red, x - 0.9, 0.53, z + s * 1.56, 1.79, 1.06, 0.073)
      b.box(metal, steel, x - 0.9, 0.094, z + s * 1.6, 1.81, 0.19, 0.052)
    }
  }
  if (floor !== '1') return
  // Recessed paired luminaires and air slots run parallel to the concourse.
  for (const z of [-2.42, -0.16]) {
    for (let n = 0; n < 21; n++) {
      const x = -16.3 + n * 2.66
      for (const t of [-1, 1]) {
        b.rod(metal, 0x645f58, [x + t * 0.108, h - 0.011, z], [x + t * 0.108, h, z], 0.081, 10)
        b.rod(lamp, 0xfff5db, [x + t * 0.108, h - 0.013, z], [x + t * 0.108, h - 0.011, z], 0.067, 10)
      }
    }
    for (let i = 0; i < 7; i++)
      for (const k of [0, 0.094])
        b.box(metal, 0x616264, -14 + 7.78 * i, h - 0.011, z + 0.389 + k, 6.27, 0.022, 0.045)
  }
  // Oak reveals around the study corridor continue to the atrium.
  for (const [x, z] of [
    [-16.35, 2.3],
    [-16.35, 10.94],
    [-16.35, 19.52],
    [0.413, 2.3],
    [0.413, 10.94],
    [0.413, 19.52],
    [17.05, 2.3],
    [17.05, 10.94],
    [17.05, 19.52],
  ]) {
    b.box(plain, 0xeae7e3, x, h / 2, z, 0.494, h, 0.65)
    for (const k of [-1, 1]) b.box(wood, oak, x, h / 2, z + k * 0.338, 0.497, h, 0.034)
    b.box(metal, steel, x, 0.086, z, 0.531, 0.173, 0.73)
    block(x, z, 0.54, 0.71)
    m.shadow(x, z, 0.82, 0.93)
  }
  for (const z of [5.4, 8.45, 13.26, 16.2]) fit.table(18.46, z, 'round')
}
