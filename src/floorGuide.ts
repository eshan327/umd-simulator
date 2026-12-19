import type { Interior } from './interiors'
import type { Walker } from './world'
import { todaysMeetings } from './studentCourses'
import { climate } from './environment'
import type { CampusBuilding } from './campus'

// Survey the walkable scene itself so chairs, counters and the gallery railing
// appear on the schematic without shipping a source plan or a second layout.
export function guide(room: Interior, player: Walker, b: CampusBuilding, floor: string, link?: string) {
  const view = document.createElement('div')
  view.id = 'floorGuide'
  const map = document.createElement('canvas')
  map.width = 1040
  map.height = 546
  const ctx = map.getContext('2d')!
  const scale = Math.min(996 / (room.width + 1), 494 / (room.depth + 7))
  const cx = 520,
    cy = 253
  const X = (x: number) => cx + x * scale,
    Z = (z: number) => cy + z * scale
  ctx.fillStyle = '#22343c'
  ctx.fillRect(0, 0, 1040, 546)
  const cell = 4
  ctx.fillStyle = '#e7dec9'
  for (let y = 8; y < 540; y += cell)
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
    const top = Math.max(7, Math.min(502, Z(z) - 16))
    ctx.beginPath()
    ctx.roundRect(left, top, width, 32, 5)
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = 'white'
    ctx.fillText(str, left + width * 0.5, top + 16, width - 10)
  }
  const labels = new Set<string>()
  for (const m of room.markers) {
    if (m.w < 5 || m.d < 3.8) continue
    labels.add(m.label)
    text(m.x, m.z, m.label, m.w * scale - 4, '#243840f5')
  }
  for (const t of room.transitions)
    text(t.x, t.z, t.kind === 'exit' ? 'Outside' : t.label, 125, '#2e6459')
  if (link) text(0, -room.depth / 2 + 1, link, 115, '#2e6459')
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
  map.setAttribute(
    'aria-label',
    'Your position in ' +
      room.zone(player.x, player.z) +
      '. Nearby rooms include ' +
      Array.from(labels).join(', '),
  )
  view.append(map)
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
    : 'You’re in ' + room.zone(player.x, player.z) + ' · Floor ' + floor
  view.append(info)
  return view
}
