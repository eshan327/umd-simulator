import * as T from 'three'
import { Masonry, pattern, surfacePattern } from './archMesh'
import type { CampusBuilding } from './campus'
import { program } from './interiorProgram'
import type { Interior } from './interiors'
import { clamp } from './world'

export type Ride = {
  code: string
  from: string
  to: string
  progress: number
  offset: number
  passengers: number[]
  scene?: T.Scene
  phase: 'opening' | 'waiting' | 'closing' | 'moving' | 'arrived'
}
export type Level = Interior & { building: CampusBuilding; floor: string }
export function levels(b: CampusBuilding) {
  return b.floors.filter((f) => f !== 'Loft')
}
const heightCache = new Map<string, number[]>()
export function floorHeight(b: CampusBuilding, floor: string) {
  const fs = levels(b)
  if (!heightCache.has(b.code)) {
    let base = 0
    heightCache.set(
      b.code,
      fs.map((f) => {
        const y = base
        base += program(b, f).ceiling + 0.3
        return y
      }),
    )
  }
  const ys = heightCache.get(b.code)!
  return ys[fs.indexOf(floor === 'Loft' ? '2' : floor)] - ys[fs.indexOf(b.entryFloor)]
}
// The landing lies just inside the opening. Distance grows into the stairwell.
// Compare both halves against the same pitch so changing direction retraces every tread.
export function flight(span: number) {
  const count = Math.ceil(span / 0.344),
    run = count * 0.292
  return { count, run, rise: span / (count * 2) }
}
export function between(r: Level, direction: number) {
  const fs = levels(r.building),
    f = fs[fs.indexOf(r.floor) + direction]
  if (!f || r.floor === 'Loft') return
  const h = Math.abs(floorHeight(r.building, f) - floorHeight(r.building, r.floor))
  return { floor: f, h, ...flight(h) }
}
export const landing = 1.36
export const liftEdge = (r: Level) => r.aisle - 1.82
export const stairEdge = (r: Level) => -liftEdge(r)
export function progressAt(depth: number, side: number, dir: number, run: number) {
  const phase = clamp((depth - landing) / run, 0, 1) * 0.5
  return side * dir > 0 ? phase : 1 - phase
}
export function rideEase(p: number) {
  return p * p * (3 - 2 * p)
}
// The palette and lettering are interpretive. The same dimensions drive solids and walking.
const facings: Record<string, number> = {
  MCK: 0x725037,
  ADM: 0x49392f,
  JMZ: 0x70433b,
  HJP: 0x3e5158,
  ESJ: 0x814d32,
  SYM: 0x616248,
  CHC: 0x35515b,
  KEY: 0x63302d,
  WDS: 0x705346,
  MMH: 0x3c5351,
  TYD: 0x712d26,
  LEE: 0x3b4755,
  MIT: 0x506464,
  TLF: 0x875536,
  SKN: 0x463f38,
}
export function core(r: Level) {
  const shell = new T.Scene(),
    lift = new T.Scene()
  const finish = facings[r.building.code],
    rail = 0x474543
  const plaster = surfacePattern('stairwell', 256, 256, (ctx, rng) => {
    ctx.fillStyle = '#f4f2ef'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5100; i++) {
      ctx.fillStyle = i % 2 ? '#776b5f19' : '#ffffffd3'
      ctx.fillRect(256 * rng(), 256 * rng(), 0.5 + rng(), 0.6 + rng())
    }
  })
  const brushed = surfacePattern('brushed', 256, 256, (ctx, rng) => {
    ctx.fillStyle = '#f0efeb'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2800; i++) {
      ctx.fillStyle = i % 2 ? '#352d2011' : '#ffffff3d'
      ctx.fillRect(256 * rng() - 46, 256 * rng(), 128 * rng(), 0.45)
    }
    const g = ctx.createLinearGradient(0, 0, 256, 23)
    for (const [i, a] of [0.13, 0.02, 0.11, 0.02, 0.06, 0.13].entries())
      g.addColorStop(i / 5, 'rgba(17,24,37,' + a + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  })
  const veneer = surfacePattern('veneer', 256, 512, (ctx, rng) => {
    ctx.fillStyle = '#f4efe7'
    ctx.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 1800; i++) {
      const x = rng() * 256,
        y = rng() * 570 - 120
      ctx.strokeStyle = i % 2 ? '#50270010' : '#fff8cd39'
      ctx.lineWidth = rng() * 1.1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 1.5, y + 56, x, y + 174 * rng())
      ctx.stroke()
    }
  })
  const stone = new T.MeshStandardMaterial({ vertexColors: true, map: plaster, roughness: 0.91 })
  const panels = new T.MeshStandardMaterial({ vertexColors: true, map: veneer, roughness: 0.56 })
  const steel = new T.MeshStandardMaterial({
    map: brushed,
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.23,
  })
  const luminous = new T.MeshBasicMaterial({ vertexColors: true })
  const textures: T.Texture[] = []
  const hatches = new Map<string, T.Mesh>()
  const stair = new Masonry(),
    cab = new Masonry()
  for (const sc of [shell, lift]) {
    const light = new T.DirectionalLight(0xfff4d8, 1.43)
    light.position.set(4, 5, 2)
    sc.add(new T.HemisphereLight(0xfff8e7, 0xe7d4ba, 1.48), light)
  }
  // Both cores have their origin at the middle of the threshold, looking down local -Z.
  function placard(
    sc: T.Object3D,
    label: string,
    x: number,
    y: number,
    z: number,
    angle: number,
    width: number,
  ) {
    const tex = pattern(384, 128, (ctx) => {
      ctx.fillStyle = '#252521'
      ctx.fillRect(0, 0, 384, 128)
      ctx.fillStyle = '#484a46'
      ctx.fillRect(0, 124, 384, 4)
      ctx.fillStyle = '#fffdf0'
      ctx.font = '600 57px Sans3, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(label, 192, 84, 348)
    })
    textures.push(tex)
    const sign = new T.Mesh(
      new T.PlaneGeometry(width, width / 3),
      new T.MeshBasicMaterial({ map: tex }),
    )
    sign.position.set(x, y, z)
    sign.rotation.y = angle
    sc.add(sign)
  }
  const fs = levels(r.building)
  const idx = fs.indexOf(r.floor)
  if (idx >= 0) {
    const min = floorHeight(r.building, fs[0]) - floorHeight(r.building, r.floor)
    const max = floorHeight(r.building, fs.at(-1)!) - floorHeight(r.building, r.floor) + 3.3
    const maxRun = Math.max(...fs.map((f) => flight(program(r.building, f).ceiling + 0.3).run))
    const depth = maxRun + landing + 1.67
    for (const s of [-1, 1]) {
      stair.box(stone, 0xdad5c9, s * 1.49, (min + max) / 2, -depth / 2, 0.15, max - min, depth)
    }
    stair.box(stone, 0xcac5b8, 0, (min + max) / 2, -depth, 3.05, max - min, 0.14)
    stair.box(stone, 0xd4cdbd, 0, max, -depth / 2, 3.02, 0.18, depth)
    stair.box(stone, 0x827e72, 0, min - 0.13, -depth / 2, 3.02, 0.23, depth)
    for (let i = 0; i < fs.length; i++) {
      const y = floorHeight(r.building, fs[i]) - floorHeight(r.building, r.floor)
      const h = program(r.building, fs[i]).ceiling + 0.3
      const { run, count, rise } = flight(h)
      const back = landing + run
      stair.box(stone, 0xb6ad9b, 0, y - 0.111, -landing / 2, 2.89, 0.222, landing)
      if (i !== idx) {
        const closure = new T.Mesh(
          new T.BoxGeometry(2.88, 2.35, 0.06),
          new T.MeshStandardMaterial({ color: finish }),
        )
        closure.position.set(0, y + 1.175, -0.02)
        hatches.set(fs[i], closure)
        shell.add(closure)
      }
      stair.box(stone, 0xdfd9cb, 0, y + (h + 2.35) / 2, -0.05, 2.88, h - 2.35, 0.11)
      for (const sign of [-1, 1]) {
        stair.box(stone, finish, sign * 1.407, y + 0.42, -landing / 2, 0.025, 0.84, landing)
        if (sign === 1)
          placard(
            shell,
            'Floor ' + fs[i],
            sign * 1.391,
            y + 1.43,
            -0.7,
            (-sign * Math.PI) / 2,
            0.42,
          )
      }
      stair.box(luminous, 0xfff4d9, 0, y + h - 0.295, -0.76, 1.2, 0.048, 0.39)
      if (i === fs.length - 1) continue
      stair.box(
        stone,
        0xc7bfaa,
        0,
        y + h / 2 - 0.103,
        -(back + depth) / 2,
        2.91,
        0.206,
        depth - back,
      )
      stair.box(stone, finish, 0, y + h / 2 + 0.11, -depth + 0.08, 2.85, 0.22, 0.041)
      stair.box(steel, 0x9e9f98, 0, y + h / 2 + 2.27, -depth + 0.138, 1.31, 0.124, 0.143)
      stair.box(luminous, 0xfff4dc, 0, y + h / 2 + 2.25, -depth + 0.218, 1.23, 0.086, 0.032)
      stair.rod(
        steel,
        0x787c76,
        [-0.84, y + h / 2 + 2.27, -depth + 0.099],
        [-0.84, y + h / 2 + 2.27 + h, -depth + 0.099],
        0.016,
        8,
      )
      for (const x of [-1.275, 1.275]) {
        stair.box(steel, 0x474844, x, y + h / 2 + 1.32, -depth + 0.086, 0.075, 0.22, 0.019)
        stair.rod(
          steel,
          0x95948d,
          [x, y + h / 2 + 1.32, -depth + 0.095],
          [x, y + h / 2 + 1.32, -depth + 0.138],
          0.022,
          9,
        )
      }
      const bulb = new T.PointLight(0xffefd6, 5.2, 4.9)
      bulb.position.set(0, y + h / 2 + 2.12, -depth + 0.48)
      if (i === idx || i === idx - 1) shell.add(bulb)

      for (const s of [-1, 1]) {
        const top = s > 0 ? y : y + h
        for (let j = 0; j < count; j++) {
          const z = -landing - (j + 0.5) * 0.292,
            step = top + s * rise * (j + (s > 0 ? 1 : 0))
          stair.box(stone, 0xb8b1a1, s * 0.715, step - 0.134, z, 1.392, 0.268, 0.294)
          stair.box(steel, 0x4b4942, s * 0.715, step - 0.009, z + s * 0.128, 1.388, 0.02, 0.036)
          if (j % 3 === 0 || j === count - 1)
            stair.rod(steel, rail, [s * 0.068, step, z], [s * 0.068, step + 0.94, z], 0.022, 7)
        }
        for (const x of [0.071, 1.336])
          stair.rod(
            steel,
            rail,
            [s * x, top + 0.94, -landing],
            [s * x, y + h / 2 + 0.94, -back],
            0.038,
          )
      }
      stair.box(steel, rail, 0, y + h / 2 + 0.91, -back, 0.213, 0.061, 0.074)
    }
    stair.finish(shell, 'Stairwell · ' + r.building.name)
  }
  // Cab, travelling handrails, stainless skirting and backlit buttons.
  const car = new T.Group()
  lift.add(car)
  const strip = new T.PointLight(0xfff4df, 4.8, 3.45)
  strip.position.set(0, 2.14, -1.34)
  car.add(strip)
  for (const s of [-1, 1]) {
    cab.box(steel, 0xaaa59c, s * 1.22, 1.24, -1.15, 0.1, 2.48, 2.32)
    cab.box(panels, finish, s * 1.159, 1.235, -1.21, 0.022, 2.15, 1.91)
    cab.rod(steel, 0xe3ded7, [s * 1.088, 0.97, -0.32], [s * 1.088, 0.97, -2.1], 0.036)
    cab.box(steel, 0x544f44, s * 0.99, 1.23, -0.018, 0.48, 2.46, 0.095)
    cab.box(steel, 0x908e87, s * 0.706, 2.46, -1.13, 0.8, 0.091, 2.25)
    cab.box(luminous, 0xfff2dc, s * 0.55, 2.403, -1.13, 0.475, 0.042, 1.89)
  }
  cab.box(stone, 0x544e48, 0, -0.074, -1.138, 2.45, 0.148, 2.34)
  cab.box(steel, 0xc9c2b3, 0, 0.006, -0.094, 2.4, 0.012, 0.19)
  cab.box(steel, 0x928d84, 0, 1.234, -2.304, 2.5, 2.5, 0.1)
  cab.box(panels, finish, 0, 1.23, -2.241, 2.29, 2.13, 0.022)
  for (let i = -3; i <= 3; i++)
    cab.box(steel, 0x9d9d94, i * 0.303, 1.23, -2.226, 0.009, 2.13, 0.009)
  cab.rod(steel, 0xe4dfd5, [-1.09, 0.97, -2.15], [1.09, 0.97, -2.15], 0.035)
  cab.box(steel, 0xb4aea8, 0, 2.515, -1.14, 2.41, 0.12, 2.39)
  for (const s of [-1, 1]) {
    for (const z of [-0.44, -1.81])
      cab.rod(steel, 0xbab9b3, [s * 1.15, 0.97, z], [s * 1.087, 0.97, z], 0.023, 9)
    cab.rod(steel, 0xbab9b3, [s * 0.85, 0.97, -2.24], [s * 0.85, 0.97, -2.15], 0.023, 9)
    for (const z of [-0.755, -1.53])
      cab.box(steel, 0x8e8e87, s * 1.143, 1.23, z, 0.012, 2.155, 0.016)
    for (let k = 0; k < 18; k++)
      cab.box(steel, 0x323431, s * 1.13, 0.107, -1.71 + 0.06 * k, 0.002, 0.067, 0.02)
    cab.box(steel, 0x655d58, s * 1.13, 0.037, -1.18, 0.011, 0.071, 2.13)
  }
  cab.box(steel, 0x353837, 1.146, 1.26, -0.55, 0.041, 0.86, 0.34)
  for (let i = 0; i < fs.length; i++) {
    const y = 1.12 + Math.floor(i / 2) * 0.092,
      z = -0.592 + (i % 2) * 0.115
    cab.rod(steel, 0xe3dfdb, [1.116, y, z], [1.135, y, z], 0.032, 16)
    cab.rod(
      fs[i] === r.floor ? luminous : steel,
      fs[i] === r.floor ? 0xffdda4 : 0x525451,
      [1.113, y, z],
      [1.116, y, z],
      0.025,
      16,
    )
  }
  placard(car, r.floor, 1.128, 1.62, -0.55, -Math.PI / 2, 0.24)
  cab.finish(car, 'Elevator car')
  const leaves: T.Mesh[] = []
  for (const s of [-1, 1]) {
    const panel = new T.Mesh(
      new T.BoxGeometry(0.825, 2.46, 0.048),
      new T.MeshStandardMaterial({
        map: brushed,
        metalness: 0.38,
        roughness: 0.4,
        color: 0xa7a6a0,
      }),
    )
    panel.position.set(s * 0.414, 1.226, 0.004)
    car.add(panel)
    leaves.push(panel)
  }
  shell.position.set(stairEdge(r), 0, r.zCore)
  shell.rotation.y = Math.PI / 2
  car.position.set(liftEdge(r), 0, r.zCore)
  car.rotation.y = -Math.PI / 2
  return {
    shell,
    lift,
    openFloor(f?: string) {
      for (const [id, wall] of hatches) wall.visible = f !== id
    },
    update(amount: number, y: number) {
      car.position.y = y
      leaves.forEach((p, i) => (p.position.x = (i ? 1 : -1) * (0.414 + amount * 0.77)))
    },
    dispose() {
      for (const s of [shell, lift]) {
        for (const child of [...s.children]) if (child.userData.students) child.removeFromParent()
        s.traverse((m) => {
          if (m instanceof T.Mesh) {
            m.geometry.dispose()
            m.material.dispose()
          }
        })
      }
      textures.forEach((t) => t.dispose())
    },
  }
}
