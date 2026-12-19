import type { BufferAttribute, Color, InstancedMesh, Matrix4 } from 'three'

// A hidden portal can skip many draws. Accumulate one contiguous span until
// Three consumes it, including slots written before the layer became visible.
export function changed(attribute: BufferAttribute, slot: number) {
  const start = slot * attribute.itemSize,
    end = start + attribute.itemSize
  const pending = attribute.updateRanges[0]
  if (pending) {
    const first = Math.min(pending.start, start)
    pending.count = Math.max(pending.start + pending.count, end) - first
    pending.start = first
  } else attribute.addUpdateRange(start, end - start)
  attribute.needsUpdate = true
}

// Compare at the storage precision of the instance buffer. Seated body and
// desk transforms can remain unchanged for thousands of animation frames.
export function appendInstance(mesh: InstancedMesh, transform: Matrix4, color?: Color) {
  const slot = mesh.count++
  const attr = mesh.instanceMatrix
  for (let i = 0; i < 16; i++) {
    if (attr.array[slot * 16 + i] === Math.fround(transform.elements[i])) continue
    mesh.setMatrixAt(slot, transform)
    changed(attr, slot)
    break
  }
  if (!color) return
  const rgb = mesh.instanceColor
  if (
    rgb &&
    rgb.getX(slot) === Math.fround(color.r) &&
    rgb.getY(slot) === Math.fround(color.g) &&
    rgb.getZ(slot) === Math.fround(color.b)
  )
    return
  mesh.setColorAt(slot, color)
  changed(mesh.instanceColor!, slot)
}
