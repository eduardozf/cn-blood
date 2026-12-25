// cn(...inputs): joins class names as clsx does, then drops the Tailwind classes that later ones override,
// as tailwind-merge does. The merging is Blood, compiled to WebAssembly (engine.js, made by build.mjs from
// ../src/web.blood). This file joins the inputs, hands new lists to the engine and remembers calls that repeat.
import code from './engine.js'

/** Longest list, in bytes, that the engine has memory for from the start. */
const LONGEST = 4096
/** Up to this many characters, a loop is quicker than a call of `encodeInto`, above all in browsers. */
const SHORT = 80
/** How many calls to remember. */
const MOST = 32768
/** As in web.blood: the result is the list itself. */
const SAME = 1 << 24

let compiled, engine, memory, args, target, runs
/** Whether the engine had seen the last list before. */
let again = false
const encoder = new TextEncoder()

const start = () => {
  try {
    compiled = new WebAssembly.Module(code())
    open(LONGEST, 4096)
  } catch (cause) {
    throw new Error(`cn-blood could not start its WebAssembly engine here (${cause}). See "Where it works" in its README.`, { cause })
  }
}

/** A new engine, with memory for lists of up to `longest` bytes. `names` is a power of 2, at least half of that. */
const open = (longest, names) => {
  engine = new WebAssembly.Instance(compiled).exports
  memory = engine.memory
  const tables = memory.grow(2) * 65536
  engine.cn_start(tables, 1)
  // The other arguments of `cn_merge`, a place and a count for each: head, memo, names, seen, text, runs, src.
  const counts = [3 + 32768, 16384, names, names * 8 + 8, names * 32 + longest * 4, longest * 6 + 64, longest + 64]
  const sizes = [8, 80, 16, 16, 1, 4, 1]
  let size = 0
  args = [tables, 1]
  counts.forEach((count, i) => {
    args.push(size, count)
    size += (count * sizes[i] + 15) & ~15
  })
  const base = memory.grow(Math.ceil(size / 65536)) * 65536
  for (let i = 2; i < args.length; i += 2) args[i] += base
  runs = new Uint32Array(memory.buffer, args[12], args[13])
  target = new Uint8Array(memory.buffer, args[14], longest)
}

const merge = text => {
  again = false
  const n = text.length
  if (n === 0) return ''
  if (engine === undefined) start()
  let written = n, a = args
  if (n > SHORT || !copy(text, n)) {
    const done = encoder.encodeInto(text, target)
    if (done.read < n) return mergeLong(text)
    written = done.written
  }
  const found = engine.cn_merge(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], a[12], a[13], a[14], a[15], written)
  again = (found & 1) === 1
  return found >> 1 === SAME ? text : join(text, found >> 1, written === n)
}

/** Writes `text` to `target`, unless it has characters outside of ASCII. */
const copy = (text, n) => {
  let all = 0
  for (let i = 0; i < n; i++) all |= target[i] = text.charCodeAt(i)
  return all < 128
}

/** An engine of its own for a list that has no room in the usual one. */
const mergeLong = text => {
  const kept = [engine, memory, args, target, runs], most = text.length * 3
  let names = 4096
  while (names < most / 2) names *= 2
  try {
    open(most, names)
    const { written } = encoder.encodeInto(text, target)
    const found = engine.cn_merge(...args, written)
    // This took long enough to remember it at once.
    again = true
    return found >> 1 === SAME ? text : join(text, found >> 1, written === text.length)
  } finally {
    ;[engine, memory, args, target, runs] = kept
  }
}

/** The `count` pieces of `text` in `runs`, with spaces between them. */
const join = (text, count, ascii) => {
  let out = '', bytes = 0, index = 0
  // From a place in the UTF-8 bytes to the one in `text`.
  const place = to => {
    while (bytes < to) {
      const c = text.charCodeAt(index++)
      bytes += c < 128 ? 1 : c < 2048 ? 2 : 3
      if (c >= 0xD800 && c < 0xDC00 && (text.charCodeAt(index) & 0xFC00) === 0xDC00) { index++; bytes++ }
    }
    return index
  }
  for (let i = count * 2 - 2; i >= 0; i -= 2) {
    const piece = ascii ? text.slice(runs[i], runs[i + 1]) : text.slice(place(runs[i]), place(runs[i + 1]))
    out = out === '' ? piece : out + ' ' + piece
  }
  return out
}

/** A call that came at least twice, and a step on the way to longer ones: one per argument that is not empty. */
class Call {
  constructor() {
    this.out = undefined
    // Its arguments the last time, to recognize it, and the call that came after it.
    this.a = this.b = this.c = this
    this.after = nothing
    // The calls that go on from here: the first one, then all others by their next argument.
    this.key = this.next = this.more = undefined
  }
}
let nothing
nothing = new Call()
nothing.after = nothing

let calls = new Call(), count = 0, refused = 0
let last = nothing

const step = (call, part) => call.key === part ? call.next : call.more && call.more.get(part)

const flatten = value => {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return '' + value
  let out = ''
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const part = value[i] && flatten(value[i])
      if (part) out = out === '' ? part : out + ' ' + part
    }
  } else if (typeof value === 'object') {
    for (const key in value) if (value[key]) out = out === '' ? key : out + ' ' + key
  }
  return out
}

export function cn(a, b, c) {
  // Components render in the same order again and again: most calls follow the one they followed before.
  const next = last.after
  if (next.a === a && next.b === b && next.c === c && arguments.length < 4) {
    last = next
    return next.out
  }
  if (arguments.length > 3) return many(arguments)
  let call = calls, plain = true
  if (a) {
    if (typeof a !== 'string') { a = flatten(a); plain = false }
    if (a !== '') call = step(call, a)
  }
  if (b && call) {
    if (typeof b !== 'string') { b = flatten(b); plain = false }
    if (b !== '') call = step(call, b)
  }
  if (c && call) {
    if (typeof c !== 'string') { c = flatten(c); plain = false }
    if (c !== '') call = step(call, c)
  }
  if (!call || call.out === undefined) return add([a, b, c])
  // Not for objects and arrays: they can change.
  if (plain) {
    if (call.a !== a) call.a = a
    if (call.b !== b) call.b = b
    if (call.c !== c) call.c = c
    last.after = call
    last = call
  }
  return call.out
}

const many = inputs => {
  let call = calls
  for (let i = 0; i < inputs.length && call; i++) {
    const part = inputs[i] && flatten(inputs[i])
    if (part) call = step(call, part)
  }
  return call && call.out !== undefined ? call.out : add(Array.from(inputs))
}

/** Merges a call that is not in `calls`, and adds it there if its list was here before. */
const add = inputs => {
  let text = ''
  for (let i = 0; i < inputs.length; i++) {
    const part = inputs[i] = inputs[i] && flatten(inputs[i])
    if (part) text = text === '' ? part : text + ' ' + part
  }
  const out = merge(text)
  if (!again) return out
  if (count === MOST) {
    // Full. Forget everything only after many calls that would have liked a place.
    if (++refused < MOST) return out
    calls = new Call()
    count = refused = 0
  }
  let call = calls
  for (const part of inputs) {
    if (!part) continue
    let next = step(call, part)
    if (!next) {
      next = new Call()
      if (call.key === undefined) { call.key = part; call.next = next } else (call.more ??= new Map()).set(part, next)
    }
    call = next
  }
  call.out = out
  count++
  return out
}
