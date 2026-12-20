import * as T from 'three'
import { elevation, seeded } from './world'
import outlines from './skyline.json' with { type: 'json' }
import { west, north, east, south, width, depth } from './extension'
import { weather } from './conditions'

// Resolve the county footprint by two corner controls, independently of
// the order a county refresh returns. Keep the distant silhouette available
// while the high detail district is absent, including after unloading.
const stamp = outlines.find(
  ({ outer }) =>
    outer.some(([x, z]) => x === -256.5 && z === -293.3) &&
    outer.some(([x, z]) => x === -160 && z === -207.8),
)
if (!stamp) throw new Error('Review Stamp ownership after skyline refresh')
export const stampOutline = stamp.outer
let northActive = false
let stampProxy: T.Mesh | undefined
export function setNorthActive(active: boolean) {
  northActive = active
  if (stampProxy) stampProxy.visible = !active
}

// The extended grounds meet several previously decorative skyline buildings.
// Keep their original polygon, so paths in concave recesses stay walkable.
const fringe = outlines
  .map(({ outer }) => {
    const bounds = new T.Box2().setFromPoints(outer.map(([x, z]) => new T.Vector2(x, z)))
    return { outer, min: bounds.min, max: bounds.max }
  })
  .filter(({ min, max }) => min.x < east && max.x > west && min.y < south && max.y > north)
export function fringeBlocked(x: number, z: number, r: number) {
  for (const { min, max, outer } of fringe) {
    if (northActive && outer === stampOutline) continue
    if (x < min.x - r || x > max.x + r || z < min.y - r || z > max.y + r) continue
    let inside = false
    for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) {
      const [a, b] = outer[j],
        [c, d] = outer[i]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
      const dx = c - a,
        dz = d - b
      const t = T.MathUtils.clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < r * r) return true
    }
    if (inside) return true
  }
  return false
}

// Beyond the surveyed crop the relief eases into a broad eastward slope.
// It never contributes to player movement, seats, pathing, or the measured grade.
function hill(x: number, z: number) {
  const distance = Math.max(west - x, x - east, north - z, z - south)
  const slope =
    7 - 19 * Math.tanh((x - 10) * 0.00174) + Math.sin(x * 0.025 + z * 0.01) * 2.9 + Math.sin(z * 0.022) * 2.5
  return T.MathUtils.lerp(elevation(x, z), slope, T.MathUtils.smoothstep(distance, 6, 111))
}

// Keep the air clear through the entire Mall. Merge the distant skyline
// into the sky before the far clip. Range stays constant on a head turn.
export const skylineFog = `
#ifdef USE_FOG
  vFogDepth = length(mvPosition.xyz);
  vFogDepth *= 1. + 3.2 * smoothstep(445., 1030., vFogDepth);
#endif`

