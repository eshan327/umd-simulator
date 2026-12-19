// Baked once per finish by surfacePattern. Tints still come from the individual
// rooms and furnishings. Keep the same metre-based UVs across adjoining slabs.
type Random = () => number
type Draw = (ctx: CanvasRenderingContext2D, random: Random) => void

// A repeating field of clumps, from roller stipple to patches of dyed yarn.
// Both the canvas and the spacing are powers of two.
function mottling(size: number, spacing: number, random: Random) {
  const n = size / spacing
  const samples = Float32Array.from({ length: n * n }, () => random() - 0.5)
  return (x: number, y: number) => {
    const u = Math.floor(x / spacing),
      v = Math.floor(y / spacing)
    const i = (u + 1) % n,
      j = (v + 1) % n
    const a = (x % spacing) / spacing,
      b = (y % spacing) / spacing
    const top = samples[v * n + u] * (1 - a) + samples[v * n + i] * a
    const bottom = samples[j * n + u] * (1 - a) + samples[j * n + i] * a
    return top + b * (bottom - top)
  }
}

function finish(
  ctx: CanvasRenderingContext2D,
  shade: (x: number, y: number) => number,
  green = 0,
  blue = 0,
) {
  const { width, height } = ctx.canvas
  const image = ctx.createImageData(width, height)
  const data = image.data
  let i = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = shade(x, y)
      data[i++] = value
      data[i++] = value + green
      data[i++] = value + blue
      data[i++] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

export const paint: Draw = (ctx, r) => {
  // Also used on equipment, so keep the eggshell finish low-contrast.
  const stipple = mottling(256, 4, r)
  finish(ctx, (x, y) => 246 + stipple(x, y) * 11 + (r() - 0.5) * 16)
}

export const acoustic: Draw = (ctx, r) => {
  // 610 x 1220 mm lay-in mineral fibre. The steel T has a 24 mm flange
  // with a tight shadow either side, distinct from the panel face.
  const panels = Float32Array.from({ length: 8 }, () => r() * 8)
  const edge = [250, 247, 223, 149, 205, 222, 228, 231]
  const pulp = mottling(512, 4, r)
  let fissure = 0
  finish(
    ctx,
    (x, y) => {
      const u = x % 128,
        v = y % 256
      const d = Math.min(u, 127 - u, v, 255 - v)
      if (d < edge.length) {
        fissure = 0
        return edge[d]
      }
      if (r() < 0.026) fissure = 1 + Math.floor(4 * r())
      const pit = fissure > 0 ? 27 + r() * 51 : 0
      if (fissure > 0) fissure--
      return 236 + panels[(y >> 8) * 4 + (x >> 7)] + pulp(x, y) * 20 + r() * 19 - 8 - pit
    },
    -2,
    -5,
  )
}

export const block: Draw = (ctx, r) => {
  // Filled and painted running bond with slightly recessed, tooled joints.
  const units = Float32Array.from({ length: 32 }, () => 236 + r() * 9)
  const sand = mottling(512, 4, r)
  finish(
    ctx,
    (x, y) => {
      const row = y >> 6,
        offset = (x + (row % 2) * 64) % 512
      const u = offset % 128,
        v = y % 64
      const d = Math.min(u, 127 - u, v, 63 - v)
      const lift = d === 0 ? -50 : d === 1 ? -23 : v === 2 || u === 2 ? -15 : d === 2 ? 18 : 0
      return (
        units[4 * row + (offset >> 7)] +
        lift +
        sand(x, y) * 17 +
        (r() - 0.5) * 19 -
        (r() < 0.024 ? 44 : 0)
      )
    },
    -1,
    -5,
  )
}

export const veneer: Draw = (ctx, r) => {
  // Mix straight and crown-cut leaves. The latter trace an elliptical section
  // of the growth rings. Squared half-waves close the grain across the seam.
  const grain = new Float32Array(512)
  for (let j = 0; j < grain.length;) {
    const length = 2 + Math.floor(r() * 6)
    const tone = r() * 22 - 7
    for (let k = 0; k < length && j < grain.length; k++)
      grain[j++] = tone + (k === 0 ? -32 : (9 * k) / length)
  }
  const strips = Float32Array.from({ length: 8 }, () => r() * 18 - 9)
  const bend = Float32Array.from({ length: 512 }, (_, i) => Math.sin((i * Math.PI) / 256))
  const bow = Float32Array.from({ length: 512 }, (_, i) => 65 * Math.sin((i * Math.PI) / 512))
  const cut = [0, 0.91, 0.25, 0, 0.55, 0.98, 0, 0.31]
  finish(
    ctx,
    (x, y) => {
      const strip = y >> 6,
        phase = x + 93 * strip
      const offset =
        bend[(phase + y * 2) & 511] * 3 +
        bend[(2 * phase - y * 5) & 511] * 0.96 +
        bend[(5 * x + y) & 511] * 0.31
      const across = (y % 64) + 10,
        along = bow[phase & 511]
      const p = y + offset + cut[strip] * (Math.sqrt(across * across + along * along) - across)
      const base = Math.floor(p)
      const a = grain[base & 511],
        b = grain[(base + 1) & 511]
      const join = y % 64 === 0 ? -22 : 0
      return (
        219 + strips[strip] + join + a + (b - a) * (p - base) + (r() - 0.5) * 17 - (r() < 0.026 ? 23 : 0)
      )
    },
    -5,
    -13,
  )
}

export function terrazzo(miller: boolean): Draw {
  return (ctx, r) => {
    const { width, height } = ctx.canvas
    const image = ctx.createImageData(width, height)
    const data = image.data
    const binder = mottling(width, 16, r)
    const tiles = Float32Array.from({ length: 16 }, () => 234 + r() * 10)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        const value = tiles[(y >> 7) * 4 + (x >> 7)] + binder(x, y) * 17 + (r() - 0.5) * 25
        data[i] = value
        data[i + 1] = value - 2
        data[i + 2] = value - 7
        data[i + 3] = 255
      }
    }
    // Broken marble, limestone and charcoal chips. Stamp angular fragments
    // rather than making tens of thousands of individual canvas paths.
    const stone = [
      [137, 131, 123],
      [194, 186, 169],
      [170, 174, 173],
      [224, 205, 183],
      [251, 250, 248],
      [255, 255, 255],
    ]
    for (let j = 0; j < 29000; j++) {
      const x = Math.floor(r() * width),
        y = Math.floor(r() * height)
      const color = stone[Math.floor(6 * r())]
      const w = 1 + Math.floor(4 * r() ** 2),
        h = 1 + Math.floor(3 * r() ** 2)
      const slant = r() < 0.5 ? -1 : 1
      for (let v = 0; v < h; v++) {
        const end = w > 1 && v === h - 1 ? w - 1 : w
        for (let u = 0; u < end; u++) {
          const i = (((y + v) % height) * width + ((width + x + u + slant * v) % width)) * 4
          data[i] = color[0]
          data[i + 1] = color[1]
          data[i + 2] = color[2]
        }
      }
    }
    ctx.putImageData(image, 0, 0)
    for (let i = 0; i < 512; i += 128) {
      ctx.fillStyle = '#958e80'
      ctx.fillRect(i, 0, 1, 512)
      ctx.fillRect(0, i, 512, 1)
      ctx.fillStyle = '#fff7edab'
      ctx.fillRect(i + 1, 0, 1, 512)
      ctx.fillRect(0, i + 1, 512, 1)
    }
    if (miller) {
      ctx.globalCompositeOperation = 'multiply'
      for (let x = 0; x <= 512; x += 128)
        for (let y = 0; y <= 512; y += 128) {
          ctx.fillStyle = '#8b907d'
          ctx.beginPath()
          ctx.moveTo(x - 33, y)
          ctx.lineTo(x, y - 33)
          ctx.lineTo(x + 33, y)
          ctx.lineTo(x, y + 33)
          ctx.closePath()
          ctx.fill()
          ctx.lineWidth = 1.4
          ctx.strokeStyle = '#7f8379'
          ctx.stroke()
        }
    }
  }
}

