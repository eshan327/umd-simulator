// McKeldin 4. Local +x north, +z towards the Mall. Simplified housing
// centers and selectable tops from the map collection study, in metres.
// Facing is inferred from the clear sides of paired banks. Do not extend
// this pattern east into the ramp. See docs/interior-model-search.md.
type FileCase = {
  x: number
  z: number
  width: number
  depth: number
  top: number
  face: 1 | -1
  drawers: number
  slots: number
}
function mainBank() {
  const cases: FileCase[] = []
  function row(x: number, face: 1 | -1, start: number, stacks: (number | [number, number])[], pitch = 1.35) {
    stacks.forEach((stack, i) => {
      const count = typeof stack === 'number' ? stack : stack[0]
      const slim = count === 0
      const top =
        typeof stack !== 'number'
          ? stack[1]
          : ({ 0: 1.11, 10: 0.92, 15: 1.32, 16: 1.76, 20: 1.72, 25: 2.01 } as Record<number, number>)[count]
      cases.push({
        x,
        z: start + pitch * i,
        face,
        top,
        drawers: count,
        slots: 0,
        width: slim ? 0.76 : 1.06,
        depth: pitch - 0.01,
      })
    })
  }
  row(4.05, -1, -16.77, [10, 10, 10, 10])
  row(5.12, 1, -16.77, [10, 10, 10, 10])
  row(7.62, -1, -16.74, [0, 0, 0, 0, 0, 0], 1.4)
  row(8.59, 1, -16.36, [[10, 0.81], 15])
  row(8.59, 1, -12.45, [15, 15, 15])
  row(11.26, -1, -16.51, [20, 20, [20, 1.61], [20, 1.61], 20, 20])
  row(12.33, 1, -15.17, [20, 20, 20, 20, 20])
  row(14.81, -1, -15.59, [20, 20, 25, 20, 20])
  row(15.88, 1, -16.44, [16, 20])
  row(15.88, 1, -12.9, [20, 20, 20])
  for (const [x, z, width, depth, top, slots] of [
    [18.49, -15.26, 1.03, 3.71, 1.02, 16],
    [18.48, -13.22, 0.9, 0.35, 1.25, 1],
    [18.26, -9.93, 1.01, 3.7, 1.02, 16],
  ])
    cases.push({ x, z, width, depth, top, slots, face: -1, drawers: 0 })
  return cases
}
export const mapFiles: readonly FileCase[] = mainBank()
