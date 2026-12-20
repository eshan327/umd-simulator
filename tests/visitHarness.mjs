// Shared controller test and route planner. This separate non-WebGL page
// is never installed in either the served app or the portable HTML.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

export async function loadVisitor(page, record = false) {
  const script = await bundle()
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  await page.setContent(html.slice(html.indexOf('<body>'), html.indexOf('<script')))
  await page.addScriptTag({ content: script })
  await page.evaluate(install, record)
}

async function bundle() {
  const id = 'visitor-walk'
  const result = await build({
    root: fileURLToPath(new URL('..', import.meta.url)),
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: id,
        resolveId: (key) => (key === id ? key : undefined),
        load: (key) =>
          key === id
            ? [
                "export { Scene, Texture, TextureLoader } from 'three'",
                "export { createArchitecture } from '/src/architecture'",
                "export { buildNorth } from '/src/northDistrict'",
                "export { stampRamp, stampWalk } from '/src/northSite'",
                "export { createLand } from '/src/land'",
                "export { grove } from '/src/grove'",
                "export { fixtures } from '/src/fixtures'",
                "export { Walker, elevation } from '/src/world'",
                "export { atDoor, floorSill, toGround, additionalExits } from '/src/doorFrame'",
                "export { between, landing } from '/src/floorLevels'",
                "export { district } from '/src/district'",
              ].join('\n')
            : undefined,
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'Walk', inlineDynamicImports: true },
      },
    },
  })
  return result.output.find((c) => c.isEntry).code
}

