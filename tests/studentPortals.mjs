import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('students advance across the edge of view and through the lobby threshold', async (t) => {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    plugins: [
      {
        name: 'student-test-page',
        configureServer(server) {
          server.middlewares.use('/test-campus', (_req, res) => {
            res.setHeader('Content-Type', 'text/html')
            res.end('<!doctype html><link rel="icon" href="data:,"><body></body>')
          })
        },
      },
    ],
  })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader', '--mute-audio'],
    })
    const page = await browser.newPage({ viewport: { width: 600, height: 380 } })
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('Unable to load')) errors.push(m.text().slice(0, 2400))
      else if (m.type() === 'log') t.diagnostic(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0] + 'test-campus')
    const stats = await page.evaluate(async () => {
      const { createStudents } = await import('/src/students.ts')
      const { createInterior } = await import('/src/interiors.ts')
      const { buildings } = await import('/src/campus.ts')
      const { climate } = await import('/src/environment.ts')
      const { roster, schoolDay } = await import('/src/studentLife.ts')
      const { walkNetwork } = await import('/src/studentPaths.ts')
      const T = await import('/node_modules/three/build/three.module.js')
      const scene = new T.Scene()
      const camera = new T.PerspectiveCamera(52, 1.6, 0.05, 650)
      const renderer = new T.WebGLRenderer({ stencil: true })
      renderer.setSize(600, 380)
      scene.add(new T.HemisphereLight(0xffffff, 0xaaaaaa, 1.6))
      const students = createStudents(scene, () => 0, undefined, renderer)
      const floor = (code, f) => {
        const b = buildings.find((b) => b.code === code)
        return Object.assign(createInterior(b, f ?? b.entryFloor), { building: b, floor: f ?? b.entryFloor })
      }
      const people = roster()
      const doors = buildings.map((b) => ({
        ...b,
        floor: b.entryFloor,
        x: b.x - Math.sin(b.yaw) * 2,
        z: b.z - Math.cos(b.yaw) * 2,
      }))
      schoolDay(
        buildings,
        undefined,
        walkNetwork(
          () => false,
          () => true,
        ),
        () => false,
        doors,
      )(people, climate.date, true)
      students.setDoors(doors)
      await students.ready
      function track(sc, id) {
        let seen = null
        sc.traverseVisible((o) => {
          if (o.userData.studentId === id) {
            const joints = Object.fromEntries(
              ['head', 'chest', 'hand_L', 'foot_R'].map((name) => [
                name,
                o.getObjectByName(name)?.getWorldPosition(new T.Vector3()).toArray(),
              ]),
            )
            seen = { ...joints, root: o.position.toArray(), yaw: o.rotation.y }
          }
          const a = o.geometry?.attributes
          if (a?.fibers) {
            for (let i = 0; i < o.count; i++)
              if (a.fibers.getW(i) === Number(id.slice(5))) {
                const m = new T.Matrix4()
                o.getMatrixAt(i, m)
                seen = { pose: a.clothing.getW(i), root: m.elements.slice(12, 15) }
              }
          }
        })
        return seen
      }
      const { portals } = await import('/src/portals.ts')
      const views = portals(renderer, [])
      const room = floor('TYD'),
        d = doors.find((d) => d.code === 'TYD')
      Object.assign(d, { halfWidth: 1.49, height: 2.86, y: 0 })
      const exits = people.flatMap((p) =>
        p.stops.filter((s) => s.course === 'GVPT170').map((s) => ({ person: p, to: s.to })),
      )
      const first = exits.sort((a, b) => a.to - b.to)[0]
      const id = first.person.id
      let before = 0,
        after = 0,
        minSpeed = Infinity,
        maxSpeed = 0,
        edge = 0,
        off = 0,
        maxFootStep = 0
      students.portals(room, undefined, d)
      camera.position.set(d.x, 1.62, d.z - 3.8)
      let prev
      for (let j = -33; j <= 27; j++) {
        climate.hour = (first.to + j / 30) / 3600
        camera.rotation.y = d.yaw + (j < -21 ? 1.62 : j < 0 ? 0.578 : -0.578)
        camera.updateMatrixWorld()
        const t = 3 + j / 30
        students.update(t, camera, (j + 33) % 3)
        scene.updateMatrixWorld()
        room.scene.updateMatrixWorld()
        if (j === -5 || j === 4)
          views.draw(scene, camera, camera, null, d, room, null, null, 0, null, null, t)
        const near = track(scene, id),
          inside = track(room.scene, id)
        if (!!near === !!inside) throw new Error('Expected one copy of ' + id + ' on frame ' + j)
        if (near) after++
        else before++
        // Tydings' entrance faces north. Put both skeletons into the
        // same coordinate frame for the threshold and edge-of-view test.
        const point = ([x, y, z]) =>
          new T.Vector3(...(near ? [x, y, z] : [d.x - x, y, d.z + room.bridge - z]))
        const rig = near ?? inside
        const root = point(rig.root)
        const foot = point(rig.foot_R)
        const projected = point(rig.head).project(camera)
        const side = Math.abs(projected.x)
        if (side >= 0.74 && side < 1) edge++
        if (side > 1 || Math.abs(projected.z) > 1) off++
        if (prev) {
          const speed = root.distanceTo(prev.root) * 30
          minSpeed = Math.min(minSpeed, speed)
          maxSpeed = Math.max(maxSpeed, speed)
          maxFootStep = Math.max(maxFootStep, foot.distanceTo(prev.foot))
        }
        prev = { root, foot }
      }
      // Holding campus time still must leave a breathing stance, never a
      // walking pose stuck on the same frame for the duration of a benchmark.
      let lastFoot,
        heldMotion = 0
      for (let j = 1; j <= 25; j++) {
        students.update(4 + j * 0.1, camera, 1)
        const rig = track(scene, id)
        const foot = new T.Vector3(...rig.foot_R)
        if (lastFoot) heldMotion += foot.distanceTo(lastFoot)
        lastFoot = foot
      }
      const library = floor('MCK')
      students.setInterior(library)
      students.portals(
        null,
        undefined,
        doors.find((d) => d.code === 'MCK'),
      )
      camera.position.set(2, 1.62, library.bridge - 3)
      const attendant = people.find((p) => p.desk === 'MCK').id
      let headMove = 0,
        handMove = 0,
        firstStill,
        staffWalk = 0,
        priorStation
      for (let i = 0; i < 530; i++) {
        climate.hour = 15.25 + i / 36000
        students.update(20 + i / 10, camera, 2)
        const p = track(library.scene, attendant)
        if (!p) throw new Error('Missing library attendant')
        const head = new T.Vector3(...p.head),
          hand = new T.Vector3(...p.hand_L)
        if (priorStation && Math.abs(p.root[0] - priorStation) > 0.01) staffWalk++
        priorStation = p.root[0]
        if (i <= 64) {
          head.sub(new T.Vector3(...p.root))
          hand.sub(new T.Vector3(...p.root))
          firstStill ??= { head, hand }
          headMove = Math.max(headMove, head.distanceTo(firstStill.head))
          handMove = Math.max(handMove, hand.distanceTo(firstStill.hand))
        }
      }
      const key = floor('KEY'),
        tlf = floor('TLF')
      students.setInterior(key)
      students.portals(null, undefined, null, tlf)
      camera.position.set(0, 1.65, -key.depth / 2 + 1)
      let previousPhase,
        advances = 0
      for (let i = 0; i < 10; i++) {
        climate.hour = 15.25 + i / 108000
        students.update(90 + i / 30, camera, 1)
        const clerk = people.find((p) => p.desk === 'TLF').id
        const phase = track(tlf.scene, clerk)?.pose
        if (i && phase !== previousPhase && Number.isFinite(phase)) advances++
        previousPhase = phase
      }
      const ground = floor('TYD', 'G')
      students.setInterior(room)
      students.portals(null, new T.Scene(), d, ground)
      camera.position.set(-room.aisle + 1.4, 1.6, room.zCore)
      climate.hour = 13.42
      students.update(100, camera, 2)
      const lecture = ground.seats.filter((s) => s.room === '0130' && s.occupied).length
      students.setInterior(ground)
      students.portals(null, undefined, d)
      students.update(100.033, camera, 2)
      const arrived = ground.seats.filter((s) => s.room === '0130' && s.occupied).length
      return {
        id,
        before,
        after,
        minSpeed,
        maxSpeed,
        maxFootStep,
        edge,
        off,
        heldMotion,
        headMove,
        handMove,
        staffWalk,
        advances,
        lecture,
        arrived,
        gl: renderer.getContext().getError(),
      }
    })
    t.diagnostic(JSON.stringify(stats))
    assert.deepEqual(errors, [])
    assert.equal(stats.gl, 0)
    assert.ok(stats.off > 0 && stats.edge > 12 && stats.before > 25 && stats.after > 25)
    assert.ok(stats.minSpeed > 0.5 && stats.maxSpeed < 2.5 && stats.maxFootStep < 0.22)
    assert.ok(stats.heldMotion > 0.001)
    assert.ok(stats.headMove > 0.036 && stats.handMove > 0.12 && stats.staffWalk > 6)
    assert.equal(stats.advances, 9)
    assert.ok(stats.lecture > 150)
    assert.equal(stats.arrived, stats.lecture)
  } finally {
    await browser?.close()
    await server.close()
  }
})
