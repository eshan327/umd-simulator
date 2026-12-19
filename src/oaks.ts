import * as T from 'three'
import { skylineTrees, skylineFog } from './horizon'
import { texture } from './land'
import { seeded, elevation } from './world'
import { weather } from './conditions'

const V = T.Vector3,
  TAU = 2 * Math.PI
type Pt = T.Vector3
export type Tree = {
  x: number
  z: number
  scale: number
  height: number
  flush: number
}
const radial = (a: number, r: number, y: number) => new V(r * Math.sin(a), y, r * Math.cos(a))

// Tapered sweeps keep every crotch and fork fixed as the viewer moves.
function wood() {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    extra: number[] = [],
    remote: number[] = [],
    norm: number[] = []
  function sweep(path: Pt[], radii: number[], sides: number) {
    // The trunk and each large limb keep their centerline and attachment
    // points. Merge pairs of angular segments gradually. Fine terminal
    // sprays taper to their centerlines under the canopy at long range.
    const thin = sides <= 4 && radii[0] <= 0.12
    const segments = thin ? 0 : Math.max(3, Math.floor(sides / 2))
    const edge = (j: number) =>
      Math.round((sides * Math.floor((j * segments) / sides)) / Math.max(1, segments))
    let length = 0
    const ref = new V(0, 0, 1)
    path.forEach((p, i) => {
      if (i) length += p.distanceTo(path[i - 1])
      const dir = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(i - 1, 0)])
        .normalize()
      const side = new V().crossVectors(dir, ref).normalize()
      ref.crossVectors(side, dir)
      const base = pos.length / 3
      for (let j = 0; j <= sides; j++) {
        const a = (TAU * j) / sides,
          v = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
        const r = radii[i] * (1 + 0.06 * Math.sin(5 * a + 0.2 * i) + 0.04 * Math.cos(3 * a))
        p.clone().addScaledVector(v, r).toArray(pos, pos.length)
        v.addScaledVector(dir, i === 0 ? 0.16 : 0.05)
          .normalize()
          .toArray(norm, norm.length)
        uv.push((j / sides) * Math.max(1, Math.round(3 * radii[0])), length * 0.5)
        if (i && j) {
          const k = base + j
          const list = edge(j) === edge(j - 1) ? extra : idx
          list.push(k - sides - 2, k, k - 1, k - sides - 2, k - sides - 1, k)
        }
      }
      for (let j = 0; j <= sides; j++) {
        const k = 3 * (base + edge(j))
        if (thin) remote.push(p.x, p.y, p.z)
        else remote.push(pos[k], pos[k + 1], pos[k + 2])
      }
    })
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('remote', new T.Float32BufferAttribute(remote, 3))
    geo.setIndex(idx.concat(extra))
    geo.userData.distant = idx.length
    return geo
  }
  return { sweep, finish }
}

