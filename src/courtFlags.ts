import * as T from 'three'
import { pattern } from './archMesh'
import { weather } from './conditions'

// A two-panel atlas drawn locally. Both flags read from the hoist when seen
// from the Mall. The reverse side is the back of the same piece of fabric.
function bunting() {
  const atlas = pattern(1024, 1024, (ctx) => {
    const white = '#fffdfa',
      red = '#ae213a',
      black = '#18171c',
      gold = '#f7b92a'
    ctx.fillStyle = white
    ctx.fillRect(0, 0, 1024, 1024)
    ctx.fillStyle = red
    for (let i = 0; i < 13; i += 2) ctx.fillRect(0, (i * 512) / 13, 1024, 512 / 13)
    ctx.fillStyle = '#223660'
    ctx.fillRect(0, 0, 409.6, (512 * 7) / 13)
    ctx.fillStyle = white
    for (let i = 0; i < 9; i++)
      for (let j = i % 2; j < 11; j += 2) {
        ctx.beginPath()
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5,
            r = k % 2 ? 6.1 : 15.71
          ctx.lineTo(((j + 1) * 409.6) / 12 + r * Math.sin(a), ((i + 1) * 512 * 7) / 130 - r * Math.cos(a))
        }
        ctx.closePath()
        ctx.fill()
      }
    // Maryland Secretary of State, flag protocol 1.02 and 1.03.
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 2; col++) {
        ctx.save()
        ctx.translate(col * 512, 512 + row * 256)
        ctx.scale(512 / 360, 256 / 240)
        if (row === col) {
          const bars = (inverse: boolean) => {
            for (let i = 0; i < 6; i++) {
              ctx.fillStyle = (i % 2 === 0) !== inverse ? gold : black
              ctx.fillRect(60 * i, 0, 60.7, 240)
            }
          }
          bars(false)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(120, 0)
          ctx.lineTo(360, 160)
          ctx.lineTo(360, 240)
          ctx.lineTo(240, 240)
          ctx.lineTo(0, 80)
          ctx.closePath()
          ctx.clip()
          bars(true)
        } else {
          for (let j = 0; j < 2; j++)
            for (let k = 0; k < 2; k++) {
              ctx.save()
              ctx.beginPath()
              ctx.rect(j * 180, k * 120, 180, 120)
              ctx.clip()
              ctx.fillStyle = j === k ? white : red
              ctx.fillRect(0, 0, 360, 240)
              ctx.fillStyle = j === k ? red : white
              ctx.translate(180, 120)
              for (let arm = 0; arm < 4; arm++) {
                const t = arm % 2 ? 87 : 126
                ctx.fillRect(-15, -t, 30, t + 1)
                for (const [dx, dy] of [
                  [-16, 0],
                  [16, 0],
                  [0, -14],
                ]) {
                  ctx.beginPath()
                  ctx.arc(dx, dy - t, 15.8, 0, Math.PI * 2)
                  ctx.fill()
                }
                ctx.rotate(Math.PI / 2)
              }
              ctx.restore()
            }
        }
        ctx.restore()
      }
  })
  atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping
  return atlas
}

export function courtFlags(scene: T.Scene, anchors: { x: number; y: number; z: number }[]) {
  const across = 24,
    rows = 8,
    stride = across + 1
  const geometry = new T.BufferGeometry()
  const uv: number[] = [],
    indices: number[] = []
  for (const [i] of anchors.entries())
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= across; k++) {
        const n = uv.length / 2
        uv.push(k / across, 1 - i / 2 - 0.004 - (j / rows) * 0.492)
        if (k < across && j < rows) indices.push(n, n + stride, n + 1, n + 1, n + stride, n + stride + 1)
      }
  const vertices = new T.Float32BufferAttribute(new Float32Array((uv.length / 2) * 3), 3)
  vertices.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', vertices)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const cloth = new T.Mesh(geometry, new T.MeshLambertMaterial({ map: bunting(), side: T.DoubleSide }))
  cloth.name = 'Miller plaza · flags'
  cloth.receiveShadow = true
  let last = -1
  const flutter = () => {
    const t = performance.now() * 0.001
    if (t - last < 0.029) return
    last = t
    let n = 0
    for (let i = 0; i < anchors.length; i++) {
      const root = anchors[i]
      const width = i === 0 ? 2.286 : 1.829
      const breeze = 0.731 + 0.109 * Math.sin(t * 0.92 + i * 0.4) + weather.rain * 0.072
      const sag = 0.312 * (1 - breeze) + weather.wet * 0.027
      for (let j = 0; j <= rows; j++)
        for (let k = 0; k <= across; k++) {
          const u = k / across,
            v = j / rows
          const phase = u * 9.67 + v * 0.783 - t * 4.42 + i * 0.529
          const ripple = 0.103 * Math.sin(phase) + 0.033 * Math.sin(phase * 1.75 + u * 2.6)
          const length = width * u
          vertices.setXYZ(
            n++,
            root.x + length * (0.136 + ripple),
            root.y - v * 1.198 - length * (sag + 0.197 * u) + length * 0.033 * Math.cos(phase + v),
            root.z + 0.072 + length * (breeze + 0.019 * Math.sin(phase + 2.1)),
          )
        }
    }
    vertices.needsUpdate = true
    geometry.computeVertexNormals()
  }
  flutter()
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius += 1.4
  cloth.onBeforeRender = flutter
  scene.add(cloth)
}
