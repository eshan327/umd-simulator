import type { TeachingRoom } from './teachingRooms.ts'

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
  TYD: ['0111', '0117', '1101', '1102', '1114', '1118', '1132', '2102', '2106', '2109', '2111'],
  KEY: ['0103', '0116', '0117', '0121', '0123', '0125'],
  TLF: ['1103'],
  SKN: ['1112', '1115'],
  WDS: ['0104', '1102', '1131'],
  SYM: ['0209'],
}
export function teachingFit(room: TeachingRoom, w: number, code: string) {
  const { style, capacity, inventoryFt2, number } = room
  const across = sidelights[code]?.includes(number) ?? false
  const area = inventoryFt2 * 0.09290304
  const table = style === 'table' || style === 'fixedTable'
  const eye = style === 'eyeTablet'
  const tiered = style === 'tieredTablet'
  const group = style === 'round' || style === 'media' || style === 'eyeTable'
  const first = tiered ? 3.84 : across ? 1.493 : table ? 1.451 : 1.35
  // The plan fixes both the frontage and net area. Only rows and seat
  // spacing vary. Grouped tables have their own layout in teachingGroups.
  const d = area / w
  const span = across ? d : w
  const along = across ? w : d
  let best = Infinity
  let layout = { w, d, rows: 0, pitch: 0, step: 0, first, across }
  if (group) return layout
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
      Math.abs(Math.log(pitch / desired)) * 2.07 +
      Math.abs(Math.log(step / target)) * 1.71 +
      (Math.max(0, minPitch - pitch) + Math.max(0, minWidth - step)) * 90 +
      (rows * 2 * n - capacity) * 0.023 +
      Math.max(0, along - first - (rows - 1) * pitch - 3.15) * 0.14
    if (cost < best) {
      best = cost
      layout = { w, d, rows, pitch, step, first, across }
    }
  }
  if (best === Infinity) throw new Error('No seating layout for ' + number)
  return layout
}
