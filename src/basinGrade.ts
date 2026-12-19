// A local metre frame along county pad 49005. The grade grid resolves the terraces,
// but the precise rim section and the fall between each pair are approximations.
export const west = { x: -0.247, z: -2.606 }
export const angle = Math.atan2(1.073, 74.127)
export const c = Math.cos(angle),
  s = Math.sin(angle)
export const edges = [0, 14.78, 29.43, 44.15, 58.6, 74.135]
export const levels = [5.31, 4.76, 4.15, 3.53, 2.93]
export const half = 2.605,
  stone = 0.48,
  wet = half - stone
export const freeboard = 0.155,
  throwX = 0.184,
  endCap = 0.739,
  throat = 1.465

export function world(x: number, z: number) {
  return { x: west.x + x * c + z * s, z: west.z - x * s + z * c }
}

export function inside(x: number, z: number, margin = 0) {
  const dx = x - west.x,
    dz = z - west.z
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  return u > -margin && u < edges[5] + margin && Math.abs(v) < half + margin
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const walks = levels.map((y) => y + freeboard - 0.44)
export const tread = 0.316
export const flightHalf = tread * 2.5
/** Five gently drained aprons with level treads straddling each cascade. */
export function pavement(u: number) {
  if (u < edges[1] - flightHalf) return 5.103 + (walks[0] - 5.103) * smooth((u - 1.9) / 11.3)
  for (let i = 1; i < 5; i++) {
    const d = u - edges[i]
    if (d <= flightHalf)
      return walks[i - 1] + (walks[i] - walks[i - 1]) * Math.max(0, (d + flightHalf) / (2 * flightHalf))
    if (u < edges[i + 1] - flightHalf && i < 4) return walks[i]
  }
  return walks[4] + (2.54 - walks[4]) * smooth((u - 60) / 12)
}
export const nearChannel = (x: number, z: number) => x >= -5 && x <= 79 && z >= -11 && z <= 5
export function channelGrade(x: number, z: number, surveyed: number, render: boolean) {
  const dx = x - west.x,
    dz = z - west.z
  const u = dx * c - dz * s,
    v = Math.abs(dx * s + dz * c)
  const w = 1 - smooth(Math.max(v - 4.67, -u - 1.72, u - edges[5] - 1.72) / 2.05)
  if (w <= 0) return surveyed
  let y = pavement(u)
  if (render) {
    // Advance the covered foundation by half a tread so the ramp stays
    // below the shallow stone nosings and meets both landings without a pit.
    let d = Infinity
    for (let i = 1; i < 5; i++) d = Math.min(d, Math.abs(u - edges[i]))
    const under = (1 - smooth((d - flightHalf) / 0.52)) * (1 - smooth((v - 4.66) / 0.34))
    y += (pavement(u + 0.187) - y - 0.017) * under
    // Keep the falling water clear of the upstream terrain at a spillway.
    y -=
      0.39 *
      (1 - smooth((d - 0.66) / 0.6)) *
      (1 - smooth((v - 2.08) / 0.46)) *
      smooth((u - 0.15) / 0.72) *
      smooth((edges[5] - 0.15 - u) / 0.72)
  }
  return surveyed + (y - surveyed) * w
}
