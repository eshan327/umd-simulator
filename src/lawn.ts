import * as T from 'three'
import { west, south, width, depth } from './extension'
import { seeded } from './world'

// One low-frequency field for the mown carpet and the small clumps. The west
// lawn shows more worn areas than the east in the reference. Add a soft dry
// fringe beneath the two rows of oaks, keeping individual trunk shadows apart.
export function lawnWear() {
  const random = seeded(3564231)
  const data = new Uint8ClampedArray(width * depth)
  function patches(cell: number) {
    const cols = Math.ceil(width / cell) + 1
    const lattice = Float32Array.from({ length: cols * (Math.ceil(depth / cell) + 1) }, () => random() - 0.5)
    return (col: number, row: number) => {
      const x = col / cell,
        z = row / cell,
        i = Math.floor(x),
        j = Math.floor(z)
      const ux = x - i,
        uz = z - j
      const a = ux * ux * (3 - 2 * ux),
        b = uz * uz * (3 - 2 * uz)
      const k = j * cols + i
      return (
        (1 - b) * ((1 - a) * lattice[k] + a * lattice[k + 1]) +
        b * ((1 - a) * lattice[k + cols] + a * lattice[k + cols + 1])
      )
    }
  }
  const broad = patches(13.4),
    medium = patches(5.7),
    fine = patches(2.1)
  for (let row = 0; row < depth; row++)
    for (let col = 0; col < width; col++) {
      const x = col + west,
        z = south - row
      const allee = Math.abs(z + 2 + x * 0.0145)
      const fringe = Math.max(0, 1 - Math.abs(allee - 48) / 17)
      const westLawn = x > -178 && x < -30 && allee < 41
      const patch = broad(col, row) * 0.54 + medium(col, row) * 0.65 + fine(col, row) * 0.41
      data[row * width + col] = 92 + fringe * 52 + patch * (westLawn ? 245 : 185)
    }
  const tex = new T.DataTexture(new Uint8Array(data.buffer), width, depth, T.RedFormat)
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Fixed world tiles. A row is recycled only after all of its blades have
// tapered to zero. Frustum culling skips whole tiles in the opposite direction.
export function createLawn(
  scene: T.Scene,
  paved: (x: number, z: number) => boolean,
  surface: (x: number, z: number) => number | undefined,
  climate: { value: T.Vector4 },
  phase: { value: number },
  contact: T.Texture,
  wear: T.Texture,
) {
  const span = 3.21,
    side = 7,
    cells = 49
  const xyz: number[] = [],
    normal: number[] = [],
    colors: number[] = []
  for (let b = 0; b < 3; b++) {
    const phi = b * 2.0944,
      x = Math.cos(phi),
      z = Math.sin(phi)
    // Separate narrow root sheaths, folding away from each other toward
    // the light. Each blade has its own lean, hue and tip height.
    const w = 0.00417 - 0.00045 * b,
      lean = 0.196 + b * 0.12,
      spread = 0.0127
    xyz.push(
      (spread + w) * x,
      0,
      (spread + w) * z,
      (spread - w) * x,
      0,
      (spread - w) * z,
      -lean * z + 0.414 * x,
      1 - b * 0.14,
      lean * x + 0.414 * z,
    )
    for (let i = 0; i < 3; i++) {
      normal.push(0.24 * x, 0.97, 0.24 * z)
      if (i === 2) colors.push(0.148 + b * 0.012, 0.228 - 0.013 * b, 0.048)
      else colors.push(0.046, 0.097, 0.017)
    }
  }
  const position = new T.Float32BufferAttribute(xyz, 3)
  const normals = new T.Float32BufferAttribute(normal, 3)
  const color = new T.Float32BufferAttribute(colors, 3)
  const center = { value: new T.Vector3() }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      climate,
      phase,
      center,
      contact: { value: contact },
      lawnWear: { value: wear },
    })
    s.vertexShader =
      `uniform vec4 climate;uniform float phase;uniform vec3 center;
      uniform sampler2D contact,lawnWear;
      attribute vec4 grassRoot;
` +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        float phi=grassRoot.w*6.283185;
        mat2 bladeFrame=mat2(cos(phi),sin(phi),-sin(phi),cos(phi));
        objectNormal.xz=bladeFrame*objectNormal.xz;
        `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      vec3 root=grassRoot.xyz;
      float seed=grassRoot.w;
      float heightSeed=fract(seed*97.);
      vec2 offset=bladeFrame*position.xz;
      vec2 lawnUV=(vec2(root.x,-root.z)+vec2(${-west}.,${south}.))/vec2(${width}.,${depth}.);
      vec3 soil=textureLod(contact,lawnUV,0.).rgb;
      float reach=distance(center.xz,root.xz);
      float vis=(1.-smoothstep(4.05,9.43,reach))*(1.-smoothstep(3.,12.,center.y-root.y));
      vis*=1.-smoothstep(.052,.211,(soil.r-soil.b)*(.64+.88*seed));
      float patchiness=sin(root.x*1.55+.16*root.z)*sin(root.z*.95+.42*root.x);
      // Keep the photographed turf visible between the short upright
      // clusters. Independent roots avoid dark pinpricks at eye level.
      float swath=sin((root.z+.01447*root.x)*1.237);
      float parched=smoothstep(.408,.913,textureLod(lawnWear,lawnUV,0.).r+.085*patchiness);
      vis*=1.-.57*parched;
      vis*=1.-smoothstep(.024,.099,climate.w);
      float size=(.036+.039*heightSeed+.011*patchiness)*vis;
      float wind=sin(phase*1.66+root.x*.9+root.z*.6)*(.9+climate.z);
      offset=position.y>0.?size*(offset+vec2(.123*wind,.13*swath)):offset*vis;
      vec3 transformed=root+vec3(offset.x,-.005+size*position.y,offset.y);
      float straw=smoothstep(.83-.49*parched,.996-.33*parched,fract(seed*17.))*(1.-climate.y);
      vColor.rgb*=mix(vec3(1.06,.972,.964),vec3(1.58,1.03,1.19),parched);
      vColor.rgb=mix(vColor.rgb,vColor.rgb*vec3(1.96,1.,1.31),straw);
      vColor.rgb*=vec3(1.+climate.x*.77,1.-climate.x*.24,1.+climate.y*.44)*(.796+seed*.371+.105*patchiness-.077*swath)*soil.r*(1.-.25*climate.z);
    `,
        )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;',
    )
  }
  function tile() {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', position)
    g.setAttribute('normal', normals)
    g.setAttribute('color', color)
    const roots = new T.InstancedBufferAttribute(new Float32Array(cells * cells * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    g.setAttribute('grassRoot', roots)
    const bounds = new T.Box3()
    g.boundingSphere = new T.Sphere()
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'Lawn tufts'
    mesh.receiveShadow = true
    mesh.visible = false
    scene.add(mesh)
    let lastX = Infinity,
      lastZ = Infinity
    return (tx: number, tz: number) => {
      if (tx === lastX && tz === lastZ) return
      lastX = tx
      lastZ = tz
      if (!Number.isFinite(tx)) {
        mesh.visible = false
        return
      }
      const rng = seeded(Math.imul(tx, 74923) ^ Math.imul(tz, 7243) ^ 1232)
      let count = 0
      bounds.makeEmpty()
      const point = new T.Vector3()
      for (let i = 0; i < cells * cells; i++) {
        const x = (tx + ((i % cells) + rng()) / cells) * span,
          z = (tz + (Math.floor(i / cells) + rng()) / cells) * span
        const seed = rng()
        if (paved(x, z)) continue
        const y = surface(x, z)
        if (y === undefined) continue
        bounds.expandByPoint(point.set(x, y, z))
        roots.setXYZW(count++, x, y, z, seed)
      }
      mesh.visible = count > 0
      g.instanceCount = count
      if (!count) return
      bounds.expandByScalar(0.14).getBoundingSphere(g.boundingSphere!)
      roots.clearUpdateRanges()
      roots.addUpdateRange(0, count * 4)
      roots.needsUpdate = true
    }
  }
  const tiles = Array.from({ length: side * side }, tile)
  const mod = (n: number) => ((n % side) + side) % side
  let lastX = Infinity,
    lastZ = Infinity
  return (camera: T.Camera) => {
    center.value.copy(camera.position)
    if (climate.value.w > 0.1) {
      if (Number.isFinite(lastX)) {
        for (const fill of tiles) fill(Infinity, Infinity)
        lastX = Infinity
      }
      return
    }
    const x0 = Math.floor(center.value.x / span) - 3,
      z0 = Math.floor(center.value.z / span) - 3
    if (x0 === lastX && z0 === lastZ) return
    lastX = x0
    lastZ = z0
    for (let z = z0; z < z0 + side; z++)
      for (let x = x0; x < x0 + side; x++) tiles[mod(z) * side + mod(x)](x, z)
  }
}
