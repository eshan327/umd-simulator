import * as THREE from 'three'
import { dialX, dialZ, dialRadius, terrainSurface } from './approach'
import { Masonry, materials, pattern } from './archMesh'
import { solar } from './solar'

type Palette = ReturnType<typeof materials>
const latitude = (38.986 * Math.PI) / 180
const tip = 6.5 * 0.3048
const run = (tip - 0.081) / Math.tan(latitude)

// The summer end of the calendar lies on the dial. Beyond its rim a
// separate strip follows the grade of the brick plaza. Use the existing
// noon sun calculation and the height of the receiving surface.
function calendar(b: Masonry, m: Palette, y: number, brass: number, bronze: number) {
  const slope = (d: number) => Math.max(-0.06, terrainSurface(dialX - 0.48, dialZ - d) - y + 0.012)
  const deck = (d: number) => (d < dialRadius ? 0.008 : slope(d))
  const n = 19
  const step = (6.64 - dialRadius) / n
  for (let j = 0; j < n; j++) {
    const a = dialRadius + step * j,
      bottom = slope(a),
      top = slope(a + step)
    const slab = new THREE.BoxGeometry(1.06, 0.17, step + 0.002)
    const pos = slab.attributes.position
    for (let v = 0; v < pos.count; v++) pos.setY(v, pos.getY(v) - 0.085 + (pos.getZ(v) > 0 ? bottom : top))
    slab.computeVertexNormals()
    b.geometry(m.stone, 0xe2d9ca, slab.translate(0, 0, -a - step * 0.5))
    for (const x of [-0.478, 0, 0.478])
      b.rod(m.metal, x ? bronze : brass, [x, bottom, -a], [x, top, -a - step], x ? 0.006 : 0.012, 6)
  }
  const v = new THREE.Vector3()
  function shadowTip(tangent: number) {
    let d = run + tip * tangent
    for (let k = 0; k < 4; k++) d = run + (tip - deck(d) - 0.009) * tangent
    return d
  }
  function location(date: string) {
    let lo = 11,
      hi = 15
    for (let j = 0; j < 15; j++) {
      const t = (lo + hi) / 2
      solar('2026-' + date, t, v)
      if (v.x > 0) lo = t
      else hi = t
    }
    return shadowTip(v.z / v.y)
  }
  const text = m.textured(
    pattern(512, 512, (ctx) => {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#292319'
      ctx.font = 'bold 36px Georgia,serif'
      ;[
        'JAN',
        'FEB',
        'MAR',
        'APR',
        'MAY',
        'JUN',
        'JUL',
        'AUG',
        'SEP',
        'OCT',
        'NOV',
        'DEC',
        'SOL',
        'EQX',
      ].forEach((name, i) => {
        ctx.fillText(name, 64 + 128 * (i % 4), 64 + 128 * Math.floor(i / 4))
      })
    }),
  )
  text.alphaTest = 0.38
  function marker(i: number, x: number, d: number) {
    const y = deck(d)
    const w = 0.178
    if (x) b.box(m.metal, bronze, x * 0.45, y + 0.004, -d, Math.abs(x) * 0.94, 0.009, 0.012)
    b.box(m.metal, bronze, x, y + 0.002, -d, w + 0.014, 0.015, 0.084)
    b.box(m.metal, brass, x, y + 0.012, -d, w, 0.008, 0.073)
    for (const sign of [-1, 1])
      b.rod(m.metal, bronze, [x + sign * 0.077, y + 0.016, -d], [x + sign * 0.077, y + 0.018, -d], 0.0045, 6)
    const label = new THREE.PlaneGeometry(0.16, 0.159)
    const uv = label.attributes.uv
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, ((i % 4) + uv.getX(j)) / 4, (3 - Math.floor(i / 4) + uv.getY(j)) / 4)
    b.geometry(text, 0xffffff, label.rotateX(-Math.PI / 2).translate(x, y + 0.017, -d))
  }
  for (let j = 0; j < 12; j++)
    marker(j, j < 6 ? -0.32 : 0.32, location(String(j + 1).padStart(2, '0') + '-01'))
  marker(12, 0, location('06-21'))
  marker(13, 0, shadowTip(Math.tan(latitude)))
  marker(12, 0, location('12-21'))
}

