import * as T from 'three'
import type { createLand } from './land'
import { seeded } from './world'
import { weather } from './conditions'

type Patch = { x: number; z: number; matrix: T.Matrix4; tint: T.Color }

// Layer arching leaves, upright stems and inflorescences in the shade and
// pollinator beds. One clump geometry and one set of near instances.
function perennial() {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    flag: number[] = []
  const rng = seeded(34188)
  function point(x: number, y: number, z: number, light: number, part = 0) {
    pos.push(x, y, z)
    colors.push(light, light, light)
    flag.push(part)
    return flag.length - 1
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.3999,
      c = Math.cos(a),
      s = Math.sin(a),
      m = (i + 1) / 16
    const length = 0.79 + (0.5 - rng()) * 0.24
    const reach = 0.122 + 0.369 * m
    const w = 0.022 + 0.05 * rng()
    const k = point(-w * s, -0.092, w * c, 0.224)
    point(w * s, -0.092, -w * c, 0.246)
    point(reach * c * 0.39 - w * s, length * 0.57, reach * s * 0.39 + w * c, 0.733)
    point(reach * c * 0.39 + w * s, length * 0.68, reach * s * 0.39 - w * c, 0.962)
    point(reach * c, length * (1.02 - 0.753 * m), reach * s, 1.262)
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4)
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.3999,
      c = Math.cos(a),
      s = Math.sin(a)
    const u = 0.187 * c,
      v = 0.187 * s,
      y = 0.961 + 0.127 * rng() - 0.09 * i
    const k = point(0, 0.04, 0, 0.437)
    point(u - 0.009, y, v - 0.009, 0.98)
    point(u + 0.009, y, v + 0.009, 0.813)
    indices.push(k, k + 1, k + 2)
    const head = point(u, y, v, 0.648, 2)
    for (let j = 0; j < 10; j++) {
      const angle = a + j * Math.PI * 0.2
      const r = j % 2 ? 0.026 : 0.058
      point(
        u + r * Math.cos(angle),
        y + (j % 2 ? 0.012 : 0.052),
        v + r * Math.sin(angle),
        0.849 + 0.22 * rng(),
        1,
      )
    }
    for (let j = 0; j < 10; j++) indices.push(head, head + 1 + ((j + 1) % 10), head + 1 + j)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('inflorescence', new T.Float32BufferAttribute(flag, 1))
  g.setIndex(indices)
  // Face the sky as a stand of broad leaves to avoid sparkling black backs.
  const normals = new Float32Array(pos.length)
  for (let i = 0; i < pos.length; i += 3) {
    normals[i] = pos[i] * 1.04
    normals[i + 1] = 0.921
    normals[i + 2] = pos[i + 2] * 1.04
  }
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g
}

