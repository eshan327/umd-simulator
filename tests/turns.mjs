// Exercise the real drag handler. A second look after standing still for
// longer than the cache grace period should not re-upload the district.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = process.env.URL || 'http://127.0.0.1:4181/'
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(m.text())) errors.push(m.text())
  })
  await page.addInitScript(() => {
    let bytes = 0,
      previous = 0
    const intervals = []
    const gl = WebGL2RenderingContext.prototype
    const allocate = gl.bufferData
    gl.bufferData = function (target, data, usage, ...args) {
      if (usage === this.STATIC_DRAW) bytes += data?.byteLength || 0
      return allocate.call(this, target, data, usage, ...args)
    }
    const frame = (time) => {
      if (previous) intervals.push(time - previous)
      previous = time
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    window.sample = () => {
      const result = { bytes, longestMs: Math.round(Math.max(0, ...intervals)) }
      bytes = intervals.length = 0
      return result
    }
  })
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 })
  const sample = () => page.evaluate(() => window.sample())
  async function turn(sign) {
    await page.mouse.move(720 - sign * 668, 438)
    await page.mouse.down()
    await page.mouse.move(720 + sign * 668, 438, { steps: 26 })
    await page.mouse.up()
    await page.waitForTimeout(230)
    return sample()
  }
  for (const [name, pose] of [
    ['Library plaza', '-195,.4,-1.556'],
    ['Lower pool', '62.3,.03,1.48'],
    ['Miller approach', '179,-5.2,1.585'],
  ]) {
    await page.goto(url + '#view=v2,' + pose + ',-.075,1.65,52,15.25,autumn,clear,1,2026-10-14')
    if (await page.isVisible('#cameraControls')) await page.keyboard.press('h')
    await page.waitForTimeout(1800)
    await sample()
    const first = await turn(1)
    await page.waitForTimeout(11500)
    await sample()
    const back = await turn(-1)
    console.log(name, { first, back })
    // Small uploads for new people or props are independent of the tiles.
    assert.ok(back.bytes < 1_000_000, name + ' reloaded static buffers on return')
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
