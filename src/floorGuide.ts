import { program } from './interiorProgram'
import type { Interior } from './interiors'
import type { Walker } from './world'
import type { CampusBuilding } from './campus'
import { entryFor, floorRooms, roomMatches, words, type RoomChoice } from './roomCatalog'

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
  // Frame the actual perimeter. An off-centre entrance (notably HJP)
  // can otherwise leave almost half of the guide empty.
  const { wings } = program(b, floor).mapped
  const left = Math.min(...wings.map((w) => w[0])),
    right = Math.max(...wings.map((w) => w[2]))
  const back = Math.min(...wings.map((w) => w[1])),
    front = Math.max(...wings.map((w) => w[3])) + 4.2
  const width = right - left + 1,
    depth = front - back + 1
  base.width = 1040
  base.height = Math.round(Math.max(506, Math.min(766, (982 * depth) / width)))
  const map = base.cloneNode() as HTMLCanvasElement
  const ctx = base.getContext('2d')!
  const scale = Math.min(996 / width, (map.height - 44) / depth)
  const cx = 520 - ((right + left) * scale) / 2,
    cy = map.height / 2 - ((front + back) * scale) / 2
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
  const entrance = floor === entryFor(b, floor)
  for (const t of room.transitions) {
    if (t.kind === 'exit') {
      if (t.doorId) text(t.x, t.z, t.label, 224, '#305344')
      else if (entrance)
        text(
          0,
          room.bridge + 1.98,
          b.code === 'ESJ' && floor === 'G'
            ? 'Mall · accessible'
            : b.code === 'SSU'
              ? floor === 'G'
                ? 'Southeast'
                : 'Main entrance'
              : 'Mall',
          220,
          '#305344',
        )
      continue
    }
    const x = t.kind === 'lift' ? room.liftX + room.coreSign * 0.92 : room.stairX - room.coreSign * 0.92
    text(x, room.zCore, t.label, 124, '#305344')
  }
  if (link) text(0, -room.depth / 2 + 1, link, 115, '#2e6459')
  const choices = floorRooms(b, floor)
  // Lobby names may repeat the room title. The room marker comes first.
  const markers = new Map<string, Interior['markers'][number]>()
  for (const m of room.markers) if (!markers.has(m.label)) markers.set(m.label, m)
  for (const c of choices) {
    const m = markers.get(c.marker)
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
  const pos = preview ? b.code + ' · Floor ' + floor : 'Your position in ' + room.zone(player.x, player.z)
  const pen = map.getContext('2d')!
  let matches: RoomChoice[] = []
  // Keep seats, walls and labels cached while typing. Only the highlight and
  // the position arrow have to be redrawn. A leader locates very small rooms.
  function paint() {
    const c = matches[Number(list.value)]
    const m = c && markers.get(c.marker)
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
      const offset = (y > map.height / 2 ? -1 : 1) * Math.max(75, d / 2 + 38)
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
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      search.closest('dialog')?.close()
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
  const info = document.createElement('p')
  info.textContent = preview
    ? 'Floor ' + floor + ' · ' + b.name
    : 'You’re in ' + room.zone(player.x, player.z) + ' · Floor ' + floor
  view.append(info)
  return view
}
