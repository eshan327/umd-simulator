import extents from './extents.json' with { type: 'json' }
import { outsideElevation } from './extension.ts'
import grade from '../study/data/grade.json' with { type: 'json' }
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const grid = grade.rowsNorthToSouthCm
const [w, s, e, n] = grade.bounds
// Plan layers store northings, but the grid is already ordered north to south.
export function elevation(x: number, z: number) {
  const a = clamp(x - w, 0, e - w - 1e-7),
    b = clamp(z + n, 0, n - s - 1e-7)
  const i = Math.floor(a),
    j = Math.floor(b),
    u = a - i,
    v = b - j
  const h = (r: number) => grid[r][i] * (1 - u) + grid[r][i + 1] * u
  const sample = (h(j) * (1 - v) + h(j + 1) * v) * 0.01
  if (x < w || x > e || z < -n || z > -s) return outsideElevation(x, z, sample)
  // Lidar catches the raised stone coping along the channel. Fit the two
  // drain aprons to the adjacent paving, then blend back into the survey.
  const east = x > 36
  const edge = Math.max(Math.abs(x - (east ? 74.11 : -0.53)) - 1.66, Math.abs(z + (east ? 3.68 : 2.6)) - 3.33)
  if (edge >= 1.4) return sample
  const f = Math.max(0, edge / 1.4)
  const slab = east ? 2.54 : 5.103
  return slab + (sample - slab) * f * f * (3 - 2 * f)
}
export interface Pose {
  x: number
  z: number
  yaw: number
  pitch: number
}
export type Seat = {
  x: number
  y: number
  z: number
  standX: number
  standZ: number
  yaw: number
  occupied?: boolean
}
export const campusBounds = extents.playable

