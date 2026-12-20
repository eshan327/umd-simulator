// Walk each switchback and call the car between every pair of adjacent levels.
// No WebGL. Only the ground outside the hall and the parked front door are stubbed.
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright'
import { test } from 'node:test'

async function fixture() {
  const id = 'hall-cores'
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
            ? `
          export { Walker, elevation } from '/src/world'
          export { fronts, stairSection } from '/src/entryGrade'
          export { between, landing } from '/src/floorLevels'
          export { district } from '/src/district'
        `
            : undefined,
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'Halls', inlineDynamicImports: true },
      },
    },
  })
  return result.output.find((c) => c.isEntry).code
}

function walk(code) {
  const { Walker, elevation, fronts, stairSection, between, landing, district } = window.Halls
  const site = fronts.find((d) => d.code === code)
  const { c, s, back, upper } = stairSection(site, elevation)
  const front = {
    code,
    floor: '1',
    id: code + '-1',
    x: site.x + c * (back + 0.485),
    y: upper,
    z: site.z - s * (back + 0.485),
    yaw: Math.atan2(c, -s),
    amount: 0,
    halfWidth: 0.951,
    open(v) {
      this.amount = v
    },
  }
  const player = new Walker(() => false, [])
  const campus = district(
    player,
    () => {},
    [front],
    () => {},
  )
  const check = (ok, why) => {
    if (!ok) throw Error([code, campus.room?.floor, why, player.x.toFixed(3), player.z.toFixed(3)].join(' '))
  }
  function tick(forward = false) {
    if (!campus.busy) {
      player.step(+forward, 0, false, 1 / 60)
      campus.cross()
    }
    campus.update(1 / 60, forward)
  }
  function wait(frames) {
    for (let i = 0; i < frames; i++) tick()
  }
  function go(x, z) {
    player.yaw = Math.atan2(player.x - x, player.z - z)
    const steps = Math.round((60 * Math.hypot(player.x - x, player.z - z)) / 1.45)
    for (let i = 0; i < steps; i++) tick(true)
    wait(30)
    check(Math.hypot(player.x - x, player.z - z) < 0.04, 'blocked on path to ' + [x, z])
  }
  // The visitor looks south from the courtyard, so west is to the right.
  const west = 1
  check(campus.restore(code, 'G'), 'unable to restore')
  check(player.place({ x: 0, z: campus.room.zCore, yaw: 0, pitch: 0 }), 'start')
  const trips = []
  for (const stairs of [true, false])
    for (const dir of [1, -1]) {
      while (between(campus.room, dir)) {
        const r = campus.room
        const { zCore: z, stairX: sx, liftX: lx } = r
        const next = between(r, dir)
        if (stairs) {
          const far = sx + west * (landing + next.run + 0.72)
          const side = 0.69 * west * dir
          go(0, z + side)
          go(far, z + side)
          check(campus.core === 'stairs', 'failed to enter flight')
          check(Math.abs(campus.surface(player.x, player.z) - (dir * next.h) / 2) < 0.01, 'half landing')
          go(far, z - side)
          go(0, z - side)
        } else {
          go(lx + west * 1.06, z)
          check(!player.clear(lx, z), 'walked through closed lift')
          check(campus.prompt() === 'Call elevator' && campus.interact(), 'call')
          wait(70)
          // Sweep the 4.5 mm band where the static obstruction used to arrest
          // the player for one frame even with fully open elevator doors.
          for (let mm = 379; mm <= 386; mm++)
            check(player.clear(lx + (west * mm) / 1000, z), 'closed spot in open doorway')
          go(lx - west * 1.17, z)
          check(campus.prompt() === 'Choose a floor' && campus.interact(), 'select')
          document.querySelector('.carButtons [data-floor="' + next.floor + '"]').click()
          check(campus.busy, 'car departure')
          wait(450)
          check(campus.core === 'lift' && !campus.busy, 'failed ride')
          go(0, z)
          wait(360)
          check(!campus.ride && !player.clear(lx, z), 'empty car still open')
        }
        check(!campus.core && campus.room.floor === next.floor, 'transfer')
        go(0, z)
        trips.push([stairs ? 'stairs' : 'car', r.floor, next.floor].join(' '))
      }
    }
  check(trips.length === 4 * (campus.room.building.floors.length - 1), 'incomplete traversal')
  return trips
}

test('Tydings stair and car serve every adjacent pair both ways', async (t) => {
  const bundle = await fixture()
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--disable-gpu'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1, height: 1 } })
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    await page.setContent(html.slice(html.indexOf('<body>'), html.indexOf('<script')))
    await page.addScriptTag({ content: bundle })
    t.diagnostic((await page.evaluate(walk, 'TYD')).join(', '))
  } finally {
    await browser.close()
  }
})
