import { addDay } from './campus'
import * as T from 'three'
import { solar } from './solar'
import { texture } from './land'
import { weather as w } from './conditions'
import { elevation, seeded } from './world'

type Season = 'spring' | 'summer' | 'autumn' | 'winter'
type Sky = 'clear' | 'mist' | 'rain' | 'snow'
export const climate = {
  date: '2026-10-14',
  hour: 15.25,
  season: 'autumn' as Season,
  sky: 'clear' as Sky,
  cycle: true,
  busy: true,
}
const { smoothstep, lerp } = T.MathUtils
const color = (n: number) => new T.Color(n)
const moonlight = color(0x8bb3fe),
  nightHaze = color(0x384c65),
  daySky = color(0x1e6ec1),
  dayHaze = color(0xc5ddf6)
const greySky = color(0x778895),
  greyHaze = color(0xc9d1d4),
  duskSky = color(0x594c79),
  duskHaze = color(0xffaf76)
const evening = color(0xff9845),
  noon = color(0xfff5dd),
  overcast = color(0xc6d4ea),
  deep = color(0x101d39)
const fillDay = color(0xdceaff),
  fillNight = color(0x6c8fcc),
  groundDay = color(0xceac8f),
  groundNight = color(0x6a6173)

export function environment(
  scene: T.Scene,
  sun: T.DirectionalLight,
  hemi: T.HemisphereLight,
  renderer: T.WebGLRenderer,
  lamps: { x: number; z: number }[],
) {
  const skyMap = texture('sky')
  skyMap.anisotropy = 1
  skyMap.mapping = T.EquirectangularReflectionMapping
  scene.environment = skyMap
  const air = { value: new T.Vector4() },
    time = { value: 0 }
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      clouds: { value: skyMap },
      sun: { value: w.sun },
      topColor: { value: w.sky },
      bottomColor: { value: w.horizon },
      air,
      time,
    },
    vertexShader: `varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_Position.z=0.;
    #else
      gl_Position.z=gl_Position.w;
    #endif
  }`,
    fragmentShader: `uniform sampler2D clouds;uniform vec3 topColor,bottomColor,sun;uniform vec4 air;uniform float time;
    varying vec3 ray;
    float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.143, .217,.137));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
    void main(){
      vec3 n=normalize(ray);
      vec2 uv=vec2(atan(n.z,n.x)*.15915494+.197+time*.00022,asin(n.y)*.31831+.5);
      vec3 photo=textureLod(clouds,uv,0.).rgb;
      float ch=smoothstep(.055,.68,photo.r)*smoothstep(.018,.12,n.y);
      float day=air.x, grey=air.y, golden=air.z;
      float toward=max(0.,dot(n,sun));
      vec3 sky=mix(bottomColor,topColor,pow(smoothstep(-.05,.54,n.y),.397));
      vec3 cloud=mix(vec3(.044,.068,.113),mix(vec3(1.02,1.03,1.04),vec3(1.18,.54,.26),golden),day);
      sky=mix(sky,cloud*(.65+.42*photo.r),ch*(.57+.275*day)*(1.-grey*.2));
      sky+=mix(vec3(1.,.93,.81),vec3(1.,.49,.105),golden)*(pow(toward,11.)*.14+pow(toward,98.)*.21+pow(toward,570.)*.46+smoothstep(.99992,.999985,toward)*7.)*day*(1.-grey);
      if(day<.95&&n.y>0.){
        vec2 p=vec2(atan(n.z,n.x),asin(n.y))*183.;
        float seed=hash(floor(p));
        float stars=step(.994,seed)*(1.-smoothstep(.0,.22,length(fract(p)-.5)))*smoothstep(.015,.24,n.y);
        float m=max(dot(n,normalize(vec3(-.9,.35,.32))),0.);
        sky+=vec3(.68,.82,1.)*(stars*.78+pow(m,90.)*.043+pow(m,1250.)*.095+smoothstep(.99987,.99992,m))*(1.-day)*(1.-grey);
      }
      gl_FragColor=vec4(mix(bottomColor,sky,smoothstep(-.035,.05,n.y)),1.);
      #include <colorspace_fragment>
    }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(1, 42, 24), mat)
  dome.renderOrder = 80
  dome.frustumCulled = false
  scene.add(dome)
  const drops = precipitation(scene, time)
  const glow = lanterns(scene, lamps)
  const fog = scene.fog as T.FogExp2
  let density = 0,
    previous = NaN,
    lastDate = '',
    exposure = NaN,
    lastSky = '',
    lastSeason = ''
  function update(dt: number, t: number, camera: T.Camera, advance: boolean) {
    if (climate.cycle && advance) {
      climate.hour += dt / 3600
      if (climate.hour >= 24) {
        climate.date = addDay(climate.date)
        climate.hour %= 24
      }
    }
    time.value = t
    const { hour, sky, season } = climate
    if (previous !== hour || lastSky !== sky || lastSeason !== season || lastDate !== climate.date) {
      lastDate = climate.date
      previous = hour
      lastSky = sky
      lastSeason = season
      w.autumn = +(season === 'autumn')
      w.spring = +(season === 'spring')
      w.winter = +(season === 'winter')
      w.hour = hour
      w.wet = w.rain = +(sky === 'rain')
      w.mist = +(sky === 'mist')
      w.snow = +(sky === 'snow')
      const grey = w.rain * 0.93 + w.snow * 0.78 + w.mist * 0.62
      const h = solar(climate.date, hour, w.sun)
      const day = (w.day = smoothstep(h, -0.17, 0.15))
      w.night = 1 - day
      const golden = (1 - smoothstep(h, 0.05, 0.48)) * (1 - grey)
      const warm = golden * day
      w.sky
        .copy(daySky)
        .lerp(duskSky, warm * 0.6)
        .lerp(greySky, grey)
        .lerp(deep, w.night)
      w.horizon
        .copy(dayHaze)
        .lerp(duskHaze, warm * 0.98)
        .lerp(greyHaze, grey)
        .lerp(nightHaze, w.night)
      fog.color.copy(w.horizon)
      // Keep the brick and columns distinct across the 400 m axis. Reserve
      // dense aerial perspective for low sun, weather and elevated views.
      density =
        0.00053 + 0.00064 * warm + 0.00056 * w.night + w.rain * 0.0037 + w.snow * 0.0048 + w.mist * 0.008
      sun.color
        .copy(noon)
        .lerp(evening, Math.min(1, warm + 0.14))
        .lerp(overcast, grey)
        .lerp(moonlight, w.night)
      sun.intensity = (3.86 + 1.15 * warm) * day * (1 - grey * 0.99) + 0.38 * w.night
      hemi.color.copy(fillDay).lerp(overcast, grey).lerp(fillNight, w.night)
      hemi.groundColor.copy(groundDay).lerp(greyHaze, w.snow).lerp(groundNight, w.night)
      hemi.intensity = lerp(1.06 + grey * 0.83 - 0.28 * warm, 0.48, w.night)
      scene.environmentIntensity = 0.19 * day + 0.028 * w.night
      exposure = 1.04 - w.snow * 0.08 + warm * 0.12 + w.night * 0.29
      air.value.set(day, grey, warm, h)
      glow.opacity = smoothstep(w.night, 0.04, 0.91) + warm * 0.11
      glow.visible = glow.opacity > 0.01
    }
    const shelter = nearestCover(camera.position)
    const cover = shelter ? 1 - smoothstep(shelter.distance, 0.01, 0.69) : 0
    const target = exposure * (1 + cover * (w.day * 0.077 + w.night * 0.041))
    renderer.toneMappingExposure = T.MathUtils.damp(
      renderer.toneMappingExposure,
      target,
      4.2,
      Math.max(0, dt),
    )
    fog.density = density + 0.00089 * smoothstep(camera.position.y, 25, 100)
    drops(shelter)
  }
  return update
}

function lanterns(scene: T.Scene, lamps: { x: number; z: number }[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [r, a] of [
    [0, 1],
    [0.065, 0.94],
    [0.16, 0.45],
    [0.42, 0.105],
    [1, 0],
  ])
    gradient.addColorStop(r, 'rgba(255,204,126,' + a + ')')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lamps.flatMap(({ x, z }) => [x, elevation(x, z) + 3.89, z]),
      3,
    ),
  )
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.PointsMaterial({
    map,
    transparent: true,
    depthWrite: false,
    size: 4.65,
    blending: T.AdditiveBlending,
    toneMapped: false,
  })
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       #ifdef USE_REVERSED_DEPTH_BUFFER
         gl_Position.z+=.035*.2/max(.5,gl_Position.w);
       #else
         gl_Position.z-=.18;
       #endif`,
    )
  }
  const lights = new T.Points(geo, mat)
  lights.renderOrder = 90
  scene.add(lights)
  return mat
}
function nearestCover(p: T.Vector3) {
  let distance = 100,
    chosen: (typeof w.entries)[number] | undefined
  for (const e of w.entries) {
    const dx = p.x - e.x,
      dz = p.z - e.z
    const depth = dx * e.s + dz * e.c,
      lateral = Math.abs(dx * e.c - dz * e.s)
    const d = Math.max(lateral - e.half, depth - e.depth, -depth - 1, p.y - e.top)
    if (d < distance) {
      chosen = e
      distance = d
    }
  }
  return chosen ? { e: chosen, distance } : undefined
}
function precipitation(scene: T.Scene, time: { value: number }) {
  const rng = seeded(1054),
    points: number[] = []
  for (let i = 0; i < 4800; i++) points.push(rng() * 28, rng() * 17, rng() * 28)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const mode = { value: 0 },
    light = { value: 1 }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time,
      mode,
      light,
      roof: { value: new T.Vector4() },
      cover: { value: new T.Vector4() },
    },
    vertexShader: `uniform float time,mode; uniform vec4 roof,cover; varying float alpha;
 void main(){
  vec3 p=position;float phase=p.z*7.+p.x;
  p.y-=time*(mode>.5?1.25+.45*sin(phase):13.);
  p.x+=time*.85+sin(time*1.4+phase)*.35*mode;
  p.z+=sin(time+phase)*.43*mode;
  p=mod(p-cameraPosition+vec3(14.,6.,14.),vec3(28.,17.,28.))-vec3(14.,6.,14.);
  float r=length(p);
  alpha=(1.-smoothstep(8.,14.,r))*smoothstep(.65,2.4,r);
  vec3 world=p+cameraPosition;
  vec2 offset=world.xz-roof.xy;
  float depth=dot(offset,cover.xy);
  float distanceFromRoof=max(max(abs(dot(offset,vec2(cover.y,-cover.x)))-cover.z,max(depth-cover.w,-depth-.51)),world.y-roof.z);
  alpha*=smoothstep(-.02,.19,distanceFromRoof);
  vec4 v=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp((mode>.5?22.:102.)/max(.1,-v.z),2.,34.);
 }`,
    fragmentShader: `uniform float mode,light; varying float alpha;
 void main(){vec2 p=gl_PointCoord-.5;
 float a=mode>.5?.9*(1.-smoothstep(.13,.5,length(p))):.31*(1.-smoothstep(.012,.076,abs(p.x+p.y*.08)))*(1.-abs(p.y)*2.);
 gl_FragColor=vec4(vec3(.88,.92,.99)*light,alpha*a);}`,
  })
  const snow = new T.Points(geo, mat)
  snow.frustumCulled = false
  snow.renderOrder = 100
  scene.add(snow)
  return (area: ReturnType<typeof nearestCover>) => {
    snow.visible = w.rain + w.snow > 0
    if (!snow.visible) return
    const roof = mat.uniforms.roof.value
    const e = area?.e
    if (e && area.distance < 16) {
      roof.set(e.x, e.z, e.top, 0)
      mat.uniforms.cover.value.set(e.s, e.c, e.half, e.depth)
    } else roof.set(0, 0, -100, 0)
    mode.value = w.snow
    light.value = 0.58 + 0.42 * w.day
  }
}
