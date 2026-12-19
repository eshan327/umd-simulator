// node --test tests/audio.mjs. Only the sound module is bundled.
// No game, live sound output, WebGL, microphone or network access is needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright'

async function bundle() {
  const output = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      minify: false,
      lib: {
        entry: fileURLToPath(new URL('../src/audio.ts', import.meta.url)),
        name: 'CampusAudio',
        formats: ['iife'],
      },
    },
  })
  return [output]
    .flat()
    .flatMap((result) => result.output)
    .find((chunk) => chunk.isEntry).code
}

async function listen() {
  const rate = 48000
  const context = new OfflineAudioContext(2, 28 * rate, rate)
  const sound = new window.CampusAudio.Soundscape([{ x: 4, y: 1, z: 0 }])
  await sound.ready
  if (sound.takes.steps.length !== 12 || !sound.takes.water || !sound.takes.crowd)
    throw Error('Recording failed to decode')
  const live = window.AudioContext
  // Soundscape.start() normally resumes a real-time context after a gesture.
  // The offline renderer starts only when all suspend points have been set.
  window.AudioContext = function () {
    return context
  }
  context.resume = async () => {}
  try {
    sound.start()
  } finally {
    window.AudioContext = live
    delete context.resume
  }

  const hall = {
    spawn: { z: 15 },
    zone: () => 'Lecture hall',
    blocked: () => false,
  }
  const students = [
    { id: 'a', x: 3, z: 0.1, activity: 'chatting' },
    { id: 'b', x: 3, z: -0.6, activity: 'chatting' },
  ]
  const move = (x = 0, yaw = 0, room = null, people = []) => {
    sound.update(x, 1, 0, yaw, context.currentTime, people, room, 40)
  }
  move()
  // Suspend on the audio clock. Wall-clock time and animation frames are
  // irrelevant, and each comparison uses the same graph and noise sources.
  const at = (time, action) =>
    context.suspend(time).then(async () => {
      action()
      await context.resume()
    })
  const vestibule = { ...hall, bridge: 0 }
  const door = (amount, floor = '1', y = 1) =>
    sound.update(
      0,
      1,
      0,
      0,
      context.currentTime,
      [],
      { ...vestibule, floor },
      0,
      {
        x: 0,
        y: 0,
        z: 0,
        yaw: Math.PI,
        amount,
        floor: '1',
      },
      y,
    )
  // Keep the listener in the hard corridor, with identical stride, distance
  // and recorded take in both passes. Only the walker's surface changes.
  const walker = (carpet, x) =>
    move(0, 0, { ...hall, zone: (u) => (u > 1 && carpet ? 'Quiet reading room' : 'Cross hall') }, [
      { id: carpet ? 'rug' : 'tile', x, z: 0, activity: 'walking' },
    ])
  const events = [
    at(1.8, () => move(0, Math.PI)),
    at(3.4, () => move(95)),
    at(5.3, () => move(0, 0, hall)),
    at(7.5, () => move(0, 0, hall, students)),
    at(9.5, () => move(0, 0, { ...hall, blocked: () => true }, students)),
    at(11.4, () => {
      sound.volume(0)
      sound.step(true, true)
      sound.door(false)
    }),
    at(12.8, () => {
      sound.volume(0.6)
      move()
    }),
    at(15.0, () => door(1)),
    at(16.65, () => door(0)),
    at(18.35, () => {
      sound.mix(0, 0, 0)
      move()
      sound.step(true, false)
    }),
    at(19.8, () => {
      sound.mix(0, 1, 0)
      sound.step(true, false)
    }),
    at(20.65, () => {
      sound.mix(1, 0, 0)
      // Isolate the floor check by deliberately holding world height constant.
      door(1, '7')
    }),
    at(22.4, () => {
      sound.mix(0, 1, 0)
      sound.random = () => 0.5
    }),
    at(22.95, () => walker(false, 1.4)),
    at(23.2, () => walker(false, 2)),
    at(24.45, () => walker(true, 1.4)),
    at(24.7, () => walker(true, 2)),
    at(25.65, () => {
      sound.mix(1, 0, 0)
      // Isolate vertical falloff with unchanged local coordinates and door.
      door(1, '1', 27)
    }),
  ]
  const [buffer] = await Promise.all([context.startRendering(), ...events])
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)]
  let peak = 0
  for (const channel of channels) for (const sample of channel) peak = Math.max(peak, Math.abs(sample))

  // Compare RMS after pan, gain and low-pass smoothing have settled.
  function measure(start, end) {
    const first = Math.round(rate * start),
      last = Math.round(rate * end)
    const [left, right] = channels.map((samples) => {
      let squares = 0
      for (let i = first; i < last; i++) squares += samples[i] * samples[i]
      return Math.sqrt(squares / (last - first))
    })
    return { left, right, power: Math.hypot(left, right) }
  }
  return {
    peak,
    near: measure(0.7, 1.6),
    turned: measure(2.4, 3.3),
    far: measure(4.4, 5.2),
    inside: measure(6.6, 7.4),
    voices: measure(8.8, 9.4),
    occluded: measure(10.8, 11.35),
    muted: measure(12.1, 12.7),
    restored: measure(13.8, 14.8),
    openPortal: measure(15.83, 16.55),
    shutPortal: measure(17.84, 18.31),
    silence: measure(19.35, 19.75),
    footsteps: measure(19.82, 20.05),
    upstairs: measure(21.72, 22.31),
    walkerTile: measure(23.22, 23.72),
    walkerCarpet: measure(24.72, 25.22),
    highPortal: measure(26.73, 27.72),
  }
}

