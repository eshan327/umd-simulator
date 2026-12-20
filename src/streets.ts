import { campusDrive, crossings, trackStations } from './northSite.ts'
import { bays, spacing } from './parking'
import paving from '../study/data/paving.json' with { type: 'json' }
import { extraPaving } from './extension'

// The county layer mixes narrow paths, parking and roadway. Markings,
// curb tones and links from mapped sidewalks to doorsteps are illustrative.
export function pavementDetails(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.scale(1, -1)
  type XY = [number, number]
  function line(points: XY[], width: number, color: string) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.beginPath()
    for (const [x, z] of points) ctx.lineTo(x, z)
    ctx.stroke()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'square'
  const concrete = '#ff0000',
    brick = '#00ff00'
  // The library's projecting stone porch sits over a cut in the survey.
  line(
    [
      [-204, 0.4],
      [-210, 0.4],
    ],
    13.6,
    concrete,
  )
  line(
    [
      [-151.3, 104],
      [-150.9, 117.8],
    ],
    3.45,
    brick,
  )
  line(
    [
      [242, 51],
      [242, 57.7],
    ],
    3.35,
    concrete,
  )
  line(
    [
      [239, -65],
      [239, -71.2],
    ],
    3.35,
    concrete,
  )
  line(
    [
      [-71.1, 142.4],
      [-71, 149.7],
      [-65.1, 153.3],
    ],
    3.15,
    brick,
  )
  line(
    [
      [37.95, 140.8],
      [38, 144.4],
    ],
    3.5,
    concrete,
  )
  // Two further connections serve the ESJ ground and loft doors.
  line(
    [
      [21, -78.7],
      [20.9, -83.3],
    ],
    2.95,
    concrete,
  )
  line(
    [
      [44.1, -77.3],
      [43.95, -83.7],
    ],
    2.95,
    concrete,
  )
  const yellow = '#ff54ff',
    white = '#ffffff'
  for (const p of [...paving, ...extraPaving]) {
    if (p.code !== 1201 && p.code !== 1202) continue
    // Stop curbs at artificial GIS clip lines where adjacent tiles meet.
    for (const ring of p.xy) {
      ctx.beginPath()
      for (let i = 1; i < ring.length; i++) {
        const [x, n] = ring[i - 1],
          [u, m] = ring[i]
        if (
          (Math.abs(n - m) < 0.08 && Math.abs(Math.abs(n) - 120) < 0.09) ||
          (Math.abs(x - u) < 0.08 && (Math.abs(x + 290) < 0.09 || Math.abs(x - 310) < 0.09))
        )
          continue
        ctx.moveTo(x, -n)
        ctx.lineTo(u, -m)
      }
      ctx.lineWidth = p.code === 1201 ? 0.23 : 0.16
      ctx.strokeStyle = p.surface === 'Concrete' ? concrete : '#c50051'
      ctx.stroke()
    }
  }
  for (const [x, z, count, across] of bays) {
    ctx.save()
    ctx.translate(x, z)
    if (across) ctx.rotate(Math.PI / 2)
    for (let i = 0; i <= count; i++) {
      const u = (i - 0.5) * spacing
      line(
        [
          [u, -2.49],
          [u, 2.49],
        ],
        0.138,
        white,
      )
    }
    ctx.restore()
  }
  // Centre lines follow the major bends, interrupted at crossings.
  for (const offset of [-0.14, 0.14]) {
    line(
      [
        [185.7 + offset, -98],
        [184.4 + offset, -65],
        [185.2 + offset, -23],
      ],
      0.127,
      yellow,
    )
    line(
      [
        [186.1 + offset, 12],
        [187.8 + offset, 84],
        [188.8 + offset, 150],
      ],
      0.127,
      yellow,
    )
    line(
      [
        [-317 + offset, 129],
        [-293 + offset, 148],
        [-269 + offset, 169],
        [-248 + offset, 192],
      ],
      0.14,
      yellow,
    )
  }
  function crossing(x: number, z: number, angle: number, length: number) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(angle)
    for (let i = -length / 2 + 0.34; i < length / 2; i += 0.82)
      line(
        [
          [i, -1.74],
          [i, 1.74],
        ],
        0.39,
        white,
      )
    ctx.restore()
  }
  crossing(185.3, -5.4, -0.023, 16.8)
  crossing(184.5, -63.3, -0.023, 7.4)
  crossing(187.5, 55.4, -0.023, 7.4)
  // The county surface predates the Purple Line. Keep the source polygons
  // intact and draw the current embedded-track road and walk over the mask.
  const strip = (offset: number, width: number, color: string) =>
    line(
      trackStations.map(([x, z]) => [x, z + offset]),
      width,
      color,
    )
  strip(-9.65, 4.8, concrete)
  strip(0, 14.7, '#0000ff')
  for (const sign of [-1, 1]) {
    strip(7.28 * sign, 0.16, white)
    strip(0.13 * sign, 0.12, yellow)
    for (const rail of [-0.72, 0.72])
      line(
        trackStations.map(([x, z, h]) => [x, z + sign * h + rail]),
        0.14,
        concrete,
      )
  }
  for (const x of crossings) {
    const { z, slope } = campusDrive(x)
    const angle = Math.atan(slope)
    crossing(x, z, Math.PI / 2 + angle, 14.4)
    for (const sign of [-1, 1]) {
      const end = sign * 7.55
      line(
        [
          [x - end * slope, z + end],
          [x - (end + sign * 5) * slope, z + end + sign * 5],
        ],
        4.1,
        concrete,
      )
      line(
        [
          [x - end * slope - 1.9, z + end - 1.9 * slope],
          [x - end * slope + 1.9, z + end + 1.9 * slope],
        ],
        0.46,
        yellow,
      )
    }
  }
  line(
    [
      [-155, -184],
      [-158, -191],
      [-158, -199],
      [-164.5, -201],
      [-164.5, -208],
    ],
    5.7,
    concrete,
  )
  line(
    [
      [-223.8, -177],
      [-223.8, -196],
    ],
    10.8,
    brick,
  )
  line(
    [
      [-252, -172],
      [-252, -195.5],
      [-224, -195.5],
    ],
    2.7,
    brick,
  )
  crossing(65, 166.6, 1.525, 5.6)
  ctx.restore()
}
