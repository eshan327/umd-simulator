// Run from the reviewed repo root with Node 24. Print an SVG for visual inspection.
// Illustrative 2D alignment experiment. Uses the original Mall entrance convention.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const src = (name) => import(pathToFileURL(resolve('src', name + '.ts')).href)
const { program } = await src('interiorProgram')
const { fronts, stairSection } = await src('entryGrade')
const { buildings } = await src('campus')
const b = buildings.find((b) => b.code === 'SYM')
const site = fronts.find((v) => v.code === b.code)
const { s, c, back } = stairSection(site, () => 0)
const outline = JSON.parse(readFileSync('study/data/buildings.json', 'utf8')).find(
  (a) => a.id === 29052,
)
assert.equal(outline.xy.length, 1)
const shape = outline.xy[0].map(([e, n]) => {
  const x = e - site.x,
    z = -n - site.z
  return [-s * x - c * z, c * x - s * z - back - 0.485]
})
const levels = b.floors.map((f) => program(b, f).mapped)
const points = levels.flatMap((f) => [...f.suites, ...f.classrooms].map((r) => [r.x, r.z - f.bridge]))
const wings = levels[0].wings.map(([x1, z1, x2, z2]) => [
  x1,
  z1 - levels[0].bridge,
  x2,
  z2 - levels[0].bridge,
])
for (const f of levels) {
  assert.deepEqual(f.wings, levels[0].wings, 'Separate per-floor diagrams required')
  assert.equal(f.bridge, levels[0].bridge)
}
function center(pts) {
  return [0, 1].map((i) => {
    const values = pts.map((p) => p[i])
    return (Math.min(...values) + Math.max(...values)) / 2
  })
}
const [ix, iz] = center(
  wings.flatMap(([l, t, r, d]) => [
    [l, t],
    [r, d],
  ]),
)
const [tx, tz] = center(shape)
function candidate([x, z]) {
  return [tx + z - iz, tz - x + ix]
}
function inside([x, z]) {
  let yes = false
  for (let j = 0; j + 1 < shape.length; j++) {
    const [a, h] = shape[j],
      [u, v] = shape[j + 1]
    if (h > z !== v > z && x < a + ((z - h) * (u - a)) / (v - h)) yes = !yes
  }
  return yes
}
const count = (t) => points.map(t).filter((p) => !inside(p)).length
const current = (p) => p
const door = candidate([0, 0]),
  shift = Math.hypot(...door)
const num = (x) => x.toFixed(1)
console.error({
  tested: points.length,
  current: count(current),
  candidate: count(candidate),
  entryShiftMeters: shift,
})
const title = (x, y, txt, size = 18, color = '#21333b', weight = 400) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" fill="' +
  color +
  '" font-size="' +
  size +
  '" font-weight="' +
  weight +
  '">' +
  txt +
  '</text>'
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 850" width="1100" height="850" font-family="Arial, sans-serif" role="img"><title>Symons Hall, floor alignment experiment</title><rect width="100%" height="100%" fill="#f8f7f3"/>'
svg += title(42, 42, 'UMD SIMULATOR     /     SYMONS HALL     /     FOUR FLOORS', 15, '#405761', 700)
svg += title(40, 92, 'A better footprint can still put the door on the wrong wall', 34, '#182c34', 600)
svg += title(
  42,
  126,
  'Both views show every modeled classroom and suite center in the same entrance-based coordinate frame.',
  18,
)
svg +=
  '<rect x="42" y="150" width="22" height="16" fill="#a2d6d5"/>' +
  title(74, 164, 'County outline, 2023', 16)
svg +=
  '<rect x="302" y="150" width="22" height="16" fill="none" stroke="#21333b" stroke-width="2"/>' +
  title(334, 164, 'Modeled wings', 16)
svg += '<circle cx="530" cy="158" r="6" fill="#b83616"/>' + title(545, 164, 'Center outside', 16)
svg += '<circle cx="736" cy="158" r="6" fill="#142735"/>' + title(751, 164, 'Center inside', 16)
svg += '<path d="M911,150l-8,16h16z" fill="#3051ce"/>' + title(929, 164, 'Exterior door', 16)
for (const [i, t] of [current, candidate].entries()) {
  const mid = 286 + i * 526,
    scale = 5.35
  const pos = ([x, z]) => [mid + scale * x, 692 + scale * z]
  const path = (pts) => pts.map((p) => pos(p).map(num).join(',')).join(' ')
  svg +=
    '<rect x="' + (mid - 244) + '" y="190" width="488" height="547" fill="white" stroke="#ccd4d2"/>'
  svg += title(mid - 223, 222, i ? 'Quarter turn + recenter' : 'Current placement', 21, '#172f37', 700)
  svg += title(
    mid - 223,
    247,
    count(t) + ' of ' + points.length + ' centers outside the outline',
    16,
    '#56646a',
  )
  svg += '<polygon fill="#a2d6d5" points="' + path(shape) + '"/>'
  for (const [a, h, u, v] of wings)
    svg +=
      '<polygon fill="#1f4250" fill-opacity=".05" stroke="#152c39" stroke-width="2.3" points="' +
      path(
        [
          [a, h],
          [a, v],
          [u, v],
          [u, h],
        ].map(t),
      ) +
      '"/>'
  for (const p of points.map(t)) {
    const [x, y] = pos(p)
    svg +=
      '<circle cx="' +
      num(x) +
      '" cy="' +
      num(y) +
      '" r="4.5" stroke="white" stroke-width="1" fill="' +
      (inside(p) ? '#142735' : '#b83616') +
      '"/>'
  }
  svg += '<path d="M' + mid + ',692l-9,17h18z" fill="#3051ce"/>'
  if (i) {
    const [x, y] = pos(door)
    svg +=
      '<path d="M' +
      mid +
      ',692 L' +
      x +
      ',' +
      y +
      '" stroke="#3051ce" stroke-width="2" stroke-dasharray="6 4"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="7" fill="#fff" stroke="#3051ce" stroke-width="3"/>'
    svg +=
      title(x + 13, y + 5, 'Moved door', 15, '#223fa9', 700) +
      title(mid + 60, 625, num(shift) + ' m', 17, '#223fa9', 700)
  }
  svg +=
    '<path d="M' +
    (mid - 220) +
    ',707v6h53.5v-6" stroke="#50616a" fill="none" stroke-width="2"/>' +
    title(mid - 155, 717, '10 m', 14)
}
svg += title(
  42,
  774,
  'The trial moves the interior entrance ' +
    num(shift) +
    ' m from the exterior door. Check the floor plan and anchors before editing.',
  18,
  '#21333b',
  600,
)
svg += title(
  42,
  804,
  'Illustrative trial only. Rooms may overlap in projection. The outline cannot establish real wall or room locations.',
  16,
)
svg += title(
  42,
  830,
  'Source  ·  Prince George’s County Planning Department, Building 2023, polygon 29052, transformed (CC BY 4.0). Model 962e07f.',
  14,
  '#445c63',
)
console.log(svg + '</svg>')
