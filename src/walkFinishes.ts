import { campusDrive, crossings as campusCrossings, trackStations } from './northSite.ts'
import * as T from 'three'
import walks from '../study/data/walks.json' with { type: 'json' }
import paving from '../study/data/paving.json' with { type: 'json' }
import { extraPaving, width, depth, west, south, north } from './extension.ts'
import { angle, pavement } from './basinGrade.ts'
import { clamp } from './world.ts'

// Two seats per bay on either bank. Stations are measured along the fountain,
// rather than world X. The two centre seats leave the crosswalk open.
export const bays = [4.45, 10.06, 19.4, 25.1, 33.85, 40.3, 48, 54.3, 63.2, 69.4]
export const setback = 5.34
const circleRadius = 8.25

// Extend the shallow crossfall locally over each poured bench bay. The lidar
// elsewhere should still meet the original land mesh, including the cascades.
export function bayGrade(x: number, z: number, y: number) {
  if (x < 1 || x > 73 || z < -11 || z > 5) return y
  const u = x + 0.247 - (z + 2.606) * 0.014474
  const v = Math.abs(z + 2.606 + (x + 0.247) * 0.014474)
  if (v < 4.5 || v > 7.36) return y
  for (const station of bays) {
    const distance = Math.max(Math.abs(u - station) - 1.32, v - 6.02)
    if (distance >= 1.34) continue
    const blend = clamp(1 - distance / 1.34, 0, 1)
    const target = pavement(station) - 0.013 * (v - 4.54)
    const weight = blend * blend * (3 - 2 * blend) * clamp((v - 4.5) * 1.64, 0, 1)
    return y + (target - y) * weight
  }
  return y
}

export function courts(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.fillStyle = '#00ff00'
  ctx.beginPath()
  ctx.arc(-22, 2, circleRadius, 0, Math.PI * 2)
  ctx.fill()
  // The western void in polygon 188222 sits under the planting bed.
  // Cap it with a brick footing. The eastern panel is flush with the plaza.
  ctx.beginPath()
  ctx.moveTo(-13.12, 4.25)
  ctx.lineTo(-4.8, 4.55)
  ctx.lineTo(-4.64, 0.4)
  ctx.lineTo(-12.98, 0.11)
  ctx.fill()
  ctx.translate(-0.247, 2.606)
  ctx.rotate(angle)
  ctx.fillStyle = '#ff0000'
  ctx.fillRect(-4.29, -4.69, 99.46, 9.38)
  for (const u of bays)
    for (const side of [-1, 1]) {
      ctx.fillRect(u - 1.17, side * 5.2 - 0.707, 2.34, 1.414)
    }
  ctx.fillStyle = '#00ff00'
  ctx.fillRect(79.02, -2.09, 12.68, 4.18)
  // Narrow headers immediately beside the two slot drains.
  ctx.fillRect(-0.66, -2.71, 0.69, 5.42)
  ctx.fillRect(74.08, -2.71, 0.67, 5.42)
  ctx.restore()
  // The centre landing at the top of the Mall has a separate field of
  // brick with light margins and a concrete break at each side flight.
  ctx.fillStyle = '#ff0000'
  ctx.fillRect(-184.86, -14.72, 5.02, 29.88)
  ctx.fillRect(-190.14, -5.96, 5.61, 12.1)
  ctx.fillStyle = '#00ff00'
  ctx.fillRect(-184.35, -13.8, 4.02, 27.95)
  ctx.fillStyle = '#ff0000'
  for (const n of [-6.2, 5.52]) ctx.fillRect(-184.5, n, 4.4, 0.7)
  // One physical slab, connected to the path. No grass through the footings.
  ctx.fillRect(-184.86, 14.12, 5.02, 0.88)
}

