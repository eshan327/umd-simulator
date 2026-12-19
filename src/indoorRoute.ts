import type { Level } from './transit'

type Point = { x: number; z: number }

// Work backwards from the pin once, using the walker's radius. Turning or
// missing a turn only changes where we start following the saved directions.
export function indoorRoute(level: Pick<Level, 'width' | 'depth' | 'blocked'>, pin: Point) {
  const width = Math.ceil(level.width * 4) + 4
  const rows = Math.ceil(level.depth * 4) + 40
  const ox = Math.floor(width / 2),
    oz = Math.floor(rows / 2)
  const next = new Int32Array(width * rows)
  const queue = new Int32Array(next.length)
  const x = (i: number) => ((i % width) - ox) / 4
  const z = (i: number) => (Math.floor(i / width) - oz) / 4
  const free = (i: number) => !level.blocked(x(i), z(i), 0.26)
  // Room centres often lie on a desk. Look for the closest free spot.
  function nearest({ x: u, z: v }: Point, limit: number, accept: (i: number) => boolean) {
    const col = Math.round(u * 4) + ox,
      row = Math.round(v * 4) + oz
    for (let r = 0; r <= limit; r++) {
      let found = 0,
        d = Infinity
      for (let j = Math.max(1, row - r); j <= Math.min(rows - 2, row + r); j++)
        for (let k = Math.max(1, col - r); k <= Math.min(width - 2, col + r); k++) {
          if (Math.abs(j - row) !== r && Math.abs(k - col) !== r) continue
          const i = j * width + k,
            dist = (x(i) - u) ** 2 + (z(i) - v) ** 2
          if (dist < d && accept(i)) {
            found = i
            d = dist
          }
        }
      if (found) return found
    }
    return 0
  }
  const start = nearest(pin, 16, free)
  if (!start) return () => {}
  next[start] = start
  queue[0] = start
  const offsets = [1, -1, width, -width]
  let tail = 1
  for (let head = 0; head < tail; head++) {
    const i = queue[head]
    for (const offset of offsets) {
      const n = i + offset
      if (next[n]) continue
      if (!free(n)) {
        next[n] = -1
        continue
      }
      next[n] = i
      queue[tail++] = n
    }
  }
  // Draw only the visible portion. Never join across an unreachable gap.
  const connected = (i: number) => next[i] > 0
  return (from: Point, line: (u: number, v: number) => void) => {
    let i = nearest(from, 2, connected)
    for (let n = 0; i && n < 148; n++) {
      line(x(i), z(i))
      if (i === start) break
      i = next[i]
    }
  }
}
