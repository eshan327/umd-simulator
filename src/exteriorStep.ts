import type { Masonry, Point } from './archMesh.ts'

type Finish = [Parameters<Masonry['box']>[0], number]
// Exposed band, height and projection past the riser, in metres.
export const nosings = {
  porch: [0.047, 0.032, 0.0185],
  library: [0.029, 0.028, 0.0215],
  plaza: [0.052, 0.025, 0.004],
  west: [0.052, 0.039, 0.005],
  hornbake: [0.037, 0.024, 0.0185],
  stamp: [0.037, 0.048, 0.0185],
} as const

// The stone ends exactly where the contrasting nosing begins. A strip
// laid over the full tread flickers in depth even with a sub-mm offset.
// Keep the footing one full run wide so neighbours share a single edge.
export function exteriorStep(
  b: Pick<Masonry, 'box'>,
  profile: keyof typeof nosings,
  [x, y, z]: Point,
  run: number,
  width: number,
  depth: number,
  body: Finish,
  edge: Finish,
) {
  const [band, drop, lip] = nosings[profile]
  const south = profile === 'hornbake' || profile === 'stamp'
  function box([material, color]: Finish, start: number, end: number, top: number, height: number) {
    const center = (start + end - run) / 2
    if (south) b.box(material, color, x, top - height / 2, z + center, width, height, end - start)
    else b.box(material, color, x + center, top - height / 2, z, end - start, height, width)
  }
  const cut = run + lip - band
  box(body, 0, run, y - drop, depth - drop)
  box(body, 0, cut, y, drop)
  box(edge, cut, run + lip, y, drop)
}