// Record the walkway tangent, longitudinal phase and offset to the centreline.
// A half-metre cell is sufficient because the shader reconstructs distances
// within it analytically. Rendered cuts can then be much finer than a mask pixel.
export function controlJoints() {
  const density = 2,
    columns = width * density,
    rows = depth * density
  const data = new Uint8Array(columns * rows * 4)
  const closest = new Float32Array(columns * rows).fill(3.45 ** 2)
  function trace(points: number[][], edge = false) {
    let run = 0
    for (let i = 1; i < points.length; i++) {
      const [x, n] = points[i - 1],
        [u, m] = points[i]
      const step = Math.hypot(u - x, m - n)
      if (step < 0.01) continue
      const dx = (u - x) / step,
        dn = (m - n) / step
      // Outside the centreline study, use one consistent long edge as
      // the guide. Opposite banks of a winding path must not compete.
      if (edge && (step < 2.6 || (Math.abs(dx) > Math.abs(dn) ? dx : dn) < 0)) continue
      const x0 = Math.max(0, Math.floor((Math.min(x, u) - 3.5 - west) * density)),
        x1 = Math.min(columns, Math.ceil((Math.max(x, u) + 3.5 - west) * density))
      const n0 = Math.max(0, Math.floor((Math.min(n, m) - 3.5 + south) * density)),
        n1 = Math.min(rows, Math.ceil((Math.max(n, m) + 3.5 + south) * density))
      for (let row = n0; row < n1; row++) {
        const b = (row + 0.5) / density - south - n
        for (let col = x0; col < x1; col++) {
          const a = (col + 0.5) / density + west - x
          const along = a * dx + b * dn,
            offset = b * dx - a * dn
          const d2 = offset * offset + Math.max(-along, along - step, 0) ** 2 + (edge ? 0.34 : 0)
          const k = row * columns + col
          if (d2 >= closest[k]) continue
          closest[k] = d2
          const phase = (along + run) / 2.28
          data[k * 4] = Math.round(127 * dx) + 128
          data[k * 4 + 1] = Math.round(127 * dn) + 128
          data[k * 4 + 2] = Math.round((phase - Math.floor(phase)) * 255)
          data[k * 4 + 3] = Math.round(128 + (edge ? 0 : offset) * 36)
        }
      }
      run += step
    }
  }
  for (const walk of walks) if (walk.surface === 'Concrete') trace(walk.xy)
  for (const polygon of extraPaving) {
    if (polygon.surface === 'Concrete' && (polygon.code === 1206 || polygon.code === 1208)) {
      for (const ring of polygon.xy) trace(ring, true)
    }
  }
  const texture = new T.DataTexture(data, columns, rows)
  texture.magFilter = texture.minFilter = T.NearestFilter
  texture.needsUpdate = true
  return texture
}

const crossings = [
  [185.3, -5.4, 10.5, 2.45],
  [184.5, -63.3, 6.8, 2.43],
  [187.5, 55.4, 6.8, 2.43],
  [65, 166.6, 2.22, 7.1],
]
for (const walk of walks)
  if (walk.code === 1211) for (const [x, n] of walk.xy) crossings.push([x, -n, 1.85, 1.85])

