// node --test tests/north.mjs. Real in-memory land, grove and district.
// The bundle never touches the project build or the network.
import test from 'node:test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright'

async function bundle() {
  const entry = 'north-route'
  const result = await build({
    root: fileURLToPath(new URL('..', import.meta.url)),
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [
      {
        name: entry,
        resolveId(id) {
          if (id === entry) return id
        },
        load(id) {
          if (id === entry)
            return `
      export {Scene,TextureLoader,Texture,Raycaster,Vector3} from 'three'
      export {buildNorth} from '/src/northDistrict'
      export {campusDrive, crossings, stampDoors, stampRamp, stampWalk} from '/src/northSite'
      export {fringeBlocked} from '/src/horizon'
      export {createLand} from '/src/land'
      export {grove} from '/src/grove'
      export {fixtures} from '/src/fixtures'
      export {createArchitecture} from '/src/architecture'
      export {elevation} from '/src/world'
      export {buildings} from '/src/campus'
      export {mapView,buildingLabel} from '/src/menu'
      export {bearings} from '/src/bearings'
      export {default as extents} from '/src/extents.json'
     `
        },
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: entry,
        preserveEntrySignatures: 'strict',
        output: { format: 'iife', name: 'North', inlineDynamicImports: true },
      },
    },
  })
  return result.output.find((o) => o.type === 'chunk' && o.isEntry).code
}

