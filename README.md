<p align="center">
  <img src="assets/cn-blood.jpg" alt="cn, rewritten in Blood: 8.7× faster than cn" width="100%">
</p>

<p align="center">
  <b>The class merger behind shadcn/ui, rewritten from scratch in <a href="https://github.com/anomalyco/blood">Blood</a>.</b><br>
  8.7× faster than <code>cn</code>. 27× faster than <code>clsx</code> + <code>tailwind-merge</code>. The same results.
</p>

<p align="center">
  <a href="https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml"><img src="https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-dc1f3a" alt="MIT license"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-dc1f3a" alt="Tailwind CSS v4"></a>
</p>

<p align="center">
  <img src="assets/benchmark.svg" alt="Time to merge one new class list. Blood 62 ns, cn 539 ns, cnfast 1,143 ns, clsx + tailwind-merge 1,647 ns." width="100%">
</p>

## Why should you care?

If you use shadcn/ui, almost every component on your page runs `cn()` each time it renders. It’s one of the most repeated
little jobs in modern frontend, and good people have already made it fast.

This project asks how fast it can really get.

- **62 nanoseconds.** That’s one class list it has never seen, merged. Light travels about 18 meters in that time.
- **16 million new lists per second**, on a single core.
- **Free when nothing changes.** If the classes are constants, Blood merges them while it compiles. Your program does no
  work at all.
- **Fast without cheating.** 247,424 results compared with `tailwind-merge`, 0 differences.
- **48 out of 48.** On an Apple M4 Pro it beats `cn`, `cnfast` and `clsx` + `tailwind-merge` in every case we measure.

## The numbers

| Time per call | Blood | `cn` | `cnfast` | `clsx` + `tailwind-merge` |
|---|---:|---:|---:|---:|
| A new class list | **62 ns** | 539 ns | 1,143 ns | 1,647 ns |
| A new class list, 12 threads | **9.9 ns** | 106 ns | 212 ns | 275 ns |
| Every class call in shadcn/ui, styles kept | **1.7 ns** | 9.3 ns | 7.4 ns | 1,735 ns |
| A page of 1,000 calls, 50 of them new | **12 ns** | 122 ns | 132 ns | 4,341 ns |

