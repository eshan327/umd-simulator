import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { pattern, type Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { furnishings } from './interiorFurniture'
import type { Seat } from './world'
import type { Suite } from './roomPlan'

type Finish = ReturnType<typeof interiorMaterials>
type Block = (x: number, z: number, w: number, d: number) => void

// An original collage for the environmental gallery. One atlas holds six
// studies of water, sediment and reed beds, without copying exhibited work.
function estuary(m: Finish) {
  return m.surfaceMap(
    pattern(1024, 768, (c, rand) => {
      const skies = ['#d1c696', '#e4ccab', '#e7b37b', '#c5d7cd', '#637c81', '#dde8de']
      const layers = ['#8e9c7e', '#405c58', '#b67549', '#425f6a', '#213f46']
      for (let i = 0; i < 6; i++) {
        const u = (i % 3) * 340,
          v = i < 3 ? 0 : 384
        c.save()
        c.translate(u, v)
        c.beginPath()
        c.rect(0, 0, 340, 384)
        c.clip()
        c.fillStyle = skies[i]
        c.fillRect(0, 0, 340, 384)
        c.fillStyle = i % 2 ? '#db692e' : '#fcdf9e'
        c.beginPath()
        c.arc(58 + rand() * 215, 65 + rand() * 39, 25 + rand() * 29, 0, Math.PI * 2)
        c.fill()
        for (let j = 0; j < 5; j++) {
          c.beginPath()
          c.moveTo(0, 384)
          for (let x = 0; x <= 340; x += 4)
            c.lineTo(
              x,
              145 +
                j * 45 +
                21 * Math.sin(x * 0.019 + i + j * 5) +
                16 * Math.cos(x * 0.031 - i - j) +
                rand() * 5,
            )
          c.lineTo(340, 384)
          c.fillStyle = layers[(j + i) % layers.length]
          c.fill()
        }
        for (let j = 0; j < 55; j++) {
          const u = 340 * rand(),
            v = 208 + rand() * 155
          c.fillStyle = j % 4 ? '#efdaa05c' : '#123a475b'
          c.fillRect(u, v, 7 + rand() * 52, 1 + rand() * 3)
        }
        for (let j = 0; j < 21; j++) {
          const x = rand() * 340,
            h = 76 + 154 * rand(),
            lean = rand() * 67 - 20
          c.lineWidth = 1.5 + rand() * 2.4
          c.strokeStyle = j % 4 ? '#18363a' : '#c29656'
          c.beginPath()
          c.moveTo(x, 388)
          c.quadraticCurveTo(x - 17, 381 - h * 0.6, x + lean, 384 - h)
          c.stroke()
          c.fillStyle = c.strokeStyle
          c.beginPath()
          c.ellipse(x + lean, 384 - h, 2.2, 10 + rand() * 14, lean * 0.012, 0, 2 * Math.PI)
          c.fill()
        }
        for (let p = 0; p < 3400; p++) {
          c.fillStyle = p % 2 ? '#eee6b636' : '#29201226'
          c.fillRect(340 * rand(), 384 * rand(), 1.5, 1.5)
        }
        c.restore()
      }
    }),
  )
}

export function namedFittings(
  b: Masonry,
  m: Finish,
  fit: ReturnType<typeof furnishings>,
  block: Block,
  x: number,
  z: number,
  code: string,
  r: Suite,
  seats?: Seat[],
): boolean {
  const { w, d, s, number: n } = r
  const workshop = code === 'ESJ' && n === '0201'
  const office = code === 'ESJ' && n === '1130'
  const loft = code === 'ESJ' && n === '2101'
  const gallery = code === 'TLF' && n === '2155'
  if (!gallery && !office && !loft && !workshop) return false
  // Leave the parent layout in charge if a future plan changes the available bay.
  if (gallery ? w < 3.26 || d < 3.24 : w < 10.8 || d < (workshop ? 12.88 : 10.28)) return false
  const { wood, plain, metal, rug, lamp } = m
  const charcoal = 0x31393d,
    steel = 0xa3a8a7,
    ivory = 0xebe9dd,
    maple = 0xc69863
  const swatches = [0x347580, 0xe2be65, 0x963c43, 0x536881]
  // Coordinates are room-centered across the width and start at the doorway in depth.
  const at = (v: number) => z + s * (v - d / 2)
  function box(
    mat: T.Material,
    tint: number,
    u: number,
    y: number,
    v: number,
    a: number,
    h: number,
    c: number,
  ) {
    b.box(mat, tint, x + u, y, at(v), a, h, c, 1)
  }
  function solid(u: number, v: number, a: number, c: number) {
    block(x + u, at(v), a, c)
    m.shadow(x + u, at(v), a, c)
  }
  function stem(u: number, v: number, bottom: number, h: number, radius: number, tint = steel) {
    b.rod(metal, tint, [x + u, bottom, at(v)], [x + u, bottom + h, at(v)], radius, 8)
  }
  // A front face in the local frame, including both perpendicular gallery walls.
  function panel(
    mat: T.Material,
    u: number,
    y: number,
    v: number,
    a: number,
    h: number,
    side = 0,
    uv: [number, number, number, number] = [0, 0, 1, 1],
  ) {
    const X = x + u,
      Z = at(v),
      dx = side ? 0 : (s * a) / 2,
      dz = (-side * a) / 2
    const [l, bottom, right, top] = uv
    b.face(
      mat,
      0xffffff,
      [
        [X + dx, y - h / 2, Z + dz],
        [X - dx, y - h / 2, Z - dz],
        [X - dx, y + h / 2, Z - dz],
        [X + dx, y + h / 2, Z + dz],
      ],
      [
        [l, bottom],
        [right, bottom],
        [right, top],
        [l, top],
      ],
    )
  }
  if (gallery) {
    const print = estuary(m)
    function picture(u: number, v: number, a: number, h: number, side: number, i: number) {
      const y = 1.527
      const back = (color: number, offset: number, depth: number, width: number, height: number) =>
        box(
          plain,
          color,
          u - side * offset,
          y,
          v - (side ? 0 : offset),
          side ? depth : width,
          height,
          side ? width : depth,
        )
      back(0x514435, 0, 0.069, a + 0.129, h + 0.129)
      back(0xf2eada, 0.037, 0.014, a + 0.086, h + 0.086)
      const l = (i % 3) * 340,
        top = i < 3 ? 768 : 384
      panel(print, u - side * 0.048, y, v - (side ? 0 : 0.048), a, h, side, [
        (l + 4) / 1024,
        (top - 380) / 768,
        (l + 336) / 1024,
        (top - 4) / 768,
      ])
    }
    for (let j = 0; j < 3; j++) picture((j - 1) * w * 0.248, d - 0.125, w * 0.186, 1.061, 0, j)
    picture(w / 2 - 0.115, d * 0.409, 0.822, 0.907, 1, 3)
    for (let i = 0; i < 2; i++) picture(-w / 2 + 0.115, d * (0.348 + 0.364 * i), 0.807, 0.889, -1, i + 4)
    // A single reading spot leaves the center free for viewing the artwork.
    const reader = 0.715 - w / 2,
      reading = d - 2.14
    fit.chair(x + reader, at(d - 1.22), s, true)
    solid(reader, reading, 0.696, 0.443)
    box(wood, maple, reader, 0.527, reading, 0.696, 0.049, 0.443)
    for (const q of [-1, 1]) box(metal, charcoal, reader + q * 0.29, 0.26, reading, 0.037, 0.501, 0.372)
    for (let j = 0; j < 3; j++) {
      const offset = reader - 0.123 + 0.012 * j
      box(plain, swatches[j], offset, 0.571 + j * 0.041, reading, 0.252, 0.039, 0.304)
      box(plain, ivory, offset + 0.009, 0.571 + j * 0.041, reading, 0.244, 0.027, 0.29)
    }
    notes(reader + 0.177, reading, 0.552, swatches[3])
    // An open, woven seed form on a timber plinth.
    const u = w / 2 - 0.628,
      v = d - 0.85
    solid(u, v, 0.601, 0.601)
    box(wood, 0xa37752, u, 0.498, v, 0.55, 0.973, 0.55)
    box(plain, ivory, u, 0.998, v, 0.597, 0.041, 0.597)
    for (let j = 0; j < 11; j++) {
      const a = (j * Math.PI) / 11
      const rib = new T.TorusGeometry(0.19, 0.007, 4, 20).scale(0.82, 1.38, 1).rotateZ(0.27).rotateY(a)
      b.geometry(wood, j % 2 ? 0x81543a : 0xc79956, rib.translate(x + u, 1.285, at(v)))
    }
    for (const side of [-1, 1]) fit.pendant(x + side * w * 0.282, at(d * 0.57), 2.878, 0.542)
    return true
  }

  function wheel(u: number, v: number) {
    b.rod(plain, charcoal, [x + u - 0.027, 0.058, at(v)], [x + u + 0.027, 0.058, at(v)], 0.047, 7)
    box(metal, steel, u, 0.115, v, 0.035, 0.059, 0.037)
  }
  function notes(u: number, v: number, y: number, tint: number) {
    box(plain, tint, u, y + 0.012, v, 0.253, 0.024, 0.318)
    box(plain, ivory, u, y + 0.028, v, 0.223, 0.01, 0.298)
    for (let j = 0; j < 5; j++)
      box(plain, 0x929591, u - 0.01, y + 0.033, v - 0.091 + j * 0.024, 0.158 - (j % 3) * 0.017, 0.002, 0.004)
    box(plain, charcoal, u + 0.085, y + 0.038, v + 0.014, 0.009, 0.009, 0.164)
  }
  function board(u: number, v: number, vertical = false) {
    // Double-faced mobile board. Vertical here means aligned along the side wall.
    const part = (
      mat: T.Material,
      tint: number,
      du: number,
      y: number,
      dv: number,
      a: number,
      h: number,
      c: number,
    ) =>
      box(
        mat,
        tint,
        u + (vertical ? dv : du),
        y,
        v + (vertical ? du : dv),
        vertical ? c : a,
        h,
        vertical ? a : c,
      )
    part(metal, steel, 0, 1.427, 0, 1.836, 1.238, 0.059)
    for (const q of [-1, 1]) {
      part(plain, 0xf8f7f2, 0, 1.427, q * 0.035, 1.788, 1.191, 0.019)
      part(metal, steel, q * 0.886, 0.515, 0, 0.043, 0.801, 0.052)
      part(metal, steel, q * 0.886, 0.147, 0, 0.055, 0.044, 0.547)
      for (const k of [-1, 1])
        wheel(u + (vertical ? k * 0.226 : q * 0.886), v + (vertical ? q * 0.886 : k * 0.226))
    }
    const direction = vertical ? -Math.sign(u) : -1
    part(metal, steel, 0, 0.809, direction * 0.06, 1.32, 0.038, 0.117)
    for (let j = 0; j < 3; j++)
      part(plain, swatches[j], -0.47 + j * 0.164, 0.842, direction * 0.085, 0.136, 0.023, 0.023)
    for (let j = 0; j < 19; j++) {
      const t = j % 7
      part(
        plain,
        [0xf0ce55, 0xe4836f, 0x8fc5ac, 0xa4cce2][(t + Math.floor(j / 7)) % 4],
        -0.681 + t * 0.203 + 0.012 * Math.sin(31 * j),
        1.819 - Math.floor(j / 7) * 0.189 - 0.108 * Math.sin(t * 3.81),
        direction * 0.047,
        0.118,
        0.115,
        0.005,
      )
    }
    solid(u, v, vertical ? 0.551 : 1.864, vertical ? 1.864 : 0.551)
  }
  function cart(u: number, v: number, a: number, c: number, top = 0.757) {
    box(wood, maple, u, top - 0.035, v, a, 0.067, c)
    box(plain, ivory, u, top - 0.006, v, a + 0.005, 0.012, c + 0.005)
    for (const q of [-1, 1]) {
      const t = u + q * (a / 2 - 0.131)
      box(metal, steel, t, top / 2 + 0.028, v, 0.067, top - 0.178, 0.106)
      box(metal, steel, t, 0.154, v, 0.077, 0.055, c - 0.023)
      for (const k of [-1, 1]) wheel(t, v + k * (c / 2 - 0.086))
    }
    solid(u, v, a + 0.017, c + 0.017)
  }

  function stool(u: number, v: number, direction: number, tint: number, high: boolean) {
    const facing = s * direction
    if (!seats) {
      fit.chair(x + u, at(v), facing)
      return
    }
    const seatY = high ? 0.683 : 0.493
    if (high) {
      const h = seatY - 0.049
      stem(u, v, 0.028, h - 0.035, 0.033)
      stem(u, v, 0.01, 0.048, 0.232, charcoal)
      b.geometry(
        metal,
        steel,
        new T.TorusGeometry(0.193, 0.014, 6, 18).rotateX(Math.PI / 2).translate(x + u, 0.243, at(v)),
      )
      for (const a of [-1, 1]) box(metal, steel, u + a * 0.094, 0.243, v, 0.196, 0.018, 0.027)
      b.geometry(
        wood,
        maple,
        new T.CylinderGeometry(0.219, 0.204, 0.061, 20).translate(x + u, seatY - 0.03, at(v)),
      )
      for (const a of [-1, 1])
        stem(u + a * 0.119, v + direction * 0.16, seatY - 0.044, 0.183, 0.013, charcoal)
      box(plain, tint, u, seatY + 0.164, v + direction * 0.17, 0.336, 0.116, 0.042)
    } else {
      stem(u, v, 0.121, 0.349, 0.035, charcoal)
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5,
          t = u + 0.227 * Math.cos(a),
          line = v + 0.227 * Math.sin(a)
        b.rod(metal, charcoal, [x + u, 0.14, at(v)], [x + t, 0.116, at(line)], 0.021, 5)
        wheel(t, line)
      }
      for (const q of [-1, 1]) {
        b.rod(
          metal,
          steel,
          [x + u + q * 0.159, 0.404, at(v + 0.114 * direction)],
          [x + u + q * 0.159, 0.648, at(v + 0.228 * direction)],
          0.015,
          6,
        )
      }
      b.geometry(
        rug,
        tint,
        new RoundedBoxGeometry(0.49, 0.088, 0.462, 1, 0.041).translate(x + u, 0.449, at(v)),
      )
      b.geometry(
        plain,
        charcoal,
        new RoundedBoxGeometry(0.465, 0.365, 0.057, 1, 0.026)
          .rotateX(facing * 0.11)
          .translate(x + u, 0.747, at(v + 0.226 * direction)),
      )
    }
    solid(u, v, 0.523, 0.553)
    seats.push({
      x: x + u,
      y: seatY,
      z: at(v),
      standX: x + u,
      standZ: at(v + direction * 0.706),
      yaw: facing === 1 ? 0 : Math.PI,
    })
  }
  function groupTable(u: number, v: number, index: number, high = false) {
    const top = high ? 0.984 : 0.757
    cart(u, v, 2.358, 1.105, top)
    for (const dir of [-1, 1]) {
      for (const q of [-1, 1])
        stool(u + 0.55 * q, v + dir * 0.905, dir, swatches[(index + (q + 1) + (dir + 1) / 2) % 4], high)
      notes(u + 0.486 * dir, v + 0.219 * dir, top, swatches[(index + dir + 1) % 4])
    }
    box(metal, steel, u, top + 0.006, v, 0.359, 0.014, 0.094)
    for (const off of [-0.104, 0, 0.104]) box(plain, charcoal, u + off, top + 0.016, v, 0.061, 0.011, 0.061)
  }
  function huddle(u: number, v: number) {
    box(wood, maple, u, 0.386, v, 1.442, 0.093, 0.697)
    for (const q of [-1, 1]) box(metal, charcoal, u + 0.612 * q, 0.181, v, 0.052, 0.36, 0.596)
    solid(u, v, 1.442, 0.697)
    notes(u + 0.336, v, 0.435, swatches[0])
    for (const dir of [-1, 1])
      for (const q of [-1, 1]) fit.chair(x + u + 0.467 * q, at(v + dir * 0.951), s * dir, true)
  }
  function supplies(u: number, v: number, width: number, kitchen = false) {
    solid(u, v, width, 0.783)
    box(wood, maple, u, 0.467, v, width - 0.083, 0.888, 0.697)
    box(plain, ivory, u, 0.912, v, width, 0.062, 0.774)
    const count = Math.max(3, Math.round(width / 0.566))
    for (let j = 0; j < count; j++) {
      const t = u + ((j + 0.5) / count - 0.5) * (width - 0.114)
      box(wood, 0xc6a076, t, 0.468, v - 0.359, (width - 0.114) / count - 0.014, 0.792, 0.035)
      box(metal, steel, t, 0.79, v - 0.397, 0.155, 0.02, 0.051)
    }
    if (kitchen) {
      box(metal, steel, u, 0.948, v, 0.719, 0.012, 0.443)
      box(plain, 0x566366, u, 0.957, v, 0.661, 0.013, 0.406)
      stem(u, v + 0.258, 0.94, 0.289, 0.017)
      box(metal, steel, u, 1.22, v + 0.181, 0.031, 0.032, 0.191)
      stem(u, v + 0.09, 1.161, 0.072, 0.017)
      for (let j = 0; j < 4; j++) stem(u + 0.679 + 0.106 * j, v, 0.946, 0.112, 0.046, ivory)
    } else {
      // Small open bins of modeling material, foam board offcuts and small prototype.
      const end = width / 2 - 0.136
      for (const q of [-1, 1]) box(metal, steel, u + q * end, 1.527, v + 0.232, 0.054, 1.385, 0.058)
      for (let i = 0; i < 2; i++) {
        const y = 1.325 + i * 0.397
        box(wood, maple, u, y, v + 0.067, width - 0.161, 0.042, 0.416)
        for (let j = 0; j < count; j++) {
          const t = u + ((j + 0.5) / count - 0.5) * (width - 0.297),
            a = (width - 0.297) / count - 0.037
          box(plain, swatches[(j + 3 * i) % 4], t, y + 0.139, v + 0.06, a, 0.219, 0.334)
          box(plain, charcoal, t, y + 0.154, v + 0.06, a - 0.039, 0.21, 0.306)
          box(plain, ivory, t, y + 0.148, v - 0.108, 0.112, 0.047, 0.005)
          if ((i + j) % 2)
            for (let k = -1; k <= 1; k++)
              stem(t + 0.067 * k, v + 0.072, y + 0.245, 0.086 + 0.021 * k, 0.029, 0xcfb792)
        }
      }
      for (let i = 0; i < 5; i++)
        box(plain, i % 2 ? ivory : 0xb2916c, u - 0.73 + i * 0.021, 0.96 + i * 0.026, v, 0.435, 0.024, 0.319)
      box(wood, 0xbc915e, u + 0.35, 0.972, v, 0.64, 0.057, 0.346)
      for (let i = 0; i < 5; i++)
        box(wood, maple, u + 0.129 + i * 0.104, 1.091, v, 0.038, 0.208 + 0.101 * Math.sin(i * 0.8), 0.273)
    }
  }

  if (office) {
    // The Academy uses the illuminated backdrop immediately behind its front
    // desk as a landmark when giving directions to the Mall-side entrance.
    fit.welcome(x, at(3.077), 3.446, -s)
    const wall = 4.849
    solid(0, wall, 4.505, 0.249)
    box(metal, charcoal, 0, 1.447, wall, 4.505, 2.881, 0.214)
    for (let i = 0; i < 12; i++) {
      const u = (i - 5.5) * 0.366
      box(
        lamp,
        [0xfed99b, 0xf7e6c4, 0xffedd2, 0xf3d89d][Math.floor(i / 3)],
        u,
        1.541,
        wall - 0.116,
        0.353,
        2.504,
        0.027,
      )
      box(wood, maple, u - 0.179, 1.541, wall - 0.146, 0.017, 2.513, 0.043)
    }
    for (const q of [-1, 1]) {
      fit.pendant(x + q * 1.047, at(3.11), 2.419, 0.735)
      fit.plant(x + q * 2.606, at(wall), 0.96)
      fit.plant(x + q * (w / 2 - 0.589), at(0.761), 0.842)
      const outer = q * (w / 2 - 1.27)
      for (const row of [d - 4.181, d - 1.228]) fit.table(x + outer, at(row), 'computer', -s)
      board(q * (w / 2 - 0.674), 5.558, true)
    }
    huddle(-w * 0.306, 2.706)
    fit.table(x + w * 0.304, at(2.584), 'round')
    fit.pendant(x + w * 0.304, at(2.584), 2.391, 0.865)
    groupTable(0, d - 3.812, 0)
    supplies(0, d - 0.674, 3.605)
    return true
  }
  if (loft) {
    // The Loft's training setup is intentionally mixed. Keep the center strip
    // and the approach to the model-making counter open for through traffic.
    // Keep the studio finish below the floor contact decals at 14 mm.
    box(plain, 0xa7a49a, 0, 0.0105, d / 2, w - 0.185, 0.0025, d - 0.179)
    const offset = w * 0.223
    for (const side of [-1, 1]) {
      const u = offset * side
      for (const q of [-1, 1]) {
        box(plain, 0x4272a1, u + q * 1.74, 0.0158, d * 0.455, 0.043, 0.003, d * 0.735 - 0.044)
        box(plain, 0x4272a1, u, 0.0158, d * (0.455 + 0.3675 * q), 3.526, 0.003, 0.043)
      }
      board(side * (w / 2 - 0.611), 3.269, true)
      board(side * (w / 2 - 0.611), 7.086, true)
    }
    groupTable(-offset, 2.644, 1, !!seats)
    groupTable(offset, 2.644, 2)
    groupTable(-offset, d - 3.81, 3, !!seats)
    huddle(offset, d - 3.81)
    supplies(-offset, d - 0.641, 3.912)
    supplies(offset, d - 0.641, 3.141, true)
    // Freestanding side panels define the softer breakout spot.
    for (const sign of [-1, 1]) {
      const u = offset + sign * 1.757,
        v = d - 3.81
      box(rug, 0x46767d, u, 0.738, v, 0.098, 1.418, 2.406)
      for (const j of [-1, 1]) box(metal, steel, u, 0.04, v + j * 0.897, 0.397, 0.072, 0.043)
      solid(u, v, 0.397, 2.406)
    }
    fit.pendant(x + offset, at(d - 3.81), 2.496, 1.287)
    return true
  }

  // Instructional Development Studio. Paired displays contrast two moments
  // in the same invented exercise. No active screen sharing is required.
  const slide = m.surfaceMap(
    pattern(1024, 288, (c) => {
      for (let i = 0; i < 2; i++) {
        c.save()
        c.translate(i * 512, 0)
        c.fillStyle = '#f6f3ec'
        c.fillRect(0, 0, 512, 288)
        c.fillStyle = '#213744'
        c.font = 'bold 22px Georgia'
        c.fillText('How fast is the water rising?', 27, 41)
        c.font = '15px sans-serif'
        c.fillText(
          i ? 'Compare your estimate with a partner.' : 'Estimate the slope at the marked point.',
          27,
          69,
        )
        const py = (n: number) => 242 - 129 * n * n
        const px = (n: number) => 63 + n * 396
        c.lineWidth = 1.25
        c.strokeStyle = '#9eaeb1'
        for (let j = 0; j < 5; j++) {
          c.beginPath()
          c.moveTo(62, 242 - j * 33)
          c.lineTo(462, 242 - j * 33)
          c.stroke()
        }
        c.lineWidth = 3
        c.strokeStyle = '#2b8077'
        c.beginPath()
        for (let j = 0; j <= 80; j++) c.lineTo(px(j / 80), py(j / 80))
        c.stroke()
        c.strokeStyle = c.fillStyle = '#b04d32'
        const t = i ? 0.787 : 0.323
        c.beginPath()
        for (const sign of [-1, 1]) c.lineTo(px(t + sign * 0.18), py(t) - sign * 258 * t * 0.18)
        c.stroke()
        c.beginPath()
        c.arc(px(t), py(t), 6, 0, 2 * Math.PI)
        c.fill()
        c.fillStyle = '#213744'
        c.font = 'bold 14px sans-serif'
        c.fillText('Time', 246, 266)
        c.rotate(-Math.PI / 2)
        c.fillText('Water level', -207, 44)
        c.restore()
      }
    }),
  )
  for (const side of [-1, 1]) {
    const u = w * 0.213 * side,
      edge = d - 0.478
    const step = (d - 1.147) / 3
    for (let j = 0; j < 3; j++) groupTable(u, 0.161 + step * (j + 0.5), j + Number(side > 0))
    for (const q of [-1, 1]) {
      const t = u + q * 0.742
      box(metal, steel, t, 1.188, edge, 0.076, 2.282, 0.074)
      box(metal, charcoal, t, 0.119, edge, 0.123, 0.063, 0.652)
      for (const k of [-1, 1]) wheel(t, edge + k * 0.271)
    }
    box(metal, charcoal, u, 1.755, edge - 0.058, 2.484, 1.425, 0.096)
    box(lamp, 0x75b899, u + 1.151, 1.067, edge - 0.111, 0.019, 0.007, 0.008)
    const start = side > 0 ? 0.5 : 0
    panel(slide, u, 1.755, edge - 0.111, 2.398, 1.348, 0, [start + 0.001, 0.002, start + 0.499, 0.998])
    solid(u, edge, 2.484, 0.671)
    for (const v of [5.1, d - 3.977]) board((w / 2 - 0.692) * side, v, true)
    const bench = side * (w / 2 - 1.038)
    cart(bench, 2.304, 1.44, 0.745, 0.947)
    notes(bench - 0.341, 2.244, 0.947, swatches[side > 0 ? 2 : 0])
    box(plain, charcoal, bench + 0.286, 0.968, 2.304, 0.372, 0.031, 0.237)
    box(plain, charcoal, bench + 0.286, 1.092, 2.424, 0.372, 0.245, 0.019)
    box(lamp, 0x7197a7, bench + 0.286, 1.092, 2.412, 0.353, 0.222, 0.01)
  }
  return true
}
