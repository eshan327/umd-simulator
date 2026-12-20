// Run against a production preview. This test holds a real chunk request,
// then uses public controls and real time for every turn and crossing.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { frameStats, slowestSecond } from './frameRate.mjs'
const out = process.env.OUT ?? 'test-results/streaming'
const url = process.env.URL ?? 'http://127.0.0.1:4181/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio', '--enable-precise-memory-info'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
const errors = [],
  samples = []
const report = {
  browser: browser.version(),
  errors,
  samples,
  loaded: 0,
  mode: process.env.QUALITY ?? 'manual',
}
const area = (hasText) => page.locator('#where').filter({ hasText }).waitFor({ state: 'attached' })
const key = (k) => page.keyboard.press(k)
const click = (s) => page.locator(s).click()
const snap = (id) => page.screenshot({ path: out + '/' + id + '.jpg', quality: 90 })
const enter = () =>
  page
    .locator('#action')
    .filter({ hasText: /Enter Stamp/ })
    .waitFor()
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(m.text())) errors.push(m.text().slice(0, 420))
})
// No forced collection. Use deltas since context creation, counting deletes
// as well as acquisitions. The JS heap and handles are not VRAM readings.
function instrument() {
  const gl = WebGL2RenderingContext.prototype
  const live = { Buffer: 0, Texture: 0, Program: 0, VertexArray: 0, Framebuffer: 0 }
  for (const kind of Object.keys(live)) {
    const created = new WeakSet()
    for (const verb of ['create', 'delete']) {
      const name = verb + kind,
        call = gl[name]
      gl[name] = function (...args) {
        const value = call.apply(this, args)
        if (verb === 'create' && value) {
          created.add(value)
          live[kind]++
        }
        if (verb === 'delete' && created.delete(args[0])) live[kind]--
        return value
      }
    }
  }
  const upload = gl.bufferData
  let bytes = 0,
    intervals = [],
    previous = 0
  gl.bufferData = function (target, data, usage, ...rest) {
    if (usage === this.STATIC_DRAW) bytes += data?.byteLength ?? 0
    return upload.call(this, target, data, usage, ...rest)
  }
  const raf = (t) => {
    if (previous && t > previous) intervals.push(Math.round((t - previous) * 1000) / 1000)
    previous = t
    requestAnimationFrame(raf)
  }
  requestAnimationFrame(raf)
  window.collect = () => {
    const canvas = document.getElementById('world')
    const result = {
      bytes,
      live: { ...live },
      intervals,
      width: canvas.width,
      height: canvas.height,
      heap: performance.memory?.usedJSHeapSize,
      where: document.getElementById('where').textContent,
    }
    bytes = 0
    intervals = []
    previous = 0
    return result
  }
}
async function sample(id) {
  const { intervals, ...rest } = await page.evaluate(() => window.collect())
  const result = { id, ...rest, ...frameStats(intervals), slowestSecond: slowestSecond(intervals) }
  console.log(result)
  samples.push(result)
  assert.deepEqual(errors, [])
}
async function turn(direction) {
  const half = Math.PI / 0.00235 / 2
  await page.mouse.move(720 - direction * half, 430)
  await page.mouse.down()
  await page.mouse.move(720 + direction * half, 430, { steps: 22 })
  await page.mouse.up()
}
async function travel(door) {
  await key('b')
  await click('[data-door="' + door + '"]')
  await click('#confirmTravel')
}
async function move(code, until) {
  await page.keyboard.down(code)
  try {
    await until()
  } finally {
    await page.keyboard.up(code)
  }
}
const held = Promise.withResolvers()
try {
  await page.addInitScript(instrument)
  await page.route('**/northDistrict-*.js', async (route) => {
    report.loaded++
    await held.promise
    await route.continue()
  })
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 })
  page.setDefaultTimeout(16000)
  await area(/ODK/)
  assert.equal(report.loaded, 0, 'district eagerly requested')
  report.readyMs = await page.evaluate(() => performance.now())
  await key('Escape')
  await click('#options')
  await click('[data-tab="video"]')
  await page.selectOption('#quality', report.mode)
  await key('Escape')
  const response = page.waitForResponse(/northDistrict-.*\.js$/)
  const request = page.waitForRequest(/northDistrict-.*\.js$/)
  await travel('SSU-G')
  await request
  await key('Escape')
  await area(/ODK/)
  held.resolve()
  assert.ok((await response).ok())
  await page.waitForTimeout(650)
  await area(/ODK/)
  await sample('cancelled')
  await travel('SSU-1')
  await area(/Stamp · Main/)
  await enter()
  await page.waitForTimeout(1100)
  await sample('arrival')
  await snap('main')
  await turn(1)
  await key('v')
  await page
    .locator('#motion')
    .filter({ hasText: /Scooter/ })
    .waitFor()
  await move('w', () => area('Campus Drive'))
  await move('Space', () => page.waitForTimeout(1050))
  await area('Campus Drive')
  await sample('scooter-south')
  await turn(-1)
  await snap('u-turn')
  await move('w', () =>
    page
      .locator('#motion')
      .filter({ hasText: /On foot/ })
      .waitFor(),
  )
  await enter()
  await sample('scooter-north')
  // Cross the old limit z=-190 twice per loop. The Campus Drive label
  // starts >10 m from the sill and the entry prompt returns within 3.25 m.
  await page.keyboard.down('Shift')
  for (let i = 1; i <= 10; i++) {
    await move('s', () => area('Campus Drive'))
    await move('w', enter)
    await sample('return-' + i)
  }
  await page.keyboard.up('Shift')
  await key('e')
  await area(/SSU · 1/)
  await snap('inside')
  await sample('entry')
  assert.equal(report.loaded, 1)
  const warm = samples.filter((s) => s.id.startsWith('return-')).slice(2)
  for (const kind of ['Buffer', 'Texture', 'Program', 'Framebuffer'])
    assert.ok(
      !warm.slice(1).every((s, i) => s.live[kind] > warm[i].live[kind]),
      'Unbounded ' + kind + ' growth',
    )
  assert.deepEqual(errors, [])
} finally {
  held.resolve()
  writeFileSync(out + '/stream.json', JSON.stringify(report, null, 2))
  await browser.close()
}
