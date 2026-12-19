import type { Interior } from './interiors'
import type { Walker } from './world'
import { todaysMeetings } from './studentCourses'
import { climate } from './environment'
import type { CampusBuilding } from './campus'
import { program } from './interiorProgram'
import { huddleRooms } from './huddle'

// Index the small, immutable floor programs. Searching across the district
// never has to build a 3D floor or evict the one the player is standing on.
export type RoomChoice = {
  floor: string
  marker: string
  label: string
  number: string
  terms: string
  note: string
}
const catalog = new Map<string, RoomChoice[]>()
const order = new Intl.Collator('en', { numeric: true })
export function words(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f.’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
const aliases: Record<string, string> = {
  'HJP 1126': 'ISSS',
  'TYD 3104': 'GVPT',
  'TYD 3140': 'GVPT',
  'MIT 1113': 'registrar',
  'MCK 1135': 'coffee',
  'MCK 1103': 'adaptive',
  'MCK 1100A': 'recording',
}
export function floorRooms(b: CampusBuilding, floor: string) {
  const id = b.code + '-' + floor
  const known = catalog.get(id)
  if (known) return known
  const plan = program(b, floor)
  const choices: RoomChoice[] = []
  function add(marker: string, label = marker, note = '', extra = '') {
    const number = /^[A-Z]?\d{4}[A-Z]?\b/.exec(label)?.[0] ?? ''
    const terms = words([label, extra, aliases[b.code + ' ' + number]].join(' '))
    choices.push({ floor, marker, label, number, terms, note })
  }
  for (const r of plan.rooms) {
    if (r.title === 'Huddle rooms') {
      for (const h of huddleRooms) add(h.number, h.number + ' · Huddle room', h.places + ' seats')
    } else if (r.style === 'auditorium') {
      const hall = r.title === plan.halls?.east?.number ? plan.halls.east : plan.halls?.west
      if (hall)
        add(r.title, hall.number + ' · Lecture hall', hall.capacity + ' seats', 'auditorium classroom')
    } else if (r.teaching) add(r.title, r.title + ' · Classroom', r.teaching.capacity + ' seats')
    else {
      const lib = plan.plan.suites.find((s) => s.title === r.title)?.lib
      add(r.title, r.title, lib?.access, lib?.kind)
    }
  }
  const hub = plan.halls?.hub
  if (hub)
    add(hub.number + ' · Lecture hall', undefined, hub.capacity + ' seats', 'auditorium classroom')
  if (b.code === 'MCK') {
    if (floor === '1') {
      add('Library Services Desk')
      add('Open study')
    } else if (floor === '2') add('Covered portico')
    else if (floor !== '4') add('Quiet study')
  }
  // The floor theme is a lobby marker. Never let it stand in for the actual
  // numbered room (e.g. the second "0130" at the Tydings landing).
  if (
    !hub &&
    !plan.loft &&
    id !== 'TYD-G' &&
    !choices.some((r) => r.label.endsWith(' · ' + plan.name))
  ) {
    add(plan.name, id === 'MCK-1' || /landing$/i.test(plan.name) ? plan.name : plan.name + ' · Landing')
  }
  choices.sort((a, b) => order.compare(a.label, b.label))
  catalog.set(id, choices)
  return choices
}

/** A full number picks the room itself before any lettered subdivisions. */
export function roomMatches(b: CampusBuilding, query: string, floor?: string) {
  const code = b.code.toLowerCase()
  const name = words(b.name).split(' ')
  const terms = words(query)
    .replace(new RegExp('^' + code + '(?=b?\\d)'), code + ' ')
    .split(' ')
  const tokens = terms
    .filter((t) => t && t !== code && t !== b.id && (!name.includes(t) || (floor && terms.length === 1)))
    .map((t) => t.replace(/^(room|carrel|classroom|restroom|lab|booth|lounge)s$/, '$1'))
    .map((t) => (['toilet', 'bathroom', 'wc'].includes(t) ? 'restroom' : t))
  if (!tokens.length || (!floor && tokens.join('').length < 2)) return []
  const entries = floor ? floorRooms(b, floor) : b.floors.flatMap((f) => floorRooms(b, f))
  const results = entries.filter((r) => tokens.every((t) => (' ' + r.terms).includes(' ' + t)))
  const number = tokens.find((t) => /^[a-z]?\d{4}[a-z]?$/.test(t))
  if (number && results.some((r) => r.number.toLowerCase() === number))
    return results.filter((r) => r.number.toLowerCase() === number)
  return results
}

// Survey the walkable scene itself so chairs, counters and the gallery railing
// appear on the schematic without shipping a source plan or a second layout.
export function guide(
  room: Interior,
  player: Walker,
  b: CampusBuilding,
  floor: string,
  link?: string,
  preview = false,
  selected?: RoomChoice,
  onSelect?: (choice?: RoomChoice) => void,
) {
  const view = document.createElement('div')
  view.id = 'floorGuide'
  const base = document.createElement('canvas')
  base.width = 1040
  base.height = Math.round(Math.max(506, Math.min(766, (982 * (room.depth + 7)) / (room.width + 1))))
  const map = base.cloneNode() as HTMLCanvasElement
  const ctx = base.getContext('2d')!
  const scale = Math.min(996 / (room.width + 1), (map.height - 44) / (room.depth + 7))
  const cx = 520,
    cy = map.height / 2 - 15
  const X = (x: number) => cx + x * scale,
    Z = (z: number) => cy + z * scale
  ctx.fillStyle = '#d4d0c4'
  ctx.fillRect(0, 0, map.width, map.height)
  const cell = 4
  ctx.fillStyle = '#fffcf4'
  for (let y = 8; y < map.height - 7; y += cell)
    for (let x = 8; x < 1032; x += cell) {
      const u = (x - cx) / scale,
        v = (y - cy) / scale
      if (!room.blocked(u, v, 0.042)) ctx.fillRect(x, y, cell, cell)
    }
  ctx.fillStyle = '#9b6b56'
  for (const seat of room.seats) ctx.fillRect(X(seat.x) - 3, Z(seat.z) - 3, 6, 6)
  const boxes: { left: number; top: number; width: number }[] = []
  const text = (x: number, z: number, str: string, w: number, color: string) => {
    ctx.font = '600 22px Sans3'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    const width = Math.min(ctx.measureText(str).width + 18, w)
    if (width < 48 || ctx.measureText(str).width > (width - 10) * 1.25) return
    const left = Math.max(6, Math.min(1034 - width, X(x) - width * 0.5))
    const top = Math.max(7, Math.min(map.height - 42, Z(z) - 16))
    if (
      boxes.some(
        (r) => Math.abs(r.top - top) < 37 && left < r.left + r.width + 5 && r.left < left + width + 5,
      )
    )
      return
    boxes.push({ left, top, width })
    ctx.beginPath()
    ctx.rect(left, top, width, 32)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.fillText(str, left + width * 0.5, top + 16, width - 10)
  }
  const entrance = floor === b.entryFloor || floor === 'Loft' || (b.code === 'ESJ' && floor === 'G')
  for (const t of room.transitions) {
    if (t.kind === 'exit') {
      if (entrance) text(0, room.bridge + 1.98, 'Mall', 110, '#305344')
      continue
    }
    const sign = t.kind === 'lift' ? 1 : -1
    text(sign * room.aisle, room.zCore, t.label, 124, '#305344')
  }
  if (link) text(0, -room.depth / 2 + 1, link, 115, '#2e6459')
  const choices = floorRooms(b, floor)
  const markers = new Map(choices.map((c) => [c, room.markers.find((m) => m.label === c.marker)]))
  for (const [c, m] of markers) {
    if (!m || m.d * scale < 31) continue
    const w = m.w * scale - 4
    const caption = c.number && ctx.measureText(c.label).width + 18 > w ? c.number : c.label
    text(m.x, m.z, caption, w, '#243840f5')
  }
  const finder = document.createElement('div')
  finder.className = 'floorFinder'
  const search = document.createElement('input')
  search.id = 'findFloorRoom'
  search.type = 'search'
  search.placeholder = 'Find on floor ' + floor
  search.setAttribute('aria-label', 'Find a room or service on floor ' + floor)
  const list = document.createElement('select')
  list.setAttribute('aria-label', 'Rooms on floor ' + floor)
  const note = document.createElement('small')
  note.setAttribute('role', 'status')
  finder.append(search, list, note)
  const pos = preview
    ? b.code + ' · Floor ' + floor
    : 'Your position in ' + room.zone(player.x, player.z)
  const pen = map.getContext('2d')!
  let matches: RoomChoice[] = []
  // Keep seats, walls and labels cached while typing. Only the highlight and
  // the position arrow have to be redrawn. A leader locates very small rooms.
  function paint() {
    const c = matches[Number(list.value)]
    const m = markers.get(c)
    pen.drawImage(base, 0, 0)
    note.textContent = c
      ? [matches.length > 1 ? matches.indexOf(c) + 1 + ' of ' + matches.length : '', c.label, c.note]
          .filter(Boolean)
          .join(' · ')
      : matches.length
        ? ''
        : 'No matches on floor ' + floor + '.'
    map.setAttribute('aria-label', pos + (c ? '. Selected ' + c.label : ''))
    if (m) {
      const x = X(m.x),
        y = Z(m.z),
        w = m.w * scale,
        d = m.d * scale
      pen.fillStyle = '#ffc85099'
      pen.strokeStyle = '#90231b'
      pen.lineWidth = 5
      pen.fillRect(x - w / 2, y - d / 2, w, d)
      pen.strokeRect(x - w / 2, y - d / 2, w, d)
      const label = c.number || c.marker
      pen.font = '650 30px Sans3'
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      const width = Math.min(510, pen.measureText(label).width + 32)
      const px = Math.max(width * 0.5 + 6, Math.min(map.width - width * 0.5 - 6, x))
      const playerNear =
        !preview && Math.abs(x - X(player.x)) < width * 0.5 + 16 && Math.abs(y - Z(player.z)) < 45
      const offset = (y > cy ? -1 : 1) * Math.max(75, d / 2 + 38)
      const py =
        w > width + 12 && d > 62 && !playerNear ? y : Math.max(25, Math.min(map.height - 25, y + offset))
      pen.beginPath()
      pen.moveTo(x, y)
      pen.lineTo(px, py)
      pen.stroke()
      pen.fillStyle = '#90231b'
      pen.fillRect(px - width * 0.5, py - 23, width, 46)
      pen.fillStyle = 'white'
      pen.fillText(label, px, py, width - 18)
    }
    if (!preview) {
      pen.save()
      pen.translate(X(player.x), Z(player.z))
      pen.rotate(-player.yaw)
      pen.fillStyle = '#ce4126'
      pen.strokeStyle = '#fffbec'
      pen.lineWidth = 4
      pen.beginPath()
      pen.moveTo(0, -22)
      pen.lineTo(15, 15)
      pen.lineTo(0, 9)
      pen.lineTo(-15, 15)
      pen.closePath()
      pen.fill()
      pen.stroke()
      pen.restore()
    }
    onSelect?.(c)
  }
  function filter(initial?: RoomChoice) {
    const filtering = !!words(search.value)
    matches = filtering ? roomMatches(b, search.value, floor) : choices
    list.replaceChildren(
      new Option(
        matches.length
          ? 'Browse ' + matches.length + (matches.length === 1 ? ' place' : ' places')
          : 'No matches',
        '-1',
      ),
    )
    for (const [i, c] of matches.entries()) list.add(new Option(c.label, String(i)))
    list.disabled = !matches.length
    list.value = String(initial ? matches.indexOf(initial) : filtering && matches.length ? 0 : -1)
    paint()
  }
  list.onchange = paint
  search.oninput = () => filter()
  search.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape' && (list.value !== '-1' || search.value)) {
      e.preventDefault()
      e.stopPropagation()
      search.value = ''
      filter()
      return
    }
    if (!matches.length) return
    const delta = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (delta || e.key === 'Enter') {
      e.preventDefault()
      const i = Number(list.value)
      list.value = String(
        i < 0 ? (delta < 0 ? matches.length - 1 : 0) : (i + delta + matches.length) % matches.length,
      )
      paint()
      if (!delta) list.focus()
    }
  }
  filter(selected)
  const zoom = document.createElement('button')
  zoom.className = 'floorZoom'
  zoom.setAttribute('aria-label', 'Enlarge floor plan')
  zoom.setAttribute('aria-pressed', 'false')
  zoom.title = 'Enlarge floor plan'
  zoom.onclick = () => {
    const wide = view.classList.toggle('wide')
    zoom.title = wide ? 'Reduce floor plan' : 'Enlarge floor plan'
    zoom.setAttribute('aria-pressed', String(wide))
    zoom.setAttribute('aria-label', zoom.title)
  }
  zoom.append(map)
  view.append(finder, zoom)
  const slots = todaysMeetings(climate.date)
    .filter((m) => m.building === b.code && m.floor === floor && m.end > climate.hour * 60)
    .sort((a, b) => a.start - b.start)
  const m = slots[0]
  const info = document.createElement('p')
  info.textContent = m
    ? (m.start <= climate.hour * 60 ? 'In session' : 'Up next') +
      ' · ' +
      m.course +
      ' · ' +
      m.building +
      ' ' +
      m.room +
      ' · ' +
      Math.floor(m.start / 60) +
      ':' +
      String(m.start % 60).padStart(2, '0')
    : preview
      ? 'Floor ' + floor + ' · ' + b.name
      : 'You’re in ' + room.zone(player.x, player.z) + ' · Floor ' + floor
  view.append(info)
  return view
}
