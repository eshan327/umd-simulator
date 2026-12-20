// Run with node --test tests/visitorWalk.mjs. Optional BUILDINGS=ESJ,SSU and
// ROUNDS=10. Real navigation and geometry, fixed simulation steps, no GPU.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { loadVisitor } from './visitHarness.mjs'

test('ESJ floor crossings and Stamp visits using stairs and elevator in both directions', async (t) => {
  const selected = (process.env.BUILDINGS || 'ESJ,SSU').split(',')
  const rounds = Number(process.env.ROUNDS || 10)
  assert.ok(Number.isInteger(rounds) && rounds > 0 && selected.every((id) => ['ESJ', 'SSU'].includes(id)))
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--disable-gpu'],
  })
  try {
    const page = await browser.newPage()
    await loadVisitor(page)
    if (selected.includes('ESJ')) {
      await page.evaluate(() => window.route.esj())
      t.diagnostic('ESJ ' + JSON.stringify(await page.evaluate(() => window.route.summary())))
    }
    if (selected.includes('ESJ') && selected.includes('SSU')) {
      for (const lift of [true, false]) {
        await page.evaluate((l) => window.route.connected(l), lift)
        t.diagnostic(
          (lift ? 'Step-free' : 'Stairs') +
            ' return ' +
            JSON.stringify(await page.evaluate(() => window.route.summary())),
        )
      }
    }
    if (selected.includes('SSU')) {
      const cdp = await page.context().newCDPSession(page)
      for (let i = 1; i <= rounds; i++) {
        const stats = await page.evaluate((n) => window.route.cycle(n), i)
        await cdp.send('HeapProfiler.collectGarbage')
        const { usedSize } = await cdp.send('Runtime.getHeapUsage')
        t.diagnostic(JSON.stringify({ ...stats, jsHeapBytes: usedSize }))
      }
    }
  } finally {
    await browser.close()
  }
})
