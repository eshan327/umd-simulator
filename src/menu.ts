import {
  Sun,
  Camera,
  Landmark,
  CloudFog,
  CloudRain,
  Snowflake,
  Link,
  RotateCcw,
  Footprints,
  createIcons,
  createElement,
  Map,
  Mouse,
  Settings,
  X,
  Maximize,
  Volume2,
  VolumeX,
  Minimize,
  Eye,
  ArrowUpRight,
  ArrowRight,
} from 'lucide'
import extents from './extents.json' with { type: 'json' }
import skyline from './skyline.json' with { type: 'json' }
import { campusDrive, crossings, trackStations, stampRamp } from './northSite.ts'
import { extraPaving } from './extension'
import { buildings as halls } from './campus'
import { arrivals, type Walker } from './world'
import paving from '../study/data/paving.json' with { type: 'json' }
import buildings from '../study/data/buildings.json'
import canopy from '../study/data/canopy.json'
import pads from '../study/data/pads.json'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const input = (id: string) => el<HTMLInputElement>(id)
export const value = (id: string) => Number(input(id).value)
export const menu = el<HTMLDialogElement>('menu')
// Some browsers restrict storage for local files. Keep session choices in memory there.
const session = new globalThis.Map<string, string>()
export function preference(id: string) {
  if (session.has(id)) return session.get(id)
  try {
    return localStorage.getItem('mall.' + id)
  } catch {
    return null
  }
}
function remember(id: string, value: string) {
  session.set(id, value)
  try {
    localStorage.setItem('mall.' + id, value)
  } catch {
    /* Session choices remain available. */
  }
}
let timer = 0
export function notify(msg: string, timeout = 2300) {
  window.clearTimeout(timer)
  el('notice').hidden = !msg
  el('notice').textContent = msg
  if (timeout) timer = window.setTimeout(() => (el('notice').hidden = true), timeout)
}
// Both plans use the same north-up geometry. Keep the multiple-door
// buildings’ codes in their footprints, clear of the individual sills.
export function buildingLabel(h: { code: string; x: number; z: number }) {
  if (h.code === 'SSU') return { x: -216, z: -242 }
  if (h.code === 'ESJ') return { x: 49, z: -116 }
  return h
}
type MapDoor = {
  x: number
  z: number
  code: string
  floor: string
  label: string
  opening?: { accessible: boolean }
}
export function entranceColor(d: MapDoor) {
  if (d.code === 'SSU') return '#086256'
  if (!d.opening) return
  return d.opening.accessible ? '#086256' : '#804819'
}
const background = skyline.filter(({ outer }) =>
  outer.some(
    ([x, z]) =>
      x >= extents.minimap.west &&
      x <= extents.minimap.east &&
      z >= extents.minimap.north &&
      z <= extents.minimap.south,
  ),
)

