import { exteriorStep, nosings } from './exteriorStep'
import * as THREE from 'three'
import { surround } from './facades'
import { details } from './archDetail'
import type { DoorAssembly } from './exteriorDoors'
import { Masonry, materials, pattern, columnFinish, type Point } from './archMesh'

import { fronts, stairSection, toe, type Facade } from './entryGrade'

const ivory = 0xfffdf5,
  trim = 0xe4dbce,
  lead = 0x1d292c,
  sandstone = 0xc7b9a7

// Reserve only the portion of the surveyed wall that a modeled portico covers.
// Include one half-bay of clearance at the sides so window trim cannot pierce the brick.
export function coversWindow(x: number, y: number, z: number) {
  for (const p of fronts) {
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx) > 11 || Math.abs(dz) > 11) continue
    const c = Math.cos(p.angle),
      s = Math.sin(p.angle)
    const front = c * dx - s * dz,
      lateral = s * dx + c * dz
    if (
      p.code === 'TYD' &&
      front > -6.1 &&
      front < 1.7 &&
      Math.abs(lateral) < p.width / 2 + 1.53 &&
      y < p.eave + 1.14
    )
      return true
    if (p.code === 'TYD' && front < -2.75 && front > -4.67 && Math.abs(lateral) < 9.15 && y < 28.85)
      return true
    if (front < -p.depth - 1 || front > 1.22 || Math.abs(lateral) > p.width / 2 + 0.88) continue
    if (y < (p.style === 'glass' ? 11.5 : p.code === 'HJP' ? 27.05 : p.eave + 1.01)) return true
  }
  return false
}
// Cut back the solid projection of Miller's portico, preserving its surveyed roof and the wings.
export function millerPortico(x: number, z: number) {
  return x < 207 && Math.abs(z + 5.2) < 8
}

