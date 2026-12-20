// Node 24. The historical comparison is intentionally pinned to 962e07f.
// Print one SVG per hall. --json returns campus projections for every level.
import { strict as assert } from 'node:assert'
import { buildings } from '../src/campus.ts'
import { fronts, stairSection } from '../src/entryGrade.ts'
import { floorHeight } from '../src/floorLevels.ts'
import { program } from '../src/interiorProgram.ts'
import { elevation } from '../src/world.ts'
import county from '../study/data/buildings.json' with { type: 'json' }

const [, , code, flag] = process.argv
assert(
  ['SYM', 'TYD'].includes(code) && (!flag || flag === '--json'),
  'node scripts/hall-study.mjs SYM|TYD [--json]',
)
const sym = code === 'SYM'
const building = buildings.find((b) => b.code === code)
const [site, ...rest] = fronts.filter((f) => f.code === code)
assert(site && !rest.length && site.style !== 'glass', 'Revisit the single entrance projection')
const { s, c, back, upper } = stairSection(site, elevation)
const sill = back + 0.485
const round = (n) => Number(n.toFixed(3))
const world = (x, z) => [site.x - s * x + c * (sill + z), site.z - c * x - s * (sill + z)].map(round)
const id = sym ? 29052 : 29047
const { xy } = county.find((p) => p.id === id)
assert.equal(xy.length, 1)
const outline = xy[0].map(([e, n]) => {
  const x = e - site.x,
    z = -n - site.z
  return [-s * x - c * z, c * x - s * z - sill].map(round)
})
function signed(x, z) {
  let inside = false,
    distance = Infinity
  for (let i = 1; i < outline.length; i++) {
    const [a, b] = outline[i - 1],
      [c, d] = outline[i]
    if (z > b !== z > d && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
    const u = c - a,
      v = d - b,
      length = u * u + v * v
    const t = length ? Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / length)) : 0
    distance = Math.min(distance, Math.hypot(x - a - u * t, z - b - v * t))
  }
  return round(inside ? -distance : distance)
}
const point = (f) => program(building, f).mapped
const byFloor = {}
for (const floor of building.floors) {
  const {
    core: [stair, car, z],
    bridge,
    wings,
    suites,
    classrooms,
  } = point(floor)
  const corner = (x, z) => world(x, z - bridge)
  const rect = ([x1, z1, x2, z2]) => [corner(x1, z1), corner(x2, z1), corner(x2, z2), corner(x1, z2)]
  const rooms = Object.fromEntries(
    [...suites, ...classrooms].map((r) => {
      const w = (r.rotate ? r.d : r.w) / 2,
        d = (r.rotate ? r.w : r.d) / 2
      const local = [
        [r.x - w, r.z - d],
        [r.x + w, r.z - d],
        [r.x + w, r.z + d],
        [r.x - w, r.z + d],
      ]
      return [
        r.number,
        {
          center: corner(r.x, r.z),
          corners: local.map(([x, z]) => corner(x, z)),
          cornerDistances: local.map(([x, z]) => signed(x, z - bridge)),
        },
      ]
    }),
  )
  byFloor[floor] = {
    y: round(upper + floorHeight(building, floor)),
    stairs: corner(stair, z),
    lift: corner(car, z),
    wings: wings.map(rect),
    oldWings: original(floor).map(([a, b, c, d]) => rect([a, b + bridge, c, d + bridge])),
    rooms,
  }
}
if (flag) {
  console.log(
    JSON.stringify(
      {
        code,
        polygon: id,
        units: 'm',
        axes: 'east, south',
        datum: 'NAVD88 metres minus 30',
        entryFloor: building.entryFloor,
        sill: world(0, 0),
        jambs: [world(-0.951, 0), world(0.951, 0)],
        byFloor,
      },
      null,
      2,
    ),
  )
  process.exit(0)
}

// Only the old plate outlines are reproduced. The comparison uses the same
// doorway frame for old and current contours, including Tydings level 5.
function original(f) {
  if (sym)
    return [
      [-38, -50, -23, 0],
      [23, -50, 39.8, 0],
      [-23, -20, 23, 0],
    ]
  if (f === '4') return [[-34, -29.75, 34, 0]]
  if (f === '5')
    return [
      [-31, -21.4, 31, -1.8],
      [-6.4, -1.8, 6.4, 0],
    ]
  return [
    [-34, -46, -13, 0],
    [-13, -29.75, 13, 0],
    [13, -46, 34, 0],
  ]
}
// Trace only exposed edges of the union, without a seam at a shared wall.
function trace(rects) {
  const xs = [...new Set(rects.flatMap(([x, , u]) => [x, u]))].sort((a, b) => a - b)
  const zs = [...new Set(rects.flatMap(([, z, , v]) => [z, v]))].sort((a, b) => a - b)
  const inside = (x, z) => rects.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)
  let d = ''
  for (const x of xs)
    for (let i = 1; i < zs.length; i++) {
      const m = (zs[i - 1] + zs[i]) / 2
      if (inside(x - 0.001, m) !== inside(x + 0.001, m)) d += 'M' + x + ',' + zs[i - 1] + 'V' + zs[i]
    }
  for (const z of zs)
    for (let i = 1; i < xs.length; i++) {
      const m = (xs[i - 1] + xs[i]) / 2
      if (inside(m, z - 0.001) !== inside(m, z + 0.001)) d += 'M' + xs[i - 1] + ',' + z + 'H' + xs[i]
    }
  return d
}
const width = 1180,
  rows = Math.ceil(building.floors.length / 2),
  h = sym ? 590 : 435