function oak(seed: number) {
  const random = seeded(seed),
    fine = wood(),
    bare = wood(),
    tips: Pt[] = [],
    twigs: Pt[] = []
  // Once the leaves fall the exposed forks need a rounder profile. Spend
  // the saved leaf triangles on interpolating the branch curves instead.
  function close(points: Pt[], radii: number[], sides: number) {
    fine.sweep(points, radii, sides)
    const curve = new T.CatmullRomCurve3(points)
    if (sides > 5) bare.sweep(points, radii, sides)
    else {
      const smooth = curve.getPoints((points.length - 1) * 2)
      const r = smooth.map((_, i) => (radii[Math.floor(i / 2)] + radii[Math.ceil(i / 2)]) * 0.5)
      bare.sweep(smooth, r, sides + 1)
    }
    return curve
  }
  const jitter = (k: number) => new V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(k)
  const roots = 5 + Math.floor(random() * 5)
  const flare = 0.8 + 0.37 * random()
  const crown = 0.82 + random() * 0.32
  const spreadAxis = random() * TAU
  for (let i = 0; i < roots; i++) {
    const a = (i * TAU) / roots + 0.32 * random()
    const offset = random() * 0.45 - 0.23
    const swell = 0.79 + random() * 0.32
    close(
      [
        radial(a, 0.31, 0.38 + random() * 0.27),
        radial(a + offset * 0.33, 0.61 + random() * 0.23, 0.18),
        radial(a + offset, 1.09 * flare, 0.024 + random() * 0.082),
        radial(a + offset * 0.45, 1.48 + random() * 0.81, -0.207),
      ],
      [0.32 * swell, 0.219 * swell, 0.117 * swell, 0.01],
      6,
    )
  }
  const leader = [new V(0, -0.76, 0), new V(), new V(-0.02, 0.43, 0.02), jitter(0.28).setY(1.6)]
  const lean = jitter(1.44).setY(0)
  for (let i = 0; i <= 10; i++)
    leader.push(
      jitter(0.34 + i * 0.12)
        .addScaledVector(lean, 0.5 + i * 0.22)
        .setY(3.22 + 1.54 * i + random() * 0.6),
    )
  const radius = [
    1.04 * flare,
    0.84 * flare,
    0.67 * flare,
    0.51 + 0.08 * flare,
    0.52,
    0.44,
    0.39,
    0.33,
    0.28,
    0.23,
    0.18,
    0.14,
    0.105,
    0.07,
    0.018,
  ]
  // Broken or pruned limbs beneath the canopy carry no leaves.
  for (let i = 0; i < 3; i++) {
    const a = spreadAxis + i * 2.07
    const origin = leader[i + 4].clone().lerp(leader[i + 5], 0.56)
    const stub = origin.clone().add(radial(a, 0.58 + 0.36 * random(), 0.29))
    const end = stub.clone().add(radial(a + 0.23, 0.19 + random() * 0.54, 0.26 * random()))
    close([origin, stub, end, end.clone().add(radial(a, 0.032, 0.039))], [0.164, 0.119, 0.091, 0.003], 7)
    if (i === 2) {
      const elbow = stub.clone().add(radial(a - 0.35, 1.33, 0.347))
      close([stub, elbow, elbow.clone().add(radial(a - 0.74, 0.93, -0.47))], [0.064, 0.033, 0.005], 4)
    }
  }
  close(leader, radius, 14)
  // Golden-angle branching along a crooked leader. Low spreading limbs turn
  // upward at the edge, higher limbs have more upright, shorter extensions.
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996 + 0.4 * random(),
      low = i < 5
    const origin = leader[i + 4].clone().lerp(leader[Math.min(i + 5, 14)], random() * 0.65)
    const h = low ? 6.3 + i * 0.71 + 1.9 * random() : 12 + (i - 5) * 1.2 + random() * 1.6
    const reach =
      ((low ? 8.12 : 8.1 - (i - 5) * 0.96) + 1.82 * (random() - 0.5)) *
      crown *
      (1 + 0.111 * Math.cos(a * 2 - spreadAxis))
    const elbow = origin
      .clone()
      .lerp(radial(a + 0.24, reach, h), 0.24)
      .add(jitter(0.8))
    elbow.y = origin.y + (low ? 1.97 : 1.16) + 0.62 * random()
    const end = radial(a, reach, h)
    const fork = elbow.clone().lerp(end, 0.42).add(jitter(1.35))
    const wrist = fork.clone().lerp(end, 0.59).add(jitter(1.24))
    const r = 0.312 - i * 0.022
    // Round the main load-bearing crooks and keep each fork rooted in bark.
    const shoulder = origin
      .clone()
      .lerp(elbow, 0.57)
      .addScaledVector(radial(a, 0.28, -0.18), -1)
    close([origin, shoulder, elbow, fork, wrist, end], [r, r * 0.86, r * 0.77, r * 0.53, r * 0.26, 0.012], 5)
    tips.push(end)
    for (let j = 0; j < 5; j++) {
      const q = [elbow, fork, wrist, fork, elbow][j]
      const angle = a + [0.59, -0.38, 0.29, 0.38, -0.66][j] + (random() - 0.5) * 0.28
      const spread = reach * [0.54, 0.99, 1.07, 0.89, 0.67][j]
      const y = Math.max(q.y - 0.6, h + [3.1, 0.34, -1.69, 0.24, 1.64][j] * (1 - i * 0.08) + random() * 2 - 1)
      const p = radial(angle, spread, y).add(jitter(1.3))
      const mid = q.clone().lerp(p, 0.56).add(jitter(1.54))
      const curve = close([q, mid, p], [r * 0.38, r * 0.22, 0.007], 3)
      tips.push(p)
      // Fine terminal sprays are only visible through the bare winter crown.
      for (let k = 0; k < 4; k++) {
        const from = curve.getPoint(0.5 + k / 8),
          to = from
            .clone()
            .add(jitter(2.7))
            .add(radial(angle, 0.67, 1.07))
        const knot = from.clone().lerp(to, 0.5).add(jitter(0.43))
        twigs.push(
          from,
          knot,
          knot,
          to,
          knot,
          to.clone().add(jitter(1.26)),
          to,
          to.clone().add(jitter(1.15)).addScalar(0.24),
        )
      }
    }
  }
  return {
    near: fine.finish(),
    winter: bare.finish(),
    tips,
    twigs,
  }
}

