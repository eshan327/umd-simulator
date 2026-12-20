import { nearESJ, onHornbakeSteps, esjProfile } from './esjGrade.ts'
// County concrete polygon 188222 and sidewalk axes 147318, 147319,
// 147517 describe a T landing. The 1 m grid gives grade, not stair nosings.
import { stampGrade } from './northSite.ts'
import { elevation } from './world.ts'
import { fronts, stairSection, toe } from './entryGrade.ts'
import { channelGrade, nearChannel } from './basinGrade.ts'

type LandSampler = (x: number, z: number) => number | undefined
let sampleGround: LandSampler | undefined
export function registerSurface(fn: LandSampler | undefined) {
  sampleGround = fn
}
export function terrainSurface(x: number, z: number) {
  // Treads have their own smooth walking pitch. The underlying land is
  // deliberately set below the steps to keep its triangles out of sight.
  if (nearStairs(x, z) || onWestFlight(x, z) || onHornbakeSteps(x, z)) return approach(x, z)
  if (nearChannel(x, z)) {
    const y = approach(x, z)
    const weight = smooth((Math.abs(z + 2.606 + 0.01447 * (x + 0.247)) - 4.578) / 0.59)
    return y + ((sampleGround?.(x, z) ?? y) - y) * weight
  }
  return sampleGround?.(x, z) ?? approach(x, z)
}
const porches = fronts.map((p) => stairSection(p, elevation))
export const dialX = -22,
  dialZ = -2,
  dialRadius = 3.81
// Fit the surrounding brick, rather than the scan of the raised brass center.
const dialGrade = 5.64
export const dialY = dialGrade + 0.068
export function dialSupport(distance: number) {
  return dialY - 0.068 * smooth((distance - dialRadius + 0.26) / 0.54)
}

function pad(x: number, z: number, y: number, refine = false) {
  if (Math.abs(x - dialX) < 7 && Math.abs(z - dialZ) < 7) {
    const d = Math.hypot(x - dialX, z - dialZ)
    if (d < 6.6) return refine ? 1 : dialGrade + (y - dialGrade) * smooth((d - 4.42) / 2.18)
  }
  // McKeldin has a short stair at the portico in addition to the plaza flights.
  if (Math.abs(x + 201.9) < 2.6 && Math.abs(z - 0.38) < 9.6) {
    const d = Math.max(Math.abs(x + 201.9) - 0.52, Math.abs(z - 0.38) - 7.74)
    return refine ? 1 : 12.964 + (y - 12.964) * smooth(d / 1.82)
  }
  if (z < 44 && z > -57 && Math.abs(x - 203) > 12) return refine ? 0 : y
  for (const p of porches) {
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx) > 11 || Math.abs(dz) > 11) continue
    const v = dx * p.s + dz * p.c
    if (Math.abs(v) > p.span + 2.6) continue
    const u = dx * p.c - dz * p.s
    const distance = Math.max(Math.abs(v) - p.span - 0.45, u - toe(p, v) - 0.55, p.back + 0.43 - u)
    if (distance > 2.05) continue
    if (refine) return distance < 1.31 ? 1 : 0
    // Ease the surveyed crossfall into a level apron at the foot of the
    // whole flight. Keep its top a few mm below the last limestone block.
    const apron = p.base - 0.008
    return apron + (y - apron) * smooth(distance / 2.05)
  }
  return refine ? 0 : y
}

