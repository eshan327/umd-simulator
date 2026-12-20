import { stampDoors } from './northSite.ts'

// Exterior thresholds use local metres, measured from the same origin as the survey.
// Floor lists are a student visit model, not a representation of service areas.
export type CampusBuilding = {
  id: string
  code: string
  name: string
  floors: string[]
  entryFloor: string
  x: number
  z: number
  yaw: number
  kind: 'library' | 'admin' | 'science' | 'academic' | 'commons'
}
const n = 0,
  s = Math.PI,
  e = -Math.PI / 2,
  w = Math.PI / 2
function hall(
  id: string,
  code: string,
  name: string,
  levels: string,
  x: number,
  z: number,
  yaw: number,
  kind: CampusBuilding['kind'] = 'academic',
  entryFloor = '1',
): CampusBuilding {
  return { id, code, name, floors: levels.split(' '), x, z, yaw, kind, entryFloor }
}
const stampMain = stampDoors[1]
export const buildings: CampusBuilding[] = [
  hall('035', 'MCK', 'McKeldin Library', '1 2 3 4 5 6 7', -207.5, 0.4, w, 'library'),
  hall('077', 'ADM', 'Miller Administration', 'G 1 2', 199, -5.2, e, 'admin'),
  hall('034', 'JMZ', 'Jiménez Hall', 'G 1 2 3 4', -198.1, -68, n),
  hall('073', 'HJP', 'H.J. Patterson Hall', 'G 1 2 3 4', -82.36, -84, n, 'science'),
  hall('226', 'ESJ', 'Edward St. John', 'B G 1 2 Loft', 32, -77, n, 'commons'),
  hall('076', 'SYM', 'Symons Hall', 'G 1 2 3', 126.73, -80, n, 'science'),
  hall('059', 'CHC', 'Chincoteague Hall', '1 2 3 4', -195.95, 68, s),
  hall('048', 'KEY', 'Francis Scott Key Hall', 'G 1 2 3', -72.1, 75, s),
  hall('047', 'WDS', 'Woods Hall', 'G M 1 2', 36.9, 73, s),
  hall('046', 'MMH', 'Marie Mount Hall', 'G 1 2 3', 130.36, 72, s),
  hall('042', 'TYD', 'Tydings Hall', 'G 1 2 3 4 5', -151, 114, s),
  hall('071', 'LEE', 'Lee Building', 'G 1 2 3', 242, 54, s, 'admin'),
  hall('052', 'MIT', 'Mitchell Building', 'G 1 2 3', 239, -68, n, 'admin'),
  hall('043', 'TLF', 'Taliaferro Hall', 'G 1 2 3', -71, 146, n),
  hall('044', 'SKN', 'Skinner Building', 'G 1 2 3 4', 38, 144, n, 'science'),
  hall(
    '163',
    'SSU',
    'Adele H. Stamp Student Union',
    'G 1',
    stampMain.x + 2.1 * Math.sin(stampMain.yaw),
    stampMain.z + 2.1 * Math.cos(stampMain.yaw),
    stampMain.yaw,
    'commons',
  ),
]

// Simulated normal term. Date-specific exceptions and private rooms aren't implied.
export function hours(b: CampusBuilding, date: string): [number, number] {
  const day = new Date(date + 'T12:00:00Z').getUTCDay()
  // Fall 2026 standard hours. A closing after midnight belongs to its
  // opening day. Individual shops and the Gallery keep shorter hours.
  if (b.code === 'SSU') return [day === 0 ? 11 : day === 6 ? 8 : 7, day === 5 || day === 6 ? 25.5 : 24]
  if (b.code === 'MCK')
    return day === 6 ? [10, 21] : day === 0 ? [11, 24] : day === 1 ? [8, 24] : day === 5 ? [0, 20] : [0, 24]
  if (day === 6 || day === 0) return [0, 0]
  if (b.kind === 'admin') return [8, 17]
  return [7, b.code === 'ESJ' ? 22 : 21]
}
export function isOpen(b: CampusBuilding, date: string, hour: number) {
  const [start, end] = hours(b, date)
  if (b.code === 'SSU' && hour < 1.5) return hours(b, addDay(date, -1))[1] > 24 + hour
  return hour >= start && hour < end
}
export function openingLabel(b: CampusBuilding, date: string) {
  const [start, end] = hours(b, date)
  const at = (h: number) =>
    h === 25.5 ? '1:30 am' : h === 24 ? 'midnight' : (h % 12 || 12) + (h < 12 ? ' am' : ' pm')
  return start === end ? 'Closed today' : end - start === 24 ? 'Open all day' : at(start) + ' – ' + at(end)
}
export function addDay(date: string, days = 1) {
  const d = new Date(date + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
