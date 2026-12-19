import { Masonry, pattern, type materials } from './archMesh'
import { weather } from './conditions'
import { Color } from 'three'

type Palette = ReturnType<typeof materials>

// Maryland six-inch imagery and the county roof triangles use the same local
// axes. The imagery gives plan proportions. Heights and finishes are inferred.
export function roofSurfaces(textured: Palette['textured']) {
  const membrane = textured(
    pattern(512, 512, (c, random) => {
      c.fillStyle = '#c8c6bd'
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 9200; i++) {
        c.fillStyle = random() < 0.48 ? '#4436300c' : '#ffffff18'
        const w = 1 + Math.pow(random(), 9) * 18
        c.fillRect(random() * 512, random() * 512, w, w)
      }
      for (let i = 0; i < 512; i += 64) {
        c.fillStyle = '#51483e44'
        c.fillRect(i, 0, 1, 512)
        c.fillRect(i, random() * 510, 64, 1)
        c.fillStyle = '#ffffffaa'
        c.fillRect(i + 1, 0, 1, 512)
      }
    }),
    0.026,
    0.89,
  )
  const sedum = textured(
    pattern(512, 512, (c, random) => {
      c.fillStyle = '#5a572f'
      c.fillRect(0, 0, 512, 512)
      const tones = ['#687132', '#84933a', '#a4a24d', '#525e23', '#926339', '#65762f', '#a68746']
      for (let i = 0; i < 710; i++) {
        const x = random() * 512,
          z = random() * 512,
          span = 7 + random() * 23
        c.fillStyle = tones[Math.floor(random() * tones.length)]
        for (let k = 0; k < 49; k++) {
          const a = random() * 6.283,
            r = random() * span
          const u = (x + r * Math.cos(a) + 512) % 512,
            v = (z + r * Math.sin(a) + 512) % 512
          c.fillRect(u, v, 2 + random() * 5, 3 + random() * 4)
        }
      }
      for (let i = 0; i < 11000; i++) {
        c.fillStyle = random() < 0.45 ? '#242b1959' : '#fbed8685'
        c.fillRect(random() * 512, random() * 512, 2, 2)
      }
    }),
    0.18,
    0.96,
  )
  const snow = new Color(0xfbfefa)
  const frost = new Color(3.5, 3.4, 3.2)
  return {
    membrane,
    sedum,
    update() {
      membrane.color.setScalar(1 - 0.33 * weather.wet).lerp(snow, weather.snow)
      membrane.roughness = 0.89 - 0.49 * weather.wet
      sedum.color.setScalar(1 - 0.21 * weather.wet).lerp(frost, weather.snow)
    },
  }
}

