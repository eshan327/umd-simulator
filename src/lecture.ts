import * as T from 'three'
import { climate } from './environment'
import { todaysMeetings } from './studentCourses'

// Original classroom examples. These slides are not actual course materials.
const topics: Record<string, string[][]> = {
  GVPT170: [
    ['Who gets represented?', 'Start with a local issue.', 'Who has the power to act?'],
    ['Dividing power', 'Which decisions belong to the states?', 'Where does Congress come in?'],
    [
      'A campus case study',
      'Imagine a new transit line.',
      'Which levels of government could help?',
    ],
  ],
  ECON200: [
    [
      'A market for coffee',
      'Start with a single campus café.',
      'How many drinks would you buy at $4?',
    ],
    ['Finding equilibrium', 'Compare supply and demand.', 'At what price do the quantities match?'],
    ['A change in demand', 'A second campus café opens.', 'What happens to the original café?'],
  ],
  MATH140: [
    ['Rates of change', 'Measure the slope of a secant line.', 'Move the two points closer.'],
    ['A tangent to a curve', 'Consider the function f(x) = x².', 'What is the slope at x = 1?'],
    ['Local approximation', 'Use the tangent line at x = 1.', 'Estimate the value of (1.02)².'],
  ],
  HIST200: [
    ['Reading a primary source', 'Who created this account?', 'Who was expected to read it?'],
    ['Comparing accounts', 'Look for details the authors share.', 'Where do they disagree?'],
    ['Writing a claim', 'Choose a detail from each text.', 'How does it support your argument?'],
  ],
}

export type Lectern = { x: number; y: number; z: number; yaw: number; course: string }

export function projection(code: string, room: string, lectern: Lectern) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 552
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  const ink = '#162c3a',
    paper = '#f1f0e8',
    red = '#9f263f',
    gold = '#ecc368'
  function rect(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function type(text: string, x: number, y: number, size: number, c: string, serif = false) {
    ctx.fillStyle = c
    ctx.font = '600 ' + size + 'px ' + (serif ? 'Georgia,serif' : 'Arial,sans-serif')
    ctx.fillText(text, x, y, 920)
  }
  let lastMinute = -1,
    lastDate = '',
    lastSlide = ''
  function update() {
    const minute = Math.floor(climate.hour * 60 + 1e-6)
    if (minute === lastMinute && climate.date === lastDate) return
    lastMinute = minute
    lastDate = climate.date
    const active = todaysMeetings(lastDate).find(
      (m) => m.building === code && m.room === room && m.start <= minute && minute < m.end,
    )
    const course = active?.course ?? ''
    const page = active
      ? Math.floor(((minute - active.start) * 3) / (active.end - active.start))
      : 0
    lectern.course = course
    const packing = !!active && minute >= active.end - 2
    const key = course + '-' + page + '-' + packing
    if (key === lastSlide) return
    lastSlide = key
    const slide = packing ? undefined : topics[course]?.[page]
    const bg = ctx.createRadialGradient(516, 240, 25, 491, 259, 600)
    bg.addColorStop(
      0,
      slide ? '#fdfbf1' : packing ? '#353936' : code === 'TYD' ? '#e5dfce' : '#292e30',
    )
    bg.addColorStop(
      1,
      slide ? '#e5e7dc' : packing ? '#1e2225' : code === 'TYD' ? '#d4cebe' : '#161a1e',
    )
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 552)
    if (slide) {
      // Give each instructor an actual worked example on the screen.
      const header =
        course === 'GVPT170'
          ? ['Representation', 'Federalism', 'Paying for a transit line'][page]
          : slide[0]
      type(header, 64, 88, 55, ink)
      rect(66, 113, 886, 2, '#94948c')
      ctx.font = '32px Arial,sans-serif'
      ctx.fillStyle = ink
      ctx.fillText(slide[1], 68, 180, 878)
      ctx.fillText(slide[2], 68, 225, 878)
      const stroke = (color: string, ...pts: number[][]) => {
        ctx.strokeStyle = color
        ctx.lineWidth = 3
        ctx.beginPath()
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.stroke()
      }
      if (course === 'GVPT170') {
        const examples = [
          ['Representation', 'Voters', 'Elected officials', 'Constituencies'],
          ['Government', 'National', 'State', 'Local'],
          ['Transit', 'Federal grant', 'State match', 'Local route'],
        ][page]
        type(examples[0], 360, 314, 33, ink)
        stroke('#61666d', [484, 326], [484, 364])
        stroke('#61666d', [196, 393], [196, 364], [798, 364], [798, 393])
        stroke('#61666d', [484, 364], [484, 393])
        for (let i = 0; i < 3; i++) {
          ctx.textAlign = 'center'
          type(examples[i + 1], 196 + 301 * i, 440, 30, i === 1 ? red : ink)
          ctx.textAlign = 'left'
        }
      } else if (course === 'ECON200' || course === 'MATH140') {
        stroke(ink, [309, 271], [309, 458], [770, 458])
        if (course === 'ECON200') {
          stroke(red, [334, 440], [706, 282])
          stroke(ink, [334, 282], [706, 440])
          type('S', 718, 289, 27, red)
          type('D', 718, 439, 27, ink)
          type('P', 269, 286, 26, ink)
          type('Q', 775, 471, 26, ink)
        } else {
          const pts = Array.from({ length: 51 }, (_, i) => [310 + i * 7.7, 454 - 0.068 * i * i])
          stroke(ink, ...pts)
          stroke(red, [310, 497], [695, 327])
        }
      } else {
        type('1. Author and audience', 90, 337, 37, ink)
        type('2. Context and evidence', 90, 408, 37, ink)
      }
      type(course, 67, 513, 22, ink)
      type(String(page + 1), 922, 513, 22, ink)
    } else if (packing) {
      type('Questions?', 84, 293, 78, paper, true)
      type(course, 88, 378, 31, gold)
    }
    // Switch off the projector between sessions. In Tydings the teaching
    // wall itself is the projection surface and has no decorative frame.
    material.visible = !!active || code !== 'TYD'
    map.needsUpdate = true
  }
  update()
  return { material, map, update }
}