function leaves() {
  const foliage = texture('oak')
  foliage.wrapS = foliage.wrapT = T.ClampToEdgeWrapping
  foliage.anisotropy = 4
  const uniforms = {
    uWind: { value: new T.Vector4() },
    uSeason: { value: new T.Vector4() },
    uSun: { value: weather.sun },
  }
  const mat = new T.MeshBasicMaterial({
    map: foliage,
    side: T.DoubleSide,
    alphaTest: 0.49,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', skylineFog)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float lum=dot(diffuseColor.rgb,vec3(.24,.69,.07));
      diffuseColor.rgb=mix(vec3(lum),diffuseColor.rgb,.88);
    `,
    )
    s.vertexShader =
      'uniform vec4 uWind,uSeason; uniform vec3 uSun;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 c=instanceMatrix[3].xyz;
      float t=uWind.x, pulse=dot(c.xz,vec2(.10,.17))+t*1.32;
      vec3 transformed=position;
      transformed.x+=uWind.y*(.009*sin(pulse)+uv.y*(.011*sin(pulse+c.y*.45)+.004*sin(3.4*t+9.*uv.y+c.z)));
      transformed.y+=uWind.y*position.x*.012*sin(2.1*t+c.x*.74+c.z);
      // Each bough receives light according to its place on the whole crown.
      vec2 outXZ=instanceColor.rg;
      float height=1.-length(outXZ);
      vec3 n=normalize(vec3(outXZ.x,.32+height,outXZ.y));
      float lit=max(0.,dot(uSun,n));
      float rim=pow(max(0.,dot(normalize(c-cameraPosition),uSun)),4.);
      float brightness=(.475+.27*height+.72*lit+.28*rim)*(.675+.452*uv.y);
      brightness*=.87+.12*sin(c.y*2.55+c.x*1.1);
      float change=instanceColor.b;
      if(change>0. && change<1.45){
        change+=.067*sin(c.y*.65+c.x*.22)+.047*outXZ.x;
      }
      float backlight=pow(max(.0,dot(uSun,normalize(c-cameraPosition))),6.);
      brightness+=backlight*.238*(1.-uSeason.w)*uSeason.z;
      float flicker=.977+.045*sin(.48*c.z+1.37*c.x+.64*c.y+t*.43);
      brightness*=flicker;
      vec3 tint=mix(vec3(.44,.64,.72),vec3(.77,1.12,.91),uSeason.y);
      vec3 gold=mix(vec3(1.93,1.07,.315),vec3(2.01,.271,.156),smoothstep(.617,1.013,change));
      tint=mix(tint,gold,uSeason.x*smoothstep(.155,.783,change));
      if(change>1.6)tint=mix(vec3(.72,.384,.35),vec3(1.31,.142,.115),uSeason.x);
      if(change< -2.)tint=mix(vec3(.28,.39,.67),vec3(.31,.275,.43),uWind.z);
      // Scattered sun comes through the fine sprays facing the sun.
      tint*=mix(vec3(1.),vec3(1.24,1.142,.827),backlight*uSeason.z*(1.-uSeason.w));
      vec3 noon=mix(vec3(1.08,.61,.41),vec3(1.),smoothstep(.03,.49,uSun.y));
      vec3 day=mix(vec3(.023,.046,.075),noon,uSeason.z);
      vColor.rgb=tint*brightness*day*(1.-uSeason.w*.26);
    `,
      )
  }
  return {
    mat,
    update(seconds: number) {
      uniforms.uWind.value.set(seconds, 1 + 2 * weather.rain, weather.winter, 0)
      uniforms.uSeason.value.set(weather.autumn, weather.spring, weather.day, weather.wet)
    },
  }
}

