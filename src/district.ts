import { guide, roomMatches, words, type RoomChoice } from './floorGuide'
import { createInterior } from './interiors'
import { program } from './interiorProgram'
import { climate } from './environment'
import { type CampusBuilding, buildings, isOpen, openingLabel } from './campus'
import { el, menu, notify, mapView } from './menu'
import { type Walker, clamp } from './world'
import { atDoor, toGround } from './portals'
import {
  between,
  core,
  floorHeight,
  landing,
  levels,
  liftEdge,
  progressAt,
  rideEase,
  stairEdge,
  type Ride,
  type Level,
} from './transit'
import type { ExteriorDoor } from './exteriorDoors'
import { entryHardware } from './wayfinding'
type Point = { x: number; z: number }
type Door = ExteriorDoor & { building: CampusBuilding; label: string; hold: number }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const openNow = (b: CampusBuilding) => isOpen(b, climate.date, climate.hour)
const pi = Math.PI
export function district(
  player: Walker,
  changed: (room: Level | null, walking?: boolean) => void,
  thresholds: ExteriorDoor[],
) {
  const outsideBlocked = player.blocked,
    outsideSeats = player.seats
  const doors = thresholds.map((t) => {
    const building = buildings.find((b) => b.code === t.code)!
    const label =
      t.floor === 'Loft'
        ? 'Academy Loft'
        : t.floor === 'G' && t.code === 'ESJ'
          ? 'Edward St. John · Ground'
          : building.name
    return Object.assign(t, { building, label, hold: 0 })
  })
  const main = (code: string) => doors.find((d) => d.code === code && d.floor === d.building.entryFloor)!
  const ordered = [
    ...buildings.map((b) => main(b.code)),
    ...doors.filter((d) => d.floor !== d.building.entryFloor),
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
  const cache = new Map<string, { room: Level; shaft: ReturnType<typeof core>; dispose: () => void }>()
  const key = (b: CampusBuilding, f: string) => b.code + '-' + f
  function make(b: CampusBuilding, f: string) {
    const id = key(b, f),
      existing = cache.get(id)
    if (existing) {
      cache.delete(id)
      cache.set(id, existing)
      return existing.room
    }
    const room = Object.assign(createInterior(b, f), { building: b, floor: f })
    const shaft = core(room)
    const remove = entryHardware(
      room,
      doors.find((d) => d.code === b.code && d.floor === f) ?? main(b.code),
    )
    cache.set(id, {
      room,
      shaft,
      dispose() {
        remove()
        shaft.dispose()
        room.dispose()
      },
    })
    while (cache.size > 3) {
      const stale = [...cache.keys()].find((k) => cache.get(k)?.room !== current && k !== id)!
      cache.get(stale)?.dispose()
      cache.delete(stale)
    }
    return room
  }
  const get = (r: Level) => cache.get(key(r.building, r.floor))!
  const section = el('directory')
  function exterior() {
    if (!current) return player
    return {
      ...toGround(returnAt, player.x, player.z - current.bridge),
      yaw: player.yaw + returnAt.yaw,
    }
  }
  const nearest = () => {
    if (current)
      return {
        door: returnAt,
        d: Math.hypot(player.x, current.bridge - player.z),
      }
    let best = ordered[0],
      d = Infinity
    for (const door of doors) {
      const m = distance(player, door)
      if (m < d) {
        d = m
        best = door
      }
    }
    return { door: best, d }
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
    current = r
    returnAt = d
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
    resetCore()
    autoWalk = false
    if (!current) return
    install(null, returnAt)
    if (!place(returnAt, true)) place(returnAt)
    changed(null)
  }
  function arrive(door: Door) {
    autoWalk = false
    resetCore()
    menu.close()
    leave()
    if (!place(door)) notify('This approach is blocked.')
    else {
      changed(null)
      if (!openNow(door.building)) notify('Closed · ' + openingLabel(door.building, climate.date))
      else make(door.building, door.floor)
    }
  }
  function go(door: Door, floor = door.floor) {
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
  function connector() {
    if (current?.floor !== '1') return
    const code = current.building.code
    return code === 'KEY' ? main('TLF') : code === 'TLF' ? main('KEY') : undefined
  }
  const exitFor = (r: Level) => doors.find((t) => t.code === r.building.code && t.floor === r.floor)
  const sideOfCore = (r: Level) => r.zCore - player.z
  const stairDepth = (r: Level) => stairEdge(r) - player.x
  function blocked(x: number, z: number, radius: number) {
    const r = current!
    if (r.floor !== 'Loft') {
      const u = stairEdge(r) - x,
        v = r.zCore - z,
        a = x - liftEdge(r)
      if (
        onCore === 'lift' ||
        (a > -radius - 0.12 && Math.abs(v) < 1.39 && player.x <= liftEdge(r) + 0.1)
      ) {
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
    if (Math.abs(x) < 1.46 - radius && z < -r.depth / 2 + 0.53 && connector()) return false
    if (z > r.bridge - 0.6 && Math.abs(x) < 1.47 - radius) {
      const door = exitFor(r)
      if (door) return door.amount < 0.8 || Math.abs(x) > door.halfWidth - radius - 0.035
    }
    return r.blocked(x, z, radius)
  }
  function transfer(r: Level, d: Door, p: Point, angle: number) {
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
      transfer(room, portal, { x: v.x, z: room.bridge + v.z }, -portal.yaw)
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
    if (d && player.z >= r.bridge && Math.abs(player.x) < d.halfWidth && d.amount > 0.74) {
      const p = toGround(d, player.x, player.z - r.bridge)
      resetCore()
      install(null, d)
      Object.assign(player, p)
      player.yaw += d.yaw
      const c = Math.cos(d.yaw),
        s = Math.sin(d.yaw),
        { vx, vz } = player
      player.vx = c * vx + s * vz
      player.vz = -s * vx + c * vz
      changed(null, true)
      approach = 1.05
      return
    }
    if (r.floor === 'Loft') return
    const v = sideOfCore(r),
      dep = stairDepth(r)
    if (onCore === 'lift' && player.x < liftEdge(r) - 0.025) onCore = null
    if (Math.abs(v) < 1.27 && player.x > liftEdge(r) && player.x < liftEdge(r) + 0.12 && doorsOpen > 0.9)
      onCore = 'lift'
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
        transfer(next, exitFor(next) ?? returnAt, { x: stairEdge(next) - dep, z: next.zCore - v }, 0)
      }
      flightDir = climb = 0
    }
  }
  function startCar(f: string) {
    const r = current
    if (!r || r.floor === f || onCore !== 'lift' || doorsOpen < 0.97) return
    riding = {
      code: r.building.code,
      from: r.floor,
      to: f,
      passengers: riding?.passengers ?? [],
      progress: 0,
      phase: 'closing',
      offset: 0,
      scene: get(r).shaft.lift,
    }
    rideTime = 0
    player.stop()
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
      if (!onCore && rideTime > 5 && player.x < liftEdge(r) - 0.5) {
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
        t.scene = get(next).shaft.lift
        transfer(
          next,
          exitFor(next) ?? returnAt,
          {
            x: liftEdge(next) + player.x - liftEdge(r),
            z: next.zCore - sideOfCore(r),
          },
          0,
        )
        notify('Floor ' + next.floor, 1250)
      }
    }
  }
  // Build the nearest lobby ahead of the distance where its image starts
  // to resolve. Keep only one pending request if the camera is moving fast.
  let pending: Door | null = null
  function observe(npc: (code: string, floor: string) => boolean) {
    if (current) return
    let { door, d } = nearest()
    // Always take the closest sill at walking range. Farther back, keep a
    // visible occupied lobby live if a different door is closer behind us.
    if (d > 3.5 && d < 27 && !autoWalk) {
      let best = Infinity
      const ax = Math.sin(player.yaw),
        az = Math.cos(player.yaw)
      for (const next of doors) {
        const range = distance(player, next)
        if (range >= 27 || atDoor(next, player).z < -0.04) continue
        const facing = ((player.x - next.x) * ax + (player.z - next.z) * az) / range
        const score =
          range +
          (facing < 0.31 ? 26 : 0) -
          (next === portal ? 1.75 : 0) -
          (next.amount > 0 || npc(next.code, next.floor) ? 2.25 : 0)
        if (score < best) {
          best = score
          door = next
          d = range
        }
      }
    }
    portal = door
    if (d > 42 || cache.has(key(door.building, door.floor))) return
    if (d <= 27 || !window.requestIdleCallback) {
      make(door.building, door.floor)
      return
    }
    if (pending === door) return
    pending = door
    window.requestIdleCallback(
      () => {
        if (pending !== door) return
        pending = null
        if (
          !current &&
          door === portal &&
          distance(player, door) < 44 &&
          !cache.has(key(door.building, door.floor))
        )
          make(door.building, door.floor)
      },
      { timeout: 600 },
    )
  }
  function updateDoors(dt: number, npc: (code: string, floor: string) => boolean) {
    observe(npc)
    const eligible = current ? exitFor(current) : portal
    let near = false
    if (eligible) {
      portal = eligible
      const loc = current ? { x: player.x, z: current.bridge - player.z } : atDoor(eligible, player)
      const facing = current ? -Math.cos(player.yaw) : Math.cos(player.yaw - eligible.yaw)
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
      const active =
        ((door === eligible && near) || npc(door.code, door.floor)) &&
        ((door === eligible && !!current) || openNow(door.building))
      if (!active && !door.hold && door.amount === 0) continue
      door.hold = active ? 1.35 : Math.max(0, door.hold - dt)
      door.open(clamp(door.amount + (door.hold > 0 ? 1.95 : -1.05) * dt, 0, 1))
    }
    return eligible
  }
  function update(dt: number, walking: boolean, npc: (code: string, floor: string) => boolean) {
    const eligible = updateDoors(dt, npc)
    if (walking) autoWalk = false
    if (autoWalk && eligible) {
      const out = !!current
      const loc = current ? { x: player.x, z: current.bridge - player.z } : atDoor(eligible, player)
      const z =
        approach > 0
          ? Math.min(approach, loc.z + dt * 1.44)
          : Math.max(eligible.amount < 0.87 ? 0.55 : -0.12, loc.z - dt * 1.44)
      const side = loc.x * Math.max(0, 1 - dt * 5)
      const p = out ? { x: side, z: current!.bridge - z } : toGround(eligible, side, z)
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
      if (onCore === 'stairs' && flightDir) {
        const target = between(current, flightDir)
        if (target && !cache.has(key(current.building, target.floor)))
          make(current.building, target.floor)
      }
      const link = connector()
      if (link && !cache.has(key(link.building, link.floor))) make(link.building, link.floor)
    }
  }
  function surface(x: number, z: number) {
    if (!current) return
    if (onCore === 'lift') return riding?.offset ?? 0
    if (onCore === 'stairs') return climb
    return current.surface(x, z)
  }
  function special(title: string) {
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
  let destination: { building: CampusBuilding; room: RoomChoice } | undefined
  const targetRoom = (b: CampusBuilding, f: string) =>
    destination?.building === b && destination.room.floor === f ? destination.room : undefined
  const linkFor = (b: CampusBuilding, floor: string) =>
    floor === '1' ? (b.code === 'KEY' ? 'TLF' : b.code === 'TLF' ? 'KEY' : undefined) : undefined
  function floorMap(level: Level) {
    const { building: b, floor } = level
    return guide(
      level,
      player,
      b,
      floor,
      linkFor(b, floor),
      level !== current,
      targetRoom(b, floor),
      (room) => {
        if (room) destination = { building: b, room }
        else if (targetRoom(b, floor)) destination = undefined
        for (const hint of section.querySelectorAll<HTMLElement>('#floors small')) {
          const selected = targetRoom(b, hint.parentElement!.dataset.floor!)
          hint.textContent = selected?.number || selected?.marker || ''
        }
      },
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
        destination = room ? { building: b, room } : undefined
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
          (openNow(door.building) ? '' : ' Closed now.')
      }
      describe()
      summary.replaceChildren(heading, directions)
      const travel = button(
        summary,
        'Travel to entrance',
        () => {
          remember()
          arrive(door)
        },
        'primary',
      )
      travel.id = 'confirmTravel'
      button(
        summary,
        'Walk there',
        () => {
          remember()
          menu.close()
          notify(door.label + ' · ' + directions.textContent, 7200)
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
              linkFor(b, floor),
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
    mapView(pos, (i) => choose(ordered[i]))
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
        hours.textContent = openNow(b) ? openingLabel(b, climate.date) : 'Closed'
        row.append(code, name, hours)
        row.dataset.door = key(b, door.floor)
        if (room) row.dataset.room = room.number || room.marker
      }
      for (const door of ordered) {
        const b = door.building
        if (words([door.label, b.name, b.code, b.id].join(' ')).includes(query)) result(door)
      }
      if (query.length > 1)
        for (const b of buildings) {
          for (const room of roomMatches(b, query)) {
            const f = room.floor
            const entrance =
              f === 'Loft' ? 'Loft' : b.code === 'ESJ' && ['B', 'G'].includes(f) ? 'G' : b.entryFloor
            const door = doors.find((d) => d.code === b.code && d.floor === entrance)
            if (door) result(door, room)
          }
        }
      count.textContent = query
        ? list.childElementCount + (list.childElementCount === 1 ? ' result' : ' results')
        : ''
      if (!list.childElementCount)
        list.textContent = 'Try a name, service or room number, such as MCK 4211.'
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
      for (const f of levels(b).reverse()) {
        const p = program(b, f)
        const label = f + '    ' + (p.name === 'Floor ' + f ? (p.rooms[0]?.title ?? p.name) : p.name)
        const btn = button(
          list,
          label + (f === floor ? ' · Here' : f === b.entryFloor ? ' · Entrance' : ''),
          () => {
            if (car) {
              menu.close()
              make(b, f)
              startCar(f)
              return
            }
            if (f === floor) {
              columns.firstElementChild?.replaceWith(floorMap(r))
              for (const t of list.querySelectorAll('button'))
                t.setAttribute('aria-pressed', String(t === btn))
              target.replaceChildren()
              return
            }
            const dest = make(b, f)
            const preview = floorMap(dest)
            columns.firstElementChild?.replaceWith(preview)
            for (const t of list.querySelectorAll('button'))
              t.setAttribute('aria-pressed', String(t === btn))
            target.replaceChildren()
            button(
              target,
              'Travel to floor ' + f,
              () => {
                menu.close()
                if (!go(exitFor(dest) ?? returnAt, f)) notify('This floor is unavailable.')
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
      'Exit to the Mall',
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
        return player.x > liftEdge(r) + 0.52 && riding?.phase === 'waiting'
          ? 'Choose a floor'
          : undefined
      if (onCore === 'stairs') return
      if (
        r.floor !== 'Loft' &&
        Math.hypot(player.x - liftEdge(r), player.z - r.zCore) < 1.94 &&
        looking(liftEdge(r), r.zCore)
      )
        return doorsOpen > 0.4 ? undefined : 'Call elevator'
      if (
        exitFor(r) &&
        Math.abs(player.x) < 1.65 &&
        Math.abs(player.z - r.bridge) < 2.34 &&
        looking(0, r.bridge)
      )
        return 'Step outside'
      return
    }
    const { door, d } = nearest()
    if (d > 3.25 || !looking(door.x, door.z)) return
    return openNow(door.building) ? 'Enter ' + door.label : door.label + ' · Closed'
  }
  function interact() {
    if (!prompt()) return false
    if (current && onCore === 'lift') {
      floors('lift')
      return true
    }
    if (current && prompt() === 'Call elevator') {
      const { floor, building } = current
      riding = {
        code: building.code,
        from: floor,
        to: floor,
        passengers: [],
        progress: 0,
        offset: 0,
        phase: 'opening',
        scene: get(current).shaft.lift,
      }
      rideTime = 0
      return true
    }
    const { door } = nearest()
    if (!current && !openNow(door.building)) {
      notify('Closed · ' + openingLabel(door.building, climate.date))
      return true
    }
    approach = 0
    autoWalk = true
    return true
  }
  function jump(date: string, hour: number) {
    if (riding && ['moving', 'closing', 'arrived'].includes(riding.phase)) {
      notify('Wait for the elevator to stop.')
      return false
    }
    if (current && !isOpen(current.building, date, hour)) {
      if (!confirm(current.building.name + ' will be closed. Step outside and change the time?'))
        return false
      leave()
    }
    return true
  }
  function restore(code?: string, floor?: string) {
    const door = doors.find(
      (d) => d.building.code === code && (floor === 'Loft' ? d.floor === 'Loft' : d.floor !== 'Loft'),
    )
    if (code && (!door || !floor || !door.building.floors.includes(floor) || !openNow(door.building)))
      return false
    if (door) {
      go(doors.find((d) => d.code === code && d.floor === floor) ?? door, floor)
      return current?.floor === floor && current?.building === door.building
    }
    leave()
    return true
  }
  return {
    floors,
    directory,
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
      return !current && portal && distance(player, portal) < 27
        ? (cache.get(key(portal.building, portal.floor))?.room ?? null)
        : null
    },
    get landing() {
      if (!current || onCore !== 'stairs' || !flightDir) return null
      const f = between(current, flightDir)
      if (!f) return null
      return cache.get(key(current.building, f.floor))?.room ?? null
    },
    get shaft() {
      return current ? get(current).shaft : null
    },
    get linked() {
      const d = connector()
      return d ? (cache.get(key(d.building, d.floor))?.room ?? null) : null
    },
    get ride() {
      return riding
    },
    get core() {
      return onCore
    },
    get busy() {
      return !!riding && ['moving', 'closing', 'arrived'].includes(riding.phase)
    },
  }
}
export type District = ReturnType<typeof district>