export function createBackdrop(scene: T.Scene, turf: T.Texture, edge: [number, number][]) {
  const season = { value: new T.Vector4() }
  const pos: number[] = [],
    idx: number[] = [],
    uv: number[] = []
  const cx = west + width / 2,
    cz = north + depth / 2
  edge.sort(([x, z], [u, v]) => Math.atan2(z - cz, x - cx) - Math.atan2(v - cz, u - cx))
  for (const r of [0, 9, 22, 39, 56, 78, 96, 120, 150, 195, 270, 360, 505, 850, 1200]) {
    const start = pos.length / 3
    edge.forEach(([a, b], i) => {
      const x = a + (r * (a - cx)) / (width / 2),
        z = b + (r * (b - cz)) / (depth / 2)
      pos.push(x, hill(x, z), z)
      uv.push(x * 0.022, z * 0.022)
      if (start) {
        const k = start + i,
          j = start + ((i + 1) % edge.length)
        idx.push(k - edge.length, j - edge.length, k, j - edge.length, j, k)
      }
    })
  }
  const ground = new T.BufferGeometry()
  ground.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  ground.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  ground.setIndex(idx)
  ground.computeVertexNormals()
  const grass = new T.MeshLambertMaterial({ map: turf })
  grass.onBeforeCompile = (s) => {
    s.uniforms.uWeather = season
    s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', skylineFog)
    s.fragmentShader =
      'uniform vec4 uWeather;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec3 wear=texture2D(map,vMapUv).rgb;
     vec3 lawn=mix(vec3(.042,.085,.023),vec3(.14,.087,.034),uWeather.y);
     diffuseColor.rgb=mix(lawn,vec3(.54,.59,.65),uWeather.z)*(.52+1.24*wear.g+.7*texture2D(map,vMapUv*.15).r);
   `,
      )
  }
  scene.add(new T.Mesh(ground, grass))

  // The building layer is deliberately coarse. Each wall knows its distance
  // from the nearest corner, so windows stop at the correct edge even on wings.
  const vertices: number[] = [],
    faces: number[] = []
  const put = (p: T.Vector2, y: number, u: number, v: number) => {
    vertices.push(p.x, y, p.y)
    faces.push(u, v)
  }
  // Build Stamp last, then split off its triangles so the merged skyline
  // need not be rebuilt (or re-uploaded) on each district transition.
  let stampStart = 0
  for (const { h, outer, gable } of [...outlines.filter((b) => b !== stamp), stamp!]) {
    if (outer === stampOutline) stampStart = vertices.length / 3
    const ring = outer.map(([x, z]) => new T.Vector2(x, z))
    const bounds = new T.Box2().setFromPoints(ring)
    const c = bounds.getCenter(new T.Vector2())
    const top = hill(c.x, c.y) + h
    let longest = 0
    const axis = new T.Vector2()
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length],
        width = p.distanceTo(q)
      if (width > longest) {
        axis.set(p.y - q.y, q.x - p.x).normalize()
        longest = width
      }
      const count = Math.max(1, Math.round(width / 3.45)),
        bottom = top - h - 16
      put(p, bottom, 0, h + 16)
      put(p, top, 0, 0)
      put(q, top, count, 0)
      put(p, bottom, 0, h + 16)
      put(q, top, count, 0)
      put(q, bottom, count, h + 16)
    })
    const project = (p: T.Vector2) => axis.dot(p)
    const center = project(c),
      half = Math.max(...ring.map((p) => Math.abs(project(p) - center)), 0.1)
    const rise = gable ? Math.min(4, half * 0.34) : 0
    // Close gable ends, including an edge which crosses the ridge. These
    // former skyline silhouettes are visible at street level on the new map.
    if (rise > 0) {
      const cap = (p: T.Vector2, q: T.Vector2) => {
        const lift = (a: T.Vector2) => rise * (1 - Math.abs(project(a) - center) / half)
        put(p, top, 0, -1)
        put(q, top, 0, -1)
        put(q, top + lift(q), 0, -1)
        put(p, top, 0, -1)
        put(q, top + lift(q), 0, -1)
        put(p, top + lift(p), 0, -1)
      }
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length],
          a = project(p) - center,
          b = project(q) - center
        if (a * b < 0) {
          const crest = p.clone().lerp(q, a / (a - b))
          cap(p, crest)
          cap(crest, q)
        } else cap(p, q)
      })
    }
    // Split each roof triangle at the ridge, preserving concavities.
    for (const tri of T.ShapeUtils.triangulateShape(ring, [])) {
      const corners = tri.map((i) => ring[i])
      const draw = (p: T.Vector2) => put(p, top + rise * (1 - Math.abs(project(p) - center) / half), -1, -1)
      if (!rise) {
        corners.forEach(draw)
        continue
      }
      for (const sign of [-1, 1]) {
        const clip: T.Vector2[] = []
        corners.forEach((p, i) => {
          const q = corners[(i + 1) % 3]
          const a = sign * (project(p) - center),
            b = sign * (project(q) - center)
          if (a >= 0) clip.push(p)
          if (a * b < 0) clip.push(p.clone().lerp(q, a / (a - b)))
        })
        for (let i = 1; i + 1 < clip.length; i++) {
          draw(clip[0])
          draw(clip[i])
          draw(clip[i + 1])
        }
      }
    }
  }
  const proxy = new T.BufferGeometry()
  proxy.setAttribute('position', new T.Float32BufferAttribute(vertices.splice(stampStart * 3), 3))
  proxy.setAttribute('uv', new T.Float32BufferAttribute(faces.splice(stampStart * 2), 2))
  proxy.computeVertexNormals()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(faces, 2))
  geo.computeVertexNormals()
  const walls = new T.MeshLambertMaterial({ side: T.DoubleSide })
  walls.defines = { USE_UV: 1 }
  walls.onBeforeCompile = (s) => {
    s.uniforms.uWeather = season
    s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', skylineFog)
    s.fragmentShader =
      'uniform vec4 uWeather;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    float roof=step(vUv.y,-.5);
    vec2 cell=vec2(vUv.x,(vUv.y-.42)/3.76);
    vec2 d=abs(fract(cell)-.5);
    // Pixel-footprint filtering keeps each sash and rail visible at the
    // appropriate mean coverage beyond the point where bars are resolvable.
    vec2 footprint=fwidth(cell);
    vec2 aa=clamp(footprint*.58,vec2(.006),vec2(.214));
    vec2 unresolved=smoothstep(vec2(.26),vec2(.81),footprint);
    vec2 span=vec2(.174,.278);
    vec2 paneCoverage=mix(1.-smoothstep(span-aa,span+aa,d),span*2.,unresolved);
    span=vec2(.197,.302);
    vec2 trimCoverage=mix(1.-smoothstep(span-aa,span+aa,d),span*2.,unresolved);
    float windowPane=paneCoverage.x*paneCoverage.y*(1.-roof);
    float frame=trimCoverage.x*trimCoverage.y;
    vec3 limestone=vec3(.63,.59,.51);
    vec2 blocks=vec2(vUv.x*15.,vUv.y*12.35);
    blocks.x+=.5*floor(blocks.y);
    vec2 mortar=smoothstep(vec2(.392),vec2(.49),abs(fract(blocks)-.5));
    float lod=1.-smoothstep(.13,.59,max(15.*footprint.x,fwidth(blocks.y)));
    vec3 brick=vec3(.23,.074,.044)+mix(.016,.086*mortar.y+.04*mortar.x,lod);
    brick=mix(brick,limestone,1.-smoothstep(.23,.48,vUv.y));
    vec2 windowGrid=abs(fract(vec2(cell.x*11.5,cell.y*8.5))-.5);
    float bars=smoothstep(.429,.49,max(windowGrid.x,windowGrid.y));
    bars=mix(bars,.119,smoothstep(.15,.59,max(footprint.x*11.5,footprint.y*8.5)));
    float room=fract(sin(dot(floor(cell),vec2(19.26,1.913)))*1158.);
    float readable=1.-max(unresolved.x,unresolved.y);
    float lit=mix(.31,step(.69,room),readable);
    float windowY=1.-fract(cell.y);
    float shade=(1.-smoothstep(.24,.30,room))*smoothstep(.58-aa.y,.58+aa.y,windowY);
    vec3 pane=mix(vec3(.054,.084,.108),limestone*.76,bars);
    vec3 slate=mix(vec3(.066,.071,.079),vec3(.6,.65,.69),uWeather.z);
    diffuseColor.rgb=mix(mix(mix(brick,limestone,frame),pane,windowPane),slate,roof);
    vec3 noon=mix(vec3(.108,.13,.152),vec3(.19,.18,.151),shade*readable);
    noon*=1.+readable*((windowY-.5)*.63+.19*(room-.5));
    vec3 evening=vec3(.015,.021,.033)+lit*vec3(.44,.257,.119);
    totalEmissiveRadiance+=mix(noon,evening,uWeather.w)*windowPane*(1.-bars);
  `,
      )
  }
  stampProxy = new T.Mesh(proxy, walls)
  stampProxy.visible = !northActive
  scene.add(new T.Mesh(geo, walls), stampProxy)
  return () => {
    season.value.set(weather.autumn, weather.winter, weather.snow, weather.night)
  }
}

