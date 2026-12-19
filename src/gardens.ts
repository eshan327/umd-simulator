import * as T from 'three'
import { pattern } from './archMesh'
import { weather } from './conditions'
import type { createLand } from './land'
import { seeded } from './world'

type Stem = { x: number; z: number; r: number }
type Shrub = { matrix: T.Matrix4; tint: T.Color }

// A single field of folded leaves shared by the small hedges, flowering
// shrubs and evergreen boughs. R gives the leaf value and G marks blooms.
function branchMaterial() {
  const map = pattern(256, 256, (ctx, rng) => {
    ctx.fillStyle = '#350000'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5100; i++) {
      const x = rng() * 256,
        y = rng() * 256
      const light = Math.round(79 + 162 * rng())
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rng() * Math.PI)
      const width = rng() * 3 + 2.31,
        h = width * (0.29 + 0.29 * rng())
      ctx.fillStyle = 'rgb(' + light + ',0,0)'
      ctx.beginPath()
      ctx.ellipse(0, 0, width, h, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(50,0,0,.31)'
      ctx.beginPath()
      ctx.ellipse(0, 0, width, h, 0, 0, Math.PI)
      ctx.fill()
      ctx.restore()
    }
    for (let i = 0; i < 52; i++) {
      const x = rng() * 256,
        y = rng() * 256
      for (let k = 0; k < 4; k++) {
        const u = x + rng() * 14 - 7,
          v = y + rng() * 14 - 7
        ctx.fillStyle = 'rgb(189,' + Math.round(141 + rng() * 112) + ',0)'
        for (let j = 0; j < 5; j++) {
          ctx.beginPath()
          ctx.arc(u + 2 * Math.sin(j * 1.257), v + 2 * Math.cos(j * 1.257), 1.76, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = '#952100'
        ctx.fillRect(u - 0.8, v - 0.8, 1.6, 1.6)
      }
    }
  })
  map.colorSpace = T.NoColorSpace
  const mat = new T.MeshLambertMaterial({ map, vertexColors: true })
  const season = { value: new T.Vector4() }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.gardenSeason = season
    shader.fragmentShader =
      'uniform vec4 gardenSeason;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 spray=texture2D(map,vMapUv).rg;
    float level=diffuseColor.g;
    vec3 leaf=diffuseColor.rgb*(.167+1.76*spray.r*spray.r);
    // Blue-green evergreens never flower. Warmer, small-leaf plants
    // carry ochre autumn flowers, cooler varieties flush pink in spring.
    float warm=smoothstep(.52,.74,diffuseColor.r/max(.001,level));
    float amount=mix(gardenSeason.x,gardenSeason.y,warm)*smoothstep(.033,.118,level);
    amount*=1.-smoothstep(.55,.77,diffuseColor.b/max(.001,level));
    leaf=mix(leaf,mix(vec3(.69,.114,.211),vec3(.91,.443,.041),warm),amount*spray.g);
    leaf*=1.-.22*gardenSeason.z;
    diffuseColor.rgb=mix(leaf,vec3(.769,.836,.904),gardenSeason.w*smoothstep(.117,.34,level));
   `,
      )
  }
  return {
    mat,
    update: () =>
      season.value.set(
        weather.spring,
        Math.max(0, 1 - weather.winter - 0.84 * weather.spring),
        weather.wet,
        weather.snow,
      ),
  }
}

// Keep the outline irregular at grazing angles. Outward-pointing sprays and
// the solid inner branches share geometry, vertex AO and one material.
function branchShape() {
  const base = new T.SphereGeometry(1, 10, 5)
  const { position: p, uv } = base.attributes
  const points = Array.from(p.array),
    normals = Array.from(base.attributes.normal.array),
    shades: number[] = [],
    tex = Array.from(uv.array),
    index = Array.from(base.index!.array)
  const tone = (v: number) => shades.push(v, v, v)
  const random = seeded(24402)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const k =
      0.982 + 0.119 * Math.sin(7 * x + 5 * y) * Math.cos(9 * z - 6 * x) + 0.042 * Math.sin(11 * z + 21 * y)
    points[3 * i] = x * k
    points[3 * i + 1] = y * k
    points[3 * i + 2] = z * k
    tone(0.708 + 0.44 * y)
    tex[i * 2] *= 1.97
  }
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996,
      y = random() * 1.39 - 0.423,
      r = Math.sqrt(1 - y * y)
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const col = 0.563 + random() * 0.474 + 0.252 * y
    const k = points.length / 3,
      u = random(),
      v = random(),
      h = 0.089 + random() * 0.131
    for (const [foot, lift, turn] of [
      [0.786, -h, 0],
      [0.961, 0.02, 0.117],
      [1.124, h, 0.026],
      [0.96, 0.013, -0.117],
    ]) {
      points.push(x * foot - z * turn, y * foot + lift, z * foot + x * turn)
      normals.push(x, y, z)
      tex.push(u + turn * 0.51, v + lift * 0.52)
      tone(col * (0.94 + lift))
    }
    index.push(k, k + 2, k + 1, k, k + 3, k + 2)
  }
  base.setIndex(index)
  base.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  base.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  base.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  base.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  return base
}

export function gardens(
  land: ReturnType<typeof createLand>,
  clear: (x: number, z: number, r: number) => boolean,
  blockers: Stem[],
) {
  const random = seeded(81892)
  const clusters: Shrub[] = [],
    trunks: T.Matrix4[] = []
  const brush = new T.Object3D()
  function leaf(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    turn: number,
    tilt = 0,
  ) {
    brush.position.set(x, y, z)
    brush.rotation.set(0, turn, tilt, 'YXZ')
    brush.scale.set(w, h, d)
    brush.updateMatrix()
    clusters.push({
      matrix: brush.matrix.clone(),
      tint: new T.Color(color).multiplyScalar(0.781 + 0.382 * random()),
    })
  }
  const roots: Stem[] = []
  function root(x: number, z: number, r: number) {
    roots.push({ x, z, r: r * 0.696 })
    land.mulch(x, z, r * 1.39)
    land.shade(x, z, r * 1.67, 0.82)
  }
  function bush(x: number, z: number, r: number, high: number, color: number) {
    if (!clear(x, z, r + 0.061)) return
    const y = land.surface(x, z)
    if (y === undefined) return
    root(x, z, r)
    leaf(x, y + high * 0.43, z, r, high * 0.582, r * 0.835, color, random() * Math.PI)
    const p = random() * Math.PI * 2
    leaf(
      x + r * 0.361 * Math.cos(p),
      y + high * 0.668,
      z + r * 0.361 * Math.sin(p),
      r * 0.661,
      high * 0.479,
      r * 0.629,
      color,
      random() * Math.PI,
    )
  }
  // Rounded clumps are deliberately allowed to overlap inside one bed.
  // The exterior clearance test still rejects pavement and existing objects.
  function line(x: number, z: number, dx: number, dz: number, n: number, r: number, h: number, tint: number) {
    for (let i = 0; i < n; i++) {
      const rise = 0.82 + random() * 0.26
      bush(
        x + dx * i + 0.143 * (random() - 0.5),
        z + dz * i + 0.21 * (random() - 0.5),
        r * (0.79 + 0.26 * random()),
        h * rise,
        tint,
      )
    }
  }
  function evergreen(x: number, z: number, height: number, spread: number) {
    for (const dx of [0, 0.69, -0.69, 1.37, -1.37]) {
      if (!clear(x + dx, z, 0.875)) continue
      const y = land.surface(x + dx, z)
      if (y === undefined) continue
      x += dx
      root(x, z, 1.128)
      land.shade(x, z, spread * 2.72, 0.46)
      trunks.push(
        new T.Matrix4().makeScale(0.192, height * 0.87, 0.192).setPosition(x, y + height * 0.407, z),
      )
      // Unequal tiers of hanging boughs overlapping a shaded heart.
      leaf(x, y + height * 0.524, z, spread * 0.763, height * 0.457, spread * 0.729, 0x254338, random())
      for (let i = 0; i < 44; i++) {
        const t = i / 44,
          a = 2.39996 * i + random() * 0.46
        const w = spread * (1 - 0.699 * t * t) * (0.898 + 0.224 * random())
        const v = y + height * (0.179 + 0.79 * t) + 0.446 * (random() - 0.5)
        leaf(
          x + w * 0.46 * Math.cos(a),
          v,
          z - w * 0.46 * Math.sin(a),
          w * 0.703,
          height * (0.087 + 0.023 * random()),
          w * 0.441,
          [0x385644, 0x305341, 0x345348, 0x43654f][i % 4],
          a,
          0.36 * t - 0.215,
        )
      }
      return
    }
  }

  // Each bed is offset from its flight and checked against the survey mask.
  // Taliaferro's flanking evergreens and the much lower Tydings courtyard.
  for (const side of [-1, 1]) {
    evergreen(-71 + side * 9.89, 145.79, side === 1 ? 11.93 : 12.74, 2.31)
    line(-151 + side * 5.734, 112.53, 0.841 * side, 0.078, 6, 0.729, 1.074, 0x41662a)
    line(-151 + side * 6.21, 111.41, 0.884 * side, -0.086, 5, 0.529, 0.649, 0x456832)
    line(-151 + side * 9.79, 114.92, 0.014, -0.891, 4, 0.849, 1.414, 0x385c38)
    // Two layers beside the concrete apron at Symons.
    line(126.73 + side * 5.84, -82.04, 0.794 * side, 0.061, 6, 0.728, 0.891, 0x416338)
    line(126.73 + side * 4.86, -75.21, 0.865 * side, 0.11, 5, 0.588, 0.573, 0x7f3130)
    bush(126.73 + side * 7.914, -73.691, 1.237, 2.051, 0x743330)
    // Lower shrubs at Chincoteague and beside Mitchell's entry.
    line(-195.95 + side * 6.866, 70.747, 0.816 * side, 0.048, 5, 0.676, 0.787, 0x425c31)
    line(239 + side * 8.574, -68.42, 0.732 * side, 0.053, 4, 0.69, 1.051, 0x365630)
  }
  // The ESJ garden follows the west terrace. Low bunches keep its glazed
  // corner visible. Short groups flank the classical Mall approach.
  line(-14.182, -132.168, 0.834, -0.058, 11, 0.533, 0.792, 0x6d812f)
  line(-13.571, -133.211, 0.691, 0.021, 10, 0.509, 0.582, 0x7c873e)
  line(20.515, -73.336, 0.793, 0.086, 7, 0.582, 0.581, 0x6b7a38)
  line(41.43, -73.682, 0.764, 0.012, 6, 0.566, 0.713, 0x757a28)
  line(-74.88, -86.306, 0.849, -0.104, 6, 0.738, 1.18, 0x38532d)
  line(-89.374, -87.561, -0.769, 0.018, 7, 0.68, 0.978, 0x3e562e)
  line(52.022, 143.05, 0.76, 0.172, 5, 0.661, 1.041, 0x48572c)
  line(27.058, 143.05, -0.701, 0.018, 4, 0.62, 0.83, 0x375032)
  line(249.521, 54.427, 0.751, 0.024, 6, 0.729, 0.636, 0x5f602b)
  bush(252.039, 55.46, 1.142, 1.771, 0x753436)
  line(234.066, 54.771, -0.824, 0.068, 6, 0.661, 0.875, 0x334d27)
  blockers.push(...roots)
  const { mat, update } = branchMaterial()
  const shrubs = new T.InstancedMesh(branchShape(), mat, clusters.length)
  clusters.forEach(({ matrix, tint }, i) => {
    shrubs.setMatrixAt(i, matrix)
    shrubs.setColorAt(i, tint)
  })
  shrubs.name = 'Approach shrubs and evergreen boughs'
  shrubs.castShadow = shrubs.receiveShadow = true
  const stems = new T.InstancedMesh(
    new T.CylinderGeometry(0.29, 1, 1, 8),
    new T.MeshLambertMaterial({ color: 0x453427 }),
    trunks.length,
  )
  trunks.forEach((matrix, i) => stems.setMatrixAt(i, matrix))
  stems.name = 'Evergreen trunks'
  stems.castShadow = stems.receiveShadow = true
  update()
  return { shrubs, stems, update }
}
