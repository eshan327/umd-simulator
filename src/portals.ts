import * as T from 'three'
import { CampusCamera } from './optics'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { floorHeight, liftEdge, stairEdge, type Level, type core } from './transit'
import { elevation } from './world'
import { stampOutline } from './horizon'
import { shellBuilding } from './facades'
import shells from '../study/data/shells.json'
import type { ExteriorDoor } from './exteriorDoors'

import { atDoor, toGround, floorSill, additionalExits } from './doorFrame'
export { atDoor, toGround } from './doorFrame'
export const lobbyRange = 30
// The simplified public rooms do not always reach the back of the surveyed
// building, or account for the drop in grade along a long wing. Recover the
// extent of the host shell, leaving its neighbours and front portico intact.
const extents = new WeakMap<ExteriorDoor, number[]>()
function shellCuts(d: ExteriorDoor) {
  const saved = extents.get(d)
  if (saved) return saved
  const cuts = [0.063, 0, 0, 0]
  for (const { id, xyz } of shells) {
    for (let i = 0; i < xyz.length; i += 3) {
      if (shellBuilding(id, xyz[i + 2]) !== d.code) continue
      const p = atDoor(d, { x: xyz[i], z: xyz[i + 2] })
      cuts[1] = Math.min(cuts[1], p.z - 0.65)
      cuts[2] = Math.min(cuts[2], -p.x - 0.65)
      cuts[3] = Math.min(cuts[3], p.x - 0.65)
    }
  }
  if (d.code === 'SSU')
    for (const [x, z] of stampOutline) {
      const p = atDoor(d, { x, z })
      cuts[1] = Math.min(cuts[1], p.z - 0.65)
      cuts[2] = Math.min(cuts[2], -p.x - 0.65)
      cuts[3] = Math.min(cuts[3], p.x - 0.65)
    }
  extents.set(d, cuts)
  return cuts
}
// Three otherwise scans every vertex and seat transform on the first
// frustum test. Do this once in the same idle slot as the predicted floor.
export function primeLobby(room: Level, door: ExteriorDoor) {
  shellCuts(door)
  room.scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || !mesh.frustumCulled) return
    const bounds = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
    if (!bounds.boundingSphere) bounds.computeBoundingSphere()
  })
}
export function floorDatum(r: Level, d: ExteriorDoor) {
  return d.y + floorHeight(r.building, r.floor) - floorHeight(r.building, d.floor)
}
export function toCampus(out: T.PerspectiveCamera, c: T.PerspectiveCamera, r: Level, d: ExteriorDoor) {
  out.copy(c)
  const pos = toGround(d, c.position.x - r.originX, c.position.z - r.originZ)
  // The outdoor pass must never see the underside of the triangulated
  // terrain. A sunken floor looks over the lip of a light well. Retain the
  // exact eye height at usable thresholds, including the swing of each door.
  let base = floorDatum(r, d)
  const grade = elevation(pos.x, pos.z)
  let proximity =
    r.floor === d.floor
      ? T.MathUtils.smoothstep(Math.hypot(c.position.x, c.position.z - r.bridge), 1.5, 4.5)
      : 1
  // The surveyed hill meets the two concourses at different grades.
  // Approach the actual sill smoothly, independent of the last door used.
  for (const o of additionalExits(r.building.code, r.floor)) {
    const range = Math.hypot(c.position.x - o.x, c.position.z - o.z)
    if (range >= 14) continue
    base = T.MathUtils.lerp(o.grade, base, T.MathUtils.smoothstep(range, 2, 14))
    proximity = Math.min(proximity, T.MathUtils.smoothstep(range, 1.5, 4.5))
  }
  const eye = base + c.position.y
  const clear = Math.max(grade + 0.48, Math.max(grade - 0.88, base) + c.position.y)
  out.position.set(pos.x, T.MathUtils.lerp(eye, clear, proximity), pos.z)
  out.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), d.yaw))
  out.updateMatrixWorld()
}
// Stencil apertures are tested against the existing depth buffer. This keeps the
// scene behind jambs and the actual leaves during the swing.
export function portals(renderer: T.WebGLRenderer, buildings: T.Object3D[]) {
  // Keep the same shaders on either side of the threshold. Restrict clipping
  // to the architecture so the terrain and skyline also show through side windows.
  const clips = Array.from({ length: 4 }, () => new T.Plane(new T.Vector3(1, 0, 0), 10000))
  renderer.localClippingEnabled = true
  function attach(obj: T.Object3D) {
    obj.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      for (const material of Array.isArray(m.material) ? m.material : [m.material]) {
        material.clippingPlanes = clips
        material.clipIntersection = true
      }
    })
  }
  buildings.forEach(attach)
  function expose(door: ExteriorDoor, front: number) {
    const a = Math.sin(door.yaw),
      b = Math.cos(door.yaw)
    const offsets = shellCuts(door)
    clips[0].normal.set(a, 0, b)
    clips[1].normal.set(-a, 0, -b)
    clips[2].normal.set(b, 0, -a)
    clips[3].normal.set(-b, 0, a)
    clips.forEach(
      (p, i) => (p.constant = (i ? offsets[i] : front) - p.normal.x * door.x - p.normal.z * door.z),
    )
  }
  const mask = new T.Scene()
  const firstPreview = new WeakMap<Level, number>()
  const mat = new T.ShaderMaterial({
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    colorWrite: false,
    depthWrite: false,
    side: T.DoubleSide,
    stencilWrite: true,
    stencilFunc: T.AlwaysStencilFunc,
    stencilZPass: T.ReplaceStencilOp,
  })
  const aperture = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
  mask.add(aperture)
  // Only reset depth under the stencil. Clearing the whole image here
  // would lose the contact shading for every object outside a doorway.
  const resetDepth = new T.ShaderMaterial({
    vertexShader: `void main(){
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position=vec4(position.xy,0.,1.);
      #else
        gl_Position=vec4(position.xy,1.,1.);
      #endif
    }`,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    depthFunc: T.AlwaysDepth,
    colorWrite: false,
    depthWrite: true,
    stencilWrite: true,
    stencilFunc: T.EqualStencilFunc,
    stencilWriteMask: 0,
  })
  const reset = new FullScreenQuad(resetDepth)
  const camera = new CampusCamera(renderer.capabilities.reversedDepthBuffer)
  const test = new T.Frustum()
  const sphere = new T.Sphere()
  const matrix = new T.Matrix4()
  function opening(
    c: T.PerspectiveCamera,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    id: number,
  ) {
    aperture.position.set(x, y + h * 0.5, z)
    test.setFromProjectionMatrix(
      matrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
      c.coordinateSystem,
      c.reversedDepth,
    )
    sphere.center.copy(aperture.position)
    sphere.radius = 0.5 * Math.hypot(w, h)
    if (!test.intersectsSphere(sphere)) return false
    aperture.rotation.y = yaw
    aperture.scale.set(w, h, 1)
    mat.stencilRef = id
    renderer.render(mask, c)
    return true
  }
  function layer(sc: T.Scene, c: T.PerspectiveCamera, id = 0) {
    const originals = new Map<T.Material, [boolean, number, number, number]>()
    if (id)
      sc.traverseVisible((obj) => {
        if (!(obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line)) return
        for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
          if (!m || originals.has(m)) continue
          originals.set(m, [m.stencilWrite, m.stencilRef, m.stencilFunc, m.stencilWriteMask])
          m.stencilWrite = true
          m.stencilRef = id
          m.stencilFunc = T.EqualStencilFunc
          m.stencilWriteMask = 0
        }
      })
    const bg = sc.background
    sc.background = null
    if (id) {
      resetDepth.stencilRef = id
      reset.render(renderer)
    } else renderer.clearDepth()
    renderer.render(sc, c)
    sc.background = bg
    for (const [m, state] of originals) {
      const [write, ref, fn, mask] = state
      m.stencilWrite = write
      m.stencilRef = ref
      m.stencilFunc = fn as T.StencilFunc
      m.stencilWriteMask = mask
    }
  }
  const stairClip = [new T.Plane(new T.Vector3(1, 0, 0), 0)]
  const point = new T.Vector3(),
    size = new T.Vector2(),
    viewport = new T.Vector4()
  // Restrict both the lobby and the street behind its rear windows to the
  // opening. A scissor alone still submits the full campus to the GPU.
  // Blend the actual reflected glass back over the live lobby at distance.
  // Reusing a small crop avoids an ordered dither crawling across door panes.
  const glass = new T.FramebufferTexture(256, 256)
  const origin = new T.Vector2()
  const glazing = new T.MeshBasicMaterial({
    map: glass,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: T.EqualStencilFunc,
    stencilWriteMask: 0,
  })
  const overlay = new FullScreenQuad(glazing)
  function lobbyLens(c: T.PerspectiveCamera, opacity: number) {
    renderer.getDrawingBufferSize(size)
    let minX = 1,
      minY = 1,
      maxX = -1,
      maxY = -1
    for (const u of [-0.5, 0.5])
      for (const v of [-0.5, 0.5]) {
        point.set(u, v, 0).applyMatrix4(aperture.matrixWorld).applyMatrix4(c.matrixWorldInverse)
        if (point.z >= -c.near) {
          minX = minY = -1
          maxX = maxY = 1
          break
        }
        point.applyMatrix4(c.projectionMatrix)
        minX = Math.min(minX, point.x)
        minY = Math.min(minY, point.y)
        maxX = Math.max(maxX, point.x)
        maxY = Math.max(maxY, point.y)
      }
    const x = Math.max(0, Math.floor((minX + 1) * 0.5 * size.x) - 1)
    const y = Math.max(0, Math.floor((minY + 1) * 0.5 * size.y) - 1)
    const w = Math.min(size.x, Math.ceil((maxX + 1) * 0.5 * size.x) + 1) - x
    const h = Math.min(size.y, Math.ceil((maxY + 1) * 0.5 * size.y) + 1) - y
    if (w <= 0 || h <= 0) return false
    if (opacity > 0) {
      const type = renderer.getRenderTarget()?.texture.type ?? T.UnsignedByteType
      if (w > glass.image.width || h > glass.image.height || glass.type !== type) {
        glass.dispose()
        glass.image.width = Math.max(glass.image.width, T.MathUtils.ceilPowerOfTwo(w))
        glass.image.height = Math.max(glass.image.height, T.MathUtils.ceilPowerOfTwo(h))
        glass.type = type
        glass.needsUpdate = true
      }
      renderer.copyFramebufferToTexture(glass, origin.set(x, y))
      glass.repeat.set(w / glass.image.width, h / glass.image.height)
      glazing.opacity = opacity
    }
    // The inverse viewport transform only remaps clip x and y. Even at
    // non-integer render scales, the depth, rays and stencil stay aligned.
    camera.copy(c)
    matrix
      .makeScale(size.x / w, size.y / h, 1)
      .setPosition((size.x - 2 * x - w) / w, (size.y - 2 * y - h) / h, 0)
    camera.projectionMatrix.premultiply(matrix)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const scale = renderer.getRenderTarget() ? 1 : renderer.getPixelRatio()
    renderer.getViewport(viewport)
    renderer.setViewport(x / scale, y / scale, w / scale, h / scale)
    return true
  }
  const none: T.Plane[] = []
  // Reuse the wall, floor and ceiling buffers for an inexpensive depth
  // pass. Covered pixels reject the campus before shading the grass, sky,
  // trees and facades. The real room still draws at its own depth datum.
  const opaque = new T.MeshBasicMaterial({ colorWrite: false })
  const occluders = new WeakMap<Level, T.Scene>()
  function blockWalls(r: Level, c: T.PerspectiveCamera) {
    let walls = occluders.get(r)
    if (!walls) {
      walls = new T.Scene()
      for (const m of r.scene.children) {
        if (!(m instanceof T.Mesh) || m instanceof T.InstancedMesh || !m.material?.userData?.solidShell)
          continue
        walls.add(new T.Mesh(m.geometry, opaque))
      }
      occluders.set(r, walls)
    }
    const shadow = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    renderer.render(walls, c)
    renderer.shadowMap.needsUpdate = shadow
  }
  // Start shader work as soon as a connecting level is available, even
  // behind the player. The first turn should not have to link the lobby.
  const prepared = new WeakMap<Level, T.Mesh[]>()
  const hidden = new T.MeshBasicMaterial({ visible: false })
  function prepare(level: Level, eye: T.PerspectiveCamera) {
    let queue = prepared.get(level)
    if (!queue) {
      void renderer.compileAsync(level.scene, eye)
      // Static architecture is batched by finish. Warm one batch per frame.
      queue = level.scene.children.filter(
        (m): m is T.Mesh => m instanceof T.Mesh && !(m instanceof T.InstancedMesh),
      )
      prepared.set(level, queue)
    }
    const batch = queue.pop()
    if (!batch) return
    if (batch.material instanceof T.MeshStandardMaterial && batch.material.map)
      renderer.initTexture(batch.material.map)
    // Three uploads projected attributes before testing material visibility.
    // No draw or extra vertex copy, and the floor still owns its buffers.
    const upload = new T.Mesh(batch.geometry, hidden)
    upload.frustumCulled = false
    return upload
  }
  const Y = new T.Vector3(0, 1, 0),
    q = new T.Quaternion()
  function draw(
    outside: T.Scene,
    c: T.PerspectiveCamera,
    worldCamera: T.PerspectiveCamera,
    r: Level | null,
    d: ExteriorDoor | null,
    preview: Level | null,
    shaft: ReturnType<typeof core> | null,
    linked: Level | null,
    carY: number,
    mode: 'stairs' | 'lift' | null,
    landing: Level | null,
    time: number,
    visibleDoor?: ExteriorDoor,
  ) {
    if (!r) {
      clips[0].constant = 10000
      const upload = preview && prepare(preview, c)
      if (upload) outside.add(upload)
      renderer.render(outside, c)
      upload?.removeFromParent()
      if (!d || !preview) return
      const distance = Math.hypot(d.x - c.position.x, d.z - c.position.z)
      let coverage = 1 - T.MathUtils.smoothstep(distance, 21, lobbyRange)
      if (coverage <= 0) return
      const loc = atDoor(d, c.position)
      if (loc.z < -0.04) return
      // A late floor can arrive after a turn. Blend it in once behind
      // distant glass, never across a person walking through the doors.
      const start = firstPreview.get(preview)
      if (start === undefined) firstPreview.set(preview, time)
      const age = time - (start ?? time)
      if (age >= 0 && age < 0.22 && distance > 6)
        coverage *= 1 - T.MathUtils.smoothstep(distance, 6, 12) * (1 - T.MathUtils.smoothstep(age, 0, 0.22))
      renderer.autoClear = false
      if (
        opening(
          c,
          d.x - 0.042 * Math.sin(d.yaw),
          d.y,
          d.z - 0.042 * Math.cos(d.yaw),
          d.yaw,
          2 * d.halfWidth,
          d.height,
          1,
        ) &&
        lobbyLens(c, 1 - coverage)
      ) {
        try {
          expose(d, -0.19)
          layer(outside, camera, 1)
          clips[0].constant = 10000
          const sill = floorSill(d, preview.bridge)
          const inside = toGround(sill, loc.x, loc.z)
          camera.position.set(inside.x, c.position.y - d.y, inside.z)
          camera.quaternion.premultiply(q.setFromAxisAngle(Y, sill.yaw - d.yaw))
          preview.update(time, camera)
          layer(preview.scene, camera, 1)
          if (coverage < 1) overlay.render(renderer)
        } finally {
          renderer.setViewport(viewport)
        }
      }
      renderer.autoClear = true
      return
    }
    if (!d || !shaft) {
      renderer.render(r.scene, c)
      return
    }
    const sx = stairEdge(r),
      lx = liftEdge(r),
      stairYaw = (r.coreSign * Math.PI) / 2
    const inStairs = mode === 'stairs',
      inCar = mode === 'lift'
    // Only moving cars have a nonzero offset. Both doors are then fully
    // shut. Leave the original view in place at either landing, at the
    // threshold or when either leaf can expose even a sliver of corridor.
    if (
      inCar &&
      carY !== 0 &&
      (c.position.x - lx) * r.coreSign > 0.26 &&
      Math.abs(c.position.z - r.zCore) < 0.91
    ) {
      renderer.clear(true, true, true)
      renderer.autoClear = false
      layer(shaft.lift, c)
      renderer.autoClear = true
      return
    }
    // Remove the entire entry assembly on a different floor. Otherwise
    // a ground-floor pair of doors can hang in front of a lower window.
    const atExit =
      visibleDoor &&
      Math.hypot(visibleDoor.x - worldCamera.position.x, visibleDoor.z - worldCamera.position.z) < 7
    expose(atExit ? visibleDoor : d, r.floor === d.floor ? 0.063 : -8.5)
    const adjacent = linked ?? landing
    const upload = adjacent && prepare(adjacent, c)
    if (upload) outside.add(upload)
    if (!inCar && !inStairs) {
      blockWalls(r, c)
      renderer.autoClear = false
      const oldBackground = outside.background
      outside.background = null
      renderer.render(outside, worldCamera)
      outside.background = oldBackground
    } else renderer.render(outside, worldCamera)
    upload?.removeFromParent()
    renderer.autoClear = false
    shaft.openFloor(landing?.floor)
    if (inStairs) {
      // Both landings can be seen at the turn. Draw the well first, then
      // project each corridor only through its own opening.
      layer(shaft.shell, c)
      const level = (next: Level, id: number) => {
        const dy = floorHeight(r.building, next.floor) - floorHeight(r.building, r.floor)
        if (!opening(c, sx + r.coreSign * 0.047, dy, r.zCore, stairYaw, 2.81, 2.35, id)) return
        camera.copy(c)
        camera.position.x += stairEdge(next) - sx
        camera.position.z += next.zCore - r.zCore
        camera.position.y -= dy
        if (next !== r) next.update(time, camera)
        stairClip[0].setComponents(next.coreSign, 0, 0, -next.coreSign * stairEdge(next))
        renderer.clippingPlanes = stairClip
        layer(next.scene, camera, id)
        renderer.clippingPlanes = none
      }
      level(r, 5)
      if (landing) level(landing, 6)
    } else if (inCar) {
      if (!carY) layer(r.scene, c)
      layer(shaft.lift, c)
    } else {
      layer(r.scene, c)
      const h = Math.min(2.41, r.ceiling - 0.79)
      const cores = r.floor !== 'Loft'
      const stair = cores && opening(c, sx - r.coreSign * 0.049, 0, r.zCore, stairYaw, 2.81, h, 2)
      const car = cores && opening(c, lx + r.coreSign * 0.049, carY, r.zCore, -stairYaw, 2.47, h, 3)
      const rear = -r.depth / 2
      const other = linked && opening(c, 0, 0, rear - 0.046, 0, 2.86, 2.4, 4)
      if (stair) layer(shaft.shell, c, 2)
      if (car) layer(shaft.lift, c, 3)
      if (other && linked) {
        camera.copy(c)
        camera.position.set(-c.position.x, c.position.y, -linked.depth / 2 - (c.position.z - rear))
        camera.quaternion.premultiply(q.setFromAxisAngle(Y, Math.PI))
        linked.update(time, camera)
        layer(linked.scene, camera, 4)
      }
    }
    renderer.autoClear = true
  }
  return { draw, attach }
}
