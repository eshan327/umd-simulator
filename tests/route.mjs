// Run with node --test tests/route.mjs. Uses an installed Chrome or Playwright Chromium.
// Build the scene in memory so this test never touches a running dev server or draws WebGL frames.
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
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
          export { Scene, Texture, TextureLoader } from 'three'
          export { createLand } from '/src/land'
          export { createArchitecture } from '/src/architecture'
          export { createFountain } from '/src/fountain'
          export { fixtures } from '/src/fixtures'
          export { grove } from '/src/grove'
          export { Walker, elevation, arrivals } from '/src/world'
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
  const surface = (x, z) => arch.surface(x, z) ?? elevation(x, z)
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
  const player = new Walker((x, z, r) => Boolean(blocker(x, z, r)), [...pool.seats, ...details.seats])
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
  // Test every physical seat, including the one reserved for a student during normal play.
  check(pool.seats.length > 0, 'Missing fountain seats')
  for (const seat of [...pool.seats, ...details.seats]) {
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
    147380, 147378, 147376, 147374, 147372, 147371, 147303, 147295, 147203, 146440, 146154, 146145,
    146149, 146148, 146146, 146143, 146127, 146140, 146139, 146689, 147040, 147313, 147312,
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
          throw new Error(
            name + ' blocked by ' + (blocker(u, v, 0.26) || 'bounds') + ' at ' + u + ', ' + v,
          )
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
  function follow(name, points, sprint) {
    const [[x, z]] = points
    check(player.place({ x, z, yaw: 0, pitch: 0 }), name + ' could not start')
    let frames = 0
    for (const [tx, tz] of points) {
      while (Math.hypot(tx - player.x, tz - player.z) > 0.19) {
        if (++frames > 60 * 340) throw new Error(name + ' stopped at ' + player.x + ', ' + player.z)
        player.yaw = Math.atan2(player.x - tx, player.z - tz)
        player.step(1, 0, sprint, 1 / 60)
      }
    }
    return name + ' · ' + (frames / 60).toFixed(1) + ' s simulated'
  }

  // Probe actual blockers, too. An empty collision set would otherwise pass every traversal.
  check(!player.clear(-198.6, 3.8), 'Bronze plinth admits player')
  check(player.clear(-197.2, 3.8), 'Terrapin approach is blocked')
  check(!player.clear(-208.4, 0.4), 'Library doors admit the player')
  check(!player.clear(-179, 2.55), 'Library handrail missing')
  check(!player.clear(-22, -2), 'Sundial blade missing')
  check(!player.clear(35, -3.1), 'Fountain interior admits the player')
  check(!player.clear(trees.lamps[0].x, trees.lamps[0].z), 'Path light admits the player')
  check(!player.clear(details.seats[0].x, details.seats[0].z), 'Bench admits the player')
  for (const seat of details.seats)
    check(player.clear(seat.standX, seat.standZ), 'Seat blocked at ' + JSON.stringify(seat))
  const bench = Array.from({ length: 3601 }, (_, i) => {
    const { x, z } = testPose('walk', i / 60, pool.seats[0])
    return [x, z]
  })
  return [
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
    follow('Walk uphill', route, false),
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
      (pool.seats.length + details.seats.length) +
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
    await page.addScriptTag({ content: script })
    for (const result of await page.evaluate(checkRoutes)) t.diagnostic(result)
  } finally {
    await browser.close()
  }
})
