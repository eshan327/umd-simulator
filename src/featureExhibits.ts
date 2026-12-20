import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
type Finish = ReturnType<typeof interiorMaterials>

// Global Crossroads. The event photograph shows a wide presentation screen
// surrounded by closely spaced battens.
export function crossroads(b: Masonry, m: Finish, x: number, z: number, h: number) {
  const { metal, wood, plain } = m
  const wall = new Masonry()
  wall.box(plain, 0x272427, 0, h / 2, 0, 5.76, h - 0.03, 0.066)
  for (let i = 0; i < 33; i++)
    wall.box(wood, 0xcda374, 0, 0.067 + (i * (h - 0.12)) / 32, 0.049, 5.722, 0.037, 0.041)
  wall.box(metal, 0x202225, 0, 2.057, 0.085, 4.429, 2.536, 0.108)
  wall.box(plain, 0x1c2329, 0, 2.057, 0.142, 4.244, 2.39, 0.009)
  for (const a of [-1, 1]) {
    wall.box(metal, 0x16181a, a * 2.438, 2.041, 0.148, 0.233, 1.617, 0.174)
    wall.box(m.rug, 0x404144, a * 2.438, 2.041, 0.24, 0.205, 1.56, 0.019)
  }
  b.append(wall, x, 0, z, Math.PI / 2)
}
