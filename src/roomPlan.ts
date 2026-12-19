import { areas } from './visitAreas.ts'
import { libraryRooms, type LibraryRoom } from './libraryRooms.ts'

// Use inventory identifiers for directory, floor layout and room fittings.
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
export type Destination = { number: string; ft: number; use: string; title: string; lib?: LibraryRoom }
export type Suite = Destination & { x: number; z: number; w: number; d: number; s: number; rotate?: number }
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
export function destinations(code: string, floor: string) {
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
