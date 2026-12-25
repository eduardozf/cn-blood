// node bench/run.mjs [--quick] [--all]
// Compares this library with JavaScript's cn, cnfast and clsx + tailwind-merge on real class lists.
// Takes about ten minutes, or less with --quick. Close other programs first.
// Shows the main rows, and every row in which Blood is behind; --all shows all rows and each library's modes,
// and so does out/bench.txt after every run.
// Downloads the lists and the npm packages on first use. Needs Node 22+, npm, tar and Blood 0.0.22.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const here = import.meta.dirname, root = path.dirname(here), data = path.join(here, 'data')
const at = name => path.join(data, name)
const quick = process.argv.includes('--quick'), everything = process.argv.includes('--all')
const ROUNDS = quick ? 3 : 5

// The lists: every string in the 58 repositories that cn's own benchmark replays.
const COMMIT = 'b6a8dbe5ef67bbcafe70bf8548e640ab34a38206'
const LISTS_SHA256 = 'bf882d215b7f48eecb6445df9388430ef0a6df2880c165e0392d89f01b93c6d6'

const env = { ...process.env, PATH: `${process.env.PATH}:${path.join(os.homedir(), '.blood/bin')}` }
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { env, maxBuffer: 1 << 30, encoding: 'utf8', ...opts })
const bench = path.join(root, 'out/bench'), cli = path.join(root, 'out/cn')
/** One line that is replaced by the next; nothing when the output goes to a file. */
const status = text => { if (process.stderr.isTTY) process.stderr.write(`\r\x1b[K${text}`) }

