// Exercise the end of the Tydings lecture in real time, including turns and
// a partial traverse of the rear aisle. Keep screenshots outside the sample.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { slowestSecond } from './frameRate.mjs'
const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/lecture'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: ['--mute-audio'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  const key = (k) => page.keyboard.press(k)
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  await page.goto(
    url + '#view=v2,-17.976,4.08,3.1416,-.108,1.67,52,13.832,autumn,clear,1,2026-10-14,TYD,G',
  )
  await page.locator('#loading').waitFor({ state: 'hidden' })
  await page.locator('body.inside #cameraControls').waitFor()
  await key('h')
  await snap('closing')
  await key('h')
  await key('t')
  await page.click('#clockDetails')
  await page.check('#cycle')
  await page.click('#setTime')
  await key('h')
  assert.match(await page.textContent('#clock'), /1:49/)
  const sample = page.evaluate(async () => {
    const now = () => new Promise((resolve) => requestAnimationFrame(resolve))
    let previous = await now()
    const start = previous,
      deltas = []
    const canvas = document.getElementById('world')
    let walk = false
    const move = (type) =>
      window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyD', bubbles: true }))
    while (previous - start < 24000) {
      const next = await now()
      deltas.push(next - previous)
      previous = next
      const s = (next - start) / 1000
      if (s > 8 && s < 9 && !walk) {
        move('keydown')
        walk = true
      }
      if (s >= 9 && walk) {
        move('keyup')
        walk = false
      }
    }
    const sorted = deltas.slice().sort((a, b) => a - b)
    const pct = (p) => +sorted[Math.floor(p * sorted.length)].toFixed(1)
    return {
      width: canvas.width,
      height: canvas.height,
      fps: +((deltas.length * 1000) / (previous - start)).toFixed(2),
      p95Ms: pct(0.95),
      p99Ms: pct(0.99),
      worstMs: pct(0.999999),
      over50: deltas.filter((d) => d > 50).length,
      intervalsMs: deltas.map((t) => +t.toFixed(2)),
    }
  })
  for (const dx of [480, -730, 250]) {
    await page.waitForTimeout(4500)
    await page.mouse.move(720 - dx / 2, 411)
    await page.mouse.down()
    await page.mouse.move(720 + dx / 2, 411, { steps: 24 })
    await page.mouse.up()
  }
  const metrics = await sample
  const end = await page.textContent('#clock')
  assert.match(end, /1:50/)
  await snap('departure')
  assert.deepEqual(errors, [])
  writeFileSync(out + '/class-change.json', JSON.stringify(metrics))
  const { intervalsMs, ...summary } = metrics
  summary.slowestSecond = slowestSecond(intervalsMs)
  console.log('Tydings 0130 · 24 seconds through end of class', summary)
} finally {
  await browser.close()
}