export function carpet(style: 'geometric' | 'woven' | 'heather'): Draw {
  return (ctx, r) => {
    const dye = mottling(512, 16, r)
    const loops = mottling(512, 4, r)
    const strands = Float32Array.from({ length: 512 }, () => (r() - 0.5) * 18)
    const bands = Float32Array.from({ length: 64 }, () => (r() - 0.5) * 31)
    finish(ctx, (x, y) => {
      const u = x % 128,
        v = y % 128
      const d = Math.min(u, v, 127 - u, 127 - v)
      const warp = ((x >> 7) + (y >> 7)) % 2 === 0 ? x : y
      const cut = d === 0 ? 21 : d === 1 ? 8 : 0
      const tuft = loops(x, y)
      const base = 222 + (r() - 0.5) * 72 + strands[warp] + tuft * 42 - cut
      if (style === 'woven') {
        // Cross-dyed bands change direction with each quarter turn.
        return base + bands[warp >> 3] + (warp % 8 < 2 ? -13 : 0) + dye(x, y) * 31
      }
      if (style === 'geometric') {
        // Angular bands on a heather gray ground.
        const diagonal = (warp + Math.abs(((x + y - warp) % 256) - 128)) % 128
        const accent = diagonal < 17 ? -26 : diagonal < 22 ? 14 : diagonal < 58 ? 0 : -9
        return base + accent + dye(x, y) * 36
      }
      return base + dye(x, y) * 70 + tuft * 21 - (r() < 0.075 ? 64 : 0)
    })
  }
}
