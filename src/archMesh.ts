import * as THREE from 'three'
import { weather } from './conditions'

// Fixed seeds make the masonry and the window lights repeat across camera tests.
export function pattern(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, random: () => number) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  let seed = 32
  draw(ctx, () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Floor materials have their own lighting uniforms, but the deterministic
// surface images are identical. Keep one CPU/GPU copy for the entire visit.
const shared = new Map<string, THREE.CanvasTexture>()
export function surfacePattern(name: string, ...options: Parameters<typeof pattern>) {
  let t = shared.get(name)
  if (!t) {
    t = pattern(...options)
    shared.set(name, t)
  }
  return t
}

function grain(ctx: CanvasRenderingContext2D, random: () => number, intensity: number) {
  const { width, height } = ctx.canvas
  const data = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < data.data.length; i += 4) {
    const delta = (random() - 0.5) * intensity
    for (let c = 0; c < 3; c++) data.data[i + c] += delta
  }
  ctx.putImageData(data, 0, 0)
}

// One normal sample per fragment, including the recessed bed joints. Bake
// the running bond, fired-clay mottling and overlapping slate only once.
function coursing(roof: boolean) {
  const count = 16,
    rows = roof ? 24 : 48
  const size = roof ? 512 : 768
  const albedo = new Uint8ClampedArray(size * size * 4)
  const ridge = new Float32Array(size * size)
  const normals = new Uint8ClampedArray(albedo.length)
  let seed = 837
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tones = Array.from({ length: count * rows }, () => {
    const heat = rand() * (roof ? 18 : 36) - (roof ? 9 : 18) - (rand() < 0.08 ? 18 : 0)
    return roof
      ? [72 + heat, 81 + heat, 88 + heat + rand() * 8]
      : [135 + heat, 72 + heat * 0.71 + rand() * 17, 55 + heat * 0.55 + rand() * 15]
  })
  // Wrap all fields, including the relief derivatives, across the tile seams.
  const field = (n: number) => {
    const f = Float32Array.from({ length: n * n }, () => rand() - 0.5)
    return (x: number, y: number) => {
      const u = (x * n) / size,
        v = (y * n) / size,
        i = Math.floor(u),
        j = Math.floor(v)
      const k = (i + 1) % n,
        a = j * n,
        b = ((j + 1) % n) * n
      return (
        ((1 - (u - i)) * f[a + i] + (u - i) * f[a + k]) * (1 - (v - j)) +
        ((1 - (u - i)) * f[b + i] + (u - i) * f[b + k]) * (v - j)
      )
    }
  }
  const bloom = field(21),
    wear = field(112)
  for (let y = 0; y < size; y++) {
    const v = ((y + 0.5) * rows) / size,
      row = Math.floor(v)
    for (let x = 0; x < size; x++) {
      const k = y * size + x,
        u = ((x + 0.5) * count) / size + (row % 2) * 0.5
      const grain = rand() - 0.5,
        chip = wear(x, y),
        wash = bloom(x, y)
      const [r, g, b] = tones[row * count + (Math.floor(u) % count)]
      const dx = ((0.5 - Math.abs((u % 1) - 0.5)) * size) / count,
        dy = ((0.5 - Math.abs((v % 1) - 0.5)) * size) / rows
      const seam = Math.min(dx, dy) + (chip + 0.52 * grain) * (roof ? 0.53 : 1.25)
      const face = THREE.MathUtils.smoothstep(seam, roof ? 0.12 : 0.48, roof ? 1 : 1.67)
      const noise = grain * (roof ? 11 : 23) + chip * 22 + wash * (roof ? 17 : 20)
      const grout = roof ? 38 : 156
      const light = roof ? 1 - 0.29 * Math.pow(v % 1, 7) : 1 - 0.14 * Math.max(0, 1 - Math.abs(seam - 1.31))
      albedo[k * 4] = (grout * (1 - face) + r * face + noise) * light
      albedo[k * 4 + 1] = ((grout + (roof ? 5 : -14)) * (1 - face) + g * face + noise) * light
      albedo[k * 4 + 2] = ((grout + (roof ? 7 : -28)) * (1 - face) + b * face + noise) * light
      albedo[k * 4 + 3] = 128 + wash * 255
      ridge[k] =
        face * (roof ? 0.82 : 1.21) + grain * 0.15 + chip * 0.25 + wash * 0.18 - (roof ? 1.18 * (v % 1) : 0)
    }
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      const dx = ridge[y * size + ((x + size - 1) % size)] - ridge[y * size + ((x + 1) % size)]
      const dy = ridge[(i + ridge.length - size) % ridge.length] - ridge[(i + size) % ridge.length]
      const scale = 127 / Math.sqrt(4 + dx * dx + dy * dy)
      normals[4 * i] = 128 + dx * scale
      normals[4 * i + 1] = 128 + dy * scale
      normals[4 * i + 2] = 128 + 2 * scale
      normals[4 * i + 3] = 255
    }
  function tile(source: Uint8ClampedArray) {
    const map = new THREE.DataTexture(new Uint8Array(source.buffer), size, size)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 4
    map.minFilter = THREE.LinearMipmapLinearFilter
    map.magFilter = THREE.LinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    return map
  }
  const map = tile(albedo)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({
    map,
    normalMap: tile(normals),
    roughness: roof ? 0.78 : 0.9,
    vertexColors: true,
  })
}

