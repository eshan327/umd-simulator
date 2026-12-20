import * as T from 'three'
import type { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import { stampBranch } from './stampPlan'

// A view into the branch from the east concourse. See the paired UMD
// branch photographs in docs/stamp-interior.md. The lobby is outside
// the playable footprint, with closed leaves in the existing wall plane.
export function branchWindow(b: Masonry, m: ReturnType<typeof interiorMaterials>, h: number) {
  const { wood, plain, metal, glass, lamp, ceiling } = m
  const { x, z, halfWidth: w } = stampBranch
  const frame = 0xb7b8b4,
    ivory = 0xe5dfd4,
    green = 0x135f4e
  const sill = z - 0.11
  const depth = 4.55
  b.box(wood, 0xd7b58c, x, -0.055, z + depth / 2, 2 * w, 0.11, depth, 2.12)
  b.box(plain, ivory, x, (h + 2.57) / 2, z, 2 * w, h - 2.57, 0.22)
  b.box(ceiling, ivory, x, 2.65, z + depth / 2, 2 * w, 0.16, depth)
  b.box(plain, ivory, x, 1.3, z + depth, 2 * w, 2.6, 0.12)
  for (const s of [-1, 1]) {
    b.box(plain, ivory, x + s * (w - 0.06), 1.32, z + depth / 2, 0.12, 2.64, depth)
    b.box(metal, frame, x + s * (w - 0.04), 1.29, sill, 0.08, 2.58, 0.09)
    for (const t of [0.55, 1.85, 3.2]) b.box(lamp, 0xfff6df, x + s * 0.73, 2.557, z + t, 0.16, 0.025, 0.16)
  }
  b.box(metal, frame, x, 2.53, sill, 2 * w, 0.099, 0.094)
  b.face(glass, 0xffffff, [
    [x + w, 0, sill],
    [x - w, 0, sill],
    [x - w, 2.53, sill],
    [x + w, 2.53, sill],
  ])
  const seam = x + 0.56
  for (const t of [x - w + 0.8, seam - 0.91, seam, seam + 0.91])
    b.box(metal, frame, t, 1.24, sill, 0.019, 2.47, 0.035)
  b.box(metal, frame, x - 1.15, 0.054, sill, 1.6, 0.108, 0.081)
  b.box(metal, frame, x + 1.715, 0.054, sill, 0.47, 0.108, 0.081)
  for (const s of [-1, 1]) {
    const u = seam + s * 0.46
    b.box(metal, frame, u, 0.102, sill, 0.903, 0.204, 0.055)
    b.box(metal, green, u, 0.995, sill, 0.903, 0.115, 0.029)
    b.box(metal, frame, seam + s * 0.105, 1.18, sill - 0.066, 0.025, 0.51, 0.025)
    for (const y of [1, 1.36]) b.box(metal, frame, seam + s * 0.105, y, sill - 0.03, 0.024, 0.024, 0.071)
  }
  // Curve the desk end around the counter. All parts share the floor's batches.
  const round = (
    mat: T.Material,
    color: number,
    u: number,
    y: number,
    v: number,
    a: number,
    d: number,
    r: number,
  ) => {
    b.geometry(mat, color, new T.CylinderGeometry(a, d, r, 24).translate(u, y, v))
  }
  for (const [y, radius, height, tint] of [
    [0.53, 0.446, 1.06, ivory],
    [1.08, 0.49, 0.055, 0xf2efdf],
  ]) {
    b.box(plain, tint, x + 1.16, y, z + 2.89, 1.38, height, radius * 2)
    round(plain, tint, x + 0.47, y, z + 2.89, radius, radius, height - 0.002)
  }
  b.box(metal, 0x232429, x + 1.34, 1.32, z + 3.07, 0.52, 0.32, 0.05)
  b.box(metal, frame, x + 1.34, 1.11, z + 3.07, 0.068, 0.19, 0.06)
  b.box(lamp, 0xfff4d5, x - w + 0.22, 2.45, z + 2.3, 0.085, 0.085, 4.4)
  // Retain the colors behind the seats. The photographic mural is omitted.
  for (const [i, tint] of [green, 0xb2aca6, 0xb3854d, green].entries())
    b.box(plain, tint, x - w + 0.13, 1.49, z + 0.58 + i * 1.04, 0.024, 1.71, 0.98)
  const u = x - 1.15
  for (const s of [-1, 1]) {
    const v = z + 1.76 + s * 0.82
    b.box(plain, 0x976441, u, 0.45, v, 0.63, 0.128, 0.57)
    b.box(plain, 0xa77049, u, 0.68, v + s * 0.265, 0.64, 0.4, 0.089)
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        b.rod(metal, frame, [u + i * 0.269, 0, v + j * 0.27], [u + i * 0.22, 0.405, v + j * 0.205], 0.015, 7)
  }
  round(plain, ivory, u, 0.61, z + 1.76, 0.32, 0.32, 0.04)
  round(metal, frame, u, 0.3, z + 1.76, 0.039, 0.07, 0.6)
  round(metal, frame, u, 0.75, z + 1.76, 0.016, 0.041, 0.26)
  round(lamp, 0xffdb92, u, 0.896, z + 1.76, 0.162, 0.105, 0.152)
  round(lamp, 0xffdb92, u, 1.034, z + 1.76, 0.041, 0.162, 0.128)
}
