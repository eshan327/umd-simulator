import * as T from 'three'
import { seeded } from './world.ts'
import { weather } from './conditions.ts'
import type { Tree } from './oaks'
import type { createLand } from './land'

// Collect leaves in windrows at pavement changes, over exposed roots and
// on the downslope side of the oak allees. Each patch gets a compact cached
// set of ground-conforming leaves. Only nearby patches enter the GPU buffer.
type Patch = {
  x: number
  z: number
  width: number
  depth: number
  angle: number
  n: number
  seed: number
  reachSq: number
  warmSq: number
  data?: Float32Array
}
export function leafBanks(scene: T.Scene, land: ReturnType<typeof createLand>, trees: Tree[]) {
  // Keep the shader's 21 m fade inside the refresh radius, including
  // the full diagonal of every rotated patch. The grid also gives an
  // upper bound on storage without evicting partly visible windrows.
  const cell = 16,
    fade = 21,
    step = 2
  const cells = new Map<number, { sites: Patch[]; capacity: number }>()
  const key = (i: number, j: number) => i + 1024 * j
  let capacity = 0
  const random = seeded(72612)
  function patch(x: number, z: number, width: number, depth: number, angle: number, n: number) {
    const reach = fade + step + Math.hypot(width, depth)
    const warm = reach + 4
    const p: Patch = {
      x,
      z,
      width,
      depth,
      angle,
      n: Math.round(n),
      seed: Math.floor(random() * 2147483646),
      reachSq: reach * reach,
      warmSq: warm * warm,
    }
    for (let i = Math.floor((x - warm) / cell); i <= Math.floor((x + warm) / cell); i++)
      for (let j = Math.floor((z - warm) / cell); j <= Math.floor((z + warm) / cell); j++) {
        const dx = Math.max(i * cell - x, 0, x - (i + 1) * cell),
          dz = Math.max(j * cell - z, 0, z - (j + 1) * cell)
        const d = dx * dx + dz * dz
        if (d > p.warmSq) continue
        const id = key(i, j)
        let block = cells.get(id)
        if (!block) {
          block = { sites: [], capacity: 0 }
          cells.set(id, block)
        }
        block.sites.push(p)
        if (d <= p.reachSq) {
          block.capacity += p.n
          capacity = Math.max(capacity, block.capacity)
        }
      }
  }
  for (const t of trees) {
    const r = t.scale
    patch(t.x, t.z, 3.98 * r, 3.18 * r, random() * 6, 413 * r)
    for (let i = 0; i < 6; i++) {
      const a = random() * Math.PI * 2
      const b = (0.91 + random() ** 2 * 6.7) * r
      patch(
        t.x + b * Math.cos(a),
        t.z + b * Math.sin(a),
        (0.61 + random() * 1.56) * r,
        (0.39 + random() * 0.64) * r,
        a + 1.37,
        Math.floor((31 + random() * 64) * r),
      )
    }
  }
  // The hard boundary comes from the same mask as the turf. Avoid scattering
  // leaves on the pond, stairs and open central lawn.
  for (const side of [-1, 1])
    for (let x = -187; x < 176; x += 0.96 + random() * 2.14) {
      const start = side * 47 - 1.7 - 0.01447 * x
      let hard = land.paved(x, start)
      for (let step = 1; step < 100; step++) {
        const z = start + step * side * 0.22
        const now = land.paved(x, z)
        if (now !== hard && random() < 0.77) {
          const sweep = 0.45 + random() ** 2 * 1.96
          patch(
            x,
            z - 0.11 * side,
            sweep,
            0.16 + random() * 0.53,
            (random() - 0.5) * 0.52,
            Math.round(sweep * (33 + random() * 72)),
          )
        }
        hard = now
      }
    }
  // The blade's folded halves are lit differently. The base and the
  // curled tip follow the slope along both axes, even on the steeper bank.
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.48, 0.008, 0, -0.098, 0.034, -0.182, 0.066, 0.024, 0.155, 0.536, 0.027, 0.014, -0.071, -0.015, 0],
      3,
    ),
  )
  geometry.setIndex([0, 4, 1, 0, 2, 4, 1, 4, 3, 4, 2, 3])
  // Match each cached patch's stride so we can copy a whole patch directly.
  const instances = new T.InstancedInterleavedBuffer(new Float32Array(capacity * 8), 8).setUsage(
    T.DynamicDrawUsage,
  )
  geometry.setAttribute('leafAt', new T.InterleavedBufferAttribute(instances, 4, 0))
  geometry.setAttribute('lean', new T.InterleavedBufferAttribute(instances, 4, 4))
  // A fixed up normal also works on the underside of a curled leaf.
  geometry.setAttribute(
    'normal',
    new T.Float32BufferAttribute([0, 1, 0, 0, 0.98, 0.2, 0, 0.96, -0.28, 0, 1, 0, 0, 1, 0], 3),
  )
  geometry.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      [0.73, 0.72, 0.55, 0.77, 0.74, 0.66, 1, 0.99, 0.97, 0.88, 0.85, 0.83, 0.65, 0.58, 0.41],
      3,
    ),
  )
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec4 leafAt,lean;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      float L=distance(leafAt.xz,cameraPosition.xz);
      vec3 local=position*leafAt.w*(1.-smoothstep(12.,${fade.toFixed(1)},L));
      vec2 offsets=mat2(cos(lean.z),sin(lean.z),-sin(lean.z),cos(lean.z))*local.xz;
      vec3 transformed=leafAt.xyz+vec3(offsets.x,dot(offsets,lean.xy)+local.y,offsets.y);
      vec3 bronze=mix(vec3(.182,.049,.009),vec3(.512,.143,.025),smoothstep(.0,.53,lean.w));
      vColor.rgb*=mix(bronze,vec3(.91,.563,.078),smoothstep(.415,.933,lean.w));
    `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  const carpet = new T.Mesh(geometry, material)
  carpet.name = 'Oak leaf drifts'
  carpet.frustumCulled = false
  carpet.receiveShadow = true
  scene.add(carpet)
  function leaves(p: Patch, count: number) {
    // Spring only uses the first few leaves. Replaying the same seed in
    // autumn extends that prefix without changing any leaf's placement.
    if (p.data && p.data.length >= 8 * count) return p.data
    const data = new Float32Array(8 * count),
      rng = seeded(p.seed)
    const ca = Math.cos(p.angle),
      sa = Math.sin(p.angle)
    for (let i = 0; i < count; i++) {
      const u = (rng() + rng() - 1) * p.width,
        v = (rng() + rng() - 1) * p.depth
      const x = p.x + ca * u + sa * v,
        z = p.z + sa * u - ca * v
      const y = land.surface(x, z) ?? 0
      data[8 * i] = x
      data[8 * i + 1] = y + (land.paved(x, z) ? 0.005 : 0.015) + rng() * 0.007
      data[8 * i + 2] = z
      data[8 * i + 3] = 0.081 + rng() * 0.094
      data[8 * i + 4] = ((land.surface(x + 0.093, z) ?? y) - y) / 0.093
      data[8 * i + 5] = ((land.surface(x, z + 0.093) ?? y) - y) / 0.093
      data[8 * i + 6] = rng() * Math.PI * 2
      data[8 * i + 7] = rng()
    }
    p.data = data
    return data
  }
  const pending: Patch[] = []
  let lastX = Infinity,
    lastZ = Infinity,
    lastSeason = -1
  return (camera?: T.Camera) => {
    // Resolution changes must not remove leaves directly underfoot.
    const fraction = (weather.autumn * 0.961 + 0.039) * (1 - weather.snow)
    const x = camera?.position.x ?? 0,
      z = camera?.position.z ?? 0
    const moved = (x - lastX) ** 2 + (z - lastZ) ** 2
    if (moved < step * step && lastSeason === fraction) {
      // While walking, prepare just the next strip outside the visible
      // radius. A teleport still fills the entire visible set immediately.
      if (moved > 0.0001)
        for (let budget = 192; budget > 0 && pending.length;) {
          const p = pending.pop()!
          const n = Math.round(p.n * fraction)
          leaves(p, n)
          budget -= n
        }
      return
    }
    pending.length = 0
    lastX = x
    lastZ = z
    lastSeason = fraction
    if (fraction === 0) {
      carpet.visible = false
      geometry.instanceCount = 0
      return
    }
    const block = cells.get(key(Math.floor(x / cell), Math.floor(z / cell)))
    let count = 0
    if (block)
      for (const p of block.sites) {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2
        if (d > p.warmSq) continue
        const n = Math.round(p.n * fraction)
        if (!n) continue
        if (d > p.reachSq) {
          if (!p.data || p.data.length < n * 8) pending.push(p)
          continue
        }
        const data = leaves(p, n)
        instances.array.set(data.length === n * 8 ? data : data.subarray(0, n * 8), count * 8)
        count += n
      }
    geometry.instanceCount = count
    carpet.visible = count > 0
    if (count) {
      instances.clearUpdateRanges()
      instances.addUpdateRange(0, count * 8)
      instances.needsUpdate = true
    }
  }
}
