// Duplicate the first sample after each loop, so fractional atlas lookups
// interpolate across its seam without ever touching another clip.
export const steps = 28,
  idles = 20,
  lowering = 9,
  study = 40
export const idleStart = steps + 1
export const lowerStart = idleStart + idles + 1
export const studyStart = lowerStart + lowering
export const frameCount = studyStart + study + 1
export const studyPeriod = 12

export function cycle(time: number, period: number, frames: number) {
  const phase = time / period
  return (phase - Math.floor(phase)) * frames
}

// A repeatable tempo and phase for each person, independent of visibility,
// distance, the number of students in view, or which scene owns the mesh.
export function bodyTime(seconds: number, id: number) {
  return seconds * (0.87 + ((id * 23) % 29) * 0.009) + id * 5.412
}
