// Test against the running app. Override URL for another preview port.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(30000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const key = (k) => page.keyboard.press(k)
  const show = (selector, hasText) => page.locator(selector).filter({ hasText }).waitFor({ state: 'visible' })
  const motion = (text) => show('#motion', text)
  const hold = async (keys, until) => {
    for (const k of keys) await page.keyboard.down(k)
    try {
      await until()
    } finally {
      for (const k of keys.reverse()) await page.keyboard.up(k)
    }
  }
  const frames = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
    })
  // Read angles from the public photo link without touching the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => (window.copiedView = text) },
    })
  })
  const pose = async () => {
    await key('c')
    await page.click('#share')
    const link = await page.evaluate(() => window.copiedView)
    await key('Escape')
    const [x, z, yaw, pitch] = link.split(',').slice(1, 5).map(Number)
    return { x, z, yaw, pitch }
  }
  const radar = page.locator('#radar')
  const heading = () =>
    radar.evaluate((canvas) => {
      const { width, height } = canvas
      const pixels = canvas.getContext('2d').getImageData(width / 2 - 30, height / 2 - 30, 60, 60).data
      return pixels.reduce((n, v) => (31 * n + v) | 0, 0)
    })
  await page.goto(process.env.URL || 'http://127.0.0.1:4185/')
  await page.locator('#loading').waitFor({ state: 'hidden' })
  await show('#locality', 'ODK Fountain')
  await motion('On foot')
  const start = await pose()
  const direction = await heading()
  await hold(['ArrowLeft', 'ArrowUp'], frames)
  assert.notEqual(await heading(), direction, 'minimap arrow should track the camera')
  const turn = await pose()
  assert.ok(turn.yaw > start.yaw && turn.pitch > start.pitch)
  assert.equal(turn.x, start.x)
  assert.equal(turn.z, start.z)
  await key('l')
  const level = await pose()
  assert.equal(level.pitch, 0)
  assert.equal(level.yaw, turn.yaw)
  await key('t')
  await key('ArrowRight')
  await key('Escape')
  assert.deepEqual(await pose(), level, 'time panel arrows should leave the camera alone')
  await key('n')
  assert.ok(await radar.isHidden())
  await key('n')
  assert.ok(await radar.isVisible())

  await key('e')
  await motion('Seated')
  await key('v')
  await show('#notice', 'Stand up')
  await motion('Seated')
  await key('e')
  await motion('On foot')
  await key('m')
  await page.locator('#locations button').first().click()
  await show('#locality', 'East lawn')
  await hold(['Shift'], () => motion('Running'))
  await motion('On foot')
  await key('f')
  await motion('Running')
  await key('v')
  await motion('Scooter · 0 mph')
  const mount = await pose()
  await hold(['w'], async () => {
    await motion(/Scooter · [1-9]\d* mph/)
    await hold(['Space'], () => motion('Scooter · 0 mph'))
  })
  await hold(['d'], frames)
  const steered = await pose()
  assert.ok(steered.x < mount.x && steered.yaw < mount.yaw, 'ride west and turn right')
  await key('Escape')
  await show('#ride', 'Dismount')
  await page.click('#ride')
  await motion('On foot')
  await key('v')
  await motion('Scooter')
  await key('r')
  await show('#locality', 'ODK Fountain')
  await motion('On foot')

  const chooseRoom = async () => {
    await key('b')
    await page.fill('#findRoom', 'MCK 2100A')
    await page.click('#hallList [data-room="2100A"]')
  }
  await chooseRoom()
  await page.getByRole('button', { name: 'Walk there' }).click()
  await show('#unpin', /McKeldin.*\d+ m/)
  await key('x')
  await page.locator('#unpin').waitFor({ state: 'hidden' })
  await chooseRoom()
  await page.click('#confirmTravel')
  await show('#action', 'Enter')
  await key('e')
  await show('#locality', 'MCK · 1')
  await show('#unpin', 'Floor 2 · 2100A')
  await key('v')
  await show('#notice', 'outdoors')
  await motion('On foot')
  await page.click('#compass')
  await page.click('[data-floor="2"]')
  await page.click('#confirmFloor')
  await show('#locality', 'MCK · 2')
  await show('#unpin span', /^2100A.*\d+ m/)
  await page.click('#unpin')
  await page.locator('#unpin').waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('Keyboard look, minimap, running, riding, braking and indoor directions passed.')
} finally {
  await browser.close()
}
