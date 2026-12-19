import { meetings } from './studentCourses.ts'
import type * as THREE from 'three'
import type { CampusBuilding } from './campus'
import { type Activity, type Seat, type Stop, type Student } from './studentLife.ts'
import { distance, path, sample, type Blocked, type Path, type Point } from './studentPaths.ts'
import { stepFlight } from './studentStairs.ts'

export type Interior = {
  scene: THREE.Scene
  building: CampusBuilding
  floor: string
  lanes: Point[][]
  surface: (x: number, z: number) => number
  seats: Seat[]
  blocked?: Blocked
  zone?: (x: number, z: number) => string
  transitions?: (Point & { kind: string })[]
  aisle?: number
  zCore?: number
  bridge?: number
  depth?: number
  ceiling?: number
}
export type Motion = Point & {
  yaw: number
  gait: number
  activity: Activity
  destination: string
  person: Student
  course: string
  seat?: Seat
  lawn?: boolean
  seated?: number
  y?: number
  inRow?: boolean
  inStairs?: boolean
  transfer?: 'stairs' | 'lift'
  floor?: string
}

function stepOn(
  person: Student,
  route: Path,
  d: number,
  sign: number,
  activity: Activity,
  destination: string,
  course: string,
): Motion {
  const p = sample(route, d),
    a = sample(route, d - 0.29),
    b = sample(route, d + 0.29)
  return {
    person,
    ...p,
    gait: d * sign,
    yaw: Math.atan2(sign * (b.x - a.x), sign * (b.z - a.z)),
    activity,
    destination,
    course,
  }
}

// The same transition in reverse lifts a student from the chair before
// their walk back to the door. It is sampled from campus time like walking.
function sitDown(p: Motion, stand: Point, seconds: number) {
  if (!p.seat && !p.lawn) return p
  const u = Math.min(1, Math.max(0, seconds / (p.lawn ? 1.56 : 1.07)))
  p.seated = u * u * (3 - 2 * u)
  p.x = stand.x + (p.x - stand.x) * p.seated
  p.z = stand.z + (p.z - stand.z) * p.seated
  return p
}

// Flood the walkable part of this floor once. Every trip starts at the
// front door or lift, so desks share a single tree even during class change.
function floorRoutes(room: Interior, originType: 'door' | 'stairs' | 'lift') {
  const lanes = room.lanes.filter((line) => line.length > 1)
  const door = room.transitions?.find((t) => t.kind === 'exit') ?? lanes[0][0]
  const lift = room.transitions?.find((p) => p.kind === 'lift') ?? lanes[0].at(-1)!
  const stairs = room.transitions?.find((p) => p.kind === 'stairs') ?? lift
  const origin = originType === 'door' ? door : originType === 'stairs' ? stairs : lift
  const blocked = room.blocked
  const nodes: Point[] = [origin],
    parent = [-1]
  const stride = 0.36,
    seen = new Set<number>([0])
  if (blocked) {
    const neighbors = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]
    for (let i = 0; i < nodes.length && nodes.length < 18000; i++) {
      const p = nodes[i]
      for (const [dx, dz] of neighbors) {
        const x = p.x + dx * stride,
          z = p.z + dz * stride
        const key = Math.round((x - origin.x) / stride) + Math.round((z - origin.z) / stride) * 1024
        if (seen.has(key)) continue
        seen.add(key)
        if (blocked(x, z, 0.23)) continue
        nodes.push({ x, z })
        parent.push(i)
      }
    }
  }
  function clear(a: Point, b: Point) {
    if (!blocked) return true
    const n = Math.ceil(distance(a, b) / 0.105)
    for (let j = 1; j < n; j++) {
      const u = j / n
      if (blocked(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, 0.23)) return false
    }
    return true
  }
  // Seats sharing an aisle entrance have an identical route up to that
  // entrance. Avoid scanning the entire navigation grid for each classmate.
  const approaches = new Map<string, Point[]>()
  const halls = lanes.map(path)
  return (slot: number, seat?: Seat) => {
    const hall = halls[Math.abs(slot) % halls.length]
    const target: Point =
      slot < 0
        ? slot === -2
          ? stairs
          : lift
        : seat
          ? (seat.approach?.[0] ?? {
              x: seat.standX ?? seat.x + 0.55 * Math.sin(seat.yaw),
              z: seat.standZ ?? seat.z + 0.55 * Math.cos(seat.yaw),
            })
          : sample(hall, hall.length * (0.28 + (0.69 * ((slot * 17) % 29)) / 29))
    const shared = seat?.approach ? target.x + '/' + target.z : ''
    const prefix = shared && approaches.get(shared)
    if (prefix) return path(prefix.concat(seat!.approach!.slice(1)))
    let closest = 0,
      best = Infinity
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i],
        d = (p.x - target.x) ** 2 + (p.z - target.z) ** 2
      if (d < best) {
        best = d
        closest = i
      }
    }
    const trail: Point[] = []
    for (let j = closest; j >= 0; j = parent[j]) trail.push(nodes[j])
    trail.reverse()
    const pts: Point[] = [origin]
    if (
      originType === 'door' &&
      room.bridge !== undefined &&
      room.bridge > origin.z &&
      distance(door, { x: 0, z: room.bridge }) < 1.6
    )
      pts.unshift({ x: 0, z: room.bridge })
    for (let i = 0; i < trail.length - 1;) {
      let j = Math.min(i + 22, trail.length - 1)
      while (j > i + 1 && !clear(trail[i], trail[j])) j--
      pts.push(trail[j])
      i = j
    }
    if (clear(pts[pts.length - 1], target)) pts.push(target)
    // Route staff to the same spot by the lift on arrival and departure.
    if (slot === -3 && pts.at(-1) === lift) {
      const station = { x: lift.x, z: lift.z - 0.89 }
      if (!blocked?.(station.x, station.z, 0.25) && clear(lift, station)) pts.push(station)
    }
    if (seat?.approach) {
      approaches.set(shared, pts)
      return path(pts.concat(seat.approach.slice(1)))
    }
    return path(pts)
  }
}

