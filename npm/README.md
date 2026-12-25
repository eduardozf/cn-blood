# cn-blood

A faster `cn()` for Tailwind CSS v4. It does the work of `clsx` + `tailwind-merge`, with the same results. The merging is
written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly.

It isn’t on npm. Copy `index.js`, `index.d.ts`, `engine.js` and the two license files into your project, for example into
`lib/cn-blood`:

```ts
import { cn } from "./lib/cn-blood"

cn("px-4 py-2", active && "bg-blue-500", { "font-bold": big }, "p-6")
// "bg-blue-500 font-bold p-6"
```

With shadcn/ui, make this all of `lib/utils.ts`, if it only has `cn`:

```ts
export { cn } from "./cn-blood"
```

There is nothing to set up or wait for. It works in the first render, on the server and in the browser.

## Is it for you?

| | `cn-blood` | `cn` 0.5.2 | `cnfast` 0.2.0 | `clsx` + `tailwind-merge` 3.7.3 |
|---|---:|---:|---:|---:|
| A new list, Chromium | **248 ns** | 496 ns | 660 ns | 1,453 ns |
| A new list, WebKit | **225 ns** | 698 ns | 586 ns | 1,599 ns |
| A new list, Node.js | **249 ns** | 729 ns | 930 ns | 2,004 ns |
| 1,000 calls that repeat, Chromium | **7.4 ns** | 8.7 ns | 10.7 ns | 2,403 ns |
| 1,000 calls that repeat, WebKit | 10.0 ns | **9.0 ns** | 17.0 ns | 2,973 ns |
| 1,000 calls in random order, Node.js | 29 ns | 13 ns | **9.6 ns** | 1,059 ns |
| A page of 1,000 calls, 50 of them new, Node.js | **47 ns** | 122 ns | 143 ns | 4,252 ns |
| Size, minified and gzipped | 21.2 KB | 10.8 KB | 13.8 KB | **9.2 KB** |

Time per call on an Apple M4 Pro. `tailwind-merge` remembers 500 lists; an app that repeats fewer than that gets much
better times from it than these.

**Good for** apps that build many different class lists: big tables, editors, dashboards, pages rendered on the server.

**Not worth it** if every kilobyte of your page counts. 1,000 new lists take 0.25 ms with this and 0.5 ms with `cn`, so in
most apps nobody will notice the difference.

## Where it works

- Chrome and Edge 115+, Safari 16.4+, Firefox 89+ and Node.js 18+. Tried with React 19, Vite and Next.js.
- **Not in edge runtimes**, such as Cloudflare Workers or Next.js with `runtime = "edge"`: they don’t let a program compile
  WebAssembly while it runs.
- If your site sends a Content Security Policy, `script-src` needs `'wasm-unsafe-eval'`.
- Only the default Tailwind CSS v4 classes. There is no `extendTailwindMerge` yet, so stay with your library if you use
  that, or a class prefix.
- It is an ES module, and reserves about 4 MB of memory.

When it can’t start, the first call throws an error that says so.

## The same results?

`npm test` compares it with `clsx` 2.1.1 and `tailwind-merge` 3.7.3: 8,000 test cases, and random lists, numbers and kinds
of inputs. With the 123,712 real lists that `../bench/run.mjs` downloads, that is almost a million checks and 0
differences.

[Source, native version and benchmarks](https://github.com/eduardozf/cn-blood). MIT licensed. The rules derive from Dany
Castillo’s [tailwind-merge](https://github.com/dcastil/tailwind-merge), under its MIT license.
