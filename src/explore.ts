import { fallRecess, todaysMeetings } from './studentCourses'
import { addDay } from './campus'
import type { District } from './district'
import { asset } from './assets'
import type { createStudents } from './students'
import { climate as live } from './environment'
import { clamp, campusBounds, arrivals, type Walker } from './world'
import { el, input, notify, value, menu } from './menu'

export function explore(
  player: Walker,
  keys: Set<string>,
  setLens: (n: number) => void,
  onJump: () => void,
  travel: (n: number) => void,
  campus: District,
  students: Pick<ReturnType<typeof createStudents>, 'timeJump' | 'setPreview'>,
) {
  const { west, east, north, south } = campusBounds
  let climate = live
  const dayFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  function release() {
    if (climate === live) return
    climate = live
    students.setPreview(false)
  }
  function setTime() {
    const inside = campus.room
    if (climate === live || !campus.jump(climate.date, climate.hour)) return
    if (inside && !campus.room && saved) {
      saved = null
      setLens(value('fov'))
    }
    const shift = climate.date.localeCompare(live.date) || climate.hour - live.hour
    Object.assign(live, climate)
    release()
    if (shift) students.timeJump(shift < 0 ? 'rewind' : 'forward')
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
  const format = (hour: number) => {
    const t = Math.floor(hour * 60 + 1e-6) % 1440
    return (
      (Math.floor(t / 60) % 12 || 12) + ':' + String(t % 60).padStart(2, '0') + (t >= 720 ? ' PM' : ' AM')
    )
  }
  const showValue = (id: string, str: string) =>
    (document.querySelector('output[for="' + id + '"]')!.textContent = str)
  const times = document.querySelectorAll<HTMLButtonElement>('[data-hour]')
  const skies = document.querySelectorAll<HTMLButtonElement>('[data-sky]')
  for (const id of ['morning', 'afternoon', 'dusk', 'night'])
    el<HTMLImageElement>(id + 'View').src = asset(id + '.webp')
  function labels() {
    if (document.activeElement !== input('date')) input('date').value = climate.date
    input('hour').value = String(Math.floor(60 * climate.hour + 1e-6) % 1440)
    input('cycle').checked = climate.cycle
    input('busy').checked = climate.busy
    input('season').value = climate.season
    showValue('hour', format(climate.hour))
    el('day').textContent = dayFormat.format(new Date(climate.date + 'T12:00Z'))
    const rewind = climate.date < live.date || (climate.date === live.date && climate.hour < live.hour)
    el('timeHint').textContent = rewind ? 'Rewinding resets events.' : 'Paused at ' + format(live.hour)
    const room = campus.room
    const end =
      room &&
      todaysMeetings(climate.date).find(
        (m) =>
          m.building === room.building.code &&
          m.floor === room.floor &&
          m.start <= climate.hour * 60 &&
          m.end > climate.hour * 60 + 0.001,
      )
    el('nextClass').textContent = end ? 'Class ends ' + format(end.end / 60) : 'Next class change'

    times.forEach((b) =>
      b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.hour) - climate.hour) < 0.02)),
    )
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
      students.setPreview(true)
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
  el('nextClass').onclick = () => {
    const room = campus.room
    const active =
      room &&
      todaysMeetings(climate.date).find(
        (m) =>
          m.building === room.building.code &&
          m.floor === room.floor &&
          m.start <= climate.hour * 60 &&
          m.end > climate.hour * 60 + 0.001,
      )
    if (active) return goTo(climate.date, active.end / 60)
    for (let offset = 0; offset <= 8; offset++) {
      const date = addDay(climate.date, offset),
        day = new Date(date + 'T12:00:00Z').getUTCDay()
      if (!day || day === 6 || fallRecess(date)) continue
      const breaks =
        day === 2 || day === 4
          ? [555, 645, 735, 825, 915, 1005]
          : [530, 590, 650, 710, 770, 830, 890, 950, 1010]
      const minute = [...breaks, ...todaysMeetings(date).map((m) => m.end)]
        .sort((a, b) => a - b)
        .find((m) => offset || m > climate.hour * 60 + 0.05)
      if (minute) {
        goTo(date, minute / 60)
        return
      }
    }
  }
  times.forEach(
    (b) =>
      (b.onclick = () => {
        goTo(climate.date, Number(b.dataset.hour))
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
  input('busy').onchange = () => (climate.busy = input('busy').checked)
  el('restoreLight').onclick = () => {
    Object.assign(climate, {
      date: '2026-10-14',
      hour: 15.25,
      sky: 'clear',
      season: 'autumn',
      cycle: true,
      busy: true,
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
      ',' +
      Number(climate.busy) +
      ',' +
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
    // The original back-row camera was framed in the wider Tydings shell.
    // Anchor that saved view at the equivalent cross-aisle in the refitted hall.
    if (legacy && values[11] === 'TYD' && values[12] === 'G' && Math.abs(Number(values[0]) + 21.25) < 0.06) {
      values[0] = '-17.976'
      values[1] = '4.08'
    }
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
      z < north ||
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
      busy: values[9] === '1',
      cycle: true,
    })
    if (!campus.restore(values[11], values[12])) {
      Object.assign(climate, previous)
      notify('This floor is unavailable.')
      return
    }
    students.timeJump('share')
    open(true)
    // A link can start on the far side of the elevator or stairwell.
    // The movement guard assumes a step from the current landing and can
    // reject an otherwise clear room across the building at the same Z.
    if (campus.room && campus.room.blocked(x, z, 0.26)) {
      notify('Showing the nearest landing.')
      return
    }
    Object.assign(player, {
      x,
      z,
      yaw: yaw % (2 * Math.PI),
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
      player.z = clamp(player.z + speed * (-f * b - s * a), north, south)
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
