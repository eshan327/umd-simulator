// Render the game's actual Web Audio graph at repeatable positions. No live
// playback or capture of the user's system output is needed.
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs'
import { build } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const root = 'public/assets/audio'
const assets = {}
if (existsSync(root))
  for (const name of readdirSync(root)) {
    if (!/\.(ogg|wav|mp3)$/.test(name)) continue
    assets['audio/' + name] =
      'data:audio/' +
      (name.endsWith('mp3') ? 'mpeg' : name.split('.').pop()) +
      ';base64,' +
      readFileSync(root + '/' + name).toString('base64')
  }
const buildResult = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    minify: false,
    lib: { entry: resolve('src/audio.ts'), name: 'MallAudio', formats: ['iife'] },
  },
})
const code = [buildResult]
  .flat()
  .flatMap((r) => r.output)
  .find((chunk) => chunk.isEntry).code
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-gpu', '--mute-audio'],
})
const rate = 24000
try {
  const p = await browser.newPage()
  await p.evaluate((files) => {
    window.__MALL_FILES__ = files
  }, assets)
  await p.addScriptTag({ content: code })
  const result = await p.evaluate(async (rate) => {
    const duration = 36
    const ctx = new OfflineAudioContext(2, rate * duration, rate)
    const original = window.AudioContext
    window.AudioContext = function () {
      return ctx
    }
    ctx.resume = async () => {}
    const s = new MallAudio.Soundscape(
      [0, 1, 2, 3].map((i) => ({ x: 14.7 + i * 14.65, y: 4.76 - 0.59 * i, z: -2.9 - 0.21 * i })),
    )
    s.start()
    delete ctx.resume
    window.AudioContext = original
    await s.ready
    const door = { x: 60, y: 3, z: -15, yaw: Math.PI, amount: 0 }
    let zone = 'Entrance gallery'
    const hall = {
      bridge: 0,
      spawn: { z: -3 },
      zone: () => zone,
      blocked: () => false,
      ceiling: 3.9,
      building: { code: 'MCK' },
      floor: '1',
    }
    const people = Array.from({ length: 8 }, (_, i) => ({
      id: 'p' + i,
      x: 2 + (i % 2),
      z: -6 - i * 0.7,
      activity: i % 3 ? 'chatting' : 'studying',
    }))
    function frame(i) {
      const t = i / 10
      if (t < 6) s.update(59, 4.53, -6.55, t < 3 ? 1.57 : -1.57, t, [], null, 60)
      else if (t < 16) s.update(59 - (t - 6) * 1.45, 4.53, -7 - (t - 6) * 2, 1.57, t, [], null, 51)
      else if (t < 27) {
        zone = t >= 22 ? 'Quiet reading room' : 'Entrance gallery'
        door.amount = Math.max(0, 1 - (t - 16) * 0.72)
        s.update(0, 1.65, -(t - 16) * 1.45, 0, t, t < 21 ? people : [], hall, t - 16, door)
      } else if (t < 32) {
        zone = 'Elevator'
        s.update(0, 1.6, -9, 0, t, [], hall, 9, door)
        if (i === 270) s.elevator('closing')
        if (i === 278) s.elevator('moving')
        if (i === 307) s.elevator('arrived')
      } else
        s.update(
          0,
          5,
          85,
          0,
          t,
          people.map((p) => ({ ...p, z: p.z + 92, activity: 'walking together' })),
          null,
          12,
        )
      if (t === 16 || t === 32) s.door(t === 16)
      if ((i % 5 === 1 && t > 6 && t < 26) || (t > 32 && i % 3 === 0))
        s.step(!(t >= 11 && t < 16), t > 32)
    }
    frame(0)
    const stops = Array.from({ length: duration * 10 - 1 }, (_, n) =>
      ctx.suspend((n + 1) / 10).then(async () => {
        frame(n + 1)
        await ctx.resume()
      }),
    )
    const [out] = await Promise.all([ctx.startRendering(), ...stops])
    const pcm = new Int16Array(2 * out.length)
    let peak = 0
    const power = Array(duration).fill(0)
    for (let c = 0; c < 2; c++) {
      const a = out.getChannelData(c)
      for (let i = 0; i < a.length; i++) {
        peak = Math.max(peak, Math.abs(a[i]))
        pcm[2 * i + c] = 32767 * a[i]
        power[Math.floor(i / rate)] += a[i] ** 2 / (2 * rate)
      }
    }
    const bytes = new Uint8Array(pcm.buffer)
    let raw = ''
    for (let i = 0; i < bytes.length; i += 16384)
      raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
    return { pcm: btoa(raw), peak, levels: power.map((v) => Math.round(10 * Math.log10(v))) }
  }, rate)
  assert.ok(result.peak < 0.98 && result.peak > 0.01)
  const data = Buffer.from(result.pcm, 'base64')
  const h = Buffer.alloc(44)
  h.write('RIFF', 0)
  h.writeUInt32LE(data.length + 36, 4)
  h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20)
  h.writeUInt16LE(2, 22)
  h.writeUInt32LE(rate, 24)
  h.writeUInt32LE(rate * 4, 28)
  h.writeUInt16LE(4, 32)
  h.writeUInt16LE(16, 34)
  h.write('data', 36)
  h.writeUInt32LE(data.length, 40)
  const folder = process.env.OUT || 'test-results/soundwalk'
  mkdirSync(folder, { recursive: true })
  writeFileSync(folder + '/walk.wav', Buffer.concat([h, data]))
  console.log('Peak', result.peak, 'RMS dB per second', result.levels.join(' '))
} finally {
  await browser.close()
}
