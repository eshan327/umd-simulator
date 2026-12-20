// Fixed 962e07f poses. Keep these independent of the current room data.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/fixed'
mkdirSync(out, { recursive: true })
const cameras = [
  ['ODK', 62.3, 0.03, 1.48, -0.125, 52],
  ['library', 0, 27.85, Math.PI, -0.085, 56, 'MCK', '1'],
  ['ESJ', 31, -48, 0, 0.12, 57],
  ['Symons', 126.73, -63, 0, 0.34, 61],
  ['SYM-entry', 0, 6.84, 0, -0.08, 63, 'SYM', '1'],
  ['SYM-0200', 29.94, -29.5, 0, -0.105, 65, 'SYM', 'G'],
  ['Tydings', -151, 93, Math.PI, 0.28, 61],
  ['TYD-entry', 0, 11.84, 0, -0.08, 63, 'TYD', '1'],
  ['TYD-0130', -23.67, -2.47, 0, -0.105, 65, 'TYD', 'G'],
]
const errors = [],
  warnings = [],
  views = {}
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    if (m.type() === 'warning') warnings.push(m.text())
  })
  page.setDefaultTimeout(60000)
  if (url.startsWith('file:')) await page.context().setOffline(true)
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  assert.equal(page.url(), url)
  assert.match(await page.title(), /McKeldin Mall|UMD|Maryland/)
  assert.match(await page.innerText('#where'), /ODK/)
  assert.equal(await page.locator('vite-error-overlay').count(), 0)
  const key = (k) => page.keyboard.press(k)
  const capture = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  await capture('start')
  await key('b')
  const search = page.locator('#findRoom')
  await search.waitFor({ state: 'visible' })
  const focus = await search.evaluate((el) => el === document.activeElement)
  await page.keyboard.type('MCK')
  const typed = (await search.count()) ? await search.inputValue() : null
  if (process.env.BASELINE && !(await search.isVisible())) {
    await key('Escape')
    await key('b')
    await search.waitFor({ state: 'visible' })
  }
  console.log({ url, title: await page.title(), focus, typed })
  if (!process.env.BASELINE) {
    assert.equal(focus, true)
    assert.equal(typed, 'MCK')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('directory-mobile')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await key('Escape')
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const [name, x, z, yaw, pitch, fov, code, floor] of cameras) {
    for (const [hour, sky] of [
      [15.25, 'clear'],
      [18, 'rain'],
    ]) {
      const pose = [x, z, yaw, pitch, 1.65, fov, hour, 'autumn', sky, 0, '2026-10-14']
      if (code) pose.push(code, floor)
      const link = '#view=v2,' + pose.join(',')
      await page.goto(url + link)
      await page.waitForFunction(
        (prefix) =>
          document.body.classList.contains('inside') === !!prefix &&
          (!prefix || document.querySelector('#where').textContent.startsWith(prefix)),
        code ? code + ' · ' + floor + ' · ' : null,
      )
      await page.locator('#cameraControls').waitFor({ state: 'visible' })
      assert.doesNotMatch(await page.textContent('#notice'), /nearest landing/i, name)
      await key('h')
      await page.evaluate(async () => {
        for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
      })
      const id = name + '-' + sky
      await capture(id)
      views[id] = { link, buffer: await page.locator('#world').evaluate((c) => [c.width, c.height]) }
    }
  }
  assert.deepEqual(errors, [])
  console.log('Captured', Object.keys(views).length, 'views, warnings', [...new Set(warnings)].slice(0, 3))
} finally {
  writeFileSync(out + '/checks.json', JSON.stringify({ views, warnings, errors }, null, 2))
  await browser.close()
}
