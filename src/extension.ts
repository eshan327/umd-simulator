import extents from './extents.json' with { type: 'json' }
import grade from '../study/data/grade.json' with { type: 'json' }
import deltas from './outerGrade.json' with { type: 'json' }
export { default as extraPaving } from './outerPaving.json' with { type: 'json' }

// Same origin and 1 m centres as the Mall study. World z points south.
export const { west, east, north, south } = extents.terrain
const [coreWest, southN, coreEast, northN] = grade.bounds
const coreNorth = -northN,
  coreSouth = -southN,
  coreWidth = coreEast - coreWest + 1
export const width = east - west,
  depth = south - north
export const columns = width + 1
export const heights = new Float32Array(columns * (depth + 1))

// USGS 209NE03 + 209NE04. The collar is stored separately as centimetre
// differences within each scanline. Never replace the study's measured core.
function unpack(rows: number[][], x: number, z: number, delta = true) {
  let index = (z - north) * columns + x - west
  for (const row of rows) {
    let cm = 0
    for (let i = 0; i < row.length; i++) {
      cm = delta ? cm + row[i] : row[i]
      heights[index + i] = cm * 0.01
    }
    index += columns
  }
}
unpack(grade.rowsNorthToSouthCm, coreWest, coreNorth, false)
unpack(deltas[0], west, north)
unpack(deltas[1], west, coreNorth)
unpack(deltas[2], coreEast + 1, coreNorth)
unpack(deltas[3], west, coreSouth + 1)

export function outsideElevation(x: number, z: number, edgeHeight: number) {
  if (x >= coreWest && x <= coreEast && z >= coreNorth && z <= coreSouth) return edgeHeight
  const a = Math.max(0, Math.min(width, x - west))
  const b = Math.max(0, Math.min(depth, z - north))
  const col = Math.min(width - 1, Math.floor(a)),
    row = Math.min(depth - 1, Math.floor(b))
  const i = row * columns + col,
    u = a - col,
    v = b - row
  return (
    (heights[i] * (1 - u) + heights[i + 1] * u) * (1 - v) +
    (heights[i + columns] * (1 - u) + heights[i + columns + 1] * u) * v
  )
}

// Join the old triangulation at its original retained vertices only. The two
// side strips span the whole map, the end strips fit between them. The outer
// rim is also returned to the distant scenery for a continuous seam.
export function extendTerrain(
  samples: number[],
  vertex: (x: number, z: number) => number,
  indices: number[],
) {
  const rim: [number, number][] = []
  const retained = new Set(samples)
  function strip(start: number, end: number, left: number, right: number, side: boolean, join: number) {
    let last: number[] = [],
      offset = 0
    for (let row = start; row <= end; row++) {
      const run: number[] = []
      const at = (c: number) =>
        side ? (c - north) * columns + row - west : (row - north) * columns + c - west
      if (row === join) {
        for (let c = left; c <= right; c++) {
          const id = side
            ? (c - coreNorth) * coreWidth + row - coreWest
            : (row - coreNorth) * coreWidth + c - coreWest
          if ((side && (c < coreNorth || c > coreSouth)) || retained.has(id)) run.push(c)
        }
      } else {
        // Approximate gentle grades with long spans. Keep small curbs, ramps
        // and retaining edges sharp even on winding road approaches.
        run.push(left)
        for (let a = left; a < right;) {
          let b = Math.min(right, a + 5)
          const lo = heights[at(a)]
          while (b > a + 1) {
            const step = (heights[at(b)] - lo) / (b - a)
            let valid = true
            for (let k = a + 1; k < b; k++) {
              if (Math.abs(heights[at(k)] - lo - step * (k - a)) > 0.035) {
                valid = false
                break
              }
            }
            if (valid) break
            b--
          }
          run.push(b)
          a = b
        }
      }
      let first = 0
      for (let i = 0; i < run.length; i++) {
        const x = side ? row : run[i],
          z = side ? run[i] : row
        if (
          x === west ||
          x === east ||
          (!side && (z === north || z === south)) ||
          (side && row !== join && (z === north || z === south))
        )
          rim.push([x, z])
        const id = vertex(x, z)
        if (i === 0) first = id
      }
      if (last.length) {
        let a = 0,
          b = 0
        while (a + 1 < last.length || b + 1 < run.length) {
          const prev = offset + a,
            next = first + b
          const up =
            b + 1 === run.length || (a + 1 < last.length && last[a + 1] - run[b] <= run[b + 1] - last[a])
          const third = up ? offset + ++a : first + ++b
          if (side) indices.push(next, prev, third)
          else indices.push(prev, next, third)
        }
      }
      last = run
      offset = first
    }
  }
  strip(north, coreNorth, coreWest, coreEast, false, coreNorth)
  strip(coreSouth, south, coreWest, coreEast, false, coreSouth)
  strip(west, coreWest, north, south, true, coreWest)
  strip(coreEast, east, north, south, true, coreEast)
  return rim
}
