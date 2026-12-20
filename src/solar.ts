// Approximate NOAA fractional-year solar position. X points east, Z south.
// The civil-time offset is resolved against College Park, never the player's zone.
const local = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  hour: '2-digit',
})
const radians = Math.PI / 180
const latitude = 38.986 * radians,
  longitude = -76.942
const sinLat = Math.sin(latitude),
  cosLat = Math.cos(latitude)
let lastDate = '',
  lastHour = -1,
  day = 0,
  yearDays = 365,
  offset = -5
export function solar(
  date: string,
  hour: number,
  out: { set: (x: number, y: number, z: number) => unknown },
) {
  if (date !== lastDate || Math.floor(hour) !== lastHour) {
    const stamp = Date.parse(date + 'T00:00:00Z'),
      year = new Date(stamp).getUTCFullYear()
    day = (stamp - Date.UTC(year, 0, 1)) / 86400000
    yearDays = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
    lastDate = date
    lastHour = Math.floor(hour)
    const utc = lastHour + 5
    offset = Number(local.format(stamp + utc * 3600000)) - utc
    if (offset < -12) offset += 24
  }
  const gamma = (2 * Math.PI * (day + (hour - 12) / 24)) / yearDays
  const c = Math.cos(gamma),
    s = Math.sin(gamma),
    cc = Math.cos(2 * gamma),
    ss = Math.sin(2 * gamma)
  const minutes = 229.18 * (0.000075 + 0.001868 * c - 0.032077 * s - 0.014615 * cc - 0.040849 * ss)
  const decl =
    0.006918 -
    0.399912 * c +
    0.070257 * s -
    0.006758 * cc +
    0.000907 * ss -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)
  const hourAngle = ((hour - offset - 12) * 15 + longitude + minutes / 4) * radians
  const projected = Math.cos(decl) * Math.cos(hourAngle)
  const up = sinLat * Math.sin(decl) + cosLat * projected
  out.set(-Math.cos(decl) * Math.sin(hourAngle), up, sinLat * projected - cosLat * Math.sin(decl))
  return up
}

// College Park always has an evening crossing between noon and midnight.
// Bisect at half-minute boundaries to round once, in local civil time.
export function sunsetMinute(date: string) {
  const horizon = Math.sin(-0.833 * radians) // center of the sun, level horizon
  const discard = { set() {} }
  let lo = 12 * 60,
    hi = 24 * 60 - 1
  while (lo < hi) {
    const minute = Math.floor((lo + hi) / 2)
    if (solar(date, (minute + 0.5) / 60, discard) > horizon) lo = minute + 1
    else hi = minute
  }
  return lo
}
