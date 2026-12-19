// node --test tests/interiors.mjs. Build scenes in memory without opening the game or rendering frames.
import test from 'node:test'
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
            return "export {createInterior} from '/src/interiors';export {program} from '/src/interiorProgram';export {buildings} from '/src/campus';export {climate} from '/src/environment';"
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

function verify() {
  const { createInterior, program, buildings } = window.School
  let floors = 0,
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
      floors++
      const id = b.code + ' ' + floor
      const model = createInterior(b, floor)
      const { spawn, blocked } = model
      function check(ok, reason) {
        if (!ok) failures.push(id + ' ' + reason)
      }
      check(!blocked(spawn.x, spawn.z, 0.26), 'spawn obstructed')
      // Flood fill at a third of a metre. Each cell uses the same radius as a walking student.
      const width = 241,
        center = 120,
        mid = width * center + center
      const visited = new Uint8Array(width * width)
      const queue = new Int32Array(visited.length)
      let head = 0,
        tail = 0
      const origin = mid + Math.round(spawn.z * 3) * width + Math.round(spawn.x * 3)
      queue[tail++] = origin
      visited[origin] = 1
      const zones = new Set()
      while (head < tail) {
        const node = queue[head++]
        const x = ((node % width) - center) / 3,
          z = (Math.floor(node / width) - center) / 3
        check(Number.isFinite(model.surface(x, z)), 'invalid elevation')
        zones.add(model.zone(x, z))
        for (const diff of [-1, 1, -width, width]) {
          const next = node + diff
          if (visited[next]) continue
          const u = ((next % width) - center) / 3,
            v = (Math.floor(next / width) - center) / 3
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
        const target = mid + Math.round(x * 3) + width * Math.round(z * 3)
        for (const i of [0, -1, 1, -width, width]) if (visited[target + i] === 1) return true
        return false
      }
      const expected = floor === 'Loft' ? ['exit'] : ['stairs', 'lift', 'exit']
      for (const kind of expected) {
        const t = model.transitions.find((p) => p.kind === kind)
        check(t && reachable(t.x, t.z), 'unreachable ' + kind)
        transitions++
      }
      check(model.transitions.length === expected.length, 'unexpected additional transitions')
      check(model.seats.length > 0, 'no seats')
      let unreachable = 0
      for (const seat of model.seats) {
        if (!reachable(seat.standX, seat.standZ)) unreachable++
        seats++
      }
      check(!unreachable, unreachable + ' unreachable seats')
      const layout = program(b, floor)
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
        const aisleSeats = model.seats.filter((q) => model.zone(q.x, q.z).startsWith(label))
        check(aisleSeats.length > 0, 'missing playable seats for ' + hall.number)
        for (const q of aisleSeats)
          check(
            Math.abs(q.y - model.surface(q.x, q.z) - 0.511) < 0.019,
            'seat height mismatch ' + hall.number,
          )
        const direction = Math.sign(room.z),
          back = room.z - direction * (room.d / 2 - 0.96),
          front = room.z + direction * (room.d / 2 - 4.86)
        const drop = model.surface(room.x, back) - model.surface(room.x, front)
        check(
          hall.profile === 'flat' ? Math.abs(drop) < 0.02 : drop > 1,
          'room profile mismatch ' + hall.number,
        )
        check(reachable(room.x, back), 'blocked rear door in ' + hall.number)
        if (hall.seats !== 'mobile')
          check(
            reachable(room.x + 1.062, room.z + direction * (room.d / 2 - 1.42)),
            'unreachable stage in ' + hall.number,
          )
        halls++
        chairs += geometry?.count ?? 0
      }
      if (id === 'TYD G') {
        const { climate } = window.School
        const testTimes = [
          ['2026-10-14', 12, 59, ''],
          ['2026-10-14', 13, 0, 'GVPT170'],
          ['2026-10-14', 13, 49, 'GVPT170'],
          ['2026-10-14', 13, 50, ''],
          ['2026-10-15', 10, 30, 'ECON200'],
          ['2026-10-15', 10, 45, ''],
          ['2026-10-15', 11, 0, 'ECON200'],
          ['2026-10-13', 11, 0, ''],
        ]
        const saved = { ...climate }
        for (const [date, hour, minute, subject] of testTimes) {
          climate.date = date
          climate.hour = hour + minute / 60
          model.update(0)
          const lectern = model.scene.userData.lecterns?.[0]
          check(lectern?.course === subject, 'lecture on ' + date + ' at ' + hour + ':' + minute)
          check(Math.abs(model.surface(lectern.x, lectern.z) - lectern.y) < 0.005, 'lectern floor')
        }
        Object.assign(climate, saved)
        const n = model.seats.filter((q) => model.zone(q.x, q.z) === '0102').length
        check(n === 32, 'expected 32 seats in 0102, found ' + n)
        chairs += n
        halls++
      }
      for (const room of layout.rooms.slice(0, 4 * layout.columns)) {
        check(zones.has(room.title), 'unreachable ' + room.title)
        visits++
      }
      check(model.lanes.length >= 1, 'no pedestrian lanes')
      for (const path of model.lanes) {
        lanes++
        for (let i = 1; i < path.length; i++) {
          const p = path[i - 1],
            q = path[i],
            dx = q.x - p.x,
            dz = q.z - p.z
          const len = Math.hypot(dx, dz)
          check(len >= 3, 'short lane')
          for (let s = 0; s < len; s += 0.06) {
            if (blocked(p.x + (dx * s) / len, p.z + (dz * s) / len, 0.26)) {
              check(false, 'pedestrian collision')
              break
            }
          }
        }
      }
      model.dispose()
    }
  return {
    buildings: buildings.length,
    floors,
    transitions,
    lanes,
    seats,
    visits,
    halls,
    chairs,
    connectors,
    failures,
  }
}
test('All indoor destinations and transitions are reachable', async (t) => {
  const bundle = await fixture()
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--disable-gpu'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1, height: 1 } })
    await page.addScriptTag({ content: bundle })
    const { failures, ...summary } = await page.evaluate(verify)
    t.diagnostic(JSON.stringify(summary))
    if (failures.length) throw new Error(failures.join('\n'))
  } finally {
    await browser.close()
  }
})
