// node --test tests/interiors.mjs. Build scenes in memory without opening the game or rendering frames.
import test from 'node:test'
import { measurePanes } from '../scripts/window-controls.mjs'
import { surveyViews } from '../scripts/survey-views.mjs'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright'

async function fixture() {
  const id = 'campus-interior-tests'
  const result = await build({
    configFile: false,
    root: fileURLToPath(new URL('..', import.meta.url)),
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: id,
        resolveId(key) {
          if (key === id) return key
        },
        load(key) {
          if (key === id)
            return "export {Raycaster, Vector3} from 'three';export {Walker} from '/src/world';export {core} from '/src/transit';export {createInterior} from '/src/interiors';export {program} from '/src/interiorProgram';export {buildings} from '/src/campus';"
        },
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'School', inlineDynamicImports: true },
      },
    },
  })
  return result.output.find((c) => c.isEntry).code
}

function verify({ code, views, level, audit }) {
  const glazing = []
  const { createInterior, program, buildings: roster, Raycaster, Vector3 } = window.School
  const buildings = roster.filter((b) => b.code === code)
  let floors = 0,
    windows = 0,
    transitions = 0,
    lanes = 0,
    seats = 0,
    visits = 0,
    halls = 0,
    chairs = 0,
    connectors = 0
  const failures = []
  for (const b of buildings)
    for (const floor of b.floors) {
      if (level && level !== floor) continue
      floors++
      const id = b.code + ' ' + floor
      const model = createInterior(b, floor)
      const { spawn, blocked } = model
      if (audit) {
        const ends = model.windows.filter((q) => Math.abs(Math.sin(q.yaw)) > 0.99)
        const positions = ends.flatMap((q) => {
          const x = q.x + 1.45 * Math.sin(q.yaw)
          return blocked(x, q.z, 0.26) ? [] : [[+x.toFixed(2), +q.z.toFixed(2)]]
        })
        glazing.push({ floor, origin: [model.originX, model.originZ], panes: model.windows, positions })
      }
      function check(ok, reason) {
        if (!ok) failures.push(id + ' ' + reason)
      }
      for (const [name, { x, z }] of views[floor] ?? [])
        check(!blocked(x, z, 0.26), 'camera obstructed ' + name)
      check(!blocked(spawn.x, spawn.z, 0.26), 'spawn obstructed')
      // Verify actual transparent geometry, not only front-end portal coordinates.
      // Cast between the glazing bars. Check the adjacent wall on either side of
      // every landing window and each additional room window.
      model.scene.updateMatrixWorld(true)
      const pane = model.scene.children.find((o) => o.material?.name === 'Indoor window glass')
      check(
        pane?.material.transparent && !pane.material.depthWrite && pane.material.opacity < 0.2,
        'opaque glass',
      )
      check(
        model.windows.length > 0 && pane?.geometry.index.count === model.windows.length * 6,
        'missing pane geometry',
      )
      const solids = model.scene.children.filter(
        (o) => o.isMesh && !o.isInstancedMesh && !o.material.transparent,
      )
      const entry =
        floor === b.entryFloor || id === 'ESJ G' || id === 'ESJ Loft' || id === 'MCK 2' || id === 'SSU G'
      let frontWindows = 0
      for (const q of model.windows) {
        windows++
        const c = Math.cos(q.yaw),
          s = Math.sin(q.yaw)
        const landing = Math.abs(q.x) < model.aisle - 0.01 && Math.abs(q.z - model.bridge) < 1e-4 && c < -0.99
        if (landing) frontWindows++
        check(
          q.height > 0.79 && q.width > 0.63 && q.y - q.height / 2 > 0.5 && q.y + q.height / 2 < model.ceiling,
          'bad aperture dimensions',
        )
        if (floor === 'B') check(q.y - q.height / 2 >= 2.4, 'low basement sill')
        const u = q.width * 0.153
        const normal = new Vector3(s, 0, c)
        const eyes = new Vector3(q.x + c * u, q.y - 0.217 * q.height, q.z - s * u).addScaledVector(
          normal,
          0.121,
        )
        const ray = new Raycaster(eyes, normal.negate(), 0.0001, 0.246)
        const hits = pane ? ray.intersectObject(pane, false) : []
        check(
          hits.length === 1 && Math.abs(hits[0].distance - 0.121) < 1e-4,
          'uncovered glass ' + JSON.stringify(q),
        )
        check(
          ray.intersectObjects(solids, false).length === 0,
          'solid wall covers glazing ' + JSON.stringify(q),
        )
      }
      check(entry ? frontWindows === 0 : frontWindows > 0, 'wrong window/door at the landing')
      if (!entry)
        check(
          model.windows.some((q) => Math.abs(q.x) < 1e-4 && Math.abs(q.z - model.bridge) < 1e-4),
          'blank center of landing',
        )
      // Finer sampling in ESJ resolves the gaps between round tables. Each cell uses the player’s collision radius.
      const subdivisions = id === 'ESJ 1' ? 8 : 5
      const center = subdivisions * Math.ceil(Math.max(40, model.width / 2 + 2, model.depth / 2 + 6)),
        width = 2 * center + 1,
        mid = width * center + center
      const visited = new Uint8Array(width * width)
      const queue = new Int32Array(visited.length)
      let head = 0,
        tail = 0
      const origin = mid + Math.round(spawn.z * subdivisions) * width + Math.round(spawn.x * subdivisions)
      queue[tail++] = origin
      visited[origin] = 1
      const zones = new Set()
      while (head < tail) {
        const node = queue[head++]
        const x = ((node % width) - center) / subdivisions,
          z = (Math.floor(node / width) - center) / subdivisions
        check(Number.isFinite(model.surface(x, z)), 'invalid elevation')
        zones.add(model.zone(x, z))
        for (const diff of [-1, 1, -width, width]) {
          const next = node + diff
          if (visited[next]) continue
          const u = ((next % width) - center) / subdivisions,
            v = (Math.floor(next / width) - center) / subdivisions
          if (blocked(u, v, 0.26)) {
            visited[next] = 2
            continue
          }
          visited[next] = 1
          queue[tail++] = next
        }
      }
      const reachable = (x, z) => {
        if (blocked(x, z, 0.26)) return false
        const target = mid + Math.round(x * subdivisions) + width * Math.round(z * subdivisions)
        for (const i of [0, -1, 1, -width, width]) if (visited[target + i] === 1) return true
        return false
      }
      const expected = floor === 'Loft' ? ['exit'] : ['stairs', 'lift', 'exit']
      for (const kind of expected) {
        const t = model.transitions.find((p) => p.kind === kind)
        check(t && reachable(t.x, t.z), 'unreachable ' + kind)
        transitions++
      }
      if (b.code === 'TYD' || b.code === 'SYM') {
        const sign = b.code === 'TYD' ? -1 : 1
        const { stairX, liftX, zCore } = model
        check(model.coreSign === sign, 'reversed landing')
        check(model.zone(stairX + sign, zCore) === 'Stair landing', 'stair label')
        check(model.zone(liftX - sign, zCore) === 'Elevator lobby', 'lift label')
        check(!blocked(stairX - sign * 0.5, zCore, 0.26), 'blocked stair entrance')
        check(blocked(liftX + sign * 0.5, zCore, 0.26), 'unprotected closed car')
        const shaft = window.School.core({ ...model, building: b, floor })
        const car = shaft.lift.children.find((o) => o.isGroup)
        // Local -Z points into each enclosure. +X in the stair is the ascending flight.
        const upper = shaft.shell.localToWorld(new Vector3(0.7, 0, -1))
        const inside = car.localToWorld(new Vector3(0, 0, -1))
        check(Math.abs(upper.x - (stairX - sign)) < 1e-5, 'stair faces hall')
        check(Math.abs(upper.z - (zCore - 0.7 * sign)) < 1e-5, 'wrong side of flight')
        check(Math.abs(inside.x - (liftX + sign)) < 1e-5, 'car faces hall')
        check(
          shaft.shell.matrixWorld.determinant() > 0 && car.matrixWorld.determinant() > 0,
          'mirrored signs',
        )
        shaft.dispose()
      }
      const exits =
        b.code !== 'ESJ'
          ? []
          : floor === 'G'
            ? ['ESJ-G-hornbake', 'ESJ-G-southwest']
            : floor === '1'
              ? ['ESJ-1-patterson', 'ESJ-1-lobby']
              : []
      for (const id of exits) {
        const t = model.transitions.find((p) => p.kind === 'exit' && p.doorId === id)
        check(t && reachable(t.x, t.z), 'unreachable ' + id)
        transitions++
      }
      check(model.transitions.length === expected.length + exits.length, 'unexpected additional transitions')
      if (id === 'MCK 4') {
        for (const u of [6.43, 9.92, 13.56, 17.08]) {
          check(reachable(u, -12), 'unreachable map aisle ' + u)
          for (let v = -18.6; v <= -7.4; v += 0.1)
            check(!blocked(u, v, 0.26), 'obstructed map aisle ' + u + ', ' + v.toFixed(1))
        }
      }
      if (b.code === 'SSU') {
        const names = floor === 'G' ? ['Food Court'] : ['1220 · Stamp Gallery', 'Information Desk']
        for (const label of names) {
          const marker = model.markers.find((item) => item.label === label)
          check(zones.has(label) && marker && reachable(marker.x, marker.z), 'unreachable pin ' + label)
        }
        // Walk actual capsule-width routes. The step-free path never
        // enters the stair enclosure. Verify the landing approach separately.
        const x = model.stairX - 2.6,
          z = model.zCore
        check(blocked(x, z - 17, 0.26) === (floor === '1'), 'open court / upper rail')
        const lobby = [x + 4.8, z + 6.6]
        const lift = model.liftX - 1.2
        const steps = z + (floor === 'G' ? -0.65 : 0.65)
        const paths = {
          entry: [[0, model.bridge - 0.57], [0, z + 6.6], lobby],
          elevator: [lobby, [lift, z + 6.6], [lift, z]],
          stair: [lobby, [lobby[0], steps], [model.stairX + 0.45, steps]],
          destination:
            floor === 'G'
              ? [lobby, [lobby[0], z - 2.55], [x, z - 2.55], [x, z - 26]]
              : [
                  lobby,
                  [lobby[0], z + 2.8],
                  [x + 6.12, z + 2.8],
                  [x + 6.12, z - 17.7],
                  [x + 11.87, z - 17.7],
                  [x + 11.87, z - 33.5],
                ],
        }
        for (const [label, points] of Object.entries(paths)) {
          for (let i = 1; i < points.length; i++) {
            const [ax, az] = points[i - 1],
              [bx, bz] = points[i]
            const n = Math.ceil(Math.hypot(ax - bx, az - bz) / 0.04)
            for (let j = 0; j <= n; j++) {
              const u = ax + ((bx - ax) * j) / n,
                v = az + ((bz - az) * j) / n
              if (blocked(u, v, 0.26) || Math.abs(model.surface(u, v)) > 0.02) {
                check(false, label + ' blocked at ' + u + ', ' + v)
                break
              }
            }
          }
        }
      }
      check(model.seats.length > 0, 'no seats')
      let unreachable = 0
      for (const seat of model.seats) {
        // In a folding-seat row there is less than one grid cell to spare.
        // Start on an aisle reachable by the flood fill and sweep the full capsule
        // across every centimetre of the actual approach instead of snapping the row.
        if (seat.approach) {
          const path = seat.approach
          const start = path[0],
            end = path.at(-1)
          check(end.x === seat.standX && end.z === seat.standZ, 'approach ends outside seat')
          if (!reachable(start.x, start.z)) unreachable++
          for (let k = 1; k < path.length; k++) {
            const a = path[k - 1],
              b = path[k],
              n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 100)
            for (let step = 0; step <= n; step++) {
              const t = step / n
              if (blocked(a.x + t * (b.x - a.x), a.z + t * (b.z - a.z), 0.26)) {
                check(false, 'blocked approach to ' + [seat.room, seat.row, seat.bank, seat.seat].join('/'))
                break
              }
            }
          }
        } else if (!reachable(seat.standX, seat.standZ)) {
          check(
            false,
            model.zone(seat.x, seat.z) +
              ' seat ' +
              [seat.x, seat.z, seat.standX, seat.standZ].map((v) => v.toFixed(2)).join('/') +
              (blocked(seat.standX, seat.standZ, 0.26) ? ' blocked' : ' no approach'),
          )
          unreachable++
        }
        seats++
      }
      check(!unreachable, unreachable + ' unreachable seats')
      const known =
        id === 'ESJ 1'
          ? { 1204: 150, 1206: 153, 1208: 153, 1210: 153, 1212: 317, 1230: 169, 1232: 164 }
          : id === 'CHC 2'
            ? { '2113 · Conference room': 647 }
            : id === 'TLF 2'
              ? { 2100: 529 }
              : {}
      for (const [name, area] of Object.entries(known)) {
        const q = model.markers.find((item) => item.label === name)
        check(q && Math.abs(q.w * q.d - area * 0.09290304) < 0.01, 'room area ' + name)
      }
      const layout = program(b, floor)
      if (id === 'ESJ 1')
        for (const number of ['1204', '1206', '1208', '1210', '1212', '1230', '1232']) {
          check(zones.has(number), 'unreachable huddle room ' + number)
          check(
            model.seats.filter((q) => model.zone(q.x, q.z) === number).length ===
              (number === '1212' ? 10 : 6),
            'huddle seats ' + number,
          )
        }
      if (floor === '1' && ['KEY', 'TLF'].includes(b.code)) {
        const z = -model.depth / 2 + 0.95
        check(reachable(0, z), 'unreachable connecting door')
        check(model.zone(0, z).startsWith('Connector to '), 'missing connecting hall label')
        connectors++
      }
      const instances = model.scene.children.filter((item) => item.isInstancedMesh)
      for (const hall of Object.values(layout.halls ?? {}).filter((h) => h?.number)) {
        const geometry = instances.find((g) => g.name.startsWith(b.code + ' ' + hall.number + ' '))
        check(geometry?.count === hall.capacity, 'seat count for ' + hall.number)
        const label = b.code === 'TYD' ? 'Lecture hall' : hall.number
        const room = model.markers.find((item) => item.label.startsWith(label))
        check(!!room, 'no room marker for ' + hall.number)
        if (!room) continue
        if (hall.inventoryFt2 !== null)
          check(
            Math.abs(room.w * room.d - hall.inventoryFt2 * 0.09290304) < 0.01,
            hall.number + ' inventory area',
          )
        const aisleSeats = model.seats.filter((q) => model.zone(q.x, q.z).startsWith(label))
        if (b.code === 'ESJ' && hall.number === '1202')
          check(aisleSeats.length === 132, '1202 missing chairs')
        if (b.code === 'TYD') {
          // Walk from the aisle to the interior of every half-bank and back.
          // Check the same coordinate conversion and collision radius as the game.
          const walker = new window.School.Walker(model.blocked, model.seats)
          walker.slideRow = model.slideRow
          const yaw = layout.mapped.classrooms.find((r) => r.number === hall.number).s === 1 ? Math.PI : 0
          const deepest = new Map()
          for (const q of aisleSeats) {
            const id = q.row + '/' + q.bank + '/' + q.aisleEnd
            if (!deepest.has(id) || q.aisleIndex > deepest.get(id).aisleIndex) deepest.set(id, q)
          }
          check(deepest.size === 18 * 3 * 2, 'incomplete ends of rows')
          for (const [id, q] of deepest) {
            const a = q.approach[0]
            check(walker.place({ ...a, yaw, pitch: 0 }), 'row start ' + id)
            function reach(x, z, side) {
              let steps = 0
              while (Math.abs(walker.x - x) > 0.027 && steps++ < 240) {
                const tick = walker.step(0, side, false, 1 / 60)
                if (tick > 1.45 / 60 + 0.00001 || model.blocked(walker.x, walker.z, 0.26)) return false
              }
              return Math.hypot(walker.x - x, walker.z - z) < 0.05
            }
            check(reach(q.standX, q.standZ, q.aisleEnd), 'walking into ' + id)
            check(walker.yaw === yaw, 'walking changed camera yaw')
            check(walker.toggleSeat() && walker.seat === q && q.occupied, 'sitting in ' + id)
            check(walker.toggleSeat() && !q.occupied, 'standing from ' + id)
            check(reach(a.x, a.z, -q.aisleEnd), 'walking out of ' + id)
          }
          check(
            aisleSeats.length === 502 && aisleSeats.every((q) => q.approach?.length >= 2),
            'missing 0130 seat',
          )
          check(
            new Set(aisleSeats.map((q) => [q.row, q.bank, q.seat].join('/'))).size === 502,
            'duplicate 0130 seat',
          )
          check(
            aisleSeats.some((q) => q.bank === 2 && q.aisleIndex >= 6 && Math.abs(q.x - room.x) < 0.3),
            'missing center bank',
          )
        }
        check(aisleSeats.length > 0, 'missing playable seats for ' + hall.number)
        for (const q of aisleSeats)
          check(
            Math.abs(q.y - model.surface(q.x, q.z) - 0.511) < 0.019,
            'seat height mismatch ' + hall.number,
          )
        const classroom = layout.mapped.classrooms.find((r) => r.number === hall.number)
        const direction = classroom.s,
          depth = classroom.transverse ? room.w : room.d
        const at = (along, lateral = 0) =>
          classroom.transverse ? [room.x + along, room.z - lateral] : [room.x + lateral, room.z + along]
        const back = at(-direction * (depth / 2 - 0.96)),
          front = at(direction * (depth / 2 - 4.86))
        const drop = model.surface(...back) - model.surface(...front)
        check(
          hall.profile === 'flat' ? Math.abs(drop) < 0.02 : drop > 1,
          'room profile mismatch ' + hall.number,
        )
        check(reachable(...back), 'blocked rear door in ' + hall.number)
        if (hall.seats !== 'mobile')
          check(
            reachable(...at(direction * (depth / 2 - 1.42), 1.062)),
            'unreachable stage in ' + hall.number,
          )
        halls++
        chairs += geometry?.count ?? 0
      }
      if (id === 'TYD G') {
        const n = model.seats.filter((q) => model.zone(q.x, q.z) === '0102').length
        check(n === 32, 'expected 32 seats in 0102, found ' + n)
      }
      for (const room of layout.rooms) {
        check(zones.has(room.title), 'unreachable ' + room.title)
        const suite = layout.mapped.suites.find((a) => a.title === room.title)
        if (suite) {
          const q = model.markers.filter((a) => a.label === room.title)
          check(
            q.length === 1 && Math.abs(q[0].w * q[0].d - suite.ft * 0.09290304) < 0.01,
            'room footprint ' + room.title,
          )
        }
        if (room.teaching) {
          const { number, capacity, inventoryFt2 } = room.teaching
          const footprint = model.markers.find((v) => v.label === number)
          check(
            Math.abs(footprint.w * footprint.d - inventoryFt2 * 0.09290304) < 0.01,
            'area mismatch ' + number,
          )
          const geometry = instances.find((g) => g.name === b.code + ' ' + number + ' · seating')
          check(geometry?.count === capacity, 'chair count ' + number)
          const targets = model.seats.filter((q) => model.zone(q.x, q.z) === number)
          check(targets.length > 0, 'no usable seats in ' + number)
          check(
            targets.every((q) => Math.abs(q.y - model.surface(q.x, q.z) - 0.5) < 0.045),
            'chair height ' + number,
          )
          chairs += geometry?.count ?? 0
          halls++
        }
        visits++
      }
      // Probe long, straight portions of the central and side corridors.
      // On mapped floors the flood fill above follows the actual turns.
      const { bridge, halfWidth: W, halfDepth: D } = layout.frame
      const spans = [
        [0, bridge - 0.849, 0, 1.822],
        [-W + 1.091, 1.427, W - 1.091, 1.427],
        [W - 1.131, -1.783, -W + 1.131, -1.783],
        [-3.663, -D + 3.51, -3.663, 1.097],
        [3.663, -D + 3.51, 3.663, 1.097],
      ]
      const clear = ([x, z, u, v], radius, step) => {
        const n = Math.ceil(Math.hypot(u - x, v - z) / step)
        for (let i = 0; i <= n; i++)
          if (blocked(x + ((u - x) * i) / n, z + ((v - z) * i) / n, radius)) return false
        return true
      }
      const corridors = spans.filter((p) => clear(p, 0.311, 0.25))
      for (const span of corridors) {
        lanes++
        check(Math.hypot(span[0] - span[2], span[1] - span[3]) >= 3, 'short corridor')
        check(clear(span, 0.26, 0.06), 'corridor collision')
      }
      model.dispose()
    }
  return {
    buildings: buildings.length,
    floors,
    transitions,
    windows,
    lanes,
    seats,
    visits,
    halls,
    chairs,
    connectors,
    glazing,
    failures,
  }
}
test('All indoor destinations and transitions are reachable', async (t) => {
  const bundle = await fixture()
  const launch = () =>
    chromium.launch({
      headless: true,
      channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
      args: ['--disable-gpu'],
    })
  let browser = await launch()
  try {
    const newPage = async () => {
      const p = await browser.newPage({ viewport: { width: 1, height: 1 } })
      await p.addScriptTag({ content: bundle })
      return p
    }
    let page = await newPage()
    const summary = {},
      failures = []
    const shots = Object.entries(surveyViews({ bounds: false }))
    const focus = process.env.BUILDINGS?.split(',')
    const level = process.env.LEVEL
    for (const code of await page.evaluate(() => window.School.buildings.map((b) => b.code))) {
      if (focus && !focus.includes(code)) continue
      // The large collections floors retain GPU and canvas allocations in
      // Chromium for several GC cycles. Bound each batch on smaller machines.
      if (summary.buildings && summary.buildings % 3 === 0) {
        await browser.close()
        browser = await launch()
      }
      if (summary.floors) page = await newPage()
      const views = Object.groupBy(
        shots.filter(([, v]) => v.code === code),
        ([, v]) => v.floor,
      )
      const {
        failures: errors,
        glazing,
        ...stats
      } = await page.evaluate(verify, { code, views, level, audit: !!process.env.WINDOWS })
      for (const { floor, origin, panes, positions } of glazing) {
        const row = measurePanes(code, floor, origin, panes)
        if (row) t.diagnostic(JSON.stringify(row))
        if (process.env.WINDOWS === 'poses')
          t.diagnostic(code + '-' + floor + ' ' + JSON.stringify(positions))
      }
      await page.close()
      failures.push(...errors)
      for (const [k, v] of Object.entries(stats)) summary[k] = (summary[k] ?? 0) + v
    }
    t.diagnostic(JSON.stringify(summary))
    if (!summary.floors) throw new Error('No matching floors')
    if (!focus && !level && (summary.halls !== 92 || summary.chairs !== 5570))
      throw new Error('incomplete classroom coverage')
    if (failures.length) throw new Error(failures.join('\n'))
  } finally {
    await browser.close()
  }
})
