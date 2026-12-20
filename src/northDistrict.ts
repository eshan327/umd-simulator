import { contactWires } from './contactWires'
import { exteriorStep } from './exteriorStep'
import * as T from 'three'
import { Masonry, pattern, type Point } from './archMesh'
import { terrainSurface } from './approach.ts'
import { weather } from './conditions'
import { setNorthActive, stampOutline } from './horizon'
import { campusDrive, stampDoors } from './northSite.ts'

const [ground, main] = stampDoors
// The county outline wraps the overhanging portico. The playable wall is
// recessed behind the four columns. Keep the remaining 1:1 wall segments.
const walls = stampOutline
  .filter(([x, z]) => !(z > -195 && x > -230 && x < -217))
  .map(([x, z]) => new T.Vector2(x, x === -218.2 || x === -229.4 ? main.z : z))

type Blocker = { x: number; z: number; radius: number }
const ivory = 0xf0eae0,
  stone = 0xd2c4aa,
  iron = 0x292d30,
  slate = 0x4c5055

function finishes() {
  const brickMap = pattern(512, 512, (ctx, random) => {
    ctx.fillStyle = '#c29d82'
    ctx.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 26; row++)
      for (let col = -1; col < 9; col++) {
        const t = random()
        ctx.fillStyle = 'rgb(' + [124 + 42 * t, 58 + 31 * t, 38 + 27 * t].map(Math.round).join(',') + ')'
        ctx.fillRect(((col + (row % 2) * 0.5) * 512) / 9, (row * 512) / 26, 512 / 9 - 2, 512 / 26 - 1.6)
      }
  })
  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
  const brick = new T.MeshStandardMaterial({ map: brickMap, vertexColors: true, roughness: 0.87 })
  const glass = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.15 })
  const signMap = pattern(1024, 128, (ctx) => {
    ctx.fillStyle = '#f0eae0'
    ctx.fillRect(0, 0, 1024, 128)
    ctx.fillStyle = '#262626'
    // Measured from the frontal view in docs/stamp-evidence.md. Capitals
    // occupy roughly 44% of the frieze field and the name spans 77% of it.
    ctx.font = '66px Georgia, serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillText('ADELE  H.  STAMP  STUDENT  UNION', 512, 64, 862)
  })
  const sign = new T.MeshLambertMaterial({ map: signMap })
  return { solid, brick, glass, sign }
}
type Finishes = ReturnType<typeof finishes>

// Windows, transoms and fixed door pairs use the same sash proportions.
function sash(
  m: Masonry,
  mat: Finishes,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  pair = false,
) {
  const { solid, glass } = mat
  m.box(solid, ivory, x, y, z, w + 0.16, h + 0.2, 0.105)
  m.box(glass, 0x364851, x, y, z + 0.065, w, h, 0.038)
  for (const offset of pair || h < 1 ? [-0.25, 0, 0.25] : [-1 / 6, 1 / 6])
    m.box(solid, ivory, x + w * offset, y, z + 0.092, pair && offset === 0 ? 0.13 : 0.036, h, 0.026)
  for (const offset of h < 1 ? [] : pair ? [-0.28, -0.06, 0.16, 0.38] : [-0.333, -0.167, 0, 0.167, 0.333])
    m.box(solid, ivory, x, y + h * offset, z + 0.092, w, 0.028, 0.026)
  m.box(solid, stone, x, y - h * 0.5 - 0.09, z, w + 0.25, 0.13, 0.22)
}

