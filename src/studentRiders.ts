import type { Ride } from './transit'
import type { Motion, Interior } from './studentMotion'
import type { journeys } from './studentTime'

// Passengers belong to the trip, even when the origin floor is unloaded.
// Nearby students board first. A student employee can accompany a visitor
// on an errand. The ticket, appearance and recognition all remain unchanged.
type Trip = {
  pose: Motion
  slot: number
  boarded: number
  left?: number
  level?: string
  code: string
}
export function companions(clock: ReturnType<typeof journeys>) {
  const manifest = new Map<number, Trip>()
  let car: Ride | null = null
  let candidates: Motion[] = []
  let currentTime = 0
  const occupants = new Set<number>()
  function ride(next: Ride | null) {
    if (car && !next) {
      for (const i of car.passengers) {
        const p = manifest.get(i)
        if (!p) continue
        p.level = car.progress > 0.5 || car.phase === 'arrived' ? car.to : car.from
        p.left = currentTime
      }
    }
    car = next
  }
  function update(poses: Motion[], room: Interior | null, time: number) {
    currentTime = time
    occupants.clear()
    const carHere = car && car.code === room?.building.code ? car : null
    if (carHere?.progress === 1 && carHere.phase === 'waiting') {
      for (const i of carHere.passengers) {
        const p = manifest.get(i)
        if (p && p.left === undefined) {
          p.left = time
          p.level = carHere.to
        }
      }
      carHere.passengers.length = 0
    }
    if (
      room &&
      carHere &&
      carHere.progress === 0 &&
      (carHere.phase === 'opening' || carHere.phase === 'waiting' || carHere.phase === 'closing')
    ) {
      const lift = room.transitions?.find((t) => t.kind === 'lift')
      if (lift) {
        const distance = (p: Motion) => Math.hypot(p.x - lift.x, p.z - lift.z)
        candidates = poses
          .filter(
            (p) =>
              !p.seat &&
              distance(p) < 2.5 &&
              (p.person.desk === carHere.code ||
                (p.transfer === 'lift' && (!carHere.to || p.floor === carHere.to))),
          )
          .sort((a, b) => distance(a) - distance(b))
        for (const p of candidates) {
          const id = p.person.index
          if (carHere.passengers.includes(id)) continue
          if (carHere.passengers.length >= 3) {
            if (!clock.paused(p.person)) clock.pause(p.person, 9)
            continue
          }
          manifest.set(id, {
            pose: p,
            slot: carHere.passengers.length,
            boarded: time,
            code: carHere.code,
          })
          carHere.passengers.push(id)
        }
      }
    }
    for (const [id, trip] of manifest) {
      const person = trip.pose.person
      const elapsed = trip.left === undefined ? 0 : time - trip.left
      const employee = person.desk === trip.code
      const job = person.stops.find(
        (s) =>
          s.site.building?.code === trip.code &&
          s.from <= clock.localTime(person) &&
          s.to > clock.localTime(person),
      )
      if (trip.left !== undefined && (!job || (!employee && elapsed >= 3))) {
        manifest.delete(id)
        continue
      }
      const old = poses.findIndex((p) => p.person === person)
      if (old >= 0) poses.splice(old, 1)
      if (!room || room.building.code !== trip.code || (trip.level && trip.level !== room.floor))
        continue
      const lift = room.transitions?.find((t) => t.kind === 'lift')
      if (!lift) continue
      const z = room.zCore ?? lift.z,
        aisle = room.aisle ?? lift.x + 2.62
      const x0 = aisle - (trip.slot === 2 ? 1.29 : 0.58),
        z0 = z + [-0.51, 0.51, 0][trip.slot]
      let x = x0,
        depth = z0,
        gait = NaN,
        y = 0,
        yaw = -Math.PI / 2
      if (trip.left === undefined && carHere) {
        const start = trip.pose
        const u =
          carHere.phase === 'moving' || carHere.phase === 'arrived'
            ? 1
            : Math.min(1, (time - trip.boarded) / 1.55)
        x = start.x + (x0 - start.x) * u
        depth = start.z + (z0 - start.z) * u
        if (u < 1) {
          gait = 2.02 * u
          yaw = Math.PI / 2 + Math.PI * Math.max(0, u - 0.75) * 4
        }
        y = carHere.offset
        if (x >= aisle - 1.82) occupants.add(id)
      } else {
        const u = Math.min(1, elapsed / 2.35)
        x = x0 + (lift.x - x0) * u
        depth = z0 + (z - 0.91 - z0) * Math.max(0, u * 2 - 1)
        if (u < 1) gait = u * 2.91
        if (carHere && x >= aisle - 1.82) occupants.add(id)
        yaw = -Math.PI / 2 + 0.25 * Math.sin(elapsed * 0.83)
      }
      poses.push({
        ...trip.pose,
        x,
        z: depth,
        y,
        yaw,
        gait,
        activity: Number.isFinite(gait) ? 'walking' : 'waiting',
        destination: room.building.name + ' · ' + (trip.level ?? carHere?.to ?? room.floor),
      })
    }
  }
  return {
    ride,
    update,
    occupants,
    scene: () => car?.scene,
    reset() {
      car = null
      manifest.clear()
      occupants.clear()
    },
  }
}
