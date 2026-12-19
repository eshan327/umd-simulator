import { depth, width, west, north } from './extension'
import * as T from 'three'
import { weather } from './conditions'
import buildings from '../study/data/buildings.json'
import type { Tree } from './oaks'

// Broad shadows behind the camera's high-resolution shadow map. Rebuild
// the silhouettes only when the direction changes by about one degree.
export function distantShade() {
  const map = document.createElement('canvas')
  map.width = width * 2
  map.height = depth * 2
  const ctx = map.getContext('2d')!
  const texture = new T.CanvasTexture(map)
  let trees: Tree[] = []
  const sun = new T.Vector3()
  let winter = -1
  function project() {
    if (weather.sun.distanceToSquared(sun) < 0.00033 && winter === weather.winter) return
    sun.copy(weather.sun)
    winter = weather.winter
    const dx = -sun.x / Math.max(0.32, sun.y),
      dz = -sun.z / Math.max(0.32, sun.y)
    ctx.setTransform(2, 0, 0, 2, -west * 2, -north * 2)
    ctx.fillStyle = '#000'
    ctx.fillRect(west, north, width, depth)
    if (sun.y > 0) {
      ctx.globalAlpha = T.MathUtils.smoothstep(sun.y, 0.015, 0.23)
      ctx.fillStyle = '#ddd'
      for (const building of buildings) {
        const h = building.heightFt * 0.29
        const ring = building.xy[0]
        ctx.beginPath()
        ring.forEach(([x, n]) => ctx.lineTo(x + dx * h, -n + dz * h))
        ctx.fill()
        for (let i = 1; i < ring.length; i++) {
          const [x, z] = ring[i],
            [a, b] = ring[i - 1]
          ctx.beginPath()
          ctx.moveTo(x, -z)
          ctx.lineTo(a, -b)
          ctx.lineTo(a + h * dx, -b + h * dz)
          ctx.lineTo(x + h * dx, -z + h * dz)
          ctx.fill()
        }
      }
      ctx.globalCompositeOperation = 'lighten'
      const angle = Math.atan2(dz, dx)
      for (const t of trees) {
        const x = t.x + dx * 10.4 * t.height,
          z = t.z + dz * 10.4 * t.height
        ctx.save()
        ctx.translate(x, z)
        ctx.rotate(angle)
        ctx.scale((1 + Math.hypot(dx, dz) * 0.38) * t.scale, t.scale)
        ctx.fillStyle = winter ? '#2a2a2a' : '#999'
        ctx.beginPath()
        for (let i = 0; i < 36; i++) {
          const a = (Math.PI * i) / 18
          const r = 8.6 + Math.cos(a * 5 + x) + 0.65 * Math.sin(a * 15 + z)
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        }
        ctx.fill()
        ctx.restore()
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
    }
    texture.needsUpdate = true
  }
  return {
    texture,
    project,
    canopy: (t: Tree[]) => {
      trees = t
      winter = -1
    },
  }
}
