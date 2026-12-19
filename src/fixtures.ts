import { siteFurniture } from './siteFurniture'
import { odkGarden } from './odkGarden'
import { bays, setback } from './walkFinishes'
import { angle, world } from './basinGrade'
import { bikeParking } from './bikeParking'
import { terrapin, marker } from './terrapin'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type createLand } from './land'
import { elevation, type Seat } from './world'

const v = T.Vector3
const pi = Math.PI
const box = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  new T.BoxGeometry(w, h, d).translate(x, y, z)
const tube = (r: number, p: number[][]) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([x, y, z]) => new v(x, y, z))), p.length * 3, r, 6, false)
function bench() {
  const g: T.BufferGeometry[] = []
  // Powder-coated rolled slats, a curved front rail and return legs on both ends.
  for (let i = 0; i < 15; i++) {
    const a = (i - 7) / 7
    g.push(box(0, 0.462 - 0.041 * a ** 6, a * 0.283, 1.89, 0.026, 0.024))
  }
  for (const side of [-1, 1]) {
    const x = 0.857 * side
    g.push(
      tube(0.023, [
        [x, -0.095, -0.251],
        [x, 0.457, -0.276],
        [x, 0.608, -0.219],
        [x, 0.635, 0],
        [x, 0.608, 0.219],
        [x, 0.457, 0.276],
        [x, -0.095, 0.251],
      ]),
    )
    g.push(box(x, 0.4, 0, 0.054, 0.065, 0.58))
    for (const z of [-0.254, 0.254]) g.push(box(x, 0.018, z, 0.095, 0.044, 0.09))
  }
  for (const z of [-0.235, 0.235]) g.push(box(0, 0.361, z, 1.73, 0.046, 0.032))
  return mergeGeometries(g)
}
type Bounds = { x: number; z: number; width: number; depth: number }
export function fixtures(scene: T.Scene, land: ReturnType<typeof createLand>) {
  const blocks: Bounds[] = [],
    seats: Seat[] = []
  const iron = new T.MeshStandardMaterial({ color: 0x272e2c, metalness: 0.47, roughness: 0.39 })
  const group = (g: T.BufferGeometry, points: T.Matrix4[], material: T.Material = iron) => {
    const mesh = new T.InstancedMesh(g, material, points.length)
    points.forEach((p, i) => mesh.setMatrixAt(i, p))
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  const at = (x: number, z: number, a = 0) =>
    new T.Matrix4().makeRotationY(a).setPosition(x, land.surface(x, z) ?? elevation(x, z), z)
  const benches: T.Matrix4[] = [],
    racks: T.Matrix4[] = []
  function placeBench(x: number, z: number, side: number, a: number) {
    benches.push(at(x, z, a))
    blocks.push({ x, z, width: 1.91, depth: 0.61 })
    land.shade(x, z, 1.19, 0.63)
    for (const dx of [-0.857, 0.857]) {
      land.shade(x + dx, z, 0.636, 0.392)
      for (const dz of [-0.254, 0.254])
        land.shade(
          x + Math.cos(a) * dx + Math.sin(a) * dz,
          z + Math.cos(a) * dz - Math.sin(a) * dx,
          0.322,
          0.86,
        )
    }
    const seat = {
      x,
      z,
      y: (land.surface(x, z) ?? elevation(x, z)) + 0.46,
      yaw: side === 1 ? 0 : pi,
      standX: x,
      standZ: z - 0.88 * side,
    }
    seats.push(seat)
  }
  for (const side of [1, -1]) {
    for (const u of bays) {
      const { x, z } = world(u, side * setback)
      placeBench(x, z, side, angle)
    }
    for (const x of [-155, -125, -82, -55, 3, 24, 65, 108, 134]) placeBench(x, side * 43.3 - 2, side, 0)
  }
  siteFurniture(scene, land, blocks)
  const bed = odkGarden(scene)
  blocks.push(bed)
  for (let k = -4; k <= 4; k++)
    for (const sign of [-1, 1]) {
      land.shade(bed.x + k, bed.z + sign * 1.966, 0.82, 0.53)
      land.shade(bed.x + sign * 4.052, bed.z + 0.46 * k, 0.61, 0.51)
    }
  bikeParking(scene, land, racks, blocks)
  group(bench(), benches)
  group(
    tube(0.02413, [
      [0, -0.1, -0.39],
      [0, 0.61, -0.39],
      [0, 0.84, -0.265],
      [0, 0.874, 0],
      [0, 0.84, 0.265],
      [0, 0.61, 0.39],
      [0, -0.1, 0.39],
    ]),
    racks,
  )
  // Recessed slot drains sit on the brick aprons at the two ends of the fountain.
  const drains: T.BufferGeometry[] = []
  for (const [x, z] of [
    [-0.53, -2.6],
    [74.11, -3.68],
  ]) {
    for (let j = 0; j < 101; j++) {
      const oz = z + (j - 50) * 0.052,
        h = elevation(x, z)
      drains.push(box(x + (oz - z) * 0.01447, h + 0.012, oz, 0.143, 0.027, 0.025))
    }
  }
  const grates = new T.Mesh(mergeGeometries(drains), iron)
  grates.receiveShadow = true
  scene.add(grates)
  terrapin(scene)
  blocks.push(marker)
  land.shade(marker.x, marker.z, 1.86, 0.75)
  land.bake()
  function blocked(x: number, z: number, r: number) {
    return blocks.some((b) => Math.abs(x - b.x) < r + b.width * 0.5 && Math.abs(z - b.z) < r + b.depth * 0.5)
  }
  return { blocked, seats }
}
