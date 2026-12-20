import { scooterModel } from './scooter'
import { bearings } from './bearings'
import { CampusCamera, optics } from './optics'
import { streamDistrict } from './tiles'
import { portals, toCampus } from './portals'
import { district } from './district'
import { isOpen } from './campus'
import { nearBronze } from './terrapin'
import * as T from 'three'
import { explore } from './explore'
import { fixtures } from './fixtures'
import { weather } from './conditions'
import { environment, climate } from './environment'
import { createLand } from './land'
import { nearNorth, neighbor } from './neighbor'
import { createArchitecture } from './architecture'
import { createFountain } from './fountain'
import { grove } from './grove'
import { areaName, arrivals, campusBounds, elevation, Walker, clamp, Adaptive } from './world'
import { el, initMenu, reflectSettings, input, preference, menu, notify, value } from './menu'
import { Soundscape } from './audio'
import { Trace, testPose } from './trace'

function start() {
  const canvas = el<HTMLCanvasElement>('world')
  const renderer = new T.WebGLRenderer({
    canvas,
    stencil: true,
    antialias: true,
    reversedDepthBuffer: true,
    powerPreference: 'high-performance',
  })
  const finish = optics(renderer)
  if (!finish.supported) input('contact').disabled = true
  renderer.info.autoReset = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const reverse = renderer.capabilities.reversedDepthBuffer
  const worldCamera = new CampusCamera(reverse)
  const scene = new T.Scene()
  scene.background = new T.Color(0xc7dce6)
  scene.fog = new T.FogExp2(0xcddde5, 0.00053)
  const camera = new CampusCamera(reverse)
  const sun = new T.DirectionalLight(0xffedcb, 2.78)
  const hemi = new T.HemisphereLight(0xddecff, 0xf0c9a7, 1.36)
  sun.castShadow = true
  sun.shadow.mapSize.set(2560, 2560)
  const shadowEye = new T.Vector3(),
    shadowSun = new T.Vector3()
  const right = new T.Vector3(),
    up = new T.Vector3()
  sun.shadow.bias = -0.00024
  sun.shadow.normalBias = 0.029
  sun.shadow.radius = 1.65
  scene.add(hemi, sun, sun.target)
  // Hold the opening until every ground, canopy and sky texture has
  // settled.
  let texturesReady = false
  T.DefaultLoadingManager.onLoad = () => {
    texturesReady = true
  }
  const land = createLand(scene)
  const startOfCampus = scene.children.length
  const arch = createArchitecture(scene, elevation)
  const viewshed = portals(renderer, scene.children.slice(startOfCampus))
  const stream = streamDistrict(scene.children.slice())
  let trip = 0,
    arriving = false
  const north = neighbor(
    () => import('./northDistrict'),
    ({ buildNorth }) => {
      const stage = new T.Scene()
      const cell = buildNorth(stage)
      try {
        viewshed.attach(stage)
        scene.add(...stage.children.slice())
        arch.attachNorth(cell)
        dirtyShadows = true
      } catch (e) {
        cell.dispose()
        throw e
      }
      return () => {
        arch.attachNorth()
        cell.dispose()
        dirtyShadows = true
      }
    },
    () => notify('Campus Drive could not load. Try the entrance again.', 4000),
  )
  function prepareTrip(required: boolean, arrive: () => void, active: () => boolean) {
    const id = ++trip
    arriving = required && !north.ready
    if (!arriving) {
      arrive()
      return
    }
    void north.ensure().then((ok) => {
      if (id !== trip) return
      arriving = false
      if (ok && active()) arrive()
    })
  }
  const ground = (x: number, z: number) => arch.surface(x, z) ?? elevation(x, z)
  const trees = grove(scene, land, arch.blocked)
  const { lamps } = trees
  const details = fixtures(scene, land)
  land.illuminate(lamps)
  const updateEnvironment = environment(scene, sun, hemi, renderer, lamps)
  const pool = createFountain(scene, ground, reverse)
  const seats = [...pool.seats, ...details.seats, ...arch.chairs]
  const sounds = new Soundscape(pool.falls)
  const player = new Walker(
    (x, z, r) =>
      (z <= campusBounds.north && !north.ready) ||
      pool.inside(x, z, r) ||
      details.blocked(x, z, r) ||
      arch.blocked(x, z, r) ||
      trees.blocked(x, z, r),
    seats,
  )
  const scooter = scooterModel(scene)
  const testSeat = seats.find((s) => s.x > 62 && s.z > -3) ?? seats[0]
  const auto = new Adaptive()
  const keys = new Set<string>()
  let water = 2,
    shadows = 2,
    pixels = 2
  let dirtyShadows = true,
    clock = 0,
    stepDistance = 0,
    accum = 0,
    eye = 0,
    snap = true
  let bench: Trace | null = null
  let previous = 0,
    prevHUD = 0,
    frames = 0,
    rate = 0,
    oldTime = 0,
    ready = false,
    wasSwinging = false,
    lastShadow = -10
  type Report = ReturnType<Trace['finish']>
  let lastReport: Report | Report[] | undefined
  const runs = ['Walk 1', 'Walk 2', 'Walk 3', 'Auto', 'Seated', 'Sky only']
  let suite: null | { settings: string[]; level: number; reports: Report[] } = null
  const options = ['quality', 'water', 'shadows', 'pixels', 'fov']
  let readyMs = 0
  const gl = renderer.getContext()
  const gpu = gl.getExtension('WEBGL_debug_renderer_info')
  const device = gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  const clear = () => {
    keys.clear()
    player.stop()
    sounds.roll(0)
    accum = stepDistance = 0
  }
  let closedNotice = false
  const campus = district(
    player,
    (room, walking) => {
      if (room || !walking) player.scooter = false
      closedNotice = false
      if (!walking) clear()
      if (walking && Boolean(room) !== document.body.classList.contains('inside')) sounds.door(!!room)
      views.cancel()
      snap = dirtyShadows = true
      prevHUD = 0
      camera.near = 0.035
      camera.updateProjectionMatrix()
      document.body.classList.toggle('inside', !!room)
    },
    arch.doors,
    () => views.cancel(),
    (code, arrive, active) => prepareTrip(code === 'SSU', arrive, active),
  )
  const surface = (x: number, z: number) => campus.surface(x, z) ?? ground(x, z)
  function travel(index: number) {
    ++trip
    arriving = false
    notify('')
    campus.leave()
    views.cancel()
    if (views.openPanel) views.close()
    campus.clearDestination()
    const target = arrivals[index]
    if (!player.place(target)) {
      notify('That spot is blocked. Try another destination.')
      return
    }
    clear()
    snap = dirtyShadows = true
  }
  function size() {
    const w = suite ? 1440 : innerWidth,
      h = suite ? 900 : innerHeight
    canvas.style.objectFit = suite ? 'contain' : 'fill'
    const maxPixels = auto.auto
      ? [1.65e6, 2.65e6, auto.retina ? 4.16e6 : 3.36e6][auto.level]
      : [1e6, 1.5e6, 2.1e6, Infinity][pixels]
    const scale = Math.min(suite ? 2 : devicePixelRatio, Math.sqrt(maxPixels / (w * h)))
    const W = Math.max(1, Math.floor(w * scale)),
      H = Math.max(1, Math.floor(h * scale))
    if (canvas.width !== W || canvas.height !== H) renderer.setSize(W, H, false)
    camera.aspect = w / h
    camera.fov = views.photo ? value('lens') : value('fov')
    camera.updateProjectionMatrix()
  }
  function apply() {
    const next = input('quality').value === 'auto'
    if (next !== auto.auto) auto.reset()
    if (!next && auto.auto) {
      for (const id of ['water', 'shadows', 'pixels']) input(id).value = preference(id) ?? '2'
    }
    auto.auto = next
    if (auto.auto) {
      water = shadows = auto.level
      pixels = auto.level + 1
      input('water').value = String(water)
      input('shadows').value = String(shadows)
      input('pixels').value = String(pixels)
    } else {
      water = value('water')
      shadows = value('shadows')
      pixels = value('pixels')
    }
    dirtyShadows = true
    size()
    sounds.volume(value('volume') / 100)
    sounds.mix(value('ambience') / 100, value('steps') / 100)
    reflectSettings()
  }
  function compare() {
    if (!suite) return
    const index = suite.reports.length
    auto.level = 2
    auto.auto = index === 3
    const preset = [auto.auto ? 'auto' : 'manual', index === 5 ? '0' : '2', '2', '2', '52']
    options.forEach((id, i) => (input(id).value = preset[i]))
    apply()
    run(index < 4 ? 'walk' : 'seat')
  }
  function run(mode: string) {
    if (bench) return
    if (campus.room) travel(1)
    views.cancel()
    if (mode === 'suite') {
      suite = {
        settings: options.map((id) => input(id).value),
        level: auto.level,
        reports: [],
      }
      compare()
      return
    }
    clear()
    document.exitPointerLock?.()
    const { x, z, yaw, pitch, seat } = player
    bench = new Trace(
      mode === 'walk' ? 'walk' : 'seat',
      performance.now(),
      { x, z, yaw, pitch },
      seat,
      el('hud').hidden,
      {
        device,
        climate: { ...climate },
        readyMs,
        width: canvas.width,
        height: canvas.height,
        dpr: devicePixelRatio,
        fov: camera.fov,
        auto: auto.auto,
        water,
        shadows,
        pixels,
        volume: value('volume'),
      },
    )
    auto.reset()
    player.seat = mode === 'seat' ? testSeat : null
    el('stats').hidden = el('hud').hidden = el('reveal').hidden = true
    dirtyShadows = snap = true
  }
  function stopRun(success: boolean) {
    if (!bench) return
    const test = bench
    bench = null
    Object.assign(player, test.saved, { seat: test.seat })
    snap = dirtyShadows = true
    auto.reset()
    clear()
    el('hud').hidden = test.hidden
    el('reveal').hidden = !test.hidden
    el('stats').hidden = test.hidden || !input('meter').checked
    notify('')
    const r = success ? { ...test.finish(), endHour: climate.hour } : null
    const summary = el('summary')
    if (suite) {
      if (r) suite.reports.push(r)
      if (r && suite.reports.length < runs.length) {
        compare()
        return
      }
      const { settings, level, reports } = suite
      suite = null
      auto.level = level
      options.forEach((id, i) => (input(id).value = settings[i]))
      apply()
      if (!r) {
        notify('Test canceled')
        return
      }
      lastReport = reports
      const table = document.createElement('table')
      const header = table.createTHead().insertRow()
      for (const col of ['View', 'FPS', 'p95', 'p99', 'Peak', 'At (s)', '>50']) {
        const cell = document.createElement('th')
        cell.textContent = col
        header.append(cell)
      }
      const rows = table.createTBody()
      reports.forEach((v, i) => {
        const row = rows.insertRow()
        for (const n of [runs[i], v.fps, v.p95Ms, v.p99Ms, v.worstMs, v.worstAtMs / 1000, v.over50]) {
          row.insertCell().textContent = typeof n === 'number' ? String(+n.toFixed(2)) : n
        }
      })
      summary.replaceChildren(table)
      const changes = reports[3].phases.map(
        (p) => ['Low', 'Balanced', 'High', 'High + Retina'][p.level] + ' ' + Math.floor(p.time) + 's',
      )
      el('results').querySelector('p')!.textContent =
        'Frame times in ms · 1440 × 900 viewport · Loaded in ' + readyMs + ' ms · Auto ' + changes.join(' → ')
    } else {
      if (!r) {
        notify('Test canceled')
        return
      }
      lastReport = r
      summary.replaceChildren()
      el('results').querySelector('p')!.textContent =
        (test.mode === 'seat' ? 'Seated' : 'Walk') +
        ' · ' +
        r.fps +
        ' FPS · 95th percentile ' +
        r.p95Ms +
        ' ms · ' +
        r.over50 +
        ' pauses over 50 ms'
    }
    el('results').hidden = false
    ui.open(false, 'metrics')
    el('results').scrollIntoView({ block: 'nearest' })
  }
  el('download').onclick = () => {
    if (!lastReport) return
    const a = document.createElement('a')
    a.download =
      'mckeldin-' + (Array.isArray(lastReport) ? 'comparison' : lastReport.mode) + '-' + Date.now() + '.json'
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(lastReport, null, 2)], {
        type: 'application/json',
      }),
    )
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  const views = explore(
    player,
    keys,
    (lens) => {
      camera.fov = lens
      camera.updateProjectionMatrix()
    },
    () => {
      clear()
      dirtyShadows = snap = true
    },
    travel,
    campus,
  )
  const ui = initMenu(player, apply, travel, run, campus.exterior)
  const navigation = bearings(campus, player)
  const running = () => player.runLock || keys.has('ShiftLeft') || keys.has('ShiftRight')
  function mount() {
    if (views.timedWalk) {
      notify('Stay on foot for the timed walk. Finish or end it to ride.')
      return
    }
    if (campus.room || player.seat || views.openPanel) {
      notify(player.seat ? 'Stand up to ride.' : 'Scooters are available outdoors while walking.')
      return
    }
    player.scooter = !player.scooter
    player.stop()
    stepDistance = 0
    if (player.scooter) {
      player.runLock = false
      player.pitch = Math.min(player.pitch, -0.266)
      notify('W accelerate · A / D steer · Space brake · V dismount', 4200)
    } else notify('Back on foot')
    prevHUD = 0
  }
  function changePace() {
    if (player.scooter || views.openPanel || player.seat) return
    player.runLock = !player.runLock
    prevHUD = 0
  }
  el('ride').onclick = () => {
    ui.pause(false)
    mount()
  }
  el('pace').onclick = () => {
    ui.pause(false)
    changePace()
  }
  el('unpin').onclick = () => {
    campus.clearDestination()
    el('world').focus()
  }
  const directory = () => {
    if (campus.busy) return
    clear()
    if (views.openPanel) views.close()
    campus.floors()
  }
  el('compass').onclick = directory
  el('buildings').onclick = directory
  el('allPlaces').onclick = directory
  menu.addEventListener('close', () => {
    previous = 0
  })
  for (const id of ['travel', 'options'])
    el(id).addEventListener(
      'click',
      () => {
        if (views.openPanel) views.close()
      },
      { capture: true },
    )
  apply()
  travel(1)
  function restoreView() {
    const source = location.hash
    const pose = source.replace(/^#view=(v2,)?/, '').split(',')
    const requiresNorth = pose[11] === 'SSU' || (!pose[11] && nearNorth(Number(pose[0]), Number(pose[1])))
    prepareTrip(
      requiresNorth,
      () => views.restore(),
      () => location.hash === source && !menu.open && !bench,
    )
  }
  restoreView()
  window.addEventListener('hashchange', () => {
    if (!menu.open && !bench) restoreView()
  })
  const activity = () => sounds.start()
  window.addEventListener('pointerdown', activity, { capture: true })
  window.addEventListener('keydown', activity, { capture: true })
  const hideLocked = () => {
    if (document.pointerLockElement === canvas) document.exitPointerLock?.()
  }
  function reachableSeat() {
    if (campus.core) return
    const seat = player.nearby()
    if (!seat) return
    const dx = seat.standX - player.x,
      dz = seat.standZ - player.z
    if (campus.room) {
      const d = Math.hypot(dx, dz)
      if (d > 0.94 && dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw) > 0.22) return
      for (let n = 0.12; n < d; n += 0.12)
        if (campus.room.blocked(player.x + (dx * n) / d, player.z + (dz * n) / d, 0.06)) return
    }
    return seat
  }
  function interact() {
    if (views.openPanel) return
    if (player.scooter) {
      mount()
      return
    }
    if (!player.seat && campus.interact()) return
    if (!player.seat && !campus.room && nearBronze(player.x, player.z)) {
      notify('A little luck for the walk back.')
      return
    }
    const seat = reachableSeat()
    if (!player.seat && !seat) return
    if (player.toggleSeat()) {
      clear()
      dirtyShadows = true
      prevHUD = 0
    }
  }
  el('action').onclick = interact
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (ready) el('welcome').hidden = true
    if (bench) {
      if (e.code === 'Escape') stopRun(false)
      return
    }
    if (views.handleKey(e)) return
    if (menu.open) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (['KeyM', 'KeyB'].includes(e.code) && !e.repeat) {
        e.preventDefault()
        if (e.code === 'KeyB' && !el('places').hidden) directory()
        else menu.close()
      }
      return
    }
    if (
      (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) &&
      (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Enter')
    )
      return
    if (e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(e.code)) return
    if (!e.repeat && e.code === 'Escape' && ui.paused()) {
      ui.pause(false)
      return
    }
    if (campus.busy && ['KeyB', 'KeyT', 'KeyC'].includes(e.code)) {
      notify('Wait for the elevator doors.')
      return
    }
    if (ui.paused()) {
      if (e.code === 'Tab' || e.code.startsWith('Shift')) return
      ui.pause(false)
    }
    keys.add(e.code)
    if (e.code.startsWith('Arrow') || (e.code === 'Space' && (views.photo || player.scooter)))
      e.preventDefault()
    if (e.repeat) return
    // A short tap can start and end between animation frames.
    if (e.code.startsWith('Arrow')) turn(1 / 60)
    switch (e.code) {
      case 'KeyV':
        if (!views.openPanel) mount()
        break
      case 'KeyF':
        changePace()
        break
      case 'KeyL':
        player.pitch = 0
        break
      case 'KeyX':
        if (!views.openPanel) campus.clearDestination()
        break
      case 'KeyN':
        if (!views.openPanel) input('minimap').click()
        break
      case 'KeyB':
        e.preventDefault() // The search field receives focus during this keystroke.
        directory()
        break
      case 'KeyC':
        clear()
        views.open(true)
        break
      case 'KeyT':
        clear()
        views.open(false)
        break
      case 'KeyE':
        if (views.photo) el('capture').click()
        else interact()
        break
      case 'KeyM':
        clear()
        if (views.openPanel) views.close()
        ui.open(true)
        break
      case 'KeyH':
        ui.toggle()
        break
      case 'KeyR':
        travel(1)
        break
      case 'Escape':
        if (document.pointerLockElement) hideLocked()
        else if (views.openPanel) views.dismiss()
        else {
          clear()
          ui.pause(true)
        }
        break
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    clear()
    stopRun(false)
  })
  document.addEventListener('visibilitychange', () => {
    previous = 0
    clear()
    sounds.volume(document.hidden ? 0 : value('volume') / 100)
    stopRun(false)
  })
  window.addEventListener('resize', () => {
    stopRun(false)
    size()
  })
  document.addEventListener('pointerlockchange', clear)
  document.addEventListener('pointerlockerror', () => notify('Drag to look around'))
  let drag: null | { x: number; y: number; distance: number } = null
  const look = (dx: number, dy: number) => {
    if (menu.open || bench || views.preview || ui.paused()) return
    const sensitivity = (0.00235 * value('sensitivity')) / 75
    player.yaw -= dx * sensitivity
    player.pitch = clamp(player.pitch - dy * sensitivity, -1.46, 1.46)
  }
  canvas.oncontextmenu = (e) => {
    e.preventDefault()
    if (!bench && !views.openPanel) {
      clear()
      ui.pause(!ui.paused())
    }
  }
  canvas.onpointerdown = (e) => {
    if (views.preview || ui.paused()) {
      if (e.button === 0) ui.pause(false)
      return
    }
    if (bench || document.pointerLockElement || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, distance: 0 }
  }
  const dragTo = (e: PointerEvent) => {
    if (!drag || document.pointerLockElement) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag.distance += Math.abs(dx) + Math.abs(dy)
    drag.x = e.clientX
    drag.y = e.clientY
    look(dx, dy)
  }
  canvas.onpointermove = dragTo
  document.onmousemove = (e) => {
    if (document.pointerLockElement === canvas) look(e.movementX, e.movementY)
  }
  canvas.onpointerup = (e) => {
    if (!drag) return
    // Chrome may coalesce the final move while the first frame of a room compiles.
    dragTo(e)
    if (
      !input('dragOnly').checked &&
      drag.distance < 5 &&
      e.pointerType === 'mouse' &&
      canvas.requestPointerLock
    ) {
      const p = canvas.requestPointerLock()
      p?.catch(() => notify('Drag to look around'))
    }
    drag = null
  }
  canvas.onlostpointercapture = () => (drag = null)
  const key = (code: string) => Number(keys.has(code))
  function turn(dt: number) {
    const rate = dt * value('turnSpeed') * 0.01
    // Horizontal and vertical angles use the same sign as the mouse camera.
    player.yaw += (key('ArrowLeft') - key('ArrowRight')) * rate * 2.08
    player.pitch = clamp(player.pitch + (key('ArrowUp') - key('ArrowDown')) * rate * 1.27, -1.46, 1.46)
  }
  const step = 1 / 60
  function tick(dt: number, now: number, elapsed: number) {
    if (bench) {
      const t = bench.time(now)
      Object.assign(player, testPose(bench.mode, t, testSeat))
      campus.updateDoors(dt)
      if (bench.mode === 'walk' && (stepDistance += 1.45 * dt) > 0.74) {
        stepDistance = 0
        sounds.step(land.paved(player.x, player.z), false)
      }
      const rung = auto.retina ? 3 : auto.level
      if (auto.auto && bench.phases.at(-1)?.level !== rung) bench.phases.push({ time: t, level: rung })
      const text =
        (suite ? suite.reports.length + 1 + ' / 6 · ' : '') +
        (bench.mode === 'walk' ? 'Walking' : 'Seated') +
        ' · ' +
        Math.ceil(bench.duration - t) +
        ' s · Esc to cancel'
      if (el('notice').textContent !== text) notify(text, 0)
    } else if (views.photo && !menu.open) {
      turn(dt)
      views.move(dt)
      campus.updateDoors(dt)
    } else if (!menu.open) {
      accum += dt
      const forward = key('KeyW') - key('KeyS')
      const side = key('KeyD') - key('KeyA')
      const sprint = running() && !player.scooter
      // Subdivide long frames for collision, then integrate the remainder
      // immediately. Quantizing the view to 60 Hz jitters at intermediate rates.
      while (accum > 1e-7) {
        const delta = Math.min(accum, step)
        turn(delta)
        if (!campus.busy) {
          if (player.scooter) {
            player.yaw -= side * delta * 1.86
            if (campus.nearest().d < 1.24) {
              player.scooter = false
              player.stop()
              notify('Dismounted at entrance')
            } else player.ride(forward, keys.has('Space'), land.paved(player.x, player.z), delta)
          } else stepDistance += player.step(forward, side, sprint, delta)
          campus.cross()
        }
        const stairs = campus.core === 'stairs'
        const stride = stairs ? (sprint ? 0.86 : 0.54) : sprint ? 1.39 : 0.746
        if (stepDistance > stride) {
          stepDistance %= stride
          sounds.step(!!campus.room || land.paved(player.x, player.z), sprint, stairs)
        }
        accum -= delta
      }
      campus.update(dt, !!(forward || side))
    } else {
      clear()
    }
    const { x, z, yaw, pitch, seat } = player
    const riding = player.scooter && !views.photo && !bench
    const goal = views.photo
      ? surface(x, z) + value('altitude')
      : seat
        ? seat.y + 0.78
        : surface(x, z) + (riding ? 1.76 : 1.65)
    eye =
      snap || (input('reduced').checked && campus.core !== 'stairs')
        ? goal
        : T.MathUtils.damp(eye, goal, 14, dt)
    snap = false
    scooter(player, eye - 1.76, riding, input('reduced').checked ? 0 : key('KeyD') - key('KeyA'), dt)
    sounds.roll(riding ? Math.hypot(player.vx, player.vz) : 0)
    camera.position.set(x, eye, z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    const seconds = bench ? bench.time(now) : clock
    const room = campus.room
    // Older GPUs need a longer near plane outdoors to preserve depth
    // precision. At a threshold both sides need the same close focus.
    const entryDistance = campus.nearest().d
    const near =
      room || reverse
        ? 0.035
        : 0.035 +
          0.085 * T.MathUtils.smoothstep(entryDistance, 0.6, 3) +
          (views.photo ? 0.23 * T.MathUtils.smoothstep(value('altitude'), 8, 50) : 0)
    if (near !== camera.near) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    if (room && campus.portal) toCampus(worldCamera, camera, room, campus.portal)
    const outdoor = room ? worldCamera : camera
    // Keep the clock running during timed walks, even with the metrics menu open.
    updateEnvironment(elapsed, seconds, outdoor, readyMs > 0 && (!!bench || !menu.open) && !views.preview)
    sounds.elevator(campus.ride?.phase)
    sounds.update(
      x,
      eye,
      z,
      yaw,
      clock,
      room,
      entryDistance,
      room ? campus.portal : null,
      outdoor.position.y,
      room ? campus.nearest().door.amount : undefined,
    )
    if (room) {
      room.update(seconds, camera)
      const closed = !isOpen(room.building, climate.date, climate.hour)
      if (closed && !closedNotice) notify(room.building.name + ' has closed. Please use the main exit.')
      closedNotice = closed
    }
    north.update(
      clock,
      outdoor.position.x,
      outdoor.position.z,
      room ? 0 : player.vx,
      room ? 0 : player.vz,
      arriving || room?.building.code === 'SSU',
    )
    stream(outdoor.position, clock)
    land.update(seconds, outdoor)
    arch.update(seconds)
    trees.update(seconds, outdoor)
    pool.update(seconds, outdoor, room ? 0 : water)
    // The sun map is in world space. A pan or a few centimetres of
    // walking need no redraw. Keep the snapped light transform paired with
    // its map until another crop is needed. Animate actual door swings.
    const moved = shadowEye.distanceToSquared(outdoor.position) > 0.24 ** 2
    const swinging = arch.doors.some((d) => d.amount > 0 && d.amount < 1)
    const period = room?.building?.code && !swinging ? 0.55 : [0.12, 0.07, auto.auto ? 0.052 : 0.033][shadows]
    if (
      dirtyShadows ||
      (wasSwinging && !swinging) ||
      (clock - lastShadow >= period &&
        (moved || swinging || clock - lastShadow >= 0.55 || shadowSun.distanceToSquared(weather.sun) > 1e-6))
    ) {
      shadowEye.copy(outdoor.position)
      shadowSun.copy(weather.sun)
      // Expand the shadow camera in aerial photo mode, with a smooth
      // handoff to the broad ground shadows outside the close-up view.
      const lift = views.photo ? T.MathUtils.smoothstep(value('altitude'), 5, 57) : 0
      const radius = [32, 52, 76][shadows] + Math.round(239 * lift)
      const range = 140 + 320 * lift
      if (sun.shadow.camera.right !== radius) {
        Object.assign(sun.shadow.camera, {
          left: -radius,
          right: radius,
          top: radius,
          bottom: -radius,
          near: 2,
          far: range * 2 + 20,
        })
        sun.shadow.camera.updateProjectionMatrix()
      }
      const focus = sun.target.position
      focus.set(T.MathUtils.lerp(outdoor.position.x, 10, lift), 6, outdoor.position.z * (1 - lift))
      sun.position.copy(weather.sun)
      if (weather.sun.y < 0) sun.position.set(-0.9, 0.35, 0.32)
      sun.position.y = Math.max(0.15, sun.position.y)
      // Align the shadow grid to the sun's own texels. Rounding campus
      // coordinates to four metres made every shadow jump on the same step.
      right.crossVectors(sun.up, sun.position).normalize()
      up.crossVectors(sun.position, right).normalize()
      const texel = (2 * radius) / sun.shadow.mapSize.x
      for (const axis of [right, up]) {
        const offset = focus.dot(axis)
        focus.addScaledVector(axis, Math.round(offset / texel) * texel - offset)
      }
      sun.position.setLength(range).add(focus)
      renderer.shadowMap.needsUpdate = true
      dirtyShadows = false
      lastShadow = clock
    }
    wasSwinging = swinging
  }
  function hud(now: number) {
    const { x, z, seat } = player
    if (!bench && !views.openPanel && !menu.open && !el('hud').hidden && input('minimap').checked)
      navigation.draw(camera.fov, camera.aspect)
    if (now - prevHUD < 100 && !menu.open) return
    prevHUD = now
    views.tick()
    const room = campus.room
    const nearDoor = campus.nearest()
    const area = room
      ? room.building.code + ' · ' + room.floor + ' · ' + room.zone(x, z)
      : nearDoor.d < 10
        ? nearDoor.door.label
        : areaName(x, z)
    if (el('where').textContent !== area) el('where').textContent = area

    navigation.update(area, running())
    document.body.classList.toggle('riding', player.scooter)
    const near = player.scooter ? undefined : reachableSeat()
    const bronze = !room && nearBronze(x, z)
    const prompt = campus.prompt()
    el('action').hidden = player.scooter || !(seat || near || bronze || prompt)
    el('action').querySelector('span')!.textContent = seat
      ? 'Stand up'
      : prompt
        ? prompt
        : room
          ? 'Sit down'
          : bronze
            ? 'Touch the bronze for luck'
            : near && arch.chairs.includes(near)
              ? 'Sit in the chair'
              : near && details.seats.includes(near)
                ? 'Sit on the bench'
                : 'Sit on the edge'
    if (!el('stats').hidden) el('stats').textContent = rate + ' FPS · ' + canvas.width + ' × ' + canvas.height
  }
  function frame(now: number) {
    if (ready && (views.preview || ui.paused() || (menu.open && !bench && !dirtyShadows))) {
      previous = 0
      clear()
      return
    }
    const before = performance.now(),
      ms = previous ? now - previous : 0
    previous = now
    const dt = Math.min(0.1, ms / 1000)
    clock += dt
    if (now - oldTime > 650) {
      rate = Math.round((frames * 1000) / (now - oldTime))
      frames = 0
      oldTime = now
    }
    frames++
    if (clock > 2 && !menu.open && auto.sample(ms)) apply()
    views.advance(ms)
    tick(dt, now, ms / 1000)
    hud(now)
    renderer.info.reset()
    finish.begin(
      camera,
      auto.auto ? auto.level >= 1 : input('contact').checked,
      dt,
      campus.room || views.photo ? 0 : T.MathUtils.smoothstep(campus.nearest().d, 1.8, 6),
    )
    viewshed.draw(
      scene,
      camera,
      worldCamera,
      campus.room,
      campus.portal,
      campus.preview,
      campus.shaft,
      campus.linked,
      campus.ride?.offset ?? 0,
      campus.core,
      campus.landing,
      clock,
      campus.room ? campus.nearest().door : undefined,
    )
    finish.finish()
    views.afterRender(canvas)
    if (bench) {
      bench.timer.frame(now, {
        ...renderer.info.render,
        cpuMs: performance.now() - before,
      })
      if (bench.time(now) >= bench.duration) stopRun(true)
    }
    if (!ready && !arriving && clock > 0.22 && texturesReady) {
      ready = true
      el('loading').style.opacity = '0'
      setTimeout(() => {
        el('loading').hidden = true
        // A shared classroom view starts at its requested time even on
        // a cold connection. Do not charge shader compilation to the visit.
        previous = 0
        readyMs = Math.round(performance.now())
        ui.welcome()
      }, 380)
    }
  }
  document.addEventListener('visibilitychange', () =>
    renderer.setAnimationLoop(document.hidden ? null : frame),
  )
  renderer.setAnimationLoop(frame)
}
try {
  start()
} catch (error) {
  const label = el('loading').querySelector('span')!
  label.textContent = 'Unable to start 3D. Check WebGL 2 support and reload.'
  console.error(error)
}
