import type { TeachingRoom } from './teachingRooms.ts'

// The inventory gives net areas, not linear dimensions. Search real row counts
// at full furniture scale, keeping the cross aisle continuous at the rear.
// The unallocated part of a deeper bay becomes a daylit approach to the room.
// These views show a long window wall to the side of the seats. Keep the
// teaching wall across the short end of the room and the entry near the back.
const sidelights: Record<string, string[]> = {
  JMZ: [
    '0103',
    '0118',
    '0120',
    '0125',
    '1117',
    '1120',
    '1122',
    '1124',
    '1215',
    '2122',
    '2123',
    '2206',
    '3122',
    '3205',
  ],
  TYD: ['0111', '1101', '1102', '1114', '1118', '1132', '2102', '2106', '2109', '2111'],
  KEY: ['0103', '0116', '0117', '0121', '0123', '0125'],
  TLF: ['1103'],
  SKN: ['1112', '1115'],
  WDS: ['0104', '1102', '1131'],
  SYM: ['0209'],
}
export function teachingFit(room: TeachingRoom, bay: number, run: number, code: string) {
  const { style, capacity, inventoryFt2, number } = room
  const across = sidelights[code]?.includes(number) ?? false
  const area = inventoryFt2 * 0.09290304
  const table = style === 'table' || style === 'fixedTable'
  const eye = style === 'eyeTablet'
  const tiered = style === 'tieredTablet'
  const group = style === 'round' || style === 'media' || style === 'eyeTable'
  const first = tiered ? 3.84 : across ? 1.493 : table ? 1.451 : 1.35
  let best = Infinity,
    layout = { w: bay, d: run, rows: 0, pitch: 0, step: 0, first }
  // Real window wall sits on the outer edge of the bay. Prefer the full
  // available width if that leaves a suitable row pitch and teaching space.
  for (let j = 0; j <= 140; j++) {
    const w = Math.max(area / run, bay - 0.06 * j)
    if (w > bay + 0.001 || w < 4.2) continue
    const d = area / w
    const gap = bay - w
    const span = across ? d : w,
      along = across ? w : d
    const ratio = number.startsWith('B') ? 0.78 : tiered ? 0.77 : table ? 1.026 : group ? 0.92 : 0.909
    const score =
      Math.abs(Math.log(span / along / ratio)) * 2.15 + (gap > 0.01 && gap < 1.44 ? 1.8 : 0) + gap * 0.039
    if (group) {
      const media = style === 'media',
        round = style === 'round'
      const rowCount = media
        ? Math.ceil(capacity / 12)
        : round
          ? Math.ceil(capacity / 6) >= 9
            ? Math.ceil((Math.ceil(capacity / 6) + 1) / 4)
            : Math.ceil(capacity / 12)
          : Math.ceil(capacity / (capacity === 24 ? 8 : 7))
      const minW = media ? 9.21 : round ? (capacity >= 54 ? 10.91 : 7.64) : capacity === 24 ? 6.14 : 7.08
      const minD = 2.6 + rowCount * (media ? 2.228 : round ? 2.353 : capacity === 24 ? 1.963 : 1.354)
      const price = score + 100 * (Math.max(0, minW - w) + Math.max(0, minD - d))
      if (price < best) {
        best = price
        layout = { w, d, rows: 0, pitch: 0, step: 0, first }
      }
      continue
    }
    const target = table ? 0.879 : eye ? 0.85 : tiered ? 0.594 : 0.719
    const desired = table ? 1.606 : tiered ? 1.011 : eye ? 1.409 : 1.278
    for (let rows = 2; rows <= 16; rows++) {
      const n = Math.ceil(capacity / (rows * 2))
      const step = Math.min((span - (tiered ? 1.75 : 1.907)) / 2 / n, target * 1.199)
      const pitch = Math.min(desired * 1.17, (along - first - (table ? 2.226 : 1.92)) / (rows - 1))
      if (step <= 0 || pitch <= 0) continue
      const minPitch = table
        ? ['0102', '1101', '1102', '1118'].includes(number)
          ? 1.605
          : 1.114
        : tiered
          ? 0.769
          : ['0101', '0111'].includes(number)
            ? 1.267
            : 0.826
      const minWidth = table ? 0.687 : tiered ? 0.531 : 0.571
      const cost =
        score +
        Math.abs(Math.log(pitch / desired)) * 2.07 +
        Math.abs(Math.log(step / target)) * 1.71 +
        (Math.max(0, minPitch - pitch) + Math.max(0, minWidth - step)) * 90 +
        (rows * 2 * n - capacity) * 0.023 +
        Math.max(0, along - first - (rows - 1) * pitch - 3.15) * 0.14
      if (cost < best) {
        best = cost
        layout = { w, d, rows, pitch, step, first }
      }
    }
  }
  if (best === Infinity) throw new Error('Inventory exceeds bay for ' + number)
  return { ...layout, across, inset: Math.max(0, run - layout.d), returnWidth: Math.max(0, bay - layout.w) }
}

// Other student destinations with unambiguous single-room inventory areas.
// Neither is a 25Live general-purpose classroom.
export function meetingFit(title: string, bay: number, run: number) {
  const ft = title === '2100' ? 529 : title === '2113 · Conference room' ? 647 : 0
  if (!ft) return
  const w = title === '2100' ? 6.458 : (ft * 0.09290304) / run
  const d = (ft * 0.09290304) / w
  return {
    w,
    d,
    inset: Math.max(0, run - d),
    returnWidth: Math.max(0, bay - w),
    across: false,
    rows: 0,
    pitch: 0,
    step: 0,
    first: 0,
  }
}
