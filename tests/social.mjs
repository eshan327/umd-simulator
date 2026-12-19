// Run with the preview server, e.g. URL=http://127.0.0.1:4181/ node tests/social.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.env.URL || 'http://127.0.0.1:4181/'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADED !== '1',
  args: ['--mute-audio', '--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 700 }, deviceScaleFactor: 1 })
  p.setDefaultTimeout(25000)
  p.on('pageerror', (error) => errors.push(error.message))
  p.on('console', (message) => {
    if (message.type() === 'error' || message.text().includes('Unable to load the local student models'))
      errors.push(message.text().slice(0, 200))
  })
  const key = (code) => p.keyboard.press(code)
  const click = (id) => p.locator(id).click()
  const shown = (id, visible = true) => p.locator(id).waitFor({ state: visible ? 'visible' : 'hidden' })
  const reply = () => p.innerText('#dialogue p')
  const drag = async (dx, dy = 0) => {
    await p.mouse.move(845, 320)
    await p.mouse.down()
    await p.mouse.move(845 + dx, 320 + dy)
    await p.mouse.up()
  }
  async function approach() {
    await shown('#loading', false)
    await drag(-98)
    // The simulator caps elapsed time at 100ms on long frames. Hold W and
    // Shift for 3.2 simulated seconds so this works on software rendering too.
    await p.evaluate(
      () =>
        new Promise((resolve) => {
          const input = (code, down) =>
            window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
          requestAnimationFrame((start) => {
            input('ShiftLeft', true)
            input('KeyW', true)
            let elapsed = 0,
              last = start
            function advance(t) {
              elapsed += Math.min(100, t - last)
              last = t
              if (elapsed < 3200) return requestAnimationFrame(advance)
              input('KeyW', false)
              input('ShiftLeft', false)
              resolve()
            }
            requestAnimationFrame(advance)
          })
        }),
    )
    await drag(-609, 58)
    await shown('#talk')
    assert.match(await p.innerText('#talk span'), /Theo Chang/)
    console.log('Reached the south lawn')
  }
  await p.goto(url)
  await approach()
  await key('f')
  await shown('#dialogue')
  assert.equal(await p.innerText('#dialogue strong'), 'Theo Chang')
  const first = await reply()
  await key('1')
  assert.match(await reply(), /catching up/)
  await key('Escape')
  await shown('#talk')
  await key('f')
  assert.match(await reply(), /Back again/)
  await key('2')
  await shown('#responses select')
  await p.locator('#responses select').selectOption('TYD')
  await key('1')
  assert.match(await reply(), /Tydings Hall.*metres/)
  await key('Escape')
  await key('t')
  await click('#clockDetails')
  await click('[data-hour="21.75"]')
  await click('#setTime')
  await p.waitForFunction(() => document.getElementById('clock').textContent.includes('9:45'))
  await shown('#talk', false)
  await key('f')
  assert.equal(await p.locator('#dialogue').isVisible(), false)
  await key('t')
  await click('#clockDetails')
  await click('[data-hour="15.25"]')
  await p.locator('#busy').uncheck()
  await click('#setTime')
  await p.waitForFunction(() => document.getElementById('clock').textContent.includes('3:15'))
  await shown('#talk', false)
  await key('t')
  await click('#clockDetails')
  await p.locator('#busy').check()
  await click('#setTime')
  await shown('#talk')
  await key('f')
  assert.match(await reply(), /Did you find Tydings Hall/)
  await key('3')
  assert.match(await reply(), /See you around/)
  await shown('#dialogue', false)
  await p.reload()
  await approach()
  await key('f')
  assert.equal(await reply(), first)
  assert.deepEqual(errors, [])
  console.log(
    'Greeting, friend, directions, time jump, students toggle, recognition and reload reset passed.',
  )
} finally {
  await browser.close()
}
