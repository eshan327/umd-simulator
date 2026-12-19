import { attends, fallRecess, todaysMeetings, type Meeting } from './studentCourses.ts'
import { hours, type CampusBuilding } from './campus.ts'
import { seeded } from './world.ts'
import { path, type Path, type Point, type Blocked, type walkNetwork } from './studentPaths.ts'

export type Activity =
  | 'walking'
  | 'walking together'
  | 'heading to class'
  | 'leaving class'
  | 'in class'
  | 'reading'
  | 'studying'
  | 'chatting'
  | 'playing catch'
  | 'waiting'
  | 'taking a break'
export type Seat = Point & {
  y: number
  yaw: number
  standX?: number
  standZ?: number
  room?: string
  row?: number
  bank?: number
  seat?: number
  approach?: Point[]
  aisleIndex?: number
  aisleEnd?: number
  occupied?: boolean
}
export type Threshold = Point & { code: string; floor: string; yaw: number }
export type Site = Point & {
  name: string
  building?: CampusBuilding
  beyond?: Point
  remote?: boolean
  seat?: Seat
  yaw?: number
}
export type Stop = {
  site: Site
  action: Activity
  course: string
  meeting?: Meeting
  floor: string
  seatIndex: number
  roomIndex?: number
  from: number
  to: number
  scheduled: number
  travel: Path | null
}
export type Student = {
  index: number
  id: string
  ticket: number
  desk?: string
  friend: string
  name: string
  group: number
  speed: number
  stops: Stop[]
}

const given =
  'Maya Theo Lena Jay Zoe Omar Liv Ren Tess Ravi Carmen Nico Imani Eli Noor Leo Sara Adam Elise Quinn Hana Dev Julia Zane Rin Arjun Ana Amir Talia Mateo Sasha Max Asha Dylan Camille Avery'.split(
    ' ',
  )
const family =
  'Howard Shah Kim Walker Allen Patel Torres Chang Rivera Silva Jordan James Tran Ford Okafor Lopez Santos Rahman Taylor Moore Park Adams Baker Lin'.split(
    ' ',
  )
export const studentCount = 432

// Fictional identities and a deterministic timetable. Keep appearance and
// friendships stable across dates. Named classes use public meeting times.
export function roster(): Student[] {
  const students: Student[] = []
  for (let index = 0; index < studentCount; index++) {
    const group = Math.floor(index / 3)
    const first = given[index % given.length]
    const last = family[(index * 7 + Math.floor(index / given.length)) % family.length]
    // Permute registration numbers once (137 and 423 are coprime). The
    // first nine are friends with recurring afternoon routines on the Mall.
    const ticket = ((index - 9) * 137 + 11) % 423
    students.push({
      index,
      ticket: index < 9 ? 108 + index : ticket < 108 ? ticket : ticket + 9,
      group,
      id: 'terp-' + String(index + 1).padStart(3, '0'),
      name: first + ' ' + last,
      friend: given[(group * 3 + ((index + 1) % 3)) % given.length],
      speed: 1.22 + 0.29 * seeded(1 + group * 1973)(),
      stops: [],
    })
  }
  return students
}

function off(name: string, x: number, z: number): Site {
  return { name, x, z, remote: true }
}
function lawn(name: string, x: number, z: number, yaw: number): Site {
  return { name, x, z, yaw }
}
const homes = [
  off('South Campus Commons', -198, 198),
  off('Denton Hall', -50, -218),
  off('Prince Frederick Hall', 78, 198),
  off('Cambridge Hall', 98, -218),
]
const stamp = off('Stamp Student Union', -185, -198)
const science = off('Iribe Center', 131, -212)
const southDining = off('South Campus Dining Hall', -182, 198)
const beyond = [stamp, science, southDining]
const restSites = [
  lawn('South lawn', 48.6, 8.28, 2.97),
  lawn('South lawn', 48.14, 6.11, 0.53),
  lawn('West lawn', -110, 24, 0.49),
  lawn('Library lawn', -145, -33, 1.4),
  lawn('Library lawn', -143, -33, -1.62),
  lawn('East lawn', 119, 23, 1.07),
  lawn('North lawn', 6, -21, Math.PI / 2),
  lawn('North lawn', 18, -21, -Math.PI / 2),
]

