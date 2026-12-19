// With the preview server running, exercise the controls and save the actual WebGL frames.
import { chromium, webkit } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
const url = process.env.URL || 'http://127.0.0.1:4181/'
const wk = process.argv.includes('--webkit')
const output = process.env.OUT || 'test-results/' + (wk ? 'webkit' : 'chrome')
mkdirSync(output, { recursive: true })
const browser = await (wk ? webkit : chromium).launch(
  wk ? {} : { channel: 'chrome', headless: false },
)
const desktop = { width: 1672, height: 941 }
const errors = []
try {
  const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1 })
  page.setDefaultTimeout(15000)
  page.on('request', (q) => {
    if (q.url().startsWith('http') && new URL(q.url()).origin !== new URL(url).origin)
      errors.push(q.url())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() > 399) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Unable to load the local student models'))
      errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  const check = (selector, text) =>
    page
      .locator(selector)
      .filter({ hasText: text })
      .waitFor({ state: selector === '#where' ? 'attached' : 'visible' })
  const click = (selector) => page.click(selector)
  const key = (k) => page.keyboard.press(k)
  const snap = async (name) => {
    await page.waitForTimeout(450)
    const path = output + '/' + name + '.jpg'
    await page.screenshot({ path, type: 'jpeg', quality: 93, timeout: 24000 })
    console.log(path)
  }
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  await page.waitForTimeout(650)
  await check('#where', 'ODK Fountain')
  await check('#action', 'Sit on the edge')
  await snap('fountain')
  await key('e')
  await check('#action', 'Stand up')
  await snap('seated')
  await key('m')
  await check('#places', 'Fast travel')
  await key('Escape')
  await check('#action', 'Stand up')
  await key('e')
  await check('#action', 'Sit on the edge')
  await key('m')
  await snap('map')
  const trip = async (i, name) => {
    await page.locator('#locations button').nth(i).click()
    await check('#where', name)
  }
  await trip(0, 'East lawn')
  await snap('east-lawn')
  await key('m')
  await trip(2, 'Library plaza')
  await snap('plaza')
  // Look back and up at the entrance, then walk away for a wider view.
  const drag = async (x0, y0, x1, y1) => {
    await page.mouse.move(x0, y0)
    await page.mouse.down()
    await page.mouse.move(x1, y1, { steps: 12 })
    await page.mouse.up()
  }
  // Keep both drag endpoints on screen even on a small laptop display.
  // Check the actual yaw so a missed drag cannot masquerade as a passing screenshot.
  const heading = async () => {
    await key('c')
    const link = await page.evaluate(async () => {
      let copied = ''
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value) => {
            copied = value
          },
        },
      })
      document.querySelector('#share').click()
      return copied
    })
    await key('Escape')
    return Number(link.split(',')[3])
  }
  const beforeTurn = url.startsWith('http') ? await heading() : 0
  await drag(1080, 580, 407, 457)
  await drag(1080, 580, 407, 458)
  await page.waitForTimeout(200)
  assert.ok(
    !url.startsWith('http') || Math.abs((await heading()) - beforeTurn - Math.PI) < 0.06,
    'Expected to be looking back at the library',
  )
  await page.keyboard.down('Shift')
  await page.keyboard.down('s')
  await page.waitForTimeout(4200)
  await page.keyboard.up('s')
  await page.keyboard.up('Shift')
  await snap('library')
  await key('r')
  await check('#where', 'ODK Fountain')
  await key('Escape')
  await snap('pause')
  await click('#audio')
  assert.equal(await page.getAttribute('#audio', 'title'), 'Enable sound')
  await click('#audio')
  await click('#options')
  await click('[data-tab="video"]')
  await page.selectOption('#quality', 'manual')
  await page.selectOption('#shadows', '1')
  await page.selectOption('#pixels', '0')
  await page.selectOption('#water', '0')
  await page.selectOption('#quality', 'auto')
  assert.ok(await page.locator('#water').isDisabled())
  await page.selectOption('#quality', 'manual')
  assert.deepEqual(
    await Promise.all(['#water', '#shadows', '#pixels'].map((id) => page.inputValue(id))),
    ['0', '1', '0'],
  )
  await snap('graphics')
  await page.selectOption('#quality', 'auto')
  await click('[data-tab="metrics"]')
  await click('[data-bench="suite"]')
  await check('#notice', '1 / 6')
  await key('Escape')
  await check('#notice', 'Test canceled')
  await key('Escape')
  await click('#options')
  await click('[data-tab="metrics"]')
  await click('[data-bench="seat"]')
  await check('#notice', 'Seated')
  await key('Escape')
  await check('#notice', 'Test canceled')
  await key('h')
  assert.ok(await page.isHidden('#hud'))
  await key('h')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#notice').waitFor({ state: 'hidden' })
  await snap('narrow')
  await key('m')
  await snap('narrow-map')
  assert.ok(await page.locator('#menu').evaluate((el) => el.clientWidth >= el.scrollWidth))
  const plan = page.locator('#plan')
  const box = await plan.boundingBox()
  // Tap the east lawn marker in the narrow map, then return by the destination list.
  await plan.click({ position: { x: box.width * 0.93, y: box.height * 0.38 } })
  await check('#where', 'East lawn')
  await key('m')
  await trip(1, 'ODK Fountain')
  assert.deepEqual(errors, [])
  console.log('Playback and controls passed in', browser.version())
} finally {
  await browser.close()
}
