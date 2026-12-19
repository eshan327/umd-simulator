import * as T from 'three'

// All static district meshes use campus coordinates. A cell owns complete
// triangles and its own compact vertex buffers. Disposing a shared attribute
// would invalidate every neighbouring cell that still had it bound.
export function partition(mesh: T.Mesh, side: number) {
  const source = mesh.geometry,
    index = source.index,
    position = source.getAttribute('position')
  if (!index || !mesh.parent || !position) return []
  const tiles = new Map<number, { ids: number[]; bounds: T.Box3 }>()
  const point = new T.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    const x = Math.floor((position.getX(a) + position.getX(b) + position.getX(c)) / (3 * side) + 0.5)
    const z = Math.floor((position.getZ(a) + position.getZ(b) + position.getZ(c)) / (3 * side) + 0.5)
    const key = x + z * 65536
    let tile = tiles.get(key)
    if (!tile) {
      tile = { ids: [], bounds: new T.Box3() }
      tiles.set(key, tile)
    }
    tile.ids.push(a, b, c)
    tile.bounds.expandByPoint(point.fromBufferAttribute(position, a))
    tile.bounds.expandByPoint(point.fromBufferAttribute(position, b))
    tile.bounds.expandByPoint(point.fromBufferAttribute(position, c))
  }
  if (tiles.size <= 1) return []
  const pieces: T.Mesh[] = []
  const local = new Int32Array(position.count).fill(-1)
  for (const { ids, bounds } of tiles.values()) {
    const piece = new T.BufferGeometry()
    const vertices: number[] = []
    for (let i = 0; i < ids.length; i++) {
      const old = ids[i]
      if (local[old] === -1) {
        local[old] = vertices.length
        vertices.push(old)
      }
      ids[i] = local[old]
    }
    for (const [name, attr] of Object.entries(source.attributes)) {
      const size = attr.itemSize
      const data = new Float32Array(vertices.length * size)
      for (let i = 0; i < vertices.length; i++) {
        const offset = vertices[i] * size
        for (let k = 0; k < size; k++) data[i * size + k] = attr.array[offset + k]
      }
      piece.setAttribute(name, new T.BufferAttribute(data, size))
    }
    for (const v of vertices) local[v] = -1
    piece.setIndex(ids)
    piece.boundingBox = bounds
    piece.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
    const child = new T.Mesh(piece, mesh.material)
    child.name = mesh.name
    child.castShadow = mesh.castShadow
    child.receiveShadow = mesh.receiveShadow
    child.renderOrder = mesh.renderOrder
    mesh.parent.add(child)
    pieces.push(child)
  }
  mesh.removeFromParent()
  return pieces
}
// A turn changes what gets drawn, but only travel can retire an upload.
// Keep the CPU copy for first sightings, fast travel and the offline edition.
export function streamDistrict(roots: T.Object3D[]) {
  type Tile = { geometry: T.BufferGeometry; seenFrom: T.Vector3; last: number }
  const tiles: Tile[] = []
  const position = new T.Vector3()
  let now = 0,
    resident = 0,
    warm: Tile | undefined
  for (const mesh of roots) {
    if (
      !(mesh instanceof T.Mesh) ||
      mesh instanceof T.InstancedMesh ||
      (mesh.geometry.index?.count ?? 0) < 30000
    )
      continue
    const architecture = mesh.name === 'Campus · surveyed façades and rooflines'
    if (
      !architecture &&
      !(mesh.material instanceof T.MeshLambertMaterial && mesh.geometry.index.count > 260000)
    )
      continue
    for (const piece of partition(mesh, architecture ? 80 : 92)) {
      const geometry = piece.geometry
      const tile = { geometry, seenFrom: new T.Vector3(), last: -Infinity }
      tiles.push(tile)
      piece.intersectsFrustum = (frustum: T.Frustum) => {
        // Also used for windows, reflections and shadows. Submit at most
        // one extra nearby tile per frame. Three uploads it in the normal
        // pass and the GPU clips its triangles outside the actual view.
        if (tile !== warm && !frustum.intersectsBox(geometry.boundingBox!)) return false
        if (tile === warm) warm = undefined
        if (tile.last === -Infinity) resident++
        tile.last = now
        tile.seenFrom.copy(position)
        return true
      }
    }
  }
  return (eye: T.Vector3, elapsed: number) => {
    position.copy(eye)
    now = elapsed
    warm = undefined
    let nearest = 125
    let cold: Tile | undefined
    for (const tile of tiles) {
      if (tile.last === -Infinity) {
        const d = tile.geometry.boundingBox!.distanceToPoint(eye)
        if (d < nearest) {
          nearest = d
          warm = tile
        }
      } else if (
        !cold &&
        now - tile.last > 10 &&
        tile.seenFrom.distanceToSquared(eye) > 64 ** 2 &&
        tile.geometry.boundingBox!.distanceToPoint(eye) > 165
      )
        cold = tile
    }
    // Spread releases across frames too, even after a long jump.
    if (cold) {
      cold.geometry.dispose()
      cold.last = -Infinity
      resident--
    }
    return resident
  }
}