// Low curb caps. Sample the same triangulated surface as the walker at both
// lips and taper them flush at pedestrian cuts. No independent collision wall.
export function curbstones(scene: T.Scene, surface: (x: number, z: number) => number | undefined) {
  const pos: number[] = [],
    color: number[] = [],
    indices: number[] = []
  const cuts = new Set<string>()
  const outline = [...paving, ...extraPaving].filter((f) => f.code === 1201)
  function key(x: number, n: number, u: number, m: number) {
    return x < u || (x === u && n < m) ? [x, n, u, m].join() : [u, m, x, n].join()
  }
  for (const f of outline)
    for (const ring of f.xy) {
      for (let i = 1; i < ring.length; i++) {
        const [x, n] = ring[i - 1],
          [u, m] = ring[i]
        const k = key(x, n, u, m)
        if (cuts.has(k)) cuts.delete(k)
        else cuts.add(k)
      }
    }
  function add(x: number, y: number, z: number, v: number) {
    pos.push(x, y, z)
    color.push(0.48 * v, 0.423 * v, 0.349 * v)
  }
  function station(x: number, z: number, dx: number, dz: number, shade: number, side = 0) {
    let edge = 1
    for (const [a, b, h, w] of crossings) {
      edge = Math.min(edge, Math.max(Math.abs(x - a) - h, Math.abs(z - b) - w))
    }
    if (side) {
      edge = 1
      for (const anchor of campusCrossings) {
        const cut = anchor - side * 7.4 * campusDrive(anchor).slope
        edge = Math.min(edge, Math.abs(x - cut) - 2.5)
      }
      if (side > 0) edge = Math.min(edge, Math.abs(x + 166) - 4.5)
      edge = Math.min(edge, Math.abs(x + 271) - 5.5)
    } else if (x >= trackStations[0][0] && x <= trackStations.at(-1)![0] && z < -135) {
      // Taper the earlier county curb out where the guideway replaced it.
      edge = Math.min(edge, Math.abs(z - campusDrive(x).z) - 11.9)
    }
    const height = 0.102 * clamp(edge, 0, 1) - 0.008
    const l = surface(x - dx, z - dz) ?? 0,
      r = surface(x + dx, z + dz) ?? l
    add(x - dx, l - 0.052, z - dz, 0.34)
    add(x - dx * 0.938, l + height, z - dz * 0.938, shade)
    add(x + dx * 0.938, r + height, z + dz * 0.938, shade)
    add(x + dx, r - 0.052, z + dz, 0.34)
  }
  for (const f of outline)
    for (const ring of f.xy) {
      for (let i = 1; i < ring.length; i++) {
        const [x, n] = ring[i - 1],
          [u, m] = ring[i]
        const length = Math.hypot(u - x, m - n)
        if (length < 0.03 || !cuts.has(key(x, n, u, m))) continue
        if (
          (Math.abs(n - m) < 0.08 &&
            (Math.abs(Math.abs(n) - 120) < 0.09 ||
              Math.abs(n + north) < 0.09 ||
              Math.abs(n + south) < 0.09)) ||
          (Math.abs(x - u) < 0.08 &&
            [-290, 310, west, west + width].some((line) => Math.abs(x - line) < 0.09))
        )
          continue
        const count = Math.ceil(length / 1.91),
          dx = ((m - n) * 0.102) / length,
          dz = ((u - x) * 0.102) / length
        // Intersect the two offset lines at each vertex so bends share
        // the same end section instead of opening a small gap on one side.
        function corner(at: number) {
          const a = ring[at > 0 ? at - 1 : ring.length - 2],
            b = ring[at],
            c = ring[at < ring.length - 1 ? at + 1 : 1]
          const first = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
            last = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
          const ax = (b[1] - a[1]) / first,
            az = (b[0] - a[0]) / first,
            bx = (c[1] - b[1]) / last,
            bz = (c[0] - b[0]) / last
          const scale = 0.102 / Math.max(0.63, 1 + ax * bx + az * bz)
          return [(ax + bx) * scale, (az + bz) * scale]
        }
        for (let j = 0; j <= count; j++) {
          const t = j / count,
            k = pos.length / 3
          const [vx, vz] = j === 0 ? corner(i - 1) : j === count ? corner(i) : [dx, dz]
          station(x + (u - x) * t, -n + (n - m) * t, vx, vz, 0.96 + 0.084 * Math.sin(j + i))
          if (j) for (let l = k; l < k + 3; l++) indices.push(l - 4, l, l + 1, l - 4, l + 1, l - 3)
        }
      }
    }
  for (const side of [-1, 1]) {
    const start = trackStations[0][0],
      end = trackStations.at(-1)![0]
    for (let x = start; x <= end; x += 0.75) {
      const { z, slope } = campusDrive(x)
      const k = pos.length / 3
      station(x, z + side * 7.4, -0.1 * slope, 0.1, 0.98, side)
      if (x > start) for (let l = k; l < k + 3; l++) indices.push(l - 4, l, l + 1, l - 4, l + 1, l - 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const curb = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  curb.name = 'Street kerbs and crossing tapers'
  curb.receiveShadow = true
  scene.add(curb)
}

// This runs inside the ground material. World derivatives are taken before
// the nearest-cell lookup, so a change of station cannot smear a whole slab.
export const walkJoints = `
 vec4 cut = texture2D(walkFrame,vMapUv)*255.;
 vec2 axis = vec2(1.,0.);
 vec2 station = p;
 vec2 moduleSize=vec2(2.28,3.34);
 if(cut.r>0.){
   axis=normalize(cut.rg-128.);
   vec2 cell=(fract(p*2.)-.5)*.5;
   station=vec2(cut.b/255.*moduleSize.x,(cut.a-128.)/36.)+
     vec2(dot(cell,axis),dot(cell,vec2(-axis.y,axis.x)));
 }
 if(abs(q.y)<5.99&&q.x> -13.9&&q.x<95.5) {
   axis = vec2(.999895,.014474);
   moduleSize=vec2(2.462,2.111);
   station=vec2(p.x+.247+.014474*(p.y-2.606),-q.y-sign(q.y)*(-2.605+1.0555));
 }
 if(p.x < -179.6 && p.x> -206. && abs(p.y)<15.5){
   axis=vec2(1.,0.);
   station=p+vec2(184.72,-.02);
   moduleSize=vec2(2.32,2.36);
 }
 vec2 lateral=vec2(-axis.y,axis.x);
 vec2 panel=station/moduleSize+vec2(0.,.5);
 vec2 fw=max(vec2(.0001),(abs(vec2(dot(px,axis),dot(px,lateral)))+
     abs(vec2(dot(py,axis),dot(py,lateral))))/moduleSize);
 vec2 diffJoint=fract(panel+.5)-.5;
 vec2 lines=abs(diffJoint);
 // Control joints with a shallow, hand-tooled margin.
 vec2 jointWidth=vec2(.006,.005)/moduleSize*(.87+.59*grit.r);
 vec2 joint=1.-smoothstep(jointWidth-.52*fw,jointWidth+.52*fw,lines);
 joint*=min(vec2(1.),jointWidth*2.1/fw);
 float seam=max(joint.x,joint.y);
 float cracks=1.-smoothstep(.006,.065,min(fw.x,fw.y));
 float panelDetail=1.-smoothstep(.13,.7,max(fw.x,fw.y));
 vec2 centreOfSlab=p-(fract(panel)-.5)*moduleSize*mat2(axis.x,lateral.x,axis.y,lateral.y);
 float seed=.5+.49*sin(dot(centreOfSlab,vec2(1.71,2.19))+
      2.41*sin(dot(centreOfSlab,vec2(.984,-1.73))))*panelDetail;
 vec3 cement=vec3(.598,.541,.456)*(.238+grit.r*.954+speckle*.612+wear*.493+seed*.132);
 vec2 arris=1.-smoothstep(vec2(.023),vec2(.036)+fw*moduleSize,lines*moduleSize);
 float edging=max(arris.x,arris.y)*(1.-smoothstep(.018,.057,min(fw.x,fw.y)));
 cement*=1.+.076*edging-.78*seam;
`

// Red clay with stretcher bond. In the dial border rotate the long dimension
// of each brick towards the centre. Courses in the two inlaid panels turn at
// the sides. At distance the cut joints average back to their mortar fraction.
export const clayPavers = `
 vec3 bricks=vec3(0.);
 // Sharpen boundaries between hard surfaces independently of the
 // ragged turf edge. Road paints use all three channels, leave those alone.
 float hardAA=clamp(fwidth(surface.g)*.58,.035,.5);
 if(surface.b<.01&&surface.g>.001&&surface.r>.001){
   float g=smoothstep(.5-hardAA,.5+hardAA,surface.g);
   surface.rg=vec2(1.-g,g);
 }
 if(surface.g>.001) {
   vec2 course=p;
   float borderClay=0.;
   vec2 radial=p-vec2(-22.,2.);
   float radius=length(radial);
   if (radius<${circleRadius + 0.2} && radius>${circleRadius - 0.211}) {
     course=vec2(radius-${circleRadius},atan(radial.y,radial.x)*8.14976);
     borderClay=1.;
   }else if(q.x>-13.6&&q.x<93.&&abs(q.y)<3.5){
     course=vec2(p.x+.247+.014474*(p.y-2.606),q.y);
     vec2 sides=course.x>56.?vec2(6.34,2.09)-abs(course-vec2(85.36,0.)):
          vec2(4.18,2.08)-abs(course-vec2(-8.63,.193));
     if (min(sides.x,sides.y)<.204 && min(sides.x,sides.y)>-.2) {
       if(sides.y<sides.x)course=course.yx;
       borderClay=1.;
     }
   }
   float footprint=max(length(px),length(py));
   vec2 sizeBrick=vec2(.2032,.1016);
   vec2 id=course/sizeBrick;
   id.x+=.5*mod(floor(id.y),2.)*(1.-borderClay);
   vec2 toMortar=abs(fract(id+.5)-.5)*sizeBrick;
   float edgeClay=min(toMortar.x,toMortar.y);
   float brickSeed=fract(sin(dot(floor(id),vec2(19.68,74.19)))*188.67);
   float detailBrick=1.-smoothstep(.018,.148,footprint);
   brickSeed=mix(.5,brickSeed,detailBrick);
   float gap=.0021+fine.a*.0022;
   float grout=(1.-smoothstep(gap-footprint*.49,gap+footprint*.49,edgeClay))*min(1.,.006/footprint);
   vec3 patina=textureGrad(brick,p*.19,px*.19,py*.19).rgb;
   bricks=mix(vec3(.219,.062,.037),vec3(.371,.12,.066),brickSeed);
   bricks*=.545+1.15*patina.r+.554*grit.r+.324*speckle+.254*wear;
   bricks*=1.-borderClay*.147;
   bricks=mix(bricks,vec3(.079,.045,.025)+grit*.17,grout);
 }
`
