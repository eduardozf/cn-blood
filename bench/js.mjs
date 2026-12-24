// The JavaScript side. Each run warms up once, times one pass and prints "<ns per list>".
//   each WARM FILE            one cn() call per list, on lists the warm-up did not have
//   threads WARM FILE COUNT   the same lists shared by COUNT worker threads, each fully warmed up
//   again FILE PASSES         the same lists over and over
import fs from 'node:fs'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import { cn } from 'cn'

// Buffer round trip: flat strings, as if they had been written in the source.
const read = f => fs.readFileSync(f, 'utf8').trimEnd().split('\n').map(s => Buffer.from(s).toString())
let sink = 0 // keeps the engine from dropping the calls
const pass = lists => { for (const l of lists) sink += cn(l).length }
const print = (ms, lists) => console.log((ms * 1e6) / lists, sink > 0 ? '' : 'nothing merged')

if (!isMainThread) {
  const { warm, file, shared } = workerData
  const next = new Int32Array(shared)
  const lists = read(file)
  pass(read(warm))
  parentPort.postMessage('ready')
  Atomics.wait(next, 0, 0)
  for (;;) {
    const from = Atomics.add(next, 1, 512)
    if (from >= lists.length) break
    const to = Math.min(from + 512, lists.length)
    for (let i = from; i < to; i++) sink += cn(lists[i]).length
  }
  parentPort.postMessage(sink)
} else {
  const [mode, a, b, count] = process.argv.slice(2)
  if (mode === 'each') {
    const warm = read(a), lists = read(b)
    pass(warm)
    const t = performance.now()
    pass(lists)
    print(performance.now() - t, lists.length)
  } else if (mode === 'again') {
    const lists = read(a)
    for (let i = 0; i < +b; i++) pass(lists)
    const t = performance.now()
    for (let i = 0; i < +b; i++) pass(lists)
    print(performance.now() - t, lists.length * +b)
  } else {
    const shared = new SharedArrayBuffer(8), next = new Int32Array(shared), lists = read(b).length
    let ready = 0, left = +count, t = 0
    for (let i = 0; i < +count; i++) {
      new Worker(new URL(import.meta.url), { workerData: { warm: a, file: b, shared } }).on('message', m => {
        if (m !== 'ready') { sink += m; if (--left === 0) print(performance.now() - t, lists) }
        else if (++ready === +count) { t = performance.now(); Atomics.store(next, 0, 1); Atomics.notify(next, 0) }
      })
    }
  }
}
