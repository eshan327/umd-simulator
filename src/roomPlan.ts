import { areas } from './visitAreas.ts'
import { libraryRooms, type LibraryRoom } from './libraryRooms.ts'
import type { Hall, Room } from './interiorProgram.ts'

// The real net areas are known. Where a dimension isn't published, solve the
// run of frontages using that floor's available depth and an aisle between rows.
const labels: Record<string, string> = {
  '030I': 'Men’s restroom',
  '030J': 'Women’s restroom',
  '030K': 'All-gender restroom',
  '030M': 'Family restroom',
  '030L': 'Lactation room',
  '110A': 'Seminar room',
  '110B': 'Classroom',
  '110C': 'Lecture room',
  '210D': 'Teaching laboratory',
  '210W': 'Teaching laboratory',
  '220C': 'Computer lab',
  '220': 'Open lab',
  '310F': 'Student office',
  '350': 'Conference room',
  '410': 'Study area',
  '410A': 'Study lab',
  '420': 'Book stacks',
  '430': 'Open stacks',
  '530': 'Media studio',
  '550': 'Demonstration lab',
  '630': 'Food service',
  '635': 'Refreshments',
  '650': 'Lounge',
  '660': 'Campus shop',
  '680': 'Meeting room',
}
const named: Record<string, string> = {
  'MCK-3': 'A – F',
  'MCK-5': 'G – HN',
  'MCK-6': 'HQ – PQ 5999',
  'MCK-7': 'PQ 6000 – Z',
}
type Destination = { number: string; ft: number; use: string; title: string; lib?: LibraryRoom }
export type Suite = Destination & { x: number; z: number; w: number; d: number; s: number; rotate?: number }
type Wing = { s: number; k: number; base: number; end: number; depth: number; list: Destination[] }
type Closure = { x: number; z: number; w: number; d: number; s: number }
const sqm = 0.09290304
const byId = new Map(libraryRooms.map((r) => [r.id, r]))
const extras: Record<string, [string, string, number][]> = {
  'SYM-1': [['1300', 'CMNS Student Services', 480]],
  'MIT-G': [['admissions', 'Undergraduate Admissions', 440]],
  'MMH-2': [
    ['2403', 'National Scholarships', 240],
    ['2417', 'Bias Incident Support', 240],
    ['2204', 'Academic Achievement Programs', 355],
  ],
  'LEE-2': [['2123', 'Graduate School', 420]],
  'MCK-1': [
    ['focus', 'Focus Room', 43],
    ['conversation', 'Conversation Room', 62],
  ],
}
function destinations(code: string, floor: string) {
  const key = code + '-' + floor
  const data = (areas[key] ?? []).map(([number, ft, use, name]) => {
    const lib = code === 'MCK' ? byId.get(number) : undefined
    if (code === 'ESJ' && use === '210W') name = 'Chemistry laboratory'
    if (named[key] && (use === '420' || use === '430')) name = 'Stacks · ' + named[key]
    if (code === 'MCK' && floor === '4' && use === '420') name = 'Reference collection'
    if (code === 'MCK' && number === '4200') name = 'Maps and atlases'
    const title = number + ' · ' + (lib?.title ?? name ?? labels[use] ?? 'Student services')
    return { number, ft, use, title, lib }
  })
  for (const [id, title, ft] of extras[key] ?? []) {
    const lib = code === 'MCK' ? byId.get(id) : undefined
    data.push({
      number: id,
      title: lib || !/^\d/.test(id) ? title : id + ' · ' + title,
      use: lib ? '410' : '315',
      ft,
      lib,
    })
  }
  return data
}
function bankShape(room: Destination, maxDepth: number) {
  const a = room.ft * sqm
  const aspect =
    room.lib?.kind === 'group'
      ? 0.96
      : room.use.startsWith('030')
        ? 0.84
        : room.use === '420'
          ? 1.26
          : room.use === '650'
            ? 1.38
            : 1.01
  const d = Math.max(1.55, Math.min(maxDepth, Math.sqrt(a / aspect), a / 1.63))
  return { w: a / d, d }
}
function splitRun(list: Destination[], depth: number) {
  // Adjacent ranges on library floors share a reading aisle. Small rooms,
  // including the hygiene core, can share a second row behind the first.
  const bySize = list.slice().sort((a, b) => b.ft - a.ft)
  const rows: { d: number; w: number; list: Destination[] }[] = []
  let left = depth
  for (const item of bySize) {
    const ideal = bankShape(item, depth)
    let row = rows.slice().sort((a, b) => a.w - b.w)[0]
    if (!row || (row.w > 0 && left >= Math.min(ideal.d, 2.8) && left >= ideal.d * 0.81)) {
      row = { d: Math.min(ideal.d, left), w: 0, list: [] }
      left -= row.d + 1.74
      rows.push(row)
    }
    row.list.push(item)
    row.w += bankShape(item, row.d).w + 0.038
  }
  return { rows, width: Math.max(0, ...rows.map((t) => t.w)) + (rows.length > 1 ? 1.84 : 0) }
}
function special(code: string, item: Destination): [number, number] | undefined {
  const { number: n, lib: r } = item
  if (code === 'MCK') {
    const side = r?.side === 'north' ? 1 : r?.side === 'south' ? -1 : 0
    if (n.startsWith('2')) {
      if (r?.kind === 'group') return [r.run.endsWith('east') ? 1 : -1, side]
      if (['2111', '2113'].includes(n)) return [1, -1]
      if (['2109', '2105'].includes(n)) return [1, 1]
      if (r?.run === '2-media') return [-1, 1]
      return
    }
    if (n[0] === '5') return r ? [1, side] : undefined
    if (n === '1135' || n === '1137') return [1, 1]
    if (n === '1100' || n === '1100A' || n === '1113') return [1, -1]
    if (n === '1200') return [-1, 0]
    if (n === '4109') return [1, -1]
    if (n === '4123') return [1, 1]
    if (r) return [r.wing === 'front' ? 1 : -1, side]
    if (n[1] === '2') return [-1, 0]
    if (n[1] === '1') return [1, 0]
  }
  if (code === 'ESJ') {
    if (item.use === '210W' || n.startsWith('1311') || n === '2311') return [-1, 0]
    if (['1102', '1103', '1117', '1130', '1130B', '0105A', '0105B', '0117'].includes(n)) return [1, 0]
  }
  if (code === 'HJP' && ['1118', '1125', '1127'].includes(n)) return [1, -1]
  if (code === 'MMH' && n.startsWith('24')) return [-1, 1]
  if ((code === 'MIT' && n === '0115') || (code === 'LEE' && n === '1135')) return [1, 1]
  if (code === 'SYM' && n === '0107') return [1, -1]
  return
}
function rank(r: Destination) {
  const m = r.lib
  if (m?.kind === 'group') return 100000 + m.position
  if (m?.run === '2-portico' || m?.run === '6-instruction') return m.position
  if (r.number === '1135' || r.number === '0115' || r.number === '1118') return -1
  return parseInt(r.number.replace(/^B/, ''), 10) || 0
}
export function planSpaces(
  code: string,
  floor: string,
  depth: number,
  columns: number,
  bay: number,
  elbow: boolean,
  west: Hall | undefined,
  east: Hall | undefined,
  slots: (Room | undefined)[],
) {
  const suites: Suite[] = [],
    closed: Closure[] = []
  const library = code === 'MCK'
  const fronts: Wing[] = []
  for (const s of [1, -1])
    for (const k of [-1, 1]) {
      if (s < 0 && k > 0 && elbow) continue
      fronts.push({ s, k, base: 0, end: 0, depth, list: [] })
    }
  // Shared order for windows, partitions and cameras. Keep empty bays in
  // sequence. A full-width hall consumes one slot across all its columns.
  const bays: { j: number; s: number; k: number; hall?: Hall; room?: Room }[] = []
  const reserved = new Set<string>()
  for (let j = 0; j < columns; j++)
    for (const f of fronts) {
      const hall = f.s === 1 ? (f.k === -1 ? west : east) : undefined
      if (hall && j) continue
      const room = slots[bays.length]
      bays.push({ j, s: f.s, k: f.k, hall, room })
      if (!room) continue
      reserved.add([j, f.s, f.k].join('/'))
      f.base = hall ? columns * bay : (j + 1) * bay
    }
  const all = destinations(code, floor)
  const carrels = all.filter((v) => v.lib?.kind === 'carrel')
  const rear = carrels.length ? 4.86 : 0.39
  for (const f of fronts) f.depth -= (f.s === -1 ? rear : 0.39) + 0.89
  // Working in wing coordinates, positive Z faces the principal entrance.
  // -X is the library's south end, +X its north end.
  const order = all.filter((v) => v.lib?.kind !== 'carrel').sort((a, b) => b.ft - a.ft)
  for (const item of order) {
    const preferred = special(code, item)
    const scores = fronts.map((f) => {
      const before = splitRun(f.list, f.depth).width
      const after = splitRun([...f.list, item], f.depth).width
      const misplaced =
        preferred && ((preferred[0] && preferred[0] !== f.s) || (preferred[1] && preferred[1] !== f.k))
      const spread = bankShape(item, f.depth)
      return {
        f,
        score:
          f.base +
          after +
          0.25 * (after - before) +
          Math.max(0, spread.w - spread.d * 1.68) * 2.1 +
          (misplaced ? (library ? 200 : code === 'ESJ' ? 15 : 8) : 0),
      }
    })
    scores.sort((a, b) => a.score - b.score)
    scores[0].f.list.push(item)
  }
  let extent = columns * bay
  const runs = fronts.map((f) => {
    const { rows, width } = splitRun(f.list, f.depth)
    if (f.list.length && f.s === 1 && (f.k === -1 ? west : east)) f.base += 1.62
    const extra = carrels.length && f.s < 0 ? 4.83 : 0
    f.end = f.base + width
    extent = Math.max(extent, f.end + extra + 0.39)
    return { f, rows, extra }
  })

  for (const { f, rows, extra } of runs) {
    let edge = 0.89
    const { s, k } = f
    const cut = extent - extra
    for (const row of rows) {
      let u = f.base + (rows.length > 1 ? 1.84 : 0)
      const ordered = row.list.sort((a, b) => rank(a) - rank(b))
      for (const item of ordered) {
        const { w, d } = bankShape(item, row.d)
        suites.push({ ...item, x: k * (u + w / 2), z: s * (edge + d / 2), s, w, d })
        u += w + 0.038
      }
      edge += row.d + 1.74
    }
    // Unallocated parts of an office wing have closed doors. They do not
    // generate enterable filler rooms or copy another room's number.
    if (cut - f.end > 0.68 && !(library && carrels.length && s < 0)) {
      closed.push({
        x: (k * (cut + f.end)) / 2,
        z: s * (f.depth + 0.89) * 0.5,
        s,
        w: cut - f.end,
        d: f.depth + 0.89,
      })
    }
  }
  if (carrels.length) {
    for (const k of [-1, 1]) {
      const group = carrels.filter((v) => v.lib!.side === (k === 1 ? 'north' : 'south'))
      for (const westWall of [true, false]) {
        const row = group
          .filter((v) => v.lib!.run.includes('west') === westWall)
          .sort((a, b) => rank(a) - rank(b))
        if ((westWall && k < 0) || (!westWall && k > 0)) row.reverse()
        let u = westWall ? 0.35 : 0
        for (const item of row) {
          const d = 2.69,
            w = (item.ft * sqm) / d
          suites.push({
            ...item,
            x: k * (westWall ? u + w / 2 : extent - d / 2 - 0.36),
            z: westWall ? -depth + d / 2 + 0.36 : -u - w / 2,
            w,
            d,
            s: -1,
            rotate: westWall ? 0 : k,
          })
          u += w + 0.04
        }
        if (u > (westWall ? extent - 3.35 : depth - 3.35))
          throw Error('Carrel run too long: ' + floor + ' ' + k)
      }
    }
  }
  return { suites, extent, closed, reserved, bays }
}
