// Offline crosswalk. This reads previously published project metadata, never
// private inventory rows, source photographs or floor drawings.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { buildings } from '../src/campus.ts'
import { floorRooms } from '../src/roomCatalog.ts'
import { program } from '../src/interiorProgram.ts'
import { shellBuilding } from '../src/facades.ts'
import { mallBaseline } from './mall-baseline.mjs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const data = (path) => JSON.parse(read(path))
const sources = data('reconstruction/evidence-sources.json')
const reportPath = 'reconstruction/evidence-inventory.json'
const footprints = data('study/data/buildings.json')
const shells = data('study/data/shells.json')
const {
  origin: [e0, n0],
} = data('study/data/grade.json')
const links = data('reconstruction/registration-962e07f.json').links
const facade = read('docs/facade-pass.md').split('\n')
const deskRows = read('docs/student-desks.md').split('\n')
function guides(code) {
  const lines =
    code === 'MCK'
      ? read('docs/library-rooms.md').split('\n')
      : code === 'SSU'
        ? read('docs/stamp-evidence.md')
            .split('\n')
            .filter((line) => line.includes('stamp.umd.edu/'))
        : deskRows.filter((row) => row.startsWith('| **' + code + ' ·'))
  if (code === 'ESJ') lines.push(...read('docs/esj-plan.md').split('\n'))
  const urls = new Set(
    lines.flatMap((line) => [...line.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1])),
  )
  if (code === 'SSU') {
    for (const url of urls) if (new URL(url).hostname !== 'stamp.umd.edu') urls.delete(url)
    urls.add('https://stamp.umd.edu/visit/building_map')
  }
  if (code === 'ESJ') urls.add('https://provost.umd.edu/resources/esjaccess')
  if (code === 'MCK') urls.add('https://mapcollection3d.umd.edu/')
  assert(urls.size, 'Missing public directory references for ' + code)
  return [...urls]
}
const inventory = read('docs/room-photos.md')
const catalog = [
  ...inventory.matchAll(
    /^\| \[([A-Z]+) ([^\]]+)\]\((https:\/\/25live\.collegenet\.com\/pro\/umd#!\/home\/location\/\d+\/details)\) \| ([\d,]+) \| (.+)$/gm,
  ),
].map(([, code, number, url, count, text]) => ({
  code,
  number,
  url,
  places: Number(count.replaceAll(',', '')),
  photo: !text.includes('**No photo**'),
}))
assert.equal(
  catalog.length,
  inventory.split('\n').filter((row) => row.startsWith('| [') && row.includes('25live.collegenet.com'))
    .length,
  'Unparsed 25Live rows',
)
assert.equal(
  new Set(catalog.map((c) => c.code + ' ' + c.number)).size,
  catalog.length,
  'Duplicate 25Live address',
)
assert.equal(new Set(catalog.map((c) => c.url)).size, catalog.length, 'Duplicate 25Live record')
assert.deepEqual(
  Object.keys(sources).sort(),
  buildings.map((b) => b.code).sort(),
  'Add or retire a source record for the changed campus roster',
)
assert.equal(
  new Set(Object.values(sources).map((b) => b.imapObject)).size,
  buildings.length,
  'Duplicate state roofline assignment',
)
for (const { code } of catalog) assert(sources[code], 'Unknown catalog building ' + code)

function facadeLinks(code, id) {
  if (code === 'SSU')
    return [
      'https://facilities.umd.edu/sites/default/files/styles/optimized/public/UMDBuildings/163.jpg?itok=MOKZU7BD',
      'https://stamp.umd.edu/visit/building_map',
      'https://conferences.sigcomm.org/hotnets/2025/imgs/UMD_stamp.jpg',
    ]
  const row = facade.find((s) => s.startsWith('| [') && s.includes(' · ' + code + ']('))
  assert(row, 'Missing facade reference row ' + code)
  const urls = [...row.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1])
  assert.equal(urls.length, 4, 'Check reference columns ' + code)
  assert(
    urls[0].endsWith('bldg-' + id) && urls[1].includes('/' + id + '.jpg'),
    'Wrong Facilities identifier ' + code,
  )
  return [urls[1].replace('www.facilities.', 'facilities.'), urls[2], urls[3]]
}
function geometry(b, ref) {
  const points = ref.footprints.flatMap((id) => {
    if (b.code === 'SSU') {
      assert.equal(id, 1257947)
      const proxy = data('src/skyline.json').filter(
        ({ outer }) =>
          outer.some(([x, z]) => x === -160 && z === -207.8) &&
          outer.some(([x, z]) => x === -256.5 && z === -293.3),
      )
      assert.equal(proxy.length, 1, 'Stamp proxy ownership changed')
      return proxy[0].outer.map(([x, z]) => [x, -z])
    }
    const f = footprints.find((p) => p.id === id)
    assert(f, 'Missing footprint ' + id)
    return f.xy[0]
  })
  const x = points.map((p) => p[0]),
    n = points.map((p) => p[1])
  const bbox = [
    e0 + Math.floor(Math.min(...x)) - 10,
    n0 + Math.floor(Math.min(...n)) - 10,
    e0 + Math.ceil(Math.max(...x)) + 10,
    n0 + Math.ceil(Math.max(...n)) + 10,
  ]
  const models = ref.shells.map((id) => {
    const shell = shells.find((s) => s.id === id)
    assert(shell, 'Unknown local county 3D model ' + id)
    assert(
      shell.xyz.some((v, i) => i % 3 === 2 && shellBuilding(id, v) === b.code),
      'Check 3D model ownership for ' + b.code,
    )
    return { id, lod: shell.lod, source: shell.source }
  })
  if (links[b.code]) assert(ref.footprints.includes(links[b.code]), 'Check registration link for ' + b.code)
  return {
    footprintSource:
      b.code === 'SSU' ? 'live county layer 12, existing skyline proxy' : '2023 county study extract',
    footprintIds: ref.footprints,
    models,
    archiveOnly: ref.archiveOnly ?? [],
    sharedWith: Object.entries(sources)
      .filter(([code, p]) => code !== b.code && p.shells.some((id) => ref.shells.includes(id)))
      .map(([c]) => c),
    imapObject: ref.imapObject,
    imapRecord:
      'https://mdgeodata.md.gov/imap/rest/services/Structure/MD_CampusFacilities/FeatureServer/2/query?where=BUILDINGID%3D%27' +
      b.id +
      '%27&outFields=OBJECTID,BUILDINGID,NAME&returnGeometry=false&f=pjson',
    aerialView:
      'https://mdgeodata.md.gov/Imagery/rest/services/SixInch/SixInchImagery/ImageServer/exportImage?bbox=' +
      bbox.join(',') +
      '&bboxSR=6487&imageSR=6487&size=' +
      [(bbox[2] - bbox[0]) * 6, (bbox[3] - bbox[1]) * 6].join(',') +
      '&format=jpg&f=image',
  }
}
const entries = buildings.map((b) => {
  const { code, id } = b,
    ref = sources[code]
  assert.equal(ref.id, id, 'Changed building id for ' + code)
  assert(ref.observed?.trim() && ref.next?.trim(), 'Missing visual observation or follow-up ' + code)
  const [photo, context, alternate] = facadeLinks(code, id)
  const local = catalog.filter((c) => c.code === code)
  const classes = new Map()
  const floors = b.floors.map((floor) => {
    const plan = program(b, floor)
    const halls = Object.values(plan.halls ?? {}).filter((h) => h?.number)
    const teaching = [...halls, ...plan.rooms.flatMap((r) => r.teaching ?? [])]
    for (const room of teaching) {
      assert(!classes.has(room.number), 'Repeated classroom ' + code + ' ' + room.number)
      classes.set(room.number, floor)
    }
    const rooms = floorRooms(b, floor)
    return {
      floor,
      destinations: rooms.length,
      numbered: rooms.filter((r) => r.number).length,
      teaching: teaching.length,
    }
  })
  const rows = local.map(({ code: _, ...r }) => ({ ...r, modeledFloor: classes.get(r.number) ?? null }))
  const withoutRecord = [...classes.keys()].filter((n) => !local.some((r) => r.number === n))
  const withoutPhoto = rows.filter((r) => r.modeledFloor !== null && !r.photo).map((r) => r.number)
  return {
    code,
    id,
    name: b.name,
    floors,
    facilities: 'https://facilities.umd.edu/info-resources/building-inventory/bldg-' + id,
    guides: guides(code),
    floorEvidence:
      code === 'SSU' ? 'docs/stamp-interior.md' : 'docs/floor-audit.md#' + code.toLowerCase(),
    earlierInventory: mallBaseline[code] ?? null,
    exterior: {
      photo,
      observed: ref.observed,
      context,
      alternate,
      alternateReview: code === 'MCK' ? 'HTTP 403' : 'viewed',
    },
    quietSpaces: Object.entries(ref.quietSpaces ?? {}).map(([file, observed]) => ({
      url: 'https://www.ugst.umd.edu/quietspaces/assets/images/' + file,
      observed,
    })),
    geometry: geometry(b, ref),
    catalog: { teachingRooms: classes.size, withoutRecord, withoutPhoto, records: rows },
    next: ref.next,
  }
})
const flat = entries.flatMap((b) => b.catalog.records)
const sum = (fn) => entries.reduce((n, b) => n + fn(b), 0)
const quietPhotos = entries.flatMap((b) => b.quietSpaces.map((p) => p.url))
assert.equal(
  new Set(quietPhotos).size,
  quietPhotos.length,
  'Do not count a repeated guide image as independent support',
)
const result = {
  reviewDate: '2026-12-20',
  scope:
    'Public references for modeled buildings. Observations, provenance, limitations and usage rights in docs/evidence-inventory.md.',
  stateCredit:
    'State of Maryland, MD iMAP and UMD Facilities Management. Metadata for the original rooflines is linked in the source guide. Object IDs are lookup hints only.',
  countyCredit:
    'Prince George’s County Planning Department, CC BY 4.0. See study/SOURCES.md for transformations.',
  county3D: 'https://gisdata.pgplanning.org/data/FGDB/Building_2020_3D_Py.zip',
  countyFootprints: 'https://gisdata.pgplanning.org/data/FGDB/Building_2023_Py.zip',
  stampFootprint: 'https://gis.princegeorgescountymd.gov/arcgis/rest/services/Cultural/Cultural/MapServer/12',
  guestSearch: 'https://25live.collegenet.com/pro/umd#!/home/search/location/list',
  totals: {
    buildings: entries.length,
    floors: sum((b) => b.floors.length),
    destinations: sum((b) => b.floors.reduce((n, f) => n + f.destinations, 0)),
    facilitiesPhotos: entries.filter((b) => b.exterior.photo).length,
    alternatePhotosViewed: entries.filter((b) => b.exterior.alternateReview === 'viewed').length,
    quietSpacesPhotos: quietPhotos.length,
    catalogRecords: flat.length,
    catalogWithPhoto: flat.filter((r) => r.photo).length,
    teachingRooms: sum((b) => b.catalog.teachingRooms),
    teachingWithPhoto: flat.filter((r) => r.photo && r.modeledFloor !== null).length,
    archive3DShells: new Set(
      entries.flatMap((b) => [...b.geometry.models, ...b.geometry.archiveOnly].map((m) => m.id)),
    ).size,
    local3DShells: new Set(entries.flatMap((b) => b.geometry.models.map((m) => m.id))).size,
  },
  gaps: {
    noArchiveCounty3D: entries
      .filter((b) => !b.geometry.models.length && !b.geometry.archiveOnly.length)
      .map((b) => b.code),
    noLocalCounty3D: entries.filter((b) => !b.geometry.models.length).map((b) => b.code),
    alternateUnverified: entries.filter((b) => b.exterior.alternateReview !== 'viewed').map((b) => b.code),
    noCatalogRows: entries.filter((b) => !b.catalog.records.length).map((b) => b.code),
    modeledWithoutCatalog: entries.flatMap((b) => b.catalog.withoutRecord.map((n) => b.code + ' ' + n)),
    modeledWithoutCatalogPhoto: entries.flatMap((b) => b.catalog.withoutPhoto.map((n) => b.code + ' ' + n)),
    unmodeledCatalog: entries.flatMap((b) =>
      b.catalog.records.filter((r) => r.modeledFloor === null).map((r) => b.code + ' ' + r.number),
    ),
  },
  entries,
}
const args = process.argv.slice(2)
const file = JSON.stringify(result, null, 2) + '\n'
const mode = args[0] ?? '--check'
if (mode === '--check-imap') {
  assert(args.length === 2, 'Expected a locally saved iMAP FeatureServer 2 query response')
  const { features } = JSON.parse(readFileSync(args[1], 'utf8'))
  assert(Array.isArray(features), 'Expected a JSON FeatureServer response')
  for (const b of entries) {
    const matching = features.filter((f) => f.attributes.BUILDINGID === b.id)
    assert.equal(matching.length, 1, 'Missing or ambiguous BUILDINGID ' + b.id)
    assert.equal(matching[0].attributes.OBJECTID, b.geometry.imapObject, 'iMAP object changed for ' + b.code)
    console.log(b.code, b.id, matching[0].attributes.NAME)
  }
} else if (mode === '--building') {
  assert(args.length === 2, 'Expected one campus code')
  const b = entries.find((b) => b.code === args[1]?.toUpperCase())
  assert(b, 'Unknown campus code')
  console.log(JSON.stringify(b, null, 2))
} else {
  assert(
    ['--write', '--check'].includes(mode) && args.length <= 1,
    'Usage: --check, --write, --building CODE or --check-imap FILE',
  )
  if (mode === '--write') writeFileSync(new URL(reportPath, root), file)
  else
    assert(
      read(reportPath) === file,
      'Evidence drift. Review the changed source links or room counts, then run node scripts/evidence-inventory.mjs --write.',
    )
  console.log(result.totals)
  for (const [kind, keys] of Object.entries(result.gaps)) console.log(kind, keys.join(', ') || 'none')
}
