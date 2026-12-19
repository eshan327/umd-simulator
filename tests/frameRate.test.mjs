import test from 'node:test'
import assert from 'node:assert/strict'
import { slowestSecond } from './frameRate.mjs'

test('one-second lows catch stalls across sampling boundaries', () => {
  assert.equal(slowestSecond([999]), null)
  assert.equal(slowestSecond(Array(40).fill(25)), 40)
  assert.equal(slowestSecond([1001, 10]), 0)
  const half = Array(25).fill(20)
  assert.equal(slowestSecond([...half, 500, 500, ...half]), 2)
  assert.equal(slowestSecond([...half, 500, 501, ...half]), 1)
})
