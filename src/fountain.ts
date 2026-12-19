import * as THREE from 'three'
import { weather } from './conditions'
import { floatingLeaves, rimPanels } from './fountainDetails'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import {
  west,
  angle,
  c,
  s,
  edges,
  levels,
  half,
  stone,
  wet,
  freeboard,
  throwX,
  endCap,
  throat,
  world,
  inside,
  pavement,
  tread,
} from './basinGrade'

// On-axis riser in the last pool, visible in the east-end photographs.
const riser = 69.37

function randomStream() {
  let seed = 64327
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// One tileable field supplies normal slopes (RG), smooth turbulence (B) and
// high-frequency grain (A). Use mipmaps to keep the ripples stable while moving.
function rippleField() {
  const n = 256,
    random = randomStream()
  const field = new Float32Array(n * n)
  for (const cells of [8, 16, 32, 64]) {
    const values = Float32Array.from({ length: cells * cells }, random)
    const at = (x: number, y: number) => values[(y % cells) * cells + (x % cells)]
    const t = (v: number) => v * v * (3 - 2 * v)
    const lerp = THREE.MathUtils.lerp
    for (let j = 0; j < n; j++) {
      const v = (j * cells) / n,
        y = Math.floor(v),
        fy = t(v - y)
      for (let i = 0; i < n; i++) {
        const u = (i * cells) / n,
          x = Math.floor(u),
          fx = t(u - x)
        field[j * n + i] +=
          lerp(lerp(at(x, y), at(x + 1, y), fx), lerp(at(x, y + 1), at(x + 1, y + 1), fx), fy) *
          Math.sqrt(8 / cells)
      }
    }
  }
  const data = new Uint8ClampedArray(n * n * 4)
  const at = (i: number, j: number) => field[((j + n) % n) * n + ((i + n) % n)]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const p = (j * n + i) * 4
      data[p] = 128 + (at(i + 1, j) - at(i - 1, j)) * 460
      data[p + 1] = 128 + (at(i, j + 1) - at(i, j - 1)) * 460
      data[p + 2] = 128 + (at(i, j) - 1.28) * 245
      data[p + 3] = random() * 255
    }
  const texture = new THREE.DataTexture(new Uint8Array(data.buffer), n, n)
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.needsUpdate = true
  return texture
}

let stoneTexture: THREE.DataTexture | undefined
export function granite() {
  if (stoneTexture) return stoneTexture
  const size = 512,
    data = new Uint8ClampedArray(size * size * 4),
    random = randomStream()
  // Granite inclusions cluster in a lighter matrix. Retain a slower
  // mineral field in the alpha channel for stains and wet reflections.
  const wash = Float32Array.from({ length: 16 * 16 }, () => random())
  const smooth = (x: number) => x * x * (3 - 2 * x)
  const lerp = THREE.MathUtils.lerp
  const at = (x: number, y: number) => wash[(y % 16) * 16 + (x % 16)]
  const coarse = (x: number, y: number) => {
    const i = x >> 5,
      j = y >> 5,
      dx = smooth((x & 31) / 32),
      dy = smooth((y & 31) / 32)
    return lerp(lerp(at(i, j), at(i + 1, j), dx), lerp(at(i, j + 1), at(i + 1, j + 1), dx), dy)
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const p = (y * size + x) * 4
      const vein = coarse(x, y)
      const grain = random() + 0.102 * (vein - 0.5)
      const m =
        x > 0 && random() < 0.326
          ? data[p - 4]
          : y > 0 && random() < 0.345
            ? data[p - size * 4]
            : 181 + random() * 53 + (vein - 0.5) * 17 - (grain < 0.092 ? 109 : grain < 0.323 ? 47 : 0)
      data[p] = m
      const oxide = grain < 0.151 ? 8 : 0
      data[p + 1] = m - 2 - oxide * 0.47
      data[p + 2] = m - 6 - oxide
      data[p + 3] = 17 + vein * 218
    }
  const texture = new THREE.DataTexture(new Uint8Array(data.buffer), size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  stoneTexture = texture
  return texture
}

const waterVertex = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  varying vec3 localPos;
  varying vec3 worldPos;
  varying vec2 bounds;
  void main() {
    localPos=position;
    bounds=uv;
    vec4 worldPosition=modelMatrix*vec4(position,1.);
    worldPos=worldPosition.xyz;
    vec4 mvPosition=viewMatrix*worldPosition;
    vec3 transformedNormal=normalMatrix*normal;
    #include <shadowmap_vertex>
    gl_Position=projectionMatrix*mvPosition;
  }
`

const weatherUniforms = /* glsl */ `
  uniform float time;
  uniform float day;
  uniform float rain;
  uniform float autumn;
  uniform float sunStrength;
  uniform float haze;
  uniform vec3 sunDir;
  uniform vec3 zenith;
  uniform vec3 horizon;
  uniform sampler2D normalField;
  const float throat = ${throat};
  const float impact = ${throwX};
  float hash(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*vec3(.103,.119,.097));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }
