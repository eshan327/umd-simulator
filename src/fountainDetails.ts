import * as THREE from 'three'
import { edges, endCap, freeboard, half, levels, stone, wet } from './basinGrade'

// ODK's public stone index ends at 2022–23. The 1997–98 and 1999–2000
// panels don't share a boundary. Individual names are not reproduced.
const years = [
  1927, 1932, 1939, 1946, 1953, 1957, 1961, 1963, 1966, 1968, 1970, 1974, 1978, 1980, 1981, 1983, 1984, 1986,
  1987, 1988, 1989, 1990, 1991, 1992, 1993, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2005, 2006,
  2008, 2009, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023,
]
export function rimPanels(ctx: CanvasRenderingContext2D, random: () => number) {
  // Use the lower half of the same imprint atlas as the two end seals.
  // Only the two years and the stonecutters' separator marks are literal.
  const panels: THREE.BufferGeometry[] = []
  for (let j = 0; j < 49; j++) {
    const source = j >= 28 ? j + 1 : j
    const ox = (j % 7) * 292,
      oy = 1024 + Math.floor(j / 7) * 146
    ctx.save()
    ctx.translate(ox + 146, oy + 73)
    ctx.scale(1, 1.42)
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 11px Georgia, serif'
    for (const shift of [0.8, 0]) {
      ctx.fillStyle = shift ? 'rgba(255,246,226,.62)' : 'rgba(43,36,34,.81)'
      for (const sign of [-1, 1]) {
        ctx.textAlign = sign < 0 ? 'left' : 'right'
        ctx.fillText(String(years[source + (sign > 0 ? 1 : 0)]), sign * 128 + shift, 34 + shift)
      }
    }
    // At standing distance a row of fine incisions mostly reads as
    // discontinuous shallow cuts, separated by small stars.
    for (let i = 0; i < 9; i++) {
      const y = i * 7.31 - 36
      const start = -125 + random() * 6
      let x = start
      while (x < 107) {
        const length = Math.min(124 - x, 19 + random() * 29)
        const end = x + length
        while (x < end - 2) {
          const top = y + random() * 0.49
          const w = 0.4 + random() * 0.72
          ctx.fillStyle = 'rgba(250,245,235,.31)'
          ctx.fillRect(x + 0.56, top + 0.66, w, 3.36)
          ctx.fillStyle = 'rgba(41,37,34,.35)'
          ctx.fillRect(x, top, w, 3.36)
          ctx.fillRect(x, top + random() * 2.6, 1.85, 0.7)
          x += random() < 0.13 ? 3.86 : 1.66 + random() * 0.66
        }
        if (x < 115) {
          ctx.font = '7px Georgia, serif'
          ctx.fillStyle = 'rgba(49,42,39,.66)'
          ctx.fillText('*', x + 5, y + 2.7)
        }
        x += 8
      }
    }
    ctx.restore()
    // Follow the actual capstone widths and orient each panel toward
    // the path on its own bank. This order is an estimate.
    // The two memorial plates occupy the last south stone.
    const side = j < 24 ? 1 : -1
    const k = side === 1 ? j : 48 - j
    const pool = Math.floor(k / 5)
    const start = edges[pool] + (pool === 0 ? endCap : 0.225)
    const length = edges[pool + 1] - (pool === 4 ? endCap : 0.775) - start
    const step = length / Math.round(length / 1.44)
    const x = start + step * (0.5 + 2 * (k % 5))
    const g = new THREE.PlaneGeometry(step - 0.08, stone - 0.038)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (ox + uv.getX(i) * 292) / 2048, 1 - (oy + (1 - uv.getY(i)) * 146) / 2048)
    g.rotateX(-Math.PI / 2).rotateY(side === 1 ? 0 : Math.PI)
    g.translate(x, levels[pool] + freeboard + 0.001, side * (half - stone / 2))
    panels.push(g)
  }
  return panels
}

// Sparse willow-oak leaves caught in the slower currents at the edge.
// Each folded blade has its own drift phase, midrib and dark wet underside.
// A single small batch moves entirely in the vertex shader.
export function floatingLeaves(random: () => number, time: { value: number }) {
  const geometry = new THREE.BufferGeometry()
  const positions: number[] = [],
    colors: number[] = [],
    phases: number[] = [],
    indices: number[] = []
  const palette = [0xb38132, 0x977237, 0xc78a39, 0x825336, 0x773c23, 0xae663d]
  for (let pool = 0; pool < 5; pool++) {
    const start = edges[pool] + 1.8
    const length = edges[pool + 1] - start - 1.4
    const count = 5 + Math.floor(random() * 6)
    for (let i = 0; i < count; i++) {
      const phase = random() * Math.PI * 2
      const x = start + length * random(),
        y = levels[pool] + 0.005
      const z = (random() > 0.32 ? 1 : -1) * (wet - 0.116 - 1.92 * random() ** 3)
      const size = 0.061 + 0.075 * random()
      const a = Math.cos(phase) * size,
        b = Math.sin(phase) * size
      const tint = new THREE.Color(palette[Math.floor(random() * palette.length)])
      const base = positions.length / 3
      for (let k = 0; k <= 5; k++) {
        const u = k / 5 - 0.5,
          width = 0.008 + 0.142 * Math.sin(Math.PI * (u + 0.5))
        for (const side of [-1, 0, 1]) {
          const v = width * side + 0.024 * u * u
          positions.push(x + a * u + b * v, y + 0.014 * u * u + 0.002 * Math.abs(side), z - b * u + a * v)
          const l = side === 0 ? 1.26 : side > 0 ? 0.84 : 0.56
          colors.push(tint.r * l, tint.g * l, tint.b * l)
          phases.push(phase)
        }
        if (k > 0)
          for (let h = 0; h < 2; h++) {
            const g = base + (k - 1) * 3 + h
            indices.push(g, g + 1, g + 3, g + 3, g + 1, g + 4)
          }
      }
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1))
  geometry.computeVertexNormals()
  const material = new THREE.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time
    shader.vertexShader =
      'uniform float seconds; attribute float phase;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float age=seconds*(.22+.082*sin(phase))+phase*4.;
      transformed.x+=.34*sin(age)+.043*sin(age*2.7);
      transformed.z+=.024*sin(age*1.48+phase);
      transformed.y+=.0013*sin(age*19.+12.*position.x);
    `,
      )
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  mesh.name = 'Autumn leaves · sheltered eddies'
  return mesh
}
