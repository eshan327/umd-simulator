// Generate a local contact sheet of the actual WebGL captures. The captures
// and this report stay out of the deployed game. Later runs replace older views.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { relative, resolve, dirname } from 'node:path'
import { buildings } from '../src/campus.ts'
import { program } from '../src/interiorProgram.ts'

const root = 'https://eshan327.github.io/umd-simulator/'
const output = resolve(process.env.REPORT || 'test-results/campus.html')
const roomPhotos = readFileSync(new URL('../docs/room-photos.md', import.meta.url), 'utf8')
const photos = new Map(
  [...roomPhotos.matchAll(/\[(\w+ \w+)\]\((https:\/\/25live\.collegenet\.com\/[^)]+)\)/g)].map((m) => [
    m[1],
    m[2],
  ]),
)
const data = new Map()
const sources = process.argv.slice(2)
if (!sources.length) throw Error('Supply at least one directory from tests/survey.mjs')
for (const folder of sources) {
  const links = JSON.parse(readFileSync(resolve(folder, 'links.json'), 'utf8'))
  for (const [name, view] of Object.entries(links)) {
    const file = resolve(folder, name + '.jpg')
    if (!existsSync(file)) throw Error('Missing capture ' + file)
    const [kind, id, ...parts] = name.split('-')
    const [x, z, , , , , , , , , , building, floor] = view.slice('#view=v2,'.length).split(',')
    const b = buildings.find((b) => b.code === (building || id))
    const group = b?.code ?? 'Mall'
    const programHere = b && floor && program(b, floor)
    const room = parts.join(' ')
    const spot = programHere && kind === 'bay' && programHere.slots[Number(parts.at(-1)) - 1]
    const labels = {
      landing: 'Landing',
      bay: spot?.title,
      suite: programHere && programHere.plan.suites.find((v) => v.number === room)?.title,
      room,
      stop: room,
      studio: 'Studio ' + room,
      huddle: 'Huddle ' + id,
      front: 'Approach',
      lobby: 'Entrance hall',
      hall: 'Cross hall',
      side: 'From the ' + room,
      site:
        'Overhead · ' +
        Math.abs(+x) +
        ' m ' +
        (+x < 0 ? 'west' : 'east') +
        ', ' +
        Math.abs(+z) +
        ' m ' +
        (+z < 0 ? 'north' : 'south'),
      roof: 'Roofscape',
      walk: {
        upper: 'Upper lawn',
        lower: 'Lower cascade',
        sundial: 'Sundial',
        steps: 'Library steps',
        walk: 'Tree walk',
        east: 'East lawn',
      }[id],
    }
    if (!labels[kind]) throw Error('Unknown view ' + name)
    const title = [b && group, floor && 'Floor ' + floor, labels[kind] || name].filter(Boolean).join(' · ')
    const section = !floor
      ? 'Grounds'
      : kind === 'room'
        ? 'Classrooms'
        : kind === 'landing' || kind === 'hall' || kind === 'lobby'
          ? 'Circulation'
          : 'Other spaces'
    const photo = photos.get(group + ' ' + room)
    const fileLink = relative(dirname(output), file)
    const order = b
      ? 10 + buildings.indexOf(b) * 100 + Math.max(-1, b.floors.indexOf(floor))
      : kind === 'site'
        ? 2000
        : 0
    data.set(name, { name, group, section, title, view, photo, fileLink, order })
  }
}
const items = [...data.values()].sort((a, b) => a.order - b.order)
function esc(s) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
}
const tag = (key, label) => '<option value="' + esc(key) + '">' + esc(label) + '</option>'
const sections = [...new Set(items.map((i) => i.section))]
const outputHtml = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>McKeldin Mall · Visual survey</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#222421;background:#f5f4ef;font:15px/1.45 system-ui,sans-serif}
header,main,nav{padding:0 4vw}header{margin:40px 0 19px}h1{margin:0;font:normal clamp(30px,4vw,55px) Georgia,serif;letter-spacing:-.03em}p{max-width:66ch;margin:9px 0;color:#494b46}
nav{background:#f5f4ef;position:sticky;top:0;padding-block:13px;border-block:1px solid #c9cac3;display:flex;gap:14px;flex-wrap:wrap;align-items:baseline;z-index:2}
input,select{padding:7px;border:1px solid #bdbeb5;background:white;color:inherit;font:inherit;max-width:100%}
output{margin-left:auto;font-variant-numeric:tabular-nums}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,350px),1fr));gap:27px 16px;margin:23px 0 55px}
figure{margin:0}img{display:block;width:100%;height:auto;aspect-ratio:1.6;background:#dedfd8}figcaption{margin-top:8px;display:flex;flex-wrap:wrap;gap:3px 16px;font-size:14px}strong{font-weight:550;margin-right:auto}a{color:#842521;text-underline-offset:3px}a:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #ac3129}
</style>
<header><h1>McKeldin Mall</h1><p>Open a capture to see it full size, or choose Visit to load that view in the game. These are simulated views. A 25Live link opens the corresponding university record.</p></header>
<nav aria-label="Filter photographs">
<select id="building" aria-label="Building"><option value="">Whole district</option>${tag('Mall', 'Mall grounds')}${buildings.map((b) => tag(b.code, b.code + ' · ' + b.name)).join('')}</select>
<select id="section" aria-label="Type of view"><option value="">All views</option>${sections.map((s) => tag(s, s)).join('')}</select>
<input type="search" id="search" placeholder="Room, floor or feature" aria-label="Room, floor or feature">
<output aria-live="polite"></output></nav>
<main>${items.map(({ title, group, section, fileLink, view, photo }) => `<figure data-building="${esc(group)}" data-section="${esc(section)}"><a href="${esc(fileLink)}"><img loading="lazy" width="800" height="500" alt="${esc(title)}" src="${esc(fileLink)}"></a><figcaption><strong>${esc(title)}</strong>${photo ? '<a href="' + esc(photo) + '">25Live</a>' : ''}<a href="${root + esc(view)}">Visit</a></figcaption></figure>`).join('\n')}</main>
<script>
const fields=[...document.querySelectorAll('select,input')], frames=[...document.querySelectorAll('figure')];
const filter=()=>{
 const [building,section,q]=fields.map(f=>f.value);let count=0;
 for(const f of frames){
   f.hidden=!!(building&&building!==f.dataset.building||section&&section!==f.dataset.section||!q.trim().toLowerCase().split(/ +/).every(s=>f.querySelector('strong').textContent.toLowerCase().includes(s)));
   count+=!f.hidden;
 }
 document.querySelector('output').textContent=count+' of '+frames.length+' views';
};
for(const field of fields)field.oninput=()=>{filter();scrollTo(0,0)};
filter()
</script></html>`
writeFileSync(output, outputHtml)
console.log(
  output,
  items.length,
  sections.map((s) => [s, items.filter((i) => i.section === s).length]),
)