`

const waterFragment = /* glsl */ `
  ${weatherUniforms}
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  uniform bool receiveShadow;
  #include <shadowmask_pars_fragment>
  uniform sampler2D cloudPhoto;
  uniform float overcast;
  uniform float mirrorY;
  uniform float reflectWeight;
  uniform mat4 mirrorMatrix;
  uniform sampler2D mirror;
  uniform sampler2D previousMirror;
  uniform mat4 previousMatrix;
  uniform float previousY;
  uniform float handoff;
  varying vec3 localPos;
  varying vec3 worldPos;
  varying vec2 bounds;
  const float halfWidth = ${wet};

  // Two staggered grids of concentric waves fade before they touch cell edges.
  vec2 raindrop(vec2 uv) {
    vec2 cell=floor(uv);
    float seed=hash(cell);
    vec2 delta=fract(uv)-(.29+.42*vec2(hash(cell+5.),hash(cell+31.)));
    float radius=length(delta);
    float age=fract(time*(1.07+seed*.85)+seed*31.);
    float pulse=radius-age*.267;
    float amplitude=smoothstep(0.,.055,age)*(1.-age)*(1.-smoothstep(.018,.077,abs(pulse)));
    return amplitude*delta/(.001+radius)*sin(164.*pulse);
  }

  // For off-screen rays and lower graphics tiers, approximate the line of
  // canopy, red brick and pale columns around the open Mall.
  vec3 skyline(vec3 r){
    // Same cloud photograph, orientation and drift as the rendered sky.
    // When a reflection misses the live mirror it stays in the same sky.
    float az=atan(r.z,r.x);
    vec3 sky=mix(horizon,zenith,pow(smoothstep(-.05,.54,r.y),.397));
    vec2 skyUV=vec2(az*.15915494+.197+time*.00022,asin(clamp(r.y,-1.,1.))*.31831+.5);
    float cloud=textureLod(cloudPhoto,skyUV,1.7).r;
    float fraction=smoothstep(.055,.68,cloud)*smoothstep(.018,.12,r.y);
    float warm=(1.-smoothstep(.05,.48,sunDir.y))*(1.-overcast)*day;
    vec3 light=mix(vec3(.044,.068,.113),mix(vec3(1.02,1.03,1.04),vec3(1.18,.54,.26),warm),day);
    sky=mix(sky,light*(.65+.42*cloud),fraction*(.57+.275*day)*(1.-overcast*.2));
    vec2 arc=vec2(az*1.48,r.y*2.);
    vec4 crown=texture2D(normalField,arc);
    float gap=abs(r.z);
    float canopy=smoothstep(.09,.41,gap);
    float treeLine=(.055+canopy*.24)*(.62+.56*crown.b+.22*crown.g);
    float shape=smoothstep(treeLine-.017,treeLine+.017,r.y);
    float ochre=smoothstep(.34,.85,crown.b)*autumn;
    vec3 trees=mix(vec3(.034,.061,.047),vec3(.123,.076,.043),ochre)
             *(.35+1.17*crown.b+.35*crown.a);
    float library=(1.-smoothstep(.11,.135,gap))*step(.0,-r.x);
    float facade=1.-smoothstep(.08,.088,r.y-.023*library*(1.-gap*8.));
    float trim=(1.-smoothstep(.068,.086,gap))*step(.48,fract(r.z*39.));
    vec3 brick=mix(vec3(.195,.082,.044),vec3(.49,.455,.407),trim);
    vec3 ground=mix(trees,brick,library*facade)*(.075+.82*day)+.058*horizon;
    return mix(ground,sky,shape*(1.-library*facade));
  }

  // Coordinates of the mirrored projection at one particular pool level.
  // The older camera matrix stays paired with its own image during handoff.
  vec3 projectWater(sampler2D image, mat4 basis, float h, vec3 jitter, vec3 fallback) {
    vec4 q=basis*vec4(vec3(worldPos.x,-worldPos.z,h-worldPos.y)+jitter,1.);
    vec2 at=q.xy/max(.001,q.w);
    vec2 margin=min(at,1.-at);
    float fade=smoothstep(.003,.085,min(margin.x,margin.y))*step(.05,q.w);
    float parallax=smoothstep(.1,1.5,abs(h-worldPos.y));
    vec3 reflected=texture2D(image,clamp(at,.001,.999)).rgb;
    return mix(fallback,reflected,fade*(.939-.295*parallax));
  }

  void main(){
    vec2 p=localPos.xz;
    vec3 look=cameraPosition-worldPos;
    float dist=length(look);
    vec3 v=look/dist;
    float side=halfWidth-abs(p.y);
    float xMin=min(bounds.x,p.x-${endCap});
    float bank=min(side,min(bounds.y,xMin));
    float channel=1.-smoothstep(throat-.035,throat+.014,abs(p.y));
    float plume=exp(-1.49*abs(bounds.x-impact))*channel;
    float taper=1.-smoothstep(8.,39.,dist);
    vec4 a=texture2D(normalField,p*vec2(.45,.164)+vec2(-.056,.016)*time);
    vec4 b=texture2D(normalField,p.yx*vec2(.32,.252)+vec2(.017,-.033)*time);
    vec4 fine=texture2D(normalField,p*.94-vec2(.188,.059)*time);
    // Gentle, longer capillary patterns in the quiet middle of each pool.
    // A sheltered band against the walls damps their high frequencies.
    float fetch=smoothstep(.0,.28,bank);
    float wind=.73+.18*sin(.84*p.x+.53*p.y-.82*time+a.b)+.18*rain;
    vec2 slopes=(a.rg+b.gr-1.)*(.076*wind)+(fine.gr-.5)*(.034*taper+.245*plume);
    slopes*=.64+.36*fetch;
    // Wind crosses the broad waves on the long axis of each pool.
    float breeze=sin(dot(p,vec2(4.1,6.3))-time*1.82+1.37*b.b);
    slopes+=vec2(.006,.009)*breeze*(.36+a.b);
    vec2 radial=p-vec2(${riser},0.);
    float outlet=length(radial);
    if(outlet<2.4){
      float wake=sin(outlet*32.-time*9.2+.82*fine.b)*exp(-outlet*1.83);
      slopes+=.031*wake*radial/(outlet+.01)*taper;
    }
    // A spreading train of ripples. The ends of the linear source form
    // circular waves radiating around the two sides of the spillway.
    vec2 fromLip=vec2(bounds.x-impact,p.y-clamp(p.y,-throat,throat));
    float radius=length(fromLip);
    float train=sin(radius*19.-time*7.7+a.b*1.24)+.54*sin(radius*28.-time*9.4+fine.b);
    slopes+=.035*train*fromLip/(radius+.04)*exp(-.58*radius)*taper;
    slopes.x+=.034*sin(bounds.x*34.+a.b*2.-time*8.3)*plume;
    if (rain>.01 && taper>.01) {
      slopes+=.107*rain*taper*(raindrop(p*2.47)+raindrop(p.yx*3.2+.17).yx);
    }
    vec3 n=normalize(vec3(slopes.x,1.,slopes.y));
    vec3 r=reflect(-v,n);
    float facing=clamp(dot(n,v),0.,1.);
    float fresnel=.045+.913*pow(1.-facing,3.7);
    float beam=sunStrength*getShadowMask();

    // Refract to a dark ceramic bed. At the perimeter the view meets a
    // vertical submerged tile wall before it reaches the floor.
    vec3 ray=refract(-v,n,.751);
    vec2 wallDist=vec2(ray.x<0.?xMin:bounds.y,halfWidth-sign(ray.z)*p.y);
    vec2 hit=max(wallDist,vec2(.0))/max(abs(ray.xz),vec2(.001));
    float depth=.32/abs(ray.y);
    float travel=min(depth,min(hit.x,hit.y));
    vec2 bedUV=p+ray.xz*travel;
    if(travel<depth){
      if(hit.x<hit.y)bedUV.x=travel*ray.y;
      else bedUV.y=travel*ray.y;
    }
    vec2 tile=bedUV*12.5;
    vec2 width=max(fwidth(tile),vec2(.001));
    vec2 seam=smoothstep(.466-width*.5,.488+width*.5,abs(fract(tile)-.5));
    float clarity=1.-smoothstep(.1,.78,max(width.x,width.y));
    float grout=max(seam.x,seam.y);
    float variation=hash(floor(tile));
    vec3 bed=vec3(.026,.066,.052)*(1.+((variation-.5)*.46-.48*grout)*clarity);
    // Light patterns live in bed space, viewed through the moving surface.
    // Align them to the refracted hit to avoid sliding against the grout.
    vec2 low=bedUV*vec2(.28,.335);
    vec2 streaks=texture2D(normalField,low+vec2(-.038,.026)*time).rg;
    float caustics=1.-smoothstep(.004,.068,abs(streaks.x-streaks.y+.072*(fine.b-.5)));
    bed+=vec3(.018,.034,.025)*caustics*clarity*beam*(.18+.68*b.b);
    bed*=exp(-vec3(.99,.24,.19)*travel);
    float shadowShift=.52/max(.21,sunDir.y);
    float bankSun=min(halfWidth-abs(p.y+sunDir.z*shadowShift),min(xMin+sunDir.x*shadowShift,bounds.y-sunDir.x*shadowShift));
    bed*=1.-.50*sunStrength*(1.-smoothstep(-.055,.094,bankSun));
    bed*=mix(.38,1.,step(depth,travel))*(.065+day*(.58+.48*beam));

    // Reproject the closest mirror to the reflected eye of every tier.
    // Higher and lower pools share the distant reflected directions while
    // retaining the near contact shadows and local rim reflections below.
    vec3 env=skyline(r);
    if(reflectWeight>.001){
      vec3 delta=r-vec3(-v.x,v.y,-v.z);
      vec3 jitter=vec3(delta.x,-delta.z,delta.y)*dist*.73;
      vec3 reflected=projectWater(mirror,mirrorMatrix,mirrorY,jitter,env);
      if(handoff<.999){
        vec3 previous=projectWater(previousMirror,previousMatrix,previousY,jitter,env);
        reflected=mix(previous,reflected,handoff);
      }
      env=mix(env,reflected,reflectWeight);
    }
    float reach=(halfWidth-sign(r.z)*p.y)/max(abs(r.z),.0001);
    float darkEdge=1.-smoothstep(.084,.175,r.y*reach);
    env=mix(env,vec3(.037,.043,.047)*(.1+day),darkEdge*.78);
    env=mix(env,vec3(dot(env,vec3(.2126,.7152,.0722))),.116);
    vec3 color=mix(bed,env*vec3(.799,.825,.747),fresnel);
    color*=.54+.46*smoothstep(.047,.182,outlet);
    float meniscus=1.-smoothstep(.002,.011+fwidth(bank),abs(bank-.012));
    color+=horizon*.123*meniscus*taper;
    float glint=max(0.,dot(r,sunDir));
    color+=vec3(1.,.83,.52)*beam*(pow(glint,155.)*.48+pow(glint,1520.)*7.);
    color*=.48+.52*smoothstep(.0,.18,bank);
    color*=1.-channel*.79*(1.-smoothstep(impact-.073,impact,bounds.x));

    // Small windrows of foam break up as they drift off the impact line.
    vec4 eddy=texture2D(normalField,p*.86+slopes*.06-vec2(.19,.049)*time);
    float wake=abs(bounds.x-impact+.106*(a.b-.5)+.077*(fine.b-.5));
    float foam=exp(-15.2*wake)*(.10+eddy.b*.91+fine.b*.59+fine.a*.75);
    foam+=plume*max(0.,eddy.b+.43*fine.a-.89);
    foam+=.19*exp(-8.*abs(wake-.1-.04*eddy.b))*channel*smoothstep(.31,.94,fine.b);
    // The edges of a sheet entrain air in short, meandering windrows.
    float streak=exp(-5.3*abs(wake-.154*eddy.b-.071*fine.r));
    foam+=.26*streak*smoothstep(.28,.84,fine.r+.29*eddy.g);
    // Looser rivulets of bubbles move downstream from the strike zone.
    float trail=max(.0,bounds.x-impact);
    float patches=exp(-3.7*trail)*smoothstep(impact-.024,impact+.049,bounds.x);
    vec2 bubbles=texture2D(normalField,p*vec2(1.81,2.13)-vec2(.39,.062)*time+.17*eddy.rg).ba;
    foam+=patches*(.25+.98*smoothstep(.71,1.13,bubbles.x+fine.b*.55))*bubbles.y;
    float whites=channel*smoothstep(.24,.84,foam);
    vec3 froth=vec3(.71,.79,.81)*(.47+.54*eddy.b+.53*fine.a)*(.053+.81*day);
    color=mix(color,froth*(.77+.23*beam),whites);
    float sparkle=smoothstep(.77,.96,eddy.b+.24*a.b)*pow(fine.a,7.);
    color+=vec3(1.4,1.31,1.08)*sparkle*(.07+1.29*plume)*taper*beam;
    // Paired recessed wall lamps, plus a warmer row under each falling
    // sheet. Distort their soft pools of light with the surface normal.
    float night=1.-day;
    if(night>.01){
      vec2 at=p+slopes*.94;
      float toLamp=mod(at.x,4.92)-2.46;
      vec2 loc=vec2(toLamp,abs(at.y)-halfWidth+.079);
      float d2=dot(loc,loc);
      float lamp=.056*exp(-d2*2.16)+.206*exp(-d2*31.);
      color+=night*lamp*vec3(1.,.66,.31)*(.48+a.b+.64*fine.g);
      float focus=mod(at.y+.493,.986)-.493;
      vec2 lightPos=vec2(bounds.x-impact+slopes.x*.69,focus);
      float shine=exp(-abs(lightPos.x)*2.67)*(1.+2.7*exp(-focus*focus*31.));
      float spill=.15+fine.r*.51+eddy.b*.41;
      color+=night*channel*vec3(.15,.14,.091)*shine*spill*(.39+.65*whites);
    }
    float fog=dist*haze;
    color+=vec3(.002,.005,.008)*(1.-day);
    gl_FragColor=vec4(mix(horizon,color,exp(-fog*fog)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// A thin free sheet travels over the stone lip, accelerates under gravity
// and gathers into individual streams as it approaches the next pool.
const fallVertex = /* glsl */ `
  uniform float time;
  varying vec2 flow;
  varying vec3 worldPos;
  void main(){
    flow=uv;
    vec3 pos=position;
    pos.x+=.007*uv.y*(sin(29.*pos.z+time*3.4)+.67*sin(57.*pos.z-4.*time));
    pos.z+=.008*uv.y*uv.y*sin(31.*pos.z+time*2.4-uv.y*5.1);
    worldPos=(modelMatrix*vec4(pos,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
  }
`
const fallFragment = /* glsl */ `
  ${weatherUniforms}
  varying vec2 flow;
  varying vec3 worldPos;
  void main(){
    float offset=flow.x+floor(worldPos.x*.1)*.193;
    float t=flow.y;
    vec4 pour=texture2D(normalField,vec2(offset*.24+.005*sin(time*2.6),t*.114-time*.081));
    float fold=offset+.011*sin(time*2.19+offset*13.7-2.3*t)+.036*(pour.r-.5)*t;
    vec4 grain=texture2D(normalField,vec2(fold*.77,t*.29-time*.86));
    vec4 threads=texture2D(normalField,vec2(fold*2.81+grain.r*.02,t*.39-time*1.14));
    vec4 mist=texture2D(normalField,vec2(offset*2.52,t*1.76-time*2.12));
    float base=smoothstep(.894,1.,t+.084*(mist.b-.5));
    float lip=1.-smoothstep(.0,.175,t);
    vec3 view=normalize(cameraPosition-worldPos);
    vec3 normal=normalize(vec3(1.15*t+.045,impact*.67+.148*(grain.g-.5),
                          .56*(pour.r-.5)+.27*(threads.r-.5)));
    vec3 r=reflect(-view,normal);
    float facing=abs(dot(normal,view));
    float ribbons=smoothstep(.2,.92,grain.b*.36+pour.b*.55+threads.b*.34);
    vec3 sky=mix(horizon,zenith,smoothstep(.01,.51,r.y));
    float ridge=smoothstep(.38,.85,threads.r*.4+grain.b*.6)*smoothstep(.31,.77,pour.b);
    // Streaming capillaries narrow as the free sheet accelerates. Reduce
    // their contrast at grazing angles rather than glittering in the distance.
    float ridges=fold*89.+(pour.g-.5)*6.+(grain.r-.5)*2.4;
    float strand=pow(max(.0,cos(ridges)),7.)*(1.-smoothstep(.7,3.,fwidth(ridges)));
    float veil=strand*smoothstep(.025,.23,t)*(.29+.71*threads.b);
    ridge+=.33*veil;
    vec3 c=mix(vec3(.007,.019,.019)*(.081+day),sky*.53,
              (.044+.23*ribbons+.41*ridge+.27*pow(1.-facing,2.))*
              (.17+.83*smoothstep(-.07,.28,r.y)));
    float spark=pow(threads.b,6.)*pow(grain.b,2.)+.38*pow(mist.a,7.)*t;
    c+=vec3(.91,.976,1.)*(.005+.018*ribbons+.22*ridge+.295*spark+.31*base*mist.a)*(.07+.93*day);
    c+=vec3(1.,.92,.79)*sunStrength*pow(max(0.,dot(r,sunDir)),122.)*3.8;
    float stria=smoothstep(.18,.76,pour.b*.39+threads.r*.32+grain.b*.51);
    c=mix(c,horizon*.83,lip*(.58+grain.b*.38));
    c*=.62+.38*smoothstep(.0,.072,throat-abs(flow.x));
    float alpha=clamp(.23+.15*veil+.23*stria+.15*ribbons+.31*base+.52*lip+.34*spark+.27*ridge,.26,.97);
    alpha*=1.-.41*smoothstep(.68,.94,t)*(1.-stria)*(1.-base);
    float fog=length(cameraPosition-worldPos)*haze;
    float wallLight=mod(flow.x+.493,.986)-.493;
    float uplight=(.23+.77*t*t)*(.32+1.37*exp(-wallLight*wallLight*15.));
    c+=(vec3(.014,.022,.036)+vec3(.27,.224,.136)*uplight*(.21+ribbons+.34*threads.b+.6*base))*(1.-day);
    gl_FragColor=vec4(mix(horizon,c,exp(-fog*fog)),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Draw the four bands of mist in one call. Each droplet follows a short parabola.
function makeSpray(time: { value: number }, day: { value: number }) {
  const geometry = new THREE.BufferGeometry()
  const points: number[] = [],
    phases: number[] = []
  const random = randomStream()
  for (let i = 1; i < 5; i++)
    for (let j = 0; j < 360; j++) {
      points.push(edges[i] + throwX, levels[i], (random() - 0.5) * (2 * throat - 0.08))
      phases.push(random(), random(), random())
    }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 3))
  const spray = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, day },
      vertexShader: /* glsl */ `
      attribute vec3 phase;
      uniform float time;
      varying float opacity;
      void main() {
        float t=fract(phase.x+time*(1.65+phase.z*2.9));
        vec3 p=position+vec3(t*(phase.y-.24)*.52,t*(1.-t)*(.046+.47*phase.z),0.);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((2.+7.*phase.z)/max(1.,-view.z),1.,4.);
        opacity=(1.-t*t)*.67*(1.-smoothstep(8.,25.,-view.z));
      }
    `,
      fragmentShader: /* glsl */ `
      uniform float day;
      varying float opacity;
      void main(){
        gl_FragColor=vec4(vec3(.75,.84,.93)*(.06+.91*day),opacity*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  return spray
}

// The west inscription reads downhill, set into the middle of three capstones.
// No individual names are inferred from the photographs.
function addInscriptions(parent: THREE.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')!
  ctx.font = '156px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ;['O M I C R O N', 'D E L T A', 'K A P P A'].forEach((word, i) => {
    const x = 523 + 238 * i,
      y = 148 + 172 * i
    ctx.fillStyle = 'rgba(255,255,245,.82)'
    ctx.fillText(word, x + 5, y + 5)
    ctx.fillStyle = 'rgba(40,33,30,.89)'
    ctx.fillText(word, x, y)
  })
  // A simple Greek monogram in concentric rings, oriented toward
  // the library from the east. Share the atlas and the material.
  ctx.save()
  ctx.translate(768, 834)
  ctx.lineWidth = 3.5
  for (const v of [2, 0]) {
    ctx.strokeStyle = ctx.fillStyle = v ? 'rgba(251,242,225,.88)' : 'rgba(51,46,41,.87)'
    for (const r of [102, 111, 135, 145]) {
      ctx.beginPath()
      ctx.arc(v, v, r, 0, 2 * Math.PI)
      ctx.stroke()
    }
    ctx.font = '78px Georgia, serif'
    ctx.fillText('ΟΔΚ', v, v + 4)
    for (const side of [-1, 1]) {
      ctx.strokeRect(v - 24, v + side * 160 - 11, 48, 22)
      ctx.beginPath()
      ctx.moveTo(v - 64, v + side * 43)
      ctx.lineTo(v + 64, v + side * 43)
      ctx.stroke()
    }
  }
  ctx.restore()
  const imprints = rimPanels(ctx, randomStream())
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const ink = new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const seal = (east: boolean) => {
    const g = new THREE.PlaneGeometry(1.55, east ? 0.562 : 0.645)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      uv.setXY(i, 0.75 * (east ? 0.167 + u * 0.666 : u), 0.5 + 0.5 * (east ? v * 0.368 : 0.375 + v * 0.625))
    }
    g.rotateX(-Math.PI / 2).rotateY(east ? Math.PI / 2 : -Math.PI / 2)
    return g.translate(east ? edges[5] - endCap / 2 : endCap / 2, levels[east ? 4 : 0] + freeboard + 0.001, 0)
  }
  const text = new THREE.Mesh(mergeGeometries([seal(false), seal(true), ...imprints]), ink)
  text.receiveShadow = true
  parent.add(text)
  // The two rectangular memorial inserts and the dark riser share
  // a single bronze batch. Leave the individual names unrepresented.
  const parts: THREE.BufferGeometry[] = []
  function metal(g: THREE.BufferGeometry, tint: number, x: number, y: number, z: number) {
    const mesh = g.index ? g.toNonIndexed() : g
    const c = new THREE.Color(tint),
      colors = new Float32Array(mesh.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    mesh.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    parts.push(mesh.translate(x, y, z))
  }
  for (const x of [edges[5] - 1.117, edges[5] - 1.793]) {
    const z = half - stone / 2,
      y = levels[4] + freeboard
    metal(new RoundedBoxGeometry(0.559, 0.012, 0.336, 1, 0.005), 0x745f4d, x, y + 0.005, z)
    metal(new THREE.BoxGeometry(0.542, 0.004, 0.318), 0x4d463e, x, y + 0.013, z)
    metal(new THREE.BoxGeometry(0.517, 0.003, 0.295), 0x756250, x, y + 0.016, z)
    for (const sign of [-1, 1])
      for (const side of [-1, 1]) {
        metal(
          new THREE.CylinderGeometry(0.004, 0.007, 0.004, 6),
          0xc8b298,
          x + 0.245 * sign,
          y + 0.019,
          z + 0.133 * side,
        )
      }
  }
  metal(new THREE.CylinderGeometry(0.051, 0.055, 0.214, 20), 0x433d35, riser, levels[4] + 0.017, 0)
  metal(new THREE.CylinderGeometry(0.057, 0.054, 0.018, 20), 0x796254, riser, levels[4] + 0.128, 0)
  metal(new THREE.CylinderGeometry(0.044, 0.044, 0.004, 20), 0x161a18, riser, levels[4] + 0.137, 0)
  const hardware = new THREE.Mesh(
    mergeGeometries(parts),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.479,
      metalness: 0.388,
    }),
  )
  hardware.castShadow = hardware.receiveShadow = true
  parent.add(hardware)
}