function stampShell(m: Masonry, mat: Finishes) {
  const { brick, solid } = mat
  // The 2018 multipatch shows three roof levels at the SE entrance.
  // Fit the breaks and ridges to the 2023 returns. The original plan ring
  // remains the only collision perimeter, including both thresholds.
  const eave = 31.75,
    east = 22.66,
    bay = 27.05
  const corner = (x: number, z: number) => walls.findIndex((p) => p.x === x && p.y === z)
  const a = corner(-160.2, -249.1),
    b = corner(-169, -207.5),
    c = corner(-187.4, -199.9)
  if (!(a >= 0 && b > a && c > b)) throw new Error('Check Stamp roof breaks against refreshed survey')
  const north = new T.Vector2(-166.85, -249.1),
    knee = new T.Vector2(-166.85, -212)
  const joint = new T.Vector2(-169, -212),
    west = new T.Vector2(-187.4, -212)
  function cap(ring: T.Vector2[], y: number) {
    for (const tri of T.ShapeUtils.triangulateShape(ring, []))
      m.face(
        solid,
        slate,
        tri.reverse().map((i) => [ring[i].x, y, ring[i].y]),
      )
  }
  cap([...walls.slice(0, a + 1), north, knee, west, ...walls.slice(c)], eave)
  cap([...walls.slice(a, b + 1), joint, knee, north], east)
  cap([...walls.slice(b, c + 1), west, joint], bay)
  for (const [i, p] of walls.entries()) {
    wall(p, walls[(i + 1) % walls.length], 7, i >= a && i < b ? east : i >= b && i < c ? bay : eave)
  }
  wall(walls[a], north, east, eave)
  wall(north, knee, east, eave)
  wall(knee, joint, east, eave)
  wall(joint, walls[b], east, bay)
  wall(joint, west, bay, eave)
  wall(west, walls[c], bay, eave)

  function wall(p: T.Vector2, q: T.Vector2, base: number, top: number) {
    const width = p.distanceTo(q)
    if (width < 0.01) return
    const x = (p.x + q.x) / 2,
      z = (p.y + q.y) / 2
    const door =
      Math.abs(x - main.x) < 0.12 && Math.abs(z - main.z) < 0.2
        ? main
        : Math.abs(x - ground.x) < 0.12 && Math.abs(z - ground.z) < 0.2
          ? ground
          : undefined
    // County vertices run clockwise on north-up paper. Local +Z faces out.
    const local = new Masonry()
    const angle = door?.yaw ?? Math.atan2(q.y - p.y, p.x - q.x)
    function panel(a: number, b: number, lo: number, hi: number) {
      local.face(brick, 0xffffff, [
        [a, lo, 0],
        [b, lo, 0],
        [b, hi, 0],
        [a, hi, 0],
      ])
    }
    const half = width / 2 + 0.012
    if (door) {
      panel(-half, -0.95, base, top)
      panel(0.95, half, base, top)
      panel(-0.95, 0.95, door.y + 2.56, top)
      panel(-0.95, 0.95, base, door.y - 0.015)
      for (const side of [-1, 1]) {
        local.box(solid, ivory, side * 1.018, door.y + 1.29, 0, 0.135, 2.6, 0.34)
        const fixed = door === main ? 3.15 : 2.57
        sash(local, mat, fixed * side, door.y + 1.28, 0.05, 1.77, 2.43, true)
        for (const leaf of [-1, 1]) {
          local.box(solid, iron, side * fixed + leaf * 0.125, door.y + 1.14, 0.164, 0.055, 0.32, 0.074)
          local.box(solid, ivory, side * fixed + leaf * 0.433, door.y + 1.19, 0.163, 0.8, 0.102, 0.038)
        }
        local.box(solid, ivory, side * fixed, door.y + 0.2, 0.167, 1.87, 0.39, 0.043)
      }
      local.box(solid, ivory, 0, door.y + 2.64, 0, 2.21, 0.16, 0.35)
      local.box(solid, stone, 0, door.y - 0.05, 0, 2.03, 0.1, 0.38)
      for (const sign of [-1, 0, 1])
        sash(local, mat, sign * (door === main ? 3.15 : 2.57), door.y + 3.02, 0.04, 1.8, 0.48)
    } else panel(-half, half, base, top)
    local.box(solid, ivory, 0, top - 0.19, 0.06, width + 0.04, 0.42, 0.43)
    local.box(solid, stone, 0, top - 0.45, 0.03, width, 0.114, 0.29)
    if (width > 2) {
      const count = door ? 3 : Math.max(1, Math.round(width / 3.36))
      for (let k = 0; k < count; k++) {
        const u = door ? (k - 1) * 3.15 : width * ((k + 0.5) / count - 0.5)
        if (width < Math.abs(u) * 2 + 1.67) continue
        if (door !== main && z > -250 && base < 23.5 && top > 26.3)
          sash(local, mat, u, base === east ? 25.15 : 24.9, 0.04, 1.14, 1.98)
        if (top > 30.6) sash(local, mat, u, 28.94, 0.04, 1.12, 2.05)
        if (!door && base < 19 && x > -170 && z < -208) sash(local, mat, u, 20.31, 0.04, 1.21, 2.09)
      }
      if (!door && base < 22 && top > 23.4) local.box(solid, stone, 0, 22.6, 0.055, width, 0.32, 0.185)
    }
    m.append(local, door?.x ?? x, 0, door?.z ?? z, angle)
  }

  // A roof section runs between two parallel end walls. The vertices
  // below are (world coordinate, elevation) pairs across the section.
  function roof(axis: 'x' | 'z', start: number, end: number, base: number, profile: [number, number][]) {
    const point = (u: number, y: number, front: boolean): Point =>
      axis === 'x' ? [u, y, front ? end : start] : [front ? start : end, y, u]
    for (let i = 1; i < profile.length; i++) {
      const [l, h] = profile[i - 1],
        [r, k] = profile[i]
      m.face(solid, slate, [point(l, h, true), point(r, k, true), point(r, k, false), point(l, h, false)])
      for (const front of [true, false]) {
        const face = [point(l, base, front), point(r, base, front)]
        if (k > base) face.push(point(r, k, front))
        if (h > base) face.push(point(l, h, front))
        m.face(solid, slate, front ? face : face.reverse())
      }
    }
    for (const index of [0, profile.length - 1]) {
      const [u, y] = profile[index]
      if (y <= base) continue
      const face = [point(u, base, false), point(u, base, true), point(u, y, true), point(u, y, false)]
      m.face(solid, slate, index === 0 ? face : face.reverse())
    }
  }
  roof('x', -249, -212.05, east, [
    [-166.8, 23.94],
    [-162, east],
  ])
  roof('z', -187.35, -169.05, bay, [
    [-211.95, 30],
    [-205, 29.57],
    [-201, bay],
  ])
  roof('z', -196.5, -168.6, eave, [
    [-245, 35.25],
    [-219, 35.25],
    [-212.1, eave],
  ])
  roof('x', -245, -205.5, eave, [
    [-237, eave],
    [-230, 37.1],
    [-218, 37.1],
    [-211, eave],
  ])
  roof('x', -244, -199, eave, [
    [-259.5, eave],
    [-254, 34.65],
    [-249, eave],
  ])
  roof('x', -274.5, -255.5, eave, [
    [-201, 32.38],
    [-167, 32.38],
  ])
  const left = -252,
    right = -207,
    front = -196.58,
    back = -210,
    ridge = -203.3
  m.face(solid, slate, [
    [left, eave, front],
    [right, eave, front],
    [right - 5, 35.37, ridge],
    [left + 5, 35.37, ridge],
  ])
  m.face(solid, slate, [
    [left, eave, back],
    [left, eave, front],
    [left + 5, 35.37, ridge],
  ])
  m.face(solid, slate, [
    [right, eave, front],
    [right, eave, back],
    [right - 5, 35.37, ridge],
  ])
  m.face(solid, slate, [
    [right, eave, back],
    [left, eave, back],
    [left + 5, 35.37, ridge],
    [right - 5, 35.37, ridge],
  ])
  for (let k = 0; k < 6; k++) {
    const x = main.x + (k - 2.5) * 4.32
    m.box(solid, ivory, x, 33.55, -199.76, 1.48, 1.6, 3.1)
    sash(m, mat, x, 33.56, -198.17, 0.96, 1.23)
    m.face(solid, ivory, [
      [x - 0.85, 34.32, -198.1],
      [x + 0.85, 34.32, -198.1],
      [x, 34.82, -198.1],
    ])
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.87
      const face: Point[] = [
        [x, 34.85, -198.04],
        [a, 34.32, -198.04],
        [a, 34.32, -201.56],
        [x, 34.85, -201.56],
      ]
      m.face(solid, slate, sign > 0 ? face : face.reverse())
    }
  }
}

