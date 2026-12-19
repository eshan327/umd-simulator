import type { Interior } from './interiors'
import type { Walker } from './world'
import { todaysMeetings } from './studentCourses'
import { climate } from './environment'
import type { CampusBuilding } from './campus'

// Survey the walkable scene itself so chairs, counters and the gallery railing
// appear on the schematic without shipping a source plan or a second layout.
export function guide(
  room: Interior,
  player: Walker,
  b: CampusBuilding,
  floor: string,
  link?: string,
  preview = false,
) {
  const view = document.createElement('div')
  view.id = 'floorGuide'
  const map = document.createElement('canvas')
  map.width = 1040
  map.height = Math.round(Math.max(506, Math.min(766, (982 * (room.depth + 7)) / (room.width + 1))))
  const ctx = map.getContext('2d')!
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
  const text = (x: number, z: number, str: string, w: number, color: string) => {
    ctx.font = '600 22px Sans3'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    const width = Math.min(ctx.measureText(str).width + 18, w)
    if (width < 50) return
    const left = Math.max(6, Math.min(1034 - width, X(x) - width * 0.5))
    const top = Math.max(7, Math.min(map.height - 42, Z(z) - 16))
    ctx.beginPath()
    ctx.rect(left, top, width, 32)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.fillText(str, left + width * 0.5, top + 16, width - 10)
  }
  const labels = new Set<string>()
  for (const m of room.markers) {
    if (m.w < (/^\d{4}$/.test(m.label) ? 4 : 5) || m.d < 3.8) continue
    const caption =
      b.code === 'TYD' && floor === 'G' && m.label === 'Lecture hall' ? '0130 · Lecture hall' : m.label
    labels.add(caption)
    text(m.x, m.z, caption, m.w * scale - 4, '#243840f5')
  }
  const entrance = floor === b.entryFloor || floor === 'Loft' || (b.code === 'ESJ' && floor === 'G')
  for (const t of room.transitions) {
    if (t.kind === 'exit') {
      if (entrance) text(0, room.bridge + 1.98, 'Mall', 110, '#305344')
      continue
    }
    const sign = t.kind === 'lift' ? 1 : -1
    text(sign * room.aisle, room.zCore, t.label, Math.min(124, scale * room.aisle * 1.25), '#305344')
  }
  if (link) text(0, -room.depth / 2 + 1, link, 115, '#2e6459')
  if (!preview) {
    ctx.translate(X(player.x), Z(player.z))
    ctx.rotate(-player.yaw)
    ctx.fillStyle = '#ce4126'
    ctx.strokeStyle = '#fffbec'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(0, -22)
    ctx.lineTo(15, 15)
    ctx.lineTo(0, 9)
    ctx.lineTo(-15, 15)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  map.setAttribute(
    'aria-label',
    (preview ? 'Floor ' + floor : 'Your position in ' + room.zone(player.x, player.z)) +
      '. Nearby rooms include ' +
      Array.from(labels).join(', '),
  )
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
  view.append(zoom)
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
