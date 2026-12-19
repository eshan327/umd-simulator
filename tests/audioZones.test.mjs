import assert from 'node:assert/strict'
import test from 'node:test'
import { acoustics, footing } from '../src/audioZones.ts'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'

test('numbered facilities use their room type and floor finish', (t) => {
  let suites = 0,
    classrooms = 0,
    halls = 0
  for (const building of buildings)
    for (const floor of building.floors) {
      const room = { building, floor, bridge: 6 }
      const layout = program(building, floor)
      for (const { title, use } of layout.mapped.suites) {
        const zone = acoustics(room, title)
        if (use.startsWith('030')) assert.deepEqual(zone, { response: 'washroom', surface: 'tile' }, title)
        if (/^(31|41|42|43)/.test(use))
          assert.deepEqual(zone, { response: 'study', surface: 'carpet' }, title)
        assert.equal(zone.response === 'lecture', use === '110C', title)
        suites++
      }
      for (const slot of layout.slots)
        if (slot?.teaching) {
          const zone = acoustics(room, slot.title)
          assert.equal(zone.response, 'room')
          if (building.code === 'ESJ') assert.equal(zone.surface, 'carpet')
          classrooms++
        }
      for (const hall of Object.values(layout.halls ?? {}))
        if (hall?.number) {
          const zone = acoustics(room, hall.number)
          assert.equal(zone.response, 'lecture')
          assert.equal(zone.surface, hall.seats === 'mobile' ? 'tile' : 'carpet')
          halls++
        }
    }
  assert.ok(suites > 500 && classrooms > 50 && halls > 10)
  t.diagnostic(`Scanned ${suites} suites, ${classrooms} classrooms and ${halls} halls`)
})

test('mats only damp footsteps on the real entrance level, between the threshold and the inner edge', () => {
  const building = buildings.find((b) => b.code === 'ESJ')
  for (const floor of building.floors) {
    const room = { building, floor, bridge: 8 }
    const tile = acoustics(room, 'Entrance gallery')
    const expected = ['G', '1', 'Loft'].includes(floor) ? 'carpet' : 'tile'
    assert.equal(footing(room, 1.37, 6.19, tile), expected, floor)
    assert.equal(footing(room, 0, 8.1, tile), 'tile')
    assert.equal(footing(room, 0, 6.0, tile), 'tile')
    assert.equal(footing(room, 1.6, 7.5, tile), 'tile')
  }
})
