import type { Student } from './studentLife.ts'

// Student trips are sampled on the campus clock. Only an actual interruption
// adds state. A conversation or missed car costs the student time until they
// can absorb the delay at the next stop. No per-frame replay on a long skip.
type Delay = { start: number; resume: number; behind: number; recover: number }
export function journeys() {
  const delays = new Map<string, Delay>()
  let now = 0
  let midnight = 0
  let currentDate = ''
  let frozen = false
  function advance(date: string, seconds: number) {
    if (frozen) return now
    if (currentDate !== date) {
      currentDate = date
      midnight = Date.parse(date + 'T00:00Z') / 1000
    }
    now = midnight + seconds
    for (const [id, d] of delays) if (now >= d.recover + d.behind) delays.delete(id)
    return now
  }
  function lag(d: Delay) {
    return Math.max(0, d.behind - Math.max(0, d.resume - now) - Math.max(0, now - d.recover))
  }
  function pause(person: Student, duration: number) {
    if (frozen || duration <= 0) return
    const prior = delays.get(person.id)
    const offset = prior ? lag(prior) : 0
    const start = now - offset
    const resume = Math.max(prior?.resume ?? now, now + duration)
    const behind = resume - start
    // Recover while studying, waiting in a room or off campus. Never
    // fast-forward through a visible journey to satisfy an appointment.
    const next = person.stops.find((s) => s.from + midnight > start && s.to - s.from > 240 + behind)
    const recover = next ? next.from + midnight + behind + 110 : midnight + 86400 + 600
    delays.set(person.id, { start, resume, behind, recover })
  }
  function localTime(person: Student) {
    const delay = delays.get(person.id)
    return now - midnight - (delay ? lag(delay) : 0)
  }
  return {
    advance,
    localTime,
    pause,
    paused: (person: Student) => (delays.get(person.id)?.resume ?? 0) > now,
    preview(value: boolean) {
      frozen = value
    },
    jump(mode: 'forward' | 'rewind' | 'share') {
      frozen = false
      if (mode !== 'forward') delays.clear()
    },
  }
}
