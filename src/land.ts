import { depth, extendTerrain, extraPaving, north, west, width, south } from './extension'
import { pavementDetails } from './streets'
import { distantShade } from './shade'
import { weather } from './conditions'
import { createBackdrop } from './horizon'
import { createLawn } from './lawn'
import * as T from 'three'
import { asset } from './assets'
import terrain from '../study/data/compact.json'
import paving from '../study/data/paving.json'
import buildings from '../study/data/buildings.json'
import { elevation } from './world'
export const texture = (name: string) => {
  const t = new T.TextureLoader().load(asset(name + '.webp'))
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function createLand(scene: T.Scene) {
  // One surface, with a channel per paving material and the void rings left open.
  const canvas = document.createElement('canvas'),
    r = 9
  canvas.width = width * r
  canvas.height = depth * r
  let ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.setTransform(r, 0, 0, -r, -west * r, -north * r)
  ctx.fillStyle = 'black'
  ctx.fillRect(west, -south, width, depth)
  function path(rings: number[][][]) {
    ctx.beginPath()
    for (const ring of rings) {
      ring.forEach(([x, n], i) => (i ? ctx.lineTo(x, n) : ctx.moveTo(x, n)))
      ctx.closePath()
    }
  }
  for (const f of [...paving, ...extraPaving]) {
    path(f.xy)
    ctx.fillStyle =
      f.code === 1201 || f.code === 1202 ? '#0000ff' : f.surface === 'Paved' ? '#00ff00' : '#ff0000'
    ctx.fill('evenodd')
  }
  pavementDetails(ctx)
  ctx.fillStyle = '#00ff00'
  ctx.beginPath()
  ctx.arc(-22, 2, 8.8, 0, Math.PI * 2)
  ctx.fill()
  // Continuous concrete under the four paired sets of steps.
  ctx.fillStyle = '#ff0000'
  ctx.beginPath()
  ctx.moveTo(-0.25, -2.12)
  ctx.lineTo(73.9, -1.05)
  ctx.lineTo(73.9, 8.41)
  ctx.lineTo(-0.25, 7.34)
  ctx.fill()
  ctx.fillStyle = '#00ff00'
  // Brick aprons and transverse slot drains are visible at the ends of the pool.
  ctx.fillRect(-4.5, -1.9, 4.28, 9)
  ctx.fillRect(73.93, -0.9, 4.5, 9.1)
  const mask = new T.CanvasTexture(canvas)
  mask.anisotropy = 8
  const solid = new Uint8Array(canvas.width * canvas.height)
  function readMask() {
    // Read one band at a time to limit peak memory on large maps.
    for (let y = 0; y < canvas.height; y += 256) {
      const pixels = ctx.getImageData(0, y, canvas.width, Math.min(256, canvas.height - y)).data
      let j = y * canvas.width
      for (let i = 0; i < pixels.length; i += 4)
        solid[j++] = Number(pixels[i] + pixels[i + 1] + pixels[i + 2] > 110)
    }
  }
  readMask()
  function paved(x: number, z: number) {
    const col = Math.floor((x - west) * r)
    return col >= 0 && col < width * r && solid[Math.floor((z - north) * r) * width * r + col] === 1
  }
  const contact = document.createElement('canvas')
  contact.width = width * 4
  contact.height = depth * 4
  ctx = contact.getContext('2d')!
  ctx.setTransform(4, 0, 0, -4, -west * 4, -north * 4)
  // Soft contact shadows at walls, trunks, lamps and fixed props.
  ctx.fillStyle = 'white'
  ctx.fillRect(west, -south, width, depth)
  ctx.strokeStyle = 'rgba(25,25,25,.25)'
  for (const f of buildings) {
    path(f.xy)
    for (const a of [0.5, 1.5, 3]) {
      ctx.lineWidth = a
      ctx.stroke()
    }
  }
  const ao = new T.CanvasTexture(contact)
  function shade(x: number, z: number, radius: number, strength: number) {
    const g = ctx.createRadialGradient(x, -z, 0, x, -z, radius)
    g.addColorStop(0, 'rgba(0,0,0,' + strength + ')')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - radius, -z - radius, 2 * radius, 2 * radius)
  }
  function bake() {
    ao.needsUpdate = true
  }
  const pos: number[] = [],
    uv: number[] = [],
    norm: number[] = []
  const slope = new T.Vector3()
  function vertex(x: number, z: number) {
    const i = pos.length / 3
    pos.push(x, elevation(x, z), z)
    uv.push((x - west) / width, (south - z) / depth)
    slope
      .set(elevation(x - 1, z) - elevation(x + 1, z), 2, elevation(x, z - 1) - elevation(x, z + 1))
      .normalize()
      .toArray(norm, norm.length)
    return i
  }
  for (const id of terrain.sampleIds) vertex((id % 601) - 290, Math.floor(id / 601) - 120)
  const indices = terrain.indices.slice()
  const rim = extendTerrain(terrain.sampleIds, vertex, indices)
  const g = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', pos, 3],
    ['normal', norm, 3],
    ['uv', uv, 2],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(data, size))
  g.setIndex(indices)
  const grass = texture('leafy_grass'),
    stone = texture('concrete_floor_02'),
    brick = texture('brick_pavement')
  const lamps = document.createElement('canvas')
  lamps.width = width * 4
  lamps.height = depth * 4
  const lc = lamps.getContext('2d')!
  const glow = new T.CanvasTexture(lamps)
  function illuminate(points: { x: number; z: number }[]) {
    lc.setTransform(4, 0, 0, 4, -west * 4, -north * 4)
    lc.fillStyle = '#000'
    lc.fillRect(west, north, width, depth)
    lc.globalCompositeOperation = 'lighter'
    for (const { x, z } of points) {
      const g = lc.createRadialGradient(x, z, 0, x, z, 10)
      for (const [d, a] of [
        [0, 0.97],
        [0.2, 0.76],
        [0.55, 0.22],
        [1, 0],
      ])
        g.addColorStop(d, 'rgba(255,255,255,' + a + ')')
      lc.fillStyle = g
      lc.fillRect(x - 10, z - 10, 20, 20)
    }
    glow.needsUpdate = true
  }
  const far = distantShade()
  const mat = new T.MeshLambertMaterial({ map: mask })
  const climate = { value: new T.Vector4() },
    phase = { value: 0 },
    lights = { value: 0 }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      sod: { value: grass },
      stone: { value: stone },
      brick: { value: brick },
      contact: { value: ao },
      canopy: { value: far.texture },
      lamps: { value: glow },
      climate,
      phase,
      lights,
      horizon: { value: weather.horizon },
      solar: { value: weather.sun },
    })
    s.fragmentShader =
      'uniform sampler2D canopy,sod,stone,brick,contact,lamps; uniform vec4 climate; uniform float lights,phase; uniform vec3 horizon,solar;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 vec2 p=vMapUv*vec2(${width}.,${depth}.)-vec2(${-west}.,${south}.);
 vec2 q=vec2(p.x+.247,-p.y+2.606); q.y+=.014474*q.x;
 if(q.x>.08&&q.x<73.94&&abs(q.y)<2.38)discard;
 vec3 surface=texture2D(map,vMapUv).rgb;
 if(q.x>-.31&&q.x<74.02&&abs(q.y)<3.35)surface=vec3(1.,0.,0.);
 float nearEdge=max(surface.r,max(surface.g,surface.b));
 vec3 grit=texture2D(stone,p*.48).rgb;
 vec3 turf=texture2D(sod,p*.40).rgb;
 float variance=texture2D(sod,p*.022).r;
 float wear=texture2D(stone,p*.083).r;
 float speckle=texture2D(stone,p*3.).r;
 float dry=clamp(1.42*variance-.58*wear+.13,0.,1.);
 float verge=smoothstep(.04,.34,nearEdge)*(1.-smoothstep(.39,.83,nearEdge));
 // Cut direction in the centre, patchier grass on the hill behind the halls.
 float swath=.81+.19*smoothstep(76.,109.,abs(p.y));
 float stripe=.068*sin(1.06*(p.x+p.y*.19)+variance*.53);
 float wave=texture2D(sod,(p*mat2(.72,-.69,.69,.72))*.126).g;
 float tuft=(wave-.25)*.94*swath;
 float value=.14+turf.g*3.85+1.27*variance+1.04*speckle+stripe+tuft;
 vec3 blade=mix(vec3(.041,.097,.016),vec3(.161,.174,.052),dry*dry*.84);
 blade=mix(blade,vec3(.055,.144,.033),climate.y*.74);
 blade=mix(blade,vec3(.205,.154,.064),climate.x*.75);
 vec3 grass=blade*value+max(turf.r-turf.g,0.)*vec3(.32,.19,.01);
 grass=mix(grass,vec3(.118,.073,.028)*(.5+3.*grit.r),verge*.84);
 vec2 panel=vec2(p.x+p.y*.01447,q.y+2.6)/vec2(2.65,2.18);
 if(abs(q.y)>5.2||q.x<0.||q.x>74.)panel=vec2(p.x,p.y)*.47;
 vec2 lines=abs(fract(panel+.5)-.5),fw=max(vec2(.0001),fwidth(panel));
 float seam=max(1.-smoothstep(.0008,.0023+fw.x,lines.x),1.-smoothstep(.0008,.0023+fw.y,lines.y));
 float cracks=1.-smoothstep(.006,.065,max(fw.x,fw.y));
 float seed=fract(sin(dot(floor(panel),vec2(37.13,75.1)))*714.33);
 vec3 cement=vec3(.62,.543,.437)*(.275+grit.r*1.05+speckle*.59+wear*.47+seed*.048);
 cement*=1.-.64*seam*cracks;
 cement*=1.-.23*verge;
 vec3 bricks=texture2D(brick,p*.42).rgb*vec3(2.35,1.60,1.16)*(.91+wear*.29);
 float pavement=smoothstep(.36,.65,dot(surface,vec3(1.))+.28*(turf.r-.21));
 vec3 asphalt=vec3(.061,.067,.068)*(.49+grit.r*.77+speckle*.47+wear*.39);
 vec3 hard=(cement*surface.r+bricks*surface.g+asphalt*surface.b)/max(.01,dot(surface,vec3(1.)));
 // Painted strokes contain both blue and red, unlike the asphalt and paving masks.
 float markings=smoothstep(.14,.93,surface.r);
 float road=smoothstep(.65,.98,surface.b);
 vec3 paint=mix(vec3(.85,.43,.025),vec3(.82,.80,.72),smoothstep(.52,.85,surface.g/max(.01,surface.r)));
 hard=mix(hard,mix(asphalt,paint*(.72+speckle*.49)*(.92+grit.r*.11),markings),road);
 vec3 base=mix(grass,hard,pavement);
 float puddle=climate.z*pavement*smoothstep(.23,.46,wear*.83+variance*.5+grit.r*.1);
 float snow=climate.w*mix(.98,smoothstep(.09,.52,wear+grit.g*.13)*.8,pavement);
 base=mix(base*(1.-climate.z*(.29+pavement*.23)),vec3(.85,.905,1.)*(.69+speckle*.83),snow);
 float occlusion=texture2D(contact,vMapUv).r;
 float poolLight=texture2D(lamps,vMapUv).r*lights;
 diffuseColor.rgb=base*occlusion;
 `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
 #include <lights_fragment_end>
 float distant=smoothstep(38.,79.,distance(p,vec2(cameraPosition.x,-cameraPosition.z)));
 float shade=texture2D(canopy,vMapUv).r;
 reflectedLight.directDiffuse*=1.-shade*distant*.87;
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 outgoingLight+=vec3(1.,.565,.24)*diffuseColor.rgb*poolLight*1.91;
 if(climate.z>.01&&pavement>.01){
   vec3 v=normalize(vec3(p.x,0.,-p.y)-vec3(cameraPosition.x,max(1.3,distance(p,vec2(cameraPosition.x,-cameraPosition.z))*.04),cameraPosition.z));
   float fresnel=pow(1.-abs(v.y),3.);
   float shine=pow(max(0.,dot(reflect(v,vec3(0,1,0)),solar)),67.);
   float scatter=.46+.36*speckle+.12*sin(phase*11.+34.*p.x+wear*93.);
   vec3 reflected=horizon*(.071+.34*fresnel)+vec3(1.,.56,.19)*poolLight*.35;
   outgoingLight+=puddle*scatter*(reflected+vec3(.4,.34,.28)*shine);
 }
 #include <opaque_fragment>`,
        )
  }
  const mesh = new T.Mesh(g, mat)
  mesh.receiveShadow = true
  scene.add(mesh)
  const backdrop = createBackdrop(scene, grass, rim)
  const blades = createLawn(scene, mask, climate, phase)
  function update(seconds: number, camera: T.Camera, quality: number) {
    phase.value = seconds
    lights.value = weather.night
    climate.value.set(weather.winter, weather.spring, weather.wet, weather.snow)
    far.project()
    backdrop()
    blades(camera, quality)
  }
  return { canopy: far.canopy, paved, shade, bake, illuminate, update }
}