export const flights = [
  {
    start: -189.69,
    end: -184.72,
    top: 12.755,
    bottom: 11.322,
    count: 9,
    z: -0.045,
    width: 11.65,
    rails: [-5.44, -2.3, 2.3, 5.44],
  },
  {
    start: -179.99,
    end: -176.87,
    top: 10.895,
    bottom: 9.886,
    count: 6,
    z: -11.125,
    width: 7.93,
    rails: [-3.59, 3.59],
  },
  {
    start: -179.77,
    end: -176.61,
    top: 10.925,
    bottom: 9.977,
    count: 6,
    z: 10.74,
    width: 7.86,
    rails: [-3.56, 3.56],
  },
]
function smooth(x: number) {
  const f = Math.min(1, Math.max(0, x))
  return f * f * (3 - 2 * f)
}
// The survey changes 5.5 m in about two grid cells at the west side
// of ESJ. Tie the upper walk to the lower courtyard via two runs along
// the retaining wall. Each run is 16 treads, with a level landing between.
export const westFlight = {
  top: 9.99,
  bottom: 4.49,
  start: -12.86,
  mid: -6.46,
  restart: -5.06,
  end: 1.34,
  z: -121.31,
  half: 1.636,
}
function onWestFlight(x: number, z: number) {
  const f = westFlight
  return x > f.start - 0.763 && x < f.end + 0.763 && Math.abs(z - f.z) < f.half + 0.25
}
function westGrade(x: number, z: number, raw: number, render: boolean) {
  const f = westFlight
  const u = z - f.z
  const run = Math.min(6.4, Math.max(0, x - f.start)) + Math.min(6.4, Math.max(0, x - f.restart))
  const distance = Math.max(f.start - x, x - f.end)
  const inset = render ? 0.18 * (1 - smooth((distance + 0.027) / 0.243)) : 0
  const surface = f.top + ((f.bottom - f.top) * run) / 12.8 - inset
  const lip = 1 - smooth((u + f.half + 0.458) / 0.245)
  const along = 1 - smooth(Math.max(-x - 14.06, x - 3.547) / 3.97)
  const across = 1 - smooth(Math.max(-u - 4.138, u - f.half - 0.244) / 2.79)
  const deck = surface + (f.top - surface) * lip
  return raw + (deck - raw) * along * across
}
function nearStairs(x: number, z: number) {
  return x >= -193 && x <= -173 && Math.abs(z) < 18
}
// One continuous datum for collision, terrain, grass and paving. A shallow
// crossfall across the two ends of the landing resolves the prior 64 cm lip.
export function approach(x: number, z: number, render = false) {
  const surveyed = elevation(x, z)
  if (z < -172 && z > -214 && x > -258 && x < -150) return stampGrade(x, z, surveyed)
  const west = x > -18.1 && x < 7.55 && z > -128.32 && z < -116.63
  if (nearESJ(x, z)) return esjProfile(x, z, west ? westGrade(x, z, surveyed, render) : surveyed, render)
  if (west) return westGrade(x, z, surveyed, render)
  if (nearChannel(x, z)) return channelGrade(x, z, surveyed, render)
  if (!nearStairs(x, z)) return pad(x, z, surveyed)
  const a = flights[0],
    b = flights[z < 0 ? 1 : 2]
  const side = Math.abs(z)
  // Turn the crossfall through the landing. The whole width of the upper
  // flight must meet a flat lower edge, as must the top of each side flight.
  const turn = smooth((x - a.end) / 4.64)
  const blend = smooth((side - 5.91 + 2.64 * turn) / 3.43)

  const mix = (x: number, y: number, f: number) => x + (y - x) * f
  const course = (f: typeof a) =>
    mix(f.top, f.bottom, Math.max(0, Math.min(1, (x - f.start) / (f.end - f.start))))
  const skirt = (f: typeof a) => Math.max(Math.abs(z - f.z) - f.width / 2, f.start - x, x - f.end)
  const tread = Math.min(skirt(a), skirt(b))
  const land = mix(a.bottom, b.top, blend)
  let y = land
  if (x < a.end) {
    const top = course(a)
    // Behind the stone cheek walls the grass rejoins the original slope.
    y = land + (top - a.bottom) * (1 - smooth((side - 5.92) / 1.8))
  } else {
    const lawn = mix(a.bottom, 10, smooth((x + 179.91) / 3.28))
    y = mix(lawn, course(b), blend)
  }
  const wt =
    (1 - smooth((x + 176.56) / 2.35)) *
    (1 - smooth((side - 15.15) / 2.74)) *
    (1 - smooth((a.start - x) / 2.87)) *
    (1 - smooth((a.end - x) / 1.97) * smooth((side - 6.07) / 1.62))
  const adjusted = mix(surveyed, y, wt)
  return adjusted - (render ? 0.116 * (1 - smooth((tread + 0.1) / 0.28)) : 0)
}

