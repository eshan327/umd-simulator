// One sample per animation frame, after all render passes. CPU time is caller-provided.
const valid = x => Number.isFinite(x) && x >= 0
const round = x => Number.isFinite(x) ? Number(x.toFixed(3)) : null
const numeric = (a, b) => a - b
const percentile = (sorted, p) => round(sorted[Math.ceil(sorted.length * p) - 1])

export class FrameRun {
  constructor(metadata = {}) {
    this.metadata = { ...metadata }
    this.first = this.last = null
    this.deltas = []
    this.cpu = []
    this.callsMax = this.trianglesMax = this.rejected = 0
  }

  frame(timestamp, { calls, triangles, cpuMs } = {}) {
    if (!valid(timestamp) || (this.last !== null && timestamp <= this.last)) {
      this.rejected++
      return
    }
    if (this.last === null) this.first = timestamp
    else this.deltas.push(timestamp - this.last)
    this.last = timestamp
    if (valid(cpuMs)) this.cpu.push(cpuMs)
    if (valid(calls)) this.callsMax = Math.max(this.callsMax, calls)
    if (valid(triangles)) this.trianglesMax = Math.max(this.trianglesMax, triangles)
  }

  finish() {
    const sorted = this.deltas.slice().sort(numeric)
    const intervals = sorted.length
    const elapsed = intervals ? this.last - this.first : 0
    return {
      ...this.metadata,
      frames: this.first === null ? 0 : intervals + 1,
      intervals, rejected: this.rejected,
      durationMs: round(elapsed),
      fps: elapsed ? round(intervals * 1000 / elapsed) : null,
      p50Ms: percentile(sorted, 0.5),
      p95Ms: percentile(sorted, 0.95),
      p99Ms: percentile(sorted, 0.99),
      worstMs: round(sorted[intervals - 1]),
      over25: sorted.filter(ms => ms > 25).length,
      over50: sorted.filter(ms => ms > 50).length,
      callsMax: this.callsMax,
      trianglesMax: this.trianglesMax,
      cpuP95Ms: percentile(this.cpu.slice().sort(numeric), 0.95)
    }
  }
}
