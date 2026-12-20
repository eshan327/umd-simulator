import { galleryOpen, stampGallery, galleryHours } from './stampPlan'
import { doorIndex, floorSill } from './doorFrame'
import { guide } from './floorGuide'
import { connectorCode, districtRooms, entryFor, words, type RoomChoice } from './roomCatalog'
import { createInterior, liftBarrier } from './interiors'
import { program } from './interiorProgram'
import { climate } from './environment'
import { type CampusBuilding, buildings, isOpen, openingLabel } from './campus'
import { el, menu, notify, mapView } from './menu'
import { type Walker, clamp } from './world'
import { atDoor, toGround, lobbyRange, primeLobby } from './portals'
import { between, floorHeight, floorLayout, landing, progressAt } from './floorLevels'
import { core, liftEdge, rideEase, stairEdge, type Ride, type Level } from './transit'
import type { ExteriorDoor } from './exteriorDoors'
import { entryHardware } from './wayfinding'
type Point = { x: number; z: number }
type Door = ExteriorDoor & { building: CampusBuilding; label: string; hold: number }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const openNow = (b: CampusBuilding) => isOpen(b, climate.date, climate.hour)
const pi = Math.PI
// Take over from the static obstruction before the first contact, even at a shallow angle.
const liftLip = liftBarrier.width / 2 - liftBarrier.center + 1e-6
export function district(
  player: Walker,
  changed: (room: Level | null, walking?: boolean) => void,
  thresholds: ExteriorDoor[],
  onPin: () => void,
  prepareTravel?: (code: string, arrive: () => void, active: () => boolean) => void,
) {
  const outsideBlocked = player.blocked,
    outsideSeats = player.seats
  const key = (b: CampusBuilding, f: string) => b.code + '-' + f
  const doors = thresholds.map((t) => {
    const building = buildings.find((b) => b.code === t.code)!
    const label = t.opening
      ? building.name + ' · ' + t.opening.name
      : t.code === 'SSU'
        ? 'Stamp · ' + (t.floor === '1' ? 'Main entrance · west ramp' : 'Southeast · accessible')
        : t.floor === 'Loft'
          ? 'Academy Loft'
          : t.floor === 'G' && t.code === 'ESJ'
            ? 'Edward St. John · Ground · accessible'
            : building.name
    return Object.assign(t, { building, label, hold: 0 })
  })
  const entrances = doorIndex(doors, buildings, (b, f) => program(b, f).frame.bridge)
  const main = new Map(
    doors.filter((d) => !d.opening && d.floor === d.building.entryFloor).map((d) => [d.code, d]),
  )
  const entrance = (building: CampusBuilding, floor: string) => {
    const entry = entryFor(building, floor)
    return entry ? entrances.get(key(building, entry))?.[0] : undefined
  }
  const ordered = [
    ...buildings.map((b) => main.get(b.code)!),
    ...doors.filter((d) => d.floor !== d.building.entryFloor || d.opening),
  ]
  let current: Level | null = null,
    returnAt = ordered[0],
    portal: Door | null = null
  let approach = 0,
    autoWalk = false
  let riding: Ride | null = null,
    doorsOpen = 0,
    rideTime = 0
  let onCore: 'lift' | 'stairs' | null = null,
    flightDir = 0,
    climb = 0
  // Keep one working set for maps, doorway views and the occupied floor.
  // A floor only needs its own shaft when the player actually enters it.
  type Loaded = { room: Level; entry: Door; readonly shaft: ReturnType<typeof core>; dispose(): void }
  const cache = new Map<string, Loaded>()
  const get = (r: Level) => cache.get(key(r.building, r.floor))!
  function throughView() {
    if (!current)
      return portal && distance(player, portal) < lobbyRange
        ? cache.get(key(portal.building, portal.floor))?.room
        : undefined
    if (onCore === 'stairs') {
      const next = between(current, flightDir)
      return next && cache.get(key(current.building, next.floor))?.room
    }
    if (onCore === 'lift') return riding && cache.get(key(current.building, riding.to))?.room
    const d = connector()
    return d && cache.get(key(d.building, d.floor))?.room
  }
  function release(item: Loaded) {
    cache.delete(key(item.room.building, item.room.floor))
    item.dispose()
  }
  function make(b: CampusBuilding, f: string) {
    const id = key(b, f),
      existing = cache.get(id)
    if (existing) {
      cache.delete(id)
      cache.set(id, existing)
      return existing.room
    }
    // Evict before allocating another floor, but never dispose a scene in
    // the active view, even if the floor directory previews unrelated rooms.
    if (cache.size >= 3) {
      const pinned = throughView()
      for (const item of cache.values()) {
        if (item.room === current || item.room === pinned) continue
        release(item)
        break
      }
    }
    const room = Object.assign(createInterior(b, f), { building: b, floor: f })
    const entry = entrance(b, f)!
    const remove = entryHardware(room, entry)
    let shaft: ReturnType<typeof core> | undefined
    cache.set(id, {
      room,
      entry,
      get shaft() {
        return (shaft ??= core(room))
      },
      dispose() {
        remove()
        shaft?.dispose()
        room.dispose()
      },
    })
    return room
  }

  // One cancellable prediction. A mandatory view takes precedence if the
  // walker reaches its threshold before the idle slot becomes available.
  let pending: { id: string; cancel(): void } | undefined
  function cancelLoad() {
    pending?.cancel()
    pending = undefined
  }
  function prepare(b: CampusBuilding, f: string, required = false) {
    const id = key(b, f)
    if (!required && pending?.id === id) return
    cancelLoad()
    if (cache.has(id)) return
    if (required) {
      make(b, f)
      return
    }
    const request = { id, cancel: () => {} }
    pending = request
    const load = () => {
      if (pending !== request) return
      pending = undefined
      if (!menu.open && !cache.has(id)) {
        const room = make(b, f)
        primeLobby(room, get(room).entry)
      }
    }
    if (window.requestIdleCallback) {
      const token = window.requestIdleCallback(load, { timeout: 550 })
      request.cancel = () => window.cancelIdleCallback(token)
    } else {
      const token = window.setTimeout(load, 80)
      request.cancel = () => window.clearTimeout(token)
    }
  }
  const section = el('directory')
  menu.addEventListener('close', () => {
    if (menu.open || !section.childElementCount) return
    // Map event handlers capture the selected level, including its geometry.
    const map = el('plan')
    if (section.contains(map)) el('allPlaces').before(map)
    map.onclick = null
    section.replaceChildren()
  })
  function exterior() {
    if (!current) return player
    return {
      ...toGround(returnAt, player.x - current.originX, player.z - current.originZ),
      yaw: player.yaw + returnAt.yaw,
    }
  }
  // The camera, interaction prompts and door animation all ask about the
  // same static thresholds. Reuse the answer until the walker moves.
  let lastX = NaN,
    lastZ = NaN
  let closest = { door: ordered[0], d: Infinity }
  const nearest = () => {
    if (current) {
      const door = exitFor(current)
      return {
        door: door ?? returnAt,
        d: door ? distance(player, floorSill(door, current.bridge)) : Infinity,
      }
    }
    if (lastX === player.x && lastZ === player.z) return closest
    lastX = player.x
    lastZ = player.z
    let best = ordered[0],
      squared = Infinity
    for (const door of doors) {
      const m = (player.x - door.x) ** 2 + (player.z - door.z) ** 2
      if (m < squared) {
        squared = m
        best = door
      }
    }
    closest = { door: best, d: Math.sqrt(squared) }
    return closest
  }
  function resetCore() {
    riding = null
    doorsOpen = rideTime = flightDir = climb = 0
    onCore = null
  }
  const place = (door: Door, out = false) => {
    for (let offset = out ? 0.65 : 2.1; offset <= 5.5; offset += 0.2)
      for (const side of [0, -1, 1]) {
        const yaw = door.yaw
        if (
          player.place({
            ...toGround(door, side * offset * 0.35, offset),
            yaw: out ? yaw + pi : yaw,
            pitch: out ? -0.05 : 0.02,
          })
        )
          return true
      }
    return false
  }
  function install(r: Level | null, d: Door) {
    cancelLoad()
    current = r
    returnAt = r ? get(r).entry : d
    player.seat = null
    player.slideRow = r
      ? (x, z, dx, dz) => {
          const u = x - liftEdge(r),
            v = z - r.zCore
          // Let a shoulder skim the jamb of an open elevator. Leave strafing
          // fully under player control and never cross a closed door.
          if (
            doorsOpen > 0.91 &&
            Math.abs(u) < 1.08 &&
            u * dx < 0 &&
            Math.abs(dz) < Math.abs(dx) * 0.3 &&
            Math.abs(v) < 0.79 &&
            Math.abs(v) > 0.39
          ) {
            const slide = Math.min(Math.abs(v) - 0.39, Math.abs(dx) * 0.75)
            return {
              x: Math.abs(v) > 0.48 && Math.abs(u) < 0.44 ? x : x + dx,
              z: z - Math.sign(v) * slide,
            }
          }
          return r.slideRow?.(x, z, dx, dz)
        }
      : undefined
    player.blocked = r ? blocked : outsideBlocked
    player.seats = r ? r.seats : outsideSeats
    portal = d
  }
  function leave() {
    cancelLoad()
    resetCore()
    autoWalk = false
    if (!current) return
    install(null, returnAt)
    if (!place(returnAt, true)) place(returnAt)
    changed(null)
  }
  function arrive(door: Door) {
    const wasInside = !!current
    menu.close()
    leave()
    if (!place(door)) notify('This approach is blocked.')
    else {
      if (!wasInside) changed(null)
      if (!openNow(door.building)) notify('Closed · ' + openingLabel(door.building, climate.date))
      else make(door.building, door.floor)
    }
  }
  function go(door: Door, floor: string) {
    const b = door.building
    if (!openNow(b) || !b.floors.includes(floor)) return false
    const room = make(b, floor)
    if (room.blocked(room.spawn.x, room.spawn.z, 0.26)) return false
    resetCore()
    autoWalk = false
    install(room, door)
    player.place(room.spawn)
    changed(room)
    return true
  }
  function connector(from: Level | Door | null = current) {
    const code = from && connectorCode(from.building, from.floor)
    return code ? main.get(code) : undefined
  }
  function exits(r: Level) {
    return entrances.get(key(r.building, r.floor)) ?? []
  }
  function exitFor(r: Level) {
    let best: Door | undefined,
      range = Infinity
    for (const d of exits(r)) {
      const dist = distance(player, floorSill(d, r.bridge))
      if (dist < range) {
        best = d
        range = dist
      }
    }
    return best
  }
  function localApproach(d: Door) {
    if (!current) return atDoor(d, player)
    const p = atDoor(floorSill(d, current.bridge), player)
    return { x: p.x, z: -p.z }
  }
  // Same rotation as the visible stairs and car. Positive side is the ascending flight.
  const sideOfCore = (r: Level, z = player.z) => (r.zCore - z) * r.coreSign
  const stairDepth = (r: Level, x = player.x) => (stairEdge(r) - x) * r.coreSign
  const liftDepth = (r: Level, x = player.x) => (x - liftEdge(r)) * r.coreSign
  function blocked(x: number, z: number, radius: number) {
    const r = current!
    if (r.floor !== 'Loft') {
      const u = stairDepth(r, x),
        v = sideOfCore(r, z),
        a = liftDepth(r, x)
      if (onCore === 'lift' || (a > -radius - liftLip && Math.abs(v) < 1.39 && liftDepth(r) <= 0.1)) {
        if (Math.abs(v) > 1.14 - radius || a > 2.2 - radius) return true
        if (a < 0.22 + radius && (Math.abs(v) > 0.751 - radius || doorsOpen < 0.91)) return true
        if (a > -0.5) return false
      }
      if (onCore === 'stairs' || (u > -0.08 && Math.abs(v) < 1.414 && stairDepth(r) <= 0.1)) {
        if (Math.abs(v) > 1.4 - radius) return true
        if (u > landing - 0.02) {
          const dir = flightDir || Math.sign(v)
          const f = between(r, dir)
          if (!f || u > landing + f.run + 1.46 - radius) return true
          if (u < landing + f.run + radius && Math.abs(v) < 0.082 + radius) return true
        }
        if (u > -0.5) return false
      }
    }
    if (
      r.gallery?.blocks(x, z, radius) &&
      !r.gallery.hold(player.x, player.z) &&
      !galleryOpen(climate.date, climate.hour)
    )
      return true
    if (Math.abs(x) < 1.46 - radius && z < -r.depth / 2 + 0.53 && connector()) return false
    for (const door of exits(r)) {
      const sill = floorSill(door, r.bridge)
      if (Math.abs(x - sill.x) > 1.6 || Math.abs(z - sill.z) > 1.6) continue
      const p = atDoor(sill, { x, z })
      if (p.z > -0.6 && p.z < 0.55 && Math.abs(p.x) < 1.47 - radius)
        return door.amount < 0.8 || Math.abs(p.x) > door.halfWidth - radius - 0.035
    }
    return r.blocked(x, z, radius)
  }
  function transfer(r: Level | null, d: Door, p: Point, angle: number) {
    install(r, d)
    Object.assign(player, p)
    player.yaw += angle
    const c = Math.cos(angle),
      s = Math.sin(angle),
      { vx, vz } = player
    player.vx = c * vx + s * vz
    player.vz = -s * vx + c * vz
    changed(r, true)
  }
  function cross() {
    const r = current
    if (!r) {
      if (!portal || portal.amount < 0.8 || !openNow(portal.building)) return
      const v = atDoor(portal, player)
      if (v.z > 0 || v.z < -0.5 || Math.abs(v.x) > portal.halfWidth - 0.21) return
      const room = make(portal.building, portal.floor)
      const sill = floorSill(portal, room.bridge)
      transfer(room, portal, toGround(sill, v.x, v.z), sill.yaw - portal.yaw)
      approach = 1.1
      return
    }
    const other = connector()
    if (other && player.z < -r.depth / 2 && Math.abs(player.x) < 1.42) {
      const next = make(other.building, '1')
      transfer(next, other, { x: -player.x, z: -next.depth / 2 - player.z - r.depth / 2 }, pi)
      return
    }
    const d = exitFor(r)
    if (d && d.amount > 0.74) {
      const sill = floorSill(d, r.bridge)
      const loc = atDoor(sill, player)
      if (loc.z >= 0 && loc.z < 0.55 && Math.abs(loc.x) < d.halfWidth) {
        resetCore()
        transfer(null, d, toGround(d, loc.x, loc.z), d.yaw - sill.yaw)
        approach = 1.05
        return
      }
    }
    if (r.floor === 'Loft') return
    const v = sideOfCore(r),
      dep = stairDepth(r),
      cab = liftDepth(r)
    if (onCore === 'lift' && cab < -0.025) onCore = null
    if (Math.abs(v) < 1.27 && cab > 0 && cab < 0.12 && doorsOpen > 0.9) onCore = 'lift'
    if (dep > 0 && dep < 0.15 && Math.abs(v) < 1.29) onCore = 'stairs'
    if (onCore !== 'stairs') return
    if (dep <= 0) {
      onCore = null
      flightDir = climb = 0
      return
    }
    if (!flightDir && dep > landing) flightDir = Math.sign(v)
    const stair = flightDir && between(r, flightDir)
    if (!stair) return
    const p = progressAt(dep, v, flightDir, stair.run)
    climb = flightDir * stair.h * p
    if (dep <= landing) {
      if (p === 1) {
        const next = make(r.building, stair.floor)
        transfer(
          next,
          get(next).entry,
          { x: stairEdge(next) - next.coreSign * dep, z: next.zCore - next.coreSign * v },
          0,
        )
      }
      flightDir = climb = 0
    }
  }
  function startCar(f: string) {
    const r = current
    if (!r || r.floor === f || onCore !== 'lift' || doorsOpen < 0.97) return
    riding = {
      from: r.floor,
      to: f,
      progress: 0,
      phase: 'closing',
      offset: 0,
    }
    rideTime = 0
    player.stop()
    prepare(r.building, f)
  }
  function car(dt: number) {
    const r = current,
      t = riding
    if (!r || !t) return
    rideTime += dt
    if (t.phase === 'opening' || t.phase === 'arrived') {
      doorsOpen = clamp(rideTime / 0.78, 0, 1)
      if (doorsOpen >= 1) {
        t.phase = 'waiting'
        rideTime = 0
      }
    } else if (t.phase === 'waiting') {
      if (!onCore && rideTime > 5 && liftDepth(r) < -0.5) {
        t.phase = 'closing'
        rideTime = 0
      }
    } else if (t.phase === 'closing') {
      doorsOpen = clamp(1 - rideTime / 0.78, 0, 1)
      if (doorsOpen === 0) {
        if (t.from === t.to || t.progress === 1) {
          riding = null
          return
        }
        t.phase = 'moving'
        rideTime = 0
      }
    } else {
      const dy = floorHeight(r.building, t.to) - floorHeight(r.building, t.from)
      t.progress = rideEase(clamp(rideTime / (1.4 + Math.abs(dy) / 2.15), 0, 1))
      t.offset = dy * t.progress
      if (t.progress === 1) {
        const next = make(r.building, t.to)
        t.offset = 0
        t.phase = 'arrived'
        rideTime = 0
        transfer(
          next,
          get(next).entry,
          {
            x: liftEdge(next) + next.coreSign * liftDepth(r),
            z: next.zCore - next.coreSign * sideOfCore(r),
          },
          0,
        )
        notify('Floor ' + next.floor, 1250)
      }
    }
  }
  function observe() {
    if (current) return
    let { door, d } = nearest()
    // Always take the closest sill at walking range. Farther back, keep a
    // visible lobby live if a different door is closer behind us.
    const ax = Math.sin(player.yaw),
      az = Math.cos(player.yaw)
    if (d > 3.5 && d < lobbyRange && !autoWalk) {
      let best = Infinity
      for (const next of doors) {
        const range = distance(player, next)
        if (range >= lobbyRange || atDoor(next, player).z < -0.04) continue
        const facing = ((player.x - next.x) * ax + (player.z - next.z) * az) / range
        const score =
          range +
          clamp((0.76 - facing) * 28, 0, 36) -
          (next === portal ? 2.25 : 0) -
          (next.amount > 0 ? 2.25 : 0)
        if (score < best) {
          best = score
          door = next
          d = range
        }
      }
    }
    portal = door
    const link = d < 14 ? connector(door) : undefined
    // Keep a return trip warm beyond the preload radius. Forget remote
    // floors even if no new building is approached (e.g. crossing the Mall).
    for (const item of cache.values()) {
      if (
        item.entry !== link &&
        item.room !== throughView() &&
        ![item.entry, ...exits(item.room)].some((d) => distance(d, player) <= 62)
      )
        release(item)
    }
    const forward = (player.x - door.x) * ax + (player.z - door.z) * az
    const id = key(door.building, door.floor)
    // Preload before the glass resolves. Keep the request alive through
    // a turn and reserve synchronous loading for a close, cold threshold.
    if (
      d > 48 ||
      (d > lobbyRange && forward < 0.2 * d && pending?.id !== id) ||
      (d > 6 && atDoor(door, player).z < -0.04)
    )
      return cancelLoad()
    if (!cache.has(id)) return prepare(door.building, door.floor, d < 6)
    if (link && d < 7 && (autoWalk || forward > 0.5 * d)) return prepare(link.building, link.floor)
    // ESJ has several street thresholds. The next lobby can be a
    // short turn away. Fill the remaining slots one idle request at a time.
    if (d < 20 && door.code === 'ESJ') {
      let sibling: Door | undefined,
        best = 24
      for (const other of doors) {
        if (other.building !== door.building || other === door || cache.has(key(other.building, other.floor)))
          continue
        const range = distance(player, other)
        if (range < best && atDoor(other, player).z >= -0.04) {
          sibling = other
          best = range
        }
      }
      if (sibling) return prepare(sibling.building, sibling.floor)
    }
    cancelLoad()
  }

  function anticipate(r: Level) {
    if (r.floor === 'Loft') return cancelLoad()
    if (onCore === 'lift') {
      if (riding && riding.to !== r.floor) return prepare(r.building, riding.to)
      return cancelLoad()
    }
    if (onCore === 'stairs' && flightDir) {
      const next = between(r, flightDir)
      if (next) return prepare(r.building, next.floor, true)
    }
    const link = connector()
    if (link && !onCore && !cache.has(key(link.building, link.floor))) {
      const rear = -r.depth / 2
      return prepare(link.building, link.floor, player.z - rear < 6 || looking(0, rear))
    }
    const side = sideOfCore(r)
    const d = Math.hypot(side, stairDepth(r))
    if (!onCore && (d > 6 || (d > 1.9 && !looking(stairEdge(r), r.zCore)))) return cancelLoad()
    // The two halves of the switchback have opposite directions. Prefer
    // the chosen room's floor while approaching, then follow the actual lane.
    const goal = destination?.building === r.building ? destination.room?.floor : undefined
    const dir =
      goal && goal !== 'Loft' && goal !== r.floor && !onCore
        ? Math.sign(floorHeight(r.building, goal) - floorHeight(r.building, r.floor))
        : Math.sign(side) || 1
    const next = between(r, dir) ?? between(r, -dir)
    if (next) return prepare(r.building, next.floor)
    cancelLoad()
  }
  function updateDoors(dt: number) {
    observe()
    const eligible = current ? exitFor(current) : portal
    let near = false
    if (eligible) {
      portal = eligible
      const loc = localApproach(eligible)
      const facing = current
        ? -Math.cos(player.yaw - (eligible.opening?.yaw ?? 0))
        : Math.cos(player.yaw - eligible.yaw)
      near =
        autoWalk ||
        (Math.abs(loc.x) < eligible.halfWidth + 0.15 &&
          loc.z >= -0.5 &&
          loc.z < 1.75 &&
          (facing > 0.3 || loc.z < 0.86))
    }
    // Door leaves belong to the building, independent of which entry the
    // renderer is looking through. Continue every swing to its natural end.
    for (const door of doors) {
      const active = door === eligible && near && (!!current || openNow(door.building))
      if (!active && !door.hold && door.amount === 0) continue
      door.hold = active ? 1.35 : Math.max(0, door.hold - dt)
      door.open(clamp(door.amount + (door.hold > 0 ? 1.95 : -1.05) * dt, 0, 1))
    }
    return eligible
  }
  function update(dt: number, walking: boolean) {
    const eligible = updateDoors(dt)
    if (walking) autoWalk = false
    if (autoWalk && eligible) {
      const out = !!current
      const loc = localApproach(eligible)
      const z =
        approach > 0
          ? Math.min(approach, loc.z + dt * 1.44)
          : Math.max(eligible.amount < 0.87 ? 0.55 : -0.12, loc.z - dt * 1.44)
      const side = loc.x * Math.max(0, 1 - dt * 5)
      const p = out ? toGround(floorSill(eligible, current!.bridge), side, -z) : toGround(eligible, side, z)
      if (player.clear(p.x, p.z)) {
        player.x = p.x
        player.z = p.z
      } else if (eligible.amount > 0.96) {
        autoWalk = false
      }
      if (approach > 0 && z >= approach) autoWalk = false
    }
    car(dt)
    cross()
    if (current) {
      get(current).shaft.update(doorsOpen, riding?.offset ?? 0)
      anticipate(current)
    }
  }
  function surface(x: number, z: number) {
    if (!current) return
    if (onCore === 'lift') return riding?.offset ?? 0
    if (onCore === 'stairs') return climb
    return current.surface(x, z)
  }
  function special(title: string) {
    cancelLoad()
    document.exitPointerLock?.()
    el('places').hidden = el('settings').hidden = true
    section.hidden = false
    // Preserve the map canvas when entering a subview.
    el('allPlaces').before(el('plan'))
    section.replaceChildren()
    const heading = document.createElement('h2')
    heading.textContent = title
    section.append(heading)
    if (!menu.open) menu.showModal()
    menu.scrollTop = 0
  }
  const button = (parent: HTMLElement, label: string, click: () => void, cls = 'secondary') => {
    const b = document.createElement('button')
    b.className = cls
    b.textContent = label
    b.onclick = click
    parent.append(b)
    return b
  }
  let destination: { building: CampusBuilding; room?: RoomChoice; door: Door } | undefined
  function clearDestination() {
    destination = undefined
  }
  // A pin is a bearing, never a suggested path through a wall. Change its
  // reference frame when the player steps through a door or changes floors.
  function waypoint() {
    if (!destination) return
    const { building, room, door } = destination
    if (!current) return { x: door.x, z: door.z, label: door.label }
    // ESJ's ground and first-floor doors share a stairwell. The Loft
    // has its own entrance and the only route to it is outside.
    if (current.building !== building || (door.floor === 'Loft') !== (current.floor === 'Loft')) {
      const onFloor = exits(current)
      if (onFloor.length) {
        const through =
          building.code === 'SSU' && current.building.code === 'ESJ'
            ? onFloor.find((d) => d.id === 'ESJ-G-hornbake' || d.id === 'ESJ-1-lobby')
            : undefined
        const exit =
          through ?? onFloor.reduce((best, d) => (distance(d, door) < distance(best, door) ? d : best))
        const p = floorSill(exit, current.bridge)
        return {
          ...toGround(p, 0, -0.74),
          label: exit.opening?.mapLabel ?? (exit.code === 'SSU' ? 'Campus Drive' : 'Exit to Mall'),
        }
      }
      return { x: liftEdge(current), z: current.zCore, label: 'Entrance floor ' + returnAt.floor }
    }
    if (!room) {
      clearDestination()
      return
    }
    if (room.floor !== current.floor)
      return {
        x: liftEdge(current),
        z: current.zCore,
        label: 'Floor ' + room.floor + ' · ' + (room.number || room.marker),
      }
    const m = current.markers.find((m) => m.label === room.marker)
    if (m) return { x: m.x, z: m.z, label: room.label }
    if (room.landing) return { x: current.spawn.x, z: current.spawn.z, label: room.label }
  }
  const targetRoom = (b: CampusBuilding, f: string) =>
    destination?.building === b && destination.room?.floor === f ? destination.room : undefined
  function floorMap(level: Level) {
    const { building: b, floor } = level
    return guide(
      level,
      player,
      b,
      floor,
      connectorCode(b, floor),
      level !== current,
      targetRoom(b, floor),
      (room) => {
        if (room) destination = { building: b, room, door: entrance(b, floor)! }
        else if (targetRoom(b, floor)) destination = undefined
        for (const hint of section.querySelectorAll<HTMLElement>('#floors small')) {
          const selected = targetRoom(b, hint.parentElement!.dataset.floor!)
          hint.textContent = selected?.number || selected?.marker || ''
        }
      },
    )
  }
  function galleryLabel() {
    const [from, to] = galleryHours(climate.date)
    if (from === to) return ' Gallery closed today.'
    return (
      ' Gallery ' +
      (galleryOpen(climate.date, climate.hour) ? 'open' : 'closed') +
      ' · ' +
      from +
      ' am – ' +
      (to - 12) +
      ' pm.'
    )
  }
  function directory() {
    special('Buildings')
    const map = el('plan')
    const search = document.createElement('input')
    search.type = 'search'
    search.id = 'findRoom'
    search.placeholder = 'Building, room number or service'
    search.setAttribute('aria-label', search.placeholder)
    const summary = document.createElement('section')
    summary.id = 'route'
    summary.hidden = true
    const list = document.createElement('div')
    list.id = 'hallList'
    const count = document.createElement('small')
    count.setAttribute('role', 'status')
    section.append(map, search, count, summary, list)
    const pos = exterior()
    function choose(door: Door, room?: RoomChoice) {
      const b = door.building
      const remember = () => {
        destination = { building: b, room, door }
      }
      summary.hidden = false
      const dx = door.x - pos.x,
        dz = door.z - pos.z
      const heading = document.createElement('strong')
      heading.textContent = door.label
      const directions = document.createElement('p')
      const dir = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][
        (Math.round((Math.atan2(dx, -dz) * 4) / pi) + 8) % 8
      ]
      const description =
        (current ? 'From the entrance, ' : '') +
        Math.round(distance(door, pos)) +
        ' m ' +
        dir +
        ' in a straight line. Enter on ' +
        door.floor +
        '.'
      const describe = () => {
        directions.textContent =
          description +
          (room ? ' Floor ' + room.floor + ' · ' + room.label + '.' : '') +
          (openNow(door.building) ? '' : ' Closed now.') +
          (room?.marker === stampGallery ? galleryLabel() : '')
      }
      describe()
      summary.replaceChildren(heading, directions)
      const travel = button(
        summary,
        'Travel to entrance',
        () => {
          const visit = () => {
            remember()
            arrive(door)
          }
          if (prepareTravel) prepareTravel(b.code, visit, () => menu.open && travel.isConnected)
          else visit()
        },
        'primary',
      )
      travel.id = 'confirmTravel'
      button(
        summary,
        'Walk there',
        () => {
          remember()
          onPin()
          menu.close()
          notify('Destination marked · X to clear', 2400)
        },
        'secondary',
      )
      if (room) {
        const floor = room.floor
        const show = button(
          summary,
          'Show on floor map',
          () => {
            const level = make(b, floor)
            const map = guide(
              level,
              player,
              b,
              floor,
              connectorCode(b, floor),
              level !== current,
              room,
              (next) => {
                room = next
                describe()
              },
            )
            show.replaceWith(map)
            map.querySelector('input')?.focus({ preventScroll: true })
            map.scrollIntoView({ block: 'nearest' })
          },
          'secondary showRoom',
        )
        show.focus({ preventScroll: true })
      } else travel.focus({ preventScroll: true })
      summary.scrollIntoView({ block: 'nearest' })
    }
    mapView(pos, (i) => choose(ordered[i]), ordered)
    function searchRooms() {
      list.replaceChildren()
      summary.replaceChildren()
      summary.hidden = true
      const query = words(search.value)
      function result(door: Door, room?: RoomChoice) {
        const b = door.building
        const row = button(list, '', () => choose(door, room), 'hall')
        const code = document.createElement('b'),
          name = document.createElement('span'),
          hours = document.createElement('small')
        code.textContent = b.code
        name.textContent = room ? 'Floor ' + room.floor + ' · ' + room.label : door.label
        hours.textContent =
          room?.marker === stampGallery
            ? galleryLabel().trim()
            : openNow(b)
              ? openingLabel(b, climate.date)
              : 'Closed'
        row.append(code, name, hours)
        row.dataset.door = door.id
        if (room) row.dataset.room = room.number || room.marker
      }
      for (const door of ordered) {
        const b = door.building
        if (words([door.label, b.name, b.code, b.id].join(' ')).includes(query)) result(door)
      }
      for (const { building, room } of districtRooms(query)) {
        const door = entrance(building, room.floor)
        if (door) result(door, room)
      }
      count.textContent = query
        ? list.childElementCount + (list.childElementCount === 1 ? ' result' : ' results')
        : ''
      if (!list.childElementCount) list.textContent = 'Try a name, service or room number, such as MCK 4211.'
    }
    search.oninput = searchRooms
    search.onkeydown = (e) => {
      if (e.isComposing) return
      const first = list.querySelector('button')
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault()
        if (e.key === 'Enter') first?.click()
        else first?.focus()
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        menu.close()
      }
    }
    list.onkeydown = (e) => {
      if (!(e.target instanceof HTMLButtonElement) || !['ArrowUp', 'ArrowDown'].includes(e.key)) return
      e.preventDefault()
      const next =
        e.key === 'ArrowDown' ? e.target.nextElementSibling : (e.target.previousElementSibling ?? search)
      if (next instanceof HTMLElement) next.focus()
    }
    searchRooms()
    search.focus()
  }
  function floors(via?: 'stairs' | 'lift') {
    if (!current) {
      directory()
      return
    }
    const r = current,
      { building: b, floor } = r,
      car = via === 'lift'
    special(car ? 'Elevator · ' + b.code : b.name)
    const sub = document.createElement('p')
    sub.textContent = car
      ? 'Select a destination.'
      : b.code + '   /   Floor ' + floor + '   ·   ' + openingLabel(b, climate.date)
    const columns = document.createElement('div')
    columns.id = 'guideColumns'
    const choices = document.createElement('div')
    if (!car) columns.append(floorMap(r))
    columns.append(choices)
    section.append(sub, columns)
    if (floor !== 'Loft') {
      const list = document.createElement('div')
      list.id = 'floors'
      const target = document.createElement('div')
      for (const f of [...floorLayout(b).floors].reverse()) {
        const p = program(b, f)
        const label = f + '    ' + (p.name === 'Floor ' + f ? (p.rooms[0]?.title ?? p.name) : p.name)
        const btn = button(
          list,
          label + (f === floor ? ' · Here' : f === b.entryFloor ? ' · Entrance' : ''),
          () => {
            if (car) {
              menu.close()
              startCar(f)
              return
            }
            const dest = f === floor ? r : make(b, f)
            columns.firstElementChild?.replaceWith(floorMap(dest))
            for (const t of list.querySelectorAll('button')) t.setAttribute('aria-pressed', String(t === btn))
            target.replaceChildren()
            if (f === floor) return
            button(
              target,
              'Travel to floor ' + f,
              () => {
                menu.close()
                if (!go(entrance(b, f)!, f)) notify('This floor is unavailable.')
              },
              'primary',
            ).id = 'confirmFloor'
          },
          'floor',
        )
        btn.disabled = car ? f === floor : !openNow(b) && f !== floor
        btn.dataset.floor = f
        const selected = targetRoom(b, f)
        if (!car) {
          const hint = document.createElement('small')
          hint.textContent = selected?.number || selected?.marker || ''
          btn.append(hint)
          btn.setAttribute('aria-pressed', String(f === floor))
        }
      }
      choices.append(list, target)
    }
    if (car) {
      columns.className = 'carButtons'
      return
    }
    if (b.code === 'ESJ') {
      const note = document.createElement('p')
      note.textContent = 'The Academy Loft has its own entrance on the Mall.'
      section.append(note)
    }
    button(
      section,
      returnAt.code === 'SSU' ? 'Exit to Campus Drive' : 'Exit to the Mall',
      () => {
        menu.close()
        leave()
      },
      'secondary',
    ).id = 'exitHall'
    button(section, 'All buildings', directory)
  }
  const looking = (x: number, z: number) =>
    (player.x - x) * Math.sin(player.yaw) + (player.z - z) * Math.cos(player.yaw) >
    0.44 * Math.hypot(player.x - x, player.z - z)
  function prompt() {
    if (autoWalk) return
    if (current) {
      const r = current
      if (onCore === 'lift')
        return liftDepth(r) > 0.52 && riding?.phase === 'waiting' ? 'Choose a floor' : undefined
      if (onCore === 'stairs') return
      if (
        r.floor !== 'Loft' &&
        Math.hypot(player.x - liftEdge(r), player.z - r.zCore) < 1.94 &&
        looking(liftEdge(r), r.zCore)
      )
        return doorsOpen > 0.4 ? undefined : 'Call elevator'
      const d = exitFor(r)
      if (d) {
        const sill = floorSill(d, r.bridge)
        const loc = localApproach(d)
        if (Math.abs(loc.x) < 1.65 && Math.abs(loc.z) < 2.34 && looking(sill.x, sill.z)) return 'Step outside'
      }
      return
    }
    const { door, d } = nearest()
    if (d > 3.25 || !looking(door.x, door.z)) return
    return openNow(door.building) ? 'Enter ' + door.label : door.label + ' · Closed'
  }
  function interact() {
    const action = prompt()
    if (!action) return false
    if (current && onCore === 'lift') {
      floors('lift')
      return true
    }
    if (current && action === 'Call elevator') {
      const { floor } = current
      riding = {
        from: floor,
        to: floor,
        progress: 0,
        offset: 0,
        phase: 'opening',
      }
      rideTime = 0
      return true
    }
    if (!current) {
      const { door } = nearest()
      if (!openNow(door.building)) {
        notify('Closed · ' + openingLabel(door.building, climate.date))
        return true
      }
    }
    approach = 0
    autoWalk = true
    return true
  }
  function busy() {
    if (!riding) return false
    // An empty car closes automatically five seconds after the ride.
    // Only lock movement for a passenger during the departure sequence.
    if (riding.phase === 'closing') return onCore === 'lift'
    return riding.phase === 'moving' || riding.phase === 'arrived'
  }
  function jump(date: string, hour: number) {
    if (busy()) {
      notify('Wait for the elevator to stop.')
      return false
    }
    if (current && !isOpen(current.building, date, hour)) {
      if (!confirm(current.building.name + ' will be closed. Step outside and change the time?')) return false
      leave()
    }
    return true
  }
  function restore(code?: string, floor?: string) {
    if (code) {
      const b = buildings.find((b) => b.code === code)
      if (!b || !floor) return false
      const door = entrance(b, floor)
      return !!door && go(door, floor)
    }
    leave()
    return true
  }
  return {
    doors: ordered,
    floors,
    waypoint,
    clearDestination,
    exterior,
    interact,
    prompt,
    leave,
    jump,
    restore,
    nearest,
    update,
    updateDoors,
    surface,
    cross,
    get room() {
      return current
    },
    get portal() {
      return current ? returnAt : portal
    },
    get preview() {
      return !current ? (throughView() ?? null) : null
    },
    get landing() {
      return onCore === 'stairs' ? (throughView() ?? null) : null
    },
    get shaft() {
      return current ? get(current).shaft : null
    },
    get linked() {
      return current && !onCore ? (throughView() ?? null) : null
    },
    get ride() {
      return riding
    },
    get core() {
      return onCore
    },
    get busy() {
      return busy()
    },
  }
}
export type District = ReturnType<typeof district>