// A relief at the center of the pierced gnomon. Raised concentric beads,
// an abstract quartered shield and contrasting edges represent the hardware.
function medallion(b: Masonry, m: Palette, brass: number, bronze: number) {
  const z = -1.56,
    y = 0.597,
    r = 0.327
  b.rod(m.metal, bronze, [-0.042, y, z], [0.042, y, z], r, 64)
  for (const side of [-1, 1]) {
    const x = side * 0.043
    for (const [size, edge] of [
      [r, 0.014],
      [0.29, 0.006],
      [0.226, 0.009],
      [0.204, 0.005],
    ])
      b.geometry(
        m.metal,
        brass,
        new THREE.TorusGeometry(size, edge, 5, 56).rotateY(Math.PI / 2).translate(x, y, z),
      )
    for (let k = 0; k < 40; k++) {
      const angle = (k * Math.PI) / 20
      const dy = y + 0.261 * Math.sin(angle),
        dz = z + 0.261 * Math.cos(angle)
      b.rod(m.metal, 0xb09260, [x, dy, dz], [x + side * 0.006, dy, dz], k % 5 ? 0.006 : 0.012, 6)
    }
    const shield = new THREE.Shape()
    shield.moveTo(-0.124, 0.126)
    shield.lineTo(0.124, 0.126)
    shield.lineTo(0.124, 0.001)
    shield.quadraticCurveTo(0.119, -0.081, 0, -0.154)
    shield.quadraticCurveTo(-0.119, -0.081, -0.124, 0.001)
    shield.closePath()
    b.geometry(
      m.metal,
      0xaa885b,
      new THREE.ExtrudeGeometry(shield, {
        depth: 0.009,
        bevelSize: 0.004,
        bevelThickness: 0.003,
        bevelSegments: 1,
      })
        .rotateY((side * Math.PI) / 2)
        .translate(x, y, z),
    )
    for (const a of [-1, 1]) {
      const u = z + side * 0.059 * a,
        v = y + 0.057 * a
      b.box(m.metal, bronze, side * 0.058, v, u, 0.006, 0.076, 0.017)
      b.box(m.metal, bronze, side * 0.058, v, u, 0.006, 0.017, 0.076)
      for (let k = 0; k < 3; k++)
        b.box(m.metal, bronze, side * 0.058, v, z - side * 0.059 * a + (k - 1) * 0.026, 0.006, 0.081, 0.013)
    }
  }
  // Tie the rim of the disk to the bronze shoulder and lower web.
  b.rod(m.metal, bronze, [0, 0.199, z], [0, 0.31, z], 0.022)
  b.rod(m.metal, bronze, [0, 0.585, -1.86], [0, 0.585, -2.01], 0.022)
  b.rod(m.metal, bronze, [0, 0.785, -1.297], [0, 0.825, -1.274], 0.022)
}

