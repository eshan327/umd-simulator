import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const files = readdirSync('dist', { recursive: true }).filter((f) => statSync(join('dist', f)).isFile())
assert(files.includes('index.html') && files.includes('_headers') && files.includes('404.html'))
assert(files.includes('assets/mown_turf.webp'), 'Missing lawn material')
for (const recording of ['steps.wav', 'falls.mp3', 'hall.mp3'])
  assert(files.includes('assets/audio/' + recording), 'Missing audio file ' + recording)
assert(files.length <= 20000, 'Too many files for Workers Free')
let size = 0,
  largest = 0,
  biggest = ''
for (const file of files) {
  assert(
    !file
      .split('/')
      .some(
        (p) => p.startsWith('.') || ['study', 'docs', 'tests', 'test-results', 'node_modules'].includes(p),
      ),
    'Unexpected file ' + file,
  )
  assert(
    !/(^|\/)(mall-room-inventory\.txt|inventory\.html|campus\.html|[^/]+\.tsv)$/i.test(file),
    'Local review file ' + file,
  )
  const n = statSync(join('dist', file)).size
  assert(n <= 25 * 1024 * 1024, 'File exceeds 25 MiB ' + file)
  size += n
  if (n > largest) {
    biggest = file
    largest = n
  }
}
console.log(
  files.length +
    ' files • ' +
    (size / 1e6).toFixed(2) +
    ' MB • largest ' +
    biggest +
    ' (' +
    (largest / 1e6).toFixed(2) +
    ' MB)',
)