test(
  'offline sound follows listener yaw, distance, indoor walls and volume changes',
  { timeout: 30000 },
  async (t) => {
    const code = await bundle()
    const browser = await chromium.launch({
      headless: true,
      channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
      args: ['--disable-gpu', '--disable-webgl', '--mute-audio'],
    })
    try {
      const page = await browser.newPage()
      const takes = Object.fromEntries(
        ['steps.wav', 'falls.mp3', 'hall.mp3'].map((file) => [
          'audio/' + file,
          'data:audio/' +
            (file.endsWith('wav') ? 'wav' : 'mpeg') +
            ';base64,' +
            readFileSync('public/assets/audio/' + file).toString('base64'),
        ]),
      )
      await page.evaluate((data) => {
        window.__MALL_FILES__ = data
      }, takes)
      await page.addScriptTag({ content: code })
      const levels = await page.evaluate(listen)
      const { peak, near, turned, far, inside, voices, occluded, muted, restored } = levels
      t.diagnostic(JSON.stringify(levels, (_, v) => (typeof v === 'number' ? Number(v.toPrecision(4)) : v)))
      assert.ok(
        levels.openPortal.left > 2 * levels.openPortal.right,
        'door rotation applies to outdoor sound',
      )
      assert.ok(
        levels.openPortal.power > levels.shutPortal.power * 3,
        'closed exterior door attenuates water',
      )
      assert.ok(levels.silence.power < 0.000001, 'independent group levels can silence all channels')
      assert.ok(levels.footsteps.power > 0.001, 'footsteps remain audible when other channels are muted')
      assert.ok(
        levels.openPortal.power > 2 * levels.highPortal.power,
        'the fountain attenuates at the mapped outdoor eye height',
      )
      assert.ok(
        levels.openPortal.power > 3 * levels.upstairs.power,
        'an open ground-floor door cannot expose upper floors',
      )
      assert.ok(
        levels.walkerCarpet.power > 0.0001 && levels.walkerTile.power > 1.4 * levels.walkerCarpet.power,
        'the surface under the walker controls their footfall across a doorway',
      )
      assert.ok(peak > 0 && peak < 1, 'samples must be finite, audible and unclipped')
      assert.ok(near.right > 2 * near.left, 'fountain to the listener’s right')
      assert.ok(turned.left > 2 * turned.right, 'turning around swaps the dominant ear')
      assert.ok(near.power > 2 * far.power, 'moving away attenuates the water')
      // The interior has its own duct and ventilation noise. The open/shut
      // portal comparison above isolates the change in exterior sound.
      assert.ok(inside.power > 0.001 && inside.power < far.power * 0.8, 'quiet indoor room tone')
      assert.ok(voices.right > 1.5 * voices.left, 'nearby voices localize to the right')
      assert.ok(occluded.power < voices.power * 0.55, 'a wall attenuates speech')
      assert.ok(muted.power < 1e-7, 'muting silences the running graph')
      assert.ok(restored.power > near.power * 0.5, 'volume restoration brings the fountain back')
    } finally {
      await browser.close()
    }
  },
)