function addStone(parent: THREE.Group, snow: { value: number }) {
  const map = granite()
  const random = randomStream()
  const slabs: THREE.BufferGeometry[] = []
  const masonry = (
    x: number,
    top: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shade: number,
    bevel = 0,
    followGrade = false,
    incline = 0,
  ) => {
    const g = bevel
      ? new RoundedBoxGeometry(w, h, d, 1, bevel)
      : new THREE.BoxGeometry(w, h, d).toNonIndexed()
    const { normal, position, uv } = g.attributes
    const t = random() * 10,
      tint = shade * (0.935 + random() * 0.107)
    const colors: number[] = [],
      nosing: number[] = []
    for (let i = 0; i < position.count; i++) {
      const px = position.getX(i),
        py = position.getY(i),
        pz = position.getZ(i)
      const ny = Math.abs(normal.getY(i)),
        nx = Math.abs(normal.getX(i))
      uv.setXY(i, (nx > 0.65 ? pz : px) + t, (ny > 0.65 ? pz : py) + t)
      if (incline) position.setY(i, py - incline * px)
      const base = tint * (0.54 + 0.46 * (py / h + 0.5))
      nosing.push(followGrade ? w * 0.5 - px + Math.max(-py + h * 0.5, 0) * 12 : 1)
      const wetEdge = 1 - 0.27 * THREE.MathUtils.smoothstep(wet + 0.035 - Math.abs(pz + z), 0, 0.034)
      colors.push(base * wetEdge, base * wetEdge, base * wetEdge)
      if (followGrade) {
        position.setY(i, py + pavement(x))
      }
    }
    if (incline) g.computeVertexNormals()
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    g.setAttribute('nosing', new THREE.Float32BufferAttribute(nosing, 1))
    g.translate(x, top - h / 2, z)
    slabs.push(g)
  }
  for (let i = 0; i < 5; i++) {
    const start = edges[i],
      y = levels[i] + freeboard
    const x0 = start + (i === 0 ? endCap : 0.225),
      x1 = edges[i + 1] - (i === 4 ? endCap : 0.775)
    const length = x1 - x0
    for (const side of [-1, 1]) {
      const z = side * (half - stone / 2)
      masonry(x0 + length / 2, y - 0.087, z, length, 0.95, stone - 0.097, 0.46)
      // Glazed charcoal tile base and recessed shadow joint below the coping.
      masonry(x0 + length / 2, y - 0.101, z - side * 0.02, length, 0.34, stone - 0.067, 0.169)
      masonry(x0 + length / 2, y - 0.098, z, length, 0.027, stone - 0.058, 0.128)
      masonry(x0 + length / 2, y - 0.022, z, length, 0.072, stone - 0.041, 0.19)
      const count = Math.round(length / 1.44),
        step = length / count
      for (let j = 0; j < count; j++)
        masonry(x0 + step * (j + 0.5), y, z, step - 0.007, 0.098, stone, 0.99, 0.006)
      if (i === 0) continue

      // High piers flank the narrower spillway, with an overhanging stone cap.
      const width = half - throat,
        center = (side * (half + throat)) / 2,
        upper = levels[i - 1] + freeboard
      masonry(start - 0.275, upper - 0.075, center, 0.913, 1.2, width - 0.085, 0.7, 0.007)
      masonry(start - 0.257, y + 0.015, center, 0.912, 0.46, width - 0.051, 0.185)
      masonry(start - 0.275, upper, center, 0.992, 0.088, width, 0.98, 0.007)
      // Five shallow treads intersect the existing grade, leaving the smooth
      // walk surface underneath. Each block extends below the lower approach.
      for (let j = 0; j < 5; j++) {
        const x = start + (j - 2) * tread
        for (let k = 0; k < 4; k++)
          masonry(
            x,
            0,
            side * (half - 0.036 + 0.473 * (k + 0.5)),
            tread,
            0.275,
            0.471,
            0.78 + 0.11 * random(),
            0.006,
            true,
          )
      }
      // In photographs the raised cheek continues down beside the
      // treads as a single piece of stone with a short square heel.
      const curb = side * (half + 1.936)
      const pitch = (levels[i - 1] - levels[i]) / (5 * tread)
      const centerY = pavement(start)
      masonry(start, centerY + 0.098, curb, tread * 5 + 0.031, 0.49, 0.204, 0.777, 0.008, false, pitch)
      masonry(start, centerY + 0.131, curb, tread * 5 + 0.051, 0.046, 0.221, 0.922, 0.007, false, pitch)
      masonry(start - 0.856, pavement(start - 0.788) + 0.123, curb, 0.173, 0.446, 0.228, 0.75, 0.006)
      masonry(start - 0.861, pavement(start - 0.788) + 0.145, curb, 0.188, 0.039, 0.239, 0.936, 0.005)
      masonry(start + 0.841, pavement(start + 0.797) + 0.09, curb, 0.144, 0.321, 0.208, 0.836, 0.008)
    }
    if (i > 0) {
      masonry(start - 0.091, levels[i - 1] - 0.027, 0, 0.182, 1, 2 * throat + 0.105, 0.185)
      masonry(start - 0.126, levels[i - 1] - 0.009, 0, 0.286, 0.047, 2 * throat + 0.07, 0.53, 0.006)
    }
  }
  for (const east of [false, true]) {
    const x = east ? edges[5] - endCap / 2 : endCap / 2,
      y = levels[east ? 4 : 0] + freeboard
    masonry(x, y - 0.076, 0, endCap - 0.055, 0.95, half * 2 - 0.086, 0.36)
    for (let j = -1; j <= 1; j++)
      masonry(x, y, (j * half * 2) / 3, endCap, 0.1, (2 * half) / 3 - 0.009, 1, 0.006)
  }
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0032,
    roughness: 0.48,
    vertexColors: true,
  })
  // Snow settles only on upward-facing caps and stair treads. Water
  // darkens the side faces while leaving polished mineral flecks visible.
  const wetStone = { value: 0 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.accumulation = snow
    shader.uniforms.saturated = wetStone
    shader.vertexShader =
      'attribute float nosing; varying vec3 vStone; varying float lipDistance; varying float topFace;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vStone=position;
        lipDistance=nosing;
        topFace=smoothstep(.71,.98,normal.y);
    `,
      )
    shader.fragmentShader =
      'varying vec3 vStone; varying float lipDistance; varying float topFace;uniform float accumulation,saturated;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float width=max(fwidth(lipDistance),.001);
          float strip=1.-smoothstep(.006-width*.48,.009+width*.48,abs(lipDistance-.031));
          float bevel=1.-smoothstep(.0,.016+width*.48,lipDistance);
          diffuseColor.rgb*=1.+(.21*bevel-.41*strip)*topFace*(1.-smoothstep(.008,.052,width));
          float endDistance=max(${endCap}-vStone.x,vStone.x-${edges[5] - endCap});
          float inward=max(0.,max(abs(vStone.z)-${wet},endDistance));
          float fleck=texture2D(map,vMapUv*.27+vec2(vStone.x*.078,.16)).r;
          float vein=texture2D(map,vec2(vStone.x*.031+vStone.y*.057,vStone.z*.052)).r;
          float plume=1.-smoothstep(.08,.61,min(min(abs(vStone.x-14.78),abs(vStone.x-29.43)),min(abs(vStone.x-44.15),abs(vStone.x-58.60))));
          float wash=texture2D(map,vec2(vStone.x*.213+vStone.y*.017,vStone.z*.1+vStone.y*.132)).a;
          float stain=(.81+.155*fleck+.126*vein+.129*wash)*(1.-.055*plume);
          // Tool grooves under each nosing, softened with aggregate.
          float heel=1.-smoothstep(.0,.072+width,abs(lipDistance-.31));
          stain*=1.-.109*heel*topFace;
          float waterline=1.-smoothstep(.0,.091,inward+fleck*.027);
          float tide=1.-smoothstep(.0,.057,abs(vStone.y-${levels[0]}));
          tide+=1.-smoothstep(.0,.057,abs(vStone.y-${levels[1]}));
          tide+=1.-smoothstep(.0,.057,abs(vStone.y-${levels[2]}));
          tide+=1.-smoothstep(.0,.057,abs(vStone.y-${levels[3]}));
          tide+=1.-smoothstep(.0,.057,abs(vStone.y-${levels[4]}));
          float runnel=smoothstep(.38,.71,wash)*plume*waterline;
          stain*=1.-.29*waterline*tide-.09*runnel;
          float splash=max(waterline,saturated);
          diffuseColor.rgb*=stain*(1.-.19*splash);
          float oxidation=smoothstep(.38,.77,vein)*(.19+.81*(1.-topFace));
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.91,.81),oxidation);
          float drip=texture2D(map,vMapUv*vec2(.082,.012)).r;
          diffuseColor.rgb*=1.-.138*smoothstep(.414,.67,drip)*(1.-topFace);
          float mineral=1.-smoothstep(.0,.009+fwidth(inward),abs(inward-.042-.015*fleck));
          diffuseColor.rgb+=vec3(.031,.025,.018)*mineral*topFace;
          vec3 blanket=vec3(.82,.897,1.)*(.67+.46*diffuseColor.r);
          diffuseColor.rgb=mix(diffuseColor.rgb,blanket,topFace*accumulation*.83);
        `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.071*(vein-.4)+.047*wash-.221*splash,.135,.79);
    `,
        )
  }
  mat.userData.saturation = wetStone
  // A recessed glazed face is visible behind each transparent sheet.
  const ceramic: THREE.BufferGeometry[] = []
  for (let i = 1; i < 5; i++) {
    const drop = levels[i - 1] - levels[i]
    const face = new THREE.PlaneGeometry(2 * throat + 0.078, drop)
    const { uv } = face.attributes
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, uv.getX(j) * (2 * throat + 0.078) * 12.5, uv.getY(j) * drop * 12.5)
    face.rotateY(Math.PI / 2).translate(edges[i] + 0.003, levels[i] + drop * 0.5, 0)
    ceramic.push(face)
  }
  const face = new THREE.Mesh(
    mergeGeometries(ceramic),
    new THREE.MeshStandardMaterial({ color: 0x3f4651, roughness: 0.34 }),
  )
  face.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      vec2 line=abs(fract(vUv)-.5), fw=max(vec2(.001),fwidth(vUv));
      vec2 joint=smoothstep(.46-fw*.42,.5+fw*.42,line);
      diffuseColor.rgb*=1.-.44*max(joint.x,joint.y)*(1.-smoothstep(.1,.6,max(fw.x,fw.y)));
    `,
    )
  }
  face.material.defines = { USE_UV: '' }
  face.receiveShadow = true
  parent.add(face)
  const body = new THREE.Mesh(mergeGeometries(slabs), mat)
  body.castShadow = body.receiveShadow = true
  parent.add(body)
  addInscriptions(parent)
  return mat
}

