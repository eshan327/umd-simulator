import type { Classmate } from './students'
import type { Interior } from './interiors'
import { seeded } from './world'
import { weather } from './conditions'

type Point = { x: number; y: number; z: number }
const rate = 24_000
const pi2 = 2 * Math.PI
const clamp = (v: number, max = 1) => Math.max(0, Math.min(v, max))

// Band-limited noise for stream, wind and shoe textures. All long loops
// crossfade through a short overlap so their wrap point stays inaudible.
function noiseBed(ctx: AudioContext, rand: () => number, water: boolean) {
  const n = rate * (water ? 7 : 11),
    overlap = rate / 4
  const pcm = new Float32Array(n + overlap)
  let low = 0,
    mid = 0,
    air = 0,
    dc = 0,
    swirl = 0
  for (let i = 0; i < pcm.length; i++) {
    const w = 2 * rand() - 1
    dc += (w - dc) * 0.009
    low += (w - low) * 0.047
    mid += (w - mid) * 0.18
    air += (w - air) * 0.68
    swirl += (rand() - 0.5 - swirl) * 0.001
    const t = i / rate
    pcm[i] = water
      ? ((mid - low) * 0.52 + (air - mid) * 0.12 + (low - dc) * 0.66) *
        (0.88 + swirl * 5 + 0.073 * Math.sin(2.8 * t))
      : ((low - dc) * 0.51 + (mid - low) * 0.075 + (air - mid) * 0.05) *
        (0.7 + 0.2 * Math.sin(t * 1.06) + 0.16 * Math.sin(t * 2.95) + swirl * 6)
  }
  if (water) {
    // Cache short rising resonances before scattering thousands of bubbles.
    const bubbles = Array.from({ length: 96 }, (_, idx) => {
      const omega = (pi2 * (510 + (idx / 95) ** 2 * 3350)) / rate
      const decay = 0.991 - 0.006 * rand()
      let amplitude = 1
      const wave = new Float32Array(650)
      for (let k = 0; k < wave.length; k++) {
        wave[k] = amplitude * Math.sin(k * omega * (1 + k * 0.00015))
        amplitude *= decay
      }
      return wave
    })
    for (let j = 0; j < 3900; j++) {
      const wave = bubbles[Math.floor(rand() * bubbles.length)]
      const start = Math.floor(rand() * (pcm.length - wave.length))
      const amplitude = 0.017 + 0.059 * rand()
      for (let k = 0; k < wave.length; k++) pcm[start + k] += amplitude * wave[k]
    }
  }
  const out = ctx.createBuffer(1, n, rate)
  const channel = out.getChannelData(0)
  channel.set(pcm.subarray(0, n))
  for (let i = 0; i < overlap; i++) {
    const angle = (i / overlap) * Math.PI * 0.5
    channel[i] = pcm[n + i] * Math.cos(angle) + pcm[i] * Math.sin(angle)
  }
  return out
}

// Close rain on paving, with a softer, continuous wash between impacts.
// Wrap the short drop tails so the loop does not have a silent seam.
function rainBed(ctx: AudioContext, rand: () => number) {
  const n = rate * 5,
    buffer = ctx.createBuffer(1, n, rate)
  const pcm = buffer.getChannelData(0)
  let air = 0,
    low = 0
  for (let i = 0; i < n; i++) {
    const w = rand() - 0.5
    low += (w - low) * 0.12
    air += (w - air) * 0.71
    pcm[i] = (air - low) * 0.23 + low * 0.58
  }
  for (let i = 0; i < 950; i++) {
    const start = Math.floor(rand() * n)
    let amp = 0.033 + 0.36 * rand() ** 3,
      drop = 0
    const sharp = 0.33 + 0.64 * rand()
    for (let j = 0; j < 240; j++) {
      drop += (rand() - 0.5 - drop) * sharp
      pcm[(j + start) % n] += drop * amp
      amp *= 0.975
    }
  }
  return buffer
}

