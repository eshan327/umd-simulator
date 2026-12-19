import { Masonry, pattern } from './archMesh'
import * as T from 'three'
import type { interiorMaterials } from './interiorMaterials'
type Finish = ReturnType<typeof interiorMaterials>

// Global Crossroads. The event photograph shows a wide presentation screen
// surrounded by closely spaced battens. Supply an original luminous globe.
export function crossroads(b: Masonry, m: Finish, x: number, z: number, h: number) {
  const { metal, wood, plain } = m
  const screen = pattern(768, 432, (g, r) => {
    const sky = g.createRadialGradient(330, 220, 25, 380, 208, 395)
    sky.addColorStop(0, '#145096')
    sky.addColorStop(0.52, '#0c3171')
    sky.addColorStop(1, '#152045')
    g.fillStyle = sky
    g.fillRect(0, 0, 768, 432)
    g.fillStyle = '#91cefc93'
    for (let j = 0; j < 1120; j++) g.fillRect(768 * r(), 432 * r(), r() * 2, 1.8)
    g.save()
    g.translate(384, 216)
    g.rotate(-0.4)
    const water = g.createRadialGradient(-81, -75, 31, 0, 0, 169)
    water.addColorStop(0, '#2e81c0')
    water.addColorStop(0.8, '#0d5494')
    water.addColorStop(1, '#5998c5')
    g.fillStyle = water
    g.beginPath()
    g.arc(0, 0, 165, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#86dbdf76'
    g.lineWidth = 0.92
    for (let j = 1; j <= 10; j++) {
      const a = j * 0.151,
        radius = 165 * Math.cos(a)
      g.beginPath()
      g.ellipse(0, 0, radius, 165, 0, 0, Math.PI * 2)
      g.stroke()
      for (const s of [-1, 1]) {
        const mid = s * 165 * Math.sin(a)
        g.beginPath()
        g.moveTo(-radius, mid)
        g.lineTo(radius, mid)
        g.stroke()
      }
    }
    for (let j = 0; j < 18; j++) {
      const u = (r() - 0.5) * 229,
        v = (r() - 0.5) * 213
      g.beginPath()
      g.moveTo(u, v)
      g.quadraticCurveTo(613 * (r() - 0.5), 451 * (r() - 0.5), -v, u)
      g.strokeStyle = j % 3 ? '#dffff7b0' : '#ffac60'
      g.lineWidth = 1.87
      g.stroke()
      g.beginPath()
      g.arc(u, v, 2.7, 0, Math.PI * 2)
      g.fillStyle = '#efde80'
      g.fill()
    }
    g.restore()
  })
  const display = m.screen({
    map: screen,
    material: new T.MeshBasicMaterial({ map: screen, toneMapped: false }),
    update() {},
  })
  const wall = new Masonry()
  wall.box(plain, 0x272427, 0, h / 2, 0, 5.76, h - 0.03, 0.066)
  for (let i = 0; i < 33; i++)
    wall.box(wood, 0xcda374, 0, 0.067 + (i * (h - 0.12)) / 32, 0.049, 5.722, 0.037, 0.041)
  wall.box(metal, 0x202225, 0, 2.057, 0.085, 4.429, 2.536, 0.108)
  wall.face(
    display,
    0xffffff,
    [
      [-2.122, 0.862, 0.146],
      [2.122, 0.862, 0.146],
      [2.122, 3.252, 0.146],
      [-2.122, 3.252, 0.146],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  )
  for (const a of [-1, 1]) {
    wall.box(metal, 0x16181a, a * 2.438, 2.041, 0.148, 0.233, 1.617, 0.174)
    wall.box(m.rug, 0x404144, a * 2.438, 2.041, 0.24, 0.205, 1.56, 0.019)
  }
  b.append(wall, x, 0, z, Math.PI / 2)
}

// Small original maps, specimen charts, correspondence and book bindings.
// A single map per gallery floor covers every open folio and display case.
export function folios(b: Masonry, m: Finish) {
  let atlas: T.Material | undefined
  function paper() {
    return m.surfaceMap(
      pattern(768, 768, (g, r) => {
        for (let j = 0; j < 4; j++) {
          g.save()
          g.translate((j % 2) * 384, Math.floor(j / 2) * 384)
          g.beginPath()
          g.rect(0, 0, 384, 384)
          g.clip()
          g.fillStyle = ['#d6cca5', '#d3c8b6', '#e7dbba', '#e5dfc6'][j]
          g.fillRect(0, 0, 384, 384)
          if (j < 2) {
            for (let k = 0; k < 72; k++) {
              g.beginPath()
              for (let n = 0; n < 100; n++) {
                const y = n * 4,
                  x = 8 * k - 90 + 19 * Math.sin(k * 0.16 + y * 0.0254) + 34 * Math.cos(k * 0.1 - y * 0.018)
                g.lineTo(x, y)
              }
              g.lineWidth = k % 4 ? 0.97 : 1.78
              g.strokeStyle = k % 4 ? '#977b5284' : '#735530ac'
              g.stroke()
            }
            for (let k = 0; k < 4; k++) {
              g.beginPath()
              for (let i = 0; i <= 100; i++)
                g.lineTo(i * 4, 162 + 71 * Math.sin(i * 0.054 + j) + 23 * Math.cos(i * 0.168) + k * 2)
              g.strokeStyle = '#638e9d'
              g.lineWidth = 2.77
              g.stroke()
            }
            for (let i = 0; i <= 10; i++) {
              g.fillStyle = '#654d3861'
              g.fillRect(0, i * 38.4, 384, 0.92)
              g.fillRect(i * 38.4, 0, 0.92, 384)
            }
          } else {
            g.fillStyle = '#97805c'
            g.fillRect(101, 34, 178, 11)
            for (let k = 0; k < 18; k++) {
              g.fillStyle = '#453d30a8'
              let x = 42
              while (x < 315) {
                const w = r() * 36 + 9
                g.fillRect(x, 66 + 13 * k, w, r() * 2 + 2)
                x += w + 5
              }
            }
            g.fillStyle = j === 2 ? '#873f30' : '#344960'
            g.beginPath()
            g.arc(300, 332, 19, 0, 7)
            g.fill()
          }
          g.restore()
        }
      }),
    )
  }
  return function folio(u: number, z: number, y: number, k: number, w: number, d: number) {
    atlas ??= paper()
    const a = (k % 2) * 0.5 + 0.005,
      v = k >= 2 ? 0.005 : 0.505
    b.face(
      atlas,
      0xffffff,
      [
        [u - w / 2, y, z - d / 2],
        [u - w / 2, y, z + d / 2],
        [u + w / 2, y, z + d / 2],
        [u + w / 2, y, z - d / 2],
      ],
      [
        [a, v + 0.49],
        [a, v],
        [a + 0.49, v],
        [a + 0.49, v + 0.49],
      ],
    )
  }
}