function makePools() {
  const pools: THREE.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const x0 = edges[i] + (i === 0 ? endCap - 0.027 : -0.08)
    const x1 = edges[i + 1] - (i === 4 ? endCap - 0.027 : 0)
    const g = new THREE.PlaneGeometry(x1 - x0, wet * 2 + 0.044)
    g.rotateX(-Math.PI / 2).translate((x0 + x1) / 2, levels[i], 0)
    const { position, uv } = g.attributes
    for (let j = 0; j < position.count; j++) {
      const x = position.getX(j)
      uv.setXY(j, x - edges[i] + (i === 0 ? 10 : 0), x1 - x)
    }
    pools.push(g)
  }
  return mergeGeometries(pools)
}

function makeSheets() {
  const sheets: THREE.BufferGeometry[] = []
  for (let i = 1; i < 5; i++) {
    const g = new THREE.PlaneGeometry(1, 1, 160, 16)
    const { position, uv } = g.attributes
    const drop = levels[i - 1] - levels[i]
    for (let j = 0; j < position.count; j++) {
      const z = (uv.getX(j) - 0.5) * (throat * 2 + 0.028),
        t = (1 - uv.getY(j)) * 1.055
      position.setXYZ(j, edges[i] + throwX * t - 0.004, levels[i - 1] - 0.002 - drop * t * t, z)
      uv.setXY(j, z, t)
    }
    sheets.push(g)
  }
  return mergeGeometries(sheets)
}

