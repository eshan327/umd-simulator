import { fieldRecordings, type Recordings } from './recordings'
import { roomSamples, roomTone } from './roomTone'
import type { Classmate } from './students'
import { acoustics, footing, type AudioRoom, type Surface, type Response } from './audioZones'
import { seeded } from './world'
import { weather } from './conditions'

type Portal = { x: number; y: number; z: number; yaw: number; amount: number; floor?: string }
type Point = { x: number; y: number; z: number }
// Early reflection gain, high-frequency cutoff (Hz) and decay feedback.
// Keep the compact, tiled rooms bright with a short tail.
const roomResponses: Record<Response, [number, number, number]> = {
  outside: [0, 5120, 0],
  corridor: [0.131, 7280, 0.47],
  washroom: [0.121, 7280, 0.215],
  lecture: [0.128, 5120, 0.58],
  room: [0.084, 5120, 0.36],
  lift: [0.083, 4400, 0.11],
  study: [0.033, 1690, 0.14],
}
const rate = 24_000
const pi2 = 2 * Math.PI
const clamp = (v: number, max = 1) => Math.max(0, Math.min(v, max))

// Band-limited noise for stream, wind and shoe textures. All long loops
// crossfade through a short overlap so their wrap point stays inaudible.
function noiseBed(ctx: BaseAudioContext, rand: () => number, water: boolean) {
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
function rainBed(ctx: BaseAudioContext, rand: () => number) {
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

function footfall(ctx: BaseAudioContext, rand: () => number, paved: boolean) {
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

function birdCall(ctx: BaseAudioContext, rand: () => number) {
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
function details(ctx: BaseAudioContext, rand: () => number, voices?: AudioBuffer) {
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
    const k = (t + 0.015 * Math.sin(28 * t) + 0.012 * Math.sin(t * 11)) % 0.127
    return (w + low * 0.6) * Math.exp(-k * 137) * 0.62 + ring(k, 880, 87) * 0.09
  })
  const splash = sample(0.3, (t, w, low) => (w - low) * Math.exp(-t * 19) * (0.6 + 0.36 * Math.sin(t * 127)))
  const chair = sample(
    0.53,
    (t, w, low) => Math.sin(t * 5.85) * (0.52 * low + 0.09 * Math.sin(pi2 * (180 + 50 * t) * t) + 0.03 * w),
  )
  if (voices) return { latch, pages, keys, splash, chair, murmur: voices }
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
          (0.57 * Math.sin(angle) + Math.sin(angle * a) + 0.43 * Math.sin(angle * b) + 0.14 * (rand() - 0.5))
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
  private levels = [1, 1, 1]
  private groups: GainNode[] = []
  private lowReflections?: BiquadFilterNode
  private late?: GainNode
  private rustle?: ReturnType<typeof bus>
  private road?: ReturnType<typeof bus>
  private wash?: ReturnType<typeof bus>
  private closeRain?: BiquadFilterNode
  private nextTree = 0
  private canopy = 0
  private canopyX = 0
  private canopyZ = 0
  private pump?: ReturnType<typeof bus>
  private hearing?: BiquadFilterNode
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
  private nextSteps = new Map<string, { x: number; z: number; distance: number; at: number }>()
  private lastShoe = -1
  private floors?: ReturnType<typeof roomTone>
  private takes?: ReturnType<Soundscape['prepare']>
  private surface: Surface = 'hard'
  readonly ready = fieldRecordings().then((takes) => {
    this.takes = this.prepare(takes)
  })
  private previousHour?: number
  private lastBell = -Infinity
  private steps: AudioBuffer[] = []
  private calls: AudioBuffer[] = []
  private nextBird = 5
  private lastT = 0
  private nextFoot = 0
  private random = seeded(431)
  private falls: Point[]

  constructor(
    falls: Point[],
    private paved: (x: number, z: number) => boolean = () => true,
  ) {
    this.falls = falls
  }

  // Bake the slow noise layers and impact envelopes during startup. The
  // first pointer gesture only needs to attach the graph and resume audio.
  private prepare(takes: Recordings) {
    const ctx = takes.decoder
    const rand = this.random
    const water = takes.water ?? noiseBed(ctx, rand, true)
    const steps = takes.steps
    if (!steps.length) for (let i = 0; i < 12; i++) steps.push(footfall(ctx, rand, i < 6))
    return {
      water,
      steps,
      crowd: takes.crowd,
      wind: noiseBed(ctx, rand, false),
      props: details(ctx, rand, takes.crowd),
      showers: rainBed(ctx, rand),
      calls: Array.from({ length: 3 }, () => birdCall(ctx, rand)),
      rooms: roomSamples(ctx),
    }
  }
  start() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume()
      return
    }
    if (!window.AudioContext) return
    const ctx = (this.ctx = new AudioContext())
    void ctx.resume()
    if (this.takes) this.attach(ctx, this.takes)
    else void this.ready.then(() => this.attach(ctx, this.takes!))
  }
  private attach(ctx: AudioContext, takes: ReturnType<Soundscape['prepare']>) {
    const master = (this.master = ctx.createGain())
    master.gain.value = 0
    master.connect(ctx.destination)
    this.groups = this.levels.map((level) => {
      const g = ctx.createGain()
      g.gain.value = level
      g.connect(master)
      return g
    })
    const [landscape, , people] = this.groups
    const random = this.random
    const { water, wind, showers } = takes
    this.floors = roomTone(ctx, landscape, takes.rooms)
    this.wind = ctx.createGain()
    this.wind.gain.value = 0.22
    const outdoor = (this.outdoor = ctx.createBiquadFilter())
    outdoor.frequency.value = 12500
    outdoor.Q.value = -3
    outdoor.connect(landscape)
    this.wind.connect(outdoor)
    this.props = takes.props
    const reflections = (this.reflections = ctx.createGain())
    reflections.gain.value = 0
    // Filter each return before recirculating a small fraction of the long
    // path. Empty rooms keep a brighter tail than occupied rooms or stacks.
    const filter = (this.lowReflections = ctx.createBiquadFilter())
    filter.frequency.value = 5300
    filter.Q.value = -5
    reflections.connect(filter)
    const late = (this.late = ctx.createGain())
    late.gain.value = 0
    for (const [lag, pan] of [
      [0.029, -0.66],
      [0.043, 0.77],
      [0.082, -0.11],
    ]) {
      const delay = ctx.createDelay(0.12),
        st = ctx.createStereoPanner()
      delay.delayTime.value = lag
      st.pan.value = pan
      filter.connect(delay).connect(st).connect(master)
      if (lag > 0.08) delay.connect(late).connect(filter)
    }
    const hearing = (this.hearing = ctx.createBiquadFilter())
    hearing.frequency.value = 11800
    hearing.Q.value = -4
    hearing.connect(people)
    this.chatter = bus(ctx, hearing)
    loop(this.props.murmur, this.chatter.input, 1, 0)
    function loop(buffer: AudioBuffer, output: AudioNode, speed: number, offset: number) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.playbackRate.value = speed
      source.connect(output)
      const length = buffer === takes.water ? 19.2 : buffer === takes.crowd ? 24 : buffer.duration
      const trim = Math.max(0, (buffer.duration - length) * 0.5)
      source.loopStart = trim
      source.loopEnd = buffer.duration - trim
      source.start(0, trim + (offset % length))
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
    this.closeRain = ctx.createBiquadFilter()
    this.closeRain.frequency.value = 11500
    this.closeRain.Q.value = -4
    this.rain.connect(this.closeRain).connect(outdoor)
    this.rustle = bus(ctx, outdoor)
    const brush = ctx.createBiquadFilter()
    brush.type = 'highpass'
    brush.frequency.value = 1200
    brush.connect(this.rustle.input)
    loop(wind, brush, 1.37, 3.15)
    this.road = bus(ctx, outdoor)
    const wheels = ctx.createBiquadFilter()
    wheels.frequency.value = 430
    wheels.Q.value = 1
    wheels.connect(this.road.input)
    loop(wind, wheels, 0.72, 6.2)
    this.wash = bus(ctx, outdoor)
    const high = ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 1750
    high.connect(this.wash.input)
    loop(water, high, 0.79, 4.2)
    this.pump = bus(ctx, outdoor)
    const motor = ctx.createOscillator()
    motor.frequency.value = 59.84
    motor.connect(this.pump.input)
    motor.start()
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
    this.steps = takes.steps
    this.calls = takes.calls
    this.volume(this.level)
  }

  mix(ambience: number, steps: number, voices: number) {
    this.levels = [clamp(ambience), clamp(steps), clamp(voices)]
    this.groups.forEach((group, i) =>
      group.gain.setTargetAtTime(this.levels[i], group.context.currentTime, 0.035),
    )
  }

  volume(level: number) {
    this.level = clamp(level)
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.025)
  }

  private play(buffer: AudioBuffer, gain: number, pan: number, speed: number, cutoff = 0, lag = 0) {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.level) return
    const src = ctx.createBufferSource()
    const group = this.steps.includes(buffer) || buffer === this.props?.splash ? 1 : 0
    const channel = bus(ctx, this.groups[group])
    channel.gain.value = gain
    channel.pan.value = pan
    src.buffer = buffer
    src.playbackRate.value = speed
    if (this.reflections) {
      const send = ctx.createGain()
      send.gain.value = this.levels[group]
      channel.input.connect(send).connect(this.reflections)
    }
    if (cutoff) {
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = cutoff
      filter.Q.value = -3
      src.connect(filter).connect(channel.input)
    } else src.connect(channel.input)
    src.start(ctx.currentTime + lag)
  }

  // A distant single chime on continuous, daytime hour crossings. The
  // attack and unequal decay rates are synthesized from inharmonic partials.
  private chime(pan: number, level: number) {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const target = bus(ctx, this.groups[0])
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

  private previousPhase?: string
  private motor?: { osc: OscillatorNode; g: GainNode }
  elevator(phase?: string) {
    const ctx = this.ctx
    if (!ctx || !this.master || phase === this.previousPhase) return
    this.previousPhase = phase
    const now = ctx.currentTime
    if (this.motor) {
      this.motor.g.gain.setTargetAtTime(0, now, 0.12)
      this.motor.osc.frequency.linearRampToValueAtTime(46, now + 0.39)
      this.motor.osc.stop(now + 0.78)
      this.motor = undefined
    }
    if (phase === 'moving') {
      const osc = ctx.createOscillator(),
        g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(47, now)
      osc.frequency.linearRampToValueAtTime(87, now + 0.8)
      g.gain.setValueAtTime(0, now)
      g.gain.linearRampToValueAtTime(0.018, now + 0.48)
      osc.connect(g).connect(this.groups[0])
      osc.start()
      this.motor = { osc, g }
    }
    if (phase === 'arrived' || phase === 'opening') {
      for (const f of [783.99, 1574, 2366]) {
        const osc = ctx.createOscillator(),
          g = ctx.createGain()
        osc.frequency.value = f
        g.gain.setValueAtTime(0, now)
        g.gain.linearRampToValueAtTime(f < 800 ? 0.036 : 0.006, now + 0.011)
        g.gain.exponentialRampToValueAtTime(0.00002, now + 0.72)
        osc.connect(g).connect(this.groups[0])
        osc.start()
        osc.stop(now + 0.75)
      }
    }
    if (this.props && (phase === 'closing' || phase === 'opening' || phase === 'arrived'))
      this.play(this.props.latch, 0.117, 0.14, 0.73, 2750)
  }
  door(inside: boolean) {
    if (this.props) this.play(this.props.latch, 0.29, 0.12, inside ? 1 : 0.92, 6100)
    this.lastDoor = this.ctx?.currentTime ?? 0
    this.previousHour = undefined
    this.nextProp = this.lastDoor + 2
    this.nextSteps.clear()
  }
  // Preserve the recorded gap from heel to toe and avoid consecutive repeats.
  private shoe(hard: boolean, prev = -1) {
    const offset = hard ? 0 : 6
    const pick = Math.floor(this.random() * (prev >= offset && prev < offset + 6 ? 5 : 6)) + offset
    return prev >= offset && pick >= prev ? pick + 1 : pick
  }
  private soundOfPeople(
    x: number,
    z: number,
    yaw: number,
    now: number,
    people: Classmate[],
    room: AudioRoom | null,
  ) {
    if (!this.chatter || !this.props || now < this.nextCheck) return
    this.nextCheck = now + 0.11
    let screened = 0,
      direct = 0,
      crowd = 0,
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
            screened += level
            level *= 0.18
            break
          }
      }
      direct += level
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
      // Integrate actual distance. Entering a crowd cannot trigger a bank
      // of footsteps, and a waiting walker makes no impacts.
      if (d < 12 && moving) {
        let walk = this.nextSteps.get(person.id)
        if (!walk || now - walk.at > 0.45) {
          walk = { x: person.x, z: person.z, distance: this.random() * 0.69, at: now }
          this.nextSteps.set(person.id, walk)
        }
        const stride = Math.hypot(person.x - walk.x, person.z - walk.z)
        walk.x = person.x
        walk.z = person.z
        walk.at = now
        if (stride < 0.9) walk.distance += stride
        if (walk.distance > 0.72) {
          walk.distance -= 0.65 + this.random() * 0.12
          // Sample at contact, even when a doorway separates the two finishes.
          const surface = room
            ? footing(room, person.x, person.z, acoustics(room, room.zone(person.x, person.z)))
            : 'hard'
          const carpet = surface === 'carpet'
          const hard = !!room || (weather.snow < 0.51 && this.paved(person.x, person.z))
          const cutoff = carpet ? 2350 : surface === 'tile' ? 11100 : 8600
          this.play(
            this.steps[this.shoe(hard)],
            (0.32 * level * (carpet ? 0.55 : 1)) / Math.sqrt(1 + people.length * 0.035),
            pan,
            (0.86 + this.random() * 0.22) * (carpet ? 0.92 : 1),
            cutoff / (1 + d * 0.18),
            this.random() * 0.057,
          )
        }
      }
      if (d < nearest && !moving) {
        propPan = pan
        nearest = d
      }
    }
    this.hearing?.frequency.setTargetAtTime(
      540 + (3870 * direct) / (direct + screened * 4 + 0.001),
      now,
      0.085,
    )
    this.chatter.pan.setTargetAtTime(balance / (crowd + 0.01), now, 0.18)
    this.chatter.gain.setTargetAtTime(Math.min(0.3, crowd * 0.29) * (this.soft ? 0.34 : 1), now, 0.36)
    if (room && now > this.nextProp && nearest < 15) {
      this.nextProp = now + 2 + this.random() * 7
      const effect =
        this.random() < 0.28 ? this.props.chair : this.random() < 0.55 ? this.props.pages : this.props.keys
      this.play(effect, 0.19 / (1 + nearest * 0.24), propPan, 0.78 + this.random() * 0.42)
    }
  }

  step(paved: boolean, sprinting: boolean, stairs = false) {
    if (!this.steps.length) return
    const snow = this.indoors ? 0 : weather.snow
    const hard = (this.indoors || paved) && snow < 0.51
    const carpet = this.indoors && this.surface === 'carpet' && !stairs
    const pan = this.nextFoot++ % 2 ? 0.072 : -0.072
    const index = this.shoe(hard, this.lastShoe)
    this.lastShoe = index
    const rate = (sprinting ? 1.055 : 0.985) + (this.random() - 0.5) * 0.11
    const volume = (sprinting ? 0.63 : 0.43) * (0.91 + 0.17 * this.random()) * (1 - 0.33 * snow)
    const [weight, speed, cutoff] = carpet
      ? [0.6, 0.92, 2350]
      : stairs
        ? [1.11, 0.97, 9000]
        : this.indoors && this.surface === 'tile'
          ? [0.92, 1.03, 11100]
          : hard
            ? [1, 1, 8200]
            : [0.94, 0.97, 9800]
    this.play(this.steps[index], volume * weight, pan, rate * speed * (1 - 0.15 * snow), cutoff)
    if (!this.indoors && this.props && paved && weather.rain)
      this.play(this.props.splash, 0.16 * weather.rain, pan, 0.73 + this.random() * 0.24, 6700, 0.043)
  }

  update(
    x: number,
    y: number,
    z: number,
    yaw: number,
    time: number,
    people: Classmate[],
    room: AudioRoom | null,
    doorDistance: number,
    portal?: Portal | null,
    outdoorY?: number,
  ) {
    const ctx = this.ctx
    if (!ctx || !this.wind || !this.level) return
    const now = ctx.currentTime
    // Room axes and outdoor axes differ. Transform both the listener and
    // its forward direction across the sill before panning outdoor sources.
    const bridge = room?.bridge ?? (room?.spawn.z ?? 0) + 2
    const angle = portal?.yaw ?? 0
    const right = Math.cos(angle),
      forward = Math.sin(angle)
    const wx = portal ? portal.x + x * right + (z - bridge) * forward : x
    const wz = portal ? portal.z - x * forward + (z - bridge) * right : z
    const wy = outdoorY ?? (portal?.y ?? 0) + y
    const c = Math.cos(yaw + angle),
      s = Math.sin(yaw + angle)
    const zone = room?.zone(x, z) ?? ''
    const profile = acoustics(room, zone)
    const indoor = (this.indoors = profile.response !== 'outside')
    this.surface = room ? footing(room, x, z, profile) : 'hard'
    this.soft = profile.response === 'study'
    // Upper floors keep the entry transform for their windows. An entrance
    // opening below must never expose the listener directly to the Mall.
    const sameLevel = !room?.floor || !portal?.floor || room.floor === portal.floor
    const nearEntry = !room ? doorDistance : sameLevel ? Math.hypot(x, z - bridge) : Infinity
    const openDoor = portal?.amount ?? clamp(1 - (now - this.lastDoor) / 2)
    const exposure = indoor ? openDoor / (1 + nearEntry * 0.52) : 1
    const leak = indoor ? 0.055 + 0.9 * exposure + 0.085 / (1 + nearEntry) : 1
    const waterLeak = room && !portal ? 0 : leak
    const [reflective, cutoffHz, feedback] = roomResponses[profile.response]
    this.floors?.(room, zone, people.length, exposure, profile.response)
    const occupied = 1 / (1 + Math.min(people.length, 35) * 0.021)
    this.outdoor?.frequency.setTargetAtTime(indoor ? 460 + exposure * 10300 : 11800, now, 0.113)
    this.reflections?.gain.setTargetAtTime(
      indoor ? reflective * occupied * (1 - 0.74 * exposure) : 0.003 + 0.04 * clamp(1 - doorDistance / 4),
      now,
      0.113,
    )
    this.lowReflections?.frequency.setTargetAtTime(cutoffHz * occupied, now, 0.16)
    this.late?.gain.setTargetAtTime(feedback * occupied, now, 0.19)
    this.soundOfPeople(x, z, yaw, now, people, room)
    // One broad emitter per cascade. Smooth the changing side, loudness and
    // brightness independently, including when fast travel moves the listener.
    let closest = Infinity,
      weight = 0,
      side = 0
    for (const { point, gain, pan, cutoff } of this.streams) {
      const dx = point.x - wx,
        dz = point.z - wz
      const d = Math.hypot(dx, point.y - wy, dz, 1.9)
      closest = Math.min(closest, d)
      // Keep the pool's direction continuous at midpoints between falls.
      const local = 1 / (1 + d * d)
      weight += local
      side += (local * (dx * c - dz * s)) / d
      const front = -(dx * s + dz * c) / d
      pan.setTargetAtTime((0.91 * (dx * c - dz * s)) / d, now, 0.041)
      gain.setTargetAtTime((waterLeak * (0.84 + 0.11 * front)) / (1 + 0.078 * d + 0.012 * d * d), now, 0.064)
      cutoff.setTargetAtTime(780 + (9650 * (0.79 + 0.21 * front)) / (1 + 0.066 * d), now, 0.064)
    }
    side /= weight || 1
    this.wash?.pan.setTargetAtTime(0.71 * side, now, 0.065)
    this.wash?.gain.setTargetAtTime((0.21 * waterLeak) / (1 + 0.085 * closest * closest), now, 0.12)
    this.pump?.pan.setTargetAtTime(0.44 * side, now, 0.128)
    this.pump?.gain.setTargetAtTime((0.0028 * waterLeak) / (1 + 0.047 * closest * closest), now, 0.17)
    if (now >= this.nextTree) {
      this.nextTree = now + 0.29
      this.canopy = 0
      for (const tree of weather.trees) {
        const dx = tree.x - wx,
          dz = tree.z - wz
        const cover = clamp(1 - Math.hypot(dx, dz) / (tree.scale * 11.2 + 4))
        if (cover > this.canopy) {
          this.canopy = cover
          this.canopyX = dx
          this.canopyZ = dz
        }
      }
    }
    const canopy = this.canopy * (1 - 0.68 * weather.winter)
    const shelter = Math.max(canopy, clamp(1 - nearEntry / 5) * 1.58)
    this.closeRain?.frequency.setTargetAtTime(11300 / (1 + shelter * 2.7), now, 0.16)
    this.rustle?.pan.setTargetAtTime(
      (0.81 * (this.canopyX * c - this.canopyZ * s)) / Math.hypot(this.canopyX, this.canopyZ, 3),
      now,
      0.19,
    )
    this.rustle?.gain.setTargetAtTime(
      leak * canopy * (0.35 + 0.08 * Math.sin(time * 0.81 + wx * 0.09) + 0.21 * weather.rain),
      now,
      0.23,
    )
    const dxRoad = (wx < 0 ? -278 : 226) - wx
    const dzRoad = (wz < 0 ? -162 : 154) - wz
    const roadX = Math.abs(dxRoad) < Math.abs(dzRoad) ? dxRoad : 0
    const roadZ = roadX === 0 ? dzRoad : 0
    const range = Math.hypot(roadX, roadZ, 11)
    this.road?.gain.setTargetAtTime(
      (leak * (0.08 + 0.39 * weather.day) * (0.77 + 0.21 * Math.sin(time * 0.47 + wz * 0.02))) /
        (1 + 0.031 * range),
      now,
      0.45,
    )
    this.road?.pan.setTargetAtTime((0.72 * (roadX * c - roadZ * s)) / range, now, 0.18)
    this.wind.gain.setTargetAtTime(
      (indoor ? leak : 0.76 + 0.24 * weather.day) *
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
      const dx = 220 - wx,
        dz = 258 - wz,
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
