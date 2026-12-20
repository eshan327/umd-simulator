// Repeat the same eye-level photographic survey against any published build.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { chromium } from 'playwright'
import { surveyViews } from '../scripts/survey-views.mjs'
const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/survey'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: !!process.env.HEADLESS,
  args: ['--mute-audio'],
})
const inspect = process.env.INSPECT === '1'
const page = await browser.newPage({
  viewport: inspect ? { width: 800, height: 500 } : { width: 1320, height: 825 },
})
page.setDefaultTimeout(60000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 240))
})
const selected = process.env.SHOTS ? new RegExp(process.env.SHOTS) : /.*/
const views = surveyViews({
  bounds: !!process.env.BOUNDS,
  suites: !!process.env.SUITES,
  allRooms: !!process.env.ALL_ROOMS,
})
const manifest = out + '/links.json'
const revision = out + '/capture-info.json'
const links = {}
const save = () => writeFileSync(manifest, JSON.stringify(links, null, 2))
try {
  const standalone = url.startsWith('file:')
  if (standalone) await page.context().setOffline(true)
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden' })
  // Only a versioned production entry can identify a build across sessions.
  const src = standalone ? url : await page.locator('script[type=module][src]').first().getAttribute('src')
  const entry = new URL(src, page.url())
  const stamp = JSON.stringify({ entry: entry.href, viewport: page.viewportSize() })
  if (
    !standalone &&
    process.env.RESUME &&
    /-[\w-]{8,}\.js$/.test(entry.pathname) &&
    existsSync(revision) &&
    readFileSync(revision, 'utf8') === stamp &&
    existsSync(manifest)
  ) {
    const previous = JSON.parse(readFileSync(manifest, 'utf8'))
    for (const [name, { link }] of Object.entries(surveyViews())) {
      if (previous[name] === link && statSync(out + '/' + name + '.jpg', { throwIfNoEntry: false })?.size > 0)
        links[name] = link
    }
  }
  save()
  writeFileSync(revision, stamp)
  let count = 0
  for (const [name, { link, code, floor }] of Object.entries(views)) {
    if (!selected.test(name) || links[name]) continue
    await page.goto(url + link)
    await page.waitForFunction(
      (s) =>
        document.body.classList.contains('inside') === Boolean(s) &&
        (!s || document.getElementById('where').textContent.startsWith(s)),
      code ? code + ' · ' + floor + ' · ' : null,
    )
    if (await page.isVisible('#cameraControls')) await page.keyboard.press('h')
    await page.waitForTimeout(inspect ? 147 : 240)
    if (await page.isVisible('#notice'))
      assert.doesNotMatch(await page.locator('#notice').textContent(), /nearest landing/i, name)
    assert.deepEqual(errors, [])
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    links[name] = link
    if (++count % 10 === 0) save()
    console.log(name)
  }
  save()
  assert.deepEqual(errors, [])
  console.log(count + ' captured, ' + Object.keys(links).length + ' total')
} finally {
  await browser.close()
}
