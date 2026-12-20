// URL=http://127.0.0.1:4181/ PORTABLE=portable/McKeldin-Mall.html \
//   OUT=test-results/rendered-walk node tests/renderedWalk.mjs
// This is a rendered control regression. The fixed clock is unsuitable for FPS measurements.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { loadVisitor } from './visitHarness.mjs'

const out = process.env.OUT || 'test-results/rendered-walk'
const portable = process.env.PORTABLE || 'portable/McKeldin-Mall.html'
const editions = {
  served: process.env.URL || 'http://127.0.0.1:4181/',
  portable: pathToFileURL(portable).href,
}
const selected = process.env.EDITION ? [process.env.EDITION] : Object.keys(editions)
assert.ok(selected.every((key) => Object.hasOwn(editions, key)))
if (selected.includes('portable'))
  assert.ok(existsSync(portable), 'Build the offline edition with npm run portable')
const viewport = process.env.WALK_SMALL === '1' ? { width: 800, height: 500 } : { width: 1152, height: 720 }

// Only the browser animation clock is controlled. The production frame loop
// renders every step with a real WebGL context. At most six 60 Hz movement
// ticks fit in the application's 100 ms frame clamp. A shorter final frame
// lets Playwright release W exactly at a corner, independent of GPU speed.
function installClock() {
  const native = window.requestAnimationFrame.bind(window)
  let now = performance.now(),
    last = -1,
    budget = null,
    elapsed = 0,
    frames = 0
  let advance = true
  window.requestAnimationFrame = (fn) =>
    native(function frame(t) {
      if (t !== last) {
        last = t
        advance = budget !== 0
        if (advance) {
          const ticks = Math.min(6, budget ?? 6)
          if (budget !== null) {
            budget -= ticks
            elapsed += ticks
            frames++
          }
          now += ticks * (1000 / 60)
        }
      }
      if (advance) fn(now)
      else native(frame)
    })
  window.walkClock = {
    pause() {
      budget = 0
    },
    resume() {
      budget = null
    },
    step(ticks) {
      if (budget !== 0) throw Error('Overlapping movement')
      budget = ticks
      return new Promise((resolve) => {
        const done = () => (budget === 0 ? native(() => resolve()) : native(done))
        native(done)
      })
    },
    stats() {
      return { frames, simulatedSeconds: elapsed / 60 }
    },
  }
  // Use the public Share button for failure diagnostics only.
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      async writeText(text) {
        window.failedView = text
      },
    },
  })
}

