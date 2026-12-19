export type Facade = {
  code: string
  floor?: string
  name: string
  x: number
  z: number
  angle: number
  width: number
  eave: number
  ridge: number
  columns: number
  depth: number
  style?: 'brick' | 'fluted' | 'lintel' | 'glass' | 'arcade' | 'flat'
  steps?: number
}
const north = Math.PI / 2 + 0.024,
  south = -Math.PI / 2 + 0.024
// The origin of each section is the centre of its surveyed gable. Heights are in the grade grid datum.
export const fronts: Facade[] = [
  {
    code: 'ADM',
    name: 'THOMAS V. MILLER, JR. ADMINISTRATION BUILDING',
    x: 204.4,
    z: -5.2,
    angle: Math.PI + 0.022,
    width: 14.77,
    eave: 12.08,
    ridge: 15.11,
    columns: 6,
    depth: 4.85,
  },
  {
    code: 'KEY',
    name: 'FRANCIS SCOTT KEY HALL',
    x: -72.1,
    z: 80.37,
    angle: north,
    width: 15.56,
    eave: 22.1,
    ridge: 25.8,
    columns: 6,
    depth: 2.3,
  },
  {
    code: 'WDS',
    name: 'WOODS HALL',
    x: 36.9,
    z: 77.9,
    angle: north,
    width: 13.49,
    eave: 17.5,
    ridge: 19.7,
    columns: 6,
    depth: 2.34,
  },
  {
    code: 'SYM',
    name: 'SYMONS HALL',
    x: 126.73,
    z: -84.4,
    angle: south,
    width: 9.72,
    eave: 15.1,
    ridge: 18.5,
    columns: 6,
    depth: 1.9,
  },
  {
    code: 'HJP',
    name: 'H. J. PATTERSON HALL',
    x: -82.36,
    z: -88.9,
    angle: south,
    width: 10.64,
    eave: 27,
    ridge: 30.4,
    columns: 6,
    depth: 2.08,
  },
  {
    code: 'JMZ',
    name: 'JUAN RAMON JIMENEZ HALL',
    x: -198.1,
    z: -72.36,
    angle: south,
    width: 11.8,
    eave: 28.2,
    ridge: 32.2,
    columns: 4,
    depth: 2.08,
  },
  {
    code: 'CHC',
    name: 'CHINCOTEAGUE HALL',
    x: -195.95,
    z: 72.4,
    angle: north,
    width: 11.79,
    eave: 28.5,
    ridge: 31.9,
    columns: 4,
    depth: 2.49,
    style: 'arcade',
    steps: 9,
  },
  {
    code: 'MMH',
    name: 'MARIE MOUNT HALL',
    x: 130.36,
    z: 76.4,
    angle: north,
    width: 10.7,
    eave: 14.8,
    ridge: 19.08,
    columns: 4,
    depth: 1.85,
  },
  {
    code: 'ESJ',
    name: 'EDWARD ST. JOHN LEARNING AND TEACHING CENTER',
    x: 32,
    z: -81.22,
    angle: south,
    width: 12.88,
    eave: 18.77,
    ridge: 21.7,
    columns: 6,
    depth: 2.24,
    style: 'fluted',
  },
  {
    code: 'TYD',
    name: 'MILLARD E. TYDINGS',
    x: -151,
    z: 117.48,
    angle: north,
    width: 9.48,
    eave: 28.827,
    ridge: 31.3,
    columns: 4,
    depth: 2.22,
    style: 'flat',
    steps: 5,
  },
  {
    code: 'MIT',
    name: 'CLARENCE M. MITCHELL, JR. BUILDING',
    x: 239,
    z: -70.75,
    angle: south,
    width: 15.36,
    eave: 10.23,
    ridge: 14.8,
    columns: 4,
    depth: 2.39,
    style: 'lintel',
    steps: 3,
  },
  {
    code: 'LEE',
    name: 'LEE BUILDING',
    x: 242,
    z: 57.19,
    angle: north,
    width: 12.41,
    eave: 11.14,
    ridge: 13.6,
    columns: 6,
    depth: 1.93,
    style: 'lintel',
    steps: 3,
  },
  {
    code: 'TLF',
    name: 'TALIAFERRO BUILDING',
    x: -71,
    z: 142.64,
    angle: south,
    width: 14.57,
    eave: 25.47,
    ridge: 28.52,
    columns: 6,
    depth: 2.08,
    style: 'flat',
  },
  {
    code: 'SKN',
    name: 'SKINNER BUILDING',
    x: 38,
    z: 141,
    angle: south + 0.01,
    width: 15.04,
    eave: 24.255,
    ridge: 27,
    columns: 6,
    depth: 2.06,
    style: 'brick',
  },
  // The recessed wings are set back about two metres from the main south face.
  {
    code: 'ESJ',
    floor: 'Loft',
    name: '',
    x: 21,
    z: -83.28,
    angle: south,
    width: 4.34,
    eave: 0,
    ridge: 0,
    columns: 0,
    depth: 1.47,
    style: 'glass',
    steps: 2,
  },
  {
    code: 'ESJ',
    floor: 'G',
    name: '',
    x: 44,
    z: -83.63,
    angle: south,
    width: 4.34,
    eave: 0,
    ridge: 0,
    columns: 0,
    depth: 1.47,
    style: 'glass',
    steps: 2,
  },
]

/** A single metre section for the porch, its supporting pavement and the walk collision. */
export function stairSection(entry: Facade, ground: (x: number, z: number) => number) {
  const { x, z, angle, width, depth } = entry
  const c = Math.cos(angle),
    s = Math.sin(angle),
    miller = entry.code === 'ADM'
  const span = width / 2,
    apron = miller ? 0 : depth + 0.15
  const back = apron - depth,
    front = apron - 0.2
  const count = entry.steps ?? (miller ? 7 : 4),
    run = 0.37 * count
  const stepEnd = apron + 0.44 + run
  const base = ground(x + c * stepEnd, z - s * stepEnd)
  const rise = 0.14,
    upper = base + count * rise
  const radiusOffset = entry.code === 'MIT' ? 0.43 : 0
  return {
    x,
    z,
    c,
    s,
    miller,
    span,
    apron,
    back,
    front,
    count,
    run,
    stepEnd,
    base,
    rise,
    upper,
    radiusOffset,
  }
}
export function toe(p: ReturnType<typeof stairSection>, v: number) {
  return p.stepEnd + p.radiusOffset * Math.max(0, 1 - (v / p.span) ** 2)
}
