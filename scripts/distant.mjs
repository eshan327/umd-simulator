// Optional refresh for the distant scenery. No query runs in the browser or at build time.
// County Building Footprints, 2201 only. Retain height, roof and simplified outline.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { distant } = JSON.parse(readFileSync('src/extents.json', 'utf8'))
const {
  origin: [easting, northing],
  bounds: [west, south, east, north],
} = JSON.parse(readFileSync('study/data/grade.json', 'utf8'))
const envelope = [
  easting + distant.west,
  northing - distant.south,
  easting + distant.east,
  northing - distant.north,
].join(',')
const url =
  'https://gis.princegeorgescountymd.gov/arcgis/rest/services/Cultural/Cultural/MapServer/12/query?where=FEATURE_CODE%3D2201&geometry=' +
  envelope +
  '&geometryType=esriGeometryEnvelope&inSR=6487&spatialRel=esriSpatialRelIntersects&outFields=HEIGHT,ROOF_TYPE,FEATURE_CODE&returnGeometry=true&outSR=6487&geometryPrecision=2&f=json'
const data = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], 'utf8'))
  : await (await fetch(url)).json()
assert.equal(data.spatialReference.latestWkid, 6487)
assert(!data.exceededTransferLimit)
const buildings = []
const study = JSON.parse(readFileSync('study/data/buildings.json', 'utf8'))
const near = study.flatMap((b) => b.xy[0])
const rounded = (x) => Math.round(x * 10) / 10
for (const { attributes, geometry } of data.features) {
  const pts = geometry.rings[0].slice(0, -1).map(([x, n]) => [rounded(x - easting), rounded(northing - n)])
  if (pts.some(([x, z]) => x >= west && x <= east && z >= -north && z <= -south)) continue
  if (pts.some(([x, z]) => near.some(([i, j]) => Math.hypot(x - i, z + j) < 1.1))) continue
  const area =
    Math.abs(
      pts.reduce(
        (s, [x, z], i) => s + x * pts[(i + 1) % pts.length][1] - z * pts[(i + 1) % pts.length][0],
        0,
      ),
    ) * 0.5
  if (area < 100 || attributes.HEIGHT < 7) continue
  buildings.push({
    h: rounded(attributes.HEIGHT * 0.3048),
    gable: attributes.ROOF_TYPE === 'Gable',
    outer: pts,
  })
}
assert(buildings.length > 50 && buildings.length < 500)
writeFileSync('src/skyline.json', JSON.stringify(buildings) + '\n')
console.log('Distant structures', buildings.length)