function prepare() {
  const has = name => fs.existsSync(path.join(here, 'node_modules', name))
  if (!['clsx', 'cn', 'cnfast', 'tailwind-merge'].every(has)) {
    console.log('Installing the JavaScript libraries...')
    run('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: here, stdio: 'inherit' })
  }
  status('Building the Blood side...')
  for (const [entry, file] of [['cn.bench.main', bench], ['cn.main', cli]]) run('blood', ['build', entry, '-o', file, '--opt', '3'], { cwd: root })
}

async function corpora() {
  const dir = at('corpora')
  if (!fs.existsSync(dir)) {
    console.log("Downloading the class lists from cn's repository...")
    const res = await fetch(`https://codeload.github.com/shadcn-ui/cn/tar.gz/${COMMIT}`)
    if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`)
    const tmp = at('download')
    fs.mkdirSync(tmp, { recursive: true })
    fs.writeFileSync(at('cn.tar.gz'), Buffer.from(await res.arrayBuffer()))
    const inside = `cn-${COMMIT}/packages/conformance/bench/corpora`
    run('tar', ['-xzf', at('cn.tar.gz'), '-C', tmp, inside])
    fs.renameSync(path.join(tmp, inside), dir)
  }
  const files = fs.readdirSync(dir).sort().map(f => [f, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))])
  const repos = files.map(([, json]) => {
    const lists = new Set()
    const walk = x => {
      if (typeof x === 'string') lists.add(x.replace(/\s+/g, ' ').trim())
      else if (x && typeof x === 'object') Object.values(x).forEach(walk)
    }
    walk(json)
    lists.delete('')
    return lists
  })
  const all = [...new Set(repos.flatMap(r => [...r]))]
  const sha = createHash('sha256').update(all.join('\n')).digest('hex')
  if (sha !== LISTS_SHA256) throw new Error(`The class lists are not the expected ones (sha256 ${sha})`)
  return { repos, all, shadcn: files.find(([f]) => f === 'shadcn-ui.json')[1] }
}

function shuffled(items, seed) {
  const a = [...items]
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const save = (name, lines) => { fs.writeFileSync(at(name), lines.join('\n') + '\n'); return at(name) }
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }

const began = performance.now()
prepare()
const { repos, all, shadcn } = await corpora()
const { twMerge } = await import('tailwind-merge')
const cores = os.availableParallelism()

// 1. Output, against tailwind-merge: each list on its own, and after another one.
status('Comparing the output...')
const want = new Map()
/** What tailwind-merge makes of a call, whose parts have tabs between them. */
const merged = call => {
  let r = want.get(call)
  if (r === undefined) want.set(call, r = twMerge(call.split('\t')))
  return r
}
const wrong = {}
{
  const file = save('all.txt', all), pairs = all.map((l, i) => `${l}\t${all[(i + 7) % all.length]}`)
  const differ = (text, calls) => { const got = text.split('\n'); return calls.filter((c, i) => got[i] !== merged(c)).length }
  wrong.Blood = differ(run(bench, ['print', file]), all) + differ(run(bench, ['print', save('pairs.txt', pairs.map(p => p.replace('\t', ' ')))]), pairs)
  const pool = differ(run(cli, ['--learn', file], { input: fs.readFileSync(file) }), all)
  if (pool) throw new Error(`The pool merges ${pool} lists differently from tailwind-merge`)
  for (const name of ['cn', 'cnfast']) {
    const { cn } = await import(name)
    wrong[name] = [...all, ...pairs].filter(c => cn(...c.split('\t')) !== merged(c)).length
  }
}

// 2. Speed. Every sample is a new process, and the contenders take turns; Blood's, which are short, go before, between and after the others.
/** The rivals and their modes. A rival's time is that of its fastest mode. */
const RIVALS = { cn: ['cn', 'cn-uncached'], cnfast: ['cnfast', 'cnfast-site'], 'tailwind-merge': ['tailwind-merge', 'tailwind-merge-uncached'] }
const rows = []
/** Counts characters for JavaScript and bytes for Blood. */
const size = calls => calls.reduce((n, c) => { const r = merged(c); return [n[0] + r.length, n[1] + Buffer.byteLength(r)] }, [0, 0])
/** cn and cnfast follow older versions of tailwind-merge, which differ in a few lists: `slack` allows for that. */
const check = (who, got, expected, slack = 0) => { if (Math.abs(got - expected) > slack * expected) throw new Error(`${who}: ${got} instead of ${expected} characters`) }

const blood = (args, bytes) => () => { const [ns, got] = run(bench, args.map(String)).split(' '); check(`Blood ${args[0]}`, got, bytes); return +ns }
const js = (library, args, chars) => () => {
  const [ns, got] = run(process.execPath, [path.join(here, 'js.mjs'), library, ...args.map(String)]).trim().split(' ')
  check(`${library} ${args[0]}`, got, chars, 0.002)
  return +ns
}
/** One round. `ours` and `theirs` are functions by name, which measure once and return ns. */
function round(ours, theirs, turn) {
  const got = Object.fromEntries([...Object.keys(ours), ...Object.keys(theirs)].map(k => [k, []]))
  const we = () => { for (const k in ours) got[k].push(ours[k]()) }
  const names = Object.keys(theirs)
  if (turn % 2) names.reverse()
  we()
  names.forEach((k, i) => { got[k].push(theirs[k]()); if (i === names.length >> 1) we() })
  we()
  return Object.fromEntries(Object.entries(got).map(([k, v]) => [k, median(v)]))
}
/** Adds a row. `runs` are rounds, `ours` the name in them, `theirs` maps the modes of the rivals to names in them. */
function add(group, name, runs, ours, theirs, main = true) {
  const row = { group, name, main, blood: median(runs.map(r => r[ours])), modes: {}, rivals: {} }
  for (const [mode, key] of Object.entries(theirs)) row.modes[mode] = median(runs.map(r => r[key]))
  for (const [rival, modes] of Object.entries(RIVALS)) {
    const best = modes.filter(m => m in theirs).sort((a, b) => row.modes[a] - row.modes[b])[0]
    const leads = runs.map(r => r[theirs[best]] / r[ours])
    row.rivals[rival] = { mode: best, ns: row.modes[best], lead: median(leads), low: Math.min(...leads), high: Math.max(...leads) }
  }
  rows.push(row)
}
const each = (names, f) => Object.fromEntries(names.map(k => [k, f(k)]))
const same = names => each(names, k => k)

const ALL_MODES = Object.values(RIVALS).flat(), NEW = ALL_MODES.filter(m => m !== 'cnfast-site'), AGAIN = ALL_MODES.filter(m => !m.endsWith('-uncached'))
/** The fastest mode of each for new lists, where measuring all takes too long. */
const BEST_NEW = ['cn-uncached', 'cnfast', 'tailwind-merge-uncached']

// Lists that no library has seen. Each round splits them in another way.
function fresh(title, split, rounds, main) {
  const runs = []
  for (let i = 0; i < rounds; i++) {
    status(`${title}, round ${i + 1} of ${rounds}`)
    const [warm, timed] = split(i + 1)
    const w = save('warm.txt', warm), f = save('timed.txt', timed), [chars, bytes] = size(timed)
    const ours = { each: blood(['each', w, f], bytes), lines: blood(['lines', w, f], bytes) }
    const theirs = each(NEW, k => js(k, ['each', w, f], chars))
    if (main) {
      ours.scattered = blood(['scattered', w, f], bytes)
      for (const k of BEST_NEW) theirs[`${k} scattered`] = js(k, ['scattered', w, f], chars)
    }
    // Work on all cores leaves the machine slower for a while, so it comes last.
    const alone = round(ours, theirs, i)
    const threads = round({ pool: blood(['pool', w, f], bytes) }, Object.fromEntries(BEST_NEW.map(k => [`${k} threads`, js(k, ['threads', w, f, cores], chars)])), i)
    runs.push({ ...alone, ...threads })
  }
  add(title, 'one call per list', runs, 'each', same(NEW), main)
  add(title, 'all in one Blood call, joining them included', runs, 'lines', same(NEW), main)
  add(title, `${cores} threads on both sides`, runs, 'pool', each(BEST_NEW, k => `${k} threads`), main)
  if (main) add(title, 'one call per list, strings scattered in memory', runs, 'scattered', each(BEST_NEW, k => `${k} scattered`), false)
}
const half = a => [a.slice(0, a.length >> 1), a.slice(a.length >> 1)]
fresh('New lists', seed => half(shuffled(all, seed)), quick ? 2 : 4, true)
fresh('New lists from other repositories', seed => {
  const [a, b] = half(shuffled(repos, seed)), warm = new Set(a.flatMap(x => [...x]))
  return [[...warm], [...new Set(b.flatMap(x => [...x]))].filter(l => !warm.has(l))]
}, quick ? 1 : 2, false)

// Calls that come again.
const jobs = []
const count = n => n.toLocaleString('en-US')
const again = (group, name, calls, main) => {
  // At least 1000 calls in a pass, so that the loop around it does not count.
  const lines = [...calls]
  while (lines.length < 1000) lines.push(...calls)
  // Everyone gets the time to reach full speed. With large sets, the JavaScript caches and the engine take up to two
  // seconds; with small ones, more than half a second changes nothing. Blood is there in a tenth of that.
  const f = save(`calls${jobs.length}.txt`, lines), [chars, bytes] = size(lines), large = calls.length > 5000, ms = large ? [200, 60] : [50, 10]
  jobs.push({
    name: `${group}, ${name}`,
    ours: { list: blood(['list', f, ...ms], bytes), raw: blood(['raw', f, ...ms], bytes) },
    theirs: each(AGAIN, k => js(k, ['again', f, large && k !== 'tailwind-merge' ? 2000 : 500, large ? 60 : 30], chars)),
    add: runs => {
      add(group, `${name}, parts are cn.List`, runs, 'list', same(AGAIN), main)
      add(group, `${name}, parts are text`, runs, 'raw', same(AGAIN), main)
    },
  })
}
const SIZES = [1, 1000, 20000], some = shuffled(all, 1)
const SHAPES = { 'cn(a) again': [0], 'cn(a, b) again': [0, 7], 'cn(a, b, c) again': [0, 7, 13] }
for (const [title, places] of Object.entries(SHAPES)) {
  // More than Blood's table of pairs holds; --quick has no time for it.
  const calls = n => some.slice(0, n).map((_, i) => places.map(p => some[(i + p) % n]).join('\t')), pairs = places.length === 2 && !quick
  for (const n of pairs ? [...SIZES, 40000] : SIZES) again(title, n === 1 ? '1 call' : `${count(n)} different calls`, calls(n), n === 1000)
  // Blood's cache expects the order of before. Here it is a new random one each time: 100,000 calls, more than it remembers.
  for (const n of pairs ? [1000, 20000] : [1000]) {
    const from = calls(n), picks = Array.from({ length: Math.ceil(1e5 / n) }, (_, k) => shuffled(from, k + 1)).flat()
    again(title, `${count(n)} different calls, random order`, picks)
  }
}
{
  const calls = some.slice(0, 1000).map((l, i) => `${l}\t${some[(i + 7) % 1000]}`), f = save('page.txt', calls), [chars, bytes] = size(calls)
  jobs.push({
    name: 'Results written into one page', ours: { page: blood(['page', f, 20, 10], bytes) }, theirs: each(AGAIN, k => js(k, ['page', f, 500, 30], chars)),
    add: runs => add('Results written into one page', '1,000 different cn(a, b), parts are cn.List', runs, 'page', same(AGAIN)),
  })
}
for (const n of SIZES) {
  const lists = some.slice(0, n), f = save(`fresh${n}.txt`, lists), [chars, bytes] = size(lists), title = 'The same text in new strings'
  jobs.push({
    name: `${title}, ${n}`, ours: { fresh: blood(['fresh', f, Math.ceil(5e5 / n)], bytes) },
    theirs: each(AGAIN, k => js(k, ['fresh', f, Math.ceil((k === 'tailwind-merge' && n > 1 ? 4e4 : 1e6) / n)], chars)),
    add: runs => add(title, n === 1 ? '1 list' : `${count(n)} lists`, runs, 'fresh', same(AGAIN), n === 1000),
  })
}
{
  // The call that cn's README calls "the call your components make most", with the strings of its benchmark.
  const bases = ['inline-flex items-center justify-center rounded-md text-sm font-medium', 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
    'absolute right-4 top-4 rounded-sm opacity-70 transition-opacity', 'grid gap-4 py-4', 'p-6 pt-0', 'text-lg font-semibold leading-none tracking-tight', 'fixed inset-0 z-50 bg-black/80', 'mr-2 h-4 w-4']
  const variants = ['bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2', 'border border-input bg-background hover:bg-accent', 'text-muted-foreground text-sm',
    'px-2 py-1 text-xs', 'w-full p-4 md:p-6', 'bg-destructive text-destructive-foreground', 'underline-offset-4 hover:underline', 'h-9 rounded-md px-3']
  const extras = ['opacity-50 pointer-events-none', 'ring-2 ring-ring ring-offset-2', 'bg-accent text-accent-foreground', 'border-primary']
  const title = "cn's own benchmarks"
  again(title, '24 components, cn(base, variant, on && extra)', Array.from({ length: 24 }, (_, i) => [`${bases[i % 8]} z-${i}`, variants[i % 8], i % 3 !== 2 ? extras[i % 4] : ''].join('\t')), true)
  again(title, `the ${count(shadcn.length)} calls of shadcn/ui in a row`, shadcn.map(call => call.map(p => p.replace(/\s+/g, ' ').trim()).join('\t')), true)
}
{
  // 950 calls that repeat, whose last part comes and goes, and 50 with a list that never came before.
  const known = 950, per = 50, passes = quick ? 100 : 200
  const calls = some.slice(0, known).map((l, i) => [l, some[(i + 7) % known], some[(i + 13) % known]].join('\t'))
  const texts = some.slice(known, known + per * passes * 2), f = save('render.txt', [...calls, ...texts])
  const expected = [0, 0]
  for (let r = passes; r < passes * 2; r++) {
    const [chars, bytes] = size([...calls.map((c, i) => ((r + i) & 3 ? c : c.slice(0, c.lastIndexOf('\t')))), ...texts.slice(r * per, (r + 1) * per).map((t, k) => `${some[k * 19 + 18]}\t${t}`)])
    expected[0] += chars
    expected[1] += bytes
  }
  const title = 'A page of 1,000 calls, 50 of them new'
  jobs.push({
    name: title, ours: { list: blood(['render', f, known, passes], expected[1]), raw: blood(['render-raw', f, known, passes], expected[1]) },
    theirs: each(AGAIN, k => js(k, ['render', f, known, passes], expected[0])),
    add: runs => {
      add(title, 'known parts are cn.List, new ones text', runs, 'list', same(AGAIN))
      add(title, 'all parts are text', runs, 'raw', same(AGAIN))
    },
  })
}
{
  // Both from the same processes: what each one says, and how long it takes from outside.
  const f = save('first.txt', some.slice(0, 1)), [chars, bytes] = size(some.slice(0, 1)), last = {}
  const start = (key, cmd, args, expected) => () => {
    const t = performance.now(), out = run(cmd, args).trim().split(' ')
    const whole = (performance.now() - t) * 1e6
    check(key, out[2], expected)
    ;(last[key] ??= []).push({ whole, before: +out[0], call: +out[1] })
    return whole
  }
  const FIRST = ['cn', 'cnfast', 'tailwind-merge']
  jobs.push({
    name: 'The first call', ours: { blood: start('blood', bench, ['first', f], bytes) }, theirs: each(FIRST, k => start(k, process.execPath, [path.join(here, 'js.mjs'), k, 'first', f], chars)),
    round: () => {
      const m = (key, what) => median(last[key].map(what)), r = { made: m('blood', x => x.call), blood: m('blood', x => x.whole) }
      for (const k of FIRST) Object.assign(r, { [`${k} call`]: m(k, x => x.call), [`${k} load`]: m(k, x => x.before + x.call), [`${k} whole`]: m(k, x => x.whole) })
      for (const k in last) delete last[k]
      return r
    },
    add: runs => {
      const title = 'The first call in a new process'
      add(title, 'make the cache and merge; JavaScript already loaded', runs, 'made', each(FIRST, k => `${k} call`))
      add(title, 'the same, and JavaScript loads its library', runs, 'made', each(FIRST, k => `${k} load`))
      add(title, 'the whole program, start to end', runs, 'blood', each(FIRST, k => `${k} whole`), false)
    },
  })
}
const results = jobs.map(() => [])
for (let i = 0; i < ROUNDS; i++) {
  jobs.forEach((job, j) => {
    status(`Calls that come again, round ${i + 1} of ${ROUNDS}: ${job.name}`)
    const r = round(job.ours, job.theirs, i)
    results[j].push(job.round ? job.round() : r)
  })
}
jobs.forEach((job, j) => job.add(results[j]))
const making = run(bench, ['make', save('make.txt', some.slice(0, 20000))]).trim().split(' ')
status('')

// 3. The report
const ns = x => (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : x < 1e5 ? count(Math.round(x)) : x < 1e6 ? `${Math.round(x / 1e3)} us` : `${(x / 1e6).toFixed(1)} ms`)
const digits = x => x.toFixed(x < 9.95 ? 1 : 0)
const times = x => (x >= 1 ? `${digits(x)}x` : `${digits(1 / x)}x slower`)
const NAMES = Object.keys(RIVALS)
function table(list, details) {
  const lines = [`${'ns per call; how many times faster Blood is'.padEnd(66)}${'Blood'.padStart(8)}${NAMES.map(n => n.padStart(22)).join('')}`]
  let group
  for (const r of list) {
    if (r.group !== group) lines.push('', group = r.group)
    lines.push(`  ${r.name.padEnd(64)}${ns(r.blood).padStart(8)}${NAMES.map(n => `${ns(r.rivals[n].ns).padStart(9)} ${times(r.rivals[n].lead).padStart(12)}`).join('')}`)
    if (!details) continue
    const ranges = NAMES.map(n => `${n} ${r.rivals[n].low.toFixed(1)}-${r.rivals[n].high.toFixed(1)}x`).join(', ')
    lines.push(`      ${Object.entries(r.modes).map(([m, t]) => `${m} ${ns(t)}`).join(', ')}; range of the lead: ${ranges}`)
  }
  return lines.join('\n')
}
const behind = r => NAMES.some(n => r.rivals[n].lead < 1)
const shown = rows.filter(r => r.main || behind(r)), full = table(rows, true)
const machine = `${os.cpus()[0].model}, ${cores} threads, ${os.platform()} ${os.release()}, Node ${process.version}`
const versions = Object.entries(JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8')).dependencies).map(([k, v]) => `${k} ${v}`).join(', ')
const out = [everything ? full : table(shown, false), '', 'Smallest lead of Blood, over all rows']
for (const n of NAMES) {
  const r = rows.reduce((a, b) => (b.rivals[n].lead < a.rivals[n].lead ? b : a)), lost = rows.filter(x => x.rivals[n].lead < 1).length
  out.push(`  ${n.padEnd(16)}${times(r.rivals[n].lead).padStart(12)}  ${r.group}, ${r.name}${lost ? `; behind in ${lost} of ${rows.length} rows` : ''}`)
}
out.push('', `Making a cn.List is not in the times: ${making[0]} ns from new text, ${making[1]} ns from known text; joining two for the first time takes ${making[2]} ns`)
out.push(`Results that differ from tailwind-merge 3.7.3 in ${count(all.length * 2)} calls: ${Object.entries(wrong).map(([k, v]) => `${k} ${v}`).join(', ')}`)
out.push(`${machine}; ${versions}; ${Math.round((performance.now() - began) / 1000)} s`)
console.log(out.join('\n'))
fs.writeFileSync(path.join(root, 'out/bench.txt'), `${full}\n${out.slice(1).join('\n')}\n`)
if (!everything) console.log(`${rows.length - shown.length} more rows, and the time of each mode of the libraries, are in out/bench.txt (or run with --all)`)
