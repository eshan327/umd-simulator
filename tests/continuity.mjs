// Real input against the production page, with equal animation-frame deltas.
// This checks movement and transfer semantics. Use bench.mjs for real timing.
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/continuity'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
const p = await browser.newPage({ viewport: { width: 1152, height: 720 }, deviceScaleFactor: 1 })
const errors = []
p.on('pageerror', (err) => errors.push(err.message))
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('Unable to load'))
    errors.push(m.text().slice(0, 780))
})
p.setDefaultTimeout(25000)
const key = (code) => p.keyboard.press(code)
const click = (selector) => p.locator(selector).click()
const image = (name) => p.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
const action = () => p.textContent('#action span')
const where = () => p.textContent('#where')
const hz = 20
const hold = async (code, frames = 1) =>
  p.evaluate(
    async ({ code, frames }) => {
      const fire = (type) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }))
      const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
      if (code) fire('keydown')
      for (let i = 0; i < frames; i++) await tick()
      if (code) {
        fire('keyup')
        // Let the walker's velocity damp to zero before changing direction.
        for (let i = 0; i < 9; i++) await tick()
      }
    },
    { code, frames },
  )
const wait = (seconds) => hold(null, Math.ceil(seconds * hz))
const walk = (key, metres) => hold('Key' + key, Math.round((metres * hz) / 1.45))
const turn = async (sign, dy = 0) => {
  const distance = (sign * Math.PI) / (2 * 0.00235)
  await p.mouse.move(576 - distance / 2, 354)
  await p.mouse.down()
  await p.mouse.move(576 + distance / 2, 354 + dy)
  await wait(0.12)
  await p.mouse.up()
  await wait(0.25)
}
let section = 'loading'
const expectInside = async (code, floor) => {
  const label = await where()
  assert.ok(
    label.startsWith(code + ' · ' + floor + ' · '),
    'Expected ' + code + ' ' + floor + ', saw ' + label,
  )
  assert.equal(await p.locator('body.inside').count(), 1)
  console.log(section, label)
}
const entrance = async (code, floor = '1') => {
  section = code + '-approach'
  await key('b')
  await click('[data-door="' + code + '-' + floor + '"]')
  await click('#confirmTravel')
  await wait(0.4)
  assert.match(await action(), /Enter/)
  assert.equal(await p.locator('body.inside').count(), 0)
}
const talkToCompanion = async () => {
  await p.locator('#talk').waitFor({ state: 'visible', timeout: 2000 })
  await key('f')
  await p.locator('#dialogue').waitFor({ state: 'visible' })
  const name = await p.textContent('#dialogue strong')
  await image(section + '-companion')
  await key('Escape')
  return name
}
const board = async (floor, edge, companion = false) => {
  section = 'call-' + floor
  await turn(1)
  await walk('W', edge - 1.06)
  assert.match(await action(), /Call elevator/)
  await key('e')
  await wait(1.13)
  await image('elevator-open-' + floor)
  section = 'board-' + floor
  await walk('W', 2.23)
  assert.match(await action(), /Choose a floor/)
  let traveler
  if (companion) {
    await turn(-1)
    traveler = await talkToCompanion()
    await turn(1)
  }
  await key('e')
  await click('.carButtons [data-floor="' + floor + '"]')
  await wait(1.45)
  await image('riding-to-' + floor)
  section = 'arrive-' + floor
  return traveler
}
try {
  await p.addInitScript((hz) => {
    const raf = window.requestAnimationFrame.bind(window)
    let simulated = performance.now(),
      last = -1
    window.requestAnimationFrame = (fn) =>
      raf((ts) => {
        if (ts !== last) {
          last = ts
          simulated += 1000 / hz
        }
        fn(simulated)
      })
    // Capture the same view link available to a visitor if a walk fails.
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(s) {
          window.viewLink = s
        },
      },
    })
  }, hz)
  await p.goto(url)
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await entrance('MCK')
  section = 'library-inside'
  await walk('W', 5.36)
  await expectInside('MCK', '1')
  await image('library-first-floor')
  section = 'turning-landing'
  const far = 4.44 + 1.36 + 3.212 + 0.74
  await walk('A', far)
  await turn(1, 152)
  await image('turning-landing')
  await turn(-1, -152)
  await walk('S', 1.38)
  section = 'upper-landing'
  await walk('D', far)
  await expectInside('MCK', '2')
  await image('upper-landing')
  await walk('W', 0.69)
  await board('1', 4.44)
  await wait(3.75)
  await expectInside('MCK', '1')
  await walk('S', 5.61)
  await turn(1)
  section = 'return-through-door'
  await walk('W', 4.48)
  assert.equal(await p.locator('body.inside').count(), 0, 'Library exit')
  await image('out-to-the-mall')
  // Walk straight back in. This time share the trip up to the stacks and
  // recognize the same student after both have stepped out of the car.
  section = 'library-reentry'
  await turn(1)
  await turn(1)
  await walk('W', 3.8)
  await expectInside('MCK', '1')
  const rider = await board('5', 4.44, true)
  await wait(9.75)
  await expectInside('MCK', '5')
  await walk('S', 2.24)
  await turn(-1)
  const arrived = await talkToCompanion()
  assert.equal(arrived, rider)
  console.log('Shared elevator and rejoined', arrived)
  await walk('A', 3.37)
  await walk('W', 3.1)
  await image('stacks')
  await key('b')
  await click('#exitHall')
  for (const code of ['TYD', 'ESJ']) {
    await entrance(code)
    section = code + '-walk-in'
    await walk('W', 3.87)
    await expectInside(code, '1')
    await turn(1)
    await turn(1)
    await image(code + '-doorway')
    section = code + '-walk-out'
    await walk('W', 3.87)
    assert.equal(await p.locator('body.inside').count(), 0, code + ' exit')
  }
  assert.deepEqual(errors, [])
  console.log(
    'Walked through all three entrances in both directions. Climbed and rode back down in McKeldin.',
  )
} catch (e) {
  console.error(
    'Failed at',
    section,
    await where(),
    await action(),
    await p.textContent('#notice'),
    errors.slice(0, 3),
  )
  await image('FAILED-' + section)
  if (!(await p.locator('dialog[open]').count())) {
    await key('c')
    if (await p.isVisible('#share')) {
      await click('#share')
      console.error('View', await p.evaluate(() => window.viewLink))
    }
  }
  throw e
} finally {
  await browser.close()
}
