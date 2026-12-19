import * as T from 'three'
import { Masonry, pattern } from './archMesh'
import { courtFlags } from './courtFlags'
import { elevation } from './world'
import type { createLand } from './land'

type Bounds = { x: number; z: number; width: number; depth: number }
type Land = ReturnType<typeof createLand>

function turned(profile: number[][], sides = 18) {
  return new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    sides,
  )
}

// Model 242-style pairs from campus exterior standard 32.33.23.
// Each curved lid has a real central opening. The recycling liner is
// visible through the slots and the smaller bottle opening.
function pair() {
  const b = new Masonry()
  const finish = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.26, roughness: 0.52 })
  const iron = 0x272c2d
  for (const side of [-1, 1]) {
    const x = side * 0.377
    const paint = side > 0 ? 0x22567d : iron
    const profile = (color: number, points: number[][]) =>
      b.geometry(finish, color, turned(points, 18).translate(x, 0, 0))
    profile(0x15181b, [
      [0, 0.109],
      [0.279, 0.109],
      [0.279, 0.774],
      [0.273, 0.78],
      [0.266, 0.774],
      [0.266, 0.136],
      [0, 0.136],
    ])
    profile(paint, [
      [0.22, -0.056],
      [0.268, -0.056],
      [0.268, 0.045],
      [0.323, 0.063],
      [0.323, 0.111],
      [0.292, 0.119],
      [0.271, 0.119],
    ])
    for (let i = 0; i < 28; i++) {
      b.geometry(
        finish,
        paint,
        new T.BoxGeometry(0.048, 0.715, 0.026)
          .translate(0, 0.433, 0.305)
          .rotateY((i * Math.PI) / 14)
          .translate(x, 0, 0),
      )
    }
    for (const y of [0.204, 0.669])
      profile(paint, [
        [0.281, y - 0.02],
        [0.299, y - 0.018],
        [0.299, y + 0.018],
        [0.281, y + 0.02],
      ])
    const bore = side > 0 ? 0.084 : 0.177
    profile(paint, [
      [0.291, 0.751],
      [0.334, 0.765],
      [0.34, 0.796],
      [0.336, 0.826],
      [0.319, 0.835],
      [bore + 0.046, 0.796],
      [bore, 0.768],
      [bore, 0.704],
      [bore + 0.009, 0.704],
      [bore + 0.009, 0.757],
      [0.313, 0.816],
      [0.315, 0.782],
      [0.291, 0.78],
    ])
    // A pale rolled edge distinguishes the narrower recycling opening.
    if (side > 0)
      profile(0xc1d1cd, [
        [bore + 0.022, 0.783],
        [bore + 0.002, 0.772],
        [bore - 0.002, 0.756],
      ])
  }
  for (const y of [0.144, 0.726]) b.box(finish, iron, 0, y, 0, 0.224, 0.05, 0.159)
  const holder = new T.Group()
  b.finish(holder, 'Trash and recycling')
  return holder.children[0] as T.Mesh
}

