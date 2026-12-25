// Compares cn-blood with clsx + tailwind-merge. node test.mjs [SEED] [TIMES]
// Uses ../testdata/cases.tsv, the lists that ../bench/run.mjs downloads if they are there, and random ones.
import fs from 'node:fs'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { cn } from './index.js'

let seed = +(process.argv[2] ?? 1), checks = 0, wrong = 0
const times = +(process.argv[3] ?? 1)
const upTo = n => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 2 ** 32) * n) }
const any = list => list[upTo(list.length)]
const same = (inputs, note = '') => {
  const attempt = f => { try { return f() } catch (e) { return `throws ${e.name}` } }
  const theirs = attempt(() => twMerge(clsx(inputs)))
  // The second and third time it may come from memory.
  for (let i = 0; i < 3; i++) {
    const ours = attempt(() => cn(...inputs))
    checks++
    if (ours === theirs) continue
    if (wrong++ >= 5) continue
    let at = 0
    while (ours[at] === theirs[at]) at++
    const near = text => JSON.stringify(text.slice(Math.max(at - 60, 0), at + 100))
    console.log(`WRONG ${note} at ${at} of ${theirs.length}\n  ours   ${near(ours)}\n  theirs ${near(theirs)}`)
  }
}
const done = name => console.log(`${name}: ${checks} checks so far, ${wrong} wrong`)
const read = name => { const f = new URL(name, import.meta.url); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trimEnd().split('\n') : [] }

const cases = read('../testdata/cases.tsv').map(l => l.split('\t')[0])
const lists = read('../bench/data/all.txt')
for (const l of cases) same([l.replaceAll('\\t', '\t').replaceAll('\\n', '\n')])
for (const l of lists) same([l])
done(`${cases.length} cases, ${lists.length} real lists`)

const words = [...new Set(cases.concat(lists.slice(0, 40000)).join(' ').split(/\s+/))]
// Only one half of a character without its other half: in UTF-8, which the engine gets, all of those look the same.
const odd = ['', ' ', '\t', '\n', '\r\n', '\u00a0', '\u2003', '\ufeff', 'é', '日本', '🎉', '\ud800', 'content-["é\u3000x"]', '[&:hover]:p-2', '[', '\\', '"', "'", 'hover:', '!p-2', 'p-2!',
  '!p-2!', 'hover:!p-1', '[--x:1]', '[color:red]', 'md:[color:blue]', '[a:b]:[c:d]', 'a:b:c:p-1', 'b:a:c:p-1', 'before:a:p-1', 'a:before:p-1', '-mt-2', 'bg-[url(a:b)]', 'text-sm/6', 'leading-3', '@container/x', 'w-[calc(1px+2px)]', '[&>*]:m-1']
const word = () => {
  const k = upTo(10)
  if (k < 7) return any(words)
  if (k === 7) return any(odd)
  if (k === 8) return any(odd) + any(odd)
  const w = any(words)
  return w.slice(upTo(w.length)) + String.fromCharCode(33 + upTo(94)) + w.slice(0, upTo(w.length))
}
const list = n => { let l = ''; for (let i = 0; i < n; i++) l += (i ? (upTo(12) ? ' ' : any(['  ', '\t', '\n', '\u00a0'])) : '') + word(); return l }
for (let i = 0; i < 40000 * times; i++) same([list(upTo(14))])
done('random lists')

for (let i = 0; i < 40 * times; i++) same([list(200 + upTo(3000))], 'long')
for (const n of [1365, 1366, 4095, 4096, 4097, 20000]) for (const text of ['a', 'é', 'p-1 ', 'x:p-1 ', ':']) same([text.repeat(n)], `${text} ${n} times`)
same([Array.from({ length: 20000 }, (_, i) => `v${i}:p-1 v${i}:p-2`).join(' ')], 'many variants')
// More variants than there is room for: the engine has to start over.
for (let i = 0; i < 20000 * times; i++) same([`v${i}:p-1 v${i}:p-2 w${i}:v${i}:[a:b]`])
done('long lists, many variants')

const digits = n => Array.from({ length: upTo(n) }, () => (upTo(3) ? upTo(10) : upTo(2) * 9)).join('')
const numbers = [
  () => digits(20) + '.' + digits(25), () => upTo(9) + '.' + '0'.repeat(upTo(20)) + digits(4), () => upTo(99) + '.' + '9'.repeat(upTo(22)) + digits(3), () => digits(400),
  () => digits(5) + '.' + digits(5) + 'e' + any(['', '+', '-']) + upTo(340), () => digits(310) + '.' + digits(900), () => '0x' + digits(300), () => '0b' + digits(9), () => 'Infinity',
  () => '1.79769313486231580' + digits(6) + 'e308', () => '17976931348623158079372897140530341507993413271003782693617377898044' + digits(260), () => '0.' + '0'.repeat(323) + digits(8),
  () => '2.4703282292062' + upTo(999) + 'e-324', () => 2 ** (52 - upTo(12)) + '.' + any(['5', '4999999999999999999999', '50000000000000000001', '0625', '96875', '999999', '00390625', '0000001']),
  () => '0.99999999999999994' + any(['4', '5', '44', '448884876874217297881841659545898', '448884876874217297881841659545898437', '44888487687421729788184165954589843751']),
]
for (let i = 0; i < 40000 * times; i++) {
  const v = any(['', '', '', '-', '+']) + any(numbers)()
  same([`z-1 z-${v} order-${v} order-2 grid-cols-${v} m-${v} m-1 text-${v}/${v}`])
}
done('numbers')

const few = words.slice(0, 300)
const kinds = [
  () => any(few), () => any(few), () => `${any(few)} ${any(few)}`, () => null, () => undefined, () => false, () => true, () => upTo(3), () => '',
  depth => Array.from({ length: upTo(4) }, () => input(depth + 1)), () => ({ [any(few)]: upTo(2), [any(few)]: upTo(2) && 'x' }),
  () => any([NaN, 1.5, -0, 10n, 0n, () => 1, Symbol.iterator, new Date(0), new String('ab')]),
]
const input = (depth = 0) => kinds[upTo(depth > 3 ? 9 : kinds.length)](depth)
for (let i = 0; i < 100000 * times; i++) same(Array.from({ length: upTo(6) }, () => input()), 'inputs')
const array = ['p-1'], object = { 'p-1': true }
same([array, object]); array.push('p-2'); object['p-3'] = true; same([array, object]); object['p-3'] = false; same([array, object])
done('kinds of inputs')
process.exit(wrong ? 1 : 0)
