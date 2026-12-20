import { test } from 'node:test'
import assert from 'node:assert/strict'
import { program } from '../src/interiorProgram.ts'
import { buildings } from '../src/campus.ts'

test('Every room, core and closed block fits the floor including courtyard returns', () => {
  const errors = []
  function validate(b, level) {
    const plan = program(b, level).mapped
    const prefix = b.code + '-' + level + ' '
    const bounds = []
    function add(name, x, z, w, d) {
      assert.ok(w > 0 && d > 0, prefix + name)
      const a = x - w / 2,
        c = x + w / 2,
        p = z - d / 2,
        q = z + d / 2
      // Every strip between two wing edges must be covered. Corner tests alone
      // miss rooms spanning the gap between two halves of a courtyard.
      const cuts = (u, v, i) =>
        [u, v, ...plan.wings.flatMap((r) => [r[i], r[i + 2]]).filter((n) => n > u && n < v)].sort(
          (a, b) => a - b,
        )
      const xs = cuts(a, c, 0),
        zs = cuts(p, q, 1)
      for (let i = 1; i < xs.length; i++)
        for (let j = 1; j < zs.length; j++) {
          const u = (xs[i - 1] + xs[i]) / 2,
            v = (zs[j - 1] + zs[j]) / 2
          if (!plan.wings.some(([l, t, r, b]) => u >= l && u <= r && v >= t && v <= b))
            errors.push(prefix + name + ' outside ' + u + ',' + v)
        }
      for (const other of bounds)
        if (
          Math.min(other.c, c) - Math.max(other.a, a) > 0.001 &&
          Math.min(other.q, q) - Math.max(other.p, p) > 0.001
        )
          errors.push(prefix + name + ' overlaps ' + other.name)
      bounds.push({ a, c, p, q, name })
    }
    if (plan.core) {
      const [stair, lift, z] = plan.core
      add('stair', stair - plan.coreSign * 0.95, z, 1.9, 3.1)
      add('lift', lift + plan.coreSign * 0.95, z, 1.9, 3.1)
    }
    for (const [i, [a, p, c, q]] of plan.blocks.entries())
      add('block ' + i, (a + c) / 2, (p + q) / 2, c - a, q - p)
    for (const r of [...plan.suites, ...plan.classrooms])
      add(r.number, r.x, r.z, r.rotate ? r.d : r.w, r.rotate ? r.w : r.d)
    for (const r of plan.huddles)
      add(r.number, r.x, r.z, r.lobby ? r.span : r.depth, r.lobby ? r.depth : r.span)
  }
  for (const b of buildings) for (const f of b.floors) validate(b, f)
  assert.deepEqual(errors, [])
})

// Side and sequence checks from the current plan review. Frame faces
// into the building from the entrance. The second number lies to the right
// of the first (+x) or deeper into the building (-z).
test('The room register preserves observed relationships across all fifteen buildings', () => {
  const pairs = [
    ['MCK', '1', '1100', '1135', 'right'],
    ['MCK', '1', '1100', '1221', 'back'],
    ['ADM', '1', '1123', '1113', 'right'],
    ['ADM', '1', '1110', '1119L', 'back'],
    ['JMZ', '1', '1117', '1215', 'back'],
    ['JMZ', '1', '1224', '1226', 'right'],
    ['HJP', '1', '1226', '1102', 'right'],
    ['HJP', '1', '1113', '1127', 'back'],
    ['ESJ', '1', '1224', '1202', 'back'],
    ['ESJ', '1', '1215', '1312', 'right'],
    ['SYM', '1', '1300', '1216', 'back'],
    ['SYM', 'G', '0200', '0215', 'right'],
    ['CHC', '2', '2108', '2117', 'right'],
    ['CHC', '1', '1109', '1108', 'back'],
    ['KEY', 'G', '0102', '0106', 'back'],
    ['KEY', 'G', '0117', '0125', 'right'],
    ['WDS', '1', '1114', '1127', 'right'],
    ['WDS', '1', '1101', '1131', 'back'],
    ['MMH', '1', '1103', '1107', 'right'],
    ['MMH', '1', '1103', '1400', 'back'],
    ['TYD', '1', '1132', '1118', 'back'],
    ['TYD', 'G', '0117', '0130', 'right'],
    ['LEE', '1', '1135', '1104', 'right'],
    ['LEE', '1', '1135', '1130', 'back'],
    ['MIT', '1', '1111', '1113', 'right'],
    ['MIT', '1', '1113', '1130', 'right'],
    ['TLF', '1', '1119', '1129', 'back'],
    ['TLF', '1', '1103', '1102', 'right'],
    ['SKN', 'G', '0104', '0200', 'back'],
    ['SKN', '1', '1111', '1115', 'right'],
  ]
  for (const [code, floor, first, second, side] of pairs) {
    const plan = program(
      buildings.find((b) => b.code === code),
      floor,
    ).mapped
    const find = (id) => [...plan.suites, ...plan.classrooms].find((q) => q.number === id)
    const a = find(first),
      b = find(second)
    assert.ok(side === 'right' ? a.x < b.x : a.z > b.z, [code, floor, first, second, side].join(' '))
  }
})
