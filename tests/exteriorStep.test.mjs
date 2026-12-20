import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exteriorStep, nosings } from '../src/exteriorStep.ts'

test('adjacent treads, risers and flush nosings never share a visible face', () => {
  for (const [id, run] of Object.entries({
    porch: 0.37,
    plaza: 0.52,
    library: 0.44,
    west: 0.4,
    hornbake: 0.32,
    stamp: 0.3,
  })) {
    const alongZ = ['hornbake', 'stamp'].includes(id)
    const pieces = []
    const mesh = {
      box(type, _color, x, y, z, w, h, d) {
        const c = alongZ ? z : x
        const r = (alongZ ? d : w) / 2
        assert.ok(r > 0 && h > 0)
        pieces.push({ type, start: c - r, end: c + r, base: y - h / 2, top: y + h / 2 })
      },
    }
    for (const i of [0, 1]) {
      const mid = run * (i + 0.5)
      exteriorStep(
        mesh,
        id,
        [alongZ ? 0 : mid, -i * 0.14, alongZ ? mid : 0],
        run,
        9,
        0.5,
        ['stone', 0],
        ['nose', 1],
      )
    }
    const span = (a, b) => Math.min(a.end, b.end) - Math.max(a.start, b.start)
    for (const [i, a] of pieces.entries()) {
      for (const b of pieces.slice(i + 1)) {
        if (span(a, b) < 1e-7) continue
        assert.ok(Math.min(a.top, b.top) - Math.max(a.base, b.base) < 1e-7, id)
        assert.ok(Math.abs(a.top - b.top) > 1e-7, id + ' conflicting top faces')
      }
    }
    const surface = pieces.filter((p) => Math.abs(p.top) < 1e-7).sort((a, b) => a.start - b.start)
    const [tread, edge] = surface
    assert.equal(tread.type, 'stone')
    assert.equal(edge.type, 'nose')
    assert.ok(Math.abs(tread.start) < 1e-7)
    assert.ok(Math.abs(span(tread, edge)) < 1e-7)
    assert.ok(Math.abs(edge.end - run - nosings[id][2]) < 1e-7)
  }
})
