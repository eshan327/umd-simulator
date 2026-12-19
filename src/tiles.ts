import * as T from 'three'

// A single district-wide index buffer submits every triangle even for a
// narrow view from the end of a street. Split only indices, once at load.
// Each tile shares the original GPU vertex attributes and material. Bounds
// use all three corners, including triangles that straddle a tile boundary.
export function partition(mesh: T.Mesh, side: number) {
  const source = mesh.geometry,
    index = source.index,
    position = source.getAttribute('position')
  if (!index || !mesh.parent || !position) return
  const tiles = new Map<number, { ids: number[]; bounds: T.Box3 }>()
  const point = new T.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    const x = Math.floor(
      (position.getX(a) + position.getX(b) + position.getX(c)) / (3 * side) + 0.5,
    )
    const z = Math.floor(
      (position.getZ(a) + position.getZ(b) + position.getZ(c)) / (3 * side) + 0.5,
    )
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
  if (tiles.size === 1) return
  for (const { ids, bounds } of tiles.values()) {
    const piece = new T.BufferGeometry()
    for (const k in source.attributes) piece.setAttribute(k, source.attributes[k])
    piece.setIndex(ids)
    piece.boundingBox = bounds
    piece.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
    const child = new T.Mesh(piece, mesh.material)
    child.name = mesh.name
    child.castShadow = mesh.castShadow
    child.receiveShadow = mesh.receiveShadow
    child.renderOrder = mesh.renderOrder
    mesh.parent.add(child)
  }
  mesh.removeFromParent()
}
export function splitDistrict(roots: T.Object3D[]) {
  for (const mesh of roots) {
    if (
      !(mesh instanceof T.Mesh) ||
      mesh instanceof T.InstancedMesh ||
      mesh.geometry.index?.count < 30000
    )
      continue
    if (mesh.name === 'Campus · surveyed façades and rooflines') partition(mesh, 112)
    else if (mesh.material instanceof T.MeshLambertMaterial && mesh.geometry.index?.count > 260000)
      partition(mesh, 92)
  }
}
