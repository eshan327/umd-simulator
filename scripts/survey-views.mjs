// Camera positions shared by Chrome captures, geometry checks and the local room audit.
import assert from 'node:assert/strict'
import { teachingFit, meetingFit } from '../src/teachingFit.ts'
import { huddlePlan } from '../src/huddle.ts'
import { campusBounds, clamp } from '../src/world.ts'
import { buildings } from '../src/campus.ts'
import { program, roomSpan } from '../src/interiorProgram.ts'
import { shellBuilding } from '../src/facades.ts'
import shells from '../study/data/shells.json' with { type: 'json' }

export function surveyViews({ bounds = true, suites = true, allRooms = true } = {}) {
  const views = {}
  function shot(name, x, z, yaw, pitch, height, fov, b, floor) {
    assert(!Object.hasOwn(views, name), 'Duplicate camera ' + name)
    const pose = [x, z, yaw, pitch, height, fov, 13.35, 'autumn', 'clear', 1, '2026-10-14']
    if (b) pose.push(b.code, floor)
    views[name] = { link: '#view=v2,' + pose.join(','), code: b?.code, floor, x, z }
  }
  for (const b of buildings) {
    const d =
      {
        MCK: 58,
        ADM: 48,
        TYD: 21,
        TLF: 18,
        SKN: 23,
        LEE: 23,
        MIT: 27,
        ESJ: 29,
        CHC: 27,
        HJP: 17,
        KEY: 19,
        MMH: 17,
        WDS: 19,
        SYM: 17,
      }[b.code] || 34
    shot(
      'front-' + b.code,
      b.x + Math.sin(b.yaw) * d,
      b.z + Math.cos(b.yaw) * d,
      b.yaw,
      Math.atan2(b.code === 'MCK' ? 11 : 6, d),
      2.2,
      61,
    )
  }
  // Additional obliques and overview transects can be toggled independently.
  if (bounds) {
    // Look down all four sides of the surveyed mass, including the shared
    // shells of Woods/Skinner and Key/Taliaferro. Aim within the camera area.
    for (const b of buildings) {
      const xs = [],
        zs = []
      for (const { id, xyz } of shells)
        for (let i = 0; i < xyz.length; i += 3) {
          const z = xyz[i + 2]
          if (shellBuilding(id, z) !== b.code) continue
          xs.push(xyz[i])
          zs.push(z)
        }
      assert(xs.length > 0)
      const midX = (Math.min(...xs) + Math.max(...xs)) / 2
      const midZ = (Math.min(...zs) + Math.max(...zs)) / 2
      for (const [side, dx, dz] of [
        ['east', 1, 0],
        ['north', 0, -1],
        ['west', -1, 0],
        ['south', 0, 1],
      ]) {
        const offset = 0.5 * (dx ? Math.max(...xs) - Math.min(...xs) : Math.max(...zs) - Math.min(...zs))
        const range = offset + 33
        const x = clamp(midX + dx * range - dz * 12, campusBounds.west + 2, campusBounds.east - 2)
        const z = clamp(midZ + dz * range + dx * 12, campusBounds.north + 2, campusBounds.south - 2)
        shot(
          'side-' + b.code + '-' + side,
          x,
          z,
          Math.atan2(x - midX, z - midZ),
          -Math.atan2(23, Math.hypot(x - midX, z - midZ)),
          32,
          71,
        )
      }
    }
    for (const z of [-165, -108, -42, 0, 41, 106, 168])
      for (let x = -282; x <= 284; x += 47)
        shot('site-' + z + '-' + x, x, z, Math.atan2(x, z), -0.595, 40, 75)
    for (const [id, x, z, yaw, pitch] of [
      ['upper', -23, 4.9, -1.54, -0.18],
      ['lower', 36, -6, 1.45, -0.147],
      ['sundial', -16.6, 1.55, 0.989, -0.131],
      ['steps', -170, 9.4, 1.56, 0.114],
      ['walk', -102, 32, -1.53, 0.028],
      ['east', 103, -21, -1.83, 0.04],
    ])
      shot('walk-' + id, x, z, yaw, pitch, 1.66, 58)
    shot('roof-ESJ', -5, -76, -0.68, -0.761, 62, 60)
    shot('roof-MCK', -202, 40, 0.837, -0.788, 76, 62)
  }
  for (const b of buildings)
    for (const floor of b.floors) {
      const { depth, halls, roomWidth, plan, frame } = program(b, floor)
      const { aisle, cross, flank, spawn } = frame
      if (suites) {
        for (const q of plan.suites) {
          const k = q.rotate ?? 0
          const small = Math.min(q.w, q.d) < 3.1
          const approach = q.d / 2 - (small ? 0.29 : 0.49)
          const x = q.x + Math.sign(q.x) * (aisle + flank) - k * approach
          const z = q.z + q.s * (cross - (k ? 0 : approach))
          const yaw = (q.s > 0 ? Math.PI : 0) - (k * Math.PI) / 2
          shot(
            'suite-' + b.code + '-' + q.number,
            x,
            z,
            yaw,
            small ? -0.31 : -0.15,
            1.59,
            small ? 83 : 70,
            b,
            floor,
          )
        }
      }
      if (allRooms)
        shot(
          'landing-' + b.code + '-' + floor,
          spawn.x,
          +spawn.z.toFixed(5),
          spawn.yaw,
          spawn.pitch,
          1.65,
          63,
          b,
          floor,
        )
      for (const [index, { j, s, k, hall, room: slot }] of plan.bays.entries()) {
        if (!slot || hall) continue
        const x = k * (aisle + flank + (j + 0.5) * roomWidth)
        const room = slot.teaching
        if (!room) {
          if (slot.title === 'Huddle rooms') {
            for (const { number, side, start, d } of huddlePlan(depth))
              shot(
                'huddle-' + number,
                x,
                -cross - start - d / 2,
                (-side * Math.PI) / 2,
                -0.214,
                1.63,
                68,
                b,
                floor,
              )
          } else {
            const extra = meetingFit(slot.title, roomWidth, depth)
            assert(extra, 'Missing meeting room fit for ' + slot.title)
            shot(
              'stop-' + b.code + '-' + slot.title.split(' · ')[0].replaceAll(' ', '-'),
              x + (k * extra.returnWidth) / 2,
              s * (cross + extra.inset + 0.53),
              s === 1 ? Math.PI : 0,
              -0.113,
              1.65,
              69,
              b,
              floor,
            )
          }
          if (allRooms)
            shot(
              'bay-' + b.code + '-' + floor + '-' + (index + 1),
              x,
              s * (cross + 0.51),
              s === 1 ? Math.PI : 0,
              -0.093,
              1.66,
              68,
              b,
              floor,
            )
          continue
        }
        const size = teachingFit(room, roomWidth, depth, b.code)
        shot(
          'room-' + b.code + '-' + room.number,
          x + k * (size.returnWidth / 2 + (size.across ? size.w / 2 - 0.58 : 0)),
          s * (cross + size.inset + (size.across ? size.d / 2 : 0.56)),
          size.across ? (k * Math.PI) / 2 : s === 1 ? Math.PI : 0,
          -0.105,
          1.66,
          61,
          b,
          floor,
        )
      }
      if (!halls) continue
      for (const [side, room] of [
        [-1, halls.west],
        [1, halls.east],
        [0, halls.hub],
      ]) {
        if (!room) continue
        const x = side * (aisle + flank + roomSpan(room, depth) / 2)
        shot(
          'room-' + b.code + '-' + room.number,
          x,
          (side ? 1 : -1) * (cross + 0.82),
          side ? Math.PI : 0,
          -0.115,
          1.68,
          65,
          b,
          floor,
        )
      }
    }
  for (const b of buildings) {
    const floor = b.entryFloor
    const { bridge } = program(b, floor).frame
    shot('lobby-' + b.code, 0, bridge - 2.66, 0, -0.045, 1.65, 63, b, floor)
    shot('hall-' + b.code, 4.8, 0, -Math.PI / 2, -0.042, 1.65, 63, b, floor)
  }
  return views
}
