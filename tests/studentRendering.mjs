// Run independently of the full walking benchmark, with the real shader
// programs and assets. Exercise both the animated rigs and instanced poses.
import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('the Tydings crowd renders with the same roster at all detail levels', async (t) => {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    plugins: [
      {
        name: 'empty-test-page',
        configureServer(server) {
          server.middlewares.use('/test-classroom', (_req, res) => {
            res.setHeader('Content-Type', 'text/html')
            res.end('<!doctype html><link rel="icon" href="data:,"><body style="margin:0"></body>')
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
      args: ['--enable-unsafe-swiftshader', '--mute-audio'],
    })
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('Unable to load'))
        errors.push(m.text().slice(0, 2400))
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0] + 'test-classroom')
    const stats = await page.evaluate(async () => {
      const { createStudents } = await import('/src/students.ts')
      const { createInterior } = await import('/src/interiors.ts')
      const { buildings } = await import('/src/campus.ts')
      const { climate } = await import('/src/environment.ts')
      const { Scene, PerspectiveCamera, WebGLRenderer, ACESFilmicToneMapping } =
        await import('/node_modules/three/build/three.module.js')
      const scene = new Scene(),
        camera = new PerspectiveCamera(52, 1.6, 0.05, 200)
      const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      renderer.toneMapping = ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      renderer.setSize(960, 600)
      document.body.appendChild(renderer.domElement)
      const b = buildings.find((b) => b.code === 'TYD')
      const room = Object.assign(createInterior(b, 'G'), { building: b, floor: 'G' })
      const students = createStudents(scene, () => 0, undefined, renderer)
      await students.ready
      students.setInterior(room)
      climate.hour = 13.34
      climate.date = '2026-10-14'
      camera.position.set(-17.976, 1.72, 3.84)
      camera.lookAt(-17.976, -0.9, 21)
      const count = []
      const frames = []
      let closeBy
      // Allow near-rig promotion to settle so each atlas slot corresponds
      // to the same person across the four one-frame animation samples.
      for (let i = 0; i < 16; i++) students.update(2 + (i - 16) / 60, camera, 2)
      for (const q of [2, 0, 1, 2]) {
        const seconds = 2 + count.length / 60
        students.update(seconds, camera, q)
        room.update(seconds, camera)
        renderer.render(room.scene, camera)
        count.push(room.seats.filter((s) => s.room === '0130' && s.occupied).length)
        const poses = []
        const heads = new Map()
        room.scene.traverseVisible((object) => {
          const cloth = object.geometry?.attributes?.clothing
          if (cloth) {
            for (let i = 0; i < object.count; i++) poses.push(cloth.getW(i))
          }
          if (object.userData.studentId) {
            heads.set(
              object.userData.studentId,
              object.getObjectByName('head').matrixWorld.elements.slice(),
            )
          }
        })
        if (!closeBy) closeBy = heads
        frames.push({
          poses,
          movingHeads: [...closeBy].filter(([id, first]) =>
            heads.get(id)?.some((v, i) => Math.abs(v - first[i]) > 1e-7),
          ).length,
          close: closeBy.size,
        })
      }
      return {
        count,
        distant: frames[0].poses.length,
        moving: frames[0].poses.filter((_, i) =>
          frames.every(
            (f, j) => Number.isFinite(f.poses[i]) && (!j || f.poses[i] !== frames[j - 1].poses[i]),
          ),
        ).length,
        close: frames[0].close,
        movingHeads: frames[1].movingHeads,
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        errors: renderer.getContext().getError(),
      }
    })
    t.diagnostic(JSON.stringify(stats))
    if (process.env.PHOTO) await page.screenshot({ path: process.env.PHOTO })
    assert.deepEqual(errors, [])
    assert.equal(new Set(stats.count).size, 1)
    assert.ok(stats.count[0] > 160 && stats.count[0] <= 225)
    assert.ok(stats.distant > 100 && stats.close > 0)
    assert.equal(stats.distant + stats.close, stats.count[0])
    assert.equal(stats.moving, stats.distant)
    assert.equal(stats.movingHeads, stats.close)
    assert.equal(stats.errors, 0)
  } finally {
    await browser?.close()
    await server.close()
  }
})
