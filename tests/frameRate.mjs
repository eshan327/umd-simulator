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
