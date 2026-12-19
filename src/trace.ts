import { FrameRun } from '../study/bench.mjs'
import { clamp, type Pose, type Seat } from './world'

export type TestMode = 'walk' | 'seat'
export function testPose(mode: TestMode, t: number, s: Seat): Pose {
  if (mode === 'seat')
    return {
      x: s.x,
      z: s.z,
      yaw: s.yaw + 1.68 * Math.sin((t * Math.PI) / 15),
      pitch: -0.145 + 0.1 * Math.sin((t * Math.PI) / 7.5),
    }
  // Walk the south rim, then round the sundial and turn onto Willow Walk.
  const d = t * 1.45
  const pts = [
    [15, 0.74],
    [-3, 1],
    [-10, 1.25],
    [-14, 1.5],
    [-18, 5.2],
    [-21.765, 6.275],
    [-21.66, 44.6],
    [-21.32, 57],
  ]
  function at(m: number) {
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1],
        dx = pts[i][0] - x,
        dz = pts[i][1] - z,
        span = Math.hypot(dx, dz)
      if (m < span) return { x: x + (m * dx) / span, z: z + (m * dz) / span }
      m -= span
    }
    return { x: -21.32, z: 57 }
  }
  const p = at(d),
    a = at(Math.max(0, d - 3)),
    b = at(d + 3)
  return {
    ...p,
    yaw: Math.atan2(a.x - b.x, a.z - b.z) + 0.22 * Math.sin(t * 0.21),
    pitch: -0.08 + 0.095 * Math.sin(t * 0.17),
  }
}
export class Trace {
  timer: FrameRun
  phases: { time: number; level: number }[] = []
  constructor(
    public mode: TestMode,
    public start: number,
    public saved: Pose,
    public seat: Seat | null,
    public hidden: boolean,
    info: object,
  ) {
    this.timer = new FrameRun({ ...info, mode, ua: navigator.userAgent })
  }
  time(now: number) {
    return clamp((now - this.start) * 0.001, 0, this.duration)
  }
  get duration() {
    return this.mode === 'walk' ? 60 : 30
  }
  finish() {
    const times = this.timer.deltas as number[]
    const peak = times.indexOf(Math.max(...times))
    const worstAtMs = times.slice(0, peak + 1).reduce((a, b) => a + b, 0)
    return {
      ...this.timer.finish(),
      mode: this.mode,
      worstAtMs,
      phases: this.phases,
      intervalsMs: times.map((t) => +t.toFixed(3)),
    }
  }
}