// Small study spots surveyed clear of the paved network, roots and fixtures.
// Rotate breaks through several parts of the Mall.
const quietSpots = [
  lawn('North lawn', 17, -11, 0.58),
  lawn('Library lawn', -190, 11.5, 1.26),
  lawn('West lawn', -56, 19, 2.72),
  lawn('East lawn', 147, -14, -0.72),
  lawn('West lawn', -90, 6, 1.99),
  lawn('North lawn', 49, -14, -0.36),
  lawn('West lawn', -120, -6, 0.83),
  lawn('South lawn', 7, 8, 2.12),
  lawn('East lawn', 122, 4, -1.96),
  lawn('Library lawn', -161, 8, -1.28),
  lawn('South lawn', 31, 9, -2.87),
  lawn('South lawn', 67, 6, -2.51),
  lawn('North lawn', 77.6, -15.6, -0.8),
  lawn('East lawn', 167, -19.4, -1.06),
  lawn('West lawn', -27.6, 12, 2.77),
  lawn('Library lawn', -177.4, -4.8, 1.21),
]

type Link = ReturnType<typeof walkNetwork>
export function schoolDay(
  buildings: CampusBuilding[],
  rim: Seat | undefined,
  route: Link,
  blocked: Blocked = () => false,
  doors: Threshold[] = [],
) {
  const halls: Site[] = buildings.map((building) => ({
    building,
    name: building.name,
    x: building.x,
    z: building.z,
  }))
  const library = halls.find((s) => s.building?.code === 'MCK') ?? halls[0]
  const buildingsByCode = new Map(halls.map((s) => [s.building!.code, s]))
  const study = halls.filter((s) => s !== library && s.building?.kind !== 'admin')
  const service = halls.filter((s) => s.building?.kind === 'admin')
  const firstEmployee = 333
  const firstVisitor = firstEmployee + halls.length
  const period = studentCount - firstVisitor
  const lawnStops = restSites.slice()
  if (rim)
    lawnStops.push({
      name: 'ODK Fountain',
      x: rim.x + Math.sin(rim.yaw) * 1.12,
      z: rim.z + Math.cos(rim.yaw) * 1.12,
      seat: rim,
    })
  // Use the actual entry plane when available. Walking routes join it
  // from the last clear sample on the survey, in both directions.
  for (const site of halls) {
    const b = site.building!
    const door = doors.find((d) => d.code === b.code && d.floor === b.entryFloor)
    if (door) {
      site.beyond = { x: door.x, z: door.z }
      continue
    }
    for (let d = 0.15; d < 5.1; d += 0.15) {
      const x = b.x - Math.sin(b.yaw) * d,
        z = b.z - Math.cos(b.yaw) * d
      if (blocked(x, z, 0.16)) break
      site.beyond = { x, z }
    }
  }
  const links = new Map<Site, Map<Site, Path | null>>()
  function travel(a: Site, b: Site) {
    if (a === b || (a.remote && b.remote && Math.hypot(a.x - b.x, a.z - b.z) < 275)) return null
    const cached = links.get(a)?.get(b)
    if (cached !== undefined) return cached
    const connection = route(a, b)
    const points = connection?.points.slice() ?? []
    if (connection) {
      if (a.beyond) points.unshift(a.beyond)
      if (b.beyond) points.push(b.beyond)
    }
    const result = connection ? path(points) : null
    if (!links.has(a)) links.set(a, new Map())
    links.get(a)!.set(b, result)
    return result
  }

  // Students without a scheduled class sometimes take the waterside path
  // between east and west campus. Keep this optional route separate from
  // shortest-path class commutes. Both halves use normal collision checks.
  const south = { name: 'Fountain walk', x: 37.565, z: 0.426 }
  const north = { name: 'Fountain walk', x: 37.163, z: -6.668 }
  const walks = new Map<Site, Map<Site, Path>>()
  function mallWalk(a: Site, b: Site) {
    const direct = travel(a, b)
    if (!direct || Math.min(a.x, b.x) > 18 || Math.max(a.x, b.x) < 56) return direct
    const cached = walks.get(a)?.get(b)
    if (cached) return cached
    const across = a.z + b.z > 0 ? south : north
    const first = travel(a, across),
      last = travel(across, b)
    if (!first || !last || first.length + last.length > direct.length + 105) return direct
    const trip = path([...first.points, ...last.points.slice(1)])
    if (!walks.has(a)) walks.set(a, new Map())
    walks.get(a)!.set(b, trip)
    return trip
  }

  return (people: Student[], date: string, fair: boolean) => {
    const weekday = new Date(date + 'T12:00Z').getUTCDay()
    const week = weekday > 0 && weekday < 6 && !fallRecess(date)
    const mw = weekday === 1 || weekday === 3
    const schedule = todaysMeetings(date)
    const daySeed = Math.floor(Date.parse(date + 'T12:00Z') / 86400000) || 0
    const registered = new Map<number, Meeting>()
    for (const m of schedule)
      for (let j = m.first; j < m.first + m.count; j++) if (attends(m, j, daySeed)) registered.set(j, m)
    // Meter the surge from the lecture hall. Each departure reserves a
    // threshold slot, allowing the queues to disperse over several minutes.
    const wave = new Map<number, number>()
    for (const [ticket, m] of registered)
      if (m.course === 'GVPT170' && !m.discussion) wave.set(ticket, wave.size)
    const visits = new Map<string, Stop[]>()
    for (const person of people) {
      const { index: i, group, stops, speed } = person
      person.desk = undefined
      const rand = seeded(i * 3431 + daySeed)
      stops.length = 0
      const home = homes[(group + (i % 3)) % homes.length]
      const classAt = (k: number) =>
        study[(group * 7 + (mw || weekday === 5 ? 0 : 5) + k) % study.length] ?? library
      const lesson = registered.get(person.ticket)
      const assignment = halls[person.ticket - firstEmployee]
      const commute = week && !lesson && i >= 108 && !assignment ? mallWalk : travel
      const place = wave.get(person.ticket)
      const appointment = (hour: number, site: Site, action: Activity, meeting?: Meeting) => {
        if (site.building) {
          const [open, close] = hours(site.building, date)
          if (hour < open || hour >= close - 0.4) {
            site = stamp
            action = 'taking a break'
            meeting = undefined
          }
        }
        const levels = site.building?.floors.filter((f) => f !== 'Loft') ?? []
        const floor =
          (site.building && site.building.code === person.desk ? site.building.entryFloor : undefined) ??
          meeting?.floor ??
          levels[(group + Math.floor(hour) + weekday) % Math.max(1, levels.length)]
        if (stops.length && stops[stops.length - 1].site === site) return
        const visit: Stop = {
          site,
          action,
          meeting,
          course: meeting?.course ?? '',
          floor: floor ?? '',
          from: hour * 3600,
          to: 86400,
          seatIndex: 0,
          scheduled: hour * 3600,
          travel: null,
        }
        const prev = stops[stops.length - 1]
        if (prev) {
          prev.travel = commute(prev.site, site)
          const seconds = (prev.travel?.length ?? 0) / speed
          // Leave class as a wave. For an upcoming meeting, work backwards
          // from its time, allowing a few minutes for the indoor walk.
          const ends = prev.meeting ? prev.meeting.end * 60 : prev.scheduled + 50 * 60
          const slot = prev.meeting && place !== undefined ? 84 + place * 0.94 : 75 + rand() * 80
          const earliest = prev.action === 'in class' ? Math.max(prev.from + 30, ends + slot) : prev.from + 45
          const lead =
            action !== 'in class'
              ? 0
              : meeting && place !== undefined
                ? rand() < 0.055
                  ? -15 - rand() * 90
                  : 115 + rand() * 520
                : 105 + rand() * 210
          let departure =
            prev.action === 'in class' ? earliest : Math.max(earliest, visit.from - seconds - lead)
          if (prev.site.building) {
            const [, closing] = hours(prev.site.building, date)
            departure = Math.max(prev.from + 35, Math.min(departure, closing * 3600 - 85 - (i % 38)))
          }
          prev.to = departure
          visit.from = departure + seconds
        }
        if (site.building) {
          const key = site.building.id + '/' + visit.floor
          if (!visits.has(key)) visits.set(key, [])
          visits.get(key)!.push(visit)
        }
        stops.push(visit)
      }
      appointment(0, home, 'taking a break')
      const jitter = (i % 3) * 0.00011
      const slot = (group % 6) / 6
      const work = week && group % 8 !== 7
      const core = group % 4
      // One student employee per building on weekdays. Most stay near the
      // lobby between errands. They have a home trip and lunch like peers.
      if (assignment && week) {
        person.desk = assignment.building!.code
        appointment(8.2 + rand() * 0.5, assignment, 'waiting')
        appointment(11.55 + rand() * 0.6, stamp, 'taking a break')
        appointment(12.69 + rand() * 0.18, assignment, 'waiting')
        appointment(17.55 + rand() * 0.4, home, 'taking a break')
        continue
      }
      // Some students keep unsynchronised hours for projects, work shifts,
      // visits to a service desk, and late library sessions.
      if (!lesson && i >= 108) {
        const offset = (((i * 17 + weekday * 7) % 36) + 0.7 * rand()) / 36
        const lunch = beyond[i % 3]
        const office = service[i % service.length] ?? library
        if (week && fair && person.ticket >= firstVisitor) {
          // These tickets follow no scheduled course or work shift. Keep
          // home, study, lunch, errands and the evening library visit, with
          // staggering outdoor breaks throughout the day.
          const firstBreak = 9 * 60 + 46
          const phase = (person.ticket - firstVisitor + daySeed * 19) % period
          const east = buildingsByCode.get(i % 2 === 0 ? 'MMH' : 'SYM') ?? classAt(3)
          const west = i % 2 === 0 ? library : classAt(2)
          const jobs = i % 5 === 0 ? office : i % 3 ? library : east
          const lunchSite = i % 2 === 0 ? stamp : southDining
          appointment(8.18 + phase / 60, west, 'studying')
          const visit = (part: number, site: Site, action: Activity) => {
            // Sixteen minutes between bookings, including when one set
            // of visits rolls into the next. The order remains stable
            // after roster shuffles. Allow for walking at individual pace.
            const slot = phase + part * period
            const place = quietSpots[slot % quietSpots.length]
            const start = (firstBreak + slot + 0.55 * rand()) * 60
            const length = (part === 1 ? 11 : 7) * 60 + rand() * 180
            const trip = commute(place, site)
            if (trip && commute(stops.at(-1)!.site, place)) {
              appointment(start / 3600, place, part === 1 ? 'taking a break' : 'reading')
              appointment((start + length + trip.length / speed) / 3600, site, action)
            } else appointment(start / 3600, site, action)
          }
          visit(0, east, 'studying')
          visit(1, lunchSite, 'taking a break')
          if (i % 3)
            appointment(
              (firstBreak + phase + period + 48 + rand() * 11) / 60,
              buildingsByCode.get('ESJ') ?? library,
              'reading',
            )
          visit(2, jobs, jobs === office ? 'waiting' : 'studying')
          visit(3, i % 3 ? east : library, 'reading')
          appointment(16.45 + offset * 1.84, stamp, 'taking a break')
        } else if (week) {
          appointment(8 + offset * 1.73, i % 2 === 0 ? library : classAt(3), 'studying')
          appointment(
            9.8 + offset * 1.58,
            i % 4 === 0 ? office : classAt(2),
            i % 4 === 0 ? 'waiting' : 'reading',
          )
          appointment(11.3 + offset * 1.63, lunch, 'taking a break')
          appointment(
            12.96 + offset * 1.69,
            i % 5 === 0 ? office : classAt(4),
            i % 5 === 0 ? 'waiting' : 'studying',
          )
          appointment(14.64 + offset * 1.68, i % 3 === 0 ? classAt(6) : library, 'reading')
          appointment(16.45 + offset * 1.84, stamp, 'taking a break')
        } else {
          appointment(11 + offset * 2.1, library, 'reading')
          appointment(13.26 + offset * 1.72, lunch, 'taking a break')
          appointment(15.2 + offset * 2.2, library, 'studying')
          appointment(17.45 + offset * 1.18, stamp, 'taking a break')
        }
        if (i % 2 === 1) appointment(18.8 + offset * 1.3, library, 'studying')
        appointment(20.4 + offset * 3.45, home, 'taking a break')
        continue
      }
      // Every featured student gets one public meeting on this day. Build
      // lunch and study around that time, keeping the same friends and homes.
      if (lesson) {
        const site = buildingsByCode.get(lesson.building)!
        if (lesson.start >= 660)
          appointment(
            8.65 + slot * 1.44 + jitter,
            place !== undefined && i % 3 ? classAt(3) : library,
            'studying',
          )
        if (lesson.start >= 750)
          appointment(
            11.4 + slot * 0.41 + jitter,
            core === 1 ? stamp : core === 2 ? southDining : library,
            core === 1 || core === 2 ? 'taking a break' : 'reading',
          )
        if (lesson.start >= 1020) appointment(14.85 + slot + jitter, stamp, 'taking a break')
        appointment(lesson.start / 60, site, 'in class', lesson)
        if (lesson.end <= 735)
          appointment(
            11.71 + slot * 0.37 + jitter,
            core === 2 ? stamp : library,
            core === 2 ? 'taking a break' : 'reading',
          )
        if (lesson.end >= 870) {
          const later = lesson.end >= 1080
          appointment(
            later ? 19.57 : 15.6,
            core % 2 ? stamp : library,
            core % 2 ? 'taking a break' : 'studying',
          )
          appointment((later ? 20.1 : 17.3) + slot * 1.45 + jitter, home, 'taking a break')
          continue
        }
      } else if (work) {
        const first = 8 + (group % 3) + slot * 0.22
        appointment(first, classAt(0), 'in class')
        if (group % 3 !== 2)
          appointment(10.5 + slot * 0.2 + jitter, group % 2 ? library : classAt(3), 'studying')
        appointment(
          11.48 + slot * 0.2 + jitter,
          core === 1 ? stamp : core === 2 ? southDining : library,
          core >= 1 && core <= 2 ? 'taking a break' : 'reading',
        )
      } else {
        appointment(
          10.4 + slot * 1.35 + jitter,
          core === 1 ? library : stamp,
          core === 1 ? 'studying' : 'taking a break',
        )
      }
      if (!lesson) {
        if (work) appointment(12 + core * 0.5, group % 5 === 4 ? science : classAt(1), 'in class')
        else
          appointment(
            12.44 + slot * 1.65,
            core % 2 ? stamp : library,
            core % 2 ? 'taking a break' : 'reading',
          )
      }
      const activeAtThree = group % 3 === 0
      if (i < lawnStops.length && fair) {
        const action: Activity =
          i === 6 || i === 7 ? 'playing catch' : i === 0 || i === 1 || i === 4 ? 'chatting' : 'reading'
        appointment(14.77 + i * 0.006, lawnStops[i], action)
      } else if (work && activeAtThree) {
        appointment(15, classAt(2), 'in class')
      } else {
        appointment(
          14.18 + slot * 0.46 + jitter,
          core === 2 ? stamp : core === 3 ? home : classAt(2),
          core === 3 ? 'taking a break' : 'studying',
        )
        appointment(
          15.04 + (group % 11) * 0.048 + jitter,
          core === 2 ? library : classAt(4),
          group % 2 ? 'studying' : 'chatting',
        )
      }
      appointment(16.6 + slot * 0.8 + jitter, beyond[group % 3], 'taking a break')
      if (i % 4 === 0) appointment(18.7 + slot * 0.5, library, 'studying')
      else if (work && group % 5 === 1) appointment(18.1, classAt(5), 'in class')
      appointment(20.3 + slot * 1.9 + jitter, home, 'taking a break')
    }
    // Reuse each desk only after its previous occupant has departed.
    for (const list of visits.values()) {
      list.sort((a, b) => a.from - b.from || a.to - b.to)
      const until: number[] = []
      const spaces = new Map<string, number[]>()
      for (const stop of list) {
        const free = until.findIndex((t) => t <= stop.from)
        const index = free < 0 ? until.length : free
        stop.seatIndex = index
        until[index] = stop.to
        const room = stop.meeting?.room ?? 'general'
        const occupied = spaces.get(room) ?? []
        const next = occupied.findIndex((t) => t <= stop.from)
        stop.roomIndex = next < 0 ? occupied.length : next
        occupied[stop.roomIndex] = stop.to
        spaces.set(room, occupied)
      }
    }
  }
}
