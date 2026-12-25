// The JavaScript side: node js.mjs LIBRARY MODE ... One library and one measurement per process.
// Warms up first and prints "<ns per call> <result characters of one pass>".
// Libraries: cn-blood (../npm), cn, cnfast, tailwind-merge (with clsx, the usual `cn` helper), and their special modes:
//   cn-uncached, tailwind-merge-uncached   without their caches of whole lists: quicker for lists that never come back
//   cnfast-site                            one function per call place, from `createCallSiteCn`
// Modes; see `src/bench.blood` for the files:
//   each WARM FILE               one call per list, on lists that the warm-up did not have
//   scattered WARM FILE          the same, but the strings were not made in the order in which they are merged
//   threads WARM FILE COUNT      the same lists shared by COUNT worker threads, each fully warmed up
//   again FILE WARM_MS TIMED_MS  the same calls over and over
//   page FILE WARM_MS TIMED_MS   the same with two parts, and the results are written to one buffer
//   fresh FILE PASSES            the same lists over and over, but each time in a new string
//   render FILE KNOWN PASSES     KNOWN calls that repeat, with new lists between them
//   first FILE                   "<ns to import> <ns of the first call> <characters>" in a new process
import fs from 'node:fs'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'

const started = performance.now()
const [library, mode, file, ...rest] = isMainThread ? process.argv.slice(2) : workerData.args

const load = {
  // The npm package of this repository.
  'cn-blood': async () => (await import('../npm/index.js')).cn,
  cn: async () => (await import('cn')).cn,
  // What cn's own benchmark calls "cn-nocache".
  'cn-uncached': async () => {
    const [{ createEngine }, tables] = await Promise.all([import('cn/engine'), import('cn/tables')])
    return createEngine(tables.default, undefined, { cacheSize: 0 }).mergeUncached
  },
  cnfast: async () => (await import('cnfast')).cn,
  'cnfast-site': async () => (await import('cnfast')).createCallSiteCn,
  'tailwind-merge': async () => {
    const [{ clsx }, { twMerge }] = await Promise.all([import('clsx'), import('tailwind-merge')])
    return (...inputs) => twMerge(clsx(inputs))
  },
  'tailwind-merge-uncached': async () => (await import('tailwind-merge')).extendTailwindMerge({ cacheSize: 0 }),
}[library]

const loaded = await load()
const site = library === 'cnfast-site'
const cn = site ? loaded() : loaded

if (mode === 'first') {
  const imported = performance.now()
  const text = fs.readFileSync(file, 'utf8'), list = text.slice(0, text.indexOf('\n'))
  const t = performance.now(), length = cn(list).length, spent = performance.now() - t
  console.log((imported - started) * 1e6, spent * 1e6, length)
  process.exit()
}

// Buffer round trip: a flat string of its own, as Blood's side has.
const flat = s => Buffer.from(s).toString()
const read = f => fs.readFileSync(f, 'utf8').slice(0, -1).split('\n')
/** The lists in strings that are not made in the order in which they are used: only every 7919th follows the one before. */
const scattered = lists => {
  const n = lists.length, out = new Array(n)
  for (let k = 0; k < n; k++) { const i = (k * 7919) % n; out[i] = flat(lists[i]) }
  return out
}
/** Calls from lines of parts with tabs between them. Equal parts are the same string, as literals are; an empty one is
 *  `false`. Equal calls are one call place. */
const callsOf = lines => {
  const places = new Map(lines.map(l => [l, site ? loaded() : cn]))
  const parts = lines.map(l => l.split('\t')), all = [...new Set(parts.flat())]
  const strings = new Map(scattered(all).map((s, i) => [all[i], s === '' ? false : s]))
  return parts.map((p, i) => { const a = p.map(x => strings.get(x)); return { f: places.get(lines[i]), n: a.length, a: a[0], b: a[1], c: a[2], all: a } })
}
let sink = 0 // keeps the engine from dropping the calls
const pass = lists => { let sum = 0; for (const l of lists) sum += cn(l).length; sink += sum; return sum }
const one = calls => { let sum = 0; for (const p of calls) sum += p.f(p.a).length; return sum }
const two = calls => { let sum = 0; for (const p of calls) sum += p.f(p.a, p.b).length; return sum }
const three = calls => { let sum = 0; for (const p of calls) sum += p.f(p.a, p.b, p.c).length; return sum }
const any = calls => {
  let sum = 0
  for (const p of calls) sum += (p.n === 1 ? p.f(p.a) : p.n === 2 ? p.f(p.a, p.b) : p.n === 3 ? p.f(p.a, p.b, p.c) : p.f(...p.all)).length
  return sum
}
const buffer = Buffer.alloc(1 << 22)
const page = calls => { let text = ''; for (const p of calls) text += p.f(p.a, p.b); return buffer.write(text) }
const print = (ms, calls, length) => console.log((ms * 1e6) / calls, sink < 0 ? '' : length)

