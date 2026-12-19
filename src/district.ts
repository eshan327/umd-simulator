import { guide } from './floorGuide'
import { createInterior } from './interiors'
import { program } from './interiorProgram'
import { climate } from './environment'
import { type CampusBuilding, buildings, isOpen, openingLabel } from './campus'
import { el, menu, notify, mapView } from './menu'
import type { Walker } from './world'

type Interior = ReturnType<typeof createInterior> & { building: CampusBuilding; floor: string }
type Point = { x: number; z: number }
type Door = Point & { yaw: number; building: CampusBuilding; floor: string; label: string }
const doors: Door[] = buildings.map((building) => ({
  ...building,
  building,
  floor: building.entryFloor,
  label: building.name,
}))
const esj = buildings.find((b) => b.code === 'ESJ')!
doors.push(
  { building: esj, x: 21, z: -81, yaw: 0, label: 'Academy Loft', floor: 'Loft' },
  { building: esj, x: 44, z: -81, yaw: 0, label: 'Edward St. John · Ground', floor: 'G' },
)
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const openNow = (b: CampusBuilding) => isOpen(b, climate.date, climate.hour)
export function district(player: Walker, changed: (room: Interior | null) => void) {
  const outsideBlocked = player.blocked,
    outsideSeats = player.seats
  let current: Interior | null = null,
    returnAt: Door = doors[0]
  const section = el('directory')
  const exterior = () => (current ? returnAt : player)
  const nearest = () => {
    let best = doors[0],
      d = Infinity
    for (const door of doors) {
      let m = distance(player, door)
      if (door.building.code === 'ADM' && player.x >= door.x && player.x < 209)
        m = Math.abs(player.z - door.z)
      if (door.building.code === 'KEY' && player.z >= door.z && player.z < 81)
        m = Math.abs(player.x - door.x)
      if (m < d) {
        d = m
        best = door
      }
    }
    return { door: best, d }
  }
  const place = (door: Door, out = false) => {
    const setback = door.building.code === 'MCK' ? 3 : door.floor === door.building.entryFloor ? 1.8 : 0
    for (let offset = out ? 0 : setback; offset <= 4; offset += 0.25)
      for (const side of [0, -1, 1]) {
        const yaw = door.yaw
        if (
          player.place({
            x: door.x + Math.sin(yaw) * offset + Math.cos(yaw) * side * offset,
            z: door.z + Math.cos(yaw) * offset - Math.sin(yaw) * side * offset,
            yaw: out ? yaw + Math.PI : yaw,
            pitch: out ? -0.05 : 0.065,
          })
        )
          return true
      }
    return false
  }
  const leave = () => {
    if (!current) return
    const old = current
    current = null
    player.blocked = outsideBlocked
    player.seats = outsideSeats
    place(returnAt, true)
    changed(null)
    old.dispose()
  }
  function arrive(door: Door) {
    menu.close()
    leave()
    if (!place(door)) notify('This approach is blocked.')
    else {
      changed(null)
      if (!openNow(door.building)) notify('Closed · ' + openingLabel(door.building, climate.date))
    }
  }
  function go(door: Door, floor = door.floor, via?: 'lift' | 'stairs') {
    const b = door.building
    if (!openNow(b)) {
      notify(b.name + ' is closed · ' + openingLabel(b, climate.date))
      return
    }
    if (!b.floors.includes(floor)) return
    const old = current
    const room = Object.assign(createInterior(b, floor), { building: b, floor })
    const landing = via && room.transitions.find((t) => t.kind === via)
    player.blocked = room.blocked
    player.seats = room.seats
    if (!landing || !player.place({ ...landing, yaw: landing.yaw ?? Math.PI, pitch: -0.055 })) {
      if (!player.place(room.spawn)) {
        player.blocked = old?.blocked ?? outsideBlocked
        player.seats = old?.seats ?? outsideSeats
        room.dispose()
        notify('This landing is unavailable.')
        return
      }
    }
    current = room
    returnAt = door
    changed(room)
    old?.dispose()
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
  function directory() {
    special('Campus buildings')
    const map = el('plan')
    section.append(map)
    mapView(exterior(), (i) => arrive(doors[i]))
    const guide = document.createElement('p')
    guide.textContent =
      'Choose an entrance, then press E to go inside. Hours and interiors are simulated.'
    section.append(guide)
    const list = document.createElement('div')
    list.id = 'hallList'
    for (const door of doors) {
      const b = door.building
      const row = button(list, '', () => arrive(door), 'hall')
      const code = document.createElement('b'),
        name = document.createElement('span'),
        hours = document.createElement('small')
      code.textContent = b.code
      name.textContent = door.label
      hours.textContent = openNow(b) ? openingLabel(b, climate.date) : 'Closed'
      row.append(code, name, hours)
      row.dataset.door = b.code + '-' + door.floor
    }
    section.append(list)
  }
  function connector() {
    if (current?.floor !== '1') return
    const code = current.building.code === 'KEY' ? 'TLF' : current.building.code === 'TLF' ? 'KEY' : ''
    return doors.find((d) => d.building.code === code)
  }
  function through() {
    const other = connector()
    if (!other || !current || Math.abs(player.x) > 1.6 || player.z > -current.depth / 2 + 2.5) return
    return other
  }
  function floors(via?: 'stairs' | 'lift') {
    if (!current) {
      directory()
      return
    }
    const { building: b, floor } = current
    special(b.name)
    const sub = document.createElement('p')
    sub.textContent =
      via === 'stairs'
        ? 'Stairs · Choose a landing'
        : via === 'lift'
          ? 'Elevator · Choose a floor'
          : b.code + ' · ' + openingLabel(b, climate.date) + ' · Campus time'
    const columns = document.createElement('div')
    columns.id = 'guideColumns'
    const choices = document.createElement('div')
    columns.append(guide(current, player, b, floor, connector()?.building.code), choices)
    section.append(sub, columns)
    if (floor !== 'Loft') {
      const list = document.createElement('div')
      list.id = 'floors'
      for (const f of b.floors.filter((f) => f !== 'Loft').reverse()) {
        const p = program(b, f)
        const label = f + '   ' + (p.name === 'Floor ' + f ? p.rooms[0].title : p.name)
        const btn = button(
          list,
          label + (f === floor ? ' · You are here' : f === b.entryFloor ? ' · Main entrance' : ''),
          () => {
            menu.close()
            go(returnAt, f, via ?? 'lift')
          },
          'floor',
        )
        btn.disabled = f === floor
        btn.dataset.floor = f
      }
      choices.append(list)
    }
    if (b.code === 'ESJ') {
      const note = document.createElement('p')
      note.textContent = 'The Academy Loft has a separate entrance on the Mall.'
      section.append(note)
    }
    const back = button(
      section,
      'Exit to the Mall',
      () => {
        menu.close()
        leave()
      },
      'primary',
    )
    back.id = 'exitHall'
    button(section, 'All buildings', directory)
  }
  function transition() {
    if (!current) return
    return current.transitions
      .filter((t) => distance(t, player) < 2.3)
      .sort((a, b) => distance(a, player) - distance(b, player))[0]
  }
  function prompt() {
    const next = through()
    if (next) return 'Continue to ' + next.label
    if (current) return transition()?.label
    const { door, d } = nearest()
    if (d > 4.25) return
    return openNow(door.building) ? 'Enter ' + door.label : door.label + ' · Closed'
  }
  function interact() {
    if (current) {
      const other = through()
      if (other) {
        go(other)
        if (current.building === other.building)
          player.place({ x: 0, z: -current.depth / 2 + 0.95, yaw: Math.PI, pitch: -0.04 })
        return true
      }
      const t = transition()
      if (!t) return false
      if (t.kind === 'exit') leave()
      else floors(t.kind)
      return true
    }
    const { door, d } = nearest()
    if (d > 4.25) return false
    go(door)
    return true
  }
  function jump(date: string, hour: number) {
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
      go(door, floor)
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
    get room() {
      return current
    },
  }
}
export type District = ReturnType<typeof district>