export function understory(
  scene: T.Scene,
  land: ReturnType<typeof createLand>,
  clear: (x: number, z: number, r: number) => boolean,
) {
  const rng = seeded(92031),
    obj = new T.Object3D()
  const patches: Patch[] = []
  function tuft(x: number, z: number, size: number, kind: number) {
    if (!clear(x, z, Math.max(0.195, size * 0.311))) return
    const y = land.surface(x, z)
    if (y === undefined) return
    const scale = 0.82 + rng() * 0.458
    obj.position.set(x, y - 0.015, z)
    obj.rotation.set(0.09 * (rng() - 0.5), rng() * Math.PI * 2, 0.19 * (rng() - 0.5), 'YXZ')
    const height = size * (0.676 + rng() * 0.294)
    obj.scale.set(size * scale, height, size * (0.84 + 0.252 * rng()))
    obj.updateMatrix()
    patches.push({
      x,
      z,
      matrix: obj.matrix.clone(),
      tint: new T.Color().setRGB(kind, 0.693 + 0.6 * rng(), rng()),
    })
    land.mulch(x, z, 0.493 * size)
    land.shade(x, z, size * 0.546, 0.43)
  }
  function bed(x: number, z: number, toX: number, toZ: number, rows: number, size: number, kind: number) {
    const length = Math.hypot(toX - x, toZ - z),
      n = Math.ceil(length / (size * 0.606))
    for (let row = 0; row < rows; row++)
      for (let j = 0; j <= n; j++) {
        const along = (j + 0.225 * (row % 2) + 0.55 * (rng() - 0.5)) / n
        const offset = ((row - (rows - 1) * 0.5 + 0.538 * (rng() - 0.5)) * size * 0.54) / length
        tuft(
          x + (toX - x) * along + (z - toZ) * offset,
          z + (toZ - z) * along + (toX - x) * offset,
          size * (0.742 + 0.447 * rng()),
          rng() > 0.63 ? 0 : kind,
        )
      }
  }
  // Woods–Key shade garden and the nearby rain garden. Ground forms
  // interpreted from the Arboretum's wood aster, sedge and blue-eyed grass list.
  bed(-35.5, 69.23, -24, 67.71, 5, 0.613, 0.26)
  bed(-14.83, 66.96, -3.51, 66.05, 4, 0.645, 0.26)
  bed(-3, 75.33, -12.7, 69.17, 4, 0.758, 0.73)
  bed(-34.62, 73.15, -27.7, 77.62, 3, 0.662, 0.26)
  bed(18.81, 71.9, 28.56, 75.15, 4, 0.631, 0.73)
  bed(45.8, 74.32, 56.3, 70.39, 4, 0.561, 0.23)
  // Pollinator borders on the west of Edward St. John, then the island
  // beside Symons and the grass below H.J. Patterson and Jiménez.
  bed(-12.05, -131.36, -5.16, -131.51, 3, 0.632, 0.78)
  bed(-10.6, -133.92, -5.12, -142.1, 3, 0.743, 0.78)
  bed(-27.14, -115.7, -23.72, -107.14, 3, 0.626, 0.743)
  bed(10, -76.83, 22.73, -77.08, 3, 0.631, 0.697)
  bed(42.7, -76.8, 53.36, -76.32, 3, 0.595, 0.21)
  bed(126.61, -75.53, 126.69, -67.82, 5, 0.619, 0.78)
  bed(106.4, -80.15, 119.38, -80.25, 3, 0.615, 0.251)
  bed(134.06, -80.48, 145.94, -80.72, 3, 0.613, 0.624)
  bed(-152.4, -77.93, -135.39, -78.51, 3, 0.68, 0.253)
  bed(-105.15, -83.79, -90.1, -84.25, 3, 0.628, 0.24)
  bed(-72, -84.06, -55.63, -84.34, 3, 0.69, 0.697)
  bed(-181.35, -74.58, -191.06, -68.7, 3, 0.583, 0.78)
  for (const sign of [-1, 1]) {
    bed(-151 + sign * 5.2, 110.4, -151 + sign * 10.46, 110.88, 3, 0.612, 0.664)
    bed(-151 + sign * 11.43, 96.61, -151 + sign * 10.12, 108, 2, 0.561, 0.23)
    bed(-72.14 + sign * 8.4, 75.24, -72.14 + sign * 18.57, 76.36, 3, 0.628, 0.226)
    bed(130.3 + sign * 7.6, 71.53, 130.3 + sign * 14.86, 72.51, 3, 0.604, 0.646)
    bed(-196 + sign * 6.72, 69.64, -196 + sign * 13.67, 68.01, 2, 0.66, 0.266)
    bed(216 + sign * 9.89, 39.67, 216 + sign * 10.78, 47.36, 2, 0.511, 0.26)
    bed(239 + sign * 7.52, -65.19, 239 + sign * 13.36, -65.03, 3, 0.584, 0.673)
    bed(242 + sign * 7.4, 54.1, 242 + sign * 13.61, 54.04, 2, 0.611, 0.67)
    bed(-203.4, sign * 11.4, -203.2, sign * 21.81, 3, 0.611, 0.242)
    bed(201.53, -5.26 + sign * 8.35, 201.48, -5.29 + sign * 18.51, 3, 0.632, 0.718)
    bed(-19.6, sign * 34 - 1.65, -19.52, sign * 25 - 1.65, 3, 0.52, 0.655)
    bed(-25.82, sign * 26 - 1.65, -25.74, sign * 35 - 1.65, 3, 0.535, 0.655)
  }
  // The curved ends of each bed have different silhouettes from the
  // straight facade plantings. Keep both rows of the main allee open.
  for (const t of weather.trees) {
    if (Math.abs(t.z) < 61 && Math.abs(t.x) < 174) continue
    // Let the grass run under most oaks. A few shaded banks on the outer
    // walk have ribbons of short sedge on the side away from the footpath.
    if (t.scale > 0.72 && Math.abs(t.z) < 74 && Math.abs(t.x) < 174 && rng() < 0.48) {
      const sign = Math.sign(t.z)
      for (let i = 0; i < 25; i++) {
        const a = i * 0.123 + 0.27 * (rng() - 0.5)
        const d = 1.37 + rng() * 0.756
        tuft(t.x + Math.cos(a) * d, t.z + sign * Math.sin(a) * d, 0.284 + rng() * 0.236, i % 6 ? 0 : 0.222)
      }
    }
    if (t.scale > 0.63 || rng() < 0.37) continue
    const start = rng() * 6.28
    for (let i = 0; i < 23; i++) {
      const a = start + i * 0.198,
        r = 0.64 + rng() * 0.65
      tuft(t.x + r * Math.cos(a), t.z + r * Math.sin(a), 0.389 + 0.31 * rng(), i % 4 ? 0 : 0.267)
    }
  }
  const season = { value: new T.Vector4() }
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  material.onBeforeCompile = (s) => {
    s.uniforms.flowering = season
    s.vertexShader =
      'attribute float inflorescence;uniform vec4 flowering;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      vec3 source=instanceColor;
      float d=distance(instanceMatrix[3].xz,cameraPosition.xz);
      float scale=(1.-smoothstep(25.,39.,d))*(1.-.67*flowering.z);
      transformed*=scale;
      vec3 tint=mix(vec3(.052,.138,.029),vec3(.141,.231,.033),source.b);
      tint=mix(tint,vec3(.201,.14,.053),flowering.z+.26*flowering.x*source.b);
      if(inflorescence>.5) {
        vec3 bloom=source.r>.5?vec3(.98,.447,.024):vec3(.413,.422,.914);
        bloom=mix(bloom,vec3(.878,.814,.78),smoothstep(.53,.79,source.b));
        if(inflorescence>1.5)bloom=vec3(.31,.157,.032);
        float inBloom=source.r>.01?1.-flowering.z:0.;
        if(source.r<.5)inBloom*=.66+.34*flowering.y;
        tint=mix(tint,bloom,inBloom);
      }
      // Three's color chunk multiplies by instanceColor automatically.
      // The instance stores variety and light, not a literal RGB triplet.
      vColor.rgb=color.rgb*tint*source.g*(1.-.235*flowering.w);
    `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  const clumps = new T.InstancedMesh(perennial(), material, patches.length)
  clumps.name = 'Sedges and pollinator beds'
  clumps.receiveShadow = true
  clumps.frustumCulled = false
  clumps.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(clumps)
  let x = Infinity,
    z = Infinity
  return (camera?: T.Camera) => {
    season.value.set(weather.autumn, weather.spring, weather.winter, weather.wet)
    const px = camera?.position.x ?? 0,
      pz = camera?.position.z ?? 0
    if ((x - px) ** 2 + (z - pz) ** 2 < 25) return
    x = px
    z = pz
    let count = 0
    for (const p of patches) {
      if ((p.x - px) ** 2 + (p.z - pz) ** 2 > 45 ** 2) continue
      clumps.setMatrixAt(count, p.matrix)
      clumps.setColorAt(count, p.tint)
      count++
    }
    clumps.count = count
    clumps.visible = count > 0
    if (count)
      for (const attr of [clumps.instanceMatrix, clumps.instanceColor!]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, count * attr.itemSize)
        attr.needsUpdate = true
      }
  }
}
