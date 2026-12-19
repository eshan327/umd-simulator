import * as T from 'three'
import type { IndoorWindow } from './interiorMaterials'

type Rectangle = { x: number; z: number; w: number; d: number }

// Two small lookup maps per active floor. One stores how occluded the floor is
// by furniture and partitions. The other unwraps the four perimeter elevations.
// A moving sun only changes the lookup direction, not the texture data.
export function floorLight(halfWidth: number, halfDepth: number) {
  const width = Math.ceil(halfWidth * 17),
    depth = Math.ceil(halfDepth * 17)
  const pixels = new Uint8Array(width * depth * 4)
  const bands = new Uint8Array(1024 * 4 * 4)
  function data(bytes: Uint8Array, w: number, d: number) {
    const t = new T.DataTexture(bytes, w, d)
    t.magFilter = t.minFilter = T.LinearFilter
    return t
  }
  const contact = data(pixels, width, depth),
    apertures = data(bands, 1024, 4)
  const dx = (2 * halfWidth) / width,
    dz = (2 * halfDepth) / depth
  function bake(walls: Rectangle[], windows: IndoorWindow[]) {
    // Only nearby texels can receive a penumbra. Wall bases occlude more than
    // the open legs of a desk. The inner edge rolls off across 12–18 cm.
    for (const r of walls) {
      const wall = Math.min(r.d, r.w) < 0.32 && Math.max(r.d, r.w) > 1.05
      const span = wall ? 0.805 : 0.39
      const x0 = Math.max(0, Math.floor((halfWidth + r.x - r.w / 2 - span) / dx))
      const x1 = Math.min(width, Math.ceil((halfWidth + r.x + r.w / 2 + span) / dx))
      const z0 = Math.max(0, Math.floor((halfDepth + r.z - r.d / 2 - span) / dz))
      const z1 = Math.min(depth, Math.ceil((halfDepth + r.z + r.d / 2 + span) / dz))
      for (let j = z0; j < z1; j++) {
        const v = Math.max(0, Math.abs((j + 0.5) * dz - halfDepth - r.z) - r.d / 2)
        for (let i = x0; i < x1; i++) {
          const u = Math.max(0, Math.abs((i + 0.5) * dx - halfWidth - r.x) - r.w / 2)
          const t = Math.max(0, 1 - Math.sqrt(u * u + v * v) / span)
          const idx = (j * width + i) * 4
          pixels[idx] = Math.max(pixels[idx], (wall ? 140 : 96) * t * t)
          if (wall) {
            pixels[idx + 1] = Math.max(pixels[idx + 1], 255 * t * t)
            // Two independent penumbrae let a wall shade the adjacent wall
            // without darkening its own face. Preserve full-height corners.
            const channel = idx + (r.w < r.d ? 2 : 3)
            pixels[channel] = Math.max(pixels[channel], 255 * t * t)
          }
        }
      }
    }
    for (const q of windows) {
      const side = Math.abs(Math.sin(q.yaw)) > 0.9
      const edge = side ? halfWidth : halfDepth
      const plane = side ? q.x : q.z
      if (Math.abs(Math.abs(plane) - edge) > 0.18) continue
      const row = (side ? 0 : 2) + (plane > 0 ? 1 : 0)
      const half = side ? halfDepth : halfWidth,
        center = side ? q.z : q.x
      const a = Math.max(0, Math.floor(((half + center - q.width / 2) * 512) / half))
      const c = Math.min(1024, Math.ceil(((half + center + q.width / 2) * 512) / half))
      for (let i = a; i < c; i++) {
        const idx = (row * 1024 + i) * 4
        const d = Math.abs(((i + 0.5) / 512 - 1) * half - center)
        const clear = Math.min(q.width / 2 - d, d - 0.029)
        bands[idx] = Math.min(255, Math.max(0, (255 * (clear + 0.014)) / 0.086))
        bands[idx + 1] = Math.round((q.y - q.height / 2) * 42.5)
        bands[idx + 2] = Math.round((q.y + q.height / 2) * 42.5)
        bands[idx + 3] = Math.round(q.shade * 42.5)
      }
    }
    contact.needsUpdate = true
    apertures.needsUpdate = true
  }
  return { contact, apertures, bake }
}

export const roomLighting = `
  // Analytic contact falloff, including the long edges of the low shelving.
  vec2 halfSize=roomDimensions.xz;
  vec2 uvLight=.5+.5*p.xz/halfSize;
  vec4 occ=texture2D(contactField,uvLight);
  if(p.y>-.05) {
    float localOcclusion=occ.x*(1.-smoothstep(0.,.39,p.y));
    float joint = min(occ.b,occ.a);
    float crown = 1.-smoothstep(.0,.46,abs(border.y));
    float base = 1.-smoothstep(.0,.53,p.y);
    // Gradual light loss at corners, at the suspended ceiling and above skirting.
    float roomBounce = (1.-.34*joint)*(1.-occ.g*(.28*crown+.16*base));
    outgoingLight*=roomBounce*(1.-localOcclusion*.68);
  }
  // Trace the sun through the sash at its current position. Keep this on
  // the room side of the cross hall; the gallery has its own door treatment.
  if(hallSun.w>.018 && abs(p.z)>hallWidth.y+.16 && abs(p.x)>hallWidth.x+.12
      && wall<6.9 && p.y>-.03 && p.y<1.65){
    vec2 dir=hallSun.xz;
    vec2 runs=(halfSize-p.xz*sign(dir))/max(abs(dir),vec2(.0001));
    float t=min(runs.x,runs.y);
    if(t>0.&&t<6.9){
      vec3 hit=p+t*hallSun.xyz;
      float side=runs.x<runs.y ? 0. : 1.;
      float row=side*2.+step(0.,mix(dir.x,dir.y,side));
      float along=mix(hit.z/halfSize.y,hit.x/halfSize.x,side);
      vec4 pane=texture2D(wallApertures,vec2(.5+.5*along,(.5+row)*.25));
      vec2 limits=pane.gb*6.;
      float spread=.022+t*.016;
      float aperture=min(hit.y-limits.x,limits.y-pane.a*6.-hit.y);
      if(limits.x<2.) aperture=min(aperture,abs(hit.y-limits.y+.56)-.033);
      float sun=pane.r*smoothstep(-spread,spread,aperture);
      vec2 sampleUv=.5*dir*t/halfSize;
      float obstruction=max(texture2D(contactField,uvLight+.4*sampleUv).g,texture2D(contactField,uvLight+.79*sampleUv).g);
      float passLight=(1.-smoothstep(.11,.74,obstruction))*(1.-smoothstep(3.6,6.9,t));
      outgoingLight+=diffuseColor.rgb*vec3(1.202,1.034,.79)*sun*hallSun.w*ao*passLight;
    }
  }
`
