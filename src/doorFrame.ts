import type { CampusBuilding } from './campus.ts'

type Point = { x: number; z: number }
type Axis = Point & { yaw: number }
export type Opening = Axis & {
  id: string
  name: string
  mapLabel: string
  accessible: boolean
  halfWidth: number
  height: number
  grade: number
}

// Floor coordinates use the visitor map's north-up axes. Each bank of
// doors has a single working pair. See docs/esj-plan.md for fit limits.
const esj: Record<string, Opening[]> = {
  G: [
    {
      id: 'ESJ-G-hornbake',
      name: 'Hornbake · northeast ramp',
      mapLabel: 'Hornbake · ramp',
      accessible: true,
      x: 22.7,
      z: -39.36,
      yaw: Math.PI,
      grade: 4.51,
      halfWidth: 0.96,
      height: 2.56,
    },
    {
      id: 'ESJ-G-southwest',
      name: 'Sculpture lounge · southwest ramp',
      mapLabel: 'Mall · ramp',
      accessible: true,
      x: -49,
      z: 3.5,
      yaw: 0,
      grade: 4.49,
      halfWidth: 0.95,
      height: 2.56,
    },
  ],
  '1': [
    {
      id: 'ESJ-1-patterson',
      name: 'H.J. Patterson · accessible west doors',
      mapLabel: 'West · accessible',
      accessible: true,
      x: -28.12,
      z: -7.13,
      yaw: -Math.PI / 2,
      grade: 9.99,
      halfWidth: 0.86,
      height: 2.56,
    },
    {
      id: 'ESJ-1-lobby',
      name: 'Campus Drive lobby · manual west doors',
      mapLabel: 'Campus Drive',
      accessible: false,
      x: -29,
      z: -30.99,
      yaw: -Math.PI / 2,
      grade: 9.98,
      halfWidth: 0.9,
      height: 2.56,
    },
  ],
}
export function additionalExits(code: string, floor: string): readonly Opening[] {
  return code === 'ESJ' ? (esj[floor] ?? []) : []
}
export function atDoor(d: Axis, p: Point) {
  const x = p.x - d.x,
    z = p.z - d.z,
    a = Math.sin(d.yaw),
    b = Math.cos(d.yaw)
  return { x: x * b - z * a, z: x * a + z * b }
}
export function toGround(d: Axis, x: number, z: number) {
  const a = Math.sin(d.yaw),
    b = Math.cos(d.yaw)
  return { x: d.x + x * b + z * a, z: d.z - x * a + z * b }
}
export function floorSill(door: { opening?: Opening }, bridge: number): Axis {
  return door.opening ?? { x: 0, z: bridge, yaw: 0 }
}
export function projectSill(frame: Axis, bridge: number, o: Opening) {
  return { ...toGround(frame, o.x, o.z - bridge), yaw: frame.yaw + o.yaw, y: o.grade }
}

type Threshold = Axis & { id: string; code: string; floor: string; opening?: Opening; y: number }
export function doorIndex<T extends Threshold>(
  doors: T[],
  buildings: CampusBuilding[],
  bridge: (b: CampusBuilding, f: string) => number,
) {
  const ids = new Set<string>()
  const index = new Map<string, T[]>()
  for (const d of doors) {
    if (ids.has(d.id)) throw Error('Duplicate door ' + d.id)
    ids.add(d.id)
    const b = buildings.find((b) => b.code === d.code)
    if (!b?.floors.includes(d.floor)) throw Error('Unknown floor ' + d.id)
    const key = d.code + '-' + d.floor
    const group = index.get(key) ?? []
    if (d.opening) group.push(d)
    else group.unshift(d)
    index.set(key, group)
  }
  for (const [key, [frame, ...others]] of index) {
    if (frame.opening || others.some((o) => !o.opening)) throw Error('Expected one primary door on ' + key)
    if (!others.length) continue
    const origin = bridge(
      buildings.find((b) => b.code === frame.code)!,
      frame.floor,
    )
    for (const d of others) {
      const p = projectSill(frame, origin, d.opening!)
      if (
        d.opening!.id !== d.id ||
        Math.hypot(d.x - p.x, d.z - p.z, d.y - p.y, Math.sin(d.yaw - p.yaw), 1 - Math.cos(d.yaw - p.yaw)) >
          1e-6
      )
        throw Error('Conflicting door placement ' + d.id)
    }
  }
  return index
}
