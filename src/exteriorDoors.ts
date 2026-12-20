import * as T from 'three'
import type { Opening } from './doorFrame'
import { weather } from './conditions'
import { buildings } from './campus'
import { Masonry, type materials } from './archMesh'

/** Inward-facing yaw at the center of the finished sill. Coordinates are in world metres. */
export type ExteriorDoor = {
  id: string
  opening?: Opening
  code: string
  floor: string
  x: number
  y: number
  z: number
  yaw: number
  halfWidth: number
  height: number
  amount: number
  open: (amount: number) => void
}

type Palette = ReturnType<typeof materials>
type Site = {
  x: number
  z: number
  angle: number
  originY?: number
  depth?: number
  width?: number
  eave?: number
}
// Both facings are built into one leaf. Opposite jambs use a half turn so the
// same two instanced draws serve the district, including reflected views.
function casing(code: string) {
  if (code === 'ESJ') return 0x3b484e
  if (code === 'MCK') return 0x40453f
  if (code === 'CHC' || code === 'JMZ') return 0xbdb8aa
  return 0xece9de
}
function leaf(m: Palette) {
  const b = new Masonry()
  // The stencil pass supplies the actual lobby or Mall. Keep only a light
  // tint and the scene's specular highlight on the two faces of the glass.
  const glazing = new T.MeshStandardMaterial({
    name: 'Entrance glazing',
    color: 0xc4dcdf,
    roughness: 0.133,
    transparent: true,
    opacity: 0.139,
    depthWrite: false,
  })
  const frame = 0xffffff
  const h = 2.4
  for (const u of [0.039, 0.958]) b.box(m.solid, frame, 0, h * 0.5, u, 0.073, h - 0.029, 0.076)
  for (const [y, t] of [
    [0.143, 0.259],
    [0.883, 0.079],
    [2.341, 0.092],
  ])
    b.box(m.solid, frame, 0, y, 0.499, 0.068, t, 0.857)
  for (const s of [-1, 1]) {
    b.box(m.metal, 0xab8f62, s * 0.035, 0.131, 0.499, 0.009, 0.195, 0.839)
    b.box(m.metal, 0x9e9886, s * 0.056, 2.266, 0.235, 0.068, 0.091, 0.361)
    b.rod(m.metal, 0xcdc7a4, [s * 0.112, 0.921, 0.883], [s * 0.112, 1.36, 0.883], 0.018, 8)
    for (const y of [0.974, 1.309])
      b.rod(m.metal, 0xbda46d, [s * 0.019, y, 0.883], [s * 0.112, y, 0.883], 0.015, 8)
    for (const y of [0.987, 1.05]) b.box(m.metal, 0xe8e3d4, s * 0.013, y, 0.493, 0.005, 0.013, 0.821)
  }
  for (const [y, h] of [
    [0.56, 0.59],
    [1.61, 1.39],
  ]) {
    b.front(glazing, 0xc6d3d2, 0.009, y, 0.5, 0.864, h)
    b.face(
      glazing,
      0xc6d3d2,
      [
        [-0.009, y - h / 2, 0.068],
        [-0.009, y - h / 2, 0.932],
        [-0.009, y + h / 2, 0.932],
        [-0.009, y + h / 2, 0.068],
      ],
      [
        [18, 0],
        [19, 0],
        [19, 1],
        [18, 1],
      ],
    )
  }
  const group = new T.Group()
  b.finish(group, 'Door leaf')
  return group.children as T.Mesh[]
}
export function exteriorDoors(scene: T.Scene, m: Palette) {
  const doors: ExteriorDoor[] = []
  weather.entries = []
  const moving: T.InstancedMesh[] = []
  const transform = new T.Object3D()
  const trim = (
    b: Masonry,
    site: Site,
    code: string,
    front: number,
    y: number,
    halfWidth: number,
    height: number,
    floor?: string,
    opening?: Opening,
  ) => {
    const { x, z, angle } = site,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const i = doors.length * 2
    const frame = casing(code)
    // The sill, hinges, closer housing and stop remain fixed. The opaque
    // backing is recessed so an exterior clip plane can expose the passage.
    // A recessed room projection remains behind the glazed leaves when
    // the lobby stencil is inactive. The crossing clips it from inside.
    b.front(m.glass, 0xffffff, front - 0.083, y + height / 2, 0, halfWidth * 2 + 0.022, height)
    b.box(m.metal, frame, front, y + height + 0.044, 0, 0.153, 0.093, halfWidth * 2 + 0.176)
    b.box(m.metal, 0xbdb6a4, front, y + 0.01, 0, 0.261, 0.021, halfWidth * 2 + 0.097)
    for (const edge of [-1, 1]) {
      const u = edge * (halfWidth + 0.046)
      b.box(m.metal, frame, front, y + height / 2, u, 0.135, height, 0.09)
      for (const v of [0.25, 1.15, height - 0.27]) {
        b.rod(
          m.metal,
          0xb9b39c,
          [front + 0.038, y + v, u - edge * 0.046],
          [front + 0.038, y + v + 0.117, u - edge * 0.046],
          0.021,
          8,
        )
      }
    }
    const floorY = y + (site.originY ?? 0)
    const level = floor ?? buildings.find((b) => b.code === code)!.entryFloor
    const item: ExteriorDoor = {
      code,
      id: opening?.id ?? code + '-' + level,
      opening,
      floor: level,
      x: x + front * c,
      y: floorY,
      z: z - front * s,
      yaw: Math.atan2(c, -s),
      halfWidth,
      height,
      amount: -1,
      open(amount) {
        amount = T.MathUtils.clamp(amount, 0, 1)
        if (item.amount === amount) return
        item.amount = amount
        for (let j = 0; j < 2; j++) {
          const side = j === 0 ? -1 : 1
          transform.position.set(item.x + s * side * halfWidth, item.y, item.z + c * side * halfWidth)
          transform.rotation.y = angle + j * Math.PI - side * amount * 1.555
          transform.scale.set(1, height / 2.4, halfWidth)
          transform.updateMatrix()
          for (const mesh of moving) {
            mesh.setMatrixAt(i + j, transform.matrix)
            mesh.instanceMatrix.needsUpdate = true
          }
        }
      },
    }
    weather.entries.push({
      x: item.x,
      z: item.z,
      s: c,
      c: -s,
      half: (site.width ?? 14.2) * 0.5,
      depth: site.depth ?? 3.63,
      top: site.eave ? site.eave - 0.83 : item.y + (code === 'MCK' ? 4.36 : 3.21),
    })
    doors.push(item)
  }
  function finish() {
    for (const mesh of leaf(m)) {
      const instance = new T.InstancedMesh(mesh.geometry, mesh.material, doors.length * 2)
      instance.name = 'Campus entrances · articulated door pairs'
      if (mesh.material === m.solid)
        doors.forEach(({ code }, i) => {
          const paint = new T.Color(casing(code))
          instance.setColorAt(i * 2, paint)
          instance.setColorAt(i * 2 + 1, paint)
        })
      instance.castShadow = !Array.isArray(mesh.material) && !mesh.material.transparent
      instance.receiveShadow = true
      instance.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(instance)
      moving.push(instance)
    }
    for (const door of doors) door.open(0)
  }
  // Collision is deliberately conservative during the swing. Once both
  // leaves have moved out of the way, open a channel just past the sill.
  function passage(x: number, z: number, r: number) {
    for (const d of doors) {
      if (d.amount < 0.01 || Math.abs(x - d.x) > 2.5 || Math.abs(z - d.z) > 2.5) continue
      const dx = x - d.x,
        dz = z - d.z,
        c = Math.cos(d.yaw),
        s = Math.sin(d.yaw)
      const across = dx * c - dz * s,
        depth = dx * s + dz * c
      if (depth < -0.34 || depth > 1.24 || Math.abs(across) > d.halfWidth + 0.15) continue
      const swing = d.amount * 1.555
      const w = d.halfWidth - Math.cos(swing) * d.halfWidth
      if (depth < Math.sin(swing) * d.halfWidth + r && Math.abs(across) > w - r - 0.04) return false
      if (depth < 0.81 && Math.abs(across) < d.halfWidth - r - 0.03) return true
    }
  }
  return { doors, trim, finish, passage }
}
export type DoorAssembly = ReturnType<typeof exteriorDoors>
