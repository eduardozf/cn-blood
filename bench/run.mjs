// node bench/run.mjs [--quick]
// Compares this library with JavaScript's cn on real class lists, and its output with tailwind-merge.
// Takes about 30 seconds, or 15 with --quick. Close other programs first.
// Downloads the lists and the two npm packages on first use. Needs Node 22+, npm, tar and Blood 0.0.22.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const here = import.meta.dirname, root = path.dirname(here), data = path.join(here, 'data')
const at = name => path.join(data, name)
const quick = process.argv.includes('--quick')
const SPLITS = quick ? 2 : 5, ROUNDS = quick ? 3 : 5

// The lists: every string in the 58 repositories that cn's own benchmark replays.
const COMMIT = 'b6a8dbe5ef67bbcafe70bf8548e640ab34a38206'
const LISTS_SHA256 = 'bf882d215b7f48eecb6445df9388430ef0a6df2880c165e0392d89f01b93c6d6'

const env = { ...process.env, PATH: `${process.env.PATH}:${path.join(os.homedir(), '.blood/bin')}` }
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { env, maxBuffer: 1 << 30, encoding: 'utf8', ...opts })
const bench = path.join(root, 'out/bench'), cli = path.join(root, 'out/cn')

function prepare() {
  if (!fs.existsSync(path.join(here, 'node_modules/cn'))) {
    console.log('Installing cn and tailwind-merge...')
    run('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: here, stdio: 'inherit' })
  }
  console.log('Building the Blood side...')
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
  const repos = fs.readdirSync(dir).sort().map(f => {
    const lists = new Set()
    const walk = x => {
      if (typeof x === 'string') lists.add(x.replace(/\s+/g, ' ').trim())
      else if (x && typeof x === 'object') Object.values(x).forEach(walk)
    }
    walk(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    lists.delete('')
    return lists
  })
  const all = [...new Set(repos.flatMap(r => [...r]))]
  const sha = createHash('sha256').update(all.join('\n')).digest('hex')
  if (sha !== LISTS_SHA256) throw new Error(`The class lists are not the expected ones (sha256 ${sha})`)
  return { repos, all }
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

const save = (name, lists) => { fs.writeFileSync(at(name), lists.join('\n') + '\n'); return at(name) }
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const times = x => (x >= 1 ? `${x.toFixed(x < 30 ? 1 : 0)}x` : `${(1 / x).toFixed(1)}x slower`)
const row = (...c) => console.log(`${c[0].padEnd(38)}${c.slice(1).map(x => String(x).padStart(13)).join('')}`)

prepare()
const { repos, all } = await corpora()
const { twMerge } = await import('tailwind-merge')
const { cn } = await import('cn')
const cores = os.availableParallelism()
console.log(`\n${os.cpus()[0].model}, ${cores} threads, ${os.platform()} ${os.release()}, Node ${process.version}, cn 0.5.2, ${all.length} class lists\n`)

// 1. Output
const want = new Map(all.map(l => [l, twMerge(l)]))
const file = save('all.txt', all)
const wrong = text => { const got = text.split('\n'); return all.filter((l, i) => got[i] !== want.get(l)).length }
const one = wrong(run(bench, ['print', file])), bulk = wrong(run(cli, ['--learn', file], { input: fs.readFileSync(file) }))
console.log('Lists merged differently from tailwind-merge 3.7.3')
console.log(`  Blood, one call per list ${one}; Blood, all cores ${bulk}; cn ${all.filter(l => cn(l) !== want.get(l)).length}\n`)

// 2. Speed. Every sample is a fresh process, and the contenders take turns.
const blood = (mode, args, lists) => {
  const [ns, bytes] = run(bench, [mode, ...args]).split(' ')
  const expected = lists.reduce((n, l) => n + Buffer.byteLength(want.get(l)), 0)
  if (+bytes !== expected) throw new Error(`Blood wrote ${bytes} bytes in "${mode}", expected ${expected}`)
  return +ns
}
const js = (...args) => parseFloat(run(process.execPath, [path.join(here, 'js.mjs'), ...args.map(String)]))
function measure(contenders) {
  const got = Object.fromEntries(Object.keys(contenders).map(k => [k, []]))
  for (let i = 0; i < ROUNDS; i++) {
    const names = Object.keys(contenders)
    for (const k of i % 2 ? names : names.reverse()) got[k].push(contenders[k]())
  }
  return Object.fromEntries(Object.entries(got).map(([k, v]) => [k, median(v)]))
}
const fresh = (warm, timed) => {
  const w = save('warm.txt', warm), f = save('timed.txt', timed)
  return measure({
    cn: () => js('each', w, f), cnAll: () => js('threads', w, f, cores),
    each: () => blood('each', [w, f], timed), lines: () => blood('lines', [w, f], timed), pool: () => blood('pool', [w, f], timed),
  })
}
const report = (title, runs) => {
  const m = k => median(runs.map(r => r[k])), ratio = (a, b) => median(runs.map(r => r[a] / r[b]))
  const range = (a, b) => { const x = runs.map(r => r[a] / r[b]); return x.length > 1 ? `${Math.min(...x).toFixed(1)}-${Math.max(...x).toFixed(1)}` : '' }
  row(title, 'cn ns/list', 'Blood', 'faster', 'range')
  for (const [name, a, b] of [['  1 thread, one call per list', 'cn', 'each'], ['  1 thread, many lists per call', 'cn', 'lines'],
    [`  ${cores} threads against ${cores}`, 'cnAll', 'pool'], [`  ${cores} threads against cn's 1`, 'cn', 'pool']]) row(name, m(a).toFixed(1), m(b).toFixed(1), times(ratio(a, b)), range(a, b))
  console.log()
}
const runs = []
for (let seed = 1; seed <= SPLITS; seed++) {
  const s = shuffled(all, seed)
  runs.push(fresh(s.slice(0, s.length >> 1), s.slice(s.length >> 1)))
}
report(`New lists, ${SPLITS} random halves`, runs)
const others = []
for (let seed = 1; seed <= (quick ? 1 : 2); seed++) {
  const r = shuffled(repos, seed), warm = new Set(r.slice(0, r.length >> 1).flatMap(x => [...x]))
  others.push(fresh([...warm], [...new Set(r.slice(r.length >> 1).flatMap(x => [...x]))].filter(l => !warm.has(l))))
}
report('New lists from other repositories', others)

row('Repeated lists, 1 thread', 'cn ns/list', 'Blood', 'faster')
for (const n of [1, 1000, 20000]) {
  const lists = shuffled(all, 1).slice(0, n), f = save('again.txt', lists), passes = Math.ceil(2e6 / n)
  const r = measure({ cn: () => js('again', f, passes), each: () => blood('again', [f, passes], lists) })
  row(`  ${n} ${n === 1 ? 'list' : 'lists'}`, r.cn.toFixed(1), r.each.toFixed(1), times(r.cn / r.each))
}
