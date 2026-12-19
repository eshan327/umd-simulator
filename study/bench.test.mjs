import test from 'node:test'
import assert from 'node:assert/strict'
import { FrameRun } from './bench.mjs'

test('zero or one callback has no observed frame rate or interval statistics', () => {
  const run = new FrameRun({ mode: 'walk', frames: -1 })
  for (let frames = 0; frames <= 1; frames++) {
    if (frames) run.frame(0, { cpuMs: 0 })
    const r = run.finish()
    assert.equal(r.mode, 'walk')
    assert.equal(r.frames, frames)
    assert.deepEqual([r.intervals, r.durationMs, r.over25, r.over50], [0, 0, 0, 0])
    for (const key of ['fps', 'p50Ms', 'p95Ms', 'p99Ms', 'worstMs']) assert.equal(r[key], null)
    assert.equal(r.cpuP95Ms, frames ? 0 : null)
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r)
  }
})

test('rate uses intervals, strict thresholds use unrounded frame times', () => {
  const run = new FrameRun()
  for (const t of [1000, 1025, 1075, 1125.0001, 1150.0002]) run.frame(t)
  const r = run.finish()
  assert.deepEqual([r.frames, r.intervals, r.durationMs, r.fps], [5, 4, 150, 26.667])
  assert.deepEqual([r.over25, r.over50], [3, 1])
})

test('nearest-rank percentiles include long stalls and separate CPU observations', () => {
  const run = new FrameRun()
  run.frame(0, { calls: 120 })
  let t = 0
  for (let i = 100; i > 0; i--) {
    t += i
    run.frame(t, { calls: i, triangles: 2 * i, cpuMs: i / 10 })
  }
  const r = run.finish()
  assert.deepEqual([r.p50Ms, r.p95Ms, r.p99Ms, r.worstMs], [50, 95, 99, 100])
  assert.deepEqual([r.callsMax, r.trianglesMax, r.cpuP95Ms], [120, 200, 9.5])
  assert.deepEqual(run.finish(), r)
})

test('bad timestamps and malformed counters cannot contaminate subsequent samples', () => {
  const run = new FrameRun()
  run.frame(10, { calls: 7, cpuMs: 2 })
  for (const t of [10, 8, NaN, Infinity, -1, '16']) run.frame(t, { calls: 99, cpuMs: 99 })
  run.frame(110, { calls: Infinity, triangles: NaN, cpuMs: -5 })
  const r = run.finish()
  assert.deepEqual([r.frames, r.rejected, r.worstMs, r.fps], [2, 6, 100, 10])
  assert.deepEqual([r.callsMax, r.trianglesMax, r.cpuP95Ms], [7, 0, 2])
})
