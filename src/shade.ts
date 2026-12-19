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
  let winter = -1,
    leafOut = -1
  function project() {
    if (
      weather.sun.distanceToSquared(sun) < 0.00033 &&
      winter === weather.winter &&
      leafOut === weather.spring
    )
      return
    sun.copy(weather.sun)
    winter = weather.winter
    leafOut = weather.spring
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
      const stretch = 1 + Math.hypot(dx, dz) * 0.38
      for (const t of trees) {
        const x = t.x + dx * 10.4 * t.height,
          z = t.z + dz * 10.4 * t.height
        ctx.save()
        ctx.translate(x, z)
        ctx.rotate(angle)
        ctx.scale(stretch * t.scale, t.scale)
        ctx.fillStyle = winter ? '#282828' : leafOut ? '#818181' : '#999'
        ctx.beginPath()
        for (let i = 0; i < 36; i++) {
          const a = (Math.PI * i) / 18
          // Anchor outline variation to the tree instead of the moving
          // shadow center so lighting updates never reshape each crown.
          const r =
            8.14 +
            Math.cos(a * 5 + t.x) * 1.27 +
            0.86 * Math.sin(a * 11 + t.z) +
            0.74 * Math.cos(a * 2 + t.x)
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
        }
        ctx.closePath()
        ctx.fill()
        // Overlapping lobes and a lighter broken edge remain readable
        // beyond the dynamic shadow frustum.
        ctx.fillStyle = winter ? '#1e1e1e' : leafOut ? '#505050' : '#696969'
        ctx.beginPath()
        for (let j = 0; j < 11; j++) {
          const phi = j * 2.3999 + t.z
          const cx = 7.6 * Math.sin(phi),
            cy = 7.32 * Math.cos(phi),
            r = 1.73 + 0.74 * Math.sin(3 * phi + t.x)
          ctx.moveTo(cx + r, cy)
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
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
