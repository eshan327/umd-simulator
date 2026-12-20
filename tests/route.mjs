// Run with node --test tests/route.mjs. Uses an installed Chrome or Playwright Chromium.
// Build the scene in memory so this test never touches a running dev server or draws WebGL frames.
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync } from 'node:fs'
import { build } from 'vite'
import { chromium } from 'playwright'

const entry = 'mall-route-test'
const bundle = async () => {
  const result = await build({
    root: fileURLToPath(new URL('..', import.meta.url)),
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: entry,
        resolveId(id) {
          if (id === entry) return id
        },
        load(id) {
          if (id === entry)
            return `
          export { buildings } from '/src/campus'
          export { program } from '/src/interiorProgram'
          export { entryFor } from '/src/roomCatalog'
          export { librarySetback } from '/src/libraryPlan'
          export { fronts,stairSection,toe } from '/src/entryGrade'
          export { world as channel, edges, pavement, tread } from '/src/basinGrade'
          export { Scene, Texture, TextureLoader, Raycaster, Vector3, PerspectiveCamera } from 'three'
          export { toCampus, atDoor } from '/src/portals'
          export { createLand } from '/src/land'
          export {buildNorth} from '/src/northDistrict'
          export { createArchitecture } from '/src/architecture'
          export { createFountain } from '/src/fountain'
          export { fixtures } from '/src/fixtures'
          export { grove } from '/src/grove'
          export { Walker, elevation, arrivals } from '/src/world'
          export { explore } from '/src/explore'
          export { testPose } from '/src/trace'
          export { default as walks } from '/study/data/walks.json'
        `
        },
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: entry,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'Mall', inlineDynamicImports: true },
      },
    },
  })
  return result.output.find((chunk) => chunk.type === 'chunk' && chunk.isEntry).code
}

