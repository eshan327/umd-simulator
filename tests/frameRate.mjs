// Count frames in every complete second starting at a recorded frame.
// Fixed second boundaries can hide a stall spread across two samples.
export function slowestSecond(intervalsMs) {
  const time = [0]
  for (const ms of intervalsMs) time.push(time.at(-1) + Math.round(ms * 1000))
  let low = Infinity
  for (let i = 0, j = 0; time[i] + 1_000_000 <= time.at(-1); i++) {
    while (time[j + 1] <= time[i] + 1_000_000) j++
    low = Math.min(low, j - i)
  }
  return Number.isFinite(low) ? low : null
}

export function frameStats(intervals) {
  if (!intervals.length || !intervals.every((ms) => Number.isFinite(ms) && ms > 0))
    throw new Error('Expected positive frame intervals')
  const sorted = [...intervals].sort((a, b) => a - b)
  const percentile = (p) => sorted[Math.ceil(sorted.length * p) - 1]
  return {
    fps: +((intervals.length * 1000) / intervals.reduce((a, b) => a + b, 0)).toFixed(3),
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    worstMs: sorted.at(-1),
    over50: intervals.filter((t) => t > 50).length,
    over100: intervals.filter((t) => t > 100).length,
  }
}
