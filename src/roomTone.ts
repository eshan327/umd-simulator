import type { Interior } from './interiors'
import { weather } from './conditions'
import { seeded } from './world'

const rate = 8000
const reference = 0.09
const unit = (value: number) => Math.max(0, Math.min(1, value))

// Broad, noise-excited resonances. Bake the filters and the slow fluctuations
// into independent, unequal loops so playback needs no per-sample JS or timers.
function texture(
  ctx: BaseAudioContext,
  seed: number,
  seconds: number,
  hz: number,
  q: number,
  cutoff: number,
  channels: number,
  movement: boolean,
) {
  const n = Math.round(seconds * rate)
  const buffer = ctx.createBuffer(channels, n, rate)
  const overlap = Math.round(0.38 * rate)
  const rand = seeded(seed)
  const w = (2 * Math.PI * hz) / rate
  const alpha = Math.sin(w) / (2 * q)
  const a = (2 * Math.cos(w)) / (1 + alpha),
    b = (1 - alpha) / (1 + alpha),
    c = alpha / (1 + alpha)
  const smooth = 1 - Math.exp((-2 * Math.PI * cutoff) / rate)
  for (let channel = 0; channel < channels; channel++) {
    const pcm = buffer.getChannelData(channel)
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0,
      low = 0,
      next = 0,
      target = 1,
      envelope = 1
    let power = 0
    for (let i = 0; i < n + overlap; i++) {
      if (i === next) {
        // Short distant clothing/paper movements are distinct from speech
        // and the nearby one-shot chair and key sounds in the main mixer.
        target = movement ? 0.55 + 1.24 * rand() ** 3 : 0.88 + 0.24 * rand()
        next += Math.floor(rate * (movement ? 0.07 + rand() * 0.44 : 0.63 + rand() * 2.71))
      }
      envelope += (target - envelope) * (movement ? 0.0014 : 0.00012)
      const x = rand() - 0.5
      const y = c * (x - x2) + a * y1 - b * y2
      x2 = x1
      x1 = x
      y2 = y1
      y1 = y
      low += smooth * (y - low)
      const sample = low * envelope
      if (i < n) {
        pcm[i] = sample
        if (i >= overlap) power += sample * sample
      } else {
        const k = i - n,
          angle = (Math.PI * 0.5 * k) / overlap
        pcm[k] = Math.cos(angle) * sample + Math.sin(angle) * pcm[k]
        power += pcm[k] * pcm[k]
      }
    }
    const scale = reference * Math.sqrt(n / power)
    for (let i = 0; i < n; i++) pcm[i] *= scale
  }
  return buffer
}

// Indoor levels in the district add building and floor metadata to Interior.
// Keep a fallback for stand-alone floor previews and the offline audio rig.
type Level = Interior & { building?: { code: string }; floor?: string }
function profile(room: Level, zone: string) {
  const code = room.building?.code ?? ''
  const id = code + (room.floor ?? '') + zone
  let hash = 527
  for (let i = 0; i < id.length; i++) hash = (Math.imul(31, hash) + id.charCodeAt(i)) >>> 0
  const variation = (hash % 101) / 100 - 0.5
  const elevator = /lift|elevator/i.test(zone)
  const landing =
    /stair|landing|corridor|lobby|cross hall|concourse|atrium|wing|connector|gallery/i.test(zone)
  const lecture = /lecture|auditorium|theat[er]|^B?\d{4}\b/i.test(zone)
  const study =
    /quiet|reading|study|silent|stack|carrel|periodical|book|folio|archive|office/i.test(zone) ||
    (code === 'MCK' && !/café|commons|service/i.test(zone))
  // A broad low band stays centered. Diffuse stereo air widens high rooms.
  // The elevator favors its compact fan over sound from the corridor.
  const height = unit(((room.ceiling ?? 3.5) - 2.9) / 1.6)
  const [db, air, motion, ductRate, airRate] = elevator
    ? [-50, 0.33, 0.09, 1.34, 0.81]
    : landing
      ? [-50.9, 1.31, 0.39, 0.88, 1.09]
      : lecture
        ? [-51.2, 0.68, 0.73, 0.78, 0.89]
        : study
          ? [-52.4, 0.49, 0.22, 1.04, 0.77]
          : [-51.5, 0.84, 0.42, 1, 1]
  return {
    db,
    air: air * (0.92 + 0.24 * height),
    motion,
    rates: [
      ductRate * (1 + 0.21 * variation),
      airRate * (0.94 + 0.12 * height - 0.12 * variation),
      1 + 0.18 * variation,
    ],
  }
}

export function roomSamples(ctx: BaseAudioContext) {
  return [
    texture(ctx, 3427, 5.71, 148, 1.27, 310, 1, false),
    texture(ctx, 2029, 7.43, 585, 0.63, 1680, 2, false),
    texture(ctx, 7873, 10.19, 1210, 0.79, 2140, 2, true),
  ]
}
export function roomTone(ctx: BaseAudioContext, output: AudioNode, samples: AudioBuffer[]) {
  function start(buffer: AudioBuffer) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    gain.gain.value = 0
    source.connect(gain).connect(output)
    source.onended = () => gain.disconnect()
    source.start(ctx.currentTime, ctx.currentTime % buffer.duration)
    return { source, volume: gain.gain }
  }
  let layers: ReturnType<typeof start>[] = []
  let previous: Interior | null = null,
    previousZone = ''
  let tone: ReturnType<typeof profile>
  let lastDoor = -1,
    lastLoad = -1,
    lastTime = -1
  return (room: Interior | null, zone: string, people: number, exposure: number) => {
    const now = ctx.currentTime
    if (!room || /covered portico|outdoors|terrace/i.test(zone)) {
      if (previous) {
        for (const layer of layers) {
          layer.volume.setTargetAtTime(0, now, 0.087)
          layer.source.stop(now + 1)
        }
        layers = []
        previous = null
      }
      return
    }
    const hour = weather.hour
    const day = unit((hour - 5.25) / 2.5) * unit((23.5 - hour) / 3)
    const load = Math.sqrt(unit(people / 32)),
      door = unit(exposure)
    const changed = previous !== room || zone !== previousZone
    if (
      !changed &&
      Math.abs(door - lastDoor) < 0.007 &&
      load === lastLoad &&
      Math.abs(day - lastTime) < 0.01
    )
      return
    if (changed) {
      tone = profile(room, zone)
      previous = room
      previousZone = zone
      if (!layers.length) layers = samples.map(start)
      layers.forEach((layer, k) =>
        layer.source.playbackRate.setTargetAtTime(tone.rates[k], now, 0.39),
      )
    }
    lastDoor = door
    lastLoad = load
    lastTime = day
    const air = tone.air * (0.81 + 0.19 * day) * (1 - 0.23 * load)
    const motion = tone.motion * load
    const db = tone.db + 0.47 * day + 2.87 * motion
    // Equal-power mix of independent unit-calibrated buffers. The parent
    // ambience and master controls remain downstream of these gains.
    const level = (10 ** (db / 20) * (1 - 0.9 * door)) / (reference * Math.hypot(1, air, motion))
    layers[0].volume.setTargetAtTime(level, now, 0.18)
    layers[1].volume.setTargetAtTime(level * air, now, 0.18)
    layers[2].volume.setTargetAtTime(level * motion, now, 0.27)
  }
}
