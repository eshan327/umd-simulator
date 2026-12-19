// Repeatable photographic review of the front and both end walls. The route
// tests check alignment and terrain. The interiors tests raycast each pane.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { program, roomSpan } from '../src/interiorProgram.ts'
import { buildings } from '../src/campus.ts'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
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
try {
  await p.goto(url)
  await p.locator('#loading').waitFor({ state: 'hidden' })
  for (const b of buildings) {
    for (const floor of [b.floors[0], b.floors.at(-1)]) {
      const { depth, columns, roomWidth, twinWings, court, theme, loft, halls } = program(b, floor)
      const aisle = halls?.hub
        ? roomSpan(halls.hub, depth) / 2
        : loft
          ? 4.56
          : b.code === 'MCK'
            ? 6.26
            : theme.modern
              ? 5.91
              : 5.44
      const W = aisle + columns * roomWidth + (twinWings ? 3.22 : 0)
      const D = depth + (loft ? 2.61 : b.code === 'MCK' ? 3.64 : 3.12)
      const bridge = twinWings && !court ? 3.12 + 6.16 : D
      for (const [name, x, z, yaw] of [
        ['east', W - 2, 0, -1.57],
        ['front', 0, bridge - 2.4, 3.14],
        ['west', -W + 2, 0, 1.57],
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
        if (await p.locator('#cameraControls').isVisible()) await p.keyboard.press('h')
        await p.waitForTimeout(170)
        await p.screenshot({ path: out + '/' + id + '.jpg', quality: 88 })
      }
      console.log(b.code, floor, Math.round(W), Math.round(D))
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
