// Repeatable photographic review of the front and both end walls. The route
// tests check alignment and terrain. The interiors tests raycast each pane.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { program } from '../src/interiorProgram.ts'
import { buildings } from '../src/campus.ts'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
const p = await browser.newPage({ viewport: { width: 1080, height: 675 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 330))
})
const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/windows'
// The two ends are not necessarily equidistant from the door. Use the
// actual outside faces and move the photographer along the wall where
// furniture or a setback interrupts the middle bay. Values are in metres.
const endBays = {
  'MCK-1': [-0.275, 6.625],
  'MCK-7': [1.75, 1.75],
  'JMZ-G': [-3.858, 11.075],
  'JMZ-4': [11.075, 11.075],
  'HJP-4': [8.071, 8.071, 1.6],
  'ESJ-B': [4.667, -9.688, 1.6],
  'ESJ-Loft': [1.375, 1.375],
  'CHC-1': [-1.5, -1.5, 1.14],
}
try {
  await p.goto(url)
  await p.locator('#loading').waitFor({ state: 'hidden' })
  for (const b of buildings) {
    for (const floor of [b.floors[0], b.floors.at(-1)]) {
      const { bridge, wings } = program(b, floor).mapped
      const left = Math.min(...wings.map(([x]) => x))
      const right = Math.max(...wings.map(([, , x]) => x))
      const [leftZ, rightZ, inset = 2] = endBays[b.code + '-' + floor] ?? [0, 0]
      for (const [name, x, z, yaw] of [
        ['east', right - inset, rightZ, -1.57],
        ['front', 0, bridge - 2.4, 3.14],
        ['west', left + inset, leftZ, 1.57],
      ]) {
        const id = b.code + '-' + floor + '-' + name
        await p.goto(
          url +
            '#view=v2,' +
            [
              x,
              z,
              yaw,
              floor === 'B' ? 0.58 : -0.06,
              1.65,
              65,
              13.35,
              'autumn',
              'clear',
              1,
              '2026-10-14',
              b.code,
              floor,
            ].join(','),
        )
        await p.waitForFunction(
          (s) => document.getElementById('where').textContent.startsWith(s),
          b.code + ' · ' + floor,
        )
        // A hash change within one floor doesn't change the floor label.
        // Wait for restored photo controls before checking for a fallback.
        await p.locator('#cameraControls').waitFor({ state: 'visible' })
        assert.doesNotMatch(await p.locator('#notice').textContent(), /nearest landing/i, id)
        await p.keyboard.press('h')
        await p.evaluate(async () => {
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
        })
        await p.screenshot({ path: out + '/' + id + '.jpg', quality: 88 })
      }
      console.log(b.code, floor, left, right)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
