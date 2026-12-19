import { borders, chairSites } from './archCourts'
import pads from '../study/data/pads.json'
import { approach, flights, refineApproach, registerSurface } from './approach'
import { depth, extendTerrain, extraPaving, north, west, width, south } from './extension'
import { pavementDetails } from './streets'
import type { Tree } from './oaks'
import { distantShade } from './shade'
import { weather } from './conditions'
import { createBackdrop } from './horizon'
import { createLawn } from './lawn'
import * as T from 'three'
import { asset } from './assets'
import { seeded } from './world'
import terrain from '../study/data/compact.json'
import paving from '../study/data/paving.json'
import buildings from '../study/data/buildings.json'
export const texture = (name: string) => {
  const t = new T.TextureLoader().load(asset(name + '.webp'))
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
// One periodic texture stores the orientation, lightness and roughness of
// short, overlapping grass blades. Alpha doubles as granular paving detail.
// Mipmaps attenuate these features with pixel footprint, including at grazing angles.
function groundDetail() {
  const size = 512,
    mask = size - 1,
    pixels = new Uint8ClampedArray(size * size * 4)
  const random = seeded(634851)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = 128
    pixels[i + 2] = 54 + 80 * random()
    pixels[i + 3] = 255 * random()
  }
  for (let blade = 0; blade < 22400; blade++) {
    const x = random() * size,
      y = random() * size
    const phi = random() * Math.PI + Math.sin(y * 0.01227) * 0.47
    const dx = Math.cos(phi),
      dy = Math.sin(phi)
    const n = Math.floor(6 + 14 * random())
    const light = 75 + 104 * random()
    const crease = random() > 0.5 ? 1 : -1
    for (let k = 0; k < n; k++) {
      const f = k / n
      const bend = f * f * 1.9
      const u = x + k * dx - dy * bend,
        v = y + k * dy + dx * bend
      for (let j = -1; j <= 1; j++) {
        if (j !== 0 && f > 0.72) continue
        const col = Math.floor(u - j * dy) & mask,
          row = Math.floor(v + j * dx) & mask
        const i = (row * size + col) * 4
        const slope = crease * (j === 0 ? 0.43 : j)
        pixels[i] = 128 + dy * 102 * slope
        pixels[i + 1] = 128 - dx * 102 * slope
        pixels[i + 2] = light + f * 56 - 28 - 29 * slope
      }
    }
  }
  const result = new T.DataTexture(new Uint8Array(pixels.buffer), size, size)
  result.wrapS = result.wrapT = T.RepeatWrapping
  result.magFilter = T.LinearFilter
  result.minFilter = T.LinearMipMapLinearFilter
  result.generateMipmaps = true
  result.anisotropy = 8
  result.needsUpdate = true
  return result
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
  const administrationCourt = pads.find((p) => p.id === 24621)
  if (administrationCourt) {
    path(administrationCourt.xy)
    ctx.fillStyle = '#00ff00'
    ctx.fill('evenodd')
  }
  pavementDetails(ctx)
  ctx.fillStyle = '#ff0000'
  ctx.fillRect(-14.498, 119.602, 17.83, 5.884)
  ctx.fillRect(-14.774, 124.78, 17.998, 3.86)
  ctx.fillRect(-1.911, 116.888, 5.221, 3.12)
  ctx.fillRect(0.412, 115.977, 10.398, 3.32)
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
  // Join surveyed paved areas across the library crossing. Keep the central
  // grass bank between the two shorter east flights visible.
  ctx.fillStyle = '#ff0000'
  ctx.fillRect(-184.86, -14.72, 5.02, 29.88)
  ctx.fillRect(-190.14, -5.96, 5.61, 12.1)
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
  // Encode trampled soil in the red/blue difference of the existing contact
  // texture. Broad soft areas merge with broken marks around exposed roots.
  // Use the existing red/blue soil mask to settle foundation plantings
  // into the terrain. The blade shader reads the same field as the turf.
  function mulch(x: number, z: number, r: number) {
    const g = ctx.createRadialGradient(x, -z, r * 0.29, x, -z, r)
    g.addColorStop(0, 'rgba(151,52,7,.96)')
    g.addColorStop(0.72, 'rgba(152,55,6,.75)')
    g.addColorStop(1, 'rgba(159,59,5,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, -z - r, 2 * r, 2 * r)
  }
  function canopy(trees: Tree[]) {
    far.canopy(trees)
    for (const t of trees) {
      ctx.save()
      ctx.translate(t.x, -t.z)
      ctx.rotate(t.x * 0.843 + t.z * 0.481)
      ctx.scale(t.scale, t.scale)
      const fill = ctx.createRadialGradient(0, 0, 0.32, 0, 0, 2.46)
      fill.addColorStop(0, 'rgba(153,57,8,.82)')
      fill.addColorStop(0.43, 'rgba(156,56,7,.59)')
      fill.addColorStop(1, 'rgba(160,68,9,0)')
      ctx.fillStyle = fill
      ctx.beginPath()
      for (let i = 0; i <= 48; i++) {
        const a = (i * Math.PI) / 24
        const radius = 2.08 + 0.39 * Math.sin(a * 5 + t.x) + 0.33 * Math.cos(a * 8 + t.z)
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius)
      }
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ao.needsUpdate = true
  }
  function bake() {
    // Static, soft ambient contacts underneath the porch slabs and the
    // brick cheeks of the three stair flights. Keep these off the shadow map.
    function contact(x: number, z: number, angle: number, w: number, h: number) {
      ctx.save()
      ctx.translate(x, -z)
      ctx.rotate(angle)
      for (const [r, a] of [
        [0.72, 0.105],
        [0.37, 0.139],
        [0.179, 0.237],
        [0.054, 0.33],
      ]) {
        ctx.fillStyle = 'rgba(0,0,0,' + a + ')'
        ctx.fillRect(-w / 2 - r, -h / 2 - r, w + r * 2, h + r * 2)
      }
      ctx.restore()
    }
    for (const f of flights) {
      for (const sign of [-1, 1])
        contact((f.start + f.end) * 0.5, f.z + sign * (f.width * 0.5 + 0.145), 0, f.end - f.start, 0.46)
    }
    for (const [x, z, d, w] of borders) contact(x, z, 0, d, w)
    contact(164.878, -4.409, 0.0356, 6.89, 3.55)
    for (const [x, z, yaw] of chairSites) contact(x, z, yaw, 0.661, 0.588)
    for (const e of weather.entries) {
      const d = e.depth * 0.5
      contact(e.x + d * e.s, e.z + d * e.c, Math.atan2(-e.c, e.s), e.depth + 0.31, e.half * 2)
    }
    ao.needsUpdate = true
  }
  const pos: number[] = [],
    uv: number[] = [],
    norm: number[] = []
  const slope = new T.Vector3()
  function vertex(x: number, z: number) {
    const i = pos.length / 3
    pos.push(x, approach(x, z, true), z)
    uv.push((x - west) / width, (south - z) / depth)
    slope
      .set(approach(x - 1, z) - approach(x + 1, z), 2, approach(x, z - 1) - approach(x, z + 1))
      .normalize()
      .toArray(norm, norm.length)
    return i
  }
  for (const id of terrain.sampleIds) vertex((id % 601) - 290, Math.floor(id / 601) - 120)
  const triangles = terrain.indices.slice()
  const rim = extendTerrain(terrain.sampleIds, vertex, triangles)
  const indices = refineApproach(pos, triangles, vertex)
  const g = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', pos, 3],
    ['normal', norm, 3],
    ['uv', uv, 2],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(data, size))
  g.setIndex(indices)
  const surface = terrainSampler(g)
  registerSurface(surface)
  const grass = texture('leafy_grass'),
    stone = texture('concrete_floor_02'),
    brick = texture('brick_pavement')
  grass.anisotropy = stone.anisotropy = brick.anisotropy = 8
  const detail = groundDetail()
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
      fibers: { value: detail },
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
      'uniform sampler2D canopy,sod,stone,brick,contact,lamps,fibers; uniform vec4 climate; uniform float lights,phase; uniform vec3 horizon,solar;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 vec2 p=vMapUv*vec2(${width}.,${depth}.)-vec2(${-west}.,${south}.);
 vec2 q=vec2(p.x+.247,-p.y+2.606); q.y+=.014474*q.x;
 if(q.x>.08&&q.x<73.94&&abs(q.y)<2.38)discard;
 vec3 surface=texture2D(map,vMapUv).rgb;
 if(q.x>-.31&&q.x<74.02&&abs(q.y)<3.35)surface=vec3(1.,0.,0.);
 float nearEdge=min(1.,dot(surface,vec3(1.)));
 vec3 contactTint=texture2D(contact,vMapUv).rgb;
 float roots=clamp((contactTint.r-contactTint.b)*3.2,0.,1.);
 // Compare the path mask with a coarser level to find the band
 // of trampled turf. Its width is in metres, independent of zoom.
 vec3 border=textureLod(map,vMapUv,2.37).rgb;
 float edgeDistance=min(1.,dot(border,vec3(1.)));
 float walked=smoothstep(.043,.45,edgeDistance)*(1.-smoothstep(.48,.92,nearEdge));
 float pathSide=(1.-smoothstep(.515,.97,edgeDistance))*smoothstep(.51,.93,nearEdge);
 float centre=1.-smoothstep(40.,59.,abs(p.y));
 vec2 mowed=mix(p.yx,p,centre);
 // Use stable texture gradients across cell seams. The low-frequency wash
 // breaks the alignment of the underlying photo and of the cut blades.
 vec2 px=dFdx(p),py=dFdy(p);
 vec2 wash=texture2D(sod,p*.017+vec2(7.51,1.3),2.2).rg;
 float variance=wash.r,broad=wash.g;
 vec2 drift=vec2(sin(.76*p.y+.35*p.x),sin(.53*p.x-.24*p.y))*.071+.138*(wash-.21);
 vec3 turf=textureGrad(sod,p*.40+drift,px*.40,py*.40).rgb;
 mat2 turn=mat2(.78,-.63,.63,.78);
 vec2 weave=turn*p;
 vec4 fine=textureGrad(fibers,weave*.84+drift,turn*px*.84,turn*py*.84);
 vec4 coarse=textureGrad(fibers,p*.126-drift,px*.126,py*.126);
 vec3 second=textureGrad(sod,weave*.289-drift,turn*px*.289,turn*py*.289).rgb;
 turf=mix(turf,second,smoothstep(.152,.329,broad)*.83);
 vec3 grit=texture2D(stone,p*.48).rgb;
 float wear=texture2D(stone,p*.083).r;
 float speckle=.20+(fine.a-.5)*.51;
 float dry=clamp(variance*.968-.314*wear+.084+.35*walked,0.,1.);
 float verge=smoothstep(.015,.29,nearEdge)*(1.-smoothstep(.49,.97,nearEdge));
 // Different mowing directions on the long lawn and the side slopes.
 // The broad passes line up with the pool, drifting slightly near the
 // borders. Finer cross-cuts lose contrast before they become subpixel.
 float localWear=.78+.22*centre;
 vec2 mower=vec2((mowed.y-.026*mowed.x)*1.237,.89*mowed.x+.157*mowed.y);
 mower+=vec2(.117*sin(mowed.x*.138),.246*sin(mowed.y*.077))+wash*.34;
 vec2 band=1.-smoothstep(vec2(.67),vec2(2.83),fwidth(mower));
 float swath=sin(mower.x);
 float grainAngle=clamp(.54+solar.y*.28+abs(solar.x)*.27,0.,1.);
 float stripe=(.052+.076*centre)*band.x*swath*(1.327-.45*swath*swath)*grainAngle;
 stripe+=(.095-.054*centre)*band.y*sin(mower.y);
 float tuft=(coarse.b-.465)*.795*localWear;
 float value=max(.37,.483+turf.g*3.146+1.024*variance+stripe+tuft);
 value*=clamp(1.+(fine.b-.466)*1.257+(coarse.a-.5)*.227,.427,1.654);
 vec3 blade=mix(vec3(.034,.093,.016),vec3(.151,.174,.054),dry*dry*.943);
 blade=mix(blade,vec3(.048,.136,.032),climate.y*.73);
 blade=mix(blade,vec3(.198,.149,.064),climate.x*.75);
 vec3 grass=blade*value+max(turf.r-turf.g,0.)*vec3(.134,.103,.008);
 float thinning=smoothstep(.27,.79,dry)*smoothstep(.148,.396,broad)*.174;
 vec3 soil=vec3(.125,.076,.034)*(.615+2.17*grit.r);
 float trampling=walked*clamp(.111+.316*coarse.a+.251*(fine.a-.5)+.29*variance,0.,.678);
 grass=mix(grass,soil,min(1.,verge*(.257+.451*coarse.a)+roots+thinning+trampling));
 grass*=1.-.092*walked;
 vec2 panel=vec2((p.x+p.y*.01447+.247)/2.474,(abs(q.y)-2.605)/2.176);
 if(abs(q.y)>5.22||q.x<0.||q.x>74.)panel=vec2(p.x,p.y)*.47;
 vec2 lines=abs(fract(panel+.5)-.5),fw=max(vec2(.0001),fwidth(panel));
 // Filter real-world joint widths per axis. Long seams remain sharp
 // where only the perpendicular family has become subpixel.
 vec2 jointWidth=vec2(.00185,.0021)*(.85+.62*grit.r);
 vec2 joint=1.-smoothstep(jointWidth-.53*fw,jointWidth+.53*fw,lines);
 joint*=min(vec2(1.),jointWidth*2./fw);
 float seam=max(joint.x,joint.y);
 float cracks=1.-smoothstep(.006,.065,min(fw.x,fw.y));
 float panelDetail=1.-smoothstep(.13,.7,max(fw.x,fw.y));
 float seed=mix(.5,fract(sin(dot(floor(panel),vec2(37.13,75.1)))*714.33),panelDetail);
 vec3 cement=vec3(.62,.543,.437)*(.275+grit.r*1.05+speckle*.59+wear*.47+seed*.048);
 cement*=1.-.58*seam;
 cement*=1.-.231*verge-.107*pathSide;
 // A narrow margin of fine aggregate and faint rain marks at the path edge.
 float runoff=pathSide*(.314+grit.r+.593*coarse.a);
 cement=mix(cement,cement*vec3(.92,.834,.704),runoff);
 float gritSpot=smoothstep(.77,.95,fine.a)+.53*(1.-smoothstep(.015,.14,coarse.a));
 cement*=1.-.23*gritSpot;
 float bevel=max(1.-smoothstep(.003,.009+fw.x,lines.x),1.-smoothstep(.003,.009+fw.y,lines.y));
 cement*=1.-.11*bevel*(1.-smoothstep(.004,.028,max(fw.x,fw.y)));
 float repair=smoothstep(.952,.991,seed)*(.65+.29*wear);
 cement*=mix(vec3(1.),vec3(.866,.904,.939),repair);
 float deposit=smoothstep(.59,.72,wear+variance*.38)*(.22+.78*max(seam*cracks,verge));
 cement*=mix(vec3(1.),vec3(.76,.66,.58),deposit);

 // Follow the pool azimuth through the apron, including transverse
 // soldier courses. Preserve antialiasing across orientation changes.
 vec2 pavedUV=p*.42;
 vec2 brickDx=px*.42,brickDy=py*.42;
 float edgeAlong=min(abs(q.x-.03),abs(q.x-74.2));
 if(abs(q.y)<4.52&&edgeAlong<4.22){
   pavedUV=vec2(p.x+p.y*.01447,q.y)*.42;
   if(abs(q.y)>4.22||edgeAlong<.382||edgeAlong>3.92){
     pavedUV=pavedUV.yx;
     brickDx=brickDx.yx;
     brickDy=brickDy.yx;
   }
 }
 vec3 bricks=textureGrad(brick,pavedUV,brickDx,brickDy).rgb*vec3(2.31,1.61,1.17)*(.86+wear*.34+variance*.21);
 float edgeAA=clamp(fwidth(nearEdge)*.56,.047,.43);
 float pavement=smoothstep(.482-edgeAA,.482+edgeAA,
                        nearEdge+.19*(coarse.b-.46)+.267*(fine.b-.46)+.087*(fine.a-.5));
 // A narrow bright bevel catches the light above the dirt strip.
 cement*=1.+.161*verge*smoothstep(.47,.73,nearEdge)*(1.-smoothstep(.012,.077,max(fw.x,fw.y)));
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
 // The exposed coping has a thin recessed base. Fade the dense contact
 // over the first few centimetres and continue with a broad soft shadow.
 vec2 toRim=abs(vec2(p.x+p.y*.01447-36.807,q.y))-vec2(37.017,2.54);
 float rimDistance=length(max(toRim,vec2(0.)));
 float rimContact=(1.-smoothstep(.0,.19,rimDistance))*.42+(1.-smoothstep(.0,.74,rimDistance))*.193;
 float foot=min(min(abs(q.x-14.78),abs(q.x-29.43)),min(abs(q.x-44.15),abs(q.x-58.60)));
 vec2 toStair=vec2(max(0.,foot-.785),max(0.,abs(q.y)-4.526));
 float stairContact=1.-smoothstep(0.,.216,length(toStair));
 float occlusion=contactTint.r*(1.-rimContact)*(1.-.324*stairContact);
 float collected=rimContact*(.31+.63*speckle+wear*.17);
 base*=mix(vec3(1.),vec3(.73,.65,.59),collected);
 float poolLight=texture2D(lamps,vMapUv).r*lights;
 diffuseColor.rgb=base*occlusion;
 `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
 #include <normal_fragment_begin>
 // A small, filtered normal change catches side light on cut leaves, grit
 // and hand-tooled joints without an extra height texture or parallax loop.
 vec2 fiberSlope=(fine.rg-.5)*.49+(coarse.rg-.5)*.176;
 vec2 gravel=(vec2(fine.a,coarse.a)-.5)*.146;
 vec2 slopeXZ=mix(fiberSlope,gravel,pavement)*(1.-snow*.86);
 normal=normalize(normal+mat3(viewMatrix)*vec3(slopeXZ.x,0.,-slopeXZ.y));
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
   float scatter=.46+.36*speckle+.12*cracks*sin(phase*11.+34.*p.x+wear*93.);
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
  const blades = createLawn(scene, paved, surface, climate, phase, ao)
  function update(seconds: number, camera: T.Camera, quality: number) {
    phase.value = seconds
    lights.value = weather.night
    climate.value.set(weather.winter, weather.spring, weather.wet, weather.snow)
    far.project()
    backdrop()
    blades(camera)
  }
  return { canopy, paved, surface, shade, mulch, bake, illuminate, update }
}

// Index the actual rendered triangles. The one-metre survey and the simplified
// mesh disagree by several blade lengths in places, especially beside paths.
export function terrainSampler(g: T.BufferGeometry) {
  const p = g.getAttribute('position').array
  const indices = g.index!.array
  const cols = width / 2,
    rows = depth / 2
  const offsets = new Uint32Array(cols * rows + 1)
  const col = (x: number) => Math.min(cols - 1, Math.max(0, Math.floor((x - west) * 0.5)))
  const row = (z: number) => Math.min(rows - 1, Math.max(0, Math.floor((z - north) * 0.5)))
  // Count references and pack them into a single array. No per-root allocations.
  function visit(fill?: Uint32Array) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i],
        b = 3 * indices[i + 1],
        c = 3 * indices[i + 2]
      const x0 = col(Math.min(p[a], p[b], p[c])),
        x1 = col(Math.max(p[a], p[b], p[c]))
      const z0 = row(Math.min(p[a + 2], p[b + 2], p[c + 2])),
        z1 = row(Math.max(p[a + 2], p[b + 2], p[c + 2]))
      for (let z = z0; z <= z1; z++)
        for (let k = z * cols + x0; k <= z * cols + x1; k++) {
          if (fill) fill[--offsets[k]] = i
          else offsets[k]++
        }
    }
  }
  visit()
  for (let i = 1; i < offsets.length; i++) offsets[i] += offsets[i - 1]
  const refs = new Uint32Array(offsets[offsets.length - 1])
  visit(refs)
  return (x: number, z: number) => {
    if (x < west || x > west + width || z < north || z > south) return
    const cell = col(x) + row(z) * cols
    for (let k = offsets[cell]; k < offsets[cell + 1]; k++) {
      const i = refs[k],
        a = 3 * indices[i],
        b = 3 * indices[i + 1],
        c = 3 * indices[i + 2]
      const bx = p[b] - p[a],
        bz = p[b + 2] - p[a + 2],
        cx = p[c] - p[a],
        cz = p[c + 2] - p[a + 2]
      const det = bx * cz - bz * cx
      if (Math.abs(det) < 1e-10) continue
      const u = ((x - p[a]) * cz - (z - p[a + 2]) * cx) / det
      if (u < -1e-7 || u > 1.0000001) continue
      const v = (bx * (z - p[a + 2]) - bz * (x - p[a])) / det
      if (v >= -1e-7 && u + v <= 1.0000001)
        return p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1])
    }
  }
}