export function paintCampus(ctx: CanvasRenderingContext2D) {
  const paint = (features: { xy: number[][][] }[], fill: string) => {
    ctx.fillStyle = fill
    for (const f of features) {
      ctx.beginPath()
      f.xy.forEach((ring) => {
        ring.forEach(([x, n], i) => (i ? ctx.lineTo(x, n) : ctx.moveTo(x, n)))
        ctx.closePath()
      })
      ctx.fill('evenodd')
    }
  }
  ctx.fillStyle = '#d7dfc9'
  const { west, east, north, south } = extents.minimap
  ctx.fillRect(west, -south, east - west, south - north)
  paint(extraPaving, '#fffbef')
  paint(paving, '#fffbef')
  function stripe(points: number[][], width: number, color: string) {
    ctx.beginPath()
    points.forEach(([x, z], i) => (i ? ctx.lineTo(x, -z) : ctx.moveTo(x, -z)))
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  stripe(trackStations, 23, '#fffbef')
  stripe(trackStations, 14.7, '#c5c4ba')
  for (const sign of [-1, 1])
    stripe(
      trackStations.map(([x, z, h]) => [x, z + h * sign]),
      0.63,
      '#938d88',
    )
  for (const x of crossings) {
    const { z, slope } = campusDrive(x)
    stripe(
      [
        [x - 8 * slope, z + 8],
        [x + 8 * slope, z - 8],
      ],
      4,
      '#fffef5',
    )
  }
  stripe(stampRamp, 2.8, '#fffbef')
  for (const { outer } of background) {
    ctx.beginPath()
    outer.forEach(([x, z], i) => (i ? ctx.lineTo(x, -z) : ctx.moveTo(x, -z)))
    ctx.fillStyle = outer.some(([x, z]) => x === -160 && z === -207.8) ? '#a06854' : '#ba9c89'
    ctx.fill()
  }
  paint(buildings, '#a06854')
  paint(canopy, '#49654559')
  paint(
    pads.filter((p) => p.id === 49005),
    '#288488',
  )
}
export function mapView(
  player: Pick<Walker, 'x' | 'z' | 'yaw'>,
  select?: (i: number) => void,
  doors: readonly MapDoor[] = [],
) {
  const canvas = el<HTMLCanvasElement>('plan')
  const ctx = canvas.getContext('2d')!
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  // Keep the Mall large on screen. Zoom out only for the edges of the survey.
  const wide = !!select || player.x < -250 || player.x > 177 || Math.abs(player.z) > 83
  const { north } = extents.minimap,
    { west, east, south } = extents.playable
  const scale = wide
      ? Math.min((canvas.width - 60) / (east - west), (canvas.height - 24) / (south - north))
      : 2.1,
    left = wide ? canvas.width / 2 : 549,
    center = wide ? 12 - north * scale : 192
  // Outside the plotted survey retain the same map background.
  ctx.fillStyle = '#d7dfc9'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(scale, 0, 0, -scale, left, center)
  paintCampus(ctx)
  ctx.resetTransform()
  function dot(x: number, z: number, r: number, color: string) {
    ctx.beginPath()
    ctx.arc(x * scale + left, z * scale + center, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  if (select)
    halls.forEach((h) => {
      const { x, z } = buildingLabel(h),
        { code } = h
      const dx = left + scale * x,
        dz = center + scale * z
      ctx.fillStyle = '#fffef4e6'
      ctx.beginPath()
      ctx.rect(dx - 23, dz - 10, 46, 20)
      ctx.fill()
      ctx.fillStyle = '#2d2a26'
      ctx.font = '650 18px Sans3, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(code, dx, dz + 6)
    })
  else
    arrivals.forEach(({ x, z }, i) => {
      dot(x, z - 18, 23, '#272722')
      ctx.fillStyle = '#fffff9'
      ctx.textAlign = 'center'
      ctx.font = '600 26px Sans3'
      ctx.fillText(String(i + 1), left + scale * x, center + scale * (z - 18) + 9)
    })
  // Hit-testing indexes the exact same ordered list as the directory.
  // Use closest distance so neighboring ESJ doors stay individually usable.
  const markers = doors.map((d, i) => ({ d, i, color: entranceColor(d) })).filter((m) => m.color)
  for (const { d, color } of markers) {
    dot(d.x, d.z, 7.8, color!)
    ctx.font = 'bold 12px Sans3, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff'
    ctx.fillText(d.floor, left + d.x * scale, center + d.z * scale + 4)
  }
  function hit(event: MouseEvent) {
    const box = canvas.getBoundingClientRect()
    const x = ((event.clientX - box.left) * canvas.width) / box.width
    const z = ((event.clientY - box.top) * canvas.height) / box.height
    let nearest = -1,
      distance = 13
    for (const { d, i } of markers) {
      const r = Math.hypot(left + d.x * scale - x, center + d.z * scale - z)
      if (r < distance) {
        nearest = i
        distance = r
      }
    }
    return { x, z, nearest }
  }
  canvas.title = ''
  canvas.onmousemove = select
    ? (event) => {
        const { nearest } = hit(event)
        canvas.title = doors[nearest]?.label ?? ''
      }
    : null
  ctx.save()
  ctx.translate(left + scale * player.x, center + scale * player.z)
  ctx.rotate(-player.yaw)
  const cone = ctx.createRadialGradient(0, 0, 6, 0, 0, 93)
  cone.addColorStop(0, '#fb5928bc')
  cone.addColorStop(1, '#fb592800')
  ctx.fillStyle = cone
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, 93, -2.22, -0.92)
  ctx.fill()
  ctx.restore()
  dot(player.x, player.z, 9, '#bc492b')
  canvas.onclick = (event) => {
    const { x, z, nearest } = hit(event)
    if (select) {
      if (nearest >= 0) {
        select(nearest)
        return
      }
      const i = halls.findIndex((hall) => {
        const h = buildingLabel(hall)
        return Math.abs(left + scale * h.x - x) < 25 && Math.abs(center + scale * h.z - z) < 12
      })
      if (i >= 0) select(i)
      return
    }
    const index = arrivals.findIndex(
      (p) => Math.hypot(left + scale * p.x - x, center + scale * (p.z - 18) - z) < 36,
    )
    if (index >= 0) el('locations').querySelectorAll('button')[index].click()
  }
}
export function initMenu(
  player: Walker,
  apply: () => void,
  travel: (i: number) => void,
  run: (mode: string) => void,
  outdoor: () => Pick<Walker, 'x' | 'z' | 'yaw'> = () => player,
) {
  createIcons({
    icons: {
      Sun,
      Camera,
      Landmark,
      CloudFog,
      CloudRain,
      Snowflake,
      Link,
      RotateCcw,
      Footprints,
      Map,
      Mouse,
      Settings,
      Maximize,
      Volume2,
      X,
      Eye,
      ArrowUpRight,
    },
  })
  function tab(name: string) {
    document.querySelectorAll<HTMLElement>('.tab').forEach((a) => (a.hidden = a.id !== name))
    document
      .querySelectorAll<HTMLElement>('[data-tab]')
      .forEach((a) => a.setAttribute('aria-pressed', String(a.dataset.tab === name)))
  }
  document
    .querySelectorAll<HTMLButtonElement>('[data-tab]')
    .forEach((a) => (a.onclick = () => tab(a.dataset.tab!)))
  document.querySelectorAll<HTMLButtonElement>('[data-bench]').forEach(
    (a) =>
      (a.onclick = () => {
        menu.close()
        run(a.dataset.bench!)
      }),
  )
  const paused = () => !el('pause').hidden
  function pause(active: boolean) {
    if (active) {
      document.exitPointerLock?.()
      if (el('hud').hidden) toggle()
      el('welcome').hidden = true
    }
    el('pause').hidden = !active
    if (active) el('resume').focus({ preventScroll: true })
    else el('world').focus({ preventScroll: true })
  }
  el('menuHandle').onclick = () => pause(true)
  for (const id of ['resume', 'options', 'camera', 'light', 'travel', 'buildings'])
    el(id).addEventListener('click', () => pause(false), { capture: true })
  function welcome() {
    if (preference('navigationIntro') || document.body.dataset.panel || menu.open || paused()) return
    remember('navigationIntro', '1')
    const tip = el('welcome')
    tip.hidden = false
    setTimeout(() => (tip.hidden = true), 5900)
  }
  for (const id of ['minimap', 'contact', 'dragOnly', 'reduced', 'contrast', 'large']) {
    const control = input(id)
    const saved = preference(id)
    if (saved !== null) control.checked = saved === '1'
    else if (id === 'reduced') control.checked = matchMedia('(prefers-reduced-motion: reduce)').matches
    const change = () => document.body.classList.toggle(id, control.checked)
    change()
    control.oninput = () => {
      remember(id, control.checked ? '1' : '0')
      change()
    }
  }
  for (const id of [
    'fov',
    'sensitivity',
    'turnSpeed',
    'volume',
    'ambience',
    'steps',
    'meter',
    'water',
    'shadows',
    'pixels',
    'quality',
  ]) {
    const control = input(id)
    if (id !== 'meter') {
      const saved = preference(id)
      if (saved != null) control.value = saved
    }
    control.oninput = () => {
      if (id !== 'meter') remember(id, control.value)
      apply()
    }
  }
  function open(places: boolean, name = 'play') {
    if (menu.open) menu.close()
    document.exitPointerLock?.()
    el('directory').hidden = true
    el('places').hidden = !places
    if (places) el('allPlaces').before(el('plan'))
    el('settings').hidden = places
    if (places) mapView(outdoor())
    else tab(name)
    menu.showModal()
  }
  el('travel').onclick = () => open(true)
  el('options').onclick = () => open(false)
  el('close').onclick = () => menu.close()
  menu.onclick = (e) => {
    if (e.target !== menu || e.detail === 0) return
    const r = menu.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) menu.close()
  }
  menu.onclose = () => el('world').focus({ preventScroll: true })
  el('reset').onclick = () => {
    menu.close()
    travel(1)
  }
  arrivals.forEach((place, i) => {
    const button = document.createElement('button')
    button.innerHTML =
      '<b>' +
      (i + 1) +
      '</b><div><strong>' +
      place.name +
      '</strong><small>' +
      place.description +
      '</small></div>'
    button.append(createElement(ArrowRight))
    button.onclick = () => {
      menu.close()
      travel(i)
    }
    el('locations').append(button)
  })
  el('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('Full screen is unavailable in this window.')
    }
  }
  document.onfullscreenchange = () => {
    const on = !!document.fullscreenElement,
      button = el('fullscreen')
    button.replaceChildren(createElement(on ? Minimize : Maximize))
    button.title = on ? 'Exit full screen' : 'Full screen'
    button.setAttribute('aria-label', button.title)
  }
  if (!document.fullscreenEnabled) el('fullscreen').hidden = true
  let previous = 60
  el('audio').onclick = () => {
    if (value('volume')) {
      previous = value('volume')
      input('volume').value = '0'
    } else input('volume').value = String(previous)
    input('volume').dispatchEvent(new Event('input'))
  }
  function toggle() {
    el('hud').hidden = !el('hud').hidden
    el('reveal').hidden = !el('hud').hidden
    el('stats').hidden = el('hud').hidden || !input('meter').checked
  }
  el('reveal').onclick = toggle
  return { open, toggle, pause, paused, welcome }
}
export function reflectSettings() {
  const muted = !value('volume')
  el('audio').replaceChildren(createElement(muted ? VolumeX : Volume2))
  el('audio').title = muted ? 'Enable sound' : 'Mute sound'
  el('audio').setAttribute('aria-label', el('audio').title)
  for (const id of ['fov', 'sensitivity', 'turnSpeed', 'volume', 'ambience', 'steps'])
    document.querySelector('output[for="' + id + '"]')!.textContent =
      input(id).value + (id === 'fov' ? '°' : '%')
  const auto = input('quality').value === 'auto'
  el<HTMLFieldSetElement>('qualityItems').disabled = auto
  el('qualityHint').textContent = auto
    ? 'Auto balances resolution, shadows and reflections for 30–60 FPS.'
    : 'Manual keeps your choices fixed, even when the frame rate drops.'
  el('stats').hidden = el('hud').hidden || !input('meter').checked
}
