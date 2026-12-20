import test from 'node:test'
import assert from 'node:assert/strict'
import { neighbor } from '../src/neighbor.ts'

test('turns, repeated requests and stale loads cannot duplicate a district', async () => {
  const calls = [],
    mounted = [],
    disposed = []
  const cell = neighbor(
    () => new Promise((resolve) => calls.push(resolve)),
    (m) => {
      mounted.push(m)
      return () => disposed.push(m)
    },
    assert.fail,
  )
  cell.update(0, 0, -79, 0, -8, false)
  assert.equal(calls.length, 1)
  const old = cell.ensure()
  assert.equal(old, cell.ensure())
  cell.clear()
  const next = cell.ensure()
  calls[0](1)
  assert.equal(await old, false)
  assert.deepEqual(mounted, [])
  calls[1](2)
  assert.equal(await next, true)
  for (let i = 1; i <= 20; i++) cell.update(i * 10, -190, i % 2 ? -160 : 76, 0, 0, false)
  assert.equal(cell.ready, true)
  assert.equal(calls.length, 2)
  cell.update(230, 40, 50, 0, 0, true)
  cell.update(261, 40, 50, 0, 0, false)
  cell.clear()
  assert.deepEqual(mounted, [2])
  assert.deepEqual(disposed, [2])
  assert.equal(cell.ready, false)
})
test('failed imports leave the previous state intact, then permit a retry', async () => {
  let failures = 0,
    attempts = 0
  const cell = neighbor(
    async () => {
      if (!attempts++) throw Error('offline')
      return 1
    },
    () => () => {},
    () => failures++,
  )
  cell.update(50, -150, -120, 0, 0, false)
  assert.equal(await cell.ensure(), false)
  assert.equal(cell.ready, false)
  cell.update(51, -150, -120, 0, 0, false)
  assert.equal(attempts, 1)
  assert.equal(failures, 1)
  assert.equal(await cell.ensure(), true)
  assert.equal(cell.ready, true)
})