// Keep the concrete aggregate smaller than the dial numerals. The cylinder
// UVs span the entire 7.62 m face and would otherwise blur at eye level.
function dialMaterials(m: Palette) {
  const stone = m.stone.clone(),
    metal = m.metal.clone()
  stone.onBeforeCompile = (shader, renderer) => {
    m.stone.onBeforeCompile(shader, renderer)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vNormalMapUv=position.xz*.94+position.y*vec2(.55,.81);
    `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec2 p=vNormalMapUv/.94;
      float radius=length(p);
      float seam=1.-smoothstep(.002,.008+fwidth(radius),abs(radius-3.72));
      float oxide=exp(-abs(radius-3.14)*15.)+.73*exp(-abs(radius-3.55)*22.);
      float mottling=.49+.51*texture2D(normalMap,vNormalMapUv*.12).a;
      float wear=exp(-abs(radius-.62)*11.)+.54*oxide;
      diffuseColor.rgb*=.84+.19*mottling-.37*seam;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.65,.575,.454),wear*(1.15-mottling));
    `,
    )
  }
  metal.map = pattern(256, 256, (ctx, random) => {
    ctx.fillStyle = '#fbf9f7'
    ctx.fillRect(0, 0, 256, 256)
    for (let k = 0; k < 1100; k++) {
      ctx.fillStyle = random() < 0.36 ? 'rgba(59,136,113,.105)' : 'rgba(65,52,46,.067)'
      ctx.beginPath()
      ctx.arc(random() * 256, random() * 256, random() ** 4 * 9 + 0.2, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  metal.metalness = 0.51
  metal.roughness = 0.38
  metal.onBeforeCompile = (shader, renderer) => {
    m.metal.onBeforeCompile(shader, renderer)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vMapUv=position.xz*.76+position.y*vec2(.53,.09);
      vNormalMapUv=vMapUv;
    `,
    )
  }
  // Keep each finish in its own original material batch.
  return { ...m, stone, metal }
}

export function sundial(scene: THREE.Scene, palette: Palette, y: number) {
  const m = dialMaterials(palette)
  const b = new Masonry()
  const offWhite = 0xfffbf1
  const brass = 0xb89a60,
    bronze = 0x5b5143
  b.rod(m.stone, 0xd8c7ab, [0, -0.51, 0], [0, -0.05, 0], dialRadius, 96)
  b.rod(m.stone, 0xf0e4d2, [0, -0.08, 0], [0, 0, 0], dialRadius - 0.07, 96)
  const ring = (r: number, wire: number, color: number) => {
    b.geometry(
      m.metal,
      color,
      new THREE.TorusGeometry(r, wire, 6, 96).rotateX(Math.PI / 2).translate(0, 0.01, 0),
    )
  }
  ring(3.55, 0.015, bronze)
  ring(3.14, 0.022, brass)
  ring(0.69, 0.013, brass)
  ring(0.53, 0.017, brass)
  for (let j = 0; j < 12; j++) {
    const t = (j * Math.PI) / 6 + 0.15
    const x = 0.525 * Math.cos(t),
      z = 0.525 * Math.sin(t)
    b.rod(m.metal, brass, [x, 0.045, z], [x, 0.067, z], 0.025, 6)
  }
  b.rod(m.metal, bronze, [0, 0, 0], [0, 0.049, 0], 0.63, 48)
  // Hour lines for a horizontal dial at the latitude of College Park.
  for (let i = -30; i <= 30; i++) {
    const hour = (i * Math.PI) / 48
    const phi = Math.atan2(Math.sin((38.986 * Math.PI) / 180) * Math.sin(hour), Math.cos(hour))
    const x = Math.sin(phi),
      z = -Math.cos(phi)
    const whole = i % 4 === 0
    b.rod(
      m.metal,
      whole ? bronze : brass,
      [x * (whole ? 0.65 : 2.86), 0.012, z * (whole ? 0.65 : 2.86)],
      [x * 3.13, 0.012, z * 3.13],
      whole ? 0.014 : 0.007,
      5,
    )
    if (whole)
      b.geometry(
        m.metal,
        brass,
        new THREE.BoxGeometry(0.065, 0.033, 0.115).rotateY(-phi).translate(x * 3.51, 0.018, z * 3.51),
      )
  }
  // A separate thin inlay decal keeps the lettering sharp at standing height.
  const inlay = m.textured(
    pattern(1536, 1536, (ctx) => {
      ctx.translate(768, 768)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '39px Georgia,serif'
      ctx.fillStyle = '#4b4033'
      const labels = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
      for (let hour = -7; hour <= 7; hour++) {
        const theta = (hour * Math.PI) / 12
        const angle = Math.atan2(Math.sin((38.986 * Math.PI) / 180) * Math.sin(theta), Math.cos(theta))
        ctx.save()
        ctx.rotate(angle)
        ctx.fillText(labels[(hour + 12) % 12], 0, -691, 87)
        ctx.restore()
      }
      ctx.strokeStyle = '#b8aa91'
      ctx.lineWidth = 1.7
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4)
        ctx.beginPath()
        ctx.moveTo(0, 150)
        ctx.lineTo(0, 640)
        ctx.stroke()
      }
      ctx.strokeStyle = '#998367'
      ctx.lineWidth = 2.7
      for (const r of [136, 146, 621, 739, 750]) {
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.stroke()
      }
    }),
  )
  inlay.alphaTest = 0.42
  b.geometry(inlay, offWhite, new THREE.CircleGeometry(3.71, 96).rotateX(-Math.PI / 2).translate(0, 0.007, 0))
  // Place the inclined edge at the origin of the rays, parallel to Earth's axis.
  const gnomon = run
  const blade = new THREE.Shape()
  blade.moveTo(0, 0)
  blade.lineTo(gnomon, tip - 0.081)
  blade.bezierCurveTo(1.97, 0.81, 2.07, 0.44, 2.83, 0)
  blade.closePath()
  const pierce = new THREE.Path()
  pierce.moveTo(0.65, 0.203)
  pierce.lineTo(2.04, 1.316)
  pierce.bezierCurveTo(1.89, 0.722, 1.91, 0.495, 2.24, 0.203)
  pierce.closePath()
  blade.holes.push(pierce)
  const fin = new THREE.ExtrudeGeometry(blade, {
    depth: 0.085,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
  })
  b.geometry(m.metal, bronze, fin.rotateY(Math.PI / 2).translate(-0.042, 0.053, 0))
  b.rod(m.metal, brass, [0, 0.06, 0], [0, tip - 0.028, -gnomon], 0.03)
  b.box(m.metal, bronze, 0, 0.039, -1.39, 0.227, 0.08, 2.89)
  medallion(b, m, brass, bronze)
  calendar(b, m, y, brass, bronze)
  const dial = new THREE.Group()
  dial.position.set(dialX, y, dialZ)
  b.finish(dial, 'Sundial · brass markers and gnomon')
  scene.add(dial)
}