export function mallRoofs(city: Masonry, m: Palette, surfaces: ReturnType<typeof roofSurfaces>) {
  const { membrane, sedum } = surfaces
  const stone = 0xd6d4cb,
    tin = 0x999c9b,
    frame = 0x696c68
  // Raised western rectangle and the staggered pairs of light-coloured
  // hoods on the library addition. Keep the existing plant at the east end.
  const deck = new Masonry()
  deck.box(m.solid, frame, -16, 0.48, 0, 18.95, 1.05, 38.4)
  deck.box(membrane, 0xf4ecd9, -16, 1.16, 0, 19.38, 0.38, 38.88, 10)
  for (const d of [-1, 1]) {
    deck.box(m.metal, stone, -16 + d * 9.56, 1.46, 0, 0.253, 0.24, 38.94)
    deck.box(m.metal, stone, -16, 1.46, d * 19.32, 19.23, 0.24, 0.253)
  }
  for (const [x, z] of [
    [-21, -2.7],
    [-13.2, -2.7],
    [-21, 11.3],
    [-13.2, 9.1],
    [-21, 16.4],
    [-13.2, 16.4],
  ]) {
    deck.box(m.metal, frame, x, 1.74, z, 3.89, 0.77, 2.38)
    deck.box(m.solid, stone, x, 2.19, z, 4.08, 0.18, 2.6)
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        deck.box(m.metal, tin, x, 1.49 + k * 0.148, z + 1.206 * s, 3.77, 0.06, 0.091)
  }
  deck.box(membrane, 0xe4dbcb, 1.23, 0.62, 10.36, 6.14, 1.33, 14.45, 8)
  deck.box(m.metal, tin, 1.23, 1.34, 10.36, 6.31, 0.11, 14.62)
  city.append(deck, -247, 36.751, 0.12, 0.009)
  // West terrace at ESJ and the much larger green roof between wings.
  // Multiple sedum beds separated by wide, pale maintenance strips.
  function beds(x: number, z: number, w: number, d: number, research: boolean) {
    const g = new Masonry()
    g.box(m.stone, stone, 0, 0.132, 0, w, 0.31, d)
    const nx = research ? 1 : 2,
      parts = (w - 1.53 - (nx - 1) * 0.97) / nx
    for (let i = 0; i < nx; i++) {
      const u = (i - (nx - 1) / 2) * (parts + 0.97)
      g.box(sedum, 0xfffee4, u, 0.365, 0, parts, 0.214, d - 1.49, 7.37)
    }
    if (research) {
      const span = Math.hypot(w - 1.36, d * 0.71)
      const path = new Masonry()
      path.box(m.stone, 0xf6ede1, 0, 0.493, 0, span, 0.068, 1.37)
      g.append(path, 0, 0, 0, Math.atan2(d * 0.71, w - 1.36))
    }
    for (const s of [-1, 1]) {
      g.box(m.stone, 0xeceae5, (s * (w - 0.22)) / 2, 0.483, 0, 0.216, 0.512, d)
      g.box(m.metal, 0xc6c7c0, (s * (w - 0.22)) / 2, 0.759, 0, 0.267, 0.043, d + 0.072)
      g.box(m.stone, 0xeceae5, 0, 0.483, (s * (d - 0.22)) / 2, w, 0.512, 0.214)
      g.box(m.metal, 0xc6c7c0, 0, 0.759, (s * (d - 0.22)) / 2, w, 0.043, 0.267)
    }
    city.append(g, x, 16.33, z, 0.025)
  }
  // Retain the unobstructed maintenance strip between the two upstands.
  beds(31.88, -110.99, 34.82, 15.33, false)
  beds(8.89, -100.53, 9.76, 18.72, true)
  // Rectangular louvred screen on the addition. The north wing retains
  // the surveyed gable and the lower court remains visible on the south.
  const a = new Masonry()
  for (const s of [-1, 1]) {
    a.box(m.metal, frame, 6.61 * s, 1.34, 0, 0.27, 2.74, 12.41)
    a.box(m.metal, frame, 0, 1.34, 6.08 * s, 13.24, 2.74, 0.23)
    for (let j = 0; j < 13; j++) {
      a.box(m.metal, tin, 6.769 * s, 0.242 + j * 0.184, 0, 0.068, 0.075, 12.31)
      a.box(m.metal, tin, 0, 0.242 + j * 0.184, 6.207 * s, 13.38, 0.075, 0.068)
    }
    a.box(m.metal, stone, 6.61 * s, 2.72, 0, 0.46, 0.14, 12.51)
    a.box(m.metal, stone, 0, 2.72, 6.08 * s, 13.33, 0.14, 0.43)
    a.box(m.solid, tin, 0, 0.928, s * 2.95, 5.48, 1.917, 5.43)
    a.rod(m.metal, stone, [0, 1.84, s * 2.95], [0, 2.31, s * 2.95], 2.025, 20)
    a.rod(m.metal, 0x515759, [0, 2.306, s * 2.95], [0, 2.332, s * 2.95], 1.832, 20)
    for (let k = -5; k <= 5; k++)
      a.box(m.metal, tin, 0, 2.35, s * 2.95 + k * 0.314, 2 * Math.sqrt(3.43 - (k * 0.314) ** 2), 0.05, 0.065)
  }
  city.append(a, 31.34, 23.645, -134.16, 0.025)
}
