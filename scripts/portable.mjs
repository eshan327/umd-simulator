// Export a standalone file for desktop browsers. No server, worker fetches
// from disk, or wider file permissions are needed.
import { build } from 'vite'
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname } from 'node:path'

const { output } = await build({
  configFile: false,
  publicDir: false,
  base: './',
  logLevel: 'error',
  build: {
    write: false,
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  json: { stringify: true },
})
const bundle = output.filter((item) => item.type === 'chunk')
if (bundle.length !== 1) throw Error('Expected a single module')
const css = output.find((item) => item.fileName.endsWith('.css')).source
const text = (file) => readFileSync(file, 'utf8')
const data = (file, mime) => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
const types = {
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
}
const files = {}
for (const file of readdirSync('public/assets', { recursive: true })) {
  const mime = types[extname(file)]
  if (mime) files[file.replaceAll('\\', '/')] = data('public/assets/' + file, mime)
}
const credits = [
  'public/credits.txt',
  'public/assets/people/CREDITS.txt',
  'public/assets/people/Apache-2.0.txt',
  'LICENSE',
]
  .map(text)
  .join('\n\n')
const js =
  'const __MALL_FILES__=' +
  JSON.stringify(files) +
  ';\n' +
  'document.querySelector(".credit a").href=URL.createObjectURL(new Blob([' +
  JSON.stringify(credits) +
  '],{type:"text/plain;charset=utf-8"}));\n' +
  bundle[0].code
const page = text('index.html')
  .replaceAll('./compass.svg', data('public/compass.svg', 'image/svg+xml'))
  .replace(/<link [^>]*style\.css[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module" src="\.\/src\/main\.ts"><\/script>/,
    () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
if (page.includes('./src/') || !page.includes('<style>')) throw Error('Incomplete portable build')
mkdirSync('portable', { recursive: true })
writeFileSync('portable/McKeldin-Mall.html', page)
console.log(
  'Wrote portable/McKeldin-Mall.html (' + (Buffer.byteLength(page) / 1e6).toFixed(1) + ' MB)',
)
