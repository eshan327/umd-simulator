import test from 'node:test'
import assert from 'node:assert/strict'
import { Adaptive, Walker, elevation, arrivals, areaName } from '../src/world.ts'

const open = () => false
const close = (actual, expected, tol = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tol, actual + ' differs from ' + expected)
const drive = (walker, forward, side, sprint, seconds) => {
  for (let i = 0; i < seconds * 60; i++) walker.step(forward, side, sprint, 1 / 60)
}
test('the apron drains are level across each end of the fountain', () => {
  for (const [x, z] of [
    [-0.53, -2.6],
    [74.11, -3.68],
  ]) {
    for (let i = -26; i <= 26; i++) close(elevation(x, z), elevation(x + i * 0.001447, z + i * 0.1))
  }
})
test('meters, grade, orientation and arrival names', () => {
  for (const p of arrivals) assert.equal(areaName(p.x, p.z), p.name)
  assert.ok(elevation(-195, 0.4) - elevation(155, -4) > 11)
  close(
    elevation(10.5, -30.5),
    (elevation(10, -30) + elevation(10, -31) + elevation(11, -30) + elevation(11, -31)) / 4,
  )
  assert.ok(Number.isFinite(elevation(310, 120)))
})
test('plaza names stay on the Mall, away from the side walks and lawns', () => {
  assert.equal(areaName(-151, 113), 'South walk')
  assert.equal(areaName(-198, -68), 'North walk')
  assert.equal(areaName(-22, -2), 'Sundial plaza')
  assert.equal(areaName(-22, 32), 'West lawn')
})
test('heading, diagonal normalization and walking speed', () => {
  for (const sprint of [false, true])
    for (const side of [0, 1]) {
      const w = new Walker(open, [])
      w.yaw = Math.PI / 2
      drive(w, 1, side, sprint, 2)
      assert.ok(w.x < 0)
      if (side) close(w.x, w.z)
      close(Math.hypot(w.vx, w.vz), sprint ? 4.5 : 1.45)
      drive(w, 0, 0, sprint, 1)
      close(Math.hypot(w.vx, w.vz), 0)
    }
})
test('a diagonal sprint slides along the wall and stays inside the map', () => {
  const w = new Walker((x, z, r) => x + r >= 3, [])
  drive(w, 1, 1, true, 4)
  assert.ok(w.x > 2.65 && w.x < 2.75 && w.z < -12)
  drive(w, 1, 0, true, 48)
  assert.ok(w.z <= -189.9 && w.z > -190)
})
const ride = (walker, seconds, { throttle = 1, brake = false, paved = true } = {}) => {
  for (let i = 0; i < seconds * 60; i++) walker.ride(throttle, brake, paved, 1 / 60)
}
test('scooter speed ramps up on pavement and eases down on grass while steering', () => {
  const w = new Walker(open, [])
  w.scooter = true
  ride(w, 1)
  assert.ok(-w.vz > 0 && -w.vz < 7)
  ride(w, 2)
  close(w.vz, -7)
  const z = w.z
  w.yaw = Math.PI / 2
  ride(w, 0.25, { paved: false })
  assert.ok(-w.vx > 3.3 && -w.vx < 7)
  ride(w, 1, { paved: false })
  close(w.vx, -3.3)
  close(w.z, z)
  assert.ok(w.x < 0)
})
test('both scooter brakes override acceleration and stop without reversing', () => {
  for (const control of [{ brake: true }, { throttle: -1 }]) {
    const w = new Walker(open, [])
    w.scooter = true
    ride(w, 3)
    ride(w, 0.5, { throttle: 0 })
    assert.ok(-w.vz > 5 && -w.vz < 7, 'released throttle should coast')
    const z = w.z
    ride(w, 1, control)
    assert.ok(w.z < z && z - w.z < 3, 'braking should shorten the stopping distance')
    close(w.vz, 0)
    const stopped = w.z
    ride(w, 0.5, control)
    close(w.z, stopped)
  }
})
test('a scooter at full speed stops the front wheel before a thin barrier', () => {
  const w = new Walker((x, z, r) => Math.abs(z + 18) <= r, [])
  w.scooter = true
  ride(w, 4)
  const clearance = w.z + 18 - 0.76
  assert.ok(clearance > 0.26 && clearance <= 0.26 + 7 / 60)
  close(w.vz, 0)
  w.yaw = Math.PI
  ride(w, 1)
  assert.ok(w.vz > 0, 'a rider should be able to steer away from the wall')
})
test('a valid fast travel destination dismounts and cancels scooter momentum', () => {
  const w = new Walker((x) => x > 200, [])
  w.scooter = true
  ride(w, 1)
  assert.equal(w.place({ ...arrivals[0], x: 205 }), false)
  assert.ok(w.scooter && w.vz < 0, 'a blocked destination leaves the current ride intact')
  assert.ok(w.place(arrivals[1]))
  assert.equal(w.scooter, false)
  assert.equal(w.x, arrivals[1].x)
  assert.equal(w.z, arrivals[1].z)
  assert.equal(Math.hypot(w.vx, w.vz), 0)
})
test('seating resists drift and blocked travel, standing preserves the view heading', () => {
  const seat = { x: 0, z: -1, y: 0.44, yaw: 0, standX: 0, standZ: 0 }
  const w = new Walker((x, z) => z < -0.8, [seat])
  assert.ok(w.toggleSeat())
  assert.equal(w.seat, seat)
  w.yaw = 1.12
  drive(w, 1, 0, true, 3)
  assert.equal(w.z, -1)
  assert.equal(w.place({ x: 0, z: -5, yaw: 1, pitch: 0 }), false)
  assert.equal(w.seat, seat)
  assert.ok(w.toggleSeat())
  assert.equal(w.z, 0)
  assert.equal(w.yaw, 1.12)
  assert.ok(w.toggleSeat())
  assert.ok(w.place(arrivals[1]))
  assert.equal(w.seat, null)
  assert.equal(w.nearby(), undefined)
})
test('retina headroom is earned, yielded before detail, and does not oscillate', () => {
  const q = new Adaptive()
  const seconds = (ms, n) => {
    for (let i = 0; i < Math.ceil(1000 / ms) * n; i++) q.sample(ms)
  }
  seconds(20, 8)
  assert.equal(q.retina, false)
  seconds(20, 1)
  assert.equal(q.retina, true)
  seconds(25, 5)
  assert.equal(q.retina, true)
  seconds(35, 1)
  assert.equal(q.retina, false)
  assert.equal(q.level, 2)
  seconds(17, 44)
  assert.equal(q.retina, false)
  seconds(17, 1)
  assert.equal(q.retina, true)
})

test('quality ignores isolated stalls and recovers more slowly than it degrades', () => {
  const q = new Adaptive()
  const tick = (ms, count) => {
    for (let i = 0; i < count; i++) q.sample(ms)
  }
  tick(500, 1)
  tick(25, 240)
  assert.equal(q.level, 2, 'hold full detail at a steady 40 fps')
  tick(30, 67)
  assert.equal(q.level, 2)
  tick(30, 1)
  assert.equal(q.level, 1)
  tick(40, 25)
  assert.equal(q.level, 0)
  tick(16, 63 * 12 - 1)
  assert.equal(q.level, 0)
  tick(16, 1)
  assert.equal(q.level, 1)
  q.auto = false
  tick(10, 3000)
  tick(40, 2000)
  assert.equal(q.level, 1)
  q.auto = true
  tick(16, 63 * 12)
  assert.equal(q.level, 2)
})
