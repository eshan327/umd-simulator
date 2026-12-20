// World metres, +z south, yaw turns local +z towards the exterior.
// Plate heights use laser returns on the landings. See docs/stamp-evidence.md.
export const stampDoors = [
  { x: -164.5, y: 18.45, z: -207.67, yaw: 0.0268, floor: 'G' },
  { x: -223.77, y: 22.8, z: -196.77, yaw: -0.0009, floor: '1' },
] as const

// Approximate local axes from the Campus Drive curve, not survey stakes.
// x, south-going z of the median, half distance between track centers.
export const trackStations: [number, number, number][] = [
  [-315, -150.7, 3.9],
  [-272, -157.4, 3.9],
  [-220, -165.55, 3.9],
  [-185, -171, 3.9],
  [-168, -173.2, 3.8],
  [-155, -174.6, 3.6],
  [-140, -175.7, 3.5],
  [-120, -176.3, 3.4],
  [0, -179, 3.4],
  [120, -181.6, 3.4],
]
export function campusDrive(x: number) {
  let i = 1
  while (i < trackStations.length - 1 && trackStations[i][0] < x) i++
  const [a, b, c] = trackStations[i - 1],
    [d, e, f] = trackStations[i]
  const t = (x - a) / (d - a)
  return { z: b + (e - b) * t, half: c + (f - c) * t, slope: (e - b) / (d - a) }
}
export const crossings = [-271, -176, -65, -25, 33]

// These points are for exterior continuity checks, not real-time wayfinding.
// The Hornbake crossing runs between the two ESJ and Stamp approaches.
export const stampWalk: [number, number][] = [
  [32, -164],
  [-25, -164],
  [-25, -187.5],
  [-65, -187],
  [-110, -186],
  [-140, -185.3],
  [-155, -184.2],
  [-158, -190],
  [-158, -198],
  [-164.5, -201],
  [-164.5, -206.8],
]
export const stampRamp: [number, number][] = [
  [-223.77, -190],
  [-223.77, -178],
  [-244, -172.75],
  [-252, -172.75],
  [-252, -195.85],
  [-223.77, -195.85],
]

// Bare earth omits the portico deck and includes the 2023 construction bank
// in front of the lower entrance. Reconcile only the two approaches. The
// stair treads and deck have their own collision surface in northDistrict.
export function stampGrade(x: number, z: number, ground: number) {
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  function patch(y: number, edge: number) {
    const t = clamp(1 - edge / 2.4)
    ground += (y - ground) * t * t * (3 - 2 * t)
  }
  if (x > -173 && x < -150) {
    const t = clamp((z + 202) / 17)
    patch(18.42 + 0.2 * t, Math.max(-167 - x, x + 155, -210 - z, z + 185))
  } else if (x < -214) {
    // The west pavement climbs gradually to the upper terrace. Keep a
    // shallow recess under the stair flight to avoid covering the nosings.
    patch(22.76 - 0.53 * clamp((z + 195) / 19), Math.max(-254 - x, x + 250, -198 - z, z + 176))
    patch(22.75, Math.max(-254 - x, x + 231, -197 - z, z + 194.7))
    patch(21.63, Math.max(-228 - x, x + 219, -197 - z, z + 192))
  }
  return ground
}
