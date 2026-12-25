// Makes engine.js: ../src/web.blood as WebAssembly, in text form. node build.mjs
// Needs Blood 0.0.22 (`blood` on the PATH or in $BLOOD) and wasm-ld (on the PATH or in $BLOOD_WASM_LD).
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url)), work = fs.mkdtempSync(path.join(os.tmpdir(), 'cn-blood-'))
const file = name => path.join(work, name)
const tool = name => path.join(here, 'node_modules', '.bin', name)
const run = (command, ...args) => execFileSync(command, args, { cwd: path.dirname(here), stdio: ['ignore', 'ignore', 'inherit'], env: { BLOOD_WASM_LD: 'wasm-ld', ...process.env } })

run(process.env.BLOOD ?? 'blood', 'build', 'cn.web_merge', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '--opt', 'z', '-o', file('all.wasm'))
// Only features that the browsers in README.md have.
const features = ['--mvp-features', '--enable-simd', '--enable-bulk-memory', '--enable-sign-ext', '--enable-nontrapping-float-to-int', '--enable-mutable-globals', '--enable-multivalue', '--enable-reference-types']
// Only what index.js uses.
const names = ['memory', 'cn_merge', 'cn_start']
fs.writeFileSync(file('graph.json'), JSON.stringify([{ name: 'root', root: true, reaches: names }, ...names.map(name => ({ name, export: name }))]))
run(tool('wasm-metadce'), ...features, file('all.wasm'), '-f', file('graph.json'), '-o', file('used.wasm'))
run(tool('wasm-opt'), ...features, '-Oz', '--converge', '--strip-debug', '--strip-producers', '--strip-target-features', file('used.wasm'), '-o', file('engine.wasm'))
const bytes = fs.readFileSync(file('engine.wasm'))
fs.rmSync(work, { recursive: true })

// One character for each of the 91 commonest bytes and two for the others: it compresses as well as the bytes do,
// and far better than base64. All are printable ASCII without `"` and `\`.
const chars = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter(c => c !== '"' && c !== '\\')
const often = new Array(256).fill(0)
for (const b of bytes) often[b]++
const order = [...often.keys()].sort((a, b) => often[b] - often[a] || a - b), text = new Array(256)
order.forEach((b, i) => { text[b] = i < 91 ? chars[i + 2] : chars[Math.floor((i - 91) / 93)] + chars[(i - 91) % 93] })
const code = Array.from(bytes, b => text[b]).join('')

fs.writeFileSync(path.join(here, 'engine.js'), `// Made by build.mjs from ../src/web.blood. Do not edit.
const order = [${order}]
const code = "${code}"
const at = i => { const c = code.charCodeAt(i); return c - 32 - (c > 34) - (c > 92) }
export default () => {
  const out = new Uint8Array(${bytes.length})
  for (let i = 0, n = 0; n < out.length; n++) {
    const k = at(i++)
    out[n] = order[k > 1 ? k - 2 : 91 + k * 93 + at(i++)]
  }
  return out
}
`)
console.log(`engine.js: ${bytes.length} bytes of WebAssembly`)
