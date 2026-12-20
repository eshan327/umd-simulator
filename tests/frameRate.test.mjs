import test from 'node:test'
import assert from 'node:assert/strict'
import { slowestSecond, frameStats } from './frameRate.mjs'

test('one-second lows catch stalls across sampling boundaries', () => {
  assert.equal(slowestSecond([999]), null)
  assert.equal(slowestSecond(Array(40).fill(25)), 40)
  assert.equal(slowestSecond([1001, 10]), 0)
  const half = Array(25).fill(20)
  assert.equal(slowestSecond([...half, 500, 500, ...half]), 2)
  assert.equal(slowestSecond([...half, 500, 501, ...half]), 1)
})

test('frame summaries use elapsed time, nearest ranks and strict stall thresholds', () => {
  const sample = [150, ...Array(97).fill(10), 50, 100]
  assert.deepEqual(frameStats(sample), {
    fps: 78.74,
    p50Ms: 10,
    p95Ms: 10,
    p99Ms: 100,
    worstMs: 150,
    over50: 2,
    over100: 1,
  })
  assert.equal(sample[0], 150)
  assert.throws(() => frameStats([]))
  assert.throws(() => frameStats([1, -10]))
})
