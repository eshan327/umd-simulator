import { addDay } from './campus'
import { galleryOpen } from './stampPlan'
import { updatedHallView } from './hallViews'
import { program } from './interiorProgram'
import type { District } from './district'
import { asset } from './assets'
import { climate as live } from './environment'
import { sunsetMinute } from './solar'
import { clamp, campusBounds, northLimit, arrivals, type Walker } from './world'
import { el, input, notify, value, menu } from './menu'

export function explore(
  player: Walker,
  keys: Set<string>,
  setLens: (n: number) => void,
  onJump: () => void,
  travel: (n: number) => void,
  campus: District,
) {
  const { west, east, south } = campusBounds
  let climate = live
  const dayFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  function release() {
    climate = live
  }
  function setTime() {
    const inside = campus.room
    if (climate === live || !campus.jump(climate.date, climate.hour)) return
    if (inside && !campus.room && saved) {
      saved = null
      setLens(value('fov'))
    }
    Object.assign(live, climate)
    release()
    onJump()
    dismiss()
  }
  function adjust(n: number) {
    const minutes = Math.floor(climate.hour * 60 + 0.000001) + n
    goTo(addDay(climate.date, Math.floor(minutes / 1440)), ((minutes + 1440) % 1440) / 60)
  }
  function handleKey(e: KeyboardEvent) {
    if (climate === live) return false
    const native = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement
    if (e.code === 'Escape' || e.code === 'KeyT') {
      e.preventDefault()
      if (!e.repeat) dismiss()
    } else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      if (!e.repeat) setTime()
    } else if (!native && ['ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault()
      adjust((e.code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1))
    }
    return true
  }
  el('setTime').onclick = setTime
  el('earlier').onclick = () => adjust(-1)
  el('later').onclick = () => adjust(1)
  el('clockDetails').onclick = () => {
    const more = el('advanced')
    more.hidden = !more.hidden
    el('clockDetails').setAttribute('aria-expanded', String(!more.hidden))
  }

  const panel = el('inspector'),
    overlay = el<HTMLImageElement>('overlay')
  const snapshot = () => ({
    x: player.x,
    z: player.z,
    yaw: player.yaw,
    pitch: player.pitch,
    seat: player.seat,
  })
  let saved: ReturnType<typeof snapshot> | null = null
  let taking = false,
    overlayURL = ''
  const altitude = input('altitude')
  let height = altitude.valueAsNumber
  function setHeight(meters: number) {
    // Accumulate motion independently of the range input’s discrete 5 cm steps.
    height = clamp(meters, Number(altitude.min), Number(altitude.max))
    altitude.value = String(height)
  }
  const focusWorld = () => el('world').focus({ preventScroll: true })
  const minuteOfDay = (hour: number) => Math.floor(hour * 60 + 1e-6) % 1440
  const format = (hour: number) => {
    const t = minuteOfDay(hour)
    return (
      (Math.floor(t / 60) % 12 || 12) + ':' + String(t % 60).padStart(2, '0') + (t >= 720 ? ' PM' : ' AM')
    )
  }
  const showValue = (id: string, str: string) =>
    (document.querySelector('output[for="' + id + '"]')!.textContent = str)
  const times = document.querySelectorAll<HTMLButtonElement>('[data-hour]')
  let sunsetDate = '',
    sunset = 0
  function presetMinute(button: HTMLButtonElement) {
    if (button.dataset.hour !== 'sunset') return minuteOfDay(Number(button.dataset.hour))
    if (sunsetDate !== climate.date) {
      sunsetDate = climate.date
      sunset = sunsetMinute(sunsetDate)
    }
    return sunset
  }
  const skies = document.querySelectorAll<HTMLButtonElement>('[data-sky]')
  for (const id of ['morning', 'afternoon', 'dusk', 'night'])
    el<HTMLImageElement>(id + 'View').src = asset(id + '.webp')
  function labels() {
    if (document.activeElement !== input('date')) input('date').value = climate.date
    const minute = minuteOfDay(climate.hour)
    input('hour').value = String(minute)
    input('cycle').checked = climate.cycle
    input('season').value = climate.season
    showValue('hour', format(climate.hour))
    el('day').textContent = dayFormat.format(new Date(climate.date + 'T12:00Z'))
    el('timeHint').textContent = 'Paused at ' + format(live.hour)
    times.forEach((b) => b.setAttribute('aria-pressed', String(presetMinute(b) === minute)))
    skies.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sky === climate.sky)))
    showValue('altitude', +value('altitude').toFixed(2) + ' m')
    showValue('lens', value('lens') + '°')
    showValue('opacity', value('opacity') + '%')
  }
  function close() {
    release()
    if (saved) {
      Object.assign(player, saved)
      saved = null
      setLens(value('fov'))
      onJump()
    }
    panel.hidden = overlay.hidden = true
    delete document.body.dataset.panel
    el('camera').setAttribute('aria-expanded', 'false')
    el('light').setAttribute('aria-expanded', 'false')
    focusWorld()
  }
  // Light is a temporary panel while composing a photo. Map and travel
  // still use close() to restore the original walking or seated position.
  function dismiss() {
    if (saved && document.body.dataset.panel === 'light') open(true)
    else close()
  }
  function open(photo: boolean) {
    const id = photo ? 'photo' : 'light'
    if (document.body.dataset.panel === id) {
      dismiss()
      return
    }
    if (photo) release()
    else if (climate === live) {
      climate = { ...live }
      el('advanced').hidden = true
      el('clockDetails').setAttribute('aria-expanded', 'false')
    }
    document.exitPointerLock?.()
    if (el('hud').hidden) el('reveal').click()
    el('frames').hidden = !!campus.room
    altitude.max = campus.room ? '2.35' : '92'
    if (photo && !saved) {
      cancel()
      saved = snapshot()
      setHeight(player.seat ? 1.25 : 1.65)
      input('lens').value = input('fov').value
      player.seat = null
      player.stop()
      el('shareMessage').textContent = ''
    }
    document.body.dataset.panel = id
    panel.hidden = false
    el('daylight').hidden = photo
    el('cameraControls').hidden = !photo
    panel.scrollTop = 0
    el('backToPhoto').hidden = photo || !saved
    overlay.hidden = !saved || !overlayURL
    el('light').setAttribute('aria-expanded', String(!photo))
    el('camera').setAttribute('aria-expanded', String(photo))
    labels()
    focusWorld()
  }
  el('walkAgain').onclick = close
  el('dismiss').onclick = dismiss
  el('backToPhoto').onclick = () => open(true)
  el('light').onclick = () => open(false)
  el('camera').onclick = () => open(true)
  function goTo(date: string, hour: number) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      date < '2000-01-01' ||
      date > '2099-12-31'
    )
      return
    if (climate === live || addDay(date, 0) !== date || !Number.isFinite(hour) || hour < 0 || hour >= 24)
      return
    climate.date = date
    climate.hour = hour
    input('date').value = climate.date
    labels()
  }
  input('date').onchange = () => goTo(input('date').value, climate.hour)
  times.forEach(
    (b) =>
      (b.onclick = () => {
        goTo(climate.date, presetMinute(b) / 60)
      }),
  )
  skies.forEach(
    (b) =>
      (b.onclick = () => {
        climate.sky = b.dataset.sky as typeof climate.sky
        if (climate.sky === 'snow') climate.season = 'winter'
        labels()
      }),
  )
  input('season').oninput = () => {
    climate.season = input('season').value as typeof climate.season
    if (climate.season !== 'winter' && climate.sky === 'snow') climate.sky = 'clear'
    labels()
  }
  input('hour').oninput = () => {
    goTo(climate.date, value('hour') / 60)
  }
  input('cycle').onchange = () => (climate.cycle = input('cycle').checked)
  el('restoreLight').onclick = () => {
    Object.assign(climate, {
      date: '2026-10-14',
      hour: 15.25,
      sky: 'clear',
      season: 'autumn',
      cycle: true,
    })
    labels()
  }
  input('lens').oninput = () => {
    setLens(value('lens'))
    labels()
  }
  altitude.oninput = () => {
    height = altitude.valueAsNumber
    labels()
  }
  input('opacity').oninput = () => {
    overlay.style.opacity = String(value('opacity') / 100)
    labels()
  }
  function clearRef() {
    if (overlayURL) URL.revokeObjectURL(overlayURL)
    overlayURL = ''
    overlay.removeAttribute('src')
    overlay.hidden = true
    input('reference').value = ''
  }
  el('clearReference').onclick = clearRef
  input('reference').onchange = () => {
    const file = input('reference').files?.[0]
    if (!file) return
    clearRef()
    overlayURL = URL.createObjectURL(file)
    overlay.onerror = () => {
      clearRef()
      notify('Choose a readable image.')
    }
    overlay.src = overlayURL
    overlay.hidden = false
    overlay.style.opacity = String(value('opacity') / 100)
  }
  function frame(id: string) {
    if (!saved) return
    const frames: Record<string, [number, number, number, number, number, number]> = {
      air: [185, 22, 1.45, -0.43, 64, 48],
      pool: [79.3, -3.76, 1.556, -0.096, 1.42, 35],
      upper: [-3.59, -2.52, -1.553, -0.12, 1.38, 48],
      front: [-129, 0, 1.58, 0.078, 1.65, 33],
      bronze: [-197.13, 5.22, 0.8, -0.203, 1.62, 39],
    }
    const [x, z, yaw, pitch, meters, lens] = frames[id] ?? [
      saved.x,
      saved.z,
      saved.yaw,
      saved.pitch,
      saved.seat ? 1.25 : 1.65,
      value('fov'),
    ]
    const p = { x, z, yaw, pitch }
    Object.assign(player, p, { seat: null })
    setHeight(meters)
    input('lens').value = String(lens)
    setLens(lens)
    labels()
    onJump()
    focusWorld()
  }
  document
    .querySelectorAll<HTMLButtonElement>('[data-frame]')
    .forEach((b) => (b.onclick = () => frame(b.dataset.frame!)))
  el('capture').onclick = () => {
    taking = true
  }
  function afterRender(canvas: HTMLCanvasElement) {
    if (!taking) return
    taking = false
    canvas.toBlob((blob) => {
      if (!blob) {
        notify('Could not save the photo.')
        return
      }
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'McKeldin-Mall-' + climate.season + '-' + Date.now() + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      notify('Photo saved')
    })
  }
  const share = el('share')
  if (location.protocol === 'file:') share.hidden = true
  share.onclick = async () => {
    const view = [
      player.x,
      player.z,
      player.yaw,
      player.pitch,
      value('altitude'),
      value('lens'),
      climate.hour,
    ]
    const link =
      location.href.split('#')[0] +
      '#view=v2,' +
      view.map((n) => +n.toFixed(4)).join(',') +
      ',' +
      climate.season +
      ',' +
      climate.sky +
      ',0,' + // Reserved field in existing v2 photo links.
      climate.date +
      (campus.room ? ',' + campus.room.building.code + ',' + campus.room.floor : '')
    try {
      await navigator.clipboard.writeText(link)
      el('shareMessage').textContent = 'View link copied.'
    } catch {
      el('shareMessage').textContent = link
    }
  }
  function restore() {
    if (!location.hash.startsWith('#view=')) return
    notify('')
    const values = location.hash.slice(6).split(',')
    const legacy = values[0] !== 'v2'
    if (!legacy) values.shift()
    const [x, z, yaw, pitch, h, fov, hour] = values.slice(0, 7).map(Number)
    if (
      ![10, 11, 13].includes(values.length) ||
      values.some((v) => !v.trim()) ||
      !['0', '1'].includes(values[9]) ||
      (values.length >= 11 &&
        (!/^20\d\d-\d\d-\d\d$/.test(values[10]) ||
          !Number.isFinite(Date.parse(values[10])) ||
          addDay(values[10], 0) !== values[10])) ||
      ![x, z, yaw, pitch, h, fov, hour].every(Number.isFinite) ||
      x < west ||
      x > east ||
      z < northLimit(x) ||
      z > south ||
      !['summer', 'spring', 'autumn', 'winter'].includes(values[7]) ||
      !['clear', 'rain', 'mist', 'snow'].includes(values[8])
    ) {
      notify('This view link is incomplete.')
      return
    }
    if (saved || climate !== live) close()
    const previous = { ...climate }
    Object.assign(climate, {
      date: values[10] ?? '2026-10-14',
      hour: clamp(hour, 0, 23.999999),
      season: values[7],
      sky: values[8],
      cycle: false,
    })
    if (!campus.restore(values[11], values[12])) {
      Object.assign(climate, previous)
      notify('This floor is unavailable.')
      return
    }
    open(true)
    // A link can start on the far side of the elevator or stairwell.
    // The movement guard assumes a step from the current landing and can
    // reject an otherwise clear room across the building at the same Z.
    const building = campus.room?.building
    const pose =
      building && (building.code === 'SYM' || building.code === 'TYD')
        ? updatedHallView(program(building, values[12]).mapped, building.code, values[12], x, z, legacy)
        : undefined
    const view = pose ?? { x, z, yaw }
    if (campus.room?.gallery?.hold(view.x, view.z) && !galleryOpen(climate.date, climate.hour)) {
      notify('Gallery closed. Showing the entrance landing.')
      return
    }
    if (campus.room && campus.room.blocked(view.x, view.z, 0.26)) {
      notify('Showing the nearest landing.')
      return
    }
    Object.assign(player, {
      x: view.x,
      z: view.z,
      yaw: view.yaw % (2 * Math.PI),
      pitch: clamp(pitch, -1.46, 1.46),
    })
    input('lens').value = String(fov)
    setHeight(h)
    setLens(value('lens'))
    labels()
    onJump()
  }
  function move(dt: number) {
    const pressed = (key: string) => Number(keys.has(key))
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 22 : 5.8) * dt
    const a = Math.sin(player.yaw),
      b = Math.cos(player.yaw)
    const f = pressed('KeyW') - pressed('KeyS'),
      s = pressed('KeyD') - pressed('KeyA')
    if (campus.room) {
      player.step(f, s, true, Math.min(dt, 0.045))
    } else {
      player.x = clamp(player.x + speed * (s * b - f * a), west, east)
      player.z = clamp(player.z + speed * (-f * b - s * a), northLimit(player.x), south)
    }
    const lift = pressed('Space') - pressed('KeyQ')
    if (lift) {
      setHeight(height + lift * speed)
      labels()
    }
  }
  const journey = el('journey')
  const plaza = arrivals[2]
  const distance = () => Math.hypot(player.x - plaza.x, player.z - plaza.z)
  let activeMs: number | null = null
  function cancel() {
    activeMs = null
    journey.hidden = true
  }
  function advance(ms: number) {
    if (activeMs !== null && !menu.open && !document.hidden) activeMs += ms
  }
  journey.querySelector('button')!.onclick = cancel
  el('challenge').onclick = () => {
    menu.close()
    travel(0)
    activeMs = 0
    tick()
  }
  function tick() {
    const stamp = format(climate.hour)
    if (el('clock').textContent !== stamp) el('clock').textContent = stamp
    if (!panel.hidden && climate.cycle && document.activeElement !== input('hour')) labels()
    if (activeMs === null) return
    const elapsed = Math.floor(activeMs / 1000)
    const time = Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0')
    const dist = distance()
    if (dist < 8) {
      notify('Library plaza reached in ' + time, 5500)
      cancel()
      return
    }
    journey.querySelector('span')!.textContent =
      'Library · ' + Math.round(dist) + ' m straight-line · ' + time
    journey.hidden = el('hud').hidden
  }
  return {
    close,
    dismiss,
    handleKey,
    get preview() {
      return climate !== live
    },
    open,
    afterRender,
    move,
    restore,
    cancel,
    get timedWalk() {
      return activeMs !== null
    },
    advance,
    tick,
    get photo() {
      return !!saved
    },
    get openPanel() {
      return !panel.hidden
    },
  }
}