// A linear mask for the painted sash and its shadow. The green channel
// carries the glass area so the panes filter correctly at walking distance.
function sash() {
  const tex = pattern(256, 384, (ctx) => {
    ctx.fillStyle = '#00ff00'
    ctx.fillRect(0, 0, 256, 384)
    function strip(x: number, y: number, w: number, h: number) {
      ctx.fillStyle = '#002800'
      ctx.fillRect(x - 2, y - 1, w + 4, h + 5)
      ctx.fillStyle = '#730000'
      ctx.fillRect(x - 1, y, w + 2, h + 2)
      ctx.fillStyle = '#df0000'
      ctx.fillRect(x, y, w, h)
      ctx.fillStyle = '#ff0000'
      ctx.fillRect(x, y, w > h ? w : 1, w > h ? 1 : h)
    }
    for (let i = 1; i < 4; i++) strip(i * 64 - 2, 0, i === 2 ? 6 : 4, 384)
    for (let i = 1; i < 6; i++) strip(0, i * 64 - 2, 256, i === 3 ? 9 : 4)
    strip(0, 0, 16, 384)
    strip(240, 0, 16, 384)
    strip(0, 0, 256, 16)
    strip(0, 368, 256, 16)
    ctx.strokeStyle = '#400000'
    ctx.lineWidth = 8
    ctx.strokeRect(0, 0, 256, 384)
  })
  tex.colorSpace = THREE.NoColorSpace
  return tex
}

// Small sprays climbing isolated shaded piers. Kept separate from the brick
// texture so a vine never tiles across an entire building.
function creeper() {
  const map = pattern(256, 512, (ctx, rand) => {
    for (let stem = 0; stem < 7; stem++) {
      let x = 110 + 36 * rand(),
        y = 532
      const bend = (stem - 3) * 0.63
      const limit = stem === 3 ? 24 : 78 + rand() * 321
      while (y > limit) {
        const dx = (rand() - 0.5) * 15 + bend,
          dy = -3 - rand() * 6
        ctx.strokeStyle = '#493e2e'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x, y)
        x = THREE.MathUtils.clamp(x + dx, 37, 219)
        y += dy
        ctx.lineTo(x, y)
        ctx.stroke()
        for (const s of [-1, 1]) {
          ctx.save()
          ctx.translate(x + s * rand() * 17, y)
          ctx.rotate(s * (rand() * 1.78 + 0.54))
          const l = 6 + rand() * 13
          ctx.fillStyle = ['#445529', '#24381e', '#586637', '#395124', '#74753c'][Math.floor(rand() * 5)]
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.quadraticCurveTo(l, 3, l * 0.23, l * 0.67)
          ctx.lineTo(0, l)
          ctx.lineTo(-l * 0.23, l * 0.67)
          ctx.quadraticCurveTo(-l, 3, 0, 0)
          ctx.fill()
          ctx.fillStyle = '#c7c28942'
          ctx.fillRect(0, 0, 1, l * 0.81)
          ctx.restore()
        }
      }
    }
  })
  return new THREE.MeshLambertMaterial({
    map,
    alphaTest: 0.34,
    vertexColors: true,
  })
}

