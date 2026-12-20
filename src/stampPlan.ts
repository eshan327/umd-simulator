import type { Floor } from './mappedPlan.ts'
import { stampDoors } from './northSite.ts'

// The main wall and southeast sill each define the origin of one floor.
// Stamp's public maps show an open food court below the Gallery corridor.
// The southwest elevator is a measured control in both plans. The public
// stairs share its northing to within the precision of the visitor maps.
const [ground, main] = stampDoors
export const stampRise = main.y - ground.y
export const stampGallery = '1220 · Stamp Gallery'
export const stampCourt = 'Food Court'
export const stampDesk = 'Information Desk'

function plan(door: (typeof stampDoors)[number]): Floor {
  const lower = door.floor === 'G'
  const bridge = lower ? 22 : 31
  const dx = -254.087 - door.x,
    dz = -215.426 - door.z
  const c = Math.cos(door.yaw),
    s = Math.sin(door.yaw)
  const lift = c * dx - s * dz - 1.1
  const z = bridge + s * dx + c * dz
  const x = c * (-224 - door.x) - s * dz
  const wings: Floor['wings'] = [
    [x - 11, z - 34, x + 14, z + 10],
    [lift - 3.5, z + 4, x - 11, z + 8.2],
    [lift - 3.5, z - 3.1, lift + 3.6, z + 4],
  ]
  if (lower) {
    // The east-west concourse sits north of the Book Center storefront.
    wings.push([x + 14, z + 4.2, 4.2, bridge])
  } else {
    wings.push([-5.42, z + 10, 5.42, bridge])
    // The gallery continues north of the court before the cross corridor.
    wings.push([x - 4.7, z - 42.1, x + 14, z - 34])
  }
  return { bridge, wings, core: [x + 2.6, lift, z], rooms: [], teaching: [] }
}
export const stampFloors: Record<string, Floor> = { G: plan(ground), '1': plan(main) }

const [courtStair, , courtZ] = stampFloors.G.core!
// Two door pairs straddle the stair axis. The 2012 drawing, 2026
// projections and photographic scale are compared in stamp-interior.md.
export const bookCenter = { x: courtStair - 2.6, z: courtZ + 10, offset: 2.7, halfWidth: 7.35 } as const

// The southeast branch is centered near u=524 on the ground visitor plan.
export const stampBranch = { x: -20.15, z: stampFloors.G.bridge, halfWidth: 1.95 } as const

// Normal teaching term. The Gallery has shorter hours than the union.
// Doorway dimensions are fitted to the photograph of the divided glazing.
export function galleryHours(date: string): [number, number] {
  const day = new Date(date + 'T12:00:00Z').getUTCDay()
  return day === 0 ? [0, 0] : day === 6 ? [11, 17] : day === 5 ? [10, 17] : [10, 20]
}
export function galleryOpen(date: string, hour: number) {
  const [start, end] = galleryHours(date)
  return hour >= start && hour < end
}
export function galleryGate(stairX: number, z: number) {
  const wall = stairX - 2.6 + 7.7,
    south = z - 13.85,
    north = z - 39.5,
    entrance = south - 3.875
  const inside = (x: number, v: number) => x > wall && x < wall + 6.3 && v > north && v < south
  // Leave the pair open for egress, including a visitor on the threshold
  // when the clock crosses closing time. Never trap a visitor after a jump.
  const hold = (x: number, v: number) =>
    inside(x, v) || (Math.abs(x - wall) < 0.37 && Math.abs(v - entrance) < 1.16)
  function blocks(x: number, v: number, r: number) {
    return Math.abs(x - wall) < r + 0.058 && Math.abs(v - entrance) < 1.125 + r
  }
  return { wall, south, north, entrance, hold, blocks, inside }
}