function footfall(ctx: AudioContext, rand: () => number, paved: boolean) {
  const buffer = ctx.createBuffer(1, Math.floor(0.32 * rate), rate)
  const channel = buffer.getChannelData(0)
  const pitch = pi2 * (paved ? 106 + 25 * rand() : 73 + 15 * rand())
  const toe = 0.086 + 0.028 * rand()
  let low = 0,
    mid = 0,
    crackle = 0
  for (let i = 0; i < channel.length; i++) {
    const w = 2 * rand() - 1,
      t = i / rate
    low += (w - low) * 0.066
    mid += (w - mid) * 0.38
    const heel = Math.exp(-t * (paved ? 32 : 24)) * clamp(t * 350)
    const roll = t < toe ? 0 : Math.exp(-(t - toe) * 31) * clamp((t - toe) * 205)
    const thump = (low * 0.65 + 0.32 * Math.sin(pitch * t * (1.1 - 0.95 * t))) * heel
    // Heel, then the softer scuff of a rolling toe on stone or dry grass.
    if (rand() < 0.005) crackle = rand()
    crackle *= 0.986
    channel[i] = paved
      ? thump + (mid - low) * (0.35 * heel + 0.31 * roll) + 0.41 * low * roll
      : 0.54 * thump + (0.55 * mid + 0.22 * w) * (0.3 + crackle) * (0.82 * heel + roll)
  }
  return buffer
}

function birdCall(ctx: AudioContext, rand: () => number) {
  const buffer = ctx.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  const pitch = 1600 + rand() * 740
  let start = 0
  for (let note = 0; note < 3; note++) {
    const duration = 0.09 + rand() * 0.092
    const bend = rand() * 0.52 - 0.18
    let phase = 0
    for (let i = 0; i < duration * rate; i++) {
      const f = i / (duration * rate)
      phase += ((pi2 * pitch) / rate) * (1 + 0.07 * note + bend * f + 0.12 * Math.sin(3.9 * f))
      data[start + i] =
        0.32 * Math.pow(Math.sin(f * Math.PI), 2) * (Math.sin(phase) + 0.14 * Math.sin(phase * 2))
    }
    start += Math.floor((duration + 0.044 + rand() * 0.07) * rate)
  }
  return buffer
}

// Short original sound effects, synthesized once per visit. Envelopes are in seconds.
function details(ctx: AudioContext, rand: () => number) {
  function sample(len: number, fn: (t: number, w: number, low: number) => number) {
    const b = ctx.createBuffer(1, Math.ceil(rate * len), rate),
      pcm = b.getChannelData(0)
    let low = 0
    for (let i = 0; i < pcm.length; i++) {
      const w = rand() - 0.5,
        t = i / rate
      low += (w - low) * 0.22
      pcm[i] = fn(t, w, low) * clamp(t * 900) * clamp((len - t) * 60)
    }
    return b
  }
  const ring = (t: number, hz: number, decay: number) => Math.sin(pi2 * hz * t) * Math.exp(-t * decay)
  const latch = sample(0.72, (t, w, low) => {
    const k = t > 0.38 ? t - 0.38 : t
    return (
      (w * 0.5 + ring(k, 710, 41) * 0.2) * Math.exp(-k * 93) +
      ring(k, t > 0.38 ? 88 : 175, 23) * 0.34 +
      low * 0.12 * Math.sin(t * 4)
    )
  })
  const pages = sample(
    0.76,
    (t, w, low) =>
      (w - low) *
      (0.34 * Math.exp(-(((t - 0.29) * 7) ** 2)) + 0.21 * Math.exp(-(((t - 0.54) * 23) ** 2))) *
      (0.7 + 0.23 * Math.sin(t * 86)),
  )
  const keys = sample(0.92, (t, w, low) => {
    const k = t % 0.127
    return (w + low * 0.6) * Math.exp(-k * 137) * 0.62 + ring(k, 880, 87) * 0.09
  })
  const splash = sample(
    0.3,
    (t, w, low) => (w - low) * Math.exp(-t * 19) * (0.6 + 0.36 * Math.sin(t * 127)),
  )
  const chair = sample(
    0.53,
    (t, w, low) =>
      Math.sin(t * 5.85) * (0.52 * low + 0.09 * Math.sin(pi2 * (180 + 50 * t) * t) + 0.03 * w),
  )
  // Layer vowel-like resonances with varied pauses into a distant, unintelligible crowd.
  const murmur = ctx.createBuffer(1, rate * 9, rate),
    wave = murmur.getChannelData(0)
  for (let i = 0; i < 12; i++) {
    const pitch = 88 + rand() * 117
    for (let at = rand(); at < 8.65; at += 0.13 + rand() ** 3 * 0.71) {
      const f = pitch * (0.89 + rand() * 0.24),
        dur = 0.12 + rand() * 0.22
      const a = Math.round((350 + rand() * 350) / f),
        b = Math.round((950 + rand() * 680) / f)
      for (let j = 0; j < dur * rate; j++) {
        const p = j / (dur * rate),
          angle = ((pi2 * f * j) / rate) * (1 + 0.022 * Math.sin(5 * p))
        wave[Math.floor(at * rate) + j] +=
          0.048 *
          Math.sin(p * Math.PI) ** 2 *
          (0.57 * Math.sin(angle) +
            Math.sin(angle * a) +
            0.43 * Math.sin(angle * b) +
            0.14 * (rand() - 0.5))
      }
    }
  }
  return { latch, pages, keys, splash, chair, murmur }
}