// Reuse the same leaf material as the local trees. Two crossing sprays and
// a tilted crown are sufficient for trees hundreds of metres from the camera.
export function skylineTrees(scene: T.Scene, material: T.Material, bough: T.BufferGeometry) {
  const rng = seeded(2912)
  const matrix = new T.Object3D(),
    tint = new T.Color()
  const cards = new T.InstancedMesh(new T.PlaneGeometry(), material, 14400)
  // Near the crop these sprays can subtend tens of degrees. A single
  // tilted plane reads as a sharp slash when seen edge on. Give nearby
  // crowns relief at authoring time, with no change on a camera turn.
  const boundary: { matrix: T.Matrix4; color: T.Color }[] = []
  let n = 0
  const boxes = outlines.map((b) => new T.Box2().setFromPoints(b.outer.map(([x, z]) => new T.Vector2(x, z))))
  const p = new T.Vector2()
  for (let i = 0; i < 4800; i++) {
    const x = rng() * 1420 - 700,
      z = rng() * 1030 - 515
    if (x > west - 4 && x < east + 4 && z > north - 4 && z < south + 4) continue
    p.set(x, z)
    if (boxes.some((b) => b.containsPoint(p))) continue
    const size = 9 + rng() * 14,
      angle = rng() * 3.14,
      y = hill(x, z)
    const change = rng() * 0.92
    const near = Math.max(west - x, x - east, north - z, z - south) < 66
    for (let j = 0; j < 3; j++) {
      matrix.position.set(x, y + size * (j === 2 ? 0.63 : 0.39), z)
      matrix.scale.set(size, size * 0.94, near ? size : 1)
      matrix.rotation.set(j === 2 ? -0.63 : -0.19, angle + j * 1.08, rng() - 0.5, 'YXZ')
      matrix.updateMatrix()
      tint.setRGB(rng() - 0.46, rng() - 0.52, change)
      if (near) boundary.push({ matrix: matrix.matrix.clone(), color: tint.clone() })
      else {
        cards.setMatrixAt(n, matrix.matrix)
        cards.setColorAt(n++, tint)
      }
    }
  }
  const crowns = new T.InstancedMesh(bough, material, boundary.length)
  crowns.name = 'Boundary crowns'
  boundary.forEach(({ matrix, color }, i) => {
    crowns.setMatrixAt(i, matrix)
    crowns.setColorAt(i, color)
  })
  cards.count = n
  scene.add(cards, crowns)
}
