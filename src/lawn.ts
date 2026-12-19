import * as T from 'three'
import { west, north, south, width, depth } from './extension.ts'
import { seeded } from './world.ts'

// The renderer needs the colour channels. Vegetation only needs one bit per pixel.
// Limit temporary pixel storage to one strip while extracting the CPU mask.
export function pavingMask(ctx: CanvasRenderingContext2D, pixelsPerMetre: number) {
  const { width: cols, height: rows } = ctx.canvas
  const solid = new Uint8Array(Math.ceil((cols * rows) / 8))
  for (let y = 0; y < rows; y += 256) {
    const pixels = ctx.getImageData(0, y, cols, Math.min(256, rows - y)).data
    for (let i = 0, j = y * cols; i < pixels.length; i += 4, j++) {
      if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 110) solid[j >>> 3] |= 1 << (j & 7)
    }
  }
  return (x: number, z: number) => {
    const col = Math.floor((x - west) * pixelsPerMetre)
    const row = Math.floor((z - north) * pixelsPerMetre)
    const j = row * cols + col
    return col >= 0 && col < cols && row >= 0 && row < rows && (solid[j >>> 3] & (1 << (j & 7))) !== 0
  }
}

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
    radius = 4,
    side = 2 * radius + 1,
    cells = 49
  // Work from the long, upright shoots down to short tillers. Extra blades
  // taper out individually before the tile drops their indices. The closest
  // leaf has a curved, twisted shoulder that catches the low afternoon sun.
  const xyz: number[] = [],
    normal: number[] = [],
    colors: number[] = []
  const detail: number[] = [],
    indices: number[] = []
  const cuts: { rangeSq: number; count: number }[] = []
  function blade(angle: number, spread: number, width: number, bend: number, range: number, curved = false) {
    const b = cuts.length
    const x = Math.cos(angle),
      z = Math.sin(angle)
    const start = xyz.length / 3
    function vertex(t: number, edge: number) {
      // Metres across the leaf, normalized height upwards. Fold the margins
      // in opposite directions so they pick up slightly different light.
      const across = edge * width * (1 - 0.58 * t) + t * t * (b % 2 ? -0.009 : 0.012)
      const out = spread + bend * t * t
      xyz.push(x * out - z * across, t, z * out + x * across)
      const slope = 0.14 + t * 0.28,
        fold = edge * 0.29
      normal.push(slope * x - fold * z, 0.96, slope * z + fold * x)
      const lit = 1 + 0.106 * edge
      colors.push((0.041 + 0.143 * t) * lit, (0.094 + 0.179 * t) * lit, (0.019 + 0.034 * t) * lit)
      detail.push(b === 0 ? 5.15 : range * 0.66, range, 71 + b * 23)
    }
    vertex(0, -1)
    vertex(0, 1)
    if (curved) {
      vertex(0.57, -1)
      vertex(0.57, 1)
      indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
    }
    const tip = xyz.length / 3
    vertex(1, 0)
    indices.push(tip - 2, tip - 1, tip)
    cuts.push({ rangeSq: (range + 0.01) ** 2, count: indices.length })
  }
  blade(0.05, 0.007, 0.0045, 0.016, 11.86)
  blade(2.38, 0.012, 0.0043, 0.025, 7.61)
  blade(4.94, 0.017, 0.0039, 0.013, 5.35)
  blade(1.21, 0.021, 0.0036, 0.022, 4.22)
  blade(3.63, 0.019, 0.0041, 0.027, 3.47)
  blade(5.91, 0.014, 0.0037, 0.033, 2.85, true)
  const index = new T.Uint16BufferAttribute(indices, 1)
  const position = new T.Float32BufferAttribute(xyz, 3)
  const normals = new T.Float32BufferAttribute(normal, 3)
  const color = new T.Float32BufferAttribute(colors, 3)
  const shoot = new T.Float32BufferAttribute(detail, 3)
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
      attribute vec3 grassShoot;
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
      float shoot=fract(seed*grassShoot.z);
      float vigor=fract(seed*97.);
      float t=position.y;
      vec2 offset=bladeFrame*(position.xz*(.83+.32*vigor));
      vec2 lawnUV=(vec2(root.x,-root.z)+vec2(${-west}.,${south}.))/vec2(${width}.,${depth}.);
      vec3 soil=textureLod(contact,lawnUV,0.).rgb;
      float reach=distance(center.xz,root.xz);
      float vis=(1.-smoothstep(grassShoot.x,grassShoot.y,reach))*(1.-smoothstep(3.,12.,center.y-root.y));
      vis*=1.-smoothstep(.052,.211,(soil.r-soil.b)*(.64+.88*seed));
      float patchiness=sin(root.x*1.55+.16*root.z)*sin(root.z*.95+.42*root.x);
      float swath=sin((root.z+.01447*root.x)*1.237);
      float parched=smoothstep(.408,.913,textureLod(lawnWear,lawnUV,0.).r+.085*patchiness);
      vis*=1.-.57*parched;
      vis*=1.-smoothstep(.024,.099,climate.w);
      // Vary the length and lay of each shoot, keeping gusts and mowing
      // coherent across neighbouring clumps. The root stays planted.
      float size=(.037+.024*vigor+.024*shoot+.011*patchiness);
      float wind=sin(phase*1.66+root.x*.9+root.z*.6)*(.9+climate.z);
      offset+=t*t*(vec2(.007*wind,.009*swath)+bladeFrame*vec2(.016*(shoot-.5),.018*(fract(shoot*11.)-.5)));
      vec3 transformed=root+vec3(offset.x*vis,-.006+size*t*vis,offset.y*vis);
      float straw=smoothstep(.85-.49*parched,.996-.33*parched,fract(shoot*17.))*(1.-climate.y);
      vColor.rgb*=mix(vec3(.91,.96,1.07),vec3(1.07,1.08,.91),shoot);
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
  const point = new T.Vector3()
  function tile() {
    const g = new T.InstancedBufferGeometry()
    g.setIndex(index)
    g.setAttribute('grassShoot', shoot)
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
    function fill(tx: number, tz: number) {
      lastX = tx
      lastZ = tz
      const rng = seeded(Math.imul(tx, 74923) ^ Math.imul(tz, 7243) ^ 1232)
      let count = 0
      bounds.makeEmpty()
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
      g.instanceCount = count
      if (!count) return
      bounds.expandByScalar(0.14).getBoundingSphere(g.boundingSphere!)
      roots.clearUpdateRanges()
      roots.addUpdateRange(0, count * 4)
      roots.needsUpdate = true
    }
    return (tx: number, tz: number) => {
      // Match the shader's fully tapered range with a centimetre of margin.
      // Reuse the last roots when a tile reappears, including after snow.
      const dx = Math.max(tx * span - center.value.x, center.value.x - (tx + 1) * span, 0)
      const dz = Math.max(tz * span - center.value.z, center.value.z - (tz + 1) * span, 0)
      const distanceSq = dx * dx + dz * dz
      if (distanceSq > cuts[0].rangeSq || climate.value.w > 0.1) {
        mesh.visible = false
        return
      }
      if (tx !== lastX || tz !== lastZ) fill(tx, tz)
      mesh.visible = g.instanceCount > 0 && center.value.y - bounds.max.y <= 12
      if (!mesh.visible) return
      let last = cuts.length - 1
      while (distanceSq > cuts[last].rangeSq) last--
      g.setDrawRange(0, cuts[last].count)
    }
  }
  const tiles = Array.from({ length: side * side }, tile)
  const mod = (n: number) => ((n % side) + side) % side
  let snowCovered: boolean | undefined
  return (camera: T.Camera) => {
    const covered = climate.value.w > 0.1
    if (snowCovered === covered && (covered || center.value.equals(camera.position))) return
    snowCovered = covered
    center.value.copy(camera.position)
    const x0 = Math.floor(center.value.x / span) - radius,
      z0 = Math.floor(center.value.z / span) - radius
    for (let z = z0; z < z0 + side; z++)
      for (let x = x0; x < x0 + side; x++) tiles[mod(z) * side + mod(x)](x, z)
  }
}