function stampEntries(m: Masonry, mat: Finishes, posts: Blocker[]) {
  const { solid, sign } = mat,
    { x, y } = main
  const front = -193.96
  m.box(solid, ivory, x, 31.65, -195.45, 11.6, 1.48, 2.94)
  m.box(solid, ivory, x, 32.49, -195.45, 11.95, 0.22, 3.16)
  m.box(solid, stone, x, 30.94, -195.45, 11.77, 0.16, 3.1)
  m.face(
    sign,
    0xffffff,
    [
      [x - 5.39, 31.08, front],
      [x + 5.39, 31.08, front],
      [x + 5.39, 32.28, front],
      [x - 5.39, 32.28, front],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  )
  for (let i = -22; i <= 22; i++) m.box(solid, ivory, x + i * 0.25, 32.27, -193.956, 0.107, 0.15, 0.098)
  // The portico cap has four square piers in line with the columns.
  m.box(solid, ivory, x, 33.105, -194.7, 10.35, 0.11, 0.27)
  for (let i = -19; i <= 19; i++) m.box(solid, ivory, x + i * 0.255, 32.84, -194.7, 0.09, 0.48, 0.09)
  for (const offset of [-4.92, -1.64, 1.64, 4.92]) {
    const u = x + offset,
      z = -194.91
    m.box(solid, ivory, u, 32.85, -194.7, 0.47, 0.62, 0.51)
    m.box(solid, ivory, u, 33.19, -194.7, 0.56, 0.11, 0.57)
    posts.push({ x: u, z, radius: 0.57 })
    m.box(solid, stone, u, y + 0.2, z, 1.16, 0.4, 1.16)
    m.rod(solid, ivory, [u, y + 0.34, z], [u, 30.8, z], 0.42, 22)
    for (const b of [y + 0.47, y + 0.57, 30.66, 30.76])
      m.rod(solid, ivory, [u, b, z], [u, b + 0.12, z], 0.533, 18)
    m.box(solid, ivory, u, 30.84, z, 1.16, 0.2, 1.16)
  }
  // The west terrace stays level under the entire portico to the ramp.
  const foot = -192.04,
    head = -194.14,
    back = -196.87
  m.box(solid, stone, x - 3.08, y - 0.7, (head + back) / 2, 17.52, 1.4, head - back)
  for (let i = 0; i < 7; i++) {
    const top = 21.64 + ((y - 21.64) * (i + 1)) / 7
    exteriorStep(
      m,
      'stamp',
      [x, top, foot - 0.15 - i * 0.3],
      0.3,
      8.66,
      0.6,
      [solid, 0xd1b693],
      [solid, 0xe0cdb1],
    )
  }
  for (const side of [-1, 1]) {
    for (const dist of [1.64, 4.29]) {
      const u = x + side * dist
      for (const [z, h] of [
        [head, y],
        [foot, 21.78],
      ])
        m.rod(solid, iron, [u, h, z], [u, h + 0.91, z], 0.032, 7)
      m.rod(solid, iron, [u, y + 0.91, head], [u, 22.69, foot], 0.038, 7)
    }
  }
  for (const [a, b] of [
    [x - 11.9, x - 4.4],
    [x + 4.4, x + 5.7],
  ]) {
    m.box(solid, iron, (a + b) / 2, y + 0.95, -194.22, b - a, 0.062, 0.058)
    for (let u = a; u < b; u += 0.17) m.box(solid, iron, u, y + 0.48, -194.22, 0.023, 0.96, 0.023)
  }
  // Lower southeast door, recessed beneath a shallow projecting roof.
  const canopy = new Masonry()
  canopy.box(solid, ivory, 0, 3.54, 1.05, 8.99, 0.22, 2.23)
  canopy.face(solid, slate, [
    [-4.54, 3.65, 2.22],
    [4.54, 3.65, 2.22],
    [4.54, 4.13, 0],
    [-4.54, 4.13, 0],
  ])
  for (const u of [-3.96, 3.96]) {
    canopy.box(solid, ivory, u, 1.74, 1.68, 0.32, 3.48, 0.35)
    posts.push({ x: ground.x + u + 0.045, z: ground.z + 1.68 - 0.0268 * u, radius: 0.255 })
  }
  m.append(canopy, ground.x, ground.y, ground.z, ground.yaw)
}

// The guideway shares the street surface. Rail heads are in the paving mask,
// with the overhead system, span wires and supports in the streamed group.
function wireSpans(m: Masonry, mat: Finishes, posts: Blocker[]) {
  const { solid } = mat
  const wires = contactWires(iron)
  let last: Point[] = []
  for (const x of [-285, -248, -211, -166, -127, -88, -49, -9, 21, 60, 99]) {
    const { z, half } = campusDrive(x)
    const y = terrainSurface(x, z) + 6.54
    for (const side of [-1, 1]) {
      const v = z + 8.06 * side,
        base = terrainSurface(x, v)
      posts.push({ x, z: v, radius: 0.154 })
      m.rod(solid, iron, [x, base - 0.24, v], [x, y + 1, v], 0.106, 8)
      m.rod(solid, iron, [x, base - 0.16, v], [x, base + 0.4, v], 0.154, 8)
    }
    wires.line([x, y + 0.57, z - 8.06], [x, y + 0.57, z + 8.06], 0.022)
    const current: Point[] = [
      [x, y, z - half],
      [x, y, z + half],
    ]
    current.forEach((p, i) => {
      wires.line(p, [x, y + 0.57, p[2]], 0.04)
      if (!last.length) return
      const [u, h, v] = last[i]
      wires.line(last[i], p, 0.028)
      const mid: Point = [(u + x) / 2, (h + y) / 2 + 0.22, (v + p[2]) / 2]
      wires.line([u, h + 0.6, v], mid, 0.019)
      wires.line(mid, [x, y + 0.6, p[2]], 0.019)
    })
    last = current
  }
  return wires.mesh()
}

function footprintBlocked(x: number, z: number, r: number) {
  if (x < -262 - r || x > -154 + r || z > -196 + r || z < -294 - r) return false
  let inside = false
  for (let i = 0; i < walls.length; i++) {
    const a = walls[i],
      b = walls[(i + 1) % walls.length]
    const dx = b.x - a.x,
      dz = b.y - a.y
    if (a.y > z !== b.y > z && x < a.x + ((z - a.y) * dx) / dz) inside = !inside
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1)))
    if ((x - a.x - t * dx) ** 2 + (z - a.y - t * dz) ** 2 < r * r) return true
  }
  return inside
}