function checkRoutes() {
  const {
    Scene,
    Texture,
    TextureLoader,
    createLand,
    createArchitecture,
    createFountain,
    grove,
    fixtures,
    Walker,
    elevation,
    arrivals,
    testPose,
    walks,
  } = window.Mall
  function check(ok, message) {
    if (!ok) throw new Error(message)
  }

  // Skip external texture fetches. Native Canvas2D and Path2D still compute pavement and tree positions.
  TextureLoader.prototype.load = () => new Texture()
  const scene = new Scene()
  const land = createLand(scene)
  const arch = createArchitecture(scene, elevation)
  arch.attachNorth(window.Mall.buildNorth(scene))
  const { PerspectiveCamera, toCampus, atDoor } = window.Mall
  const eye = new PerspectiveCamera(),
    projected = new PerspectiveCamera()
  // Check both registration at the sill and sightlines from compressed floors.
  // A camera below grade sees the sky beneath the bottoms of nearby buildings.
  for (const building of window.Mall.buildings) {
    const doors = arch.doors.filter((d) => d.code === building.code)
    for (const floor of building.floors) {
      const primary = window.Mall.entryFor(building, floor)
      const door = doors.find((d) => !d.opening && d.floor === primary)
      const { frame: { bridge }, mapped } = window.Mall.program(building, floor)
      const setback =
        building.code === 'MCK' && building.entryFloor !== floor ? window.Mall.librarySetback : 0
      const [originX, originZ] = mapped.outsideOrigin ?? [0, bridge + setback]
      const room = { building, floor, bridge, originX, originZ }
      for (const x of [-18, 0, 18])
        for (const dz of [0, -5, -16, -25]) {
          eye.position.set(x, 1.65, room.bridge + dz)
          toCampus(projected, eye, room, door)
          const pos = projected.position
          const local = atDoor(door, pos)
          const tag = building.code + ' ' + floor + ' at ' + x + ',' + dz
          check(Math.hypot(local.x - x + originX, local.z - dz + originZ - bridge) < 1e-6, 'Window registration ' + tag)
          check(pos.y > elevation(pos.x, pos.z), 'Sightline below terrain ' + tag)
          if (floor === door.floor && x === 0 && dz === 0)
            check(Math.abs(pos.y - door.y - 1.65) < 1e-6, 'Door height ' + tag)
        }
    }
  }
  const surface = (x, z) => arch.surface(x, z) ?? elevation(x, z)
  // Test the actual triangular substrate, including the curved Mitchell
  // stair and positions on either side of each entrance centerline.
  const { fronts, stairSection, toe, channel, edges, pavement, tread } = window.Mall
  for (const entry of fronts) {
    const p = stairSection(entry, elevation)
    for (let v = -p.span + 0.35; v <= p.span - 0.35; v += 0.125) {
      const u = toe(p, v) + 0.002,
        x = p.x + p.c * u + p.s * v,
        z = p.z - p.s * u + p.c * v
      check(Math.abs(land.surface(x, z) - p.base) < 0.023, entry.code + ' raised edge at ' + v)
      check(
        Math.abs(surface(x, z) - surface(x - p.c * 0.025, z + p.s * 0.025)) < 0.023,
        entry.code + ' camera step at ' + v,
      )
    }
  }
  for (const side of [-1, 1])
    for (const v of [2.92, 3.51, 4.4]) {
      for (const drop of edges.slice(1, -1))
        for (let i = -2; i <= 2; i++) {
          const center = drop + i * tread
          for (const dx of [-0.15, 0, 0.15]) {
            const p = channel(center + dx, v * side)
            check(land.surface(p.x, p.z) < pavement(center), 'ground intersects fountain stair at ' + center)
            check(
              Math.abs(surface(p.x, p.z) - pavement(center)) < 0.064,
              'camera deviates from stair at ' + center,
            )
          }
        }
    }
  const trees = grove(scene, land, arch.blocked)
  const details = fixtures(scene, land)
  const pool = createFountain(scene, surface)
  const blocker = (x, z, r) =>
    details.blocked(x, z, r)
      ? 'bench or bin'
      : pool.inside(x, z, r)
        ? 'fountain'
        : arch.blocked(x, z, r)
          ? 'structure'
          : trees.blocked(x, z, r)
            ? 'tree or lamp'
            : ''
  const player = new Walker(
    (x, z, r) => Boolean(blocker(x, z, r)),
    [...pool.seats, ...details.seats, ...arch.chairs],
  )
  check(arrivals.length >= 3, 'Missing fast travel destinations')
  for (const dest of arrivals) check(player.place(dest), 'Blocked arrival at ' + dest.name)

  const report = window.Mall.buildings.map((h) => {
    check(player.clear(h.x, h.z), 'Blocked main entrance at ' + h.name)
    let approach = 0
    while (
      approach < 12 &&
      !arch.blocked(h.x - Math.sin(h.yaw) * approach, h.z - Math.cos(h.yaw) * approach, 0.26)
    )
      approach += 0.1
    return (
      h.code +
      ' ' +
      blocker(h.x, h.z, 0.26) +
      ' ' +
      approach.toFixed(1) +
      'm to wall, grade ' +
      surface(h.x, h.z).toFixed(2)
    )
  })
  // Test every physical seat.
  check(pool.seats.length > 0, 'Missing fountain seats')
  for (const seat of [...pool.seats, ...details.seats, ...arch.chairs]) {
    const p = { x: seat.standX, z: seat.standZ, yaw: seat.yaw, pitch: 0 }
    const at = p.x + ', ' + p.z
    check(player.place(p), 'Blocked standing point at ' + at)
    check(player.toggleSeat() && player.seat === seat, 'Cannot sit from ' + at)
    check(
      player.toggleSeat() && !player.seat && player.x === p.x && player.z === p.z,
      'Cannot stand at ' + at,
    )
  }

  // The walk layer stores northings. Reverse segments as needed to walk from the east lawn to the library.
  const ids = [
    147380, 147378, 147376, 147374, 147372, 147371, 147303, 147295, 147203, 146440, 146154, 146145, 146149,
    146148, 146146, 146143, 146127, 146140, 146139, 146689, 147040, 147313, 147312,
  ]
  const route = [[155, -4]]
  for (const id of ids) {
    const walk = walks.find((w) => w.id === id)
    check(walk?.xy.length > 1, 'Missing sidewalk ' + id)
    const points = walk.xy.map(([x, n]) => [x, -n])
    if (id !== 147295) points.reverse()
    const [x, z] = route.at(-1)
    // The approach from the east lawn crosses open grass before the first sidewalk.
    if (route.length > 1)
      check(Math.hypot(points[0][0] - x, points[0][1] - z) < 0.05, 'Gap at sidewalk ' + id)
    route.push(...points)
  }

  function inspect(name, points, maxJump) {
    let samples = 0,
      distance = 0,
      peak = 0
    let [x, z] = points[0],
      y = surface(x, z)
    check(player.clear(x, z), name + ' start blocked')
    for (const [endX, endZ] of points.slice(1)) {
      const dx = endX - x,
        dz = endZ - z,
        length = Math.hypot(dx, dz)
      const n = Math.ceil(length / 0.025) // At most 2.5 cm, approximately a walking frame at 60 Hz.
      for (let i = 1; i <= n; i++) {
        const u = x + (dx * i) / n,
          v = z + (dz * i) / n,
          h = surface(u, v)
        if (!player.clear(u, v))
          throw new Error(name + ' blocked by ' + (blocker(u, v, 0.26) || 'bounds') + ' at ' + u + ', ' + v)
        const jump = Math.abs(h - y)
        if (!(jump <= maxJump)) throw new Error(name + ' height jump ' + jump + ' m at ' + u + ', ' + v)
        peak = Math.max(peak, jump)
        samples++
        y = h
      }
      distance += length
      x = endX
      z = endZ
    }
    check(samples > 0, name + ' has no samples')
    return `${name} · ${distance.toFixed(1)} m, ${samples} samples, largest vertical step ${(peak * 100).toFixed(2)} cm`
  }

  // Follow the centerline with the real fixed-step controller, including
  // acceleration and cornering. A series of clear point samples alone could
  // miss a snag at the entrance or on a sharp turn.
  function follow(name, points, sprint, timer) {
    const [[x, z]] = points
    check(player.place({ x, z, yaw: 0, pitch: 0 }), name + ' could not start')
    let frames = 0
    for (const [tx, tz] of points) {
      while (Math.hypot(tx - player.x, tz - player.z) > 0.19) {
        if (++frames > 60 * 340) throw new Error(name + ' stopped at ' + player.x + ', ' + player.z)
        player.yaw = Math.atan2(player.x - tx, player.z - tz)
        player.step(1, 0, sprint, 1 / 60)
        if (timer && frames % 6 === 0) {
          const distance = Math.hypot(player.x - arrivals[2].x, player.z - arrivals[2].z)
          timer.advance(100)
          timer.tick()
          check(timer.timedWalk === distance >= 8, name + ' timer at ' + distance + ' m')
        }
      }
    }
    return name + ' · ' + (frames / 60).toFixed(1) + ' s simulated'
  }

  function timedWalk() {
    const travel = (i) => player.place(arrivals[i])
    const views = window.Mall.explore(
      player,
      new Set(),
      () => {},
      () => {},
      travel,
      {},
    )
    document.querySelector('#challenge').click()
    check(views.timedWalk, 'Walk did not start')
    const report = follow('Walk uphill', route, false, views)
    check(!views.timedWalk && document.querySelector('#journey').hidden, 'Timer still active at plaza')
    check(document.querySelector('#notice').textContent.includes('plaza reached'), 'Missing finish time')
    return report
  }

  // Probe actual blockers, too. An empty collision set would otherwise pass every traversal.
  check(!player.clear(164.878, -4.409), 'Memorial planting admits player')
  check(!player.clear(-186.49, 10.773), 'Library retaining wall admits player')
  check(arch.chairs.length >= 2, 'Administration chairs missing')
  for (const seat of arch.chairs) check(!player.clear(seat.x, seat.z), 'Adirondack chair admits player')
  check(!player.clear(-198.6, 3.8), 'Bronze plinth admits player')
  check(player.clear(-197.2, 3.8), 'Terrapin approach is blocked')
  check(!player.clear(-208.4, 0.4), 'Library doors admit the player')
  check(!player.clear(-188, 2.255), 'Library handrail missing')
  check(!player.clear(-22, -2), 'Sundial blade missing')
  check(!player.clear(35, -3.1), 'Fountain interior admits the player')
  check(!player.clear(trees.lamps[0].x, trees.lamps[0].z), 'Path light admits the player')
  check(!player.clear(details.seats[0].x, details.seats[0].z), 'Bench admits the player')
  for (const seat of details.seats)
    check(player.clear(seat.standX, seat.standZ), 'Seat blocked at ' + JSON.stringify(seat))
  // Walk through the actual hinge planes in local positive/negative depth.
  const doorIds = new Set(arch.doors.map((d) => d.id))
  check(
    doorIds.size === arch.doors.length && doorIds.size >= 23,
    'Missing or duplicate articulated entrances',
  )
  for (const id of ['ESJ-G-southwest', 'ESJ-G-hornbake', 'ESJ-1-lobby', 'ESJ-1-patterson', 'SSU-1', 'SSU-G'])
    check(doorIds.has(id), 'Missing ' + id)
  const doorChecks = []
  check(pool.falls.length === 4, 'The fountain must have four falls')
  check(pool.seats.length === 40, 'The fountain must keep the full rim seating plan')
  const levels = [...new Set(pool.seats.map((s) => s.y))].sort((a, b) => b - a)
  check(levels.length === 5 && Math.abs(levels[0] - levels[4] - 2.38) < 0.001, 'Five pools and 2.38 m fall')
  for (const s of pool.seats) {
    const rise = s.y - surface(s.standX, s.standZ)
    check(rise > 0.31 && rise < 0.58, 'Unusable rim height ' + rise)
  }
  scene.updateMatrixWorld(true)
  const facades = []
  scene.traverse((mesh) => {
    if (mesh.isMesh && /Campus ·|Stamp ·|McKeldin Library|articulated door/.test(mesh.name))
      facades.push(mesh)
  })
  const ray = new window.Mall.Raycaster()
  const vec = (x, y, z) => new window.Mall.Vector3(x, y, z)
  const clearances = []
  for (const door of arch.doors) {
    const tag = door.id
    if (door.opening) {
      const { floor, opening: o } = door
      const building = window.Mall.buildings.find((b) => b.code === door.code)
      const base = arch.doors.find((d) => !d.opening && d.code === door.code && d.floor === floor)
      const { bridge } = window.Mall.program(building, floor).frame
      eye.position.set(o.x, 1.65, o.z)
      toCampus(projected, eye, { building, floor, bridge, originX: 0, originZ: bridge }, base)
      const p = projected.position
      check(Math.hypot(p.x - door.x, p.z - door.z, p.y - door.y - 1.65) < 0.001, 'Door alignment ' + tag)
    }
    const at = (d) => [door.x + d * Math.sin(door.yaw), door.z + d * Math.cos(door.yaw)]
    check(!player.clear(...at(0)), tag + ' closed leaf admits player')
    const [tx, tz] = at(-0.063)
    const out = vec(Math.sin(door.yaw), 0, Math.cos(door.yaw))
    const right = vec(Math.cos(door.yaw), 0, -Math.sin(door.yaw))
    const origin = vec(tx, door.y + 1.65, tz)
    const toward = out.clone().negate()
    ray.far = 2.24
    ray.set(origin.clone().addScaledVector(out, 2.163).addScaledVector(right, 0.31), toward)
    const hit = ray.intersectObjects(facades, false)[0]
    check(hit?.object.name.includes('articulated'), tag + ' no closed door, first hit ' + hit?.object.name)
    const pane = hit.object.material
    check(
      pane.transparent && !pane.depthWrite && pane.opacity > 0 && pane.opacity < 0.35,
      tag + ' must retain a translucent, non-depth-writing pane in the closed leaf',
    )
    ray.far = 2.16
    door.open(0.25)
    check(!player.clear(...at(0)), tag + ' admits the player too early in a swing')
    door.open(1)
    for (const offset of [-0.37, 0, 0.37]) {
      const o = origin.clone().addScaledVector(right, offset)
      for (const [a, n] of [
        [o, out],
        [o.clone().addScaledVector(out, 2.163), toward],
      ]) {
        ray.set(a, n)
        const block = ray.intersectObjects(facades, false)[0]
        if (block)
          clearances.push(tag + ' sightline blocked by ' + block.object.name + ' at ' + block.distance)
      }
    }

    doorChecks.push(inspect(tag + ' threshold', [at(2.1), at(-0.21)], 0.035))
    check(Math.abs(surface(...at(0)) - door.y) < 0.025, tag + ' door at wrong elevation')
    door.open(0)
    check(!player.clear(...at(0)), tag + ' failed to close')
  }
  check(!clearances.length, clearances.join(' / '))
  const sideChecks = []
  for (const [id, points] of [
    [
      'ESJ southwest ramp',
      [
        [-5.8, -76],
        [-5.8, -115.85],
      ],
    ],
    [
      'ESJ Hornbake ramp',
      [
        [64.85, -161.38],
        [64.8, -162.46],
        [79, -162.46],
        [79, -167.4],
      ],
    ],
    [
      'ESJ Hornbake steps',
      [
        [64.8, -161.44],
        [64.8, -167.4],
      ],
    ],
    [
      'ESJ upper lobby',
      [
        [0.8, -149.84],
        [-4, -150],
        [-4, -164],
      ],
    ],
  ]) {
    sideChecks.push(inspect(id, points, 0.036), inspect(id + ' return', points.slice().reverse(), 0.036))
  }
  sideChecks.push(
    inspect(
      'ESJ west terrace',
      [
        [-13.774, -121.31],
        [2.56, -121.31],
        [2.56, -116.62],
      ],
      0.036,
    ),
  )
  sideChecks.push(
    inspect(
      'ESJ upper walk',
      [
        [-13.774, -125.12],
        [2.47, -125.12],
      ],
      0.036,
    ),
  )
  for (const z of [-11.45, 10.83]) {
    const transect = [
      [-192, 0],
      [-181.92, 0],
      [-181.92, z],
      [-175, z],
    ]
    sideChecks.push(inspect('Library side approach', transect, 0.035))
    sideChecks.push(
      inspect(
        'Cross old landing seam',
        [
          [-181, 0],
          [-181, z],
        ],
        0.035,
      ),
    )
  }
  for (const sign of [-1, 1]) {
    const point = (x) => [x - 0.247, -2.606 - 0.01447 * x + 3.54 * sign]
    sideChecks.push(inspect('Fountain 74.135 m · 51.1 s at 1.45 m/s', [point(0), point(74.135)], 0.035))
  }
  const bench = Array.from({ length: 3601 }, (_, i) => {
    const { x, z } = testPose('walk', i / 60, pool.seats[0])
    return [x, z]
  })
  return [
    ...doorChecks,
    ...sideChecks,
    inspect('East lawn to library', route, 0.05),
    inspect('Library to east lawn', route.slice().reverse(), 0.05),
    inspect(
      'Descent from portico',
      [
        [-207.8, 0.4],
        [-163, 0.4],
      ],
      0.18,
    ),
    inspect(
      'Stairs and portico',
      [
        [-163, 0.4],
        [-207.8, 0.4],
      ],
      0.18,
    ),
    inspect('Benchmark walk', bench, 0.05),
    timedWalk(),
    follow('Sprint downhill', route.slice().reverse(), true),
    follow(
      'Climb steps',
      [
        [-163, 0.4],
        [-207.8, 0.4],
      ],
      true,
    ),
    follow(
      'Descend steps',
      [
        [-207.8, 0.4],
        [-163, 0.4],
      ],
      true,
    ),
    report.join(' / '),
    arrivals.length +
      ' arrivals and ' +
      (pool.seats.length + details.seats.length + arch.chairs.length) +
      ' seat round trips clear',
  ]
}

test('Mall routes, library stairs, arrivals and fountain seating', async (t) => {
  const script = await bundle()
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--disable-gpu'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1, height: 1 } })
    page.on('pageerror', (err) => t.diagnostic(err.message))
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    await page.setContent(html.slice(html.indexOf('<body>'), html.indexOf('<script')))
    await page.addScriptTag({ content: script })
    for (const result of await page.evaluate(checkRoutes)) t.diagnostic(result)
  } finally {
    await browser.close()
  }
})
