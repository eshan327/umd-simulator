// Run against a preview, e.g. HEADLESS=1 OUT=/tmp/hall-views node tests/hallWalks.mjs.
// Limit a run with HALL=TYD or HALL=SYM, and ORDER=stairs or ORDER=lift.
// HALL_SMALL=1 reduces the preview size on hosts with limited GPU memory.
// Fixed RAF timestamps exercise production movement, not hardware performance.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'
import { between, landing } from '../src/floorLevels.ts'

const url = process.env.URL ?? 'http://127.0.0.1:4181/'
const out = process.env.OUT ?? 'test-results/hall-walks'
const hall = process.env.HALL
const order = process.env.ORDER
if (hall) assert.match(hall, /^(SYM|TYD)$/)
if (order) assert.match(order, /^(stairs|lift)$/)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
const viewport = process.env.HALL_SMALL === '1' ? { width: 720, height: 450 } : { width: 1024, height: 640 }
const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const press = (key) => page.keyboard.press(key)
const click = (selector) => page.locator(selector).click()
const where = () => page.textContent('#where')
const prompt = () => page.textContent('#action span')
let stage = 'load'
const hidden = async () => assert.equal(await page.locator('#hud').evaluate((el) => el.hidden), true, stage)
const shot = async (name) => {
  stage = name
  await hidden()
  await page.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
  console.log(name, await where())
}

// Keep the last partial frame for short stops at the doors. The game
// subdivides each frame into 1/60 s steps for collision.
const hold = (ms, code, run = false) =>
  page.evaluate(
    async ({ ms, code, run }) => {
      const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
      const event = (key, type) => window.dispatchEvent(new KeyboardEvent(type, { code: key, bubbles: true }))
      if (run) event('ShiftLeft', 'keydown')
      if (code) event(code, 'keydown')
      for (; ms > 0.001; ms -= 100) {
        window.frameMs = Math.min(100, ms)
        await tick()
      }
      window.frameMs = 100
      if (code) event(code, 'keyup')
      if (run) event('ShiftLeft', 'keyup')
      if (code) for (let i = 0; i < 5; i++) await tick()
    },
    { ms, code, run },
  )
