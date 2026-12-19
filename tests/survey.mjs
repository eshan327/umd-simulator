// Repeat the same eye-level photographic survey against any published build.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { teachingFit, meetingFit } from '../src/teachingFit.ts'
import { huddlePlan } from '../src/huddle.ts'
import { buildings } from '../src/campus.ts'
import { program, roomSpan } from '../src/interiorProgram.ts'
import { skinAt } from '../src/facades.ts'
import shells from '../study/data/shells.json' with { type: 'json' }
const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/survey'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: !!process.env.HEADLESS,
  args: ['--mute-audio'],
})
const inspect = process.env.INSPECT === '1'
const page = await browser.newPage({
  viewport: inspect ? { width: 800, height: 500 } : { width: 1320, height: 825 },
})
page.setDefaultTimeout(60000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 240))
})
const selected = process.env.SHOTS ? new RegExp(process.env.SHOTS) : /.*/
const links = {}
async function shot(name, x, z, yaw, pitch, height, fov, b, floor) {
  if (!selected.test(name)) return
  const pose = [x, z, yaw, pitch, height, fov, 13.35, 'autumn', 'clear', 1, '2026-10-14']
  if (b) pose.push(b.code, floor)
  links[name] = '#view=v2,' + pose.join(',')
  if (process.env.RESUME && existsSync(out + '/' + name + '.jpg')) return
  await page.goto(url + links[name])
  await page.waitForFunction(
    (s) =>
      document.body.classList.contains('inside') === Boolean(s) &&
      (!s || document.getElementById('where').textContent.startsWith(s)),
    b ? b.code + ' · ' + floor + ' · ' : null,
  )
  if (await page.isVisible('#cameraControls')) await page.keyboard.press('h')
  await page.waitForTimeout(inspect ? 147 : 240)
  const message = await page.locator('#notice').textContent()
  if (await page.isVisible('#notice')) {
    console.log(name, message)
    if (/nearest landing/.test(message)) errors.push(name + ' invalid camera position')
  }
  await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  console.log(name)
}
try {
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  for (const b of buildings) {
    const d =
      {
        MCK: 58,
        ADM: 48,
        TYD: 21,
        TLF: 18,
        SKN: 23,
        LEE: 23,
        MIT: 27,
        ESJ: 29,
        CHC: 27,
        HJP: 17,
        KEY: 19,
        MMH: 17,
        WDS: 19,
        SYM: 17,
      }[b.code] || 34
    await shot(
      'front-' + b.code,
      b.x + Math.sin(b.yaw) * d,
      b.z + Math.cos(b.yaw) * d,
      b.yaw,
      Math.atan2(b.code === 'MCK' ? 11 : 6, d),
      2.2,
      61,
    )
  }
  // Additional obliques and overview transects can be toggled independently.
  if (process.env.BOUNDS) {
    // Look down all four sides of the surveyed mass, including the shared
    // shells of Woods/Skinner and Key/Taliaferro. Aim within the camera area.
    for (const b of buildings) {
      const xs = [],
        zs = []
      for (const { id, xyz } of shells)
        for (let i = 0; i < xyz.length; i += 3) {
          const z = xyz[i + 2]
          if (skinAt(id, z)?.code.replace('-NEW', '') !== b.code) continue
          xs.push(xyz[i])
          zs.push(z)
        }
      assert(xs.length > 0)
      const midX = (Math.min(...xs) + Math.max(...xs)) / 2
      const midZ = (Math.min(...zs) + Math.max(...zs)) / 2
      for (const [side, dx, dz] of [
        ['east', 1, 0],
        ['north', 0, -1],
        ['west', -1, 0],
        ['south', 0, 1],
      ]) {
        const offset = 0.5 * (dx ? Math.max(...xs) - Math.min(...xs) : Math.max(...zs) - Math.min(...zs))
        const range = offset + 33
        const x = Math.max(-308, Math.min(308, midX + dx * range - dz * 12))
        const z = Math.max(-188, Math.min(168, midZ + dz * range + dx * 12))
        await shot(
          'side-' + b.code + '-' + side,
          x,
          z,
          Math.atan2(x - midX, z - midZ),
          -Math.atan2(23, Math.hypot(x - midX, z - midZ)),
          32,
          71,
        )
      }
    }
    for (const z of [-165, -108, -42, 0, 41, 106, 168])
      for (let x = -282; x <= 284; x += 47)
        await shot('site-' + z + '-' + x, x, z, Math.atan2(x, z), -0.595, 40, 75)
    for (const [id, x, z, yaw, pitch] of [
      ['upper', -23, 4.9, -1.54, -0.18],
      ['lower', 36, -6, 1.45, -0.147],
      ['sundial', -16.6, 1.55, 0.989, -0.131],
      ['steps', -170, 9.4, 1.56, 0.114],
      ['walk', -102, 32, -1.53, 0.028],
      ['east', 103, -21, -1.83, 0.04],
    ])
      await shot('walk-' + id, x, z, yaw, pitch, 1.66, 58)
    await shot('roof-ESJ', -5, -76, -0.68, -0.761, 62, 60)
    await shot('roof-MCK', -202, 40, 0.837, -0.788, 76, 62)
  }
  for (const b of buildings)
    for (const floor of b.floors) {
      const { depth, theme, halls, twinWings, slots, elbow, columns, roomWidth, loft, court } = program(
        b,
        floor,
      )
      if (process.env.SUITES) {
        const layout = program(b, floor)
        const cross = loft ? 2.61 : b.code === 'MCK' ? 3.64 : 3.12
        const center = halls?.hub
          ? roomSpan(halls.hub, depth) * 0.5
          : loft
            ? 4.56
            : b.code === 'MCK'
              ? 6.26
              : theme.modern
                ? 5.91
                : 5.44
        for (const q of layout.plan.suites) {
          const k = q.rotate ?? 0
          const small = Math.min(q.w, q.d) < 3.1
          const approach = q.d / 2 - (small ? 0.29 : 0.49)
          const x = q.x + Math.sign(q.x) * (center + (twinWings ? 3.22 : 0)) - k * approach
          const z = q.z + q.s * (cross - (k ? 0 : approach))
          const yaw = (q.s > 0 ? Math.PI : 0) - (k * Math.PI) / 2
          await shot(
            'suite-' + b.code + '-' + q.number,
            x,
            z,
            yaw,
            small ? -0.31 : -0.15,
            1.59,
            small ? 83 : 70,
            b,
            floor,
          )
        }
      }
      if (process.env.ALL_ROOMS) {
        const cross = loft ? 2.61 : b.code === 'MCK' ? 3.64 : 3.12
        const bridge = cross + (twinWings && !court ? 6.16 : depth)
        const pitch = twinWings || loft || cross + depth < 12.01 ? -0.01 : -0.08
        await shot(
          'landing-' + b.code + '-' + floor,
          0,
          +(bridge - 3.16).toFixed(5),
          0,
          pitch,
          1.65,
          63,
          b,
          floor,
        )
      }
      const aisle = halls?.hub
        ? roomSpan(halls.hub, depth) / 2
        : loft
          ? 4.56
          : b.code === 'MCK'
            ? 6.26
            : theme.modern
              ? 5.91
              : 5.44
      let index = 0
      for (let j = 0; j < columns; j++)
        for (const s of [1, -1])
          for (const k of [-1, 1]) {
            if (elbow && s === -1 && k === 1) continue
            if (s === 1 && (k === -1 ? halls?.west : halls?.east)) {
              if (!j) index++
              continue
            }
            const x = k * (aisle + (twinWings ? 3.22 : 0) + (j + 0.5) * roomWidth)
            const slot = slots[index++]
            if (!slot) continue
            const room = slot.teaching
            if (!room) {
              const cross = loft ? 2.61 : b.code === 'MCK' ? 3.64 : 3.12
              if (slot.title === 'Huddle rooms') {
                for (const { number, side, start, d } of huddlePlan(depth))
                  await shot(
                    'huddle-' + number,
                    x,
                    -cross - start - d / 2,
                    (-side * Math.PI) / 2,
                    -0.214,
                    1.63,
                    68,
                    b,
                    floor,
                  )
              }
              if (slot.title.includes('Studio') && /^\d/.test(slot.title))
                await shot(
                  'studio-' + b.code + '-' + slot.title.split(' ')[0],
                  x,
                  s *
                    (cross +
                      (b.code === 'TYD'
                        ? 2.52
                        : b.code === 'MCK'
                          ? 2.51
                          : slot.title.startsWith('0201')
                            ? 1.91
                            : 2.52)),
                  s === 1 ? Math.PI : 0,
                  -0.07,
                  1.66,
                  66,
                  b,
                  floor,
                )
              const extra = meetingFit(slot.title, roomWidth, depth)
              if (
                extra ||
                [
                  '1135 · Student Financial Services',
                  '0115 · Financial Aid',
                  'FootNotes Café',
                  'Equipment loan',
                  'Reading Room',
                  'Portico Room',
                  'Memory Lab',
                  'Living wall',
                ].includes(slot.title)
              ) {
                await shot(
                  'stop-' + b.code + '-' + slot.title.split(' · ')[0].replaceAll(' ', '-'),
                  x + (k * (extra?.returnWidth ?? 0)) / 2,
                  s * (cross + (extra?.inset ?? 0) + 0.53),
                  s === 1 ? Math.PI : 0,
                  -0.113,
                  1.65,
                  69,
                  b,
                  floor,
                )
              }
              if (process.env.ALL_ROOMS)
                await shot(
                  'bay-' + b.code + '-' + floor + '-' + index,
                  x,
                  s * (cross + 0.51),
                  s === 1 ? Math.PI : 0,
                  -0.093,
                  1.66,
                  68,
                  b,
                  floor,
                )
              continue
            }
            const size = teachingFit(room, roomWidth, depth, b.code)
            await shot(
              'room-' + b.code + '-' + room.number,
              x + k * (size.returnWidth / 2 + (size.across ? size.w / 2 - 0.58 : 0)),
              s * (3.12 + size.inset + (size.across ? size.d / 2 : 0.56)),
              size.across ? (k * Math.PI) / 2 : s === 1 ? Math.PI : 0,
              -0.105,
              1.66,
              61,
              b,
              floor,
            )
          }
      if (!halls) continue
      for (const [side, room] of [
        [-1, halls.west],
        [1, halls.east],
        [0, halls.hub],
      ]) {
        if (!room) continue
        const x = side * ((theme.modern ? 5.91 : 5.44) + (twinWings ? 3.22 : 0) + roomSpan(room, depth) / 2)
        await shot(
          'room-' + b.code + '-' + room.number,
          x,
          side ? 3.94 : -3.94,
          side ? Math.PI : 0,
          -0.115,
          1.68,
          65,
          b,
          floor,
        )
      }
    }
  for (const b of buildings) {
    const floor = b.entryFloor
    const { depth, twinWings, court } = program(b, floor)
    const bridge = twinWings && !court ? 9.28 : depth + (b.code === 'MCK' ? 3.64 : 3.12)
    await shot('lobby-' + b.code, 0, bridge - 2.66, 0, -0.045, 1.65, 63, b, floor)
    await shot('hall-' + b.code, 4.8, 0, -Math.PI / 2, -0.042, 1.65, 63, b, floor)
  }
  assert.deepEqual(errors, [])
} finally {
  writeFileSync(out + '/links.json', JSON.stringify(links, null, 2))
  await browser.close()
}