function verify() {
  const {
    Scene,
    Texture,
    TextureLoader,
    Raycaster,
    Vector3,
    buildNorth,
    campusDrive,
    crossings,
    stampDoors,
    stampRamp,
    stampWalk,
    fringeBlocked,
    createLand,
    grove,
    fixtures,
    createArchitecture,
    elevation,
  } = window.North
  const errors = new Set()
  function check(ok, msg) {
    if (!ok) errors.add(msg)
  }
  TextureLoader.prototype.load = () => new Texture()
  const scene = new Scene(),
    land = createLand(scene)
  const arch = createArchitecture(scene, elevation)
  const trees = grove(scene, land, arch.blocked),
    details = fixtures(scene, land)
  const owned = new Scene()
  check(fringeBlocked(-223, -202, 0.26), 'Distant perimeter missing before build')
  const north = buildNorth(owned)
  arch.attachNorth(north)
  north.update(1)
  check(!fringeBlocked(-223, -202, 0.26), 'Distant collision overlaps active Stamp')
  owned.updateMatrixWorld()
  // Compare the visible mesh with sampled 2023 lidar windows. The two
  // terraces cannot be inferred from the single footprint height.
  for (const [x, z, y] of [
    [-162.8, -224.4, 22.9],
    [-164.9, -209.7, 22.56],
    [-182.4, -202.1, 27.93],
    [-176.3, -208.3, 29.86],
    [-178.8, -224.6, 35.22],
    [-188.3, -268.1, 32.33],
    [-227.1, -215.6, 37.17],
    [-254.3, -227.1, 34.63],
    [-231.1, -202.6, 35.15],
  ]) {
    const ray = new Raycaster(new Vector3(x, 60, z), new Vector3(0, -1, 0))
    const hit = ray.intersectObjects(owned.children, true)[0]
    check(hit && Math.abs(hit.point.y - y) < 0.4, 'Stamp roof at ' + [x, z] + ' gave ' + hit?.point.y)
  }
  let count = 0
  const yAt = (x, z) => north.surface(x, z) ?? land.surface(x, z)
  function walk(label, path) {
    let [a, b] = path[0]
    let prev = yAt(a, b)
    for (const [u, v] of path.slice(1)) {
      const steps = Math.ceil(Math.hypot(u - a, v - b) / 0.12)
      for (let k = 0; k <= steps; k++) {
        const x = a + ((u - a) * k) / steps,
          z = b + ((v - b) * k) / steps,
          y = yAt(x, z)
        const loc = ' at ' + x.toFixed(1) + ',' + z.toFixed(1)
        for (const [name, owner] of [
          ['North', north],
          ['Mall', arch],
          ['Grove', trees],
          ['Fixtures', details],
        ]) {
          if (owner.blocked(x, z, 0.26)) check(false, label + ' blocked by ' + name + loc)
        }
        check(
          Number.isFinite(y) && Math.abs(y - prev) < 0.09,
          label + ' height break ' + (y - prev).toFixed(2) + loc,
        )
        prev = y
        count++
      }
      a = u
      b = v
    }
  }
  const routes = [
    ['Hornbake to SE', stampWalk],
    [
      'Main steps',
      [
        [-223.77, -178],
        [-223.77, -196.12],
      ],
    ],
    ['West ramp', stampRamp],
    [
      'Across Stamp plaza',
      [
        [-223.77, -178],
        [-201, -178.6],
        [-177.5, -181.9],
        [-160, -184],
        [-158, -190],
      ],
    ],
  ]
  for (const x of crossings) {
    const { slope, z } = campusDrive(x)
    routes.push([
      'Crossing ' + x,
      [
        [x - 9 * slope, z + 9],
        [x + 9 * slope, z - 9],
      ],
    ])
  }
  for (const [label, points] of routes) {
    walk(label, points)
    walk(label, [...points].reverse())
  }
  const curb = scene.getObjectByName('Street kerbs and crossing tapers')
  scene.updateMatrixWorld()
  for (const x of crossings) {
    const { z, slope } = campusDrive(x)
    for (const side of [-1, 1]) {
      const u = x - side * slope * 7.4,
        v = z + side * 7.4,
        y = yAt(u, v)
      const ray = new Raycaster(new Vector3(u, y + 1, v), new Vector3(0, -1, 0), 0, 0.974)
      check(!ray.intersectObject(curb, false).length, 'Raised curb at ' + x + '/' + side)
    }
  }
  for (const d of stampDoors) {
    const dir = new Vector3(Math.sin(d.yaw), 0, Math.cos(d.yaw))
    const start = new Vector3(d.x, d.y + 1.55, d.z).addScaledVector(dir, 1.2)
    const ray = new Raycaster(start, dir.negate(), 0, 1.6)
    check(!ray.intersectObjects(owned.children, true).length, 'Masonry seals opening ' + d.floor)
    check(north.blocked(d.x, d.z, 0.26), 'Closed sill clear ' + d.floor)
    check(!north.blocked(start.x, start.z, 0.26), 'Approach blocked ' + d.floor)
    check(Math.abs(yAt(d.x, d.z) - d.y) < 0.01, 'Sill discontinuity ' + d.floor)
  }
  // Verify that a clear passage belongs to the controller, not the old
  // distant collision. A shut pair must be solid in the same frame.
  const { buildings, mapView, buildingLabel, bearings, extents } = window.North
  const doors = arch.doors.map((d) => ({ ...d, label: d.id }))
  const targets = doors.filter((d) => d.code === 'SSU' || (d.opening && d.code === 'ESJ'))
  check(targets.filter((d) => d.code === 'ESJ').length === 4, 'Expected both ESJ opening pairs')
  check(targets.filter((d) => d.code === 'SSU').length === 2, 'Expected both Stamp sills')
  for (const d of arch.doors.filter((d) => d.code === 'SSU')) {
    check(arch.blocked(d.x, d.z, 0.26), 'Closed pair admits a walker at ' + d.id)
    d.open(1)
    check(
      !arch.blocked(d.x, d.z, 0.26) && !trees.blocked(d.x, d.z, 0.26),
      'Opened pair obstructed at ' + d.id,
    )
    d.open(0)
  }
  const plan = document.createElement('canvas')
  plan.width = 940
  plan.height = 384
  plan.id = 'plan'
  plan.style.width = '470px'
  plan.style.height = '192px'
  document.body.append(plan)
  const player = { x: 160, z: 3, yaw: 0 }
  let selected = -1
  mapView(
    player,
    (i) => {
      selected = i
    },
    doors,
  )
  const rect = plan.getBoundingClientRect()
  const scale = (plan.height - 24) / (extents.playable.south - extents.minimap.north)
  function choose(point) {
    selected = -1
    const px = plan.width / 2 + point.x * scale,
      pz = 12 + (point.z - extents.minimap.north) * scale
    check(px >= 0 && px < plan.width && pz >= 0 && pz < plan.height, 'Map point off canvas')
    plan.dispatchEvent(new MouseEvent('click', { clientX: rect.left + px / 2, clientY: rect.top + pz / 2 }))
    return selected
  }
  for (const d of targets) check(choose(d) === doors.indexOf(d), 'Incorrect entrance selected ' + d.id)
  buildings.forEach((b, i) => check(choose(buildingLabel(b)) === i, 'Incorrect hall marker ' + b.code))
  const radar = document.createElement('canvas')
  radar.id = 'radar'
  radar.width = 440
  radar.height = 440
  document.body.append(radar)
  const compass = bearings({ doors, waypoint: () => undefined }, player)
  for (const d of targets) {
    player.x = d.x
    player.z = d.z + 38
    compass.draw(65, 1.4)
    const [r, g, b] = radar.getContext('2d').getImageData(220, 148, 1, 1).data
    check((g > r && b > r) || (r > b && g > b), 'Minimap entrance color missing ' + d.id)
  }
  const cables = owned.getObjectByName('Campus Drive · contact wire')
  check(cables?.material.transparent && !cables.material.depthWrite, 'opaque overhead fringe')
  check(cables.geometry.index.count === (11 * 3 + 10 * 6) * 6, 'missing wire segments')
  for (const a of Object.values(cables.geometry.attributes))
    check(a.array.every(Number.isFinite), 'invalid wire geometry')
  const geometry = new Set(),
    materials = new Set(),
    textures = new Set()
  owned.traverse((o) => {
    if (!o.isMesh) return
    geometry.add(o.geometry)
    materials.add(o.material)
    if (o.material.map) textures.add(o.material.map)
  })
  for (const set of [geometry, materials, textures])
    for (const resource of set) resource.addEventListener('dispose', () => set.delete(resource))
  arch.attachNorth()
  north.dispose()
  north.dispose()
  check(
    owned.children.length === 0 && geometry.size + materials.size + textures.size === 0,
    'Resident resources leaked',
  )
  check(fringeBlocked(-223, -202, 0.26), 'Distant perimeter missing after dispose')
  const again = buildNorth(owned)
  check(
    again.blocked(-223, -202, 0.26) && !fringeBlocked(-223, -202, 0.26),
    'Reload lost collision ownership',
  )
  again.dispose()
  if (errors.size) throw new Error([...errors].slice(0, 25).join('\n'))
  return count
}

test('Campus Drive crossings, Stamp ramps and stairs, shell ownership and release', async (t) => {
  const script = await bundle()
  const browser = await chromium.launch({
    headless: true,
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
    args: ['--disable-gpu'],
  })
  try {
    const p = await browser.newPage()
    await p.addScriptTag({ content: script })
    t.diagnostic((await p.evaluate(verify)) + ' bidirectional crossing and landing samples')
  } finally {
    await browser.close()
  }
})