if (!isMainThread) {
  const next = new Int32Array(workerData.shared), lists = read(rest[0]).map(flat)
  pass(read(file).map(flat))
  parentPort.postMessage({})
  Atomics.wait(next, 0, 0)
  let length = 0
  const from = performance.timeOrigin + performance.now()
  for (;;) {
    const start = Atomics.add(next, 1, 512)
    if (start >= lists.length) break
    const end = Math.min(start + 512, lists.length)
    for (let i = start; i < end; i++) length += cn(lists[i]).length
  }
  parentPort.postMessage({ from, to: performance.timeOrigin + performance.now(), length })
} else if (mode === 'each' || mode === 'scattered') {
  pass(read(file).map(flat))
  const lists = mode === 'each' ? read(rest[0]).map(flat) : scattered(read(rest[0])), t = performance.now(), length = pass(lists)
  print(performance.now() - t, lists.length, length)
} else if (mode === 'again' || mode === 'page') {
  const calls = callsOf(read(file)), n = calls[0].n, run = mode === 'page' ? page : calls.some(c => c.n !== n) || n > 3 ? any : [one, two, three][n - 1]
  let length = 0
  // At least 2 passes to warm up, and 4 of a small set: the caches take a list when it comes back, not the first time.
  const go = (ms, least) => {
    const t = performance.now()
    let passes = 0, spent = 0
    while (passes < least || spent < ms) { length = run(calls); passes++; spent = performance.now() - t }
    return spent / passes
  }
  go(+rest[0], calls.length > 5000 ? 2 : 4)
  print(go(+rest[1], 1), calls.length, length)
} else if (mode === 'fresh') {
  const lists = read(file), copies = Math.max(Math.floor(16384 / lists.length), 1), rounds = Math.floor(+rest[0] / copies) + 1
  let spent = 0, length = 0
  for (let i = 0; i < rounds * 2; i++) {
    // Only the merging is timed, not the making of the strings.
    const strings = []
    for (let k = 0; k < copies; k++) for (const l of lists) strings.push(flat(l))
    const t = performance.now()
    length = pass(strings)
    if (i >= rounds) spent += performance.now() - t
  }
  print(spent, rounds * copies * lists.length, length / copies)
} else if (mode === 'render') {
  const known = +rest[0], passes = +rest[1], lines = read(file)
  const calls = callsOf(lines.slice(0, known)), texts = lines.slice(known).map(flat), per = Math.floor(known / 19)
  const places = Array.from({ length: per }, () => (site ? loaded() : cn))
  const render = round => {
    let sum = 0, next = round * per, place = 0
    for (let i = 0; i < known; i++) {
      const p = calls[i]
      sum += p.f(p.a, p.b, ((round + i) & 3) !== 0 && p.c).length
      if (i % 19 === 18) sum += places[place++](p.a, texts[next++]).length
    }
    return sum
  }
  let spent = 0, length = 0
  for (let r = 0; r < passes * 2; r++) {
    const t = performance.now(), sum = render(r)
    if (r >= passes) { spent += performance.now() - t; length += sum }
  }
  print(spent, passes * (known + per), length)
} else if (mode === 'threads') {
  const count = +rest[1], shared = new SharedArrayBuffer(8), next = new Int32Array(shared), lists = read(rest[0]).length
  const done = []
  let ready = 0
  for (let i = 0; i < count; i++) {
    new Worker(new URL(import.meta.url), { workerData: { args: [library, mode, file, ...rest], shared } }).on('message', m => {
      if (m.to === undefined) {
        if (++ready === count) { Atomics.store(next, 0, 1); Atomics.notify(next, 0) }
        return
      }
      done.push(m)
      if (done.length === count) print(Math.max(...done.map(d => d.to)) - Math.min(...done.map(d => d.from)), lists, done.reduce((n, d) => n + d.length, 0))
    })
  }
}
