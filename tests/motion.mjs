// Deterministic screen-space stability check. Frame readback changes timing.
// Compare only the same motion, renderer, viewport and weather. A moving
// foreground edge can legitimately score high. Inspect the captures too.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/motion'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
const [width, height] = (process.env.VIEW || '1024x640').split('x').map(Number)
const page = await browser.newPage({ viewport: { width, height } })
const errors = [],
  results = {}
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_|shader error/i.test(m.text())) errors.push(m.text().slice(0, 1400))
})
try {
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    let last = -1,
      t = 100
    window.requestAnimationFrame = (callback) =>
      raf((ms) => {
        if (ms !== last) {
          t += 1000 / 60
          last = ms
        }
        callback(t)
      })
  })
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 65000 })
  assert.deepEqual(errors, [])
  const key = (code) => page.keyboard.press(code)
  const click = (id) => page.locator(id).click()
  await key('Escape')
  await click('#options')
  await click('[data-tab="video"]')
  await page.selectOption('#quality', 'manual')
  await key('Escape')
  for (const [id, door] of [
    ['ODK', null],
    ['library', 'MCK-1'],
    ['Symons', 'SYM-1'],
    ['ESJ', 'ESJ-1'],
    ['eastLawn', 0],
    ['plazaTurn', 2],
    ['librarySill', 'MCK-1'],
    ['SymonsSill', 'SYM-1'],
    ['ESJSill', 'ESJ-1'],
  ]) {
    if (process.env.SHOTS && !new RegExp(process.env.SHOTS).test(id)) continue
    if (typeof door === 'number') {
      await key('m')
      await page.locator('#locations button').nth(door).click()
      await page.locator('#menu').waitFor({ state: 'hidden' })
    } else if (door) {
      await key('b')
      await click('[data-door="' + door + '"]')
      await click('#confirmTravel')
      await page.locator('#action').waitFor()
    }
    await key('h')
    const result = await page.evaluate(
      async (code) => {
        const canvas = document.getElementById('world'),
          gl = canvas.getContext('webgl2')
        const w = canvas.width,
          h = canvas.height
        const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const fire = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }))
        for (let i = 0; i < 44; i++) await tick()
        const pixels = new Uint8Array(4 * w * h),
          size = w * h
        const values = []
        let previous = new Float32Array(size),
          older = new Float32Array(size),
          current = new Float32Array(size)
        // Walk both ways through the outdoor history cut-off at 1.8 m,
        // remaining on the same side of the actual doorway the entire time.
        const sill = code === 'sill'
        let active = sill ? 'KeyW' : code
        fire('keydown', active)
        for (let i = 0; i < (sill ? 110 : 54); i++) {
          if (sill && i === 55) {
            fire('keyup', active)
            active = 'KeyS'
            fire('keydown', active)
          }
          await tick()
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          let residual = 0,
            peaks = 0,
            edge = 0,
            lit = 0
          for (let j = 0; j < size; j++) {
            const k = j * 4
            const L = (pixels[k] + 2 * pixels[k + 1] + pixels[k + 2]) / 4
            current[j] = L
            const r = Math.abs(L - 2 * previous[j] + older[j])
            residual += r
            peaks += +(r > 85)
            edge += j >= w ? Math.abs(L - current[j - w]) + Math.abs(L - current[j - 1]) : 0
            lit += L
          }
          if (i > 8) values.push([residual / size, peaks / size, edge / (2 * size), lit / size])
          const temp = older
          older = previous
          previous = current
          current = temp
        }
        fire('keyup', active)
        const mean = (j) => values.reduce((s, row) => s + row[j], 0) / values.length
        return {
          w,
          h,
          secondDifference: mean(0),
          highContrastFraction: mean(1),
          gradient: mean(2),
          luma: mean(3),
          maxLumaStep: Math.max(...values.slice(1).map((v, i) => Math.abs(v[3] - values[i][3]))),
          inside: document.body.classList.contains('inside'),
          max: Math.max(...values.map((v) => v[0])),
        }
      },
      id.endsWith('Sill')
        ? 'sill'
        : typeof door === 'number'
          ? door === 0
            ? 'KeyW'
            : 'ArrowRight'
          : door
            ? 'KeyS'
            : 'KeyA',
    )
    console.log(id, result)
    results[id] = result
    assert.equal(result.inside, false, id)
    await page.screenshot({ path: out + '/' + id + '.png' })
    assert.deepEqual(errors, [])
    assert.ok(result.gradient > 1 && result.luma > 12 && result.luma < 244, id + ' empty or washed out')
    await key('h')
  }
} finally {
  writeFileSync(out + '/motion.json', JSON.stringify({ results, errors }, null, 2))
  await browser.close()
}