export function materials() {
  const solid = new THREE.MeshStandardMaterial({
    roughness: 0.88,
    vertexColors: true,
  })
  const metal = new THREE.MeshStandardMaterial({
    roughness: 0.4,
    metalness: 0.35,
    vertexColors: true,
  })
  const textured = (map: THREE.CanvasTexture, bump = 0, roughness = 0.86) =>
    new THREE.MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness,
      ...(bump ? { bumpMap: map, bumpScale: bump } : {}),
    })
  const stone = textured(
    pattern(256, 256, (ctx, random) => {
      ctx.fillStyle = '#eeeae1'
      ctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 520; i++) {
        ctx.fillStyle = '#513c2b0d'
        ctx.fillRect(random() * 256, random() * 256, random() * 6, random() * 4)
      }
      grain(ctx, random, 34)
    }),
    0.009,
  )
  const brick = coursing(false)
  // Shift sixteen-course strips by whole brick widths. Using the original
  // texture gradients across each joint avoids horizontal mip seams. A
  // second scale of the stored mottling breaks up large repetitive walls.
  brick.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 bond=vMapUv+vec2(floor(vMapUv.y*3.)*.4375,0.);
      vec3 clay=textureGrad(map,bond,dFdx(vMapUv),dFdy(vMapUv)).rgb;
      float stain=texture2D(map,vMapUv*vec2(.163,.042)).a;
      diffuseColor.rgb*=clay*(.78+.34*stain);
    `,
    )
  }
  const slate = coursing(true)
  // Keep slate relief under the correct joints, shifting the colour by
  // whole tiles every eight courses. The slower wash follows the pitch.
  slate.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 run=vMapUv+vec2(floor(vMapUv.y*3.)*.3125,0.);
      vec3 tile=textureGrad(map,run,dFdx(vMapUv),dFdy(vMapUv)).rgb;
      float wash=texture2D(map,vMapUv*vec2(.093,.032)).a;
      diffuseColor.rgb*=tile*(.884+.224*wash);
    `,
    )
  }
  const ivy = creeper()
  // A single reflected panorama across all panes. Sample it with the reflected
  // view direction to keep the horizon level as the visitor walks past.
  const glass = textured(
    pattern(1024, 512, (ctx, random) => {
      const sky = ctx.createLinearGradient(0, 0, 0, 512)
      sky.addColorStop(0, '#4b789b')
      sky.addColorStop(0.48, '#bad5e4')
      sky.addColorStop(0.515, '#c0d6e3')
      sky.addColorStop(0.52, '#839150')
      sky.addColorStop(0.57, '#687a45')
      sky.addColorStop(0.67, '#77785a')
      sky.addColorStop(1, '#504c3e')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, 1024, 512)
      for (let i = 0; i < 510; i++) {
        ctx.fillStyle = '#fffbf31c'
        ctx.beginPath()
        ctx.ellipse(random() * 1024, random() * 225, random() * 90, random() * 12, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      // The pale walk extends from the vanishing point to the threshold.
      ctx.fillStyle = '#9b957c'
      ctx.beginPath()
      ctx.moveTo(508, 266)
      ctx.lineTo(516, 266)
      ctx.lineTo(810, 512)
      ctx.lineTo(214, 512)
      ctx.fill()
      for (let i = 0; i < 148; i++) {
        const x = random() * 1024
        if (Math.abs(x - 512) < 58) continue
        const base = 267 + random() * 11
        const r = Math.min(1, Math.abs(x - 512) * 0.0045) * (22 + random() * 48)
        const y = base - r * 1.05
        ctx.fillStyle = '#252b2288'
        ctx.beginPath()
        ctx.ellipse(x, base, r * 0.8, r * 0.076, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#464542'
        ctx.fillRect(x - r * 0.04, y, r * 0.08, base - y)
        for (let j = 0; j < 92; j++) {
          const offset = random() - 0.5
          ctx.fillStyle = offset < -0.22 ? '#8d8943c0' : '#343f32d8'
          ctx.beginPath()
          ctx.arc(x + (random() - 0.5) * r * 1.5, y + offset * r, r * (0.1 + 0.24 * random()), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      grain(ctx, random, 9)
    }),
    0,
    0.23,
  )
  // Room assignments stay fixed while lighting, reflections and rain change.
  const lamp = new THREE.MeshStandardMaterial({
    color: 0xffecd6,
    emissive: 0xffbd69,
    roughness: 0.24,
  })
  const ambient = { value: 1 },
    dusk = { value: 0 },
    occupied = { value: 0.8 },
    skyTone = { value: weather.sky },
    sunlight = { value: weather.sun }
  const windows = { ambient, dusk, occupied, skyTone, sunlight }
  const prelude = `
    uniform float ambient;
    uniform float dusk;
    uniform float occupied;
    uniform vec3 skyTone;
    uniform vec3 sunlight;
    float paneRect(vec2 p,vec2 mid,vec2 size,float aa){
      vec2 q=abs(p-mid)-size;
      return 1.-smoothstep(-aa,aa,max(q.x,q.y));
    }
    float occupancy(vec2 room) {
      vec3 p=fract(vec3(room.xyx)*vec3(.1031,.11369,.13787));
      p+=dot(p,p.yzx+19.19);
      return fract((p.x+p.y)*p.z);
    }
  `
  // All district panes use this shader. Separate UV bands identify gridded
  // sashes and the manually modelled mullions of the library and porches.
  const wood = { value: sash() }
  const overcast = { value: 0 }
  glass.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windows, { wood, overcast })
    shader.fragmentShader =
      prelude +
      `
      uniform sampler2D wood;
      uniform float overcast;
    ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 uv=fract(vMapUv);
      float room=occupancy(vec2(floor(vMapUv.x),.57));
      vec3 wallNormal=inverseTransformDirection(normalize(vNormal),viewMatrix);
      vec3 toEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      float facing=clamp(dot(toEye,wallNormal),.08,1.);
      vec3 ray=reflect(-toEye,wallNormal);
      vec2 panorama=vec2(atan(ray.z,ray.x)*.31831+.5,clamp(.48+ray.y*.74,.01,.99));
      vec3 sky=texture2D(map,panorama).rgb;
      sky=mix(sky,skyTone,.62*smoothstep(.09,.55,ray.y));
      // In window widths/heights, intersect view rays with all five walls
      // of a room behind the opening. Stable UVs keep the room attached to
      // the wall across camera movement, shadow updates and reflection passes.
      vec2 slope=-vec2(dot(toEye,vec3(wallNormal.z,0.,-wallNormal.x)),toEye.y)/facing;
      vec2 travel=slope*vec2(2.62,1.81);
      vec2 start=vec2((uv.x-.5)*.39+.5,(uv.y+.43)*.58);
      vec2 delta=travel*vec2(.39,.58);
      vec2 hit=abs(step(vec2(0.),delta)-start)/max(abs(delta),vec2(.0001));
      float depthIntoRoom=min(1.,min(hit.x,hit.y));
      vec2 point=start+delta*depthIntoRoom;
      float rear=step(1.,depthIntoRoom);
      float side=(1.-rear)*step(hit.x,hit.y);
      float horizontal=1.-rear-side;
      float ceilFace=horizontal*step(.5,point.y);
      float floorFace=horizontal-ceilFace;
      vec2 wallUV=vec2(mix(point.x,depthIntoRoom,side),point.y);
      vec2 ceilUV=vec2(point.x,depthIntoRoom);
      vec2 pixel=fwidth(vMapUv);
      float aa=clamp(.39*max(pixel.x,pixel.y),.002,.15);
      float resolved=1.-smoothstep(.022,.126,aa);
      float litRoom=smoothstep(room-.041,room+.041,occupied);
      vec3 warm=mix(vec3(1.,.57,.23),vec3(.95,.83,.66),room);
      vec3 roomTone=mix(vec3(.135,.129,.115),vec3(.087,.109,.119),room);
      roomTone*=1.-.21*side+.27*ceilFace-.67*floorFace;
      roomTone*=1.23-.56*depthIntoRoom;
      float corner=min(min(point.x,1.-point.x),min(point.y,1.-point.y));
      float wallEdge=min(min(wallUV.x,1.-wallUV.x),min(wallUV.y,1.-wallUV.y));
      float edgeDepth=(1.-horizontal)*mix(wallEdge,corner,rear)+horizontal*min(1.-depthIntoRoom,min(point.x,1.-point.x));
      roomTone*=.68+.32*smoothstep(.0,.109,edgeDepth);

      // Shelving on the back/side wall, a doorway, fluorescent ceiling
      // strips, and a nearer desk plane produce independent parallax.
      vec2 alcove=wallUV;
      if(room>.51)alcove.x=1.-alcove.x;
      float shelf=paneRect(alcove,vec2(.307,.327),vec2(.218,.304),aa);
      float door=paneRect(alcove,vec2(.739,.336),vec2(.133,.336),aa);
      float book=mix(fract(alcove.x*28.+room*8.),.5,smoothstep(.009,.031,aa));
      float row=mix(fract(alcove.y*6.6),.5,smoothstep(.024,.08,aa));
      vec3 books=mix(vec3(.041,.025,.016),vec3(.073,.093,.105),book)*(.47+.59*row);
      books=mix(books,vec3(.102,.073,.051),1.-smoothstep(.04,.1,abs(row-.82)));
      float trim=paneRect(alcove,vec2(.738,.477),vec2(.092,.132),aa);
      float furniture=resolved*(1.-horizontal);
      roomTone=mix(roomTone,books,shelf*furniture);
      roomTone=mix(roomTone,vec3(.067,.047,.036)+trim*vec3(.081,.12,.15),door*furniture);
      vec2 desk=start+delta*.39;
      float deskEdge=paneRect(desk,vec2(.46,.235),vec2(.333,.023),aa);
      float monitor=paneRect(desk,vec2(.32+.23*room,.322),vec2(.08,.058),aa);
      float deskLegs=paneRect(vec2(abs(desk.x-.46),desk.y),vec2(.302,.11),vec2(.013,.11),aa);
      float table=resolved*smoothstep(.38,.42,depthIntoRoom);
      roomTone=mix(roomTone,vec3(.069,.047,.034),max(deskEdge,deskLegs)*table);
      roomTone=mix(roomTone,vec3(.018,.027,.035),monitor*table);
      float panel=paneRect(vec2(abs(ceilUV.x-.5),ceilUV.y),vec2(.203,.52),vec2(.043,.173),aa)*ceilFace;
      float slats=1.-smoothstep(.004,.021,pixel.y);
      float blind=(1.-smoothstep(.32,.37,room))*smoothstep(.90-room*1.86-aa,.90-room*1.86+aa,uv.y);
      float edge=smoothstep(.0,.12,min(min(uv.x,1.-uv.x),1.-uv.y));
      float shade=blind*(.87+.13*slats*sin(uv.y*336.));
      roomTone=mix(roomTone,vec3(.198,.182,.157),shade);
      vec3 lighting=mix(vec3(.09,.13,.19),vec3(.87,.95,1.)*(.49+.43*room),ambient);
      vec3 interior=roomTone*(lighting+warm*litRoom*(.23+2.49*dusk));
      interior+=panel*resolved*litRoom*warm*(.48+.88*dusk)*(1.-shade);
      vec2 mask=mix(vec2(0.,1.),texture2D(wood,vMapUv).rg,step(1.5,vMapUv.y));
      vec3 reflected=sky*ambient*(.065+.104*room+.62*pow(1.-facing,3.));
      // Blue-green insulating glass at the newer St John curtain wall.
      // Suppress the classroom blind pattern behind the atrium glazing.
      #ifdef USE_COLOR
        float atrium=step(.19,vColor.b-vColor.r);
        interior*=mix(vec3(1.),vec3(.29,.53,.56),atrium);
        reflected*=mix(vec3(1.),vec3(.57,1.22,1.33),atrium);
      #endif
      reflected+=vec3(1.,.76,.4)*ambient*(1.-overcast)*pow(max(0.,dot(ray,sunlight)),215.)*1.6;
      diffuseColor.rgb*=vec3(.74,.71,.64)*mask.r+mask.g*vec3(.009,.016,.022);
      totalEmissiveRadiance+=mask.g*(.72+.28*edge)*(reflected+interior);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.78,roughnessFactor,mask.g);
    `,
        )
  }
  function update(_seconds: number) {
    ambient.value = 0.017 + 0.98 * weather.day
    dusk.value = weather.night
    overcast.value = Math.max(weather.mist, weather.rain, weather.snow)
    ivy.visible = !weather.winter
    ivy.color.setHex(weather.autumn ? 0xffc39f : 0xebffde)
    const morning = THREE.MathUtils.smoothstep(weather.hour, 4.7, 7.3)
    const evening = THREE.MathUtils.smoothstep(weather.hour, 20.9, 23.9)
    occupied.value = 0.27 + 0.47 * (morning - evening)
    lamp.emissiveIntensity = 0.08 + 2.1 * weather.night
    slate.color.setScalar(1 - 0.37 * weather.wet).lerp(snowTint, weather.snow)
    slate.roughness = 0.78 - 0.54 * weather.wet
    brick.color.setScalar(1 - 0.15 * weather.wet)
    stone.color.setScalar(1 - 0.18 * weather.wet)
    stone.roughness = 0.82 - 0.44 * weather.wet
  }
  const snowTint = new THREE.Color(7.35, 6.95, 6.63)
  update(0)
  return {
    solid,
    metal,
    stone,
    brick,
    ivy,
    slate,
    glass,
    lamp,
    textured,
    update,
  }
}
// Merge the static forms by material. Every position is in metres and every face
// carries its own normal and optional UV so trim doesn't smooth into brick.
export type Point = [number, number, number]
type UV = [number, number]
type Style = THREE.Material
type Batch = {
  positions: number[]
  normals: number[]
  colors: number[]
  uvs: number[]
  indices: number[]
}

export class Masonry {
  private batches = new Map<Style, Batch>()
  private colors = new Map<number, THREE.Color>()
  private batch(style: Style) {
    let batch = this.batches.get(style)
    if (!batch) {
      batch = { positions: [], normals: [], colors: [], uvs: [], indices: [] }
      this.batches.set(style, batch)
    }
    return batch
  }
  private tint(t: number) {
    let color = this.colors.get(t)
    if (!color) {
      color = new THREE.Color(t)
      this.colors.set(t, color)
    }
    return color
  }
  // Coordinates are in counterclockwise order seen from outside.
  face(style: Style, tint: number, points: Point[], uv?: UV[], repeat = 2) {
    const normal = THREE.Triangle.getNormal(
      new THREE.Vector3(...points[0]),
      new THREE.Vector3(...points[1]),
      new THREE.Vector3(...points[2]),
      new THREE.Vector3(),
    )
    const b = this.batch(style)
    const start = b.positions.length / 3
    const color = this.tint(tint)
    let ix = 0,
      iy = 1
    if (Math.abs(normal.x) > 0.7) ix = 2
    else if (Math.abs(normal.y) > 0.7) iy = 2
    for (const [i, p] of points.entries()) {
      b.positions.push(...p)
      b.normals.push(normal.x, normal.y, normal.z)
      b.colors.push(color.r, color.g, color.b)
      if (uv) b.uvs.push(...uv[i])
      else b.uvs.push(p[ix] / repeat, p[iy] / repeat)
      if (i >= 2) b.indices.push(start, start + i - 1, start + i)
    }
  }
  box(
    style: Style,
    tint: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    repeat = 2,
  ) {
    const x0 = x - dx / 2,
      x1 = x + dx / 2,
      y0 = y - dy / 2,
      y1 = y + dy / 2,
      z0 = z - dz / 2,
      z1 = z + dz / 2
    const a: Point = [x0, y0, z0],
      b: Point = [x0, y0, z1],
      c: Point = [x1, y0, z1],
      d: Point = [x1, y0, z0]
    const e: Point = [x0, y1, z0],
      f: Point = [x0, y1, z1],
      g: Point = [x1, y1, z1],
      h: Point = [x1, y1, z0]
    for (const p of [
      [a, b, f, e],
      [b, c, g, f],
      [c, d, h, g],
      [d, a, e, h],
      [h, e, f, g],
      [a, d, c, b],
    ])
      this.face(style, tint, p, undefined, repeat)
  }
  // Front of the library faces +X. Looking west, screen right is -Z.
  front(style: Style, tint: number, x: number, y: number, z: number, w: number, h: number) {
    // Whole-number U offsets label individual rooms, retaining repeat-wrapped UVs.
    const room = Math.abs(Math.floor((x + z * 7 + y * 151) * 13)) % 307
    this.face(
      style,
      tint,
      [
        [x, y - h / 2, z + w / 2],
        [x, y - h / 2, z - w / 2],
        [x, y + h / 2, z - w / 2],
        [x, y + h / 2, z + w / 2],
      ],
      [
        [room, 0],
        [room + 1, 0],
        [room + 1, 1],
        [room, 1],
      ],
    )
  }
  geometry(style: Style, tint: number, g: THREE.BufferGeometry) {
    const b = this.batch(style),
      color = this.tint(tint)
    const { position, normal, uv } = g.attributes
    const start = b.positions.length / 3
    for (let i = 0; i < position.count; i++) {
      b.positions.push(position.getX(i), position.getY(i), position.getZ(i))
      b.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      b.uvs.push(uv?.getX(i) || 0, uv?.getY(i) || 0)
      b.colors.push(color.r, color.g, color.b)
    }
    if (g.index) {
      for (let k = 0; k < g.index.count; k++) b.indices.push(start + g.index.getX(k))
    } else for (let k = 0; k < position.count; k++) b.indices.push(start + k)
    g.dispose()
  }
  rod(style: Style, tint: number, a: Point, b: Point, radius: number, segments = 10) {
    const from = new THREE.Vector3(...a),
      to = new THREE.Vector3(...b)
    const dir = to.clone().sub(from)
    const mid = from.lerp(to, 0.5)
    const g = new THREE.CylinderGeometry(radius, radius, dir.length(), segments)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()))
    this.geometry(style, tint, g.translate(mid.x, mid.y, mid.z))
  }
  // Rotate a local +X facade into the district, retaining one draw per material.
  append(local: Masonry, x: number, y: number, z: number, angle: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (const [mat, data] of local.batches) {
      const b = this.batch(mat),
        base = b.positions.length / 3
      const { positions: p, normals: n } = data
      for (let i = 0; i < p.length; i += 3) {
        b.positions.push(x + c * p[i] + s * p[i + 2], y + p[i + 1], z - s * p[i] + c * p[i + 2])
        b.normals.push(c * n[i] + s * n[i + 2], n[i + 1], -s * n[i] + c * n[i + 2])
      }
      for (const v of data.uvs) b.uvs.push(v)
      for (const v of data.colors) b.colors.push(v)
      for (const v of data.indices) b.indices.push(v + base)
    }
  }
  finish(parent: THREE.Object3D, name: string) {
    for (const [style, b] of this.batches) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2))
      g.setIndex(b.indices)
      const mesh = new THREE.Mesh(g, style)
      mesh.name = name
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
    this.batches.clear()
  }
}
