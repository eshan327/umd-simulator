import * as T from 'three'
import { Masonry, type Point } from './archMesh'
import { elevation } from './world'
import { type createLand } from './land'

// Local +Z is the front of the bike. The wheel contact patches are 1.06 m apart.
function bicycle() {
  const parts = new Masonry()
  const trim = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.24 })
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.36 })
  const rubber = 0x191c20,
    steel = 0x9ca5ab,
    black = 0x343942
  const rod = (color: number, a: Point, b: Point, r: number) => {
    parts.rod(color === 0xffffff ? paint : trim, color, a, b, r, 5)
  }
  const ring = (color: number, r: number, t: number, x: number, y: number, z: number, n = 20) => {
    const wheel = new T.TorusGeometry(r, t, 5, n)
    parts.geometry(trim, color, wheel.rotateY(Math.PI / 2).translate(x, y, z))
  }
  for (const z of [-0.53, 0.53]) {
    ring(rubber, 0.324, 0.023, 0, 0.347, z, 24)
    ring(steel, 0.297, 0.009, 0, 0.347, z, 24)
    rod(black, [-0.065, 0.347, z], [0.065, 0.347, z], 0.033)
    // Paired spokes span the hub without separate draw calls.
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 6,
        s = 0.302 * Math.sin(a),
        c = 0.302 * Math.cos(a)
      rod(steel, [0.016, 0.347 + s, z + c], [-0.016, 0.347 - s, z - c], 0.0029)
    }
    parts.box(trim, 0xdf9835, 0, 0.53, z, 0.014, 0.061, 0.023)
  }
  const white = 0xffffff
  const seat: Point = [0, 0.822, -0.203],
    crank: Point = [0, 0.291, -0.055],
    head: Point = [0, 0.89, 0.367]
  const fork: Point = [0, 0.738, 0.412]
  rod(white, seat, head, 0.021)
  rod(white, crank, fork, 0.028)
  rod(white, seat, crank, 0.024)
  rod(white, fork, head, 0.032)
  // Stay pairs, fork, rubber grips, opposing pedal cranks and tread blocks.
  for (const s of [-1, 1]) {
    const hub: Point = [0.056 * s, 0.347, -0.53]
    rod(white, seat, hub, 0.012)
    rod(white, crank, hub, 0.014)
    rod(white, [0.052 * s, 0.347, 0.53], fork, 0.016)
    rod(black, [0, 1.033, 0.402], [s * 0.211, 1.054, 0.374], 0.014)
    rod(rubber, [s * 0.186, 1.053, 0.375], [s * 0.293, 1.057, 0.349], 0.021)
    rod(steel, [s * 0.072, 0.291, -0.055], [s * 0.082, 0.291 + s * 0.111, -0.055 + s * 0.125], 0.012)
    parts.box(trim, rubber, s * 0.13, 0.291 + s * 0.111, -0.055 + s * 0.125, 0.09, 0.019, 0.064)
    rod(black, [0.065, 0.347 + s * 0.042, -0.53], [0.065, 0.291 + s * 0.096, -0.055], 0.006)
  }
  ring(black, 0.097, 0.012, 0.066, 0.291, -0.055, 12)
  ring(steel, 0.045, 0.009, 0.066, 0.347, -0.53, 10)
  rod(steel, head, [0, 1.033, 0.32], 0.019)
  rod(black, [0, 1.033, 0.32], [0, 1.033, 0.402], 0.016)
  rod(black, seat, [0, 0.962, -0.233], 0.018)
  const saddle = new T.SphereGeometry(1, 8, 5).scale(0.086, 0.032, 0.129)
  parts.geometry(trim, rubber, saddle.translate(0, 0.964, -0.222))
  parts.box(trim, 0xb8211a, 0, 0.907, -0.269, 0.062, 0.035, 0.014)
  // A coated lock through the down tube and around the front upright.
  const lock = new T.TorusGeometry(0.125, 0.013, 5, 14).rotateX(Math.PI / 2).scale(1.04, 1, 0.74)
  parts.geometry(trim, 0x252833, lock.translate(-0.066, 0.697, 0.371))
  parts.box(trim, 0xe9ac35, -0.081, 0.698, 0.282, 0.107, 0.03, 0.03)
  const group = new T.Group()
  parts.finish(group, 'Locked bicycle')
  return { meshes: group.children as T.Mesh[], paint }
}

