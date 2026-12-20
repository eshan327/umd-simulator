import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const server = process.env.URL || 'http://127.0.0.1:4181/'
const dir = process.env.OUT || 'test-results/scenes'
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', headless: false })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error' || e.text().includes('Unable to load'))
      errors.push(e.text().slice(0, 430))
  })
  p.on('requestfailed', (q) => errors.push(q.url().slice(0, 140)))
  p.setDefaultTimeout(24000)
  const click = (x) => p.locator(x).click()
  const key = (k) => p.keyboard.press(k)
  const snap = async (name) => {
    await p.waitForTimeout(670)
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 92, timeout: 27000 })
    console.log(name)
  }
  await p.goto(server)
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await snap('day')
  await key('Escape')
  await click('#options')
  await p.focus('[data-tab="video"]')
  await key('Enter')
  assert.ok(await p.isVisible('#menu[open] #video'))
  await key('Escape')
  await key('t')
  await snap('panel')
  await key('ArrowRight')
  await key('Shift+ArrowLeft')
  assert.match(await p.textContent('output[for=hour]'), /3:11 PM/)
  await key('Escape')
  await key('t')
  assert.match(await p.textContent('output[for=hour]'), /3:15 PM/)
  await click('#clockDetails')
  await click('[data-hour="sunset"]')
  await click('#setTime')
  await snap('sunset')
  await key('t')
  await click('#clockDetails')
  await click('[data-hour="21.75"]')
  await click('#setTime')
  await snap('night')
  await key('t')
  await click('#clockDetails')
  await click('[data-hour="15.25"]')
  await click('[data-sky="snow"]')
  assert.equal(await p.inputValue('#season'), 'winter')
  await click('#setTime')
  await snap('snow')
  await key('t')
  await click('#clockDetails')
  await p.selectOption('#season', 'spring')
  await click('[data-sky="rain"]')
  await click('#setTime')
  await snap('rain')
  await key('t')
  await click('#clockDetails')
  await click('#restoreLight')
  await click('#setTime')
  await key('e')
  await p.locator('#action').filter({ hasText: 'Stand up' }).waitFor()
  await key('c')
  await click('[data-frame="air"]')
  await p.keyboard.down('Space')
  await p.waitForFunction(() => document.querySelector('#altitude').valueAsNumber > 64)
  await p.keyboard.up('Space')
  assert.ok(await p.isVisible('#cameraControls'))
  await click('[data-frame="air"]')
  await key('t')
  await click('#clockDetails')
  await click('[data-hour="sunset"]')
  await click('#setTime')
  assert.ok(await p.isVisible('#cameraControls'))
  assert.equal(await p.inputValue('#altitude'), '64')
  assert.equal(await p.inputValue('#lens'), '48')
  await key('t')
  await click('#clockDetails')
  assert.equal(await p.getAttribute('[data-hour="sunset"]', 'aria-pressed'), 'true')
  await click('#restoreLight')
  await click('#setTime')
  await snap('inspector')
  await key('h')
  await snap('air')
  await key('h')
  for (const view of ['front', 'bronze', 'upper']) {
    await click('[data-frame="' + view + '"]')
    await key('h')
    await snap(view)
    await key('h')
  }
  await click('[data-frame="pool"]')
  const file = p.waitForEvent('download')
  await click('#capture')
  await (await file).saveAs(dir + '/pool.png')
  await p.locator('#cameraControls summary').click()
  await p.setInputFiles('#reference', dir + '/day.jpg')
  await p.locator('#overlay').waitFor({ state: 'visible' })
  await key('t')
  await key('t')
  assert.ok(await p.isVisible('#cameraControls'))
  assert.ok(await p.isVisible('#overlay'))
  await click('#clearReference')
  assert.ok(await p.isHidden('#overlay'))
  if (server.startsWith('http')) {
    // Isolate the copy test from the desktop clipboard.
    await p.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value) => {
            window.testViewLink = value
          },
        },
      }),
    )
    await click('#share')
    const link = await p.evaluate(() => window.testViewLink)
    assert.ok(link.startsWith(server + '#view='))
    await key('Escape')
    await p.locator('#action').filter({ hasText: 'Stand up' }).waitFor()
    await p.goto(link)
    await p.locator('#cameraControls').waitFor({ state: 'visible' })
  }
  await key('Escape')
  await key('m')
  await click('#challenge')
  await p.locator('#journey').waitFor({ state: 'visible' })
  const readTime = async () => {
    const text = await p.locator('#journey span').innerText()
    const [, minutes, seconds] = text.match(/(\d+):(\d+)$/)
    return Number(minutes) * 60 + Number(seconds)
  }
  assert.match(await p.locator('#journey').innerText(), /350 m straight-line/)
  await p.waitForFunction(() =>
    document.querySelector('#journey span').textContent.endsWith('0:01'),
  )
  const checkPause = async (open, close) => {
    const start = await readTime()
    await open()
    await p.waitForTimeout(2250)
    await close()
    await p.waitForTimeout(330)
    assert.ok((await readTime()) - start <= 1, 'Timed walk kept running during a pause')
    await p.waitForFunction(
      (time) => {
        const [, min, sec] = document
          .querySelector('#journey span')
          .textContent.match(/(\d+):(\d+)$/)
        return Number(min) * 60 + Number(sec) > time
      },
      start,
      { timeout: 5000 },
    )
  }
  await checkPause(
    () => key('m'),
    () => key('Escape'),
  )
  // Desktop Chrome automation can keep background pages visible.
  // Reproduce its visibility events without relying on the window manager.
  const setHidden = (hidden) =>
    p.evaluate((hidden) => {
      if (hidden) Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      else delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await checkPause(
    () => setHidden(true),
    () => setHidden(false),
  )
  await click('#journey button')
  assert.ok(await p.isHidden('#journey'))
  await key('r')
  await p.setViewportSize({ width: 390, height: 844 })
  await key('t')
  await snap('mobile')
  assert.ok(await p.locator('#inspector').evaluate((el) => el.scrollWidth === el.clientWidth))
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