const height = 130 + h * rows + 66
const text = (x, y, content, size = 15, color = '#27394a', weight = 400) =>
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
  content +
  '</text>'
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
  width +
  ' ' +
  height +
  '" width="' +
  width +
  '" height="' +
  height +
  '" font-family="Arial,sans-serif" role="img"><title>' +
  building.name +
  ' interior alignment with county outline ' +
  id +
  '</title><rect width="100%" height="100%" fill="#f6f7f8"/>'
svg += text(32, 42, building.name + '   /   Interior alignment', 27, '#1b2e40', 700)
svg += text(
  32,
  72,
  'Facing inward from the Mall. ' +
    (sym ? 'North' : 'South') +
    ' is up. The same ground outline appears on every floor. Dots mark the two modeled jambs.',
)
for (const [x, label, color] of [
  [32, 'County 2023', '#985510'],
  [201, 'Original 962e07f', '#a62b3b'],
  [405, 'Revised', '#006c73'],
  [547, 'Rooms', '#60768d'],
  [680, 'Stairs and lift', '#6941a5'],
  [860, 'Check corner', '#3b4850'],
]) {
  svg +=
    '<path stroke="' +
    color +
    '" stroke-width="3" d="M' +
    x +
    ',104h24"' +
    (x === 201 ? ' stroke-dasharray="5 3"' : '') +
    '/>'
  svg += text(x + 31, 109, label, 15, color, 600)
}
for (const [i, f] of building.floors.entries()) {
  const x = 24 + 570 * (i % 2),
    y = 130 + h * Math.floor(i / 2)
  const {
    core: [stairs, lift, z],
    bridge,
    wings,
    suites,
    classrooms,
  } = point(f)
  svg += '<rect x="' + x + '" y="' + y + '" width="560" height="' + (h - 12) + '" rx="8" fill="white"/>'
  svg +=
    text(x + 16, y + 28, 'Level ' + f, 18, '#213343', 700) +
    text(x + 356, y + 28, 'Floor datum ' + byFloor[f].y.toFixed(2) + ' m', 14)
  svg +=
    '<g transform="translate(' +
    (x + 278) +
    ' ' +
    (y + (sym ? 531 : 322)) +
    ') scale(' +
    (sym ? 6 : 5.7) +
    ')">'
  const rects = wings.map(([a, p, c, q]) => [a, round(p - bridge), c, round(q - bridge)])
  svg += '<path d="M' + outline.join('L') + 'Z" fill="#fff3db" stroke="#985510" stroke-width=".38"/>'
  for (const r of [...suites, ...classrooms]) {
    const w = r.rotate ? r.d : r.w,
      d = r.rotate ? r.w : r.d
    svg +=
      '<rect x="' +
      round(r.x - w / 2) +
      '" y="' +
      round(r.z - d / 2 - bridge) +
      '" width="' +
      round(w) +
      '" height="' +
      round(d) +
      '" fill="#dbe5ee" fill-opacity=".75" stroke="#60768d" stroke-width=".15"><title>' +
      r.number +
      '</title></rect>'
    if (r.number === '0200' || r.number === '0130' || r.number === '1132')
      svg += text(r.x - 3, r.z - bridge + 0.4, r.number, 1.7, '#152d44', 700)
  }
  svg +=
    '<path d="' +
    trace(original(f)) +
    '" stroke="#a62b3b" stroke-width=".28" fill="none" stroke-dasharray=".9 .65"/>'
  svg += '<path d="' + trace(rects) + '" stroke="#006c73" stroke-width=".38" fill="none"/>'
  for (const a of [stairs, lift])
    svg += '<circle cx="' + a + '" cy="' + round(z - bridge) + '" r=".55" fill="#6941a5"/>'
  const [u, v] = outline[sym ? 49 : 12]
  svg += '<path d="M' + u + ',' + v + 'm-1,-1l2,2m-2,0l2,-2" stroke="#3b4850" stroke-width=".45"/>'
  for (const a of [-0.951, 0.951]) svg += '<circle cx="' + a + '" cy="0" r=".43" fill="#192636"/>'
  svg +=
    '</g><path d="M' +
    (x + 20) +
    ',' +
    (y + h - 35) +
    'h' +
    (sym ? 60 : 57) +
    '" stroke="#27394a" stroke-width="2"/>'
  svg += text(x + 88, y + h - 30, '10 m', 13)
}
svg += text(
  28,
  height - 38,
  'Prince George’s County Planning Department  ·  Building 2023  ·  CC BY 4.0  ·  County ring transformed into the simulator doorway frame.',
  14,
)
svg += text(
  28,
  height - 16,
  'The corner cross is a check on orientation. For room corner residuals, run with --json. See hall-alignment.md for sources, errors and limits.',
  14,
)
console.log(svg + '</svg>')
