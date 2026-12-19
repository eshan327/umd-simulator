import walks from '../study/data/walks.json' with { type: 'json' }

export type Point = { x: number; z: number }
export type Blocked = (x: number, z: number, radius: number) => boolean
export type Path = { points: Point[]; distances: number[]; length: number }
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z)

function between(a: Point, b: Point, u: number) {
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }
}
export function path(points: Point[]): Path {
  const distances = [0]
  let length = 0
  for (let i = 1; i < points.length; i++) {
    length += distance(points[i - 1], points[i])
    distances.push(length)
  }
  return { points, distances, length }
}
export function sample(route: Path, meters: number): Point {
  const { points, distances, length } = route
  if (meters <= 0) return points[0]
  if (meters >= length) return points[points.length - 1]
  let a = 0,
    b = points.length - 1
  while (b - a > 1) {
    const m = (a + b) >>> 1
    if (distances[m] <= meters) a = m
    else b = m
  }
  return between(points[a], points[b], (meters - distances[a]) / (distances[b] - distances[a]))
}

// Repeatable shortest paths through the survey's walk centerlines. Neighbors
// connect only across clear segments. The expensive part runs just once per
// district, not per route, student, frame or date.
// Outer paving is stored as polygons rather than walk lines. Trace the
// corridors to the far edge so commuters do not cut through the next block.
// Same x/northing metres as the survey.
const connections = [
  [
    [-187, -114],
    [-187, -128],
    [-189, -143],
    [-189, -165],
    [-190, -177],
    [-198, -198],
  ],
  [
    [-190, -165],
    [-176, -173],
    [-178, -190],
    [-182, -198],
  ],
  [
    [79, -115],
    [81, -135],
    [84, -142],
    [84, -160],
    [84, -170],
    [78, -177],
    [84, -183],
    [78, -199],
  ],
  [
    [-175, 113],
    [-170, 120],
    [-169, 132],
    [-169, 148],
    [-165, 157],
    [-165, 166],
    [-171, 178],
    [-183, 191],
    [-185, 198],
  ],
  [
    [-26, 115],
    [-26, 134],
    [-26, 160],
    [-26, 178],
    [-26, 188],
    [-62, 188],
    [-62, 197],
    [-50, 214],
    [-50, 218],
  ],
  [
    [96, 115],
    [95, 129],
    [95, 143],
    [95, 155],
    [94, 168],
    [96, 180],
    [95, 188],
    [92, 198],
    [92, 204],
    [98, 218],
  ],
  [
    [95, 188],
    [113, 188],
    [114, 211],
    [131, 212],
  ],
].map((xy) => ({ xy }))
type Node = Point & { index: number; links: { to: number; cost: number }[] }
export function walkNetwork(blocked: Blocked, paved: (x: number, z: number) => boolean) {
  const nodes: Node[] = []
  const bins = new Map<number, Node[]>()
  const key = (x: number, z: number) => Math.floor(x / 4) + 1000 * Math.floor(z / 4)
  function clear(a: Point, b: Point, r = 0.29) {
    const n = Math.ceil(distance(a, b) / 0.48)
    for (let i = 1; i <= n; i++) {
      const u = i / n
      if (blocked(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, r)) return false
    }
    return true
  }
  function add(x: number, z: number): Node | undefined {
    if (blocked(x, z, 0.32)) return
    const k = key(x, z)
    const list = bins.get(k) ?? []
    const old = list.find((v) => Math.abs(x - v.x) < 0.35 && Math.abs(z - v.z) < 0.35)
    if (old) return old
    const v = { x, z, index: nodes.length, links: [] }
    nodes.push(v)
    list.push(v)
    bins.set(k, list)
    return v
  }
  function connect(a: Node, b: Node) {
    if (a === b || a.links.some((link) => link.to === b.index) || !clear(a, b)) return
    const m = between(a, b, 0.5)
    const cost = distance(a, b) * (paved(m.x, m.z) ? 1 : 1.73)
    a.links.push({ to: b.index, cost })
    b.links.push({ to: a.index, cost })
  }
  for (const walk of [...walks, ...connections]) {
    let last: Node | undefined
    for (const [x, northing] of walk.xy) {
      const z = -northing
      if (last) {
        const from = last,
          n = Math.ceil(distance(from, { x, z }) / 3.15)
        for (let i = 1; i < n; i++) {
          const p = between(from, { x, z }, i / n)
          const v = add(p.x, p.z)
          if (v && last) connect(last, v)
          last = v
        }
      }
      const next = add(x, z)
      if (next && last) connect(next, last)
      last = next
    }
  }
  // The new southern block extends past the original centerline survey.
  // Link the new doors using short collision-tested edges on this strip.
  for (let z = 115; z <= 156; z += 2.4) for (let x = -190; x <= 142; x += 2.4) add(x, z)
  for (const v of nodes) {
    const k = key(v.x, v.z)
    for (const j of [-1000, 0, 1000])
      for (const i of [-1, 0, 1]) {
        const others = bins.get(k + i + j)
        if (!others) continue
        for (const other of others)
          if (other.index < v.index && distance(v, other) < 3.55) connect(v, other)
      }
  }

  // The walk file includes disconnected fragments beyond the playable
  // boundary. Snap each doorway and lawn stop onto the principal component.
  const seen = new Set<number>()
  let main: Node[] = []
  for (const start of nodes) {
    if (seen.has(start.index)) continue
    const component = [start]
    seen.add(start.index)
    for (const v of component)
      for (const { to } of v.links)
        if (!seen.has(to)) {
          seen.add(to)
          component.push(nodes[to])
        }
    if (component.length > main.length) main = component
  }
  const attachments = new WeakMap<Point, Node>()
  function anchor(p: Point) {
    const existing = attachments.get(p)
    if (existing) return existing
    const d2 = (v: Point) => (v.x - p.x) ** 2 + (v.z - p.z) ** 2
    let best: Node | undefined
    for (const radius of [7, 26, 65, 150]) {
      const nearby = main.filter((v) => d2(v) < radius * radius).sort((a, b) => d2(a) - d2(b))
      best = nearby.find((v) => clear(p, v, 0.235))
      if (best) break
    }
    if (!best) return
    attachments.set(p, best)
    return best
  }
  // One heap traversal per departure node. The predecessor tree serves all
  // students with the same departure, including reverse commutes after class.
  const trees = new Map<number, Int32Array>()
  function solve(origin: number) {
    const existing = trees.get(origin)
    if (existing) return existing
    const costs = new Float64Array(nodes.length).fill(Infinity)
    const parent = new Int32Array(nodes.length).fill(-1)
    const heap: { i: number; d: number }[] = []
    function push(i: number, d: number) {
      let k = heap.length
      while (k > 0) {
        const p = (k - 1) >>> 1
        if (heap[p].d <= d) break
        heap[k] = heap[p]
        k = p
      }
      heap[k] = { i, d }
    }
    push(origin, 0)
    costs[origin] = 0
    while (heap.length) {
      const head = heap[0],
        tail = heap.pop()!
      if (heap.length) {
        let k = 0
        for (;;) {
          let j = 2 * k + 1
          if (j >= heap.length) break
          if (j + 1 < heap.length && heap[j + 1].d < heap[j].d) j++
          if (tail.d <= heap[j].d) break
          heap[k] = heap[j]
          k = j
        }
        heap[k] = tail
      }
      if (head.d !== costs[head.i]) continue
      for (const { to, cost } of nodes[head.i].links) {
        const d = cost + head.d
        if (d >= costs[to]) continue
        parent[to] = head.i
        costs[to] = d
        push(to, d)
      }
    }
    if (trees.size > 48) trees.delete(trees.keys().next().value!)
    trees.set(origin, parent)
    return parent
  }
  const routes = new WeakMap<Point, WeakMap<Point, Path>>()
  return (a: Point, b: Point) => {
    const cached = routes.get(a)?.get(b)
    if (cached) return cached
    const source = anchor(a),
      dest = anchor(b)
    if (!source || !dest) return
    const via = solve(source.index)
    const points: Point[] = [b]
    for (let v = dest.index; v !== -1; v = via[v]) points.push(nodes[v])
    points.push(a)
    points.reverse()
    // Round corners only where there is enough room for a pedestrian.
    const clean: Point[] = [a]
    for (let i = 1; i < points.length - 1; i++) {
      const prev = points[i - 1],
        v = points[i],
        next = points[i + 1]
      const d = Math.min(0.55, 0.34 * distance(prev, v), 0.34 * distance(v, next))
      if (d < 0.085) {
        clean.push(v)
        continue
      }
      const p = between(v, prev, d / distance(v, prev))
      const q = between(v, next, d / distance(v, next))
      if (clear(p, q)) clean.push(p, q)
      else clean.push(v)
    }
    clean.push(b)
    const route = path(clean),
      reverse = path(clean.slice().reverse())
    if (!routes.has(a)) routes.set(a, new WeakMap())
    if (!routes.has(b)) routes.set(b, new WeakMap())
    routes.get(a)!.set(b, route)
    routes.get(b)!.set(a, reverse)
    return route
  }
}
