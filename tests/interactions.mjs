// Against a production preview. Keep a single page to exercise focus return
// and transitions between features without resetting state on every action.
import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { chromium } from 'playwright'
import { sunsetMinute } from '../src/solar.ts'

const url = process.env.URL || 'http://127.0.0.1:4181/'
const errors = []
let browser, page
const key = (code) => page.keyboard.press(code)
const click = (selector) => page.locator(selector).click()
const show = (selector, hasText) => page.locator(selector).filter({ hasText }).waitFor()
const hidden = (selector) => page.locator(selector).waitFor({ state: 'hidden' })
const start = async () => {
  await key('m')
  await click('#challenge')
  await show('#journey', /350 m straight-line/)
}
const settings = async () => {
  await key('t')
  await click('#clockDetails')
}
const share = async () => {
  await click('#share')
  return page.evaluate(() => window.copied)
}
const restore = async (link) => {
  await page.goto(link)
  await show('#cameraControls')
  assert.equal(await page.isChecked('#cycle'), false)
}

before(async () => {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: process.env.HEADLESS === '1',
    args: ['--mute-audio'],
  })
  page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (link) => (window.copied = link) },
    })
  })
  await page.goto(url)
  await hidden('#loading')
  page.setDefaultTimeout(6500)
})

afterEach(async (t) => {
  if (!t.passed) {
    await page.goto('about:blank')
    await page.goto(url)
    await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 })
  }
})

after(async () => {
  await browser?.close()
  assert.deepEqual(errors, [])
})

test('B then MCK, or M then B, opens the directory ready for typing', async () => {
  for (const travel of [false, true]) {
    if (travel) await key('m')
    await key('b')
    await page.keyboard.type('MCK')
    assert.equal(await page.inputValue('#findRoom'), 'MCK')
    assert.ok(await page.isVisible('#findRoom:focus'))
    assert.ok(await page.locator('#menu').evaluate((el) => el.scrollWidth === el.clientWidth))
    await key('ArrowDown')
    assert.ok(await page.isVisible('#hallList button:focus'))
    await key('ArrowUp')
    await page.keyboard.type('b')
    assert.equal(await page.inputValue('#findRoom:focus'), 'MCKb')
    await key('Backspace')
    await key('Enter')
    await show('#route strong', 'McKeldin')
    await key('Escape')
    await show('#world:focus')
  }
  await page.setViewportSize({ width: 1024, height: 720 })
})

test('A timed walk allows running and blocks both scooter controls, even with a hidden timer', async () => {
  await key('v')
  await show('#motion', 'Scooter')
  await start()
  await show('#motion', 'On foot')
  await key('h')
  await hidden('#journey')
  await key('v')
  await key('h')
  await show('#journey')
  await show('#notice', /on foot/i)
  await show('#motion', 'On foot')
  await key('f')
  await show('#motion', 'Running')
  await key('Escape')
  await click('#ride')
  await show('#notice', /on foot/i)
  await show('#motion', 'Running')
  await key('f')
  await show('#journey', /0:0[1-9]/)
  await start()
  assert.match(await page.textContent('#journey span'), /0:00$/)
  await click('#journey button')
  await hidden('#journey')
  await key('v')
  await show('#motion', 'Scooter')
  await key('v')
  await show('#motion', 'On foot')
})

test('Previewing a destination preserves the timer, committing replaces it', async () => {
  for (const query of ['MCK', 'MCK 2100A']) {
    const preview = async () => {
      await key('b')
      await page.fill('#findRoom', query)
      await key('Enter')
      await show('#route strong', 'McKeldin')
    }
    await start()
    await preview()
    await key('Escape')
    await show('#journey')
    assert.ok(await page.isHidden('#unpin'))
    await preview()
    await page.getByRole('button', { name: 'Walk there' }).click()
    await show('#unpin', 'McKeldin')
    assert.ok(await page.isHidden('#journey'))
    await start()
    await hidden('#unpin')
    await preview()
    await click('#confirmTravel')
    await show('#action', 'Enter')
    assert.ok(await page.isHidden('#journey'))
  }
})

test('Fast travel, reset, photo mode and benchmark entry end the challenge', async () => {
  await start()
  await key('m')
  await page.locator('#locations button').last().click()
  assert.ok(await page.isHidden('#journey'))
  await start()
  await key('r')
  assert.ok(await page.isHidden('#journey'))
  await start()
  await key('c')
  assert.ok(await page.isHidden('#journey'))
  await key('Escape')
  await start()
  await key('Escape')
  await click('#options')
  await click('[data-tab="metrics"]')
  await click('[data-bench="seat"]')
  await show('#notice', /Esc to cancel/)
  await key('Escape')
  assert.ok(await page.isHidden('#journey'))
})

test('Sunset previews the local minute for the chosen date and Escape discards it', async () => {
  await settings()
  const original = [await page.inputValue('#date'), await page.inputValue('#hour')]
  const sunset = page.getByRole('button', { name: 'Sunset' })
  for (const date of ['2026-06-21', '2026-10-14', '2026-12-21', '2026-03-08', '2026-11-01']) {
    await page.fill('#date', date)
    await sunset.click()
    assert.equal(await page.inputValue('#hour'), String(sunsetMinute(date)))
    assert.equal(await sunset.getAttribute('aria-pressed'), 'true')
    await click('#later')
    assert.equal(await sunset.getAttribute('aria-pressed'), 'false')
  }
  await key('Escape')
  await settings()
  assert.deepEqual([await page.inputValue('#date'), await page.inputValue('#hour')], original)
  await key('Escape')
})

test('Links from both clock states open paused, with the v2 reserved field unchanged', async () => {
  if (!url.startsWith('http')) return
  for (const running of [true, false]) {
    await settings()
    await page.setChecked('#cycle', running)
    if (!running) await click('#later')
    await click('#setTime')
    await key('c')
    const link = await share()
    assert.equal(link.split(',')[10], '0')
    await key('Escape')
    await restore(link)
    assert.equal(await share(), link)
    await key('Escape')
  }
})

test('Legacy Tydings links, a minute boundary, clock resume and a blocked pose', async () => {
  for (const [pose, flag] of [['-21.25', 1], ['v2,-17.976', 0]]) {
    await restore(url + '#view=' + pose + ',4.08,0,-.108,1.67,52,13.833,autumn,clear,' + flag + ',2026-10-14,TYD,G')
    if (url.startsWith('http')) assert.match(await share(), /#view=v2,20\.6,2\.22,3\.1416,/)
    await key('Escape')
  }
  await page.waitForTimeout(1700) // 13.833 is only 1.2 seconds shy of 1:50.
  assert.equal(await page.textContent('#clock'), '1:49 PM')
  await settings()
  await page.check('#cycle')
  await click('#setTime')
  await page.waitForFunction(() => document.querySelector('#clock').textContent === '1:50 PM')
  await restore(url + '#view=v2,300,0,0,0,1.65,52,15.25,autumn,clear,1,2026-10-14,MCK,1')
  await show('#notice', 'nearest landing')
  await show('body.inside #cameraControls')
  await key('Escape')
})