export function createFountain(scene: THREE.Scene, height: (x: number, z: number) => number) {
  const group = new THREE.Group()
  group.name = 'ODK Fountain'
  group.position.set(west.x, 0, west.z)
  group.rotation.y = angle
  scene.add(group)
  const snow = { value: 0 }
  const stoneMaterial = addStone(group, snow)

  const seats = [],
    falls = []
  for (let i = 0; i < 5; i++) {
    if (i > 0) falls.push({ ...world(edges[i] + throwX, 0), y: levels[i] })
    for (const side of [-1, 1])
      for (const offset of [2.9, 5.76, 8.62, 11.48]) {
        const along = edges[i] + offset
        const seat = world(along, side * (wet + 0.203))
        const standing = world(along, side * (half + 0.9))
        const y = levels[i] + freeboard
        const rise = y - height(standing.x, standing.z)
        if (rise < 0.22 || rise > 0.7) continue
        seats.push({
          ...seat,
          y,
          standX: standing.x,
          standZ: standing.z,
          yaw: angle + (side === 1 ? 0 : Math.PI),
        })
      }
  }

  // Retain the last projection during the short handoff between pools.
  // Only one mirror is refreshed in a frame, even during the dissolve.
  const plane = new THREE.PlaneGeometry(1, 1)
  const mirrors = [0, 1].map(() => {
    const reflector = new Reflector(plane, {
      textureWidth: 512,
      textureHeight: 320,
      clipBias: 0.001,
      multisample: 0,
    })
    reflector.rotation.x = -Math.PI / 2
    const uniforms = (reflector.material as THREE.ShaderMaterial).uniforms
    return {
      reflector,
      matrix: uniforms.textureMatrix.value as THREE.Matrix4,
      texture: reflector.getRenderTarget().texture,
    }
  })
  let index = 0,
    target = 0,
    lastChange = -Infinity,
    gain = 0,
    lastTick = -Infinity
  const mirrorMatrix = { value: mirrors[0].matrix },
    mirror = { value: mirrors[0].texture }
  const previousMatrix = { value: mirrors[1].matrix },
    previousMirror = { value: mirrors[1].texture }
  const previousY = { value: 0 },
    handoff = { value: 1 }
  const time = { value: 0 },
    normalField = { value: rippleField() }
  const reflectWeight = { value: 0 },
    mirrorY = { value: 0 }
  const light = {
    time,
    normalField,
    sunDir: { value: weather.sun },
    day: { value: weather.day },
    rain: { value: weather.rain },
    haze: { value: 0.0015 },
    sunStrength: { value: 1 },
    autumn: { value: weather.autumn },
    horizon: { value: weather.horizon },
    zenith: { value: weather.sky },
  }
  const water = new THREE.Mesh(
    makePools(),
    new THREE.ShaderMaterial({
      lights: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
        ...light,
        cloudPhoto: { value: scene.environment },
        overcast: { value: 0 },
        mirrorY,
        reflectWeight,
        mirrorMatrix,
        mirror,
        previousMatrix,
        previousMirror,
        previousY,
        handoff,
      },
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
    }),
  )
  water.receiveShadow = true
  const sheets = new THREE.Mesh(
    makeSheets(),
    new THREE.ShaderMaterial({
      uniforms: light,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: fallVertex,
      fragmentShader: fallFragment,
      side: THREE.DoubleSide,
    }),
  )
  const spray = makeSpray(time, light.day)
  const leaves = floatingLeaves(randomStream(), time)
  group.add(water, sheets, spray, leaves)

  // A single merged mesh has an overly large bounding sphere. Test the
  // five shallow volumes before paying for another full-scene reflection.
  const frustum = new THREE.Frustum(),
    viewProjection = new THREE.Matrix4()
  group.updateMatrix()
  const bounds = levels.map((y, i) =>
    new THREE.Box3(
      new THREE.Vector3(edges[i] - 0.12, y - 0.03, -wet - 0.04),
      new THREE.Vector3(edges[i + 1], y + 0.03, wet + 0.04),
    ).applyMatrix4(group.matrix),
  )
  const visible = (box: THREE.Box3) => frustum.intersectsBox(box)

  let lastRefresh = -Infinity
  let needsRefresh = false
  water.onBeforeRender = (renderer, sc, cam, geom, material, drawGroup) => {
    if (!needsRefresh) return
    needsRefresh = false
    const changing = target !== mirrorY.value && Number.isFinite(lastRefresh)
    if (changing) {
      previousY.value = mirrorY.value
      previousMirror.value = mirror.value
      previousMatrix.value = mirrorMatrix.value
      lastChange = time.value
      index = 1 - index
      handoff.value = 0
    }
    lastRefresh = time.value
    const { reflector, matrix, texture } = mirrors[index]
    reflector.position.y = target
    reflector.updateMatrixWorld()
    water.visible = false
    try {
      reflector.onBeforeRender(renderer, sc, cam, geom, material, drawGroup)
      mirrorY.value = reflector.position.y
      mirror.value = texture
      mirrorMatrix.value = matrix
    } finally {
      water.visible = true
    }
  }

  function update(t: number, camera: THREE.PerspectiveCamera, quality: number) {
    leaves.visible = !!weather.autumn && weather.snow < 0.01
    time.value = t
    light.day.value = weather.day
    snow.value = weather.snow
    light.haze.value = scene.fog instanceof THREE.FogExp2 ? scene.fog.density : 0
    light.rain.value = weather.rain
    water.material.uniforms.overcast.value = 0.93 * weather.rain + 0.78 * weather.snow + 0.62 * weather.mist
    light.autumn.value = weather.autumn
    light.sunStrength.value =
      weather.day *
      (1 - 0.91 * weather.rain - 0.78 * weather.snow - 0.62 * weather.mist) *
      THREE.MathUtils.smoothstep(weather.sun.y, 0, 0.32)
    stoneMaterial.userData.saturation.value = weather.wet
    stoneMaterial.roughness = 0.49 - 0.255 * weather.wet
    stoneMaterial.color.setScalar(1 - 0.24 * weather.wet)
    const dx = camera.position.x - west.x,
      dz = camera.position.z - west.z
    const u = dx * c - dz * s,
      v = dx * s + dz * c
    const distance = Math.hypot(Math.max(0, -u, u - edges[5]), v)
    spray.visible = quality > 0 && distance < 32
    const dt = Math.min(0.12, Math.max(0, t - lastTick))
    gain = THREE.MathUtils.damp(gain, quality > 0 ? 1 : 0, 8, dt)
    lastTick = t
    const supported = (quality > 0 || gain > 0.005) && distance < 48
    handoff.value = THREE.MathUtils.smoothstep(t - lastChange, 0, 0.312)
    reflectWeight.value = supported ? gain * (1 - THREE.MathUtils.smoothstep(distance, 25, 48)) : 0
    if (!supported) {
      needsRefresh = false
      lastRefresh = lastChange = -Infinity
      return
    }
    camera.updateWorldMatrix(true, false)
    frustum.setFromProjectionMatrix(
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    if (!bounds.some(visible)) {
      needsRefresh = false
      reflectWeight.value = 0
      lastRefresh = lastChange = -Infinity
      return
    }
    let nearest = 0
    while (nearest < 4 && u >= edges[nearest + 1]) nearest++
    // A small dead band avoids toggling the selected plane while walking
    // diagonally past a lip or standing directly above the joint.
    const previous = levels.indexOf(mirrorY.value)
    if (previous >= 0 && u > edges[previous] - 0.2 && u < edges[previous + 1] + 0.2) nearest = previous
    target = levels[nearest]
    const interval = quality === 2 ? 1 / 30 : 1 / 12
    needsRefresh = t < lastRefresh || t - lastRefresh >= interval - 0.0005 || target !== mirrorY.value
  }
  return { seats, falls, inside, update }
}