async function visit(browser, edition, actions) {
  const dir = join(out, edition)
  mkdirSync(dir, { recursive: true })
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  const errors = [],
    views = []
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  const report = {
    edition,
    viewport,
    browser: browser.version(),
    headless: process.env.HEADLESS === '1',
    maxFrameMs: 100,
    walkSeconds: 0,
    runSeconds: 0,
    doors: 0,
    lifts: 0,
    errors,
    views,
    passed: false,
  }
  const save = () => writeFileSync(join(dir, 'walk.json'), JSON.stringify(report, null, 2))
  page.setDefaultTimeout(60000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || /Unable to load|context lost/i.test(message.text()))
      errors.push(message.text().slice(0, 400))
  })
  if (edition === 'portable') {
    await page.context().setOffline(true)
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push('External request ' + req.url())
    })
  }
  const key = (k) => page.keyboard.press(k)
  const step = (ticks) => page.evaluate((n) => window.walkClock.step(n), ticks)
  const where = () => page.textContent('#where')
  const action = () => page.textContent('#action span')
  const inside = async (code, floor, label) => {
    assert.ok(await page.locator('body.inside').count(), 'Expected to be inside ' + code)
    const prefix = code + ' · ' + floor + ' · '
    const current = await where()
    assert.ok(current.startsWith(prefix), 'Expected ' + prefix + ' saw ' + current)
    if (label) assert.equal(current, prefix + label)
  }
  const outside = async () => assert.equal(await page.locator('body.inside').count(), 0)
  const photo = async (name) => {
    assert.ok(await page.locator('#hud').isHidden(), 'HUD became visible at ' + name)
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.locator('#notice').waitFor({ state: 'hidden' })
    const file = String(views.length + 1).padStart(2, '0') + '-' + name + '.jpg'
    await page.screenshot({ path: join(dir, file), quality: 92 })
    const view = {
      file,
      area: await where(),
      wallMs: elapsed(),
      ...(await page.evaluate(() => window.walkClock.stats())),
    }
    views.push(view)
    console.log(edition, file, view.area, view.wallMs, 'ms')
    save()
  }
  const turn = async (by, down = 0) => {
    const pixels = -by / 0.00235
    const count = Math.max(1, Math.ceil(Math.abs(pixels) / Math.min(900, viewport.width - 64)))
    const dx = pixels / count
    const x = (viewport.width - dx) / 2,
      y = viewport.height / 2 - 10
    for (let i = 0; i < count; i++) {
      await page.mouse.move(x, y)
      await page.mouse.down()
      if (Math.abs(dx) < 6) await page.mouse.move(x + 10, y)
      await page.mouse.move(x + dx, y + down / count)
      await page.mouse.up()
    }
  }
  const look = async (name, yaw, down) => {
    await turn(yaw, down)
    await step(18)
    await photo(name)
    await turn(-yaw, -down)
    await step(18)
  }
  let index = -1
  try {
    await page.addInitScript(installClock)
    await page.goto(editions[edition])
    await page.locator('#loading').waitFor({ state: 'hidden' })
    // Manual high keeps synthetic 100 ms deltas from lowering image quality.
    await key('Escape')
    await page.click('#options')
    await page.check('#dragOnly')
    assert.equal(await page.inputValue('#sensitivity'), '75')
    await page.click('[data-tab="video"]')
    await page.selectOption('#quality', 'manual')
    await page.click('#close')
    await key('b')
    await page.click('[data-door="ESJ-G"]')
    await page.click('#confirmTravel')
    await key('l')
    await key('h')
    await page.evaluate(() => window.walkClock.pause())
    await step(30)
    report.settings = await page.evaluate(() => ({
      ...Object.fromEntries(
        ['quality', 'water', 'shadows', 'pixels', 'fov', 'sensitivity'].map((id) => [
          id,
          document.getElementById(id).value,
        ]),
      ),
      contact: document.querySelector('#contact').checked,
      time: document.querySelector('#localTime').textContent,
      online: navigator.onLine,
      buffer: [document.querySelector('#world').width, document.querySelector('#world').height],
    }))
    if (edition === 'portable') assert.equal(report.settings.online, false)
    report.readyMs = elapsed()
    await photo('mall-esj-g')
    // From here on the only inputs are pointer drags, W, Shift, E and floor buttons.
    for (index = 0; index < actions.length; index++) {
      const a = actions[index]
      switch (a.op) {
        case 'turn':
          await turn(a.by)
          break
        case 'go':
          if (a.run) await page.keyboard.down('Shift')
          await page.keyboard.down('w')
          await step(a.ticks)
          await page.keyboard.up('w')
          if (a.run) await page.keyboard.up('Shift')
          await step(30)
          report[a.run ? 'runSeconds' : 'walkSeconds'] += a.ticks / 60
          break
        case 'enter':
        case 'exit': {
          const enter = a.op === 'enter'
          await step(12)
          assert.match(await action(), enter ? /^Enter / : /^Step outside/, a.id + ' at ' + (await where()))
          await key('e')
          await step((a.settle ?? 3) * 60)
          if (enter) await inside(a.code, a.floor)
          else await outside()
          report.doors++
          await photo(a.op + '-' + a.id)
          break
        }
        case 'call':
          await step(12)
          assert.equal(await action(), 'Call elevator')
          await key('e')
          await step(60)
          await photo('lift-' + a.code + '-' + a.floor)
          break
        case 'choose':
          assert.equal(await action(), 'Choose a floor')
          await key('e')
          await page.click('.carButtons [data-floor="' + a.floor + '"]')
          await step(360)
          await inside(a.code, a.floor)
          report.lifts++
          break
        case 'disembark':
          await step(360)
          break
        case 'visit':
          await inside('SSU', a.floor, a.label)
          if (a.floor === 'G') await look('food-court', report.doors < 6 ? 0.42 : -0.48, 46)
          else await look('gallery-1220', report.doors < 6 ? 0.64 : -0.81, 14)
          break
        case 'overlook':
          await inside('SSU', '1')
          await look('balcony', report.doors < 6 ? 1.21 : 1.93, 233)
          break
        case 'outside':
          await outside()
          await photo(a.label)
          break
        default:
          throw Error('Unknown action ' + a.op)
      }
      assert.deepEqual(errors, [])
    }
    await outside()
    assert.equal(report.doors, 12)
    assert.equal(report.lifts, 4)
    for (const place of ['food-court', 'gallery-1220'])
      assert.equal(views.filter((v) => v.file.endsWith(place + '.jpg')).length, 2)
    report.passed = true
  } catch (error) {
    report.failure = { index, instruction: actions[index], error: String(error) }
    if (!page.isClosed()) {
      await page.evaluate(() => window.walkClock?.resume())
      await page.screenshot({ path: join(dir, 'failure.jpg') })
      Object.assign(report.failure, {
        area: await where(),
        prompt: await action(),
        notice: await page.textContent('#notice'),
      })
      if (!(await page.locator('dialog[open]').count())) {
        await key('c')
        if (await page.isVisible('#share')) {
          await page.click('#share')
          report.failure.view = await page.evaluate(() => window.failedView)
        }
      }
    }
    console.error(edition, report.failure)
    throw error
  } finally {
    report.totalMs = elapsed()
    save()
    await page.close()
  }
}

mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
try {
  const planner = await browser.newPage()
  await loadVisitor(planner, true)
  const actions = await planner.evaluate(() => window.route.connected(true))
  await planner.close()
  writeFileSync(join(out, 'actions.json'), JSON.stringify(actions))
  for (const edition of selected) await visit(browser, edition, actions)
} finally {
  await browser.close()
}
