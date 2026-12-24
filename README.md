# cn for Blood

[![CI](https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/eduardozf/cn-blood/actions/workflows/ci.yml)

Joins and merges Tailwind CSS v4 classes, written entirely in [Blood](https://github.com/anomalyco/blood).
Gives the same results as `clsx` + `tailwind-merge` 3.7.3 with the default rules.

```blood
// Known while compiling: merged by the compiler, free at run time.
const BUTTON: str = cn.merge("px-2 py-1 px-4")            // "py-1 px-4"

// Known at run time.
let classes = cn.cn([BUTTON, if active { "px-2" } else { "" }])
```

For many lists, keep a `Merger` (one per thread), or a `Pool` for all cores:

```blood
let pool = cn.Pool.new()          // needs std.tasks.Tasks
pool.learn(project_classes)       // optional, once at start-up
pool.merge_lines(text)            // one class list per line, ending with a line break
for i in 0..pool.count() { write(pool.piece(i)) }
```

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

## Speed

`node bench/run.mjs` compares this library with JavaScript's `cn` 0.5.2 on 123,712 real class lists, and
its output with tailwind-merge. It needs Node 22+, npm, tar and Blood 0.0.22, downloads the lists and
packages, and takes about 30 seconds. On an M4 Pro (8 fast and 4 efficient cores), in ns per list:

| New lists | `cn` | Blood | |
|---|---|---|---|
| 1 thread, one call per list | 716 | 76 | 9.5x faster |
| 1 thread, many lists per call | 716 | 55 | 13x faster |
| 12 threads against 12 | 116 | 7.6 | 15x faster |
| 12 threads against `cn`'s 1 | 716 | 7.6 | 95x faster |

Both warm up on one half of the lists, then merge the other half once, in a fresh process each time:
the median of 5 runs on each of 5 random halves. On lists from repositories the warm-up has not seen,
the four rows are 9.6x, 13x, 14x and 85x.

For lists that repeat, as when a component renders again, `cn` is faster, because it caches whole
results and `Merger` does not:

| Repeated lists, 1 thread | `cn` | Blood | |
|---|---|---|---|
| 1 | 27.2 | 47.4 | 1.7x slower |
| 1,000 | 6.6 | 42.7 | 6.4x slower |
| 20,000 | 20.3 | 53.8 | 2.6x slower |

A `Merger` takes about 4 MB: it remembers up to 65,536 classes. One call per list is about 5 ns quicker
in a program that does not use `Pool`.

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

## Limits

- Blood 0.0.22 is pre-alpha, so the compiler version is pinned.
- It runs in Blood programs. It is not a JavaScript package, and calling it from JavaScript through
  WebAssembly would lose the speed: copying the strings costs more than JavaScript's `cn`.
- Custom rules work through `cn.compile` and `Merger.merge_with`; `Pool` and `merge` use the
  default ones. Groups that can override each other must fit in one 64-bit word.
- Variants are compared separately from the class. tailwind-merge joins them without a separator,
  so an invalid class such as `scroll-:p-1` can clash with `scroll-p-1` there but not here.

## Credits

Rules and semantics come from [tailwind-merge](https://github.com/dcastil/tailwind-merge) by Dany
Castillo (MIT, see `LICENSE-tailwind-merge.txt`). The JavaScript [`cn`](https://github.com/shadcn-ui/cn)
by shadcn and Aiden Bai is the speed reference. The benchmark's class lists come from its
repository.

## License

MIT, see `LICENSE`. The rules and test cases derive from tailwind-merge, whose license is in
`LICENSE-tailwind-merge.txt`.
