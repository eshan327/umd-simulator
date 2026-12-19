import type { Scene } from 'three'
import { Masonry } from './archMesh'
import type { interiorMaterials } from './interiorMaterials'
import type { IndoorSeat } from './interiors'
import type { furnishings } from './interiorFurniture'
import type { MappedPlan } from './mappedPlan'
import { theatre } from './interiorTheatre'
import { classroom, sideClassroom } from './teachingRows'
import { huddle } from './huddle'
import { campusServices } from './campusServices'

type Rect = (x: number, z: number, w: number, d: number) => void

// Walk the same outline for the ceiling, floor, exterior windows and collision.
// A change of wing width only exposes the part outside the adjoining wing.
// The auditorium's graded floor replaces the level slab in its footprint.
export function mappedInterior(
  plan: MappedPlan,
  code: string,
  scene: Scene,
  b: Masonry,
  m: ReturnType<typeof interiorMaterials>,
  fit: ReturnType<typeof furnishings>,
  seats: IndoorSeat[],
  block: Rect,
  marker: (x: number, z: number, w: number, d: number, title: string) => void,
  slab: Rect,
  windowRun: (x: number, z: number, length: number, angle: number) => void,
  partition: (
    x: number,
    z: number,
    length: number,
    angle: number,
    door: boolean,
    glazed: boolean,
    title: string,
    freeSide?: number,
  ) => void,
  aisle: number,
  h: number,
  link: boolean,
) {
  const { wings, width: W, depth: D, bridge, classrooms, huddles } = plan
  const inside = (x: number, z: number) => wings.some(([a, p, c, q]) => x > a && x < c && z > p && z < q)
  const theatres = classrooms.filter((r) => r.hall)
  const sorted = (v: number[]) => Array.from(new Set(v)).sort((a, b) => a - b)
  const xs = sorted([-W, W, ...wings.flatMap(([a, , c]) => [a, c])])
  const zs = sorted([-D, D, ...wings.flatMap(([, p, , q]) => [p, q])])
  const { plain } = m
  function edge(x: number, z: number, length: number, angle: number) {
    if (length < 0.001) return
    if (length < 1.3)
      b.box(
        plain,
        0xeae7df,
        x,
        h / 2,
        z,
        angle % Math.PI === 0 ? length : 0.23,
        h,
        angle % Math.PI === 0 ? 0.23 : length,
      )
    else windowRun(x, z, length, angle)
    block(x, z, angle % Math.PI === 0 ? length : 0.23, angle % Math.PI === 0 ? 0.23 : length)
  }
  // Fuse adjoining segments into a single window run before choosing bay count.
  function edges(coords: number[], perp: number[], alongX: boolean) {
    for (const p of perp) {
      let start = coords[0],
        prev = 0
      for (let i = 0; i < coords.length; i++) {
        const u = (coords[i] + coords[i + 1]) / 2
        const valid = (d: number) => (alongX ? inside(u, p + d) : inside(p + d, u))
        const dir = i === coords.length - 1 ? 0 : Number(valid(0.001)) - Number(valid(-0.001))
        if (dir === prev) continue
        const end = coords[i]
        if (prev) {
          if (!alongX) edge(p, (start + end) / 2, end - start, (prev * Math.PI) / 2)
          else if (prev < 0 && p === bridge && start <= -aisle && end >= aisle) {
            edge((start - aisle) / 2, p, -aisle - start, Math.PI)
            edge((end + aisle) / 2, p, end - aisle, Math.PI)
          } else if (link && prev > 0 && p === -D && start <= -aisle && end >= aisle) {
            edge((start - aisle) / 2, p, -aisle - start, 0)
            edge((end + aisle) / 2, p, end - aisle, 0)
          } else edge((start + end) / 2, p, end - start, prev > 0 ? 0 : Math.PI)
        }
        start = end
        prev = dir
      }
    }
  }
  edges(xs, zs, true)
  edges(zs, xs, false)
  const xCuts = sorted([...xs, ...theatres.flatMap((r) => [r.x - r.w / 2, r.x + r.w / 2])])
  const zCuts = sorted([...zs, ...theatres.flatMap((r) => [r.z - r.d / 2, r.z + r.d / 2])])
  const inHall = (x: number, z: number) =>
    theatres.some((r) => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2)
  for (let i = 1; i < xCuts.length; i++)
    for (let j = 1; j < zCuts.length; j++) {
      const x = (xCuts[i] + xCuts[i - 1]) * 0.5,
        z = (zCuts[j] + zCuts[j - 1]) * 0.5,
        w = xCuts[i] - xCuts[i - 1],
        d = zCuts[j] - zCuts[j - 1]
      if (!inside(x, z)) block(x, z, w, d)
      else if (!inHall(x, z)) slab(x, z, w, d)
    }
  const stages: ReturnType<typeof theatre>[] = []
  for (const { number, x, z, w, d, door, s, hall, room, fit: size, seminar } of classrooms) {
    const angle = s === 1 ? Math.PI : 0
    const label =
      seminar?.title ??
      (code === 'TYD' && hall
        ? 'Lecture hall'
        : hall && ['MMH', 'SKN'].includes(code)
          ? number + ' · Lecture hall'
          : number)
    marker(x, z, w, d, label)
    if (hall) {
      // An interior door may face either way. Test the width against the
      // envelope before orienting a side window into an adjoining corridor.
      const daylight = (k: number) =>
        [-0.36, 0, 0.36].every((v) => !inside(x + s * k * (w / 2 + 1.5), z + v * d))
      const windowSide =
        code === 'ESJ'
          ? number === '1202' || number === '2208'
            ? -1
            : 0
          : daylight(-1)
            ? -1
            : daylight(1)
              ? 1
              : 0
      stages.push(theatre(scene, b, m, seats, block, x, door * s, w, d, h, hall, code, s, windowSide))
      partition(x, door, w, angle, true, code === 'ESJ' && number === '1202', number)
      continue
    }
    for (const k of [-1, 1]) partition(x + (k * w) / 2, z, d, (-k * Math.PI) / 2, false, false, '')
    const end = door + s * d
    if (inside(x, end + s * 1.05)) partition(x, end, w, angle, false, false, '')
    if (seminar) {
      partition(x, door, w, angle, true, false, number)
      b.box(m.rug, 0x777572, x, 0.002, z, w - 0.2, 0.008, d - 0.242, 1.84)
      if (number === '2100') fit.seminar(x, s, w, d, door * s)
      else campusServices(b, m, block, seats, 'conference', x, s, w, d, door * s, h)
      continue
    }
    if (!room || !size) throw Error('Missing dimensions for ' + number)
    if (size.across) {
      const k = Math.sign(x) || 1
      partition(x + (k * (w - 2.957)) / 2, door, 2.957, angle, true, false, number, -s * k)
      partition(x - (k * 2.957) / 2, door, w - 2.957, angle, false, false, '')
      sideClassroom(scene, b, m, seats, block, x, s, door * s, h, code, room, size)
    } else {
      partition(x, door, w, angle, true, code === 'ESJ', number)
      classroom(scene, b, m, seats, block, fit.tiers, x, s, w, d, door * s, h, code, room, size)
    }
  }
  if (huddles.length) {
    huddle(b, m, seats, block, marker, huddles, () => new Masonry(), h)
    marker(-1.5, -30.9, 21, 1.66, 'Huddle rooms')
  }
  // On irregular floor plates keep fixtures over the occupied slab only.
  function lighting(x: number, z: number) {
    return inside(x, z) && inside(x, z - 0.66) && inside(x, z + 0.66) && !inHall(x, z)
  }
  return { stages, lighting }
}