// Refining only triangles touching the approach keeps the source topology
// everywhere else. Split shared edges identically, even at the patch border.
export function refineApproach(pos: number[], original: number[], vertex: (x: number, z: number) => number) {
  const output: number[] = []
  const inserted = new Map<number, number>()
  const cache: number[] = []
  const patch = (i: number) => {
    if (cache[i] !== undefined) return cache[i]
    const x = pos[3 * i],
      z = pos[3 * i + 2]
    if (x > -15.5 && x < 4.9 && z > -125.4 && z < -118.6)
      return (cache[i] = Math.abs(z + 123.29) < 0.86 ? 3.2 : 1.1)
    if (nearStairs(x, z) || nearESJ(x, z)) return (cache[i] = 1)
    if (nearChannel(x, z)) {
      const d = Math.abs(z + 2.606 + 0.01447 * (x + 0.247))
      if (d < 5.38 && [14.78, 29.43, 44.15, 58.6].some((u) => Math.abs(x + 0.247 - u) < 2.43))
        return (cache[i] = 1)
      return (cache[i] = d < 5.33 ? 0.14 : 0)
    }
    return (cache[i] = pad(x, z, 0, true) * 0.16)
  }
  function split(a: number, b: number, c: number, level = 0) {
    if (level > 16 || (!patch(a) && !patch(b) && !patch(c))) {
      output.push(a, b, c)
      return
    }
    const edge = (u: number, v: number) =>
      (pos[3 * u] - pos[3 * v]) ** 2 + (pos[3 * u + 2] - pos[3 * v + 2]) ** 2
    const ab = edge(a, b),
      bc = edge(b, c),
      ca = edge(c, a)
    if (Math.max(patch(a), patch(b), patch(c)) * Math.max(ab, bc, ca) < 0.16) {
      output.push(a, b, c)
      return
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const key = Math.min(a, b) * 10000000 + Math.max(a, b)
    let mid = inserted.get(key)
    if (mid === undefined) {
      mid = vertex((pos[3 * a] + pos[3 * b]) / 2, (pos[3 * a + 2] + pos[3 * b + 2]) / 2)
      inserted.set(key, mid)
    }
    split(a, mid, c, level + 1)
    split(mid, b, c, level + 1)
  }
  // The collar and the core provide separate vertex IDs at the same metre
  // posts. The same key is essential when a porch crosses the survey seam.
  const common = new Map<number, number>()
  const ids = new Uint32Array(pos.length / 3)
  for (let i = 0; i < ids.length; i++) {
    const x = pos[3 * i],
      z = pos[3 * i + 2]
    ids[i] = i
    if (Math.abs(z) !== 120 && x !== -290 && x !== 310) continue
    const key = 1000 * z + x
    const id = common.get(key)
    if (id === undefined) common.set(key, i)
    else ids[i] = id
  }
  for (let i = 0; i < original.length; i += 3)
    split(ids[original[i]], ids[original[i + 1]], ids[original[i + 2]])
  // A long edge can straddle the patch even when the two adjacent triangles
  // have different resolutions. Propagate its existing midpoint to the coarse
  // side too. Do not insert any more vertices in this pass.
  const joined: number[] = []
  function conform(a: number, b: number, c: number) {
    for (let i = 0; i < 3; i++) {
      const mid = inserted.get(Math.min(a, b) * 10000000 + Math.max(a, b))
      if (mid !== undefined) {
        conform(a, mid, c)
        conform(mid, b, c)
        return
      }
      const p = a
      a = b
      b = c
      c = p
    }
    joined.push(a, b, c)
  }
  for (let i = 0; i < output.length; i += 3) conform(output[i], output[i + 1], output[i + 2])
  return joined
}