type Bounds = { x: number; z: number; width: number; depth: number }
export function bikeParking(
  scene: T.Scene,
  land: ReturnType<typeof createLand>,
  racks: T.Matrix4[],
  blocks: Bounds[],
) {
  const bikes: { matrix: T.Matrix4; color: number }[] = []
  const pad = new Masonry()
  const concrete = new T.MeshStandardMaterial({ roughness: 0.89, vertexColors: true })
  // A row runs laterally across the front of each building except at Skinner,
  // where it follows the side walk north to south, to the right of the stairs.
  function row(x: number, z: number, colors: number[], alongZ = false, apron = false) {
    const yaw = alongZ ? Math.PI / 2 : 0
    for (const [index, color] of colors.entries()) {
      const X = x + (alongZ ? 0 : index * 1.05),
        Z = z + (alongZ ? index * 1.05 : 0)
      const y = elevation(X, Z) + (apron ? 0.056 : 0)
      if (apron) {
        // Fit the apron to the sloping verge without floating the far edge.
        const slab = new T.BoxGeometry(alongZ ? 2.36 : 1.04, 0.21, alongZ ? 1.04 : 2.25)
        slab.translate(X, -0.105, Z)
        const pos = slab.getAttribute('position')
        for (let i = 0; i < pos.count; i++)
          pos.setY(i, pos.getY(i) + elevation(pos.getX(i), pos.getZ(i)) + 0.056)
        slab.computeVertexNormals()
        pad.geometry(concrete, 0xc0b8ab, slab)
      }
      racks.push(new T.Matrix4().makeRotationY(yaw).setPosition(X, y, Z))
      land.shade(X, Z, 0.74, 0.47)
      const width = color ? 0.55 : 0.09,
        depth = color ? 1.82 : 0.86
      const side = color ? (index % 2 ? -0.144 : 0.144) : 0
      blocks.push({
        x: X + (alongZ ? 0 : side),
        z: Z + (alongZ ? -side : 0),
        width: alongZ ? depth : width,
        depth: alongZ ? width : depth,
      })
      if (!color) continue
      const sign = index % 2 ? -1 : 1
      const contact = (dist: number) => elevation(X + (alongZ ? dist : 0), Z + (alongZ ? 0 : dist))
      const slope = (contact(0.53) - contact(-0.53)) / 1.06
      const matrix = new T.Matrix4()
        .makeRotationY(yaw + (sign === 1 ? 0 : Math.PI))
        .multiply(new T.Matrix4().makeRotationX(-sign * Math.atan(slope)))
        .multiply(new T.Matrix4().makeRotationZ(0.081))
        .setPosition(X + (alongZ ? 0 : sign * 0.177), y, Z - (alongZ ? sign * 0.177 : 0))
      bikes.push({ matrix, color })
      for (const d of [-0.53, 0.53])
        land.shade(X + (alongZ ? d : side), Z + (alongZ ? -side : d), 0.39, 0.73)
    }
  }
  row(49.77, 141.69, [0, 0, 0, 0], true, true) // Skinner
  row(-190.16, -70.25, [0x385f79, 0, 0xc04431, 0], false, true) // Jiménez
  row(110.9, -81.12, [0, 0x42654d, 0xeeb34d, 0]) // Symons
  row(-192, 23.75, [0, 0xb33a33, 0, 0, 0x277e90, 0]) // Library
  row(-192, -24.25, [0, 0, 0, 0, 0, 0])
  pad.finish(scene, 'Bike parking · concrete strips')
  const { meshes, paint } = bicycle()
  for (const part of meshes) {
    const copy = new T.InstancedMesh(part.geometry, part.material, bikes.length)
    copy.name = part.name
    copy.castShadow = true
    copy.receiveShadow = true
    const painted = part.material === paint
    bikes.forEach(({ matrix, color }, i) => {
      copy.setMatrixAt(i, matrix)
      if (painted) copy.setColorAt(i, new T.Color(color))
    })
    scene.add(copy)
  }
}
