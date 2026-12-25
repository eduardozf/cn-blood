// The version for React apps against the JavaScript libraries, in Node.js: node bench/web.mjs [ROUNDS]
// Run bench/run.mjs once before: it downloads the lists and the libraries. Takes about a minute.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url)), rounds = +(process.argv[2] ?? 3)
const libraries = ['cn-blood', 'cn', 'cnfast', 'tailwind-merge']
const rows = {
  'New lists': ['each', 'warm.txt', 'timed.txt'],
  '1,000 calls again and again': ['again', 'calls1.txt', 400, 30],
  '20,000 calls again and again': ['again', 'again.txt', 500, 30],
  '20,000 different cn(a, b, c)': ['again', 'calls10.txt', 500, 30],
  '1,000 calls in random order': ['again', 'calls3.txt', 500, 30],
  'The 3,265 calls of shadcn/ui': ['again', 'calls17.txt', 400, 30],
  'Results written into one page': ['page', 'page.txt', 400, 30],
  'The same text in new strings': ['fresh', 'fresh1000.txt', 300],
  'A page of 1,000 calls, 50 new': ['render', 'render.txt', 950, 100],
  'Load and first call (µs)': ['first', 'first.txt'],
}
const run = (library, args) => execFileSync(process.execPath, [path.join(here, 'js.mjs'), library, ...args.map(a => `${a}`.endsWith('.txt') ? path.join(here, 'data', a) : `${a}`)]).toString().split(' ').map(Number)
console.log(`${'ns per call'.padEnd(32)}${libraries.map(l => l.padStart(16)).join('')}`)
for (const [name, args] of Object.entries(rows)) {
  const times = libraries.map(() => [])
  for (let r = 0; r < rounds; r++) libraries.forEach((l, i) => { const t = run(l, args); times[i].push(args[0] === 'first' ? (t[0] + t[1]) / 1000 : t[0]) })
  const middle = times.map(t => t.sort((a, b) => a - b)[t.length >> 1])
  console.log(name.padEnd(32) + middle.map(t => (t < 100 ? t.toFixed(1) : t.toFixed(0)).padStart(16)).join(''))
}
