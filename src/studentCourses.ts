// Selected in-person meetings from the public Fall 2026 schedule. See
// docs/classes.md for links. Counts and membership are simulator choices.
export type Meeting = {
  course: string
  section: string
  building: string
  room: string
  floor: string
  days: string
  start: number
  end: number
  first: number
  count: number
  discussion: boolean
}
function meeting(
  course: string,
  section: string,
  location: string,
  days: string,
  start: number,
  duration: number,
  first: number,
  count: number,
  discussion = false,
): Meeting {
  const [building, room] = location.split(' ')
  return {
    course,
    section,
    building,
    room,
    floor: room[0] === '0' ? 'G' : room[0],
    days,
    start,
    end: start + duration,
    first,
    count,
    discussion,
  }
}
// Nine Friday discussions share one MW lecture. 25 offered places in each
// section, see https://app.testudo.umd.edu/soc/202608/GVPT/GVPT170.
const discussions = [
  [540, '0101'],
  [600, '0111'],
  [780, '1101'],
  [540, '0102'],
  [600, '1101'],
  [780, '1102'],
  [600, '1102'],
  [780, '1118'],
  [840, '1118'],
] as const
export const meetings: Meeting[] = [
  ...discussions.flatMap(([time, room], i) => [
    meeting('GVPT170', '010' + (i + 1), 'TYD 0130', 'MW', 780, 50, 108 + 25 * i, 25),
    meeting('GVPT170', '010' + (i + 1), 'TYD ' + room, 'F', time, 50, 108 + 25 * i, 25, true),
  ]),
  meeting('HIST200', '0101', 'KEY 0106', 'M', 540, 50, 21, 6),
  meeting('HIST200', '0101', 'TLF 2100', 'F', 540, 50, 21, 6, true),
  meeting('SPAN103', '0101', 'JMZ 0120', 'MWF', 600, 50, 27, 6),
  meeting('MATH140', '0111', 'HJP 0226', 'MWF', 540, 50, 33, 12),
  meeting('HIST254', '0101', 'SKN 0104', 'MW', 840, 75, 45, 9),
  meeting('ANTH240', 'FC01', 'WDS 0104', 'MW', 1080, 75, 54, 6),
  meeting('HIST467', '0101', 'KEY 0100', 'TR', 660, 75, 21, 6),
  meeting('HIST250', '0101', 'ESJ B0322', 'TR', 840, 75, 27, 9),
  meeting('ECON200', '0101', 'TYD 0130', 'TR', 570, 75, 48, 18),
  meeting('ECON200', '0201', 'TYD 0130', 'TR', 660, 75, 69, 18),
  meeting('ECON200', '0301', 'TYD 0130', 'TR', 750, 75, 87, 21),
]

export function fallRecess(date: string) {
  return (
    date === '2026-09-07' ||
    (date >= '2026-10-12' && date <= '2026-10-13') ||
    (date >= '2026-11-25' && date <= '2026-11-29')
  )
}
export function isFallClassDay(date: string) {
  if (date < '2026-08-31' || date > '2026-12-11' || fallRecess(date)) return false
  const day = new Date(date + 'T12:00Z').getUTCDay()
  return day > 0 && day < 6
}
export function todaysMeetings(date: string) {
  if (!isFallClassDay(date)) return []
  const day = 'SMTWRFS'[new Date(date + 'T12:00Z').getUTCDay()]
  return meetings.filter((m) => m.days.includes(day))
}

// A stable course allocation belongs to the student, regardless of render
// order, detail or the current seat. Simulated absences vary across dates.
export function attends(m: Meeting, ticket: number, day: number) {
  const index = ticket - m.first
  if (index < 0 || index >= m.count) return false
  if (m.course !== 'GVPT170') return true
  const present = 19 + ((day * 7 + m.first * 17) % 4)
  return (index * 7 + day * 13 + m.first * 3) % m.count < present
}