function install(record) {
  const {
    Scene,
    Texture,
    TextureLoader,
    Walker,
    elevation,
    createArchitecture,
    createLand,
    grove,
    fixtures,
    stampRamp,
    stampWalk,
    buildNorth,
    district,
    atDoor,
    floorSill,
    toGround,
    additionalExits,
    between,
    landing,
  } = window.Walk
  TextureLoader.prototype.load = () => new Texture()
  const scene = new Scene()
  const land = createLand(scene)
  const arch = createArchitecture(scene, elevation)
  const trees = grove(scene, land, arch.blocked)
  const details = fixtures(scene, land)
  const walker = new Walker(
    (x, z, r) => arch.blocked(x, z, r) || trees.blocked(x, z, r) || details.blocked(x, z, r),
    [...arch.chairs, ...details.seats],
  )
  const campus = district(
    walker,
    () => {},
    arch.doors,
    () => {},
  )
  const doors = new Map(arch.doors.map((d) => [d.id, d]))
  const point = () => [walker.x, walker.z].map((x) => x.toFixed(3)).join(', ')
  const check = (ok, message) => {
    if (!ok) throw Error(message + ' at ' + (campus.room?.floor ?? 'outside') + ' ' + point())
  }
  let cell,
    stepFree = false,
    steps = 0,
    passages = 0
  const dt = 1 / 60
  const actions = []
  const face = (yaw) => {
    if (record) {
      const delta = yaw - walker.yaw
      const by = Math.atan2(Math.sin(delta), Math.cos(delta))
      if (Math.abs(by) > 1e-8) actions.push({ op: 'turn', by })
    }
    walker.yaw = yaw
  }
  function tick(forward = false, run = false) {
    if (forward || record) walker.step(Number(forward), 0, run, dt)
    campus.cross()
    campus.update(dt, forward)
    check(!stepFree || campus.core !== 'stairs', 'Unexpected staircase on the elevator route')
    steps++
  }
  const wait = (seconds) => {
    for (let i = 0; i < Math.ceil(seconds / dt); i++) tick()
  }
  const walk = (x, z) => {
    const distance = () => Math.hypot(walker.x - x, walker.z - z)
    if (record) {
      if (distance() < 0.04) return
      // Match the production controller's 60 Hz movement subdivision.
      // Plan a fixed heading and allow the normal velocity decay at each
      // turn. A blocked segment must fail here, before the rendered run.
      face(Math.atan2(walker.x - x, walker.z - z))
      const run = distance() >= 5
      const ticks = Math.round(distance() / ((run ? 4.5 : 1.45) * dt))
      actions.push({ op: 'go', ticks, run, x, z })
      for (let i = 0; i < ticks; i++) tick(true, run)
      wait(0.5)
      if (distance() >= 0.04) {
        const start = walker.x - Math.sin(walker.yaw) * 0.08
        const end = walker.z - Math.cos(walker.yaw) * 0.08
        const owner = campus.room
          ? 'interior'
          : Object.entries({ arch, trees, details })
              .filter(([, group]) => group.blocked(start, end, 0.26))
              .map(([name]) => name)
        check(false, 'Could not plan approach to ' + [x, z].join(', ') + ' near ' + owner)
      }
      return
    }
    const max = (distance() + 1) / dt
    for (let i = 0; distance() > 0.04; i++) {
      check(i < max, 'Blocked heading toward ' + [x, z].join(', '))
      walker.yaw = Math.atan2(walker.x - x, walker.z - z)
      tick(true)
    }
    walker.stop()
  }
  function enter(id, returning = false) {
    const d = doors.get(id)
    check(!campus.room && d, 'Cannot approach ' + id)
    const point = toGround(d, 0, stepFree && id === 'ESJ-G-hornbake' ? 1.55 : 2.1)
    if (d.code === 'SSU') check(Math.abs(arch.surface(d.x, d.z) - d.y) < 0.05, 'Wrong sill elevation ' + id)
    if (returning) {
      walk(point.x, point.z)
      face(d.yaw)
    } else check(walker.place({ ...point, yaw: d.yaw, pitch: 0 }), 'Blocked exterior start ' + id)
    wait(0.15)
    if (record) actions.push({ op: 'enter', id, floor: d.floor, code: d.code })
    check(campus.interact(), 'No entrance prompt ' + id)
    wait(2.9)
    check(campus.room?.floor === d.floor && campus.room?.building.code === d.code, 'Missed ' + id)
    const sill = floorSill(d, campus.room.bridge)
    const loc = atDoor(sill, walker)
    check(Math.hypot(loc.x, loc.z + 1.1) < 0.06, 'Wrong interior side ' + id)
    check(Math.cos(walker.yaw - sill.yaw) > 0.9999, 'Wrong interior heading ' + id)
    const world = campus.exterior()
    const p = toGround(d, loc.x, loc.z)
    check(Math.hypot(p.x - world.x, p.z - world.z) < 0.01, 'Projection mismatch ' + id)
    passages++
  }
  function exit(id) {
    const d = doors.get(id)
    const sill = floorSill(d, campus.room.bridge)
    const p = toGround(sill, 0, -1.1)
    walk(p.x, p.z)
    face(sill.yaw + Math.PI)
    // Let the outward-swinging pair close before turning west toward
    // the terrace. Cutting immediately across an open leaf clips it.
    const settle = id === 'SSU-1' && stepFree ? 4.8 : 3
    if (record) actions.push({ op: 'exit', id, settle })
    check(campus.interact(), 'No exit prompt ' + id)
    wait(settle)
    check(!campus.room, 'Failed to exit ' + id)
    const loc = atDoor(d, walker)
    check(Math.hypot(loc.x, loc.z - 1.05) < 0.06, 'Wrong exterior side ' + id)
    check(Math.cos(walker.yaw - d.yaw) < -0.9999, 'Wrong exterior heading ' + id)
    check(walker.clear(walker.x, walker.z), 'Blocked on return ' + id)
    passages++
  }
  function vertical(lift) {
    const r = campus.room
    const esj = r.building.code === 'ESJ'
    const dir = r.floor === 'G' ? 1 : -1
    const next = between(r, dir)
    const z = r.zCore
    if (lift) {
      const edge = r.liftX
      if (esj) traverse('ESJ elevator', { x: edge - 1.2, z })
      else walk(edge - 1.2, z + 6.6)
      walk(edge - 1.2, z)
      face(-Math.PI / 2)
      if (record) actions.push({ op: 'call', code: r.building.code, floor: r.floor })
      check(campus.prompt() === 'Call elevator' && campus.interact(), 'Cannot call elevator')
      wait(1)
      walk(edge + 1.16, z)
      check(campus.prompt() === 'Choose a floor' && campus.interact(), 'Cannot board elevator')
      if (record) actions.push({ op: 'choose', code: r.building.code, floor: next.floor })
      document.querySelector('.carButtons [data-floor="' + next.floor + '"]').click()
      check(campus.busy && campus.ride?.phase === 'closing', 'Occupied elevator did not lock on departure')
      for (let i = 0; i < 6 / dt; i++) {
        tick()
        if (['closing', 'moving', 'arrived'].includes(campus.ride?.phase))
          check(campus.busy, 'Movement available during occupied ride')
      }
      check(campus.room.floor === next.floor && !campus.busy, 'Floor button failed')
      const dest = campus.room
      walk(dest.liftX - 1.2, dest.zCore)
      check(!campus.core, 'Could not leave elevator')
      // The empty car closes behind us. Visitors must remain free to
      // move throughout that cycle, including the closing animation.
      if (record) actions.push({ op: 'disembark' })
      let closing = false
      for (let i = 0; i < 6 / dt; i++) {
        tick()
        closing ||= campus.ride?.phase === 'closing'
        check(!campus.busy, 'Empty elevator interrupted movement')
      }
      check(closing && !campus.ride, 'Empty elevator failed to complete its closing cycle')
      if (esj) return
      walk(dest.liftX - 1.2, dest.zCore + 6.6)
    } else {
      const edge = r.stairX,
        far = edge - landing - next.run - 0.72
      walk(edge + 2.2, z - dir * 0.68)
      walk(far, z - dir * 0.68)
      check(campus.core === 'stairs', 'Missing first flight')
      walk(far, z + dir * 0.68)
      walker.yaw = -Math.PI / 2
      for (let i = 0; i < 400 && campus.room === r; i++) tick(true)
      check(campus.room.floor === next.floor, 'Failed switchback')
      const dest = campus.room
      walk(dest.stairX + 2.2, dest.zCore + dir * 0.68)
    }
    walk(campus.room.stairX + 2.2, campus.room.zCore + 6.6)
    check(!campus.core, 'Could not leave vertical core')
  }
  function stampVisit() {
    const r = campus.room
    const x = r.stairX - 2.6,
      z = r.zCore
    const targets =
      r.floor === 'G'
        ? [
            [x + 4.8, z - 2.55],
            [x, z - 2.55],
            [x, z - 17],
          ]
        : [
            [x + 4.8, z + 2.8],
            [x + 6.12, z + 2.8],
            [x + 6.12, z - 17.7],
            [x + 11.87, z - 17.7],
            [x + 11.87, z - 26.67],
          ]
    for (const [i, [u, v]] of targets.entries()) {
      walk(u, v)
      if (record && r.floor === '1' && i === 2) actions.push({ op: 'overlook' })
    }
    const label = r.floor === 'G' ? 'Food Court' : '1220 · Stamp Gallery'
    check(r.zone(walker.x, walker.z) === label, 'Missed ' + label)
    if (record) actions.push({ op: 'visit', label, floor: r.floor })
    for (const [u, v] of targets.reverse().slice(1)) walk(u, v)
    walk(x + 4.8, z + 6.6)
  }
  function stamp(from, lift, returning) {
    stepFree = lift
    enter('SSU-' + from, returning)
    walk(0, campus.room.zCore + 6.6)
    walk(campus.room.stairX + 2.2, campus.room.zCore + 6.6)
    stampVisit()
    vertical(lift)
    stampVisit()
    walk(0, campus.room.zCore + 6.6)
    exit(from === 'G' ? 'SSU-1' : 'SSU-G')
  }
  // Find a walkable path on the actual floor, excluding both vertical
  // cores. Then walk each straight segment through the normal controller.
  function traverse(id, targetPoint) {
    const room = campus.room
    const goal = targetPoint ?? toGround(floorSill(doors.get(id), room.bridge), 0, -1.1)
    const center = Math.ceil(Math.max(room.width, room.depth) * 3) + 8
    const width = center * 2 + 1
    const index = ({ x, z }) => (center + Math.round(z * 5)) * width + center + Math.round(x * 5)
    const x = (i) => ((i % width) - center) / 5
    const z = (i) => (Math.floor(i / width) - center) / 5
    const valid = (u, v) =>
      !room.blocked(u, v, 0.302) &&
      !(
        Math.abs(v - room.zCore) < 1.62 &&
        ((u < room.stairX + 0.2 && u > room.stairX - 6.8) || Math.abs(u - room.liftX) < 0.48)
      )
    const target = index(goal),
      origin = index(walker)
    const prev = new Int32Array(width * width),
      queue = new Int32Array(prev.length)
    let head = 0,
      tail = 0
    queue[tail++] = origin
    prev[origin] = origin
    while (head < tail && !prev[target]) {
      const i = queue[head++]
      for (const j of [i - 1, i + 1, i - width, i + width]) {
        if (prev[j]) continue
        if (valid(x(j), z(j))) {
          queue[tail++] = j
          prev[j] = i
        } else prev[j] = -1
      }
    }
    check(prev[target] > 0, 'No same-floor route to ' + id)
    const turns = [target]
    for (let node = target; node !== origin; node = prev[node])
      if (node - prev[node] !== prev[node] - prev[prev[node]]) turns.push(prev[node])
    for (const i of turns.reverse()) walk(x(i), z(i))
    check(campus.room === room, 'Unexpected floor transition ' + id)
  }
  function esj() {
    stepFree = true
    for (const floor of ['G', '1']) {
      const main = 'ESJ-' + floor
      for (const { id } of additionalExits('ESJ', floor)) {
        enter(main)
        traverse(id)
        exit(id)
        enter(id, true)
        traverse(main)
        exit(main)
      }
    }
    enter('ESJ-Loft')
    check(
      campus.room.transitions.every((p) => p.kind === 'exit'),
      'Loft shortcut',
    )
    exit('ESJ-Loft')
  }
  function load() {
    cell = buildNorth(scene)
    arch.attachNorth(cell)
  }
  function connected(lift) {
    check(!record || lift, 'The rendered itinerary uses the step-free route')
    const west = lift ? 'ESJ-1-patterson' : 'ESJ-1-lobby'
    const mall = lift ? 'ESJ-G' : 'ESJ-1'
    const towardStamp = [
      ...(lift
        ? [
            [64.8, -162.7],
            [79, -162.7],
            [79, -167.4],
          ]
        : [[64.85, -165.71]]),
      [60, -167.4],
      [56, -164],
      ...stampWalk.slice(0, -1),
    ]
    const towardCampus = [
      // Stay behind both column bases while crossing the portico. Join
      // the center of the terrace after clearing the outer column.
      ...(lift ? [[-224.4, -195.84], ...stampRamp.slice(1, -1).reverse()] : [[-223.77, -178]]),
      [-201, -178.6],
      [-177.5, -181.9],
      [-160, -184],
      ...stampWalk.slice(1, 7).reverse(),
      [-4, -164],
      [-4, -150],
      ...(lift ? [[-4, -126]] : []),
    ]
    const outdoors = (points) => {
      for (const [u, v] of points) {
        walk(u, v)
        check(!campus.room, 'Crossed an unexpected door')
        if (record && u === -25 && v === -187.5) actions.push({ op: 'outside', label: 'campus-drive' })
        if (record && u === -252 && v === -195.85) actions.push({ op: 'outside', label: 'west-terrace' })
      }
    }
    // From here through the entire return journey, placement happens only
    // once. The same walker crosses the two buildings and Campus Drive.
    stepFree = lift
    enter('ESJ-G')
    traverse('ESJ-G-hornbake')
    exit('ESJ-G-hornbake')
    outdoors(towardStamp)
    stamp('G', lift, true)
    outdoors(towardCampus)
    enter(west, true)
    if (lift) vertical(true)
    traverse(mall)
    exit(mall)
    enter(mall, true)
    if (lift) vertical(true)
    traverse(west)
    exit(west)
    outdoors(towardCampus.reverse())
    stamp('1', lift, true)
    outdoors(towardStamp.reverse())
    enter('ESJ-G-hornbake', true)
    traverse('ESJ-G')
    exit('ESJ-G')
    if (record) return actions
  }
  function cycle(round) {
    const count = scene.children.length
    stamp('G', round % 2 === 0, round > 1)
    stamp('1', round % 2 !== 0, true)
    // Walk back into the base rectangle before unloading the north cell.
    const retreat = toGround(doors.get('SSU-G'), 0, 21)
    walk(retreat.x, retreat.z)
    const group = scene.getObjectByName('Campus Drive and Stamp')
    check(group && group.children.length, 'Missing northern cell')
    const geometries = new Set(),
      materials = new Set(),
      textures = new Set()
    group.traverse((o) => {
      if (!o.isMesh) return
      geometries.add(o.geometry)
      materials.add(o.material)
      if (o.material.map) textures.add(o.material.map)
    })
    for (const set of [geometries, materials, textures])
      for (const item of set) item.addEventListener('dispose', () => set.delete(item))
    arch.attachNorth()
    cell.dispose()
    check(
      !group.parent && !group.children.length && !geometries.size && !materials.size && !textures.size,
      'Retained resources',
    )
    load()
    check(scene.children.length === count, 'Northern scene grew')
    return { round, passages, steps, children: count }
  }
  load()
  window.route = { cycle, esj, connected, summary: () => ({ passages, steps }) }
}
