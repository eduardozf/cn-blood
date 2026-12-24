# cn for Blood

[![CI](https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml)

Your button looks great. Then someone puts it in a toolbar.

It needs a little less padding on the sides. Do you add a `compact` prop, copy the
button styles, or let the caller pass `px-2`?

```blood
const BUTTON: str = "rounded px-4 py-2 hover:bg-blue-600"

const TOOLBAR_BUTTON: str = cn.cn([BUTTON, "px-2"])
// "rounded py-2 hover:bg-blue-600 px-2"
```

**`cn` merges Tailwind CSS v4 classes in [Blood](https://github.com/anomalyco/blood).**
The caller gets the last word on horizontal padding. The button keeps its vertical
padding, rounded corners, and hover color.

## Why not just join the strings?

Putting `px-2` last in the HTML doesn’t guarantee it wins in the stylesheet.
And sometimes you actually need both classes.

```blood
cn.merge("p-4 px-2")  // "p-4 px-2"  Keep p-4 for the top and bottom.
cn.merge("px-2 p-4")  // "p-4"       Now p-4 covers all four sides.
```

If you’ve used `clsx` and `tailwind-merge` in JavaScript, you know the drill.
Blood adds a neat trick. Since `TOOLBAR_BUTTON` is a constant, the compiler
merges the classes before the program runs. Even if you render a thousand
toolbars, you never pay for that merge at runtime.

## Try the CLI

Download [Blood 0.0.22](https://github.com/anomalyco/blood/releases/tag/v0.0.22) for your platform.
Extract the archive and add the directory containing `blood` to your `PATH`.

```sh
git clone https://github.com/eduardozf/cn-blood.git
cd cn-blood
mkdir -p out
blood build cn.main -o out/cn
printf 'px-2 py-1 px-4\n' | out/cn
# py-1 px-4
```

Each line is a separate class list. Run `out/cn < lists.txt` to merge a file, or
`out/cn --learn known.txt < lists.txt` to preload common classes.

## From one button to a whole project

Use `cn.merge` for a single string. Use `cn.cn` for a list of strings. It skips
empty entries, so you can put conditions next to the classes they control.

```blood
let classes = cn.cn([BUTTON, if compact { "px-2" } else { "" }])
```

For a render loop, reuse a `Merger` per thread. It remembers how to classify up
to 65,536 individual classes and takes about 4 MB. For a file of class lists,
a `Pool` splits the work across cores and returns the pieces in input order.

```blood
let pool = cn.Pool.new()          // needs std.tasks.Tasks
pool.learn(project_classes)       // optional, once at start-up
pool.merge_lines(text)            // one class list per line, ending with a line break
for i in 0..pool.count() { std.sys.Stdio.write_out(pool.piece(i))? }
```

## Benchmarks

On 123,712 real class lists, Blood took **76 ns per new list** on one thread,
compared with **716 ns** for JavaScript’s [`cn`](https://github.com/shadcn-ui/cn) 0.5.2.
When the same lists come up again, JavaScript’s whole-list cache wins.

Results below are in nanoseconds per list on an M4 Pro (8 performance and 4 efficiency cores).

| New lists | JS `cn` | Blood | Blood vs. JS |
|---|---|---|---|
| 1 thread, one call per list | 716 | 76 | 9.5x faster |
| 1 thread, many lists per call | 716 | 55 | 13x faster |
| 12 threads against 12 | 116 | 7.6 | 15x faster |
| 12 threads against `cn`'s 1 | 716 | 7.6 | 95x faster |

Each run starts a fresh process, warms up on half the lists, then merges the other half once.
The table reports medians across five runs for each of five random splits. On lists from repositories the warm-up has not seen,
the four rows are 9.6x, 13x, 14x and 85x.

Here’s what happens when a component renders repeatedly with the same sets of classes.

| Distinct lists on repeat, 1 thread | JS `cn` | Blood | Blood vs. JS |
|---|---|---|---|
| 1 | 27.2 | 47.4 | 1.7x slower |
| 1,000 | 6.6 | 42.7 | 6.4x slower |
| 20,000 | 20.3 | 53.8 | 2.6x slower |

In a program that leaves out `Pool`, a single call per list takes about 5 ns less.

To reproduce the comparison, run `node bench/run.mjs` with Node 22+, npm, tar and
Blood 0.0.22. It downloads the lists and packages, checks the output against
`tailwind-merge` 3.7.3 and runs the benchmarks in about 30 seconds.

## Compatibility and limits

The test suite checks 8,000 class lists against the default rules of
`tailwind-merge` 3.7.3, individually, in batches and with preloaded classes.

- Blood 0.0.22 is pre-alpha, so the compiler version is pinned.
- The library targets native Blood programs. The benchmarks exclude the cost of copying strings
  between JavaScript and WebAssembly.
- Custom rules work through `cn.compile` and `Merger.merge_with`. `Pool` and `merge` use the
  default ones. Groups that can override each other must fit in one 64-bit word.
- Variants are compared separately from the class. tailwind-merge joins them without a separator,
  so an invalid class such as `scroll-:p-1` can clash with `scroll-p-1` there but not here.

## Contributing

Follow the CLI setup above, then run `blood test` from the repository root. For a merge bug,
include the input, expected output and actual output in the issue. Add a regression test in
`src/cn_tests.blood` with your fix.

To measure performance locally, run the optional benchmarks.

```sh
node bench/run.mjs                               # compare with cn and tailwind-merge
blood build cn.first.main -o out/first --opt 3   # first call, and compile-time lists
```

| File | Contents |
|---|---|
| `src/rules.blood` | The Tailwind rules, as text. Edit this to change them |
| `src/tables.blood` | Turns the rules into lookup tables while compiling |
| `src/checks.blood` | Value checks such as `<num>` and `<arb:len>` |
| `src/merge.blood` | The engine and the public API |
| `testdata/cases.tsv` | 8,000 inputs with tailwind-merge's results |

## Credits

Rules and semantics come from [tailwind-merge](https://github.com/dcastil/tailwind-merge) by Dany
Castillo (MIT, see `LICENSE-tailwind-merge.txt`). The JavaScript [`cn`](https://github.com/shadcn-ui/cn)
by shadcn and Aiden Bai is the speed reference. The benchmark's class lists come from its
repository.

## License

MIT, see `LICENSE`. The rules and test cases derive from tailwind-merge, whose license is in
`LICENSE-tailwind-merge.txt`.