export function growOaks(
  scene: T.Scene,
  trees: Tree[],
  ground: (x: number, z: number) => number = elevation,
) {
  const random = seeded(84972)
  const variants = [oak(7), oak(231), oak(998), oak(472)]
  const foliage = leaves()
  const bark = new T.MeshLambertMaterial({ map: texture('bark_willow') })
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  // Use the primary eye for all passes, including mirrors and shadow maps.
  const eye = { value: new V() }
  const span = { value: new T.Vector2(59, 131) }
  const shape = (s: T.WebGLProgramParametersWithUniforms) => {
    s.uniforms.oakEye = eye
    s.uniforms.oakSpan = span
    s.vertexShader =
      'uniform vec3 oakEye; uniform vec2 oakSpan; attribute vec3 remote; attribute vec2 rootSlope;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `float taper=smoothstep(oakSpan.x,oakSpan.y,distance(instanceMatrix[3].xyz,oakEye));
       vec3 transformed=mix(position,remote,taper);
       // Anchor the flare on the actual local crossfall, including the
       // steep banks below Willow Walk. The upright leader stays vertical.
       // Collapsed vertices must also share their ground offset before
       // the redundant indices are removed from a distant cell.
       if(transformed.y<.87){
         vec3 baseOffset=mat3(instanceMatrix)*transformed;
         float reach=smoothstep(.26,.95,length(baseOffset.xz));
         transformed.y+=dot(baseOffset.xz,rootSlope)*(.38+.62*reach)*(1.-smoothstep(.09,.87,transformed.y));
       }`,
      )
  }
  depth.onBeforeCompile = shape
  const snow = { value: 0 }
  bark.onBeforeCompile = (s) => {
    s.uniforms.uSnow = snow
    s.vertexShader =
      'varying vec2 vTrunk;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vTrunk=vec2(position.y,dot(root.xz,vec2(.371,.833)));
    `,
      )
    shape(s)
    s.fragmentShader =
      'uniform float uSnow;varying vec2 vTrunk;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      vec3 oakNormal=inverseTransformDirection(normal,viewMatrix);
      float up=oakNormal.y;
      float low=1.-smoothstep(.02,2.35,vTrunk.x);
      float grain=texture2D(map,vMapUv*vec2(.55,.29)+vTrunk.y).r;
      float moss=low*smoothstep(.053,.27,grain)*smoothstep(-.46,.61,-oakNormal.z);
      // Tangent-free bark relief. Restrict it to near trunks so the fine
      // vertical fissures remain stable in the distance.
      float barkDistance=1.-smoothstep(11.,26.,length(vViewPosition));
      float fissure=texture2D(map,vMapUv*vec2(2.3,.907)+vTrunk.y).g;
      float relief=(fissure-.054)*barkDistance;
      diffuseColor.rgb*=.924+.77*grain+.085*sin(vTrunk.y)+relief*1.29;
      normal=normalize(normal+mat3(viewMatrix)*vec3(oakNormal.z,0.,-oakNormal.x)*relief*3.63);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.061,.018),moss*.64);
      diffuseColor.rgb*=1.-.29*low;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.75,.78),uSnow*smoothstep(.35,.72,up));
    `,
      )
  }
  const brush = new T.LineBasicMaterial()
  const bough = new T.BufferGeometry()
  bough.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, 0, 0, 0.16], 3),
  )
  bough.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0.5, 0.5], 2))
  bough.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4])
  const flat = new T.PlaneGeometry()
  // An irregular belt of low evergreen understory at the cropped map
  // boundary keeps daylight from leaking between the distant trunks.
  const edge = seeded(1186)
  const hedge = new T.InstancedMesh(flat, foliage.mat, 512)
  const obj = new T.Object3D(),
    color = new T.Color()
  let b = 0
  for (const side of [-1, 1]) {
    for (const end of [false, true]) {
      const width = end ? 227 : 354
      for (let d = -width; d < width; d += 4.9) {
        const x = end ? side * (347 + edge() * 6) : d
        const z = end ? d : -10 + side * (218 + edge() * 7)
        obj.position.set(x, elevation(x, z) + edge() * 3, z)
        obj.rotation.set(
          edge() * 0.51 - 0.24,
          (end ? Math.PI / 2 : 0) + edge() - 0.5,
          edge() * 0.65 - 0.33,
          'YXZ',
        )
        obj.scale.set(11 + edge() * 10, 10 + edge() * 8, 1)
        obj.updateMatrix()
        hedge.setMatrixAt(b, obj.matrix)
        hedge.setColorAt(b++, color.setRGB(0.79 - edge(), 0.5 + edge() * 0.3, -3))
      }
    }
  }
  hedge.count = b
  scene.add(hedge)
  skylineTrees(scene, foliage.mat)
  const groups = new Map<string, Tree[]>()
  for (const tree of trees) {
    const key = Math.floor(tree.x / 108) + '_' + Math.floor(tree.z / 112)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(tree)
  }
  const chunks: Array<() => void> = []
  const dummy = new T.Object3D(),
    tint = new T.Color()
  for (const group of groups.values()) {
    const n = group.length,
      tips = variants[0].tips.length
    // Per-cell draw ranges share immutable buffers. Once every redundant
    // triangle has exactly zero area, stop submitting the tail of the index
    // buffer. Never swap a visible silhouette at a distance threshold.
    function range(source: T.BufferGeometry) {
      const g = new T.BufferGeometry()
      for (const [name, a] of Object.entries(source.attributes)) g.setAttribute(name, a)
      g.setIndex(source.index)
      g.userData.distant = source.userData.distant
      // Ranges share immutable positions, so their local bounds match.
      if (!source.boundingSphere) source.computeBoundingSphere()
      g.boundingSphere = source.boundingSphere
      return g
    }
    const shapes = variants.map((v) => [range(v.near), range(v.winter)])
    const slopes = shapes.map((pair) => {
      const grade = new T.InstancedBufferAttribute(new Float32Array(Math.ceil(n / 4) * 2), 2)
      for (const geometry of pair) geometry.setAttribute('rootSlope', grade)
      return grade
    })
    const forest = shapes.map((v) => new T.InstancedMesh(v[0], bark, Math.ceil(n / 4)))
    const roots = group.map(({ x, z }) => new V(x, ground(x, z) - 0.039, z))
    // Distribute the same layers through every seasonal draw range.
    const cards = new T.InstancedMesh(bough, foliage.mat, n * tips * 3)
    const lines = new Float32Array(n * variants[0].twigs.length * 3)
    group.forEach(({ x, z, scale, height, flush }, i) => {
      const j = i % 4
      const step = Math.max(0.48, 1.033 * scale)
      const slope = (a: number, b: number) => T.MathUtils.clamp((a - b) / (2 * step), -0.45, 0.45) / height
      slopes[j].setXY(
        Math.floor(i / 4),
        slope(ground(x + step, z), ground(x - step, z)),
        slope(ground(x, z + step), ground(x, z - step)),
      )
      dummy.position.copy(roots[i])
      const aspect = 0.897 + 0.209 * Math.abs(Math.sin(x * 4.75 + z * 0.78))
      dummy.scale.set(scale * aspect, height, scale / aspect)
      dummy.rotation.set(0, TAU * random(), 0)
      dummy.updateMatrix()
      const root = dummy.matrix.clone()
      // Keep the south and north library crowns clear of the inscription.
      // Compress their lateral branch reach in world space, preserving the roots.
      if (flush < 0) for (const index of [2, 6, 10]) root.elements[index] *= 0.866

      forest[j].setMatrixAt(Math.floor(i / 4), root)
      variants[j].twigs.forEach((v, k) => {
        const spray = Math.floor(k / 8),
          fineTip = (spray * 17) % (variants[j].twigs.length / 8)
        dummy.position
          .copy(v)
          .applyMatrix4(root)
          .toArray(lines, 3 * ((8 * fineTip + ((k % 8) & 6)) * n + i * 2 + (k % 2)))
      })
      variants[j].tips.forEach((tip, k) => {
        const center = tip.clone().applyMatrix4(root)
        if (flush < 0) center.y -= Math.max(0, 13 - tip.y) * 0.24 * height
        const angle = random() * TAU
        const crowded = flush < 0 ? 1 : Math.sin(0.64 * center.x + 0.81 * center.z + center.y * 0.4)
        const broad =
          (3.92 + random() * 2.12) * (flush < 0 ? 1.13 : crowded < -0.91 ? 0.64 : 1 + 0.061 * crowded)
        for (let l = 0; l < 3; l++) {
          const span = l === 0 ? broad : l === 1 ? broad * 0.8 : broad * 0.48
          dummy.position
            .copy(center)
            .addScaledVector(radial(angle + 2 * l, l * (0.55 + random() * 0.62), random() - 0.54), scale)
          dummy.rotation.set(
            l === 1 ? -1.25 + random() * 0.5 : 0.6 - random() * 1.2,
            angle + l * 1.46,
            random() * 0.87 - 0.4,
            'YXZ',
          )
          dummy.scale.set(span * scale, span * (0.69 + random() * 0.42) * height, span * scale)
          dummy.updateMatrix()
          const id = (l * tips + ((k * 23) % tips)) * n + i
          cards.setMatrixAt(id, dummy.matrix)
          cards.setColorAt(
            id,
            tint.setRGB(
              (dummy.position.x - x) / (scale * 11),
              (dummy.position.z - z) / (scale * 11),
              flush + 0.31 * (random() - 0.5),
            ),
          )
        }
      })
    })
    forest.forEach((mesh, i) => {
      mesh.count = Math.ceil((n - i) / 4)
      mesh.customDepthMaterial = depth
      mesh.name = 'Willow oak limbs'
      mesh.castShadow = mesh.receiveShadow = true
      if (mesh.count) scene.add(mesh)
    })
    // Bound every layer before the first seasonal draw trims the count.
    // Include a little extra reach for wind at the edges of the view.
    cards.computeBoundingSphere()
    cards.boundingSphere!.radius += 1.2
    cards.name = 'Willow oak crowns'
    cards.castShadow = true
    scene.add(cards)
    const twigs = new T.LineSegments(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(lines, 3)),
      brush,
    )
    twigs.visible = false
    scene.add(twigs)
    // Only the calendar can change crown density.
    chunks.push(() => {
      const density = T.MathUtils.clamp(1.09 - 1.1 * weather.winter - 0.3 * weather.spring, 0, 1)
      for (let i = 0; i < 4; i++) {
        const mesh = forest[i],
          geometry = shapes[i][weather.winter > 0.75 ? 1 : 0]
        mesh.geometry = geometry
        let end = geometry.userData.distant
        for (let j = i; j < n; j += 4) {
          if (roots[j].distanceToSquared(eye.value) < (span.value.y + 1) ** 2) {
            end = geometry.index!.count
            break
          }
        }
        geometry.setDrawRange(0, end)
      }
      cards.count = Math.floor(n * tips * 2.72 * density)
      cards.visible = cards.count > 0
      twigs.visible = density < 0.72
    })
  }
  return (seconds: number, camera?: T.Camera) => {
    if (camera) eye.value.copy(camera.position)
    // Retain the long bare winter silhouette. Condense the fine interior
    // branches under dense canopies earlier, with the same continuous blend.
    span.value.set(47 + weather.winter * 87, 108 + weather.winter * 163)
    foliage.update(seconds)
    bark.color.setRGB(1.79, 1.93, 2.06).multiplyScalar(1 - 0.39 * weather.wet)
    snow.value = weather.snow
    brush.color.setRGB(0.064, 0.048, 0.038).multiplyScalar(0.04 + weather.day * 0.88 + weather.snow * 0.24)
    for (const update of chunks) update()
  }
}
