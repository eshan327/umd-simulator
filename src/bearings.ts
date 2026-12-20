import { indoorRoute } from './indoorRoute'
import { buildings } from './campus'
import type { District } from './district'
import type { Walker } from './world'
import type { Level } from './transit'
import extents from './extents.json' with { type: 'json' }
import { el, paintCampus, buildingLabel, entranceColor } from './menu'

const tau = Math.PI * 2
function layer(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
function disk(c: CanvasRenderingContext2D, x: number, z: number, r: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, z, r, 0, tau)
  c.fill()
}

// The canvas is always north up. Repaint only on a change in position,
// orientation, lens or target. Nothing here needs a second Three.js camera.
export function bearings(campus: District, player: Walker) {
  const c = el<HTMLCanvasElement>('radar').getContext('2d')!
  const { west, east, north, south } = extents.minimap
  const streets = layer(2 * (east - west), 2 * (south - north))
  streets.setTransform(2, 0, 0, -2, -2 * west, -2 * north)
  paintCampus(streets)
  const floors = new WeakMap<Level, HTMLCanvasElement>()
  function floor(room: Level) {
    let cached = floors.get(room)
    if (cached) return cached
    // Sample the same collision function as the full-size floor guide, once
    // per occupied level. A pixel covers 25 cm; include slender partitions.
    const p = layer(Math.ceil(room.width * 4 + 48), Math.ceil(room.depth * 4 + 48))
    const ox = p.canvas.width / 2,
      oy = p.canvas.height / 2
    p.fillStyle = '#f8f3e3'
    for (let j = 0; j < p.canvas.height; j++) {
      let start = -1
      for (let i = 0; i < p.canvas.width; i++) {
        if (!room.blocked((i - ox) / 4, (j - oy) / 4, 0.094)) {
          if (start < 0) start = i
        } else if (start >= 0) {
          p.fillRect(start, j, i - start, 1)
          start = -1
        }
      }
    }
    cached = p.canvas
    floors.set(room, cached)
    return cached
  }
  const text = (node: HTMLElement, label: string) => {
    if (node.textContent !== label) node.textContent = label
  }
  function update(area: string, running: boolean) {
    const room = campus.room
    const pin = campus.waypoint()
    if (!pin || route?.level !== room) route = undefined
    const unpin = el('unpin')
    unpin.hidden = !pin
    if (pin)
      text(
        unpin.querySelector('span')!,
        pin.label + ' · ' + Math.round(Math.hypot(pin.x - player.x, pin.z - player.z)) + ' m',
      )
    text(el('locality'), area)
    text(el('localTime'), el('clock').textContent!)
    const mph = Math.round(Math.hypot(player.vx, player.vz) * 2.23694)
    text(
      el('motion'),
      player.scooter ? 'Scooter · ' + mph + ' mph' : player.seat ? 'Seated' : running ? 'Running' : 'On foot',
    )
    text(el('ride').querySelector('span')!, player.scooter ? 'Dismount' : 'Summon scooter')
    text(el('pace').querySelector('span')!, player.runLock ? 'Switch to walking' : 'Switch to running')
    el('ride').hidden = !!room || !!player.seat
    el('pace').hidden = !!player.seat || player.scooter
  }
  let route: { level: Level; x: number; z: number; trace: ReturnType<typeof indoorRoute> } | undefined
  let lastView = ''
  function draw(fov: number, aspect: number) {
    const { x, z, yaw } = player,
      room = campus.room,
      pin = campus.waypoint()
    const state = [room?.building.code, room?.floor, x, z, yaw, fov, aspect, pin?.x, pin?.z].join('/')
    if (state === lastView) return
    lastView = state
    const scale = room ? 9 : 1.9,
      turn = room ? campus.portal!.yaw : 0
    const cos = Math.cos(turn),
      sin = Math.sin(turn)
    const project = (u: number, v: number) => [
      ((u - x) * cos + (v - z) * sin) * scale,
      ((v - z) * cos - (u - x) * sin) * scale,
    ]
    c.setTransform(1, 0, 0, 1, 220, 220)
    c.fillStyle = room ? '#8b877b' : '#d7dfc9'
    c.fillRect(-220, -220, 440, 440)
    c.save()
    c.rotate(-turn)
    c.scale(scale, scale)
    c.translate(-x, -z)
    if (room) {
      const img = floor(room)
      c.drawImage(img, -img.width / 8, -img.height / 8, img.width / 4, img.height / 4)
      if (pin && !campus.core && !player.seat) {
        if (route?.level !== room || route.x !== pin.x || route.z !== pin.z)
          route = { level: room, x: pin.x, z: pin.z, trace: indoorRoute(room, pin) }
        c.beginPath()
        c.moveTo(x, z)
        route.trace(player, (u, v) => c.lineTo(u, v))
        c.lineCap = 'round'
        c.lineJoin = 'round'
        c.lineWidth = 1.25
        c.strokeStyle = '#fffaf0'
        c.stroke()
        c.lineWidth = 0.79
        c.strokeStyle = '#995410'
        c.stroke()
      }
    } else {
      c.drawImage(streets.canvas, west, north, east - west, south - north)
      for (const d of campus.doors) {
        const ink = entranceColor(d)
        if (!ink) continue
        disk(c, d.x, d.z, 6.6, '#fff')
        disk(c, d.x, d.z, 5.6, ink)
      }
    }
    c.restore()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const labels: { x: number; z: number; half: number }[] = []
    function label(u: number, v: number, name: string, ink: string) {
      const [a, b] = project(u, v),
        r = Math.hypot(a, b)
      if (r > 175 || r < 38 || (b < -154 && Math.abs(a) < 36)) return
      c.font = '700 29px Sans3, sans-serif'
      const half = c.measureText(name).width / 2 + 4
      if (
        Math.hypot(Math.max(0, Math.abs(a) - half), b) < 35 ||
        labels.some((p) => Math.abs(p.x - a) < half + p.half && Math.abs(p.z - b) < 33)
      )
        return
      labels.push({ x: a, z: b, half })
      c.strokeStyle = '#fffdf3'
      c.lineWidth = 6
      c.lineJoin = 'round'
      c.strokeText(name, a, b)
      c.fillStyle = ink
      c.fillText(name, a, b)
    }
    if (room) {
      for (const t of room.transitions) {
        if (t.kind === 'exit' && room.floor !== campus.portal?.floor) continue
        label(
          t.x,
          t.z,
          t.kind === 'stairs' ? 'Stairs' : t.kind === 'lift' ? 'Lift' : t.accessible ? 'Access' : 'Exit',
          '#235850',
        )
      }
    } else
      for (const h of buildings) {
        const p = buildingLabel(h)
        label(p.x, p.z, h.code, '#4a2b24')
      }
    c.save()
    c.rotate(-yaw - turn)
    const angle = Math.atan(Math.tan((fov * Math.PI) / 360) * aspect)
    const cone = c.createRadialGradient(0, 0, 12, 0, 0, 160)
    cone.addColorStop(0, '#b61f1e80')
    cone.addColorStop(1, '#b61f1e00')
    c.fillStyle = cone
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 160, -Math.PI / 2 - angle, -Math.PI / 2 + angle)
    c.fill()
    c.fillStyle = '#b61720'
    c.strokeStyle = '#fff'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(0, -28)
    c.lineTo(19, 19)
    c.lineTo(0, 12)
    c.lineTo(-19, 19)
    c.closePath()
    c.stroke()
    c.fill()
    c.restore()
    if (pin) {
      const [a, b] = project(pin.x, pin.z)
      const k = Math.min(1, 169 / Math.hypot(a, b))
      disk(c, a * k, b * k, 16, '#302820')
      disk(c, a * k, b * k, 10, '#ffc547')
    }
    disk(c, 0, -194, 22, '#242821')
    c.fillStyle = '#fffdf0'
    c.font = '700 29px Sans3, sans-serif'
    c.fillText('N', 0, -193)
  }
  return { draw, update }
}
