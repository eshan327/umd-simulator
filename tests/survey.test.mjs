import test from 'node:test'
import assert from 'node:assert/strict'
import { buildings } from '../src/campus.ts'
import { shellBuilding } from '../src/facades.ts'
import { program } from '../src/interiorProgram.ts'
import { huddleRooms } from '../src/huddle.ts'
import { campusBounds, northLimit } from '../src/world.ts'
import { surveyViews } from '../scripts/survey-views.mjs'

test('shared county meshes and the separate ESJ addition have the right host', () => {
  for (const [id, north, south] of [
    [458085, 'KEY', 'TLF'],
    [458086, 'WDS', 'SKN'],
    [458092, 'ESJ', 'ESJ'],
    [458093, 'ESJ', 'ESJ'],
  ]) {
    assert.equal(shellBuilding(id, 80), north)
    assert.equal(shellBuilding(id, 145), south)
  }
})

test('camera coverage includes both sides of the door and every modeled room', () => {
  const views = surveyViews()
  const { west, east, south } = campusBounds
  for (const [name, { x, z, link }] of Object.entries(views)) {
    assert(x >= west && x <= east && z >= northLimit(x) && z <= south, name)
    assert(link.slice('#view=v2,'.length).split(',').slice(0, 7).map(Number).every(Number.isFinite), name)
  }
  for (const b of buildings) {
    assert(views['front-' + b.code])
    if (b.code === 'SSU') {
      // Only the two Campus Drive approaches are on the playable pilot.
      for (const name of ['approach-SSU-G', 'approach-SSU-1', 'return-SSU-main', 'return-SSU-southeast'])
        assert(views[name], name)
    } else for (const side of ['west', 'east', 'north', 'south']) assert(views['side-' + b.code + '-' + side])
    for (const floor of b.floors) {
      const { mapped, slots, halls, frame } = program(b, floor)
      const check = (name) => {
        const view = views[name]
        assert(view?.link.endsWith(',' + b.code + ',' + floor), name)
        return view
      }
      const landing = check('landing-' + b.code + '-' + floor)
      if (b.code === 'SSU') {
        check('lift-SSU-' + floor)
        check('stairs-SSU-' + floor)
        check(floor === 'G' ? 'food-court-SSU' : 'gallery-1220-SSU')
        if (floor === 'G')
          for (const name of ['book-center', 'book-center-reverse', 'east-concourse', 'shops'])
            check(name + '-SSU')
      }
      assert(Math.abs(landing.z - frame.spawn.z) < 1e-5)
      for (const r of mapped.suites) check('suite-' + b.code + '-' + r.number)
      for (const h of [halls?.west, halls?.east, halls?.hub]) if (h) check('room-' + b.code + '-' + h.number)
      for (const slot of slots) {
        if (slot?.teaching) check('room-' + b.code + '-' + slot.teaching.number)
        else if (slot?.title === 'Huddle rooms') for (const r of huddleRooms) check('huddle-' + r.number)
        else if (slot?.style === 'seminar') check('stop-' + b.code + '-' + slot.title.split(' ')[0])
      }
    }
  }
})
