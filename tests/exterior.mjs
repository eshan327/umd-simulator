// Run separately with node --test tests/exterior.mjs. The small fixture
// uses local canvas textures and software WebGL, without booting the app.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { build } from 'vite'
import { chromium } from 'playwright'

test('facade rooms stay lit and crowns stay fixed across viewpoints and quality changes', async (t) => {
  const id = 'exterior-fixture'
  const result = await build({
    configFile: false,
    logLevel: 'error',
    publicDir: false,
    plugins: [
      {
        name: id,
        resolveId: (key) => (key === id ? id : null),
        load: (key) =>
          key === id
            ? `
        export * as T from 'three'
        export {materials} from '/src/archMesh'
        export {weather} from '/src/conditions'
        export {growOaks} from '/src/oaks'
        export {createBackdrop} from '/src/horizon'
      `
            : null,
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: id,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'Fixture', inlineDynamicImports: true },
      },
    },
  })
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.addScriptTag({ content: result.output.find((x) => x.isEntry).code })
    const report = await page.evaluate(() => {
      const { T, materials, weather, growOaks, createBackdrop } = window.Fixture
      const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
      renderer.setSize(48, 48)
      const gl = renderer.getContext()
      const camera = new T.PerspectiveCamera(25, 1, 0.1, 1100)
      camera.position.z = 2
      const scene = new T.Scene()
      const m = materials()
      const pane = new T.Mesh(new T.PlaneGeometry(1.5, 2), m.glass)
      scene.add(pane)
      const pixels = new Uint8Array(48 * 48 * 4)
      function sample(hour, day, x = 0) {
        Object.assign(weather, { hour, day, night: 1 - day })
        m.update(0)
        camera.position.x = x
        camera.lookAt(0, 0, 0)
        renderer.render(scene, camera)
        gl.readPixels(0, 0, 48, 48, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        let luma = 0
        for (let i = 0; i < pixels.length; i += 4)
          luma += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
        return luma / (48 * 48)
      }
      const daylight = sample(14, 1)
      const oblique = sample(14, 1, 0.57)
      const before = sample(22.999, 0)
      const after = sample(23.001, 0)
      const grove = new T.Scene()
      T.TextureLoader.prototype.load = () => new T.Texture()
      const tick = growOaks(grove, [{ x: 11, z: 0, scale: 1, height: 1, flush: 0.52 }])
      const signature = () => grove.children.map((o) => [o.geometry.uuid, o.count, o.visible])
      tick(1, camera, 2)
      const near = signature()
      camera.position.set(300, 1.75, 130)
      tick(1, camera, 0)
      const unchanged = JSON.stringify(near) === JSON.stringify(signature())
      const border = grove.children.find((o) => o.name === 'Boundary crowns')
      const depth = border.geometry.attributes.position
      const curved =
        border.count > 0 && Array.from({ length: depth.count }, (_, i) => depth.getZ(i)).some((z) => z > 0.1)
      const trees = grove.children.find((o) => o.name === 'Willow oak crowns').count
      createBackdrop(grove, new T.Texture(), [
        [-340, -220],
        [340, -220],
        [340, 200],
        [-340, 200],
      ])()
      camera.lookAt(50, 7, 0)
      renderer.render(grove, camera)
      renderer.dispose()
      return { daylight, oblique, before, after, unchanged, trees, curved }
    })
    t.diagnostic(JSON.stringify(report))
    assert.deepEqual(errors, [])
    assert.ok(report.daylight > 40 && report.oblique > 40)
    assert.ok(report.after > 8 && Math.abs(report.after - report.before) < 1)
    assert.ok(report.unchanged && report.trees > 100 && report.curved)
  } finally {
    await browser.close()
  }
})
