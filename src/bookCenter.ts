import { Masonry, pattern } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import { bookCenter } from './stampPlan'

// Two closed pairs facing north. See docs/stamp-interior.md for the
// plan offsets, divided lights and terrazzo. No shop access from G.
export function bookCenterFront(
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  h: number,
  block: (x: number, z: number, w: number, d: number) => void,
) {
  const { x, z, halfWidth: w, offset } = bookCenter
  const { plain, metal, glass, lamp, tile } = m
  const cream = 0xe6d7c5,
    red = 0x972818,
    black = 0x211c20,
    aluminum = 0xaba598
  const v = z - 0.9
  // Set a shallow display behind the sidelights. The corridor collision
  // wall continues straight through the closed leaves.
  b.box(plain, 0x5b4541, x, h / 2, z + 1.48, 2 * w, h, 0.12)
  b.box(tile, cream, x, -0.07, z + 0.73, 2 * w, 0.14, 1.46)
  b.box(plain, cream, x, 2.54, z + 0.19, 2 * w, 0.16, 2.58)
  b.box(plain, cream, x, (h + 2.6) / 2, z - 0.45, 2 * w, h - 2.6, 1.14)
  const front = (
    u: number,
    y: number,
    d: number,
    width: number,
    height: number,
    mat: Parameters<Masonry['face']>[0],
  ) => {
    const r = u + width / 2,
      l = u - width / 2
    b.face(
      mat,
      0xffffff,
      [
        [r, y, d],
        [l, y, d],
        [l, y + height, d],
        [r, y + height, d],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    )
  }
  // The photographed fascia has serif capitals spanning half the field.
  const fascia = m.surfaceMap(
    pattern(1024, 64, (ctx) => {
      ctx.fillStyle = '#151319'
      ctx.fillRect(0, 0, 1024, 64)
      ctx.fillStyle = '#fff6db'
      ctx.font = '48px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('UNIVERSITY BOOK CENTER', 512, 34, 548)
    }),
  )
  for (const i of [-1, 0, 1]) {
    const col = x + 2 * i * offset
    b.box(plain, 0xefb520, col, 1.305, v, 0.55, 2.61, 0.258)
    for (const base of [0.49, 1.86]) {
      b.face(plain, black, [
        [col + 0.274, base + 0.32, v - 0.135],
        [col - 0.274, base, v - 0.135],
        [col - 0.274, base + 0.33, v - 0.135],
        [col + 0.274, base + 0.65, v - 0.135],
      ])
    }
    const width = i === 0 ? 1.96 : w - offset - 1.72
    block(i === 0 ? x : x + i * (w - width / 2), z - 0.466, width, 1.13)
  }
  for (const side of [-1, 1]) {
    const mid = x + side * offset
    b.box(metal, black, mid, 2.465, v - 0.055, 4.84, 0.28, 0.32)
    // Only one bay has confirmed lettering.
    if (side < 0) front(mid, 2.325, v - 0.219, 4.84, 0.28, fascia)
    b.box(lamp, 0xfff1d0, mid, 2.63, v - 0.168, 4.76, 0.039, 0.081)
    b.box(lamp, 0xfff4dc, mid, 2.423, z + 0.36, 2.13, 0.04, 0.13)
    for (const s of [-1, 1]) {
      b.box(plain, cream, mid + s * 2.08, 1.23, z - 0.44, 0.72, 2.46, 1.03)
      b.box(metal, aluminum, mid + s * 2.08, 0.09, z - 0.446, 0.75, 0.18, 1.04)
      const door = mid + s * 0.455
      const fixed = mid + s * 1.315
      front(fixed, 0.09, z - 0.11, 0.81, 2.22, glass)
      front(door, 0.86, z - 0.11, 0.91, 1.45, glass)
      for (const dx of [0.91, 1.315, 1.72]) b.box(metal, red, mid + s * dx, 1.19, z - 0.11, 0.06, 2.36, 0.092)
      for (const y of [0.86, 1.57, 2.3]) b.box(metal, red, mid + s * 0.86, y, z - 0.11, 1.72, 0.07, 0.086)
      b.box(metal, red, fixed, 0.085, z - 0.11, 0.81, 0.17, 0.086)
      b.box(metal, red, door, 0.455, z - 0.105, 0.886, 0.83, 0.06)
      b.box(metal, aluminum, door, 0.099, z - 0.14, 0.85, 0.172, 0.022)
      b.box(metal, aluminum, door, 0.94, z - 0.205, 0.805, 0.06, 0.056)
      for (const dx of [-0.354, 0.354]) b.box(metal, aluminum, door + dx, 0.94, z - 0.168, 0.05, 0.06, 0.097)
    }
    b.box(metal, red, mid, 1.19, z - 0.11, 0.077, 2.36, 0.092)
    // A low display and folded stock behind the two outside windows.
    const display = x + side * (w - 0.86)
    b.box(plain, cream, x + side * (w - 0.065), 1.24, z + 0.28, 0.13, 2.48, 2.46)
    front(display, 0.06, v, 1.54, 2.3, glass)
    for (const a of [-0.742, 0, 0.742]) b.box(metal, red, display + a, 1.18, v, 0.065, 2.36, 0.077)
    for (const y of [0.12, 2.33]) b.box(metal, red, display, y, v, 1.55, 0.13, 0.081)
    b.box(plain, 0xddd0b9, display, 0.235, v + 0.68, 1.52, 0.46, 1.26)
    for (let k = 0; k < 3; k++) {
      const color = [0x982122, 0x262427, 0xd2c9b6][k]
      for (let j = 0; j < 4 + k; j++)
        b.box(plain, color, display + (k - 1) * 0.45, 0.498 + j * 0.077, v + 0.43, 0.373, 0.065, 0.37)
      b.box(plain, cream, mid, 0.63 + k * 0.58, z + 1.13, 5.2, 0.065, 0.49)
      b.box(lamp, 0xffedc5, mid, 0.587 + k * 0.58, z + 0.96, 5.1, 0.017, 0.026)
    }
  }
}