function bus(ctx: AudioContext, output: AudioNode) {
  const gain = ctx.createGain()
  const pan = ctx.createStereoPanner()
  gain.gain.value = 0
  gain.connect(pan).connect(output)
  return { gain: gain.gain, pan: pan.pan, input: gain }
}

type Stream = ReturnType<typeof bus> & { point: Point; cutoff: AudioParam }

export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private level = 0.6
  private streams: Stream[] = []
  private wind?: GainNode
  private rain?: GainNode
  private props?: ReturnType<typeof details>
  private chatter?: ReturnType<typeof bus>
  private outdoor?: BiquadFilterNode
  private reflections?: GainNode
  private lastDoor = -10
  private soft = false
  private indoors = false
  private nextCheck = 0
  private nextProp = 2
  private nextSteps = new Map<string, number>()
  private previousHour?: number
  private lastBell = -Infinity
  private steps: AudioBuffer[] = []
  private calls: AudioBuffer[] = []
  private nextBird = 5
  private lastT = 0
  private nextFoot = 0
  private random = seeded(431)
  private falls: Point[]

  constructor(falls: Point[]) {
    this.falls = falls
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume()
      return
    }
    if (!window.AudioContext) return
    const ctx = (this.ctx = new AudioContext())
    void ctx.resume()
    const master = (this.master = ctx.createGain())
    master.gain.value = 0
    master.connect(ctx.destination)
    const random = this.random
    const water = noiseBed(ctx, random, true)
    const wind = noiseBed(ctx, random, false)
    this.wind = ctx.createGain()
    this.wind.gain.value = 0.22
    const outdoor = (this.outdoor = ctx.createBiquadFilter())
    outdoor.frequency.value = 12500
    outdoor.Q.value = -3
    outdoor.connect(master)
    this.wind.connect(outdoor)
    this.props = details(ctx, random)
    const reflections = (this.reflections = ctx.createGain())
    reflections.gain.value = 0
    for (const [lag, pan] of [
      [0.029, -0.66],
      [0.043, 0.77],
      [0.082, -0.11],
    ]) {
      const delay = ctx.createDelay(0.12),
        st = ctx.createStereoPanner()
      delay.delayTime.value = lag
      st.pan.value = pan
      reflections.connect(delay).connect(st).connect(master)
    }
    this.chatter = bus(ctx, master)
    loop(this.props.murmur, this.chatter.input, 1, 0)
    function loop(buffer: AudioBuffer, output: AudioNode, speed: number, offset: number) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.playbackRate.value = speed
      source.connect(output)
      source.start(0, offset)
    }
    // Two uncorrelated channels create a broad background outside the pools.
    for (const side of [-1, 1]) {
      const p = ctx.createStereoPanner()
      p.pan.value = side * 0.83
      p.connect(this.wind)
      loop(wind, p, 1 + side * 0.063, side === 1 ? 5 : 0)
    }
    this.rain = ctx.createGain()
    this.rain.gain.value = 0
    this.rain.connect(outdoor)
    const showers = rainBed(ctx, random)
    for (const side of [-1, 1]) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = side * 0.87
      pan.connect(this.rain)
      loop(showers, pan, 1 + side * 0.035, side === 1 ? 1.84 : 0)
    }
    for (const point of this.falls) {
      const channel = bus(ctx, outdoor)
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = -4
      filter.connect(channel.input)
      loop(water, filter, 0.91 + 0.16 * random(), random() * water.duration)
      this.streams.push({ ...channel, point, cutoff: filter.frequency })
    }
    for (let i = 0; i < 8; i++) this.steps.push(footfall(ctx, random, i < 4))
    for (let i = 0; i < 3; i++) this.calls.push(birdCall(ctx, random))
    this.volume(this.level)
  }

  volume(level: number) {
    this.level = clamp(level)
    if (this.ctx && this.master)
      this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.025)
  }

  private play(buffer: AudioBuffer, gain: number, pan: number, speed: number) {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.level) return
    const src = ctx.createBufferSource()
    const channel = bus(ctx, this.master)
    channel.gain.value = gain
    channel.pan.value = pan
    src.buffer = buffer
    src.playbackRate.value = speed
    if (this.reflections) channel.input.connect(this.reflections)
    src.connect(channel.input)
    src.start()
  }

  // A distant single chime on continuous, daytime hour crossings. The
  // attack and unequal decay rates are synthesized from inharmonic partials.
  private chime(pan: number, level: number) {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const target = bus(ctx, this.master)
    target.gain.value = level
    target.pan.value = pan
    const now = ctx.currentTime
    for (const [ratio, amp, decay] of [
      [0.501, 0.34, 4.8],
      [1, 1, 4.1],
      [1.204, 0.42, 2.8],
      [1.492, 0.29, 2.4],
      [2.002, 0.52, 2],
      [2.763, 0.14, 1.1],
      [3.93, 0.081, 0.65],
    ]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.frequency.value = 349.23 * ratio
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(amp, now + 0.026)
      gain.gain.exponentialRampToValueAtTime(0.0002, now + decay)
      osc.connect(gain).connect(target.input)
      osc.start(now)
      osc.stop(now + decay + 0.01)
    }
  }

  door(inside: boolean) {
    if (this.props) this.play(this.props.latch, 0.47, 0.12, inside ? 1 : 0.92)
    this.lastDoor = this.ctx?.currentTime ?? 0
    this.previousHour = undefined
    this.nextProp = this.lastDoor + 2
    this.nextSteps.clear()
  }
  private soundOfPeople(
    x: number,
    z: number,
    yaw: number,
    now: number,
    people: Classmate[],
    room: Interior | null,
  ) {
    if (!this.chatter || !this.props || now < this.nextCheck) return
    this.nextCheck = now + 0.11
    let crowd = 0,
      balance = 0,
      nearest = Infinity,
      propPan = 0
    for (const person of people) {
      const dx = person.x - x,
        dz = person.z - z,
        d = Math.hypot(dx, dz, 0.9)
      const pan = (0.9 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / d
      let level = 1 / (1 + 0.39 * d + 0.028 * d * d)
      if (room) {
        for (let j = 0.7; j < d - 0.65; j += 0.32)
          if (room.blocked(x + (dx * j) / d, z + (dz * j) / d, 0.03)) {
            level *= 0.18
            break
          }
      }
      const moving = /walk|heading|leaving/.test(person.activity)
      const contribution =
        level *
        (person.activity === 'chatting' || person.activity === 'walking together'
          ? 1.15
          : moving
            ? 0.29
            : 0.085)
      balance += pan * contribution
      crowd += contribution
      if (d < 12 && moving && (this.nextSteps.get(person.id) ?? 0) < now) {
        this.nextSteps.set(person.id, now + 0.42 + this.random() * 0.16)
        this.play(
          this.steps[Math.floor(this.random() * 4)],
          0.29 * level,
          pan,
          0.88 + this.random() * 0.26,
        )
      }
      if (d < nearest && !moving) {
        propPan = pan
        nearest = d
      }
    }
    this.chatter.pan.setTargetAtTime(balance / (crowd + 0.01), now, 0.18)
    this.chatter.gain.setTargetAtTime(Math.min(0.32, crowd * 0.27) * (this.soft ? 0.44 : 1), now, 0.36)
    if (room && now > this.nextProp && nearest < 15) {
      this.nextProp = now + 2 + this.random() * 7
      const effect =
        this.random() < 0.28
          ? this.props.chair
          : this.random() < 0.55
            ? this.props.pages
            : this.props.keys
      this.play(effect, 0.19 / (1 + nearest * 0.24), propPan, 0.78 + this.random() * 0.42)
    }
  }

  step(paved: boolean, sprinting: boolean) {
    if (!this.steps.length) return
    const snow = this.indoors ? 0 : weather.snow
    if (!this.indoors && this.props && paved && weather.rain)
      this.play(this.props.splash, 0.24, 0, 0.87 + this.random() * 0.2)
    const index = (paved && snow < 0.55 ? 0 : 4) + Math.floor(this.random() * 4)
    const speed =
      ((sprinting ? 1.11 : 0.93) + 0.12 * this.random()) *
      (1 - 0.23 * snow) *
      (this.soft ? 0.77 : this.indoors ? 1.13 : 1)
    this.play(
      this.steps[index],
      (sprinting ? 0.73 : 0.54) *
        (0.88 + 0.2 * this.random()) *
        (1 - 0.24 * snow) *
        (this.soft ? 0.37 : 1),
      this.nextFoot++ % 2 === 0 ? -0.12 : 0.12,
      speed,
    )
  }

  update(
    x: number,
    y: number,
    z: number,
    yaw: number,
    time: number,
    people: Classmate[],
    room: Interior | null,
    doorDistance: number,
  ) {
    const ctx = this.ctx
    if (!ctx || !this.wind || !this.level) return
    const now = ctx.currentTime,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    const zone = room?.zone(x, z) ?? ''
    const indoor = (this.indoors = !!room && !/covered portico/i.test(zone))
    const nearEntry = room ? Math.hypot(x, z - room.spawn.z - 2) : doorDistance
    const soft = (this.soft =
      indoor &&
      (nearEntry < 1.1 || /reading|study|books|stack|office|lounge|quiet|graduate/i.test(zone)))
    const openDoor = clamp(1 - (now - this.lastDoor) / 2)
    const leak = indoor ? 0.085 + 0.52 * openDoor + 0.24 / (1 + nearEntry) : 1
    this.outdoor?.frequency.setTargetAtTime(indoor ? 570 + openDoor * 5200 : 11800, now, 0.17)
    this.reflections?.gain.setTargetAtTime(indoor ? (soft ? 0.045 : 0.125) : 0.003, now, 0.12)
    this.soundOfPeople(x, z, yaw, now, people, room)
    // One broad emitter per cascade. Smooth the changing side, loudness and
    // brightness independently, including when fast travel moves the listener.
    for (const { point, gain, pan, cutoff } of this.streams) {
      const dx = point.x - x,
        dz = point.z - z
      const d = Math.hypot(dx, point.y - y, dz, 1.9)
      const front = -(dx * s + dz * c) / d
      pan.setTargetAtTime((0.91 * (dx * c - dz * s)) / d, now, 0.041)
      gain.setTargetAtTime(
        ((room ? 0 : 1) * (0.93 + 0.1 * front)) / (1 + 0.095 * d + 0.013 * d * d),
        now,
        0.064,
      )
      cutoff.setTargetAtTime(780 + (9650 * (0.79 + 0.21 * front)) / (1 + 0.066 * d), now, 0.064)
    }
    const canopy = clamp(1 - Math.abs(Math.abs(z) - 52) / 44)
    const shelter = Math.max(canopy * (1 - 0.68 * weather.winter), clamp(1 - doorDistance / 7) * 1.6)
    this.wind.gain.setTargetAtTime(
      (indoor ? 0.16 : 0.76 + 0.24 * weather.day) *
        (0.21 + 0.147 * shelter + 0.073 * weather.rain) *
        (1 - 0.29 * weather.snow),
      now,
      0.46,
    )
    this.rain?.gain.setTargetAtTime(leak * 0.39 * weather.rain * (1 - 0.43 * shelter), now, 0.27)
    const hour = weather.hour
    if (
      this.previousHour !== undefined &&
      Math.floor(hour) > Math.floor(this.previousHour) &&
      hour - this.previousHour < 0.0002 &&
      weather.day > 0.48 &&
      now - this.lastBell > 20
    ) {
      // Memorial Chapel lies southeast of the Mall.
      const dx = 220 - x,
        dz = 258 - z,
        d = Math.hypot(dx, dz)
      this.chime((0.78 * (dx * c - dz * s)) / d, (leak * 0.032) / (1 + 0.00195 * d))
      this.lastBell = now
    }
    this.previousHour = hour
    if (time < this.lastT) this.nextBird = time + 5
    this.lastT = time
    if (time < this.nextBird) return
    this.nextBird = time + (7 + 15 * this.random()) * (1 + 0.74 * weather.winter - 0.32 * weather.spring)
    if (indoor || weather.day < 0.42 || weather.rain > 0.4 || weather.snow > 0.35) return
    const dx = 32 * (this.random() - 0.5),
      dz = (z < 0 ? -53 : 53) - z
    this.play(
      this.calls[Math.floor(this.random() * this.calls.length)],
      (0.032 + 0.044 * canopy) * weather.day * (1 - 0.51 * weather.winter),
      (0.82 * (dx * c - dz * s)) / Math.hypot(dx, dz, 5),
      0.86 + this.random() * 0.25,
    )
  }
}
