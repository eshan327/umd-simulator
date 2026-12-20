// Usage: node scripts/frame-report.mjs test-results/<revision>/bench{1,2,3}
// Summarize raw runs, never combine frame intervals from unlike settings.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { slowestSecond, frameStats } from '../tests/frameRate.mjs'
import assert from 'node:assert/strict'

const dirs = process.argv.slice(2)
assert(dirs.length, 'Provide one or more bench result directories')
const groups = new Map()
const runs = []
for (const dir of dirs) {
  for (const file of readdirSync(dir).filter((f) => /-(walk|seat|auto|autoseat)\.json$/.test(f))) {
    const path = join(dir, file)
    const r = JSON.parse(readFileSync(path, 'utf8'))
    const { device, browserVersion, viewport, dpr, mode, auto, width, height, pixels, water, shadows, fov } =
      r
    const type = { device, browserVersion, viewport, dpr, mode, auto, fov }
    if (!auto) Object.assign(type, { width, height, pixels, water, shadows })
    const k = JSON.stringify(type)
    const stats = {
      readyMs: r.readyMs,
      ...frameStats(r.intervalsMs),
      slowestSecond: slowestSecond(r.intervalsMs),
    }
    const group = groups.get(k) ?? []
    group.push(stats)
    groups.set(k, group)
    runs.push({ path, ...type, width, height, phases: r.phases, ...stats })
  }
}
assert(runs.length, 'No benchmark JSON in the given directories')
const median = (rows, key) => {
  const values = rows.map((r) => r[key]).sort((a, b) => a - b)
  const i = values.length >> 1
  return values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2
}
const summary = Array.from(groups, ([key, rows]) => ({
  ...JSON.parse(key),
  repeats: rows.length,
  median: Object.fromEntries(Object.keys(rows[0]).map((k) => [k, median(rows, k)])),
}))
console.log(JSON.stringify({ runs, summary }, null, 2))
