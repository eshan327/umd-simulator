import type { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'

// UMD Provost, "Spaces" and "ESJ rooms by floor". Keep the published
// room identities and meeting capacities separate from teaching inventory.
export const huddleRooms = [
  { number: '1204', places: 6, inventoryFt2: 150 },
  { number: '1206', places: 6, inventoryFt2: 153 },
  { number: '1208', places: 6, inventoryFt2: 153 },
  { number: '1210', places: 6, inventoryFt2: 153 },
  { number: '1212', places: 10, inventoryFt2: 317 },
  { number: '1230', places: 6, inventoryFt2: 169 },
  { number: '1232', places: 6, inventoryFt2: 164 },
]
// Five huddles line the Campus Drive lobby. Two separate six-seat rooms
// face into the atrium. Keep widths tied to the individual net areas.
export function huddlePlan() {
  const depth = 3.956
  let cursor = -12.46
  return huddleRooms.map((room, index) => {
    const span = (room.inventoryFt2 * 0.09290304) / depth
    const lobby = index < 5
    const x = lobby ? cursor + span / 2 : -13.7
    const z = lobby ? -27.93 : index === 5 ? 16.84 : 5.06
    if (lobby) cursor += span + 0.04
    return { ...room, x, z, depth, span, lobby }
  })
}
type Rect = (x: number, z: number, w: number, d: number) => void
export function huddle(
  parent: Masonry,
  palette: ReturnType<typeof interiorMaterials>,
  floorSeats: IndoorSeat[],
  barrier: Rect,
  marker: (x: number, z: number, w: number, d: number, title: string) => void,
  rooms: ReturnType<typeof huddlePlan>,
  batch: () => Masonry,
  h: number,
) {
  const { glass, wood, plain, rug, metal, lamp } = palette
  const ink = 0x464a4b,
    aluminum = 0xa1a5a2
  for (const [index, room] of rooms.entries()) {
    const { number, places, depth: part, span: d, lobby, x, z: worldZ } = room
    const angle = lobby ? Math.PI / 2 : 0
    // The local room looks east through the door. Rotate the entire room,
    // including contact shadows, chair stands and signs, into the lobby.
    const at = (u: number, v: number) => (lobby ? [x + v, worldZ - u] : [x + u, worldZ + v])
    const block: Rect = (u, v, w, d) => {
      const [a, b] = at(u, v)
      barrier(a, b, lobby ? d : w, lobby ? w : d)
    }
    const b = batch(),
      seats: IndoorSeat[] = []
    const a = d / 2,
      edge = part / 2,
      side = -1,
      center = 0,
      z = 0
    marker(x, worldZ, lobby ? d : part, lobby ? part : d, number)
    const m = {
      shadow(u: number, v: number, w: number, d: number) {
        const [a, b] = at(u, v)
        palette.shadow(a, b, lobby ? d : w, lobby ? w : d)
      },
      sign(name: string, u: number, y: number, v: number, w: number, d: number, yaw: number) {
        const [a, b] = at(u, v)
        palette.sign(name, a, y, b, w, d, yaw + angle)
      },
    }
    for (const [u, v, w, length] of [
      [-edge, 0, 0.09, d],
      [0, -a, part, 0.09],
    ]) {
      b.box(plain, 0xe9e6e1, u, h / 2, v, w, h, length)
      block(u, v, w, length)
    }
    b.box(rug, 0x666b68, center, 0.002, z, part - 0.098, 0.008, d - 0.11, 1.829)
    {
      b.box(plain, 0xe9e6e1, center, h / 2, a, part, h, 0.121)
      b.box(metal, ink, center, 0.072, a, part, 0.141, 0.158)
      block(center, a, part, 0.16)
    }
    // Glass sidelights, transom, satin pull and a small latch-side number.
    for (const k of [-1, 1]) {
      const l = (d - 1.122) / 2,
        v = z + k * (l * 0.5 + 0.561)
      b.box(glass, 0xc9d4da, edge, 1.35, v, 0.018, 2.68, l)
      for (const y of [0.069, 1.31, 1.37, 2.63])
        b.box(
          y > 1 && y < 2 ? plain : metal,
          y > 1 && y < 2 ? 0xcacfc8 : ink,
          edge,
          y,
          v,
          0.071,
          y > 1 && y < 2 ? 0.022 : 0.096,
          l,
        )
      for (const delta of [0, 1])
        b.box(metal, ink, edge, 1.36, z + k * (0.561 + l * delta), 0.112, 2.72, 0.059)
      block(edge, v, 0.14, l)
    }
    b.box(plain, 0xe8e6e2, edge, (2.69 + h) / 2, z, 0.123, h - 2.69, d - 0.016)
    b.box(glass, 0xe7eeee, edge, 2.428, z, 0.022, 0.503, 1.097)
    b.box(metal, ink, edge, 2.145, z, 0.112, 0.079, 1.125)
    b.box(metal, ink, edge, 1.484, z + 0.874, 0.113, 0.181, 0.246)
    m.sign(number, edge - side * 0.063, 1.491, z + 0.874, 0.219, 0.108, (-side * Math.PI) / 2)
    // A wall display with a camera bar, plus a marker surface opposite.
    const displayZ = a - d + 0.153
    b.box(metal, 0x25272a, center, 1.621, displayZ, 1.552, 0.91, 0.111)
    b.box(plain, 0x202c31, center, 1.621, displayZ + 0.061, 1.509, 0.854, 0.023)
    b.box(metal, 0x242526, center, 2.112, displayZ + 0.067, 0.261, 0.075, 0.091)
    b.box(lamp, 0x71b978, center + 0.62, 1.183, displayZ + 0.066, 0.009, 0.005, 0.02)
    b.box(metal, aluminum, center, 1.561, a - 0.15, 2.353, 1.281, 0.064)
    b.box(plain, 0xecf1ef, center, 1.561, a - 0.194, 2.311, 1.238, 0.042)
    b.box(metal, aluminum, center, 0.934, a - 0.222, 2.332, 0.036, 0.111)
    const length = places > 6 ? 3.917 : 2.037
    b.box(wood, 0xc2a37e, center, 0.726, z, 1.095, 0.052, length)
    b.box(plain, 0xecebea, center, 0.755, z, 1.108, 0.025, length + 0.015)
    block(center, z, 1.095, length)
    m.shadow(center, z, 1.067, length * 0.895)
    for (const k of [-1, 1]) {
      const v = z + k * length * 0.32
      b.box(metal, 0x76797a, center, 0.352, v, 0.142, 0.699, 0.21)
      b.box(metal, ink, center, 0.031, v, 0.77, 0.054, 0.328)
      b.box(metal, ink, center, 0.772, v, 0.195, 0.015, 0.107)
      for (const a of [-1, 1]) b.box(plain, 0x111213, center + a * 0.052, 0.783, v, 0.032, 0.01, 0.038)
      for (let i = 0; i < places / 2; i++) {
        const u = center + k * 0.897,
          q = z + (i - (places / 2 - 1) / 2) * (places > 6 ? 0.777 : 0.66)
        const seatTone = index % 3 === 0 ? 0x8e3439 : 0x4f575b
        b.box(rug, seatTone, u, 0.447, q, 0.434, 0.095, 0.466)
        b.box(plain, 0x282b2e, u + k * 0.228, 0.695, q, 0.069, 0.474, 0.464)
        b.box(metal, aluminum, u, 0.251, q, 0.074, 0.379, 0.074)
        for (let n = 0; n < 5; n++) {
          const angle = (2 * Math.PI * n) / 5,
            ux = u + 0.244 * Math.cos(angle),
            vz = q + 0.244 * Math.sin(angle)
          b.rod(metal, ink, [u, 0.13, q], [ux, 0.071, vz], 0.02, 5)
          b.box(plain, 0x202022, ux, 0.043, vz, 0.062, 0.076, 0.057)
        }
        block(u, q, 0.506, 0.482)
        m.shadow(u, q, 0.531, 0.537)
        seats.push({
          x: u,
          y: 0.496,
          z: q,
          standX: u + k * 0.645,
          standZ: q,
          yaw: (k * Math.PI) / 2,
          room: number,
        })
      }
    }
    parent.append(b, x, 0, worldZ, angle)
    for (const seat of seats) {
      const [u, v] = at(seat.x, seat.z),
        [standX, standZ] = at(seat.standX, seat.standZ)
      floorSeats.push({ ...seat, x: u, z: v, standX, standZ, yaw: seat.yaw + angle })
    }
  }
}