// In rooms we can identify, place the class in its teaching space, keeping
// other visitors in the remaining wings. Seat pairs share an aisle or desk.
function classSeats(room: Interior) {
  // Each named course has its own desk pool. Keep lecture sections together
  // while allowing separate simultaneous Friday meetings on the same floor.
  const scheduled = new Set(
    meetings.filter((m) => m.building === room.building.code && m.floor === room.floor).map((m) => m.room),
  )
  const pools = new Map<string, number[]>()
  const remaining: number[] = []
  room.seats.forEach((s, i) => {
    const id = s.room ?? room.zone?.(s.x, s.z)
    if (id && scheduled.has(id)) {
      if (!pools.has(id)) pools.set(id, [])
      pools.get(id)!.push(i)
    } else remaining.push(i)
  })
  if (!pools.size) return (stop: Stop) => stop.seatIndex
  const lecture = room.building.code === 'TYD' ? pools.get('0130') : undefined
  if (lecture) {
    const rank = (i: number) => {
      const s = room.seats[i]
      return ((s.row ?? 0) * 73 + (s.bank ?? 0) * 307 + (s.seat ?? 0) * 157) % 509
    }
    lecture.sort((a, b) => rank(a) - rank(b))
  }
  return (stop: Stop) => {
    const pool = (stop.meeting && pools.get(stop.meeting.room)) || remaining
    const idx = stop.roomIndex ?? stop.seatIndex
    return pool[idx] ?? room.seats.length + idx
  }
}