function retainingBrick() {
  const map = pattern(512, 512, (g, random) => {
    g.fillStyle = '#9c8776'
    g.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 20; row++)
      for (let j = -1; j < 8; j++) {
        const shade = random() * 28 - 14
        g.fillStyle = 'rgb(' + (137 + shade) + ',' + (73 + shade) + ',' + (52 + shade) + ')'
        g.fillRect(64 * j + (row % 2) * 32, 25.6 * row + 1, 61, 22.9)
      }
    for (let i = 0; i < 58000; i++) {
      g.fillStyle = random() > 0.5 ? 'rgba(240,224,208,.107)' : 'rgba(35,26,21,.19)'
      g.fillRect(random() * 512, random() * 512, 1, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88 })
}

export function siteFurniture(scene: T.Scene, land: Land, blocks: Bounds[]) {
  const b = new Masonry()
  const ground = (x: number, z: number) => land.surface(x, z) ?? elevation(x, z)
  const hardware = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.164, roughness: 0.63 })
  const wall = retainingBrick()
  function solid(x: number, z: number, width: number, depth: number) {
    blocks.push({ x, z, width, depth })
  }
  // A short concrete apron connects each pair to the neighboring walkway.
  const positions = [
    [-158, -56.21],
    [-40, -58.46],
    [20, -59.59],
    [115, -60.96],
    [-158, 55.14],
    [-40, 54.89],
    [20, 54.01],
    [115, 52.89],
  ]
  const bins = pair()
  const stations = new T.InstancedMesh(bins.geometry, bins.material, positions.length)
  stations.name = 'Mall paths · paired recycling and trash'
  stations.castShadow = stations.receiveShadow = true
  for (const [i, [x, z]] of positions.entries()) {
    const y = ground(x, z)
    const riser = 0.058
    const slab = new T.BoxGeometry(1.81, 0.16, 1.26, 4, 1, 4).translate(x, -0.08, z)
    const p = slab.attributes.position
    for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) + ground(p.getX(j), p.getZ(j)) + riser)
    slab.computeVertexNormals()
    b.geometry(hardware, 0xb9b1a4, slab)
    stations.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y + riser, z))
    solid(x, z, 1.44, 0.68)
    for (const du of [-0.377, 0.377]) land.shade(x + du, z, 0.809, 0.86)
  }
  scene.add(stations)

  // The two aluminum masts stand on the lawn returns by Miller's main stair.
  const anchors = []
  for (const side of [-1, 1]) {
    const x = 197.93,
      z = -5.05 + side * 9.2,
      y = ground(x, z)
    solid(x, z, 0.512, 0.512)
    land.shade(x, z, 0.776, 0.85)
    b.geometry(
      hardware,
      0xafa79c,
      turned([
        [0.283, -0.162],
        [0.283, 0.069],
        [0.246, 0.105],
        [0, 0.105],
      ]).translate(x, y, z),
    )
    b.geometry(
      hardware,
      0xb8bcb8,
      turned(
        [
          [0.184, 0.097],
          [0.169, 0.161],
          [0.118, 0.183],
          [0.082, 0.259],
          [0.079, 0.39],
          [0.044, 10.153],
          [0.077, 10.171],
          [0.077, 10.257],
          [0, 10.257],
        ],
        12,
      ).translate(x, y, z),
    )
    b.geometry(hardware, 0xbc8d45, new T.SphereGeometry(0.089, 10, 6).translate(x, y + 10.327, z))
    b.box(hardware, 0x818887, x, y + 1.378, z + 0.087, 0.052, 0.181, 0.051)
    for (const dx of [-0.015, 0.015])
      b.rod(hardware, 0xd0c7af, [x + dx, y + 1.376, z + 0.111], [x + dx, y + 10.227, z + 0.064], 0.0055, 5)
    for (const h of [8.862, 10.06]) b.rod(hardware, 0x858e88, [x, y + h, z], [x, y + h, z + 0.1], 0.018, 6)
    anchors.push({ x, y: y + 10.06, z })
  }
  courtFlags(scene, anchors)
  // Leave the crossing center clear and keep each post individually collidable.
  for (let i = -3.5; i <= 3.5; i++) {
    const z = -5.4 + i * 2.438,
      x = 194.02 + 0.023 * (z + 5.4),
      y = ground(x, z)
    solid(x, z, 0.434, 0.434)
    land.shade(x, z, 0.759, 0.91)
    b.geometry(
      hardware,
      0xc2bbae,
      turned(
        [
          [0.203, -0.118],
          [0.203, 0.469],
          [0.193, 0.49],
          [0.178, 0.499],
          [0.178, 0.562],
          [0.203, 0.577],
          [0.215, 0.607],
          [0.215, 0.771],
          [0.201, 0.805],
          [0.128, 0.818],
          [0, 0.825],
        ],
        14,
      ).translate(x, y, z),
    )
    b.geometry(
      hardware,
      0x746f68,
      turned(
        [
          [0.18, 0.51],
          [0.183, 0.518],
          [0.183, 0.546],
          [0.18, 0.554],
        ],
        14,
      ).translate(x, y, z),
    )
  }

  // The low returns meet the landings at Woods and Marie Mount.
  // End them before the through walks and the narrow side path west of MMH.
  function returnWall(x1: number, x2: number, z: number, level: number, fence: boolean) {
    const x = (x1 + x2) / 2,
      w = x2 - x1,
      depth = 0.369
    solid(x, z, w, 0.452)
    b.box(wall, 0xffffff, x, level - 0.791, z, w, 1.549, depth, 1.683)
    const count = Math.ceil(w / 1.167)
    for (let j = 0; j < count; j++) {
      const u = x1 + (w * (j + 0.5)) / count
      b.box(hardware, 0xc7b8a4, u, level + 0.027, z, w / count - 0.008, 0.089, depth + 0.077)
      land.shade(u, z, 0.904, 0.64)
    }
    if (!fence) return
    const intervals = Math.ceil((w - 0.197) / 0.158)
    const dark = 0x2b3032
    for (let j = 0; j <= intervals; j++) {
      const u = x1 + 0.099 + ((w - 0.198) * j) / intervals
      const gauge = j % 9 === 0 || j === intervals ? 0.039 : 0.019
      b.box(hardware, dark, u, level + 0.501, z, gauge, 0.874, gauge)
    }
    for (const h of [0.167, 0.927]) b.box(hardware, dark, x, level + h, z, w - 0.143, 0.037, 0.041)
  }
  returnWall(21.28, 30.14, 72.65, 7.16, false)
  returnWall(43.21, 51.89, 72.33, 7.16, false)
  returnWall(122.38, 125.05, 71.58, 4.626, true)
  returnWall(135.52, 141.62, 71.33, 4.626, true)
  b.finish(scene, 'Miller plaza and Mall paths · site details')
}