// Only the surveyed forecourt opens north of the original playable rectangle.
export function northLimit(x: number) {
  const spur = extents.stampApproach
  return x >= spur.west && x <= spur.east ? spur.north : campusBounds.north
}
export const arrivals = [
  {
    name: 'East lawn',
    description: 'The approach to the fountain',
    x: 155,
    z: -4,
    yaw: 1.57,
    pitch: -0.038,
  },
  {
    name: 'ODK Fountain',
    description: 'Cascades and the library view',
    x: 62.3,
    z: 0.03,
    yaw: 1.48,
    pitch: -0.125,
  },
  {
    name: 'Library plaza',
    description: 'A view down the Mall',
    x: -195,
    z: 0.4,
    yaw: -1.55,
    pitch: -0.14,
  },
]
export function areaName(x: number, z: number) {
  if (z < campusBounds.north && z >= northLimit(x)) return 'Stamp Student Union'
  if (z < -161 && x < 115) return 'Campus Drive'
  if (Math.abs(z) > 38) return z > 0 ? 'South walk' : 'North walk'
  if (x < -150) return 'Library plaza'
  if ((x + 22) ** 2 + (z + 2) ** 2 <= 9 ** 2) return 'Sundial plaza'
  if (x < -3) return 'West lawn'
  if (x < 82 && Math.abs(z + 3) < 15) return 'ODK Fountain'
  return 'East lawn'
}
type Blocked = (x: number, z: number, r: number) => boolean
export class Walker {
  x = 0
  z = 0
  yaw = 0
  pitch = 0
  vx = 0
  vz = 0
  scooter = false
  runLock = false
  private sitting: Seat | null = null
  get seat() {
    return this.sitting
  }
  set seat(next: Seat | null) {
    if (this.sitting) this.sitting.occupied = false
    this.sitting = next
    if (next) next.occupied = true
  }
  blocked: Blocked
  slideRow?: (x: number, z: number, dx: number, dz: number) => { x: number; z: number } | undefined
  seats: Seat[]
  constructor(blocked: Blocked, seats: Seat[]) {
    this.blocked = blocked
    this.seats = seats
  }
  stop() {
    this.vx = this.vz = 0
  }
  clear(x: number, z: number) {
    const { west, east, south } = campusBounds
    return x > west && x < east && z > northLimit(x) && z < south && !this.blocked(x, z, 0.26)
  }
  place(p: Pose) {
    if (!this.clear(p.x, p.z)) return false
    this.stop()
    this.scooter = false
    this.seat = null
    this.x = p.x
    this.z = p.z
    this.yaw = p.yaw
    this.pitch = p.pitch
    return true
  }
  nearby() {
    let best: Seat | undefined,
      dist = 2.1
    for (const seat of this.seats) {
      const d = Math.hypot(this.x - seat.standX, this.z - seat.standZ)
      if (d < dist && this.clear(seat.standX, seat.standZ)) {
        best = seat
        dist = d
      }
    }
    return best
  }
  toggleSeat() {
    const s = this.seat
    if (s)
      return this.place({
        x: s.standX,
        z: s.standZ,
        yaw: this.yaw,
        pitch: -0.07,
      })
    const q = this.nearby()
    if (!q) return false
    this.stop()
    this.seat = q
    this.x = q.x
    this.z = q.z
    this.yaw = q.yaw
    this.pitch = -0.13
    return true
  }
  // Reserve the front wheel's path as well as the rider's. A fixed 60 Hz
  // substep covers at most 12 cm, shorter than the wheel collision radius.
  ride(throttle: number, brake: boolean, paved: boolean, dt: number) {
    const speed = Math.hypot(this.vx, this.vz)
    const cap = paved ? 7 : 3.3
    const target = brake || throttle <= 0 ? 0 : cap
    const rate = brake || throttle < 0 ? 8 : speed > cap ? 4 : throttle ? 3.2 : 1.55
    const next = speed + clamp(target - speed, -rate * dt, rate * dt)
    if (!next) return this.stop()
    const dx = -Math.sin(this.yaw),
      dz = -Math.cos(this.yaw)
    const x = this.x + dx * next * dt,
      z = this.z + dz * next * dt
    if (
      !this.clear(x, z) ||
      !this.clear(x + dx * 0.38, z + dz * 0.38) ||
      !this.clear(x + dx * 0.76, z + dz * 0.76)
    )
      return this.stop()
    this.x = x
    this.z = z
    this.vx = dx * next
    this.vz = dz * next
  }
  // Resolve axes separately to slide along a wall.
  step(forward: number, side: number, run: boolean, dt: number) {
    if (this.seat) return 0
    const k = (run ? 4.5 : 1.45) / Math.max(1, Math.hypot(forward, side)),
      a = Math.sin(this.yaw),
      b = Math.cos(this.yaw)
    const f = 1 - Math.exp(-dt * 17)
    this.vx += ((side * b - forward * a) * k - this.vx) * f
    this.vz += ((-side * a - forward * b) * k - this.vz) * f
    if (Math.abs(this.vx) + Math.abs(this.vz) < 0.006) {
      this.stop()
      return 0
    }
    const x = this.x,
      z = this.z
    const slide = this.slideRow?.(x, z, dt * this.vx, dt * this.vz)
    if (slide && this.clear(slide.x, slide.z)) {
      this.x = slide.x
      this.z = slide.z
      return Math.hypot(this.x - x, this.z - z)
    }
    if (this.clear(this.x + dt * this.vx, this.z)) this.x += dt * this.vx
    else this.vx = 0
    if (this.clear(this.x, this.z + dt * this.vz)) this.z += dt * this.vz
    else this.vz = 0
    return Math.hypot(this.x - x, this.z - z)
  }
}
export class Adaptive {
  level = 2
  // Spend sustained spare time on Retina resolution only. Do not change
  // shader variants, shadows or scene detail above high.
  retina = false
  private hold = 0
  auto = true
  private window = 0
  private frames = 0
  private slow = 0
  private fast = 0
  reset() {
    this.window = this.frames = this.slow = this.fast = 0
  }
  sample(ms: number) {
    if (!this.auto || ms < 1 || ms > 300) return false
    this.window += ms
    this.frames++
    if (this.window < 1000) return false
    const mean = this.window / this.frames
    if (this.hold > 0) this.hold--
    // Leave room for denser views. Two slow seconds degrade detail, or
    // one if we're already below 30. A sustained 50+ FPS can restore it.
    this.slow = mean > 32.9 ? 2 : mean > 27.8 ? this.slow + 1 : 0
    this.fast = mean < (this.level === 2 ? 21.5 : 19.8) ? this.fast + 1 : 0
    this.window = this.frames = 0
    if (this.slow >= 2 && this.level > 0) {
      if (this.retina) {
        this.retina = false
        this.hold = 45
      } else this.level--
      this.reset()
      return true
    }
    if (this.fast >= 12 && this.level < 2) {
      this.level++
      this.reset()
      return true
    }
    if (!this.hold && this.fast >= 9 && this.level === 2 && !this.retina) {
      this.retina = true
      this.reset()
      return true
    }
    return false
  }
}
