import { chromium, webkit } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import { slowestSecond } from './frameRate.mjs'
import assert from 'node:assert/strict'
const wk = process.argv.includes('--webkit')
const browser = await (wk ? webkit : chromium).launch(
  wk ? { headless: false } : { channel: 'chrome', headless: false },
)
try {
  const [width = 1440, height = 900] = process.env.VIEW?.split('x').map(Number) || []
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  const folder = process.env.OUT || 'test-results'
  mkdirSync(folder, { recursive: true })
  const record = folder + '/' + (wk ? 'webkit' : 'chrome')
  page.on('pageerror', (e) => console.log('pageerror', e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 350))
  })
  page.setDefaultTimeout(25000)
  await page.goto(process.env.URL || 'http://127.0.0.1:4181/', { waitUntil: 'domcontentloaded' })
  await page.locator('#loading').waitFor({ state: 'hidden' })
  const ready = Math.round(await page.evaluate(() => performance.now()))
  console.log('Fresh page ready after', ready, 'ms in', browser.version(), { width, height })
  await page.waitForTimeout(3000)
  await page.keyboard.press('Escape')
  await page.click('#options')
  for (const [i, config] of (process.env.RUNS || 'walk,walk,walk,auto,seat,sky').split(',').entries()) {
    await page.click('[data-tab="video"]')
    const manual = config !== 'auto' && config !== 'autoseat'
    await page.selectOption('#quality', manual ? 'manual' : 'auto')
    if (manual) {
      await page.selectOption('#water', config === 'sky' ? '0' : '2')
      await page.selectOption('#shadows', '2')
      await page.selectOption('#pixels', '2')
    }
    await page.click('[data-tab="metrics"]')
    const mode = ['auto', 'walk'].includes(config) ? 'walk' : 'seat'
    console.log('Starting', i + 1, config, Date.now())
    await page.click('[data-bench="' + mode + '"]')
    await page.waitForTimeout(1500)
    console.log(await page.locator('#notice').textContent())
    await page.locator('#menu[open] #results:not([hidden])').waitFor({ timeout: 82000 })
    const awaited = page.waitForEvent('download')
    await page.click('#download')
    const download = await awaited
    const chunks = []
    for await (const chunk of await download.createReadStream()) chunks.push(chunk)
    const result = {
      ...JSON.parse(Buffer.concat(chunks).toString()),
      readyMs: ready,
      viewport: [width, height],
      browserVersion: browser.version(),
    }
    writeFileSync(record + '-' + (i + 1) + '-' + config + '.json', JSON.stringify(result))
    // The clock drives travel and gait. Water can appear animated while
    // every walker in the scene is frozen if only renderer time advances.
    if (result.climate.cycle) {
      const elapsed = ((result.endHour - result.climate.hour + 24) % 24) * 3600
      assert.ok(Math.abs(elapsed - result.durationMs / 1000) < 1, 'campus time stopped during benchmark')
    }
    const { intervalsMs, ...stats } = result
    stats.slowestSecond = slowestSecond(intervalsMs)
    console.log(JSON.stringify(stats))
  }
} finally {
  await browser.close()
}
