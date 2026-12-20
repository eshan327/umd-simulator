// Aggregate window extents only. The university scene uses a nominal
// vertical scale. Compare XY silhouettes by level, never counts or Z heights.
// Ranges and extraction notes in docs/gis-model-search.md. Metres, +z south.
import { fronts, stairSection } from '../src/entryGrade.ts'
import { elevation } from '../src/world.ts'
import { toGround } from '../src/doorFrame.ts'
const observations = {
  'SYM-G': [104.58, 149.54, -162.54, -86.05],
  'SYM-1': [103.22, 149.27, -161.97, -86.49],
  'SYM-2': [103.2, 149.35, -161.64, -86.39],
  'SYM-3': [103.47, 149.19, -161.53, -86.68],
  'TYD-G': [-181.4, -120.24, 102.79, 140.39],
  'TYD-1': [-181.82, -120.24, 102.79, 140.83],
  'TYD-2': [-181.88, -120.24, 102.79, 140.83],
  'TYD-3': [-181.88, -120.24, 102.79, 140.83],
  'TYD-4': [-181.75, -120.24, 119.67, 140.83],
  'ESJ-B': [46.64, 78.95, -160.36, -111.22],
  'ESJ-G': [-7.99, 92.38, -161.5, -83.78],
  'ESJ-1': [3.42, 92.38, -161.5, -83.82],
  'ESJ-2': [3.42, 92.11, -161.22, -83.51],
}
export function measurePanes(code, floor, [originX, originZ], panes) {
  const id = code + '-' + floor
  const observed = observations[id]
  if (!observed) return
  const base = code === 'ESJ' && ['B', 'G'].includes(floor) ? 'G' : '1'
  const site = fronts.find((f) => f.code === code && (f.floor ?? '1') === base)
  const { c, s, back } = stairSection(site, elevation)
  const f = back + (base === 'G' ? 0.443 : 0.485)
  const frame = { x: site.x + c * f, z: site.z - s * f, yaw: Math.atan2(c, -s) }
  const edges = panes.flatMap((q) =>
    [-q.width / 2, q.width / 2].map((u) =>
      toGround(frame, q.x - originX + u * Math.cos(q.yaw), q.z - originZ - u * Math.sin(q.yaw)),
    ),
  )
  const x = edges.map((p) => p.x),
    z = edges.map((p) => p.z)
  const model = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]
  if (!model.every(Number.isFinite)) throw Error('No finite aperture projection for ' + id)
  const round = (n) => +n.toFixed(2)
  return { id, model: model.map(round), observed, difference: model.map((n, i) => round(n - observed[i])) }
}