That third row is **over 1,000× faster than `tailwind-merge`**. Not every lead is that big, and the closest one is only
5%. [See all the results](#performance), including the narrow ones.

## Can I use it in my React app?

Yes. As with shadcn/ui, you copy the code into your project:

1. Copy [`index.js`](npm/index.js), [`index.d.ts`](npm/index.d.ts), [`engine.js`](npm/engine.js) and the two license
   files from [`npm`](npm) into `lib/cn-blood`.
2. Make this all of `lib/utils.ts`, if it only has `cn`:

```ts
export { cn } from "./cn-blood"
```

Your components stay as they are.

It is the same Blood code, compiled to WebAssembly. That makes it slower than the native program above, but still faster
than the others:

| A new class list | `cn-blood` | `cn` | `cnfast` | `clsx` + `tailwind-merge` |
|---|---:|---:|---:|---:|
| Chromium | **248 ns** | 496 ns (2.0×) | 660 ns (2.7×) | 1,453 ns (5.9×) |
| WebKit, the engine of Safari | **225 ns** | 698 ns (3.1×) | 586 ns (2.6×) | 1,599 ns (7.1×) |
| Node.js | **249 ns** | 729 ns (2.9×) | 930 ns (3.7×) | 2,004 ns (8.1×) |

Calls that repeat take 7 to 10 ns in a browser, about the same as `cn`.

**The catch is size.** It adds 21 KB to your page, gzipped. `cn` adds 11 KB, and `clsx` + `tailwind-merge` 9 KB. In most
apps nobody will notice the speed: 1,000 new lists take 0.25 ms here and 0.5 ms with `cn`. It pays off when you build many
different class lists, as in big tables, editors and pages rendered on the server.

**Keep your library** if you use `extendTailwindMerge` or a class prefix, or run on Cloudflare Workers or the Next.js edge
runtime. [All the numbers and requirements](npm/README.md).

## What it looks like

Write your base style once. Then override only what changes.

```blood
const BASE: str = "px-4 py-2 text-sm"
const SMALL: str = cn.cn([BASE, "px-2 text-xs"])
// "py-2 px-2 text-xs"
```

`px-2` replaces `px-4`, `text-xs` replaces `text-sm`, and `py-2` stays. `SMALL` is a constant, so all of this is already
done before your program starts.

For styles that change while it runs, it’s the `cn` you know:

```blood
let classes = cn.cn([BASE, if active { "font-bold" } else { "" }, overrides])
```

## Try it in a minute

Download [Blood 0.0.22](https://github.com/anomalyco/blood/releases/tag/v0.0.22), extract it, and add its folder to your
`PATH`. Then:

```sh
git clone https://github.com/eduardozf/cn-blood.git
cd cn-blood
mkdir -p out
blood build cn.main -o out/cn
printf 'p-4 px-2\npx-2 p-4\n' | out/cn
```

One line in, one line out:

```text
p-4 px-2
p-4
```

For a whole file, run `out/cn < lists.txt`. If some lists are very common, put them in a file and preload them with
`out/cn --learn known.txt < lists.txt`.

Think it’s cool? A star helps other people find it.

---

## Going deeper

The rest is for people who want to use it, check it or change it.

[Conflicts](#what-counts-as-a-conflict) · [Repeated lists](#merging-the-same-lists-again) ·
[Many lists](#processing-many-lists) · [Performance](#performance) · [Development](#compatibility-and-development)

### What counts as a conflict?

The order of classes in HTML doesn’t decide which CSS rule wins. If you append
`px-2` to `px-4`, both rules still apply. `cn` removes the one you meant to replace.

A class survives if it still does something useful. For example, `px-2` only
changes horizontal padding, so it can’t fully replace `p-4`.

```blood
cn.merge("p-4 px-2")        // "p-4 px-2"       keep vertical padding
cn.merge("px-2 p-4")        // "p-4"            replace all four sides
cn.merge("p-4 hover:p-2")  // "p-4 hover:p-2"  keep the hover style
```

### Merging the same lists again

A `Cache` remembers what it merged. `cache.cn` takes the same parts as `cn.cn`, and recognizes a
call that came before without joining them.

```blood
let cache = cn.Cache.new()
page.push_bytes(cache.cn([BASE, if active { "font-bold" } else { "" }, overrides]))
```

The result lasts until the next call. To return it from a function, or to pass it to the next call, take a
copy with `.to_vec()`.

For the styles you use most, keep a `cn.List`. Joining two or three of those is one table lookup after the first time.

```blood
let base = cache.list("px-4 py-2 text-sm")
let active = cache.list("font-bold")

let both = cache.join(base, if on { active } else { cn.NONE })
cache.text(both)              // "px-4 py-2 text-sm font-bold"
cache.join3(base, active, cn.NONE)            // like cn(base, variant, extra)
cache.join_all([base, active, base, active])  // any number
cache.merge("p-4 px-2 p-1")   // "p-1", for text that is one string already
```

Make one cache per thread and keep it. It reserves about 27 MB, most of which is only
taken from the system when it is used. Lists passed
to `cn` and `merge` are forgotten when it fills up. Those from `list` and `join` stay
for as long as the cache lives, and the program stops if they reach 4 GB, so use them for styles, not for
arbitrary input.

### Processing many lists

For a lot of text at once, results go to a buffer instead.

- **One thread** — Create a merger with `cn.Merger.new()` and call `merge_lines`.
  It reuses work across lists that share classes, in about 4 MB.
- **All cores** — Use `cn.Pool.new()` to distribute newline-terminated
  lists across cores. Read the output pieces in order to preserve input order.

See the [CLI implementation](src/main.blood) for a complete example of using
a pool, including optional preloading with `learn`.

### Performance

On an Apple M4 Pro, faster than [`cn`](https://github.com/shadcn-ui/cn), `cnfast` and `clsx` + `tailwind-merge` in all
48 cases of the [benchmark](bench/run.mjs), though in the closest one by only 5%. On an older Intel Core i7-7700, faster
in 45, and level with `cnfast` in the other three: a single call that repeats, with its parts as text.

All 247,424 results it checks match `tailwind-merge` 3.7.3. `cn` and `cnfast`, which follow older versions of it, differ
in 363 and 413.

| ns per call | Blood | `cn` | `cnfast` | `clsx` + `tailwind-merge` |
|---|---:|---:|---:|---:|
| New lists | **61.7** | 539 (8.7×) | 1,143 (18×) | 1,647 (27×) |
| New lists, 12 threads | **9.87** | 106 (11×) | 212 (21×) | 275 (27×) |
| The 3,265 calls of shadcn/ui, kept styles | **1.65** | 9.25 (5.6×) | 7.35 (4.5×) | 1,735 (1,047×) |
| The same, as text | **3.93** | 9.25 (2.4×) | 7.35 (1.9×) | 1,735 (439×) |
| 1,000 different `cn(a, b)`, kept styles | **1.56** | 7.99 (5.1×) | 6.48 (4.1×) | 3,175 (2,040×) |
| The same, as text | **4.08** | 7.99 (2.0×) | 6.48 (1.6×) | 3,175 (780×) |
| 20,000 different `cn(a, b)`, kept styles | **1.97** | 807 (409×) | 13.8 (7.0×) | 3,340 (1,703×) |
| The same, as text | **4.57** | 807 (174×) | 13.8 (3.0×) | 3,340 (721×) |
| One `cn(a, b)` again and again, as text | **2.82** | 7.11 (2.5×) | 3.30 (1.2×) | 220 (78×) |
| 1,000 different `cn(a, b)` in random order, as text | **9.63** | 62.1 (6.4×) | 11.8 (1.2×) | 2,354 (245×) |
| A page of 1,000 calls, 50 of them new | **11.9** | 122 (10×) | 132 (11×) | 4,341 (364×) |
| The first call, with JavaScript’s library already loaded | **55 µs** | 488 µs (9.2×) | 3.0 ms (59×) | 2.8 ms (52×) |

Apple M4 Pro, one thread unless noted. In brackets: how many times faster Blood is. “Kept styles” are parts
held as `cn.List`; “text” is plain strings through `cache.cn`.

**Before you quote a number**

- **This is a compiled program against JavaScript in Node.js.** In a React app you would use the
  [version for React apps](npm/README.md), which is slower than this and has its own numbers.
- **The lead is smallest when the same calls repeat as plain text.** JavaScript knows a string it has seen by its
  address, while Blood compares every byte. With up to 1,000 different calls, the lead over the closest rival is 1.05× to
  2.7×. In a separate test, even a C program that was told the right entry, and only compared the text, led
  by just 1.2× to 3.6×.
- **Keeping styles has a price up front.** Making a `cn.List` takes about 165 ns, and joining two for the first time
  about 318 ns. That is not in the table.
- **Other processors give other leads.** On the i7-7700, new lists are 10× or more faster than `cn`, and kept styles lead the
  closest rival by 2.5× or more, but the first call is only about twice as fast as `cn`’s.

All 48 cases on both machines, with the range over five rounds, are in [RESULTS.md](bench/RESULTS.md).

<details>
<summary>Benchmark method and reproduction</summary>

The class lists are the 123,712 distinct ones from 58 repositories in `cn`’s own benchmark suite.

- **Rivals run in their fastest mode** for each case: `cn` and `tailwind-merge` with and without their caches, `cnfast`
  with its normal and its call-site function. JavaScript warms up first, for up to two seconds, except in the first-call
  case.
- **New lists** — Both sides warm up on half the lists and merge the other half once. The split changes every round. One
  case warms up and measures on separate repositories.
- **Calls that repeat** — Up to 40,000 different calls, in the same order every time, as when a page renders again, and
  in a new random order each time. Both sides read the length of every result.
- **Times** are the median of five rounds, in which the libraries take turns. The lead is the median of the leads of the
  rounds, so it can differ a little from dividing the two times. Making the input strings is not timed.

With Blood 0.0.22, Node.js 22+, npm and tar installed, run this from the repository root. It takes about ten minutes,
downloads the lists and packages, checks all results against `tailwind-merge`, and prints every case where Blood is
behind.

```sh
mkdir -p out
node bench/run.mjs --all
```

To measure the first merge and access to a compile-time constant separately, run

```sh
blood build cn.first.main -o out/first --opt 3
out/first
```

</details>

### Compatibility and development

This project pins Blood 0.0.22, because the language is still in pre-alpha.

Run `blood test` from the repository root. The suite checks [8,000 examples](testdata/cases.tsv)
against the default rules of [tailwind-merge 3.7.3](https://github.com/dcastil/tailwind-merge)
one list at a time, from a cache, in batches and with preloaded classes.

One known difference affects malformed input. Blood compares variants and
class names separately. This keeps `scroll-:p-1` distinct from `scroll-p-1`,
which can collide in `tailwind-merge`. In 1.2 million random, mostly malformed lists, 27 results differed this way.

For custom rules, use `cn.compile` and `Merger.merge_with`. The top-level
helpers, `Cache` and `Pool` use the default rules. Groups that can override one another
must fit in a single 64-bit word.

| To change | Start here |
|---|---|
| Tailwind class groups and conflicts | [rules.blood](src/rules.blood) |
| Compile-time lookup tables | [tables.blood](src/tables.blood) |
| Numeric and arbitrary value checks | [checks.blood](src/checks.blood) |
| Merge logic, batches and threads | [merge.blood](src/merge.blood) |
| Remembered lists and joins | [cache.blood](src/cache.blood) |
| The WebAssembly engine | [web.blood](src/web.blood) |
| The JavaScript around it | [npm/index.js](npm/index.js) |
| Regression tests | [cn_tests.blood](src/cn_tests.blood), [npm/test.mjs](npm/test.mjs) |

After a change to the rules or the engine, run `npm install && npm run build && npm test` in `npm`. The build also needs
`wasm-ld`, which comes with LLVM.

When [reporting a merge bug](https://github.com/eduardozf/cn-blood/issues/new),
include the input, expected output and actual output.

## Credits and license

[MIT](LICENSE). The rules and test cases derive from Dany Castillo’s
[tailwind-merge](https://github.com/dcastil/tailwind-merge), covered by its
[MIT license](LICENSE-tailwind-merge.txt). The benchmark uses
[cn](https://github.com/shadcn-ui/cn) by shadcn and Aiden Bai and the class
lists from their repository.
