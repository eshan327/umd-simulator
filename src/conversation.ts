import type { Classmate, createStudents } from './students'
import type { Walker } from './world'
import type { District } from './district'
import { climate } from './environment'
import { buildings, isOpen, type CampusBuilding } from './campus'
import { el, input, menu, value } from './menu'

const keys = ['Digit1', 'Digit2', 'Digit3', 'Digit4']
function hash(text: string) {
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}
const compass = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast']
type Point = { x: number; z: number }
const bearing = (a: Point, b: Point) =>
  compass[(Math.round((Math.atan2(b.z - a.z, b.x - a.x) * 4) / Math.PI) + 8) % 8]
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
type Memory = { met: number; asked?: string; lastPlace?: string }
const indoorDestinations = [
  {
    code: 'MCK',
    label: 'Fifth-floor stacks',
    floor: '5',
    landmark:
      'Take the elevator to 5. Turn right as you step out. The bookcases line both sides of the center aisle.',
  },
  {
    code: 'ESJ',
    label: 'ESJ 1202',
    floor: '1',
    landmark:
      'Use the columned Mall entrance. Turn left at the cross hall, then left into the classroom with round tables.',
  },
  {
    code: 'TYD',
    label: 'Tydings 0130',
    floor: 'G',
    landmark:
      'Take the stairs down to G. From the lobby, head down the main hall and turn left at the cross hall for the sloped auditorium.',
  },
]
export function conversation(
  player: Walker,
  students: ReturnType<typeof createStudents>,
  campus: District,
) {
  // Nothing in this map is written to browser storage or share links.
  const memories = new Map<string, Memory>()
  const talk = el('talk'),
    panel = el('dialogue'),
    replies = el('responses')
  let subject: Classmate | undefined,
    until = 0
  const synth = window.speechSynthesis
  const cancelVoice = () => {
    if (synth?.speaking || synth?.pending) synth.cancel()
  }
  function voice(p: Classmate, text: string) {
    cancelVoice()
    if (!input('voices').checked || !synth || !value('volume')) return
    const voices = synth
      .getVoices()
      .filter(
        (v) =>
          v.localService &&
          /^en[-_]/i.test(v.lang) &&
          !/novelty|bad news|good news|zarvox|organ|bubbles|whisper|trinoids|bells|boing|cellos|jester|junior|superstar|wobble|bahh/i.test(
            v.name,
          ),
      )
    if (!voices.length) return
    const id = hash(p.id)
    const line = new SpeechSynthesisUtterance(text)
    line.voice = voices[id % voices.length]
    line.pitch = 0.91 + (id % 16) / 100
    line.rate = 0.96 + ((id >> 4) & 7) * 0.023
    line.volume = (0.68 * value('volume')) / 100 / (1 + dist(player, p) * 0.15)
    synth.speak(line)
  }
  input('voices').onchange = cancelVoice
  input('volume').addEventListener('input', cancelVoice)
  document.addEventListener('visibilitychange', cancelVoice)
  function end() {
    if (subject) cancelVoice()
    subject = undefined
    panel.hidden = talk.hidden = true
    replies.replaceChildren()
  }
  function visible(p: Classmate) {
    const dx = p.x - player.x,
      dz = p.z - player.z,
      d = Math.hypot(dx, dz)
    if (d > 4.8 || -(dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) < d * 0.72) return false
    // Exclude endpoints, which can be inside a chair.
    for (let i = 0.55; i < d - 0.48; i += 0.24)
      if (player.blocked(player.x + (dx * i) / d, player.z + (dz * i) / d, 0.04)) return false
    return true
  }
  const nearest = () =>
    students
      .nearby()
      .filter(visible)
      .sort((a, b) => dist(player, a) - dist(player, b))[0]
  function choose(label: string, action: () => void) {
    const button = document.createElement('button')
    const k = document.createElement('kbd')
    k.textContent = String(replies.querySelectorAll('button').length + 1)
    button.append(k, label)
    button.onclick = action
    replies.append(button)
  }
  function reply(text: string, voiced = text) {
    const p = subject!
    until = performance.now() + 12500
    el('dialogue').querySelector('p')!.textContent = text
    students.greet(p.id)
    voice(p, voiced)
  }
  function direct(b: CampusBuilding, destination?: (typeof indoorDestinations)[number]) {
    const a = campus.exterior()
    memories.get(subject!.id)!.asked = destination?.label ?? b.name
    const prefix = campus.room ? 'Step out onto the Mall. ' : ''
    if (campus.room?.building === b) {
      if (destination && campus.room.floor === destination.floor) {
        const marker = campus.room.markers.find((m) =>
          m.label.includes(
            destination.code === 'TYD' ? 'Lecture hall' : destination.code === 'MCK' ? 'G – HD' : '1202',
          ),
        )
        if (marker) {
          const d = Math.round(dist(player, marker))
          const angle = Math.atan2(marker.x - player.x, player.z - marker.z) + player.yaw
          const direction = [
            'ahead',
            'ahead to your right',
            'to your right',
            'behind you on the right',
            'behind you',
            'behind you on the left',
            'to your left',
            'ahead to your left',
          ][(8 + (Math.round((angle * 4) / Math.PI) % 8)) % 8]
          reply(
            d < 4
              ? 'You’re here. This is ' + destination.label + '.'
              : 'You’re on the right floor. ' +
                  destination.label +
                  ' is ' +
                  direction +
                  ', about ' +
                  d +
                  ' metres away.',
          )
        } else reply(destination.landmark)
      } else reply(destination?.landmark ?? 'Right here! The elevators are off the main hall.')
      options()
      return
    }
    const route = students.directions(a.x, a.z, b.x, b.z)
    const next = route.find((p) => dist(a, p) > 8) ?? b
    let length = 0,
      prev: Point = a
    for (const p of [...route, b]) {
      length += dist(prev, p)
      prev = p
    }
    const first = length < 6 ? 'You’re at the entrance.' : 'Head ' + bearing(a, next) + ' from here.'
    const last =
      length < 6
        ? ''
        : ' Look for ' +
          b.name +
          ' about ' +
          Math.max(10, Math.round(length / 10) * 10) +
          ' metres away, to the ' +
          bearing(a, b) +
          '.'
    reply(
      prefix +
        first +
        last +
        (isOpen(b, climate.date, climate.hour)
          ? destination
            ? ' ' + destination.landmark
            : ''
          : ' It’s closed right now.'),
      prefix + first,
    )
    options()
  }
  function directions() {
    replies.replaceChildren()
    const select = document.createElement('select')
    select.setAttribute('aria-label', 'Ask for directions')
    buildings.forEach((b) => select.add(new Option(b.name, b.code)))
    indoorDestinations.forEach((d) => select.add(new Option(d.label, d.label)))
    replies.append(select)
    choose('Ask', () => {
      const destination = indoorDestinations[select.selectedIndex - buildings.length]
      direct(
        destination
          ? buildings.find((b) => b.code === destination.code)!
          : buildings[select.selectedIndex],
        destination,
      )
    })
    // Also offer quick choices without releasing pointer lock.
    for (const b of [buildings[0], buildings[4], buildings[10]]) choose(b.code, () => direct(b))
    until = performance.now() + 20000
  }
  function plans() {
    const p = subject!,
      friend = p.friend || 'my friend'
    const topic = p.course || 'my next class'
    const lines: Record<string, string> = {
      reading: 'Just a few more pages before I meet ' + friend + '.',
      studying: 'I’m trying to get ahead on the reading for ' + topic + '.',
      'playing catch': 'One more throw. We keep losing the disc in the sun.',
      'heading to class': 'I’ve got ' + topic + ' at ' + p.destination + '. I should get going!',
      'in class': 'Can we talk after ' + topic + '?',
      'walking together': 'We’re headed to ' + p.destination + '. Walk with us?',
      waiting: p.employee
        ? 'I’m on shift here. Which room are you looking for?'
        : p.transfer === 'lift'
          ? 'I’ll catch the next car. This one’s getting crowded.'
          : 'I’m waiting on ' + friend + '. We said we’d meet here.',
      'leaving class': 'Just got out of ' + topic + '. Next stop, ' + p.destination + '.',
      chatting: 'I’m catching up with ' + friend + '. It’s been a minute.',
      'taking a break':
        climate.sky === 'rain'
          ? 'I’m waiting out the rain.'
          : 'I’ve got ten minutes to myself for once.',
    }
    const line = lines[p.activity] ?? 'I’m on my way to ' + p.destination + '.'
    reply(line)
    if (p.activity === 'heading to class' || p.activity === 'in class') {
      replies.replaceChildren()
      until = performance.now() + 2900
    }
  }
  function options() {
    replies.replaceChildren()
    choose('How’s it going?', plans)
    choose('Directions', directions)
    choose('See you', () => {
      reply('See you around!')
      replies.replaceChildren()
      until = performance.now() + 1900
    })
  }
  function start() {
    if (subject) {
      end()
      return
    }
    if (talk.hidden) return
    const p = nearest()
    if (!p || menu.open) return
    subject = p
    const m = memories.get(p.id) ?? { met: 0 }
    const place = campus.room?.building.name ?? 'the Mall'
    panel.hidden = false
    talk.hidden = true
    panel.querySelector('strong')!.textContent = p.name
    const greeting = climate.hour < 12 ? 'Morning!' : climate.hour > 18 ? 'Evening!' : 'Hey!'
    const phrases = [
      greeting + ' I’m ' + p.name.split(' ')[0] + '.',
      'Hey, what’s up?',
      greeting + ' How’s your day going?',
      climate.sky === 'rain' ? 'Hey, stay dry out there!' : 'Hi there!',
    ]
    reply(
      m.asked
        ? 'Hey again! Did you find ' + m.asked + '?'
        : m.met
          ? m.lastPlace !== place
            ? 'Hey, I saw you at ' + m.lastPlace + ' earlier!'
            : 'Back again! How’s it going?'
          : p.employee
            ? 'Hey, I’m ' + p.name.split(' ')[0] + '. Need help finding a room?'
            : p.activity === 'heading to class'
              ? 'Hi! I’m on my way to ' + (p.course || 'class') + '. Walk with me?'
              : phrases[hash(p.id) % phrases.length],
    )
    memories.set(p.id, { met: m.met + 1, lastPlace: place })
    options()
  }
  talk.onclick = start
  function update(hidden: boolean) {
    if (hidden || !climate.busy) {
      end()
      return
    }
    if (subject) {
      const p = students.nearby().find((p) => p.id === subject!.id)
      if (performance.now() > until || !p || dist(player, p) > 7) {
        end()
        return
      }
      subject = p
      return
    }
    const p = nearest()
    talk.hidden = !p
    if (p) talk.querySelector('span')!.textContent = 'Talk to ' + p.name
  }
  function key(code: string) {
    if (!subject) return false
    if (code === 'Escape') {
      end()
      return true
    }
    const index = keys.indexOf(code)
    if (index < 0) return false
    replies.querySelectorAll('button')[index]?.click()
    return true
  }
  return { key, start, end, update }
}
