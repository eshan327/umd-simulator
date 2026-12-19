import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Walker } from './world'

// A single batched frame and a small LED display. The bars stay in world
// space, so looking up clears them and looking down reveals the footboard.
export function scooterModel(scene: T.Scene) {
  const frame = new T.Group()
  scene.add(frame)
  frame.visible = false
  const parts: T.BufferGeometry[] = []
  const rubber = 0x25292d,
    graphite = 0x373f43,
    trim = 0xaab2b5,
    red = 0xc32b22
  function part(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, rz = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.rotateX(rx).rotateZ(rz).translate(x, y, z)
    const c = new T.Color(color)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts.push(g)
  }
  const rod = (
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    length: number,
    angle = Math.PI / 2,
  ) => part(new T.CylinderGeometry(r, r, length, 20), color, x, y, z, 0, angle)
  const box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) =>
    part(new T.BoxGeometry(w, h, d), color, x, y, z, tilt)
  box(graphite, 0, 0.097, -0.15, 0.165, 0.064, 0.91)
  for (let i = -5; i <= 5; i++) box(rubber, i * 0.013, 0.132, -0.13, 0.008, 0.006, 0.77)
  for (const z of [-0.735, 0.386]) {
    rod(rubber, 0, 0.117, z, 0.117, 0.067)
    rod(graphite, 0, 0.117, z, 0.079, 0.071)
    rod(trim, 0, 0.117, z, 0.024, 0.088)
  }
  part(new T.CylinderGeometry(0.026, 0.036, 1.18, 24), graphite, 0, 0.707, -0.72, 0.048)
  box(red, 0, 0.18, -0.6, 0.076, 0.094, 0.29, 0.37)
  rod(red, 0, 1.16, -0.7, 0.032, 0.05, 0)
  rod(graphite, 0, 1.283, -0.693, 0.018, 0.59)
  for (const side of [-1, 1]) {
    rod(rubber, side * 0.23, 1.283, -0.693, 0.026, 0.146)
    for (let i = 0; i < 20; i++) rod(graphite, side * (0.166 + i * 0.0066), 1.283, -0.693, 0.0269, 0.002)
    rod(red, side * 0.156, 1.283, -0.693, 0.026, 0.008)
    rod(trim, side * 0.304, 1.283, -0.693, 0.023, 0.004)
    rod(graphite, side * 0.134, 1.283, -0.693, 0.03, 0.03)
    box(graphite, side * 0.142, 1.272, -0.73, 0.022, 0.017, 0.084)
    rod(graphite, side * 0.2, 1.264, -0.767, 0.008, 0.131, Math.PI / 2 - side * 0.08)
    part(new T.SphereGeometry(0.012, 10, 8), graphite, side * 0.265, 1.258, -0.767)
    const cable = new T.CatmullRomCurve3([
      new T.Vector3(side * 0.12, 1.27, -0.743),
      new T.Vector3(side * 0.143, 1.15, -0.81),
      new T.Vector3(side * 0.081, 0.99, -0.748),
      new T.Vector3(0, 0.985, -0.71),
    ])
    part(new T.TubeGeometry(cable, 16, 0.004, 6), rubber, 0, 0, 0)
  }
  rod(red, 0.14, 1.249, -0.65, 0.013, 0.045)
  const tilt = -0.55
  box(rubber, 0, 1.285, -0.69, 0.109, 0.164, 0.054, tilt)
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.22 }),
  )
  mesh.receiveShadow = true
  frame.add(mesh)
  const display = document.createElement('canvas')
  display.width = 128
  display.height = 192
  const ink = display.getContext('2d')!
  const map = new T.CanvasTexture(display)
  map.colorSpace = T.SRGBColorSpace
  const led = new T.Mesh(
    new T.PlaneGeometry(0.098, 0.15),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  )
  led.rotation.x = tilt
  led.position.set(0, 1.3, -0.665)
  frame.add(led)
  let lastSpeed = -1
  return (rider: Walker, base: number, active: boolean, steer: number, dt: number) => {
    frame.visible = active
    if (!active) return
    frame.position.set(rider.x, base, rider.z)
    const speed = Math.hypot(rider.vx, rider.vz)
    frame.rotation.set(0, rider.yaw, T.MathUtils.damp(frame.rotation.z, -steer * speed * 0.009, 9, dt), 'YXZ')
    const mph = Math.round(speed * 2.23694)
    if (mph === lastSpeed) return
    lastSpeed = mph
    ink.fillStyle = '#101819'
    ink.fillRect(0, 0, 128, 192)
    ink.textAlign = 'center'
    ink.font = '600 82px sans-serif'
    ink.fillStyle = '#e5fff9'
    ink.fillText(String(mph), 64, 99)
    ink.font = '600 24px sans-serif'
    ink.fillText('MPH', 64, 133)
    ink.fillStyle = '#80e2b7'
    for (let i = 0; i < 5; i++) ink.fillRect(23 + i * 17, 155, 13, 8)
    map.needsUpdate = true
  }
}