export function positions(blocked: Blocked) {
  type Routes = {
    seats: ReturnType<typeof classSeats>
    paths: Map<number, Path>
    nav: Map<string, ReturnType<typeof floorRoutes>>
  }
  const routeCache = new WeakMap<Interior, Routes>()
  function indoor(
    person: Student,
    room: Interior,
    stop: Stop,
    next: Stop | undefined,
    now: number,
    elapsed: number,
    remaining: number,
  ): Motion | undefined {
    const b = room.building
    if (b.id !== stop.site.building?.id) return
    let routes = routeCache.get(room)
    if (!routes) {
      if (!room.lanes.some((l) => l.length > 1)) return
      routes = { seats: classSeats(room), paths: new Map(), nav: new Map() }
      routeCache.set(room, routes)
    }
    const transfer = stop.floor !== b.entryFloor
    const changing = transfer && room.floor === b.entryFloor
    const sign = elapsed < remaining ? 1 : -1
    const time = Math.min(elapsed, remaining)
    const floors = Math.abs(b.floors.indexOf(stop.floor) - b.floors.indexOf(b.entryFloor))
    const stairs =
      floors <= 2 && (person.ticket % 7 !== 0 || (stop.course === 'GVPT170' && person.ticket % 3 !== 0))
    const approach = 4.5
    const wait = stairs ? 0 : 2 + ((person.ticket * 13) % 9)
    const pace = stop.meeting ? 12.1 : 11.8 + (person.ticket % 7) * 0.12
    const crossing = stairs ? pace * floors : 5.5 + 3.1 * floors
    const trip = transfer ? approach + wait + crossing : 0
    if (
      transfer &&
      stairs &&
      time >= approach &&
      time < trip &&
      room.aisle !== undefined &&
      room.floor !== 'Loft'
    )
      return stepFlight(person, room, stop, (time - approach) / pace, sign)
    if (room.floor !== stop.floor && !changing) return
    if ((changing && time >= approach + wait) || (transfer && !changing && time < trip)) return
    const mode = stairs ? 'stairs' : 'lift'
    const origin = changing || !transfer ? 'door' : mode
    const desk = person.desk === b.code
    const index = routes.seats(stop)
    const seat = changing || desk ? undefined : room.seats[index]
    const title = stop.site.name
    // Directly sample long stationary visits. Compute navigation only when
    // walking, so arriving midway through a lecture avoids 180 route builds.
    if (seat && time - trip > 110) {
      const leaving = stop.meeting && now >= stop.meeting.end * 60
      const activity = leaving
        ? 'leaving class'
        : stop.action === 'in class' && now < stop.scheduled
          ? 'waiting'
          : stop.action
      const destination = leaving ? (next?.site.name ?? title) : title
      return {
        person,
        x: seat.x,
        z: seat.z,
        yaw: seat.yaw + Math.PI,
        seat,
        seated: 1,
        activity,
        destination,
        course: stop.course,
        gait: NaN,
      }
    }
    const key = desk ? -3 : changing ? (stairs ? -2 : -1) : index
    const address = 2 * key + Number(stairs)
    let route = routes.paths.get(address)
    if (!route) {
      let nav = routes.nav.get(origin)
      if (!nav) {
        nav = floorRoutes(room, origin)
        routes.nav.set(origin, nav)
      }
      route = nav(key, seat)
      routes.paths.set(address, route)
    }
    const speed = Math.min(1.33, person.speed)
    const meters = changing ? Math.min(1, time / approach) * route.length : (time - trip) * speed
    if (changing && time >= approach) {
      const p = sample(route, route.length)
      return {
        person,
        ...p,
        yaw: Math.PI / 2,
        gait: NaN,
        activity: 'waiting',
        destination: title,
        course: stop.course,
        transfer: mode,
        floor: stop.floor,
      }
    }
    if (meters < route.length) {
      const dest = sign === 1 ? title + ' · ' + stop.floor : (next?.site.name ?? title + ' exit')
      const action = !stop.meeting ? 'walking' : sign === 1 ? 'heading to class' : 'leaving class'
      const pos = stepOn(person, route, Math.max(0, meters), sign, action, dest, stop.course)
      if (transfer) {
        pos.transfer = mode
        pos.floor = stop.floor
      }
      if (
        seat?.approach &&
        route.length - meters <= distance(seat.approach[0], seat.approach.at(-1)!) + 0.06
      ) {
        pos.inRow = true
        return pos
      }
      // The floor collision model ends just short of the actual sill.
      // Ease into a lane after crossing it to avoid a sudden sideways jump.
      const entry = origin === 'door' ? Math.max(0, meters - 0.48) : meters
      const lane = 0.19 * Math.min(1, Math.max(0, route.length - meters - 1.5), entry)
      const x = pos.x - Math.cos(pos.yaw) * lane,
        z = pos.z + Math.sin(pos.yaw) * lane
      if (!room.blocked?.(x, z, 0.21)) {
        pos.x = x
        pos.z = z
      }
      return pos
    }
    const p = sample(route, route.length)
    if (desk) {
      // Stay within calling distance of the lift, occasionally step toward
      // the corridor to look for arrivals, then return to the same station.
      // Derive the whole trip from campus time, even through a distant door.
      const period = 31 + (person.index % 11) * 1.37
      const visit = elapsed - route.length / speed - 8 - (person.ticket % 7)
      const phase = visit % period
      const turn = 1.24
      const back = 6.3 + (person.index % 5)
      const end = back + turn
      let x = p.x,
        gait = NaN
      let yaw = -1.55 + 0.23 * Math.sin(now * 0.44 + person.index)
      if (visit >= 0 && phase <= end && remaining - route.length / speed >= end - phase) {
        let clear = true
        for (let k = 1; k <= 7; k++)
          if (room.blocked?.(p.x - k * 0.19, p.z, 0.29)) {
            clear = false
            break
          }
        if (clear) {
          const progress = Math.min(phase, turn, end - phase) / turn
          x -= 1.33 * progress
          if (phase < turn || phase > back) gait = 1.33 * (phase < turn ? progress : 2 - progress)
          yaw = phase < turn ? -Math.PI / 2 : phase > back ? Math.PI / 2 : -0.41 * Math.cos(phase)
        }
      }
      return {
        person,
        x,
        z: p.z,
        yaw,
        gait,
        activity: Number.isFinite(gait) ? 'walking' : 'waiting',
        destination: b.name,
        course: '',
      }
    }
    const ended = stop.meeting && now >= stop.meeting.end * 60
    const action = ended
      ? 'leaving class'
      : stop.action === 'in class' && now < stop.scheduled
        ? 'waiting'
        : stop.action
    return sitDown(
      {
        person,
        x: seat?.x ?? p.x,
        z: seat?.z ?? p.z,
        yaw: seat ? seat.yaw + Math.PI : person.index * 2.41,
        gait: NaN,
        activity: action,
        destination: ended ? (next?.site.name ?? title) : title,
        course: stop.course,
        seat,
      },
      p,
      (meters - route.length) / speed,
    )
  }

  function locate(person: Student, now: number, room: Interior | null): Motion | undefined {
    const { stops, speed } = person
    let i = stops.length - 1
    while (i >= 0 && stops[i].from > now) i--
    if (i < 0) return
    const stop = stops[i],
      { site, action, course } = stop
    if (now < stop.to) {
      const elapsed = now - stop.from,
        remaining = stop.to - now
      if (room) return indoor(person, room, stop, stops[i + 1], now, elapsed, remaining)
      if (site.building || site.remote) return
      const seat = site.seat
      return sitDown(
        {
          person,
          x: seat?.x ?? site.x,
          z: seat?.z ?? site.z,
          yaw: seat ? seat.yaw + Math.PI : (site.yaw ?? 0),
          activity: action,
          destination: site.name,
          course,
          gait: NaN,
          seat,
          lawn: !seat && action !== 'playing catch',
        },
        site,
        Math.min(elapsed, remaining),
      )
    }
    if (room || !stop.travel) return
    const next = stops[i + 1]
    const route = stop.travel
    const d = Math.max(0, Math.min(route.length, (now - stop.to) * speed))
    const activity =
      next.action === 'in class' ? 'heading to class' : action === 'in class' ? 'leaving class' : 'walking'
    const pos = stepOn(person, route, d, 1, activity, next.site.name, next.course || course)
    // A departure and the next appointment may be separated by a wait.
    // A clamped distance is no longer a valid walking cycle.
    if (d >= route.length) {
      pos.gait = NaN
      pos.activity = 'waiting'
      return pos
    }
    // Keep to one side of the path except as a walker reaches the doorway.
    const offset = (0.28 + 0.11 * (person.index % 3)) * Math.min(1, d * 0.53, (route.length - d) * 0.53)
    const x = pos.x - Math.cos(pos.yaw) * offset,
      z = pos.z + Math.sin(pos.yaw) * offset
    if (!blocked(x, z, 0.245)) {
      pos.x = x
      pos.z = z
    }
    return pos
  }

  return (
    people: Student[],
    now: number,
    room: Interior | null,
    camera: THREE.Camera,
    playerSeat: Seat | null = null,
    clock?: {
      localTime: (person: Student) => number
      paused: (person: Student) => boolean
    },
  ) => {
    const result: Motion[] = []
    for (const person of people) {
      const p = locate(person, clock?.localTime(person) ?? now, room)
      if (!p) continue
      if (clock?.paused(person)) p.gait = NaN
      if (playerSeat && p.seat && distance(p.seat, playerSeat) < 0.42) {
        p.seat = undefined
        p.x = playerSeat.standX ?? p.x + Math.sin(playerSeat.yaw) * 0.74
        p.z = playerSeat.standZ ?? p.z + Math.cos(playerSeat.yaw) * 0.74
        p.activity = 'waiting'
      }
      if (Number.isFinite(p.gait) && !p.inRow && !p.inStairs) {
        // Walk around a visitor and separate people sharing a sidewalk.
        for (let j = -1; j < result.length; j++) {
          const peer = j < 0 ? null : result[j]
          if (peer?.inStairs || peer?.inRow) continue
          const other = peer ?? camera.position
          const dx = p.x - other.x,
            dz = p.z - other.z
          if (Math.abs(dx) > 2.3 || Math.abs(dz) > 2.3) continue
          const dist = Math.hypot(dx, dz)
          if (peer && peer.person.group === person.group && dist < 2.3 && p.activity === 'walking')
            p.activity = 'walking together'
          const r = peer?.seat ? 0.8 : peer ? 0.74 : 0.89
          if (dist > r) continue
          const c = Math.cos(p.yaw),
            s = Math.sin(p.yaw)
          const side = dx * c - dz * s > 0 ? 1 : -1
          const gap = side * (r - dist)
          for (const m of [gap, -gap]) {
            const x = p.x + c * m,
              z = p.z - s * m
            if (room ? Math.abs(m) > 0.29 || room.blocked?.(x, z, 0.21) : blocked(x, z, 0.235)) continue
            p.x = x
            p.z = z
            break
          }
        }
      }
      result.push(p)
    }
    return result
  }
}
