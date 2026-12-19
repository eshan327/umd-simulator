import { hallFittings } from './hallFittings'
import * as T from 'three'
import type { Seat } from './world'
import { Masonry, pattern } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { program } from './interiorProgram'

type Finishes = ReturnType<typeof interiorMaterials>
type Block = (x: number, z: number, w: number, d: number) => void

// Interpreted entrance bays. Keep the cross walk, stair returns and room
// openings clear. All dimensions below are metres in the local floor model.
export function entryInteriors(
  b: Masonry,
  m: Finishes,
  code: string,
  plan: ReturnType<typeof program>,
  aisle: number,
  cross: number,
  bridge: number,
  block: Block,
  seats?: Seat[],
) {
  const { entry, ceiling: h, theme, index, loft } = plan
  const { plain, wood, metal, glass, lamp, tile } = m
  if (loft) return
  hallFittings(b, m, code, plan, aisle, cross, bridge, block, seats)
  const pale = 0xeee7d8,
    dark = 0x303134,
    brass = 0xbd9665,
    oak = theme.wood
  const miller = code === 'ADM',
    key = code === 'KEY',
    esj = code === 'ESJ',
    library = code === 'MCK'
  const painted = miller ? 0xe6d8bb : key ? 0xf1e8d5 : 0xe3dfd3
  const start = bridge - 4.49
  function pilaster(x: number, z: number, w: number, d: number, color: number, fluted = false) {
    b.box(plain, color, x, h / 2, z, w, h, d)
    for (const [height, t, ext, tone] of [
      [0.075, 0.15, 0.062, miller ? 0x383e35 : 0x52504b],
      [0.19, 0.065, 0.04, color],
      [h - 0.391, 0.054, 0.04, color],
      [h - 0.308, 0.116, 0.083, color],
      [h - 0.231, 0.046, 0.13, pale],
    ]) {
      b.box(plain, tone, x, height, z, w + ext, t, d + ext)
    }
    if (fluted)
      for (const s of [-1, 1])
        for (let i = -2; i <= 2; i++) {
          b.box(
            plain,
            0xd9caae,
            x + i * w * 0.16,
            h * 0.5 - 0.085,
            z + s * d * 0.5,
            w * 0.067,
            h - 0.77,
            0.025,
          )
        }
    m.shadow(x, z, w + 0.41, d + 0.51)
    block(x, z, w + 0.063, d + 0.063)
  }
  function cap(x: number, z: number, width: number, base: number, color: number) {
    b.box(plain, color, x, (base + h) / 2, z, width, h - base, 0.29)
    for (const [offset, depth, t] of [
      [0.014, 0.343, 0.037],
      [0.071, 0.318, 0.074],
      [0.133, 0.386, 0.039],
    ]) {
      b.box(plain, color, x, base + offset, z, width, t, depth)
    }
  }
  function pane(x: number, z: number, w: number, bottom: number, top: number) {
    b.face(glass, 0xd9e8e8, [
      [x - w / 2, bottom, z],
      [x + w / 2, bottom, z],
      [x + w / 2, top, z],
      [x - w / 2, top, z],
    ])
  }
  function vestibule(half: number, head: number, glazed: boolean, style: number) {
    for (const s of [-1, 1]) {
      const width = aisle - half - 0.19
      const mid = s * (half + 0.19 + width / 2)
      pilaster(s * (half + 0.095), start, 0.19, 0.34, style, miller)
      const sill = glazed ? 0.24 : head
      b.box(plain, style, mid, sill / 2, start, width, sill, 0.197)
      b.box(plain, 0x4e4943, mid, 0.065, start, width, 0.13, 0.241)
      block(mid, start, width, 0.231)
      if (glazed) {
        pane(mid, start, width, sill, head)
        const n = Math.ceil(width / 1.33)
        for (let k = 0; k <= n; k++)
          b.box(
            metal,
            dark,
            mid - width / 2 + (k * width) / n,
            (sill + head) / 2,
            start,
            0.041,
            head - sill,
            0.104,
          )
        for (const v of [sill, head - 0.415]) b.box(metal, dark, mid, v, start, width, 0.059, 0.12)
        b.box(plain, 0xb9c7bc, mid, 1.304, start, width, 0.037, 0.026)
      } else {
        for (const y of [0.868, 0.908])
          b.box(wood, miller ? painted : oak, mid, y, start, width, 0.038, 0.235)
        for (let k = 0; k < 3; k++) {
          const t = mid + ((k - 1) * width) / 3
          b.box(plain, style, t, 0.501, start, width / 3 - 0.076, 0.557, 0.211)
        }
      }
      const x = s * (half - 0.05)
      for (const y of [0.391, 1.12, head - 0.235])
        b.rod(metal, brass, [x, y, start - 0.034], [x, y + 0.105, start - 0.034], 0.016, 8)
    }
    cap(0, start, aisle * 2, head, style)
  }

  if (miller) {
    if (entry) {
      // Cream painted trim, dark stone bases, deep beams, bowl pendants
      // and olive borders follow WRA's Main Administration renovation.
      for (const z of [start, -cross + 0.34]) {
        cap(0, z, 2 * aisle, 2.764, painted)
        for (const s of [-1, 1]) pilaster(s * 2.73, z, 0.398, 0.453, painted, true)
        for (let i = -12; i <= 12; i++) b.box(plain, pale, i * 0.371, h - 0.33, z, 0.122, 0.152, 0.361)
      }
      for (const z of [start - 1.56, -cross - 1.194]) {
        b.rod(metal, brass, [0, h, z], [0, h - 0.57, z], 0.018, 8)
        for (const y of [h - 0.07, h - 0.547]) b.rod(metal, brass, [0, y, z], [0, y + 0.047, z], 0.127, 18)
        b.geometry(
          lamp,
          0xffe3a8,
          new T.SphereGeometry(0.424, 28, 8, 0, Math.PI * 2, Math.PI / 2, 1.57)
            .scale(1, 0.51, 1)
            .translate(0, h - 0.576, z),
        )
        b.geometry(
          metal,
          brass,
          new T.TorusGeometry(0.42, 0.016, 7, 28).rotateX(Math.PI / 2).translate(0, h - 0.572, z),
        )
      }
    }
    for (const s of [-1, 1])
      for (const u of [2.225, 2.46]) {
        b.box(
          tile,
          u < 2.3 ? 0x606656 : 0x8b886d,
          u * s,
          0.003,
          0,
          u < 2.3 ? 0.234 : 0.089,
          0.003,
          bridge * 2 - 0.265,
        )
      }
  }
  if (key) {
    const z = start
    for (const s of [-1, 1]) {
      const x = s * 2.483
      const radius = 0.237
      b.rod(plain, pale, [x, 0.127, z], [x, h - 0.235, z], radius, 24)
      for (const [y, r, d] of [
        [0.082, 0.312, 0.16],
        [0.199, 0.27, 0.082],
        [h - 0.313, 0.265, 0.083],
        [h - 0.205, 0.332, 0.123],
      ])
        b.rod(plain, painted, [x, y - d / 2, z], [x, y + d / 2, z], r, 24)
      b.box(plain, pale, x, h - 0.161, z, 0.688, 0.2, 0.682)
      block(x, z, 0.624, 0.624)
      m.shadow(x, z, 0.812, 0.812)
    }
    cap(0, z, aisle * 2, 2.832, pale)
    // The covered passage beyond the main cross hall is distinctly narrower.
    for (const s of [-1, 1]) {
      const x = s * 2.155
      b.box(wood, oak, x, 1.198, -bridge + 2.749, 0.121, 2.396, 3.097)
      b.box(wood, 0x724d34, x, 2.414, -bridge + 2.749, 0.155, 0.089, 3.15)
      block(x, -bridge + 2.749, 0.158, 3.15)
    }
  }
  if (code === 'HJP' && entry) {
    // Timber baffles with a darker backing at the Global Crossroads.
    const end = bridge - 4.28,
      run = end + cross
    b.box(plain, 0x393630, 0, h - 0.073, (end - cross) / 2, 2 * aisle - 0.14, 0.085, run)
    for (let j = -39; j <= 39; j++) {
      const x = j * 0.145
      if (Math.abs(x) < 0.17 || Math.abs(Math.abs(x) - 3.625) < 0.176) continue
      b.box(wood, 0xdfb67e, x, h - 0.165, (end - cross) / 2, 0.071, 0.109, run)
    }
    for (const x of [-3.625, 0, 3.625])
      for (let i = 0; i < 3; i++) b.box(lamp, 0xfbf8ec, x, h - 0.176, 0.51 + i * 4.2, 0.127, 0.061, 2.48)
    for (const s of [-1, 1]) {
      const x = s * (aisle - 0.48)
      for (const z of [cross - 0.44, -cross + 0.44]) {
        for (let row = 0; row < 26; row++)
          b.box(wood, 0xd5a66a, x, 0.288 + row * 0.132, z, 0.706, 0.054, 0.739)
      }
    }
  }
  if (esj) {
    // Daylit timber-clad posts and slim storefront profiles. Leave
    // clear glass between the posts along the collaborative classrooms.
    for (const s of [-1, 1]) {
      for (const z of [cross - 0.435, -cross + 0.435]) {
        const x = s * (aisle - 0.39)
        b.box(wood, 0xe9b780, x, h / 2, z, 0.595, h, 0.589)
        for (const a of [-1, 1]) b.box(plain, 0x997448, x + 0.153 * a, h / 2, z, 0.009, h, 0.595)
        b.box(metal, 0x989694, x, 0.055, z, 0.619, 0.11, 0.612)
      }
      if (!plan.halls?.west) continue
      const end = bridge - 4.31
      for (let z = cross + 0.22; z < end - 0.25; z += 1.43) {
        const span = Math.min(1.406, end - z),
          mid = z + span * 0.5,
          x = s * (aisle - 0.178)
        b.box(metal, 0xa7aaab, x, 1.606, z, 0.106, 3.212, 0.038)
        b.box(m.glass, 0xa9b8bb, x, 1.634, mid, 0.016, 3.139, span)
        for (const y of [0.054, 3.19]) b.box(metal, 0x676862, x, y, mid, 0.138, 0.072, span)
        for (const y of [1.31, 1.36]) b.box(plain, 0xdedbd6, x, y, mid, 0.024, 0.029, span)
      }
    }
    return
  }
  if (library) {
    if (entry) {
      for (const s of [-1, 1]) {
        // Book sensors and a narrow strip of anti-slip metal on the threshold.
        for (const u of [1.071, 2.26]) {
          const x = s * u,
            z = start - 0.12
          b.box(metal, 0x888c89, x, 0.041, z, 0.121, 0.081, 0.917)
          b.box(glass, 0xb7d1d7, x, 0.74, z, 0.036, 1.358, 0.801)
          for (const t of [-1, 1]) b.box(plain, 0xc5c3b6, x, 0.721, z + t * 0.402, 0.082, 1.383, 0.071)
          b.box(plain, 0xd0d5cc, x, 1.442, z, 0.083, 0.082, 0.864)
          b.box(lamp, 0x5ead87, x, 1.482, z, 0.047, 0.009, 0.232)
          block(x, z, 0.136, 0.913)
          m.shadow(x, z, 0.37, 1.05)
        }
        for (const z of [-cross - 0.77, cross + 4.014]) pilaster(4.961 * s, z, 0.41, 0.389, 0xe6e3d5)
      }
    }
    return
  }
  if (code === 'CHC') {
    vestibule(1.495, 2.533, true, 0xb6aba0)
    if (entry) {
      // The installer describes three double sheets against stone. An
      // original abstract contour print substitutes for the protected art.
      const z = -cross + 0.037
      const relief = m.surfaceMap(
        pattern(768, 512, (ctx, r) => {
          for (let j = 0; j < 34; j++)
            for (let x = -120; x < 768;) {
              const w = 50 + Math.floor(117 * r()),
                v = 107 + Math.floor(60 * r())
              ctx.fillStyle = 'rgb(' + v + ',' + (v - 9) + ',' + (v - 17) + ')'
              ctx.fillRect(x, 15.1 * j, w, 16)
              for (let t = 0; t < 14; t++) {
                ctx.fillStyle = r() > 0.4 ? '#40392e23' : '#fff6d520'
                ctx.fillRect(x + r() * w, 15.1 * j + r() * 14, w * 0.42, 0.96)
              }
              x += w
            }
          for (let i = 0; i < 44; i++) {
            ctx.strokeStyle = '#19303395'
            ctx.lineWidth = 0.85 + i * 0.044
            ctx.beginPath()
            for (let x = 0; x <= 768; x += 2) {
              const y =
                264 + 99 * Math.sin(x / 101 + i * 0.066) + i * 4 - 96 + 28 * Math.cos(x / 45 + i * 0.044)
              ctx.lineTo(x, y)
            }
            ctx.stroke()
          }
        }),
      )
      b.box(wood, 0xa3744d, 0, h / 2, z, 3.226, h, 0.258)
      b.face(
        relief,
        0xffffff,
        [
          [-1.41, 0.303, z + 0.131],
          [1.41, 0.303, z + 0.131],
          [1.41, 2.857, z + 0.131],
          [-1.41, 2.857, z + 0.131],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      )
      for (let i = -1; i <= 1; i++) {
        pane(i * 0.826, z + 0.19, 0.795, 0.552, 2.677)
        for (const s of [-1, 1]) {
          b.box(metal, 0x6e7777, i * 0.826 + 0.4 * s, 1.616, z + 0.189, 0.012, 2.122, 0.027)
          for (const y of [0.612, 2.618])
            b.rod(
              metal,
              0xafa693,
              [i * 0.826 + s * 0.339, y, z + 0.144],
              [i * 0.826 + s * 0.339, y, z + 0.212],
              0.022,
              8,
            )
        }
      }
      block(0, z, 3.226, 0.415)
    }
  }
  if (code === 'LEE') vestibule(1.39, 2.418, true, 0xadb2ae)
  if (code === 'MIT') vestibule(1.736, 2.54, false, 0xe5d8bb)
  if (code === 'WDS') vestibule(1.264, 2.327, false, 0xe7dbbf)
  if (code === 'JMZ') vestibule(1.637, 2.427, true, 0xeadfce)
  if (code === 'TLF') vestibule(1.302, 2.435, false, 0xe3d6c1)
  if (code === 'SKN') vestibule(1.514, 2.371, true, 0xd2d0c8)
  if (code === 'SYM') {
    for (const z of [start, cross + 0.36]) {
      cap(0, z, aisle * 2, 2.697, painted)
      for (const s of [-1, 1]) pilaster(s * 2.91, z, 0.391, 0.457, 0xe3dfc9)
    }
  }
  if (code === 'TYD' && plan.court) {
    for (const z of [start, cross + 0.46]) {
      for (const s of [-1, 1]) pilaster(s * 2.351, z, 0.461, 0.46, 0xd5d2c9)
      b.box(plain, 0xe1dfda, 0, h - 0.121, z, 2 * aisle, 0.241, 0.51)
    }
  }
  if (code === 'MMH' && plan.halls?.hub) {
    // Splayed reveals mark the approach to the fan-shaped auditorium.
    for (const s of [-1, 1]) {
      const leaf = new Masonry()
      const x = 2.038 * s,
        z = -cross + 0.604
      leaf.box(wood, 0x98694e, 0, 1.193, 0, 1.413, 2.386, 0.11)
      for (const y of [0.21, 2.134]) leaf.box(metal, brass, 0, y, 0.071, 1.336, 0.031, 0.045)
      leaf.box(plain, 0x4e5659, 0, 1.574, 0.064, 0.33, 0.637, 0.021)
      leaf.box(metal, brass, 0, 1.01, 0.103, 1.24, 0.049, 0.053)
      b.append(leaf, x, 0, z, -s * 0.768)
      block(x, z, 1.077, 1.079)
    }
  }
  if (index > 0 && !entry && code === 'HJP') cap(0, start, aisle * 2, 2.696, 0xdcdad5)
}