const move = (key, m, run = false) => hold((m * 1000) / (run ? 4.5 : 1.45), 'Key' + key, run)
const turn = async (right = 1) => {
  const dx = (right * Math.PI) / 2 / 0.00235
  await page.mouse.move((viewport.width - dx) / 2, viewport.height / 2)
  await page.mouse.down()
  await page.mouse.move((viewport.width + dx) / 2, viewport.height / 2)
  await page.mouse.up()
  await hold(200)
}
const inside = async (code, level) => {
  assert.ok((await where()).startsWith(code + ' · ' + level + ' · '), stage + ' ' + (await where()))
  assert.equal(await page.locator('body.inside').count(), 1)
  await hidden()
}
async function walk(building, stairsFirst) {
  const { code } = building
  const label = code + '-' + (stairsFirst ? 'stairs' : 'lift')
  const {
    bridge,
    core: [stairX, liftX, coreZ],
  } = program(building, '1').mapped
  const run = between({ building, floor: '1' }, -1).run
  // Use the visitor's bearings from the plans, independent of the model's sign.
  const west = code === 'TYD' ? 'D' : 'A',
    east = code === 'TYD' ? 'A' : 'D',
    north = code === 'TYD' ? 'S' : 'W',
    south = code === 'TYD' ? 'W' : 'S'
  async function stairs(to) {
    stage = label + '-stairs-to-' + to
    // Enter on the clear side of the landing, then choose the descending
    // or ascending flight before crossing its first tread.
    const reach = landing + run + 0.72
    await move(north, 0.69)
    await move(west, Math.abs(stairX) + 0.65)
    if (to === 'G') await move(south, 1.38)
    await move(west, reach - 0.65)
    await move(to === 'G' ? north : south, 1.38)
    await move(east, reach - 0.65)
    if (to === '1') await move(north, 1.38)
    await move(east, Math.abs(stairX) + 0.65)
    await move(south, 0.69)
    await inside(code, to)
  }
  async function lift(to) {
    stage = label + '-lift-to-' + to
    const towardCar = code === 'TYD' ? -1 : 1
    await turn(towardCar)
    await move('W', Math.abs(liftX) - 1.06)
    assert.match(await prompt(), /Call elevator/)
    await press('e')
    await hold(1150)
    await move('W', 2.23)
    assert.match(await prompt(), /Choose a floor/)
    await press('e')
    await click('.carButtons [data-floor="' + to + '"]')
    await hold(6000)
    await inside(code, to)
    await move('S', Math.abs(liftX) + 1.17)
    await turn(-towardCar)
  }
  stage = label + '-approach'
  await press('b')
  await click('[data-door="' + code + '-1"]')
  await click('#confirmTravel')
  await hold(500)
  assert.match(await prompt(), /Enter/)
  if (!(await page.locator('#hud').evaluate((el) => el.hidden))) await press('h')
  // Run the long straight sections and approach both faces of the
  // exterior door on foot so the leaves have time to swing clear.
  await move('S', 9, true)
  await shot(stage)
  await move('W', 9, true)
  await move('W', 4.2)
  const corridor = bridge - 2.1 - (code === 'TYD' ? 0 : coreZ)
  await move('W', corridor, corridor > 5)
  await inside(code, '1')
  if (code === 'TYD') {
    stage = label + '-1132'
    // Turn west, take the passage running north, and enter the flat
    // classroom through the westernmost of its three doors.
    const route = [
      ['D', 21.5, true],
      ['S', 16.5, true],
      // Align with the gap between the open door and the first desk
      // before crossing the threshold, so we can retrace the same line.
      ['D', 6.74],
      ['S', 5.73],
    ]
    for (const leg of route) await move(...leg)
    await turn(-1)
    await shot(stage)
    assert.match(await where(), /1132/)
    await turn(-1)
    for (const leg of route.reverse()) await move(...leg)
    await turn()
    await turn()
    await move('W', -coreZ, true)
    // A clipped door on the way out can leave us against the stair
    // jamb, even when the room label correctly reported 1132.
    assert.equal(await where(), 'TYD · 1 · Tydings Hall', label + ' return to center of landing')
  }
  await shot(label + '-landing')
  await (stairsFirst ? stairs : lift)('G')
  await move(coreZ < 0 ? 'S' : 'W', Math.abs(coreZ), Math.abs(coreZ) > 5)

  // Follow the corridor bends and the doors by distance. Do not recenter these
  // from a modified classroom's position, which would mask a bad move.
  const path =
    code === 'SYM'
      ? [
          ['D', 15, true],
          ['W', 65.97, true],
          ['A', 16.1, true],
          ['S', 6.32],
          ['A', 10.41],
        ]
      : [
          ['D', 15.94, true],
          ['S', 2.22],
          ['D', 4.66],
        ]
  for (const leg of path) await move(...leg)
  await inside(code, 'G')
  if (code === 'SYM') await turn(-1)
  else {
    await turn()
    await turn()
  }
  await shot(label + '-classroom')
  assert.match(await where(), code === 'SYM' ? /0200/ : /Lecture hall/)
  await turn()
  await shot(label + '-windows')
  await turn()
  await shot(label + '-reverse')
  if (code === 'SYM') await turn()
  else {
    await turn(-1)
    await turn(-1)
  }
  for (const leg of path.reverse()) await move(...leg)
  await move(coreZ < 0 ? 'S' : 'W', Math.abs(coreZ), Math.abs(coreZ) > 5)
  await turn()
  await turn()
  await (stairsFirst ? lift : stairs)('1')
  await turn()
  await turn()
  const toDoor = bridge - coreZ - 2.1
  await move('W', toDoor, toDoor > 5)
  await move('W', 4.2)
  assert.equal(await page.locator('body.inside').count(), 0, stage + ' exit')
  await shot(label + '-return')
}

try {
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    let simulated = performance.now(),
      last = -1
    window.frameMs = 100
    window.requestAnimationFrame = (callback) =>
      raf((t) => {
        if (t !== last) {
          simulated += window.frameMs
          last = t
        }
        callback(simulated)
      })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(s) {
          window.viewLink = s
        },
      },
    })
  })
  page.setDefaultTimeout(60000)
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  for (const code of ['SYM', 'TYD']) {
    if (hall && hall !== code) continue
    const building = buildings.find((b) => b.code === code)
    if (order !== 'lift') await walk(building, true)
    if (order !== 'stairs') await walk(building, false)
  }
  assert.deepEqual(errors, [])
} catch (e) {
  if (page.isClosed()) {
    console.error(stage, errors)
    throw e
  }
  console.error(stage, await where(), await prompt(), errors)
  await page.screenshot({ path: out + '/failure.jpg' })
  if (!(await page.locator('dialog[open]').count())) {
    await press('c')
    if (await page.isVisible('#share')) {
      await click('#share')
      console.error(await page.evaluate(() => window.viewLink))
    }
  }
  throw e
} finally {
  await browser.close()
}
