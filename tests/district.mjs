import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'
const url = process.env.URL || 'http://127.0.0.1:4181/'
const out = process.env.OUT || 'test-results/district'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--mute-audio'],
})
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  })
  p.setDefaultTimeout(35000)
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(text) {
          window.shared = text
        },
      },
    })
  })
  p.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('Unable to load the local student models')) {
      console.log(m.text().slice(0, 200))
      errors.push(m.text())
    }
  })
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const snap = async (name) => {
    await p.waitForTimeout(200)
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  }
  const key = (k) => p.keyboard.press(k)
  const click = (s) => p.locator(s).click()
  const check = async (s) => p.locator(s).waitFor({ state: 'visible' })
  const directory = async () => {
    await key('b')
    await check('#menu[open] #directory')
  }
  const entranceTimes = []
  const nextFrame = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
        ),
    )
  const enter = async (code, floor = '1') => {
    await directory()
    await click('[data-door="' + code + '-' + floor + '"]')
    await click('#confirmTravel')
    await check('#action')
    if (['MCK', 'ESJ', 'MIT', 'SKN', 'TYD', 'ADM', 'HJP'].includes(code))
      await snap('door-' + code + '-' + floor)
    assert.match(await p.innerText('#action'), /Enter/)
    const began = await p.evaluate(() => performance.now())
    await key('e')
    await p
      .waitForFunction(
        (code) =>
          document.body.classList.contains('inside') &&
          document.getElementById('where').textContent.startsWith(code + ' ·'),
        code,
      )
      .catch(async (e) => {
        console.error(
          'Entry failed',
          code,
          await p.textContent('#where'),
          await p.textContent('#notice'),
          await p.textContent('#action'),
        )
        await snap('failed-' + code)
        throw e
      })
    entranceTimes.push(Math.round((await nextFrame()) - began))
  }
  const change = async (f) => {
    await directory()
    if (f === '2' && (await p.innerText('#directory h2')).includes('McKeldin')) {
      await snap('library-guide')
      await click('.floorZoom')
      await check('#floorGuide.wide')
      await click('.floorZoom')
    }
    await click('[data-floor="' + f + '"]')
    await click('#confirmFloor')
    await p.waitForFunction(
      (f) => document.getElementById('where').textContent.includes(' · ' + f + ' · '),
      f,
    )
  }
  const leave = async () => {
    await directory()
    await click('#exitHall')
    await p.locator('body.inside').waitFor({ state: 'detached' })
  }
  await p.goto(url)
  await p.locator('#loading').waitFor({ state: 'hidden' })
  await key('h')
  await snap('start')
  await key('h')
  await directory()
  await snap('directory')
  await p.fill('#findRoom', 'TYD 0130')
  assert.equal(await p.locator('#hallList button').count(), 1)
  await check('[data-door="TYD-1"]')
  const locations = new Set()
  for (const b of buildings)
    for (const floor of b.floors) {
      const { rooms, halls } = program(b, floor)
      const options = [halls?.west, halls?.east, halls?.hub, ...rooms.map((r) => r.teaching)]
      for (const q of options) {
        if (!q) continue
        const id = b.code + ' ' + q.number
        assert(!locations.has(id), id)
        locations.add(id)
        await p.fill('#findRoom', id)
        const match = p.locator('#hallList button')
        assert.equal(await match.count(), 1, id)
        assert((await match.innerText()).includes('Floor ' + floor + ' · ' + q.number), id)
      }
    }
  assert.equal(locations.size, 92)
  console.log('Search results verified', locations.size)
  // Simulate typing into the real district search, including suffixes.
  const summary = await p.evaluate(
    (names) => {
      const search = document.querySelector('#findRoom')
      const missing = []
      for (const [code, number] of names) {
        search.value = code + ' ' + number
        search.dispatchEvent(new Event('input', { bubbles: true }))
        const result = document.querySelectorAll('#hallList button')
        if (result.length !== 1 || result[0].dataset.room !== number) missing.push(search.value)
      }
      return missing
    },
    buildings.flatMap((b) =>
      b.floors.flatMap((f) =>
        program(b, f)
          .plan.suites.filter((r) => /^B?\d{4}[A-Z]?$/.test(r.number))
          .map((r) => [b.code, r.number]),
      ),
    ),
  )
  assert.deepEqual(summary, [])
  await p.fill('#findRoom', 'MCK 2100A')
  await click('#hallList [data-room="2100A"]')
  await click('.showRoom')
  await check('#findFloorRoom')
  const chosen = p.locator('.floorFinder [role="status"]')
  assert.match(await chosen.innerText(), /2100A/)
  await p.fill('#findFloorRoom', '2100M')
  assert.match(await chosen.innerText(), /2100M/)
  await snap('study-finder')
  await p.fill('#findFloorRoom', 'zzzz')
  assert.match(await chosen.innerText(), /No matches/)
  assert.equal(await p.locator('body.inside').count(), 0)
  await key('Escape')
  let count = 0
  for (const b of buildings) {
    await enter(b.code)
    await snap('lobby-' + b.code)
    count++
    for (const floor of b.floors) {
      if (floor === b.entryFloor || floor === 'Loft') continue
      if (process.env.QUICK && floor !== b.floors.at(-1)) continue
      await change(floor)
      if (['MCK-2', 'MCK-5', 'ESJ-G', 'TYD-G'].includes(b.code + '-' + floor))
        await snap(b.code + '-' + floor)
      count++
    }
    await leave()
    console.log(b.code, 'ok', count)
  }
  console.log(
    'Door to second frame, milliseconds',
    entranceTimes,
    'Median',
    [...entranceTimes].sort((a, b) => a - b)[Math.floor(entranceTimes.length / 2)],
  )
  await enter('ESJ', 'Loft')
  if (!process.env.QUICK)
    assert.equal(
      count + 1,
      buildings.reduce((n, b) => n + b.floors.length, 0),
    )
  await directory()
  assert.equal(await p.locator('#floors').count(), 0)
  await click('#exitHall')
  await enter('TYD')
  await change('G')
  await key('t')
  await click('#clockDetails')
  const setHour = async (hour) =>
    p.locator('#hour').evaluate((e, h) => {
      e.value = h
      e.dispatchEvent(new Event('input'))
    }, hour)
  await setHour(800)
  await click('#setTime')
  await p.waitForFunction(() => document.getElementById('clock').textContent.includes('1:20'))
  await snap('lecture')
  await directory()
  await snap('tyd-guide')
  await key('Escape')
  await key('t')
  await click('#nextClass')
  assert.equal(await p.inputValue('#hour'), '830')
  await key('Escape')
  await key('t')
  assert.equal(await p.inputValue('#hour'), '800')
  await click('#nextClass')
  await click('#setTime')
  await p.waitForFunction(() => document.getElementById('clock').textContent.includes('1:50'))
  await snap('class-change')
  await key('t')
  await click('#clockDetails')
  await setHour(144)
  let asked = false
  p.once('dialog', async (d) => {
    asked = true
    await d.dismiss()
  })
  await click('#setTime')
  assert.ok(asked)
  assert.equal(await p.locator('body.inside').count(), 1)
  await key('Escape')
  assert.match(await p.textContent('#clock'), /1:50/)
  await leave()
  await enter('MCK')
  await key('t')
  await click('#clockDetails')
  await click('[data-sky=rain]')
  await click('#setTime')
  await key('c')
  assert.equal(await p.locator('#altitude').getAttribute('max'), '2.35')
  if (url.startsWith('http')) {
    await click('#share')
    const link = await p.evaluate(() => window.shared)
    assert.match(link, /,MCK,1$/)
    await p.goto(link)
    await check('body.inside #cameraControls')
  }
  await key('Escape')
  await key('r')
  await key('t')
  await click('#clockDetails')
  await click('[data-hour="21.75"]')
  await click('#setTime')
  await directory()
  await click('[data-door="ADM-1"]')
  await click('#confirmTravel')
  await key('e')
  assert.equal(await p.locator('body.inside').count(), 0)
  await key('r')
  await snap('rainy-night')
  const views = [
    ['auditorium', '-17.976,4.08,3.1416,-0.108,1.67,52,13.34,autumn,clear,1,2026-10-14,TYD,G'],
    ['esj-1202', 'v2,-14.5,3.9,3.14,-.11,1.65,52,13.34,autumn,clear,1,2026-10-14,ESJ,1'],
    ['mck-inside', 'v2,0,27.85,3.1416,-.085,1.65,56,15.25,autumn,clear,1,2026-10-14,MCK,1'],
    ['aerial', '185,22,1.45,-.43,64,48,15.25,autumn,clear,1'],
    ['front-door', '-147,0,1.579,.115,1.65,48,15.25,autumn,clear,1'],
    ['quad', '-152,81,3.14,.15,1.65,55,15.25,autumn,clear,1'],
    ['esj-entrance', '31,-48,0,.12,1.65,57,15.25,autumn,clear,1'],
  ]
  for (const [name, pose] of views) {
    await p.goto(url + '#view=' + pose)
    await check('#cameraControls')
    await key('h')
    await snap(name)
    assert.equal(await p.locator('#notice').isVisible(), false)
    if (name === 'auditorium') {
      assert.equal(await p.locator('body.inside').count(), 1)
      const fps = await p.evaluate(
        () =>
          new Promise((resolve) => {
            let start,
              frames = 0
            function sample(now) {
              if (start == null) start = now
              else frames++
              if (now - start >= 5000) resolve((1000 * frames) / (now - start))
              else requestAnimationFrame(sample)
            }
            requestAnimationFrame(sample)
          }),
      )
      console.log('Auditorium, 5s', fps.toFixed(2), 'fps')
    }
    await key('h')
    await key('Escape')
  }
  assert.deepEqual(errors, [])
  console.log(count + 1, 'levels visited, class change, clock, closed door and indoor camera OK')
} finally {
  await browser.close()
}
