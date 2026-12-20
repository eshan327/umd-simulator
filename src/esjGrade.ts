// The entrance guide establishes the sides of the two ramps. Profiles fit
// survey posts outside the door aprons. Exact joints, treads and rails are
// estimates. See docs/esj-plan.md. Metres, +z south.
export const southwest = { x: -5.8, half: 1.45, top: -77, foot: -113.42, upper: 7.69, lower: 4.49 }
export const hornbake = {
  x: 64.8,
  half: 2.25,
  start: -163.15,
  end: -165.71,
  count: 8,
  lower: 4.51,
  upper: 5.68,
}
export const eastRamp = { start: 67.05, end: 79, z: -162.46, half: 1.12, lower: 4.51, upper: 4.64 }
function clamp(t: number) {
  return Math.max(0, Math.min(1, t))
}
function blend(y: number, base: number, d: number) {
  const a = clamp(d)
  return y + (base - y) * a * a * (3 - 2 * a)
}
export function nearESJ(x: number, z: number) {
  return (x > -11 && x < -0.6 && z < -73 && z > -119.6) || (x > 59 && x < 83 && z < -158 && z > -169)
}
export function esjProfile(x: number, z: number, raw: number, render = false) {
  const s = southwest
  if (x < 0) {
    const skirt = Math.max(Math.abs(x - s.x) - s.half - 0.21, z - s.top, -117.37 - z)
    const y = s.lower + (s.upper - s.lower) * clamp((z - s.foot) / (s.top - s.foot))
    return blend(y, raw, Math.max(skirt / 2.16, (-117.37 - z) / 1.72))
  }
  const h = hornbake,
    r = eastRamp
  const edge = Math.abs(x - h.x) - h.half
  const pitch = clamp((z - h.start) / (h.end - h.start))
  const under = render ? 0.17 * (1 - clamp(Math.max(edge, h.end - z, z - h.start) / 0.22)) : 0
  const y = h.lower + (h.upper - h.lower) * pitch - under
  const step = blend(y, raw, Math.max(edge, h.end - z, z + 160.23) / 1.59)
  const height = r.lower + clamp((x - r.start) / (r.end - r.start)) * (r.upper - r.lower)
  return blend(height, step, Math.max(Math.abs(z - r.z) - r.half, r.start - x, x - r.end - 0.82) / 1.17)
}
export function onHornbakeSteps(x: number, z: number) {
  const h = hornbake
  return Math.abs(x - h.x) < h.half + 0.24 && z < h.start + 0.28 && z > h.end - 0.28
}
export function railBlocked(x: number, z: number, r: number) {
  const s = southwest,
    h = hornbake,
    a = eastRamp
  const reach = r + 0.048
  if (x < 0) return Math.abs(Math.abs(x - s.x) - s.half) < reach && z > s.foot - reach && z < s.top + reach
  if (x > a.start - reach && x < a.end - 0.98 + reach && Math.abs(Math.abs(z - a.z) - a.half) < reach)
    return true
  return Math.abs(Math.abs(x - h.x) - h.half) < reach && z < h.start + reach && z > h.end - reach
}
