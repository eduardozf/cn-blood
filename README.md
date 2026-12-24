# cn for Blood

[![CI](https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml)

Merge Tailwind CSS v4 classes in [Blood](https://github.com/anomalyco/blood).
Define a base style once, then override just the classes that change.

```blood
const BASE: str = "px-4 py-2 text-sm"
const SMALL: str = cn.cn([BASE, "px-2 text-xs"])
// "py-2 px-2 text-xs"
```

The smaller size replaces the horizontal padding and font size, keeping `py-2`.
Because `SMALL` is a constant, Blood does the entire merge at compile time.

For dynamic styles, pass the parts in order. `cn.cn` skips empty strings and resolves
conflicts in favor of later classes.

```blood
let classes = cn.cn([BASE, if active { "font-bold" } else { "" }, overrides])
```

## What counts as a conflict?

The order of classes in HTML doesn’t decide which CSS rule wins. If you append
`px-2` to `px-4`, both rules still apply. `cn` removes the one you meant to replace.

A class survives if it still does something useful. For example, `px-2` only
changes horizontal padding, so it can’t fully replace `p-4`.

```blood
cn.merge("p-4 px-2")        // "p-4 px-2"       keep vertical padding
cn.merge("px-2 p-4")        // "p-4"            replace all four sides
cn.merge("p-4 hover:p-2")  // "p-4 hover:p-2"  keep the hover style
```

## Try it from the command line

Extract [Blood 0.0.22](https://github.com/anomalyco/blood/releases/tag/v0.0.22)
and add the directory containing `blood` to your `PATH`. The project pins this
version because Blood is still in pre-alpha.

```sh
git clone https://github.com/eduardozf/cn-blood.git
cd cn-blood
mkdir -p out
blood build cn.main -o out/cn
printf 'p-4 px-2\npx-2 p-4\n' | out/cn
```

Each input line produces one output line.

```text
p-4 px-2
p-4
```

For a file, run `out/cn < lists.txt`. If you already have a list of common classes,
`out/cn --learn known.txt < lists.txt` preloads them before processing stdin.

## Processing many lists

A `Merger` caches individual utilities, so it can reuse work across lists that
share classes. One merger holds up to 65,536 classes and uses about 4 MB.

- **Streaming input** — Create a merger with `cn.Merger.new()` per thread. Call
  `merge_into` for one list or `merge_lines` for a batch.
- **One large input** — Use `cn.Pool.new()` to distribute newline-terminated
  lists across cores. Read the output pieces in order to preserve input order.

See the [CLI implementation](src/main.blood) for a complete example of using
a pool, including optional preloading with `learn`.

## Performance

On an Apple M4 Pro, a single thread merged new class lists in **76 ns per list**
with a reusable Blood merger and **716 ns** with JavaScript’s
[`cn` 0.5.2](https://github.com/shadcn-ui/cn). JavaScript’s `cn` caches complete
results, which gives it the advantage when the same strings recur.

| Workload | JavaScript (ns/list) | Blood (ns/list) |
|---|---:|---:|
| New lists, one call per list | 716 | 76 |
| New lists, batched in Blood | 716 | 55 |
| New lists, 12 threads each | 116 | 7.6 |
| One list repeated | 27.2 | 47.4 |
| 1,000 lists repeated | 6.6 | 42.7 |
| 20,000 lists repeated | 20.3 | 53.8 |

All rows use one thread unless marked otherwise. Lower is better.

<details>
<summary>Benchmark method and reproduction</summary>

The [benchmark](bench/run.mjs) uses 123,712 distinct class lists from 58
repositories in the JavaScript `cn` benchmark suite. The machine had eight
performance cores and four efficiency cores.

For new lists, each process warms up on half the data and merges the other
half once. The table reports the median of five runs per split, then the median
across five random splits. When warm-up and timed data come from separate
repositories, the single-thread, one-call-per-list speedup is 9.6×.

Repeated-list runs cycle through the same set for at least two million merges.
The table reports the median of five runs.

With Blood 0.0.22, Node.js 22+, npm and tar installed, run the following from
the repository root. The script downloads the dataset and npm dependencies,
checks results against `tailwind-merge` and times both implementations.

```sh
mkdir -p out
node bench/run.mjs
```

To measure the first runtime merge and access to a compile-time constant separately, run

```sh
blood build cn.first.main -o out/first --opt 3
out/first
```

</details>

## Compatibility and development

Run `blood test` from the repository root. The suite checks [8,000 examples](testdata/cases.tsv)
against the default rules of [tailwind-merge 3.7.3](https://github.com/dcastil/tailwind-merge)
one list at a time, in batches and with preloaded classes.

One known difference affects malformed input. Blood compares variants and
class names separately. This keeps `scroll-:p-1` distinct from `scroll-p-1`,
which can collide in `tailwind-merge`.

For custom rules, use `cn.compile` and `Merger.merge_with`. The top-level
helpers and `Pool` use the default rules. Groups that can override one another
must fit in a single 64-bit word.

| To change | Start here |
|---|---|
| Tailwind class groups and conflicts | [rules.blood](src/rules.blood) |
| Compile-time lookup tables | [tables.blood](src/tables.blood) |
| Numeric and arbitrary value checks | [checks.blood](src/checks.blood) |
| Merge logic and public API | [merge.blood](src/merge.blood) |
| Regression tests | [cn_tests.blood](src/cn_tests.blood) |

When [reporting a merge bug](https://github.com/eduardozf/cn-blood/issues/new),
include the input, expected output and actual output.

## Credits and license

[MIT](LICENSE). The rules and test cases derive from Dany Castillo’s
[tailwind-merge](https://github.com/dcastil/tailwind-merge), covered by its
[MIT license](LICENSE-tailwind-merge.txt). The benchmark uses
[cn](https://github.com/shadcn-ui/cn) by shadcn and Aiden Bai and the class
lists from their repository.
