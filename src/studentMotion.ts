import type * as THREE from 'three'
import type { CampusBuilding } from './campus'
import { type Activity, type Seat, type Stop, type Student } from './studentLife.ts'
import { distance, path, sample, type Blocked, type Path, type Point } from './studentPaths.ts'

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
function floorRoutes(room: Interior) {
  const lanes = room.lanes.filter((line) => line.length > 1)
  const door = lanes[0][0]
  const lift = room.transitions?.find((p) => p.kind === 'lift') ?? lanes[0].at(-1)!
  const origin = room.floor === room.building.entryFloor ? door : lift
  const blocked = room.blocked
  const nodes: Point[] = [origin],
    parent = [-1]
  const stride = 0.375,
    seen = new Set<number>([0])
  if (blocked) {
    for (let i = 0; i < nodes.length && nodes.length < 18000; i++) {
      const p = nodes[i]
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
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
  return (slot: number, seat?: Seat) => {
    const hall = path(lanes[Math.abs(slot) % lanes.length])
    const target =
      slot < 0
        ? lift
        : seat
          ? {
              x: seat.standX ?? seat.x + 0.55 * Math.sin(seat.yaw),
              z: seat.standZ ?? seat.z + 0.55 * Math.cos(seat.yaw),
            }
          : sample(hall, hall.length * (0.28 + (0.69 * ((slot * 17) % 29)) / 29))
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
    const pts = [origin]
    for (let i = 0; i < trail.length - 1;) {
      let j = Math.min(i + 22, trail.length - 1)
      while (j > i + 1 && !clear(trail[i], trail[j])) j--
      pts.push(trail[j])
      i = j
    }
    if (clear(pts[pts.length - 1], target)) pts.push(target)
    return path(pts)
  }
}

// In rooms we can identify, place the class in its teaching space, keeping
// other visitors in the remaining wings. Seat pairs share an aisle or desk.
function classSeats(room: Interior) {
  const floor = room.building.code + '/' + room.floor
  const target =
    floor === 'TYD/G' || floor === 'KEY/G' ? 'Lecture hall' : floor === 'ESJ/B' ? 'B0322' : null
  const main: number[] = [],
    remaining: number[] = []
  if (target && room.zone)
    room.seats.forEach((s, i) => {
      if (room.zone!(s.x, s.z) === target) main.push(i)
      else remaining.push(i)
    })
  if (!main.length) return (stop: Stop) => stop.seatIndex
  // Keep the room's interleaved ordering of usable aisle seats.
  const all = main.concat(remaining)
  return (stop: Stop) => {
    const idx = stop.seatIndex
    if (main.length >= 24 && remaining.length >= 12) {
      // Distinct pools prevent a group from displacing an unrelated visitor.
      const classMeeting = stop.meeting && !stop.meeting.discussion
      return (classMeeting ? main : remaining)[idx] ?? room.seats.length + idx
    }
    return all[idx] ?? idx
  }
}

export function positions(blocked: Blocked) {
  let lastRoom: Interior | null = null
  let nav: ReturnType<typeof floorRoutes>, seatNumber: ReturnType<typeof classSeats>
  const paths = new Map<number, Path>()
  function indoor(
    person: Student,
    room: Interior,
    stop: Stop,
    now: number,
    elapsed: number,
    remaining: number,
  ): Motion | undefined {
    const b = room.building
    if (b.id !== stop.site.building?.id || !room.lanes.some((l) => l.length > 1)) return
    if (lastRoom !== room) {
      paths.clear()
      lastRoom = room
      nav = floorRoutes(room)
      seatNumber = classSeats(room)
    }
    const transfer = stop.floor !== b.entryFloor
    const changing = transfer && room.floor === b.entryFloor
    if (room.floor !== stop.floor && !changing) return
    const index = seatNumber(stop)
    const seat = changing ? undefined : room.seats[index]
    const key = changing ? -1 : index
    let route = paths.get(key)
    if (!route) {
      route = nav(key, seat)
      paths.set(key, route)
    }
    const speed = Math.min(1.33, person.speed)
    const time = Math.min(elapsed, remaining)
    if (transfer && !changing && time < 23) return
    const meters = (time - (transfer && !changing ? 23 : 0)) * speed
    const sign = elapsed < remaining ? 1 : -1
    const title = stop.site.name
    if (changing && meters >= Math.min(23 * speed, route.length)) return
    if (meters < route.length) {
      const dest = sign === 1 ? title + ' · ' + stop.floor : title + ' exit'
      const pos = stepOn(person, route, Math.max(0, meters), sign, 'walking', dest, stop.course)
      const lane = 0.19 * Math.min(1, Math.max(0, route.length - meters - 1.5))
      const x = pos.x - Math.cos(pos.yaw) * lane,
        z = pos.z + Math.sin(pos.yaw) * lane
      if (!room.blocked?.(x, z, 0.21)) {
        pos.x = x
        pos.z = z
      }
      return pos
    }
    const p = sample(route, route.length)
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
        destination: ended
          ? (person.stops[person.stops.indexOf(stop) + 1]?.site.name ?? title)
          : title,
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
      if (room) return indoor(person, room, stop, now, elapsed, remaining)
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
      next.action === 'in class'
        ? 'heading to class'
        : action === 'in class'
          ? 'leaving class'
          : 'walking'
    const pos = stepOn(person, route, d, 1, activity, next.site.name, next.course || course)
    // Keep to one side of the path except as a walker reaches the doorway.
    const offset =
      (0.28 + 0.11 * (person.index % 3)) * Math.min(1, d * 0.53, (route.length - d) * 0.53)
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
  ) => {
    const result: Motion[] = []
    for (const person of people) {
      const p = locate(person, now, room)
      if (!p) continue
      if (playerSeat && p.seat && distance(p.seat, playerSeat) < 0.42) {
        p.seat = undefined
        p.x = playerSeat.standX ?? p.x + Math.sin(playerSeat.yaw) * 0.74
        p.z = playerSeat.standZ ?? p.z + Math.cos(playerSeat.yaw) * 0.74
        p.activity = 'waiting'
      }
      if (Number.isFinite(p.gait)) {
        // Walk around a visitor and separate people sharing a sidewalk.
        for (let j = -1; j < result.length; j++) {
          const peer = j < 0 ? null : result[j]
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
            if (room ? Math.abs(m) > 0.29 || room.blocked?.(x, z, 0.21) : blocked(x, z, 0.235))
              continue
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
