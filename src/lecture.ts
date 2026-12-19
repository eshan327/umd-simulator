import * as T from 'three'
import { climate } from './environment'
import { todaysMeetings } from './studentCourses'

// Original classroom examples. These slides are not actual course materials.
const topics: Record<string, string[][]> = {
  GVPT170: [
    ['Who gets represented?', 'Start with a local issue.', 'Who has the power to act?'],
    ['Dividing power', 'Which decisions belong to the states?', 'Where does Congress come in?'],
    ['A campus case study', 'Imagine a new transit line.', 'Which levels of government could help?'],
  ],
  ECON200: [
    ['A market for coffee', 'Start with a single campus café.', 'How many drinks would you buy at $4?'],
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
    const page = active ? Math.floor(((minute - active.start) * 3) / (active.end - active.start)) : 0
    lectern.course = course
    const key = course + '-' + page
    if (key === lastSlide) return
    lastSlide = key
    const slide = topics[course]?.[page]
    const background = slide ? paper : ink
    rect(0, 0, 1024, 552, background)
    rect(0, 0, 1024, 12, gold)
    if (slide) {
      type(course, 52, 82, 36, red)
      type(code + '  /  ' + room, 782, 80, 28, ink)
      rect(52, 112, 920, 2, '#aca69c')
      type(slide[0], 52, 228, 68, ink, true)
      type(slide[1], 52, 325, 38, ink)
      type(slide[2], 52, 387, 38, ink)
      for (let n = 0; n < 3; n++) rect(52 + n * 82, 493, 72, 7, n <= page ? red : '#c4beb6')
      type(String(page + 1) + '  /  3', 890, 504, 23, ink)
    } else {
      type('UNIVERSITY OF MARYLAND', 52, 87, 30, gold)
      type(code + '  ' + room, 48, 288, 97, paper, true)
      type('College Park', 54, 357, 38, paper)
      rect(52, 469, 920, 2, gold)
      for (let k = 0; k < 6; k++) {
        const x = 622 + k * 56
        rect(x, 260, 22, 133, paper)
        rect(x - 6, 251, 34, 9, paper)
        rect(x - 5, 393, 32, 9, paper)
      }
      for (let k = 0; k < 3; k++) rect(599 - k * 10, 408 + k * 10, 348 + k * 20, 6, gold)
      ctx.strokeStyle = paper
      ctx.lineWidth = 10
      ctx.beginPath()
      ctx.moveTo(585, 230)
      ctx.lineTo(773, 156)
      ctx.lineTo(961, 230)
      ctx.closePath()
      ctx.stroke()
    }
    map.needsUpdate = true
  }
  update()
  return { material, map, update }
}