export function entries(
  city: Masonry,
  m: ReturnType<typeof materials>,
  ground: (x: number, z: number) => number,
  leaves: DoorAssembly,
) {
  // Patterson's lantern is set well behind the south-facing pediment.
  const bellX = -83.6,
    bellZ = -123.9
  for (const [h, r, depth] of [
    [36.9, 2.49, 0.25],
    [37.55, 2.27, 0.77],
    [38.11, 2.15, 0.16],
    [40.73, 2.12, 0.16],
    [40.96, 2.26, 0.25],
  ]) {
    city.box(m.solid, ivory, bellX, h, bellZ, 2 * r, depth, r * 2)
  }
  for (const sign of [-1, 1]) {
    city.box(m.metal, lead, bellX + sign * 1.79, 39.39, bellZ, 0.12, 2.51, 2.92)
    city.box(m.metal, lead, bellX, 39.39, bellZ + sign * 1.83, 2.94, 2.51, 0.12)
    const lantern = new Masonry()
    for (let i = -5; i <= 5; i++) lantern.box(m.solid, ivory, 1.911, 38.568, i * 0.179, 0.044, 0.572, 0.046)
    lantern.box(m.solid, trim, 1.925, 38.876, 0, 0.133, 0.066, 2.164)
    for (let k = 0; k <= 16; k++) {
      const a = (k * Math.PI) / 16,
        r = 0.967
      const voussoir = new THREE.BoxGeometry(0.147, 0.173, 0.235).rotateX(a)
      lantern.geometry(m.stone, ivory, voussoir.translate(1.925, 39.508 + r * Math.sin(a), -r * Math.cos(a)))
    }
    for (const angle of [0, Math.PI / 2])
      city.append(lantern, bellX, 0, bellZ, angle + (sign < 0 ? Math.PI : 0))
    for (const t of [-1.68, -1.22, 1.22, 1.68]) {
      for (const [dx, dz] of [
        [t, 1.88 * sign],
        [1.88 * sign, t],
      ])
        city.rod(m.solid, ivory, [bellX + dx, 38.15, bellZ + dz], [bellX + dx, 40.72, bellZ + dz], 0.158, 8)
    }
  }
  city.geometry(
    m.solid,
    0xe4e4dc,
    new THREE.SphereGeometry(1, 22, 10, 0, 2 * Math.PI, 0, Math.PI / 2)
      .scale(2.076, 2.475, 2.076)
      .translate(bellX, 41.013, bellZ),
  )
  for (const s of [-1, 1]) {
    const x = bellX + s * 0.935
    city.rod(m.metal, lead, [bellX, 44.584, bellZ], [x, 44.584, bellZ], 0.031)
    city.rod(m.metal, lead, [x, 44.584, bellZ], [x - s * 0.21, 44.749, bellZ], 0.033)
    city.rod(m.metal, lead, [x, 44.584, bellZ], [x - s * 0.21, 44.419, bellZ], 0.033)
  }
  city.rod(m.metal, 0xd1ac66, [bellX, 43.45, bellZ], [bellX, 45.11, bellZ], 0.056)
  city.geometry(m.metal, 0xe7b94d, new THREE.SphereGeometry(0.206, 10, 8).translate(bellX, 43.65, bellZ))
  const sections = fronts.map((entry, i) => {
    const { x, z, angle, width: w, columns, depth: d, style, ridge } = entry
    const b = new Masonry()
    const section = stairSection(entry, ground)
    const decor = details(b, m, entry)
    const code = entry.code
    const { miller, span, apron, back, front, count, stepEnd, base, rise, upper, radiusOffset } = section
    const { landing, splitAt } = section
    const sideDoor = style === 'glass',
      eave = sideDoor ? upper + 3.887 : entry.eave,
      top = eave - 0.98
    const columnRadius = Math.min(
      code === 'SKN' ? 0.552 : 0.496,
      (top - upper) / (style === 'arcade' ? 22 : 17.5),
      columns ? w / (columns * (code === 'SKN' ? 4.21 : 4.67)) : 0,
    )
    // The entrance bay is wider than the window bays. Leave at least 1.5 m
    // between plinths and distribute the remaining columns evenly out to the ends.
    const shaft = (j: number) => {
      const q = j - (columns - 1) / 2
      const outer = span - 0.82
      if (code === 'SYM') return Math.sign(q) * [1.278, 3.018, 4.013][Math.floor(Math.abs(q))]
      const inner = Math.max(outer / (columns - 1), 0.757 + 1.42 * columnRadius)
      return Math.sign(q) * THREE.MathUtils.lerp(inner, outer, (Math.abs(q) - 0.5) / (columns / 2 - 1))
    }

    if (sideDoor) {
      leaves.trim(b, entry, entry.code, back + 0.443, upper, 0.939, 2.56, entry.floor)
      // The glass side entrances have cantilevered canopies and no free-standing supports.
      b.box(m.stone, ivory, back, upper + 1.71, 0, 0.443, 3.42, w)
      b.box(m.metal, lead, back + 0.251, upper + 1.59, 0, 0.129, 3.18, w - 0.31)
      for (const sign of [-1, 1]) {
        for (const offset of [0.498, 1.415]) {
          if (offset > 1)
            b.front(
              m.glass,
              0xc0dfeb,
              back + 0.329,
              upper + 1.39,
              sign * offset,
              offset < 1 ? 0.903 : 0.789,
              2.37,
            )
          b.front(
            m.glass,
            0xc0dfeb,
            back + 0.329,
            upper + 2.872,
            sign * offset,
            offset < 1 ? 0.903 : 0.789,
            0.461,
          )
        }

        b.rod(
          m.metal,
          lead,
          [back + 0.27, upper + 4.48, sign * 1.44],
          [apron, upper + 3.59, sign * 1.44],
          0.021,
        )
        b.box(m.lamp, ivory, back + 0.78, upper + 3.102, sign * 0.992, 0.124, 0.036, 0.894)
      }
      b.box(m.metal, lead, back + d / 2, upper + 3.197, 0, d + 0.677, 0.16, w + 0.342)
      b.box(m.solid, ivory, apron + 0.19, upper + 3.418, 0, 0.19, 0.502, w + 0.118)
      b.box(m.metal, lead, apron + 0.19, upper + 3.685, 0, 0.275, 0.112, w + 0.272)
    } else {
      decor.roof()
      surround(b, m, code, back, upper, span, top, apron)
      const arcade = style === 'arcade'
      const ashlar = ['MMH', 'WDS', 'ESJ'].includes(code)
      const stucco = miller
      const pale = code === 'SKN' ? 0xddcdb9 : ivory
      // Brick back wall, wood-framed fanlights and doors in the shadow of the porch.
      b.box(
        ashlar ? m.stone : m.brick,
        ashlar ? 0xf9f5ed : 0xe4cec2,
        back - 0.17,
        (eave + base) / 2 - 0.55,
        0,
        0.48,
        eave - base + 1.1,
        w,
        3.45,
      )
      if (ashlar) {
        for (let row = 0; row * 0.502 < top - upper; row++) {
          const y = upper + row * 0.502
          b.box(m.solid, 0xc7bca8, back + 0.074, y, 0, 0.011, 0.011, w)
          for (let u = -span + (row % 2 ? 0.523 : 1.046); u < span; u += 1.046)
            b.box(m.solid, 0xc9bfae, back + 0.074, y + 0.251, u, 0.012, 0.502, 0.009)
        }
      }
      if (stucco) {
        const breadth = 8.31
        b.box(m.stone, 0xe6dfd4, back + 0.101, (top + upper) / 2, 0, 0.141, top - upper, breadth)
        for (let j = 1; j <= 2; j++) {
          const y = upper + ((top - upper) * j) / 3
          for (const v of [-0.105, 0, 0.105])
            b.box(m.solid, v ? ivory : sandstone, back + 0.228, y + v, 0, 0.14, 0.086, breadth)
        }
      }
      const door = (u: number) => {
        b.box(m.stone, trim, back + 0.11, upper + 1.45, u, 0.21, 2.94, 2.38)
        if (!arcade) {
          decor.transom(back + 0.31, upper + 3.045, u, 2.066, 0.519)
          b.box(m.solid, ivory, back + 0.301, upper + 3.421, u, 0.417, 0.139, 2.715)
          // Woods and Symons have broken pediments, Patterson a fanlight.
          // porchFinishes builds those surrounds without a triangular infill.
          if (!miller && !['TYD', 'MMH', 'WDS', 'SYM', 'HJP'].includes(code)) {
            decor.pediment(back + 0.56, upper + 3.535, u, 1.442, 0.607)
            if (code === 'LEE') decor.shield(back + 0.648, upper + 3.716, 0.266, 0x574e45)
          }
        }
        b.box(m.metal, ivory, back + 0.29, upper + 1.405, u, 0.17, 2.81, 2.08)
        if (u === 0) {
          leaves.trim(b, entry, entry.code, back + 0.485, upper, 0.951, 2.39)
          for (const side of [-1, 1])
            b.front(m.glass, 0xc7d9db, back + 0.39, upper + 2.63, side * 0.48, 0.91, 0.259)
        } else {
          for (const sign of [-1, 1]) {
            b.front(m.glass, 0xbdced3, back + 0.39, upper + 1.814, u + sign * 0.5, 0.736, 1.379)
            for (const h of [1.52, 1.961])
              b.box(m.solid, ivory, back + 0.412, upper + h, u + sign * 0.5, 0.036, 0.036, 0.749)
            b.box(m.solid, ivory, back + 0.412, upper + 1.814, u + sign * 0.5, 0.036, 1.379, 0.036)
            b.box(m.stone, trim, back + 0.396, upper + 0.623, u + sign * 0.5, 0.071, 0.712, 0.741)
            const handle = u + sign * 0.1
            for (const y of [1.01, 1.33])
              b.box(m.metal, 0x866c42, back + 0.453, upper + y, handle, 0.136, 0.034, 0.042)
            b.rod(
              m.metal,
              0xcdab67,
              [back + 0.516, upper + 0.976, handle],
              [back + 0.516, upper + 1.364, handle],
              0.022,
              8,
            )
            b.box(m.metal, 0x776349, back + 0.382, upper + 0.201, u + sign * 0.502, 0.018, 0.236, 0.89)
            b.box(m.metal, 0x576260, back + 0.389, upper + 0.437, u + sign * 0.502, 0.021, 0.05, 0.91)
          }
          b.box(m.metal, 0x384345, back + 0.396, upper + 1.388, u, 0.029, 2.716, 0.027)
        }
        b.box(m.stone, ivory, back + 0.443, upper + 0.017, u, 0.195, 0.034, 2.12)
      }
      const window = (u: number, v: number, scale = 1, maxWidth = 1.39) => {
        const w = Math.min(maxWidth, (pitches() - 0.34) * 0.862),
          h = 2.12 * scale
        b.box(m.solid, trim, back + 0.147, v, u, 0.211, h + 0.15, w + 0.145)
        b.front(m.glass, 0xd8e9e8, back + 0.28, v, u, w, h)
        for (let i = -2; i <= 2; i++)
          b.box(m.solid, ivory, back + 0.302, v + (h * i) / 6, u, 0.05, i === 0 ? 0.057 : 0.028, w + 0.01)
        for (let i = -1; i <= 1; i++) b.box(m.solid, ivory, back + 0.299, v, u + (i * w) / 4, 0.059, h, 0.027)
        b.box(m.stone, ivory, back + 0.22, v - h * 0.5 - 0.122, u, 0.39, 0.131, w + 0.26)
      }
      function pitches() {
        return (w - 1.64) / (columns - 1)
      }
      const court = code === 'TYD'
      const plinth = arcade ? upper + 3.805 : court ? upper + 3.422 : upper
      const high = top - upper > 9.56 && ['SYM', 'SKN', 'TYD'].includes(code)
      const windowCenters = Array.from({ length: columns - 1 }, (_, j) => (shaft(j) + shaft(j + 1)) / 2)
      const mid = (columns - 2) / 2
      for (let j = 0; j < columns - 1; j++) {
        if (court) continue
        if (code === 'SYM' && (j === 0 || j === columns - 2)) continue
        const u = windowCenters[j]
        if (j === mid || (miller && Math.abs(j - mid) === 1)) door(u)
        else if (!arcade || Math.abs(j - mid) === 1) window(u, upper + 1.744, 0.926)
        if (!arcade && high) window(u, (upper + top) * 0.5 + 0.317)
        if (!miller || Math.abs(j - mid) > 1) window(u, top - 1.774, high ? 0.94 : 0.98)
        else window(u, top - 1.352, 0.693)
        if (arcade) window(u, plinth + 1.553)
      }
      if (court) {
        // North court of Tydings. The visitor enters at the arched
        // ground storey, underneath the raised four-column balcony.
        door(0)
        for (const sign of [-1, 1]) {
          const q = (span + 1.428) * 0.5
          for (let row = 0; row < 7; row++) {
            b.box(
              m.stone,
              row % 2 ? 0xdfd3c0 : 0xd9cbb7,
              front - 0.56,
              upper + (row + 0.5) * 0.367,
              q * sign,
              2.286,
              0.362,
              span - 1.422,
            )
          }
          b.box(m.stone, sandstone, front - 0.56, upper + 2.863, q * sign, 2.289, 0.602, span - 1.42)
          b.box(m.metal, lead, front + 0.628, upper + 2.264, sign * 2.218, 0.208, 0.115, 0.369)
          b.box(m.lamp, ivory, front + 0.709, upper + 2.043, sign * 2.218, 0.212, 0.339, 0.201)
          b.box(m.metal, lead, front + 0.695, upper + 1.84, sign * 2.218, 0.252, 0.061, 0.286)
        }
        for (let j = 0; j < 19; j++) {
          const a = -1.429 + (j * 2.858) / 19,
            d = a + 2.858 / 19
          const h = (u: number) => upper + 2.471 + 0.43 * (1 - (u * u) / 2.045)
          const edge = front + 0.588
          b.face(m.stone, j === 9 ? ivory : trim, [
            [edge, h(d), d],
            [edge, h(a), a],
            [edge, plinth - 0.183, a],
            [edge, plinth - 0.183, d],
          ])
          b.face(m.stone, sandstone, [
            [edge, h(a), a],
            [front - 1.602, h(a), a],
            [front - 1.602, h(d), d],
            [edge, h(d), d],
          ])
        }
        b.box(m.stone, trim, front - 0.548, plinth - 0.132, 0, 2.412, 0.261, w + 0.183)
        decor.balcony(front + 0.578, plinth, span - 0.062)
        b.box(m.stone, ivory, back + 0.16, plinth + 2.332, 0, 0.206, 4.686, 3.233)
        for (const side of [-1, 1]) {
          b.box(m.solid, 0xe9e8df, back + 0.304, plinth + 0.77, side * 0.643, 0.14, 1.525, 1.244)
          b.box(m.stone, sandstone, back + 0.405, plinth + 0.866, side * 0.643, 0.089, 0.906, 0.919)
        }
        decor.disk(back + 0.411, plinth + 1.556, 0, 0.697, true)
        // The three lights share a bay. Allow for the 26 cm projection
        // of each sill so no two glass masks or stone faces coincide.
        const pitch = 1.175
        for (const side of [-1, 0, 1]) window(side * pitch, plinth + 3.448, 0.719, pitch - 0.27)
        for (const h of [2.521, 4.378])
          b.box(m.stone, ivory, back + 0.307, plinth + h, 0, 0.182, 0.175, 3.655)
        window(0, top - 0.991, 0.727)
      }
      if (code === 'HJP') {
        // The top row continues across the roof of the low flat portico.
        for (const u of [-3.363, -1.12, 1.12, 3.363]) window(u, 25.68, 0.924)
        b.box(m.stone, sandstone, 0.162, 23.509, 0, 0.251, 0.219, w + 7.24)
      }
      if (code === 'TLF') {
        b.box(m.brick, 0xe7d4c4, back - 0.206, eave + 1.464, 0, 0.423, 3.021, w, 3.451)
        for (const v of [-5.159, -2.58, 0, 2.58, 5.159]) window(v, eave + 1.522, 0.614)
        b.box(m.solid, ivory, back + 0.079, eave + 2.712, 0, 0.664, 0.628, w + 0.703)
        b.box(m.solid, trim, back + 0.15, eave + 3.071, 0, 0.732, 0.144, w + 0.915)
      }
      if (miller) {
        for (const u of [-2.67, 0, 2.67]) {
          b.box(m.stone, 0xd0c3ab, back + 0.195, upper + 4.737, u, 0.181, 1.213, 2.27)
          b.box(m.stone, 0xe5dcce, back + 0.288, upper + 4.737, u, 0.081, 0.953, 2.037)
        }
      }
      if (arcade) {
        // Three segmental arches with continuous voussoirs and an iron
        // balcony. Only the central opening is a public through-door.
        const spring = upper + 2.689
        for (let j = 0; j < columns; j++) {
          const u = shaft(j)
          for (let k = 0; k < 8; k++) {
            const h = (spring - upper) / 8
            b.box(
              m.stone,
              k % 2 ? 0xe3d7c4 : 0xe9decb,
              front,
              upper + h * (k + 0.5),
              u,
              1.019,
              h - 0.004,
              1.071,
            )
          }
          b.box(m.stone, ivory, front, spring - 0.068, u, 1.123, 0.162, 1.19)
          b.box(m.stone, trim, front, plinth - 0.777, u, 1.023, 0.719, 1.073)
          if (j === 1 || j === 2) {
            b.box(m.metal, lead, front + 0.642, upper + 2.793, u, 0.301, 0.093, 0.262)
            b.box(m.lamp, ivory, front + 0.714, upper + 2.554, u, 0.192, 0.341, 0.16)
            b.box(m.metal, lead, front + 0.709, upper + 2.345, u, 0.228, 0.061, 0.211)
          }
          if (j === columns - 1) continue
          const middle = windowCenters[j]
          if (j === 1) {
            b.box(m.solid, ivory, back + 0.236, plinth + 1.579, 0, 0.167, 2.718, 2.553)
            decor.transom(back + 0.342, plinth + 2.475, 0, 2.241, 0.622)
            for (const sign of [-1, 1]) {
              b.front(m.glass, 0xe4e6e4, back + 0.352, plinth + 1.347, sign * 0.498, 0.909, 1.401)
              for (const h of [1.061, 1.577])
                b.box(m.solid, ivory, back + 0.388, plinth + h, sign * 0.498, 0.047, 0.029, 0.91)
            }
          }
          b.box(m.lamp, ivory, front - 0.832, upper + 2.824, middle, 0.188, 0.32, 0.181)
          b.box(m.metal, lead, front - 0.832, upper + 3.018, middle, 0.271, 0.074, 0.246)
          b.box(m.metal, lead, front - 0.832, upper + 2.631, middle, 0.224, 0.048, 0.219)
          const r = (shaft(j + 1) - u) / 2 - 0.53
          for (let k = 0; k < 13; k++) {
            const l = ((2 * k) / 13 - 1) * r,
              t = ((2 * (k + 1)) / 13 - 1) * r
            const h = (v: number) => spring + 0.383 * (1 - (v * v) / (r * r))
            const edge = front + (k === 6 ? 0.571 : 0.514)
            const a: Point = [edge, h(l), middle + l],
              c: Point = [edge, h(t), middle + t]
            b.face(m.stone, k === 6 ? ivory : k % 2 ? trim : 0xded4c6, [
              c,
              a,
              [edge, plinth - 0.25, middle + l],
              [edge, plinth - 0.25, middle + t],
            ])
            b.face(m.stone, sandstone, [
              [front - 0.509, h(l), middle + l],
              a,
              c,
              [front - 0.509, h(t), middle + t],
            ])
          }
          b.box(m.stone, trim, front, plinth - 0.489, middle, 1, 0.435, 2 * r + 0.065)
        }
        b.box(m.stone, trim, front, plinth - 0.309, 0, 1.07, 0.31, w)
        b.box(m.solid, ivory, front, plinth - 0.09, 0, 1.336, 0.189, w + 0.267)
        decor.balcony(front + 0.07, plinth, span - 0.739)
      }
      for (let j = 0; j < columns; j++) {
        const u = shaft(j),
          r = columnRadius
        if (style === 'brick') {
          b.box(m.brick, 0xe8d9cf, front, (top + plinth) / 2, u, r * 1.92, top - plinth, r * 1.92, 3.45)
          for (const y of [plinth + 0.354, top - 0.436])
            b.box(m.stone, ivory, front, y, u, 2.425 * r, 0.354, 2.425 * r)
        } else {
          const column = new THREE.LatheGeometry(
            [
              [1.32, plinth + 0.11],
              [1.32, plinth + 0.25],
              [1.14, plinth + 0.29],
              [1.12, plinth + 0.35],
              [1, plinth + 0.43],
              [0.84, top - 0.59],
              [0.96, top - 0.55],
              [0.91, top - 0.48],
              [1.15, top - 0.26],
              [1.28, top - 0.19],
              [1.28, top - 0.14],
            ].map(([scale, h]) => new THREE.Vector2(scale * r, h)),
            18,
          )
          const columnLight = columnFinish(column, r, u * 0.617)
          b.geometry(m.solid, pale, column.translate(front, 0, u), columnLight)
          if (['KEY', 'SYM', 'SKN', 'ESJ', 'HJP', 'MMH', 'TYD'].includes(code)) {
            for (const sign of [-1, 1]) {
              const v = u + sign * r * 0.923
              b.rod(
                m.stone,
                pale,
                [front + 0.632 * r, top - 0.356, v],
                [front + 1.027 * r, top - 0.356, v],
                0.345 * r,
                10,
              )
              b.rod(
                m.stone,
                sandstone,
                [front + 1.032 * r, top - 0.356, v],
                [front + 1.064 * r, top - 0.356, v],
                0.186 * r,
                9,
              )
            }
          }
        }
        b.box(m.stone, trim, front, plinth + 0.08, u, 2.84 * r, 0.16, 2.84 * r)
        b.box(m.solid, ivory, front, top - 0.1, u, 2.83 * r, 0.22, 2.83 * r)
        if (miller || code === 'TYD' || code === 'KEY') {
          for (let k = 0; k < 16; k++) {
            const a = (k * Math.PI) / 8
            b.rod(
              m.solid,
              trim,
              [front + r * Math.cos(a), plinth + 0.5, u + r * Math.sin(a)],
              [front + r * 0.84 * Math.cos(a), top - 0.6, u + r * 0.84 * Math.sin(a)],
              0.023,
              5,
            )
          }
        }
      }
      for (const k of [-1, 0, 1]) {
        const x = back + d * 0.57,
          u = k * w * 0.321
        b.box(m.metal, lead, x, top - 0.105, u, 0.572, 0.133, 0.572)
        b.box(m.lamp, ivory, x, top - 0.169, u, 0.481, 0.041, 0.481)
      }
      // Roof fascia, cornice and a triangular tympanum. County side wings stay in place.
      for (const [y, h, ext, color] of [
        [top, 0.11, 0.3, trim],
        [top + 0.44, 0.77, 0.27, ivory],
        [eave - 0.14, 0.21, 0.51, trim],
        [eave, 0.12, 0.65, ivory],
      ]) {
        b.box(m.solid, color, apron - d / 2, y, 0, d + ext * 2, h, w + ext)
      }
      const relief = apron + 0.32
      const peak = ridge - eave
      if (code === 'SYM' || code === 'SKN') {
        for (let j = 0; j < columns; j++)
          for (let k = -2; k <= 2; k++) {
            const ang = k * 0.591,
              r = columnRadius
            const dx = r * Math.cos(ang),
              dz = r * Math.sin(ang)
            const point = (scale: number, y: number): Point => [
              front + dx * scale,
              top - y,
              shaft(j) + dz * scale,
            ]
            b.rod(m.stone, trim, point(0.908, 0.657), point(1.121, 0.428), 0.046, 5)
            b.rod(m.stone, ivory, point(1.121, 0.428), point(1.157, 0.32), 0.065, 5)
          }
      }
      if (style === 'flat') {
        b.box(m.stone, trim, apron - d / 2, eave + 0.317, 0, d + 0.427, 0.519, w + 0.073)
        b.box(m.solid, ivory, apron - d / 2, eave + 0.628, 0, d + 0.657, 0.141, w + 0.317)
        b.box(m.slate, 0xc2cad2, apron - d / 2, eave + 0.734, 0, d + 0.235, 0.083, w - 0.125)
      } else {
        b.face(m.stone, i === 2 ? 0xd9cbb7 : ivory, [
          [relief, eave, span],
          [relief, eave, -span],
          [relief, ridge, 0],
        ])
        for (const sign of [-1, 1]) {
          const slope = Math.atan2(sign * peak, span)
          const len = Math.hypot(span, peak)
          for (const [depth, fascia, h, style, color] of [
            [d + 0.64, apron - d / 2, 0.19, m.slate, 0xf0f3fb],
            [0.27, apron + 0.43, 0.36, m.solid, ivory],
          ] as const) {
            const g = new THREE.BoxGeometry(depth, h, len + 0.23)
            b.geometry(style, color, g.rotateX(slope).translate(fascia, eave + peak / 2, sign * span * 0.5))
          }
        }
      }
      for (let u = -span + 0.11; u < span; u += 0.34)
        b.box(m.solid, ivory, apron + 0.45, eave - 0.287, u, 0.21, 0.139, 0.117)
      if (style !== 'flat') decor.ornament(relief, eave, peak)
      if (code === 'WDS' || code === 'TYD') {
        for (const s of [-1, 1])
          b.geometry(
            m.stone,
            trim,
            new THREE.TorusGeometry(0.135, 0.025, 5, 16)
              .rotateY(Math.PI / 2)
              .translate(apron + 0.295, eave - 0.516, s * span * 0.842),
          )
      }
    }
    const thickness = Math.max(upper - base + 0.28, 1.84)
    b.box(m.paving, sandstone, back + d / 2 - 0.005, upper - thickness / 2, 0, d + 0.89, thickness, w)
    const level = apron + 0.44 + 0.37 * splitAt,
      flat = upper - rise * splitAt
    if (landing) {
      // This landing is level with the final tread of the upper flight.
      // Recess its top between that projecting nosing and the coping.
      const material = code === 'KEY' ? m.paving : m.brick,
        color = code === 'KEY' ? trim : 0xf5ded6,
        repeat = code === 'KEY' ? 2 : 3.456
      const [, drop, lip] = nosings.porch
      b.box(
        material,
        color,
        level + landing / 2,
        flat - (1.56 + drop) / 2,
        0,
        landing,
        1.56 - drop,
        w,
        repeat,
      )
      const exposed = landing - lip - 0.152
      b.box(material, color, level + lip + exposed / 2, flat - drop / 2, 0, exposed, drop, w, repeat)
      b.box(m.stone, ivory, level + landing - 0.076, flat - 0.042, 0, 0.152, 0.09, w + 0.044)
      for (const sign of [-1, 1]) {
        const u = (span - 0.269) * sign
        b.box(m.brick, 0xead2bf, level + landing * 0.5, flat - 0.302, u, landing + 0.067, 1.27, 0.413, 3.45)
        b.box(m.stone, trim, level + landing * 0.5, flat + 0.36, u, landing + 0.119, 0.117, 0.466)
      }
    }
    for (let j = 0; j < count; j++) {
      const center = apron + 0.44 + (j + 0.5) * 0.37 + (j >= splitAt ? landing : 0)
      if (radiusOffset) {
        const y = upper - (j + 1) * rise
        const rounded = (px: number) => radiusOffset * (1 - (px / span) ** 2)
        for (let k = 0; k < 28; k++) {
          const left = (k / 28 - 0.5) * w,
            right = left + w / 28
          const x = center + 0.184 + rounded(left),
            q = center + 0.184 + rounded(right)
          const mid = (left + right) / 2
          b.box(m.stone, trim, center - 0.2, y - 0.56, mid, 0.08, 1.119, w / 28)
          b.face(m.stone, trim, [
            [x, y, left],
            [center - 0.17, y, left],
            [center - 0.17, y, right],
            [q, y, right],
          ])
          b.face(m.stone, trim, [
            [x, y, left],
            [q, y, right],
            [q, y - 1.12, right],
            [x, y - 1.12, left],
          ])
          b.rod(m.solid, ivory, [x, y, left], [q, y, right], 0.022, 5)
        }
      } else {
        exteriorStep(
          b,
          'porch',
          [center, upper - (j + 1) * rise, 0],
          0.37,
          w,
          thickness,
          [m.stone, trim],
          [m.solid, ivory],
        )
      }
    }
    const cheeks = count >= 7 && !radiusOffset
    const rails = [-span + (cheeks ? 0.399 : 0.23), span - (cheeks ? 0.399 : 0.23)]
    const segments = landing
      ? [
          [apron + 0.44, level, upper, flat],
          [level, level + landing, flat, flat],
          [level + landing, stepEnd, flat, base],
        ]
      : [[apron + 0.44, stepEnd, upper, base]]
    for (const [x0, x1, y0, y1] of segments) {
      if (!cheeks || y0 === y1) continue
      const dx = x1 - x0,
        dy = y0 - y1,
        n = Math.ceil(dx / 0.372)
      for (const sign of [-1, 1]) {
        const u = sign * (span - 0.187)
        b.geometry(
          m.stone,
          0xe0d4bd,
          new THREE.BoxGeometry(Math.hypot(dx, dy) + 0.255, 0.334, 0.446)
            .rotateZ(-Math.atan2(dy, dx))
            .translate((x0 + x1) / 2, (y0 + y1) / 2 + 0.074, u),
        )
        for (let i = 0; i <= n; i++)
          b.box(
            m.stone,
            0xcbbca8,
            x0 + (i * dx) / n,
            y0 - (dy * i) / n - thickness * 0.5 - 0.01,
            u,
            0.373,
            thickness,
            0.349,
          )
      }
    }
    if (miller || code === 'JMZ') rails.push(-2.58, 2.58)
    if (code === 'CHC') rails.push(-1.68, 1.68)
    if (count > 0)
      for (const u of rails) {
        for (const [x0, x1, y0, y1] of segments) {
          b.rod(m.metal, lead, [x0, y0 + 0.89, u], [x1, y1 + 0.89, u], 0.038)
          const n = Math.ceil((x1 - x0) / 1.99)
          for (let j = 0; j < n; j++) {
            const px = x0 + ((x1 - x0) * j) / n,
              py = y0 + ((y1 - y0) * j) / n
            b.rod(m.metal, lead, [px, py - 0.21, u], [px, py + 0.89, u], 0.033)
          }
        }
        b.rod(m.metal, lead, [stepEnd, base - 0.21, u], [stepEnd, base + 0.89, u], 0.033)
      }
    for (const sign of [-1, 1]) {
      const side = sign * (span - 0.12)
      b.rod(m.metal, lead, [back + 0.32, upper + 0.88, side], [apron + 0.42, upper + 0.88, side], 0.032)
      for (const px of [back + 0.33, apron + 0.41])
        b.rod(m.metal, lead, [px, upper, side], [px, upper + 0.88, side], 0.032)
      b.box(m.metal, lead, back + 0.36, upper + 2.51, sign * (span - 0.38), 0.33, 0.94, 0.38)
      b.box(m.lamp, ivory, back + 0.39, upper + 2.5, sign * (span - 0.38), 0.34, 0.61, 0.28)
    }
    city.append(b, x, 0, z, angle)
    return {
      ...section,
      code,
      eave,
      shaft,
      columns,
      columnRadius,
      rails,
    }
  })
  // Only photographed friezes, never a building's directory label.
  // See docs/exterior-signs.md for the source views.
  const friezes = new Set([
    'ADM',
    'KEY',
    'WDS',
    'SYM',
    'HJP',
    'JMZ',
    'CHC',
    'MMH',
    'ESJ',
    'TYD',
    'MIT',
    'LEE',
    'TLF',
    'SKN',
  ])
  const inscribed = (p: Facade) => !p.floor && p.name.length > 0 && friezes.has(p.code)
  const letters = m.textured(
    pattern(2048, 128 * fronts.length, (ctx) => {
      ctx.font = '78px Georgia,serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      fronts.forEach((p, i) => {
        if (!inscribed(p)) return
        const text = p.name
        const gap = Math.min(23, (1900 - ctx.measureText(text).width) / text.length)
        let x = 1024 - (ctx.measureText(text).width + gap * (text.length - 1)) / 2
        for (const ch of text) {
          const w = ctx.measureText(ch).width
          ctx.fillStyle = '#eee6ce'
          ctx.fillText(ch, x + w / 2 + 1.7, i * 128 + 70)
          ctx.fillStyle = '#4b473f'
          ctx.fillText(ch, x + w / 2, i * 128 + 68)
          x += w + gap
        }
      })
    }),
  )
  // Preserve average stroke coverage as the inscription drops below a
  // pixel. A small depth bias keeps the engraved mask on the frieze.
  letters.transparent = true
  letters.depthWrite = false
  letters.polygonOffset = true
  letters.polygonOffsetUnits = -1
  fronts.forEach((p, i) => {
    if (!inscribed(p)) return
    const { x, z, width, angle } = p
    const { eave } = sections[i]
    // Roughly 17–23 cm capitals, with a smaller setting on long names.
    const halfHeight = p.name.length > 29 ? 0.269 : 0.287
    const b = new Masonry()
    const r = Math.min(0.436 * width, halfHeight * 18.77),
      y = eave - 0.527,
      f = sections[i].apron + 0.279
    const top = 1 - (i + 0.015) / fronts.length,
      bottom = top - 0.97 / fronts.length
    b.face(
      letters,
      ivory,
      [
        [f, y - halfHeight, r],
        [f, y - halfHeight, -r],
        [f, y + halfHeight, -r],
        [f, y + halfHeight, r],
      ],
      [
        [0, bottom],
        [1, bottom],
        [1, top],
        [0, top],
      ],
    )
    city.append(b, x, 0, z, angle)
  })
  function sample(x: number, z: number, r?: number) {
    for (const p of sections) {
      if (Math.abs(x - p.x) > 10 || Math.abs(z - p.z) > 10) continue
      const u = (x - p.x) * p.c - (z - p.z) * p.s,
        v = (x - p.x) * p.s + (z - p.z) * p.c
      const outer = toe(p, v)
      if (u < p.back - 1 || u > outer + (r || 0) || Math.abs(v) > p.span + (r || 0)) continue
      if (r === undefined && !p.count) return p.upper
      if (r === undefined && p.landing) {
        const distance = u - p.apron - 0.44 + 0.185
        const run = distance - THREE.MathUtils.clamp(distance - p.splitAt * 0.37, 0, p.landing)
        return p.upper - p.rise * THREE.MathUtils.clamp(run / 0.37, 0, p.count)
      }
      if (r === undefined)
        return THREE.MathUtils.lerp(
          p.upper,
          p.base,
          THREE.MathUtils.clamp((u - p.apron - 0.44 + 0.185) / (outer - p.apron - 0.44), 0, 1),
        )
      if (p.code === 'TYD' && u < p.front + 0.61 + r && Math.abs(v) > 1.42 - r) return true
      if (u < p.back + 0.38 + r) return true
      if (u <= p.apron + 0.44 + r && Math.abs(v) > p.span - 0.16 - r) return true
      if (u > p.apron + 0.44 - r && Math.abs(v) > p.span - 0.16 - r) return true
      if (u > p.apron + 0.44 - r && p.rails.some((rail) => Math.abs(v - rail) < r + 0.04)) return true
      if (Math.abs(u - p.front) > 1.5 * p.columnRadius + r) continue
      for (let j = 0; j < p.columns; j++)
        if (Math.abs(v - p.shaft(j)) < 1.42 * p.columnRadius + r) return true
    }
  }
  return {
    blocked: (x: number, z: number, r: number) => sample(x, z, r) === true,
    surface: (x: number, z: number) => sample(x, z) as number | undefined,
  }
}