export function buildNorth(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'Campus Drive and Stamp'
  const mat = finishes(),
    m = new Masonry()
  const posts: Blocker[] = []
  stampShell(m, mat)
  stampEntries(m, mat, posts)
  m.finish(root, 'Stamp · masonry and entrances')
  const wires = wireSpans(m, mat, posts)
  m.finish(root, 'Campus Drive · poles')
  root.add(wires)
  scene.add(root)
  setNorthActive(true)
  let disposed = false
  return {
    blocked(x: number, z: number, r: number) {
      if (disposed) return false
      if (footprintBlocked(x, z, r)) return true
      if (posts.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (r + p.radius) ** 2)) return true
      const offset = Math.abs(x - main.x)
      if (
        z >= -194.22 - r &&
        z <= -192.04 + r &&
        (Math.abs(offset - 1.64) < r + 0.038 || Math.abs(offset - 4.29) < r + 0.038)
      )
        return true
      if (
        Math.abs(z + 194.22) < r + 0.04 &&
        offset > 4.34 - r &&
        x > main.x - 11.9 - r &&
        x < main.x + 5.74 + r
      )
        return true
      return false
    },
    surface(x: number, z: number) {
      if (disposed) return
      if (z >= main.z - 0.5 && z <= -194.11 && x >= main.x - 11.84 && x <= main.x + 5.68) return main.y
      if (Math.abs(x - main.x) <= 4.33 && z > -194.11 && z <= -192.04)
        return 21.64 + ((main.y - 21.64) * (-192.04 - z)) / 2.07
      if (Math.abs(x - ground.x) < 1.6 && Math.abs(z - ground.z) < 1.1) return ground.y
      return undefined
    },
    update(_seconds: number) {
      mat.glass.emissive.setRGB(0.24, 0.16, 0.09).multiplyScalar(weather.night)
    },
    dispose() {
      if (disposed) return
      disposed = true
      setNorthActive(false)
      root.removeFromParent()
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose()
      })
      wires.material.dispose()
      for (const style of Object.values(mat)) {
        style.map?.dispose()
        style.dispose()
      }
      root.clear()
    },
  }
}
