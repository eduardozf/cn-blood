# Benchmark results

What `node bench/run.mjs --all` printed. Each case shows the fastest mode of each library, and below it all modes
and the range of the lead over five rounds. How it is measured is in the [README](../README.md#performance).

## Apple M4 Pro

The closest case, `cn(a, b, c)` as text in random order, was measured again over 13 rounds: Blood was ahead in each, by 5%
in the median one.

```text
ns per call; how many times faster Blood is                          Blood                    cn                cnfast        tailwind-merge

New lists
  one call per list                                                   61.7      539         8.7x    1,143          18x    1,647          27x
      cn 914, cn-uncached 539, cnfast 1,143, tailwind-merge 1,981, tailwind-merge-uncached 1,647; range of the lead: cn 8.0-9.1x, cnfast 17.7-18.9x, tailwind-merge 25.4-27.9x
  all in one Blood call, joining them included                        69.0      539         7.7x    1,143          16x    1,647          24x
      cn 914, cn-uncached 539, cnfast 1,143, tailwind-merge 1,981, tailwind-merge-uncached 1,647; range of the lead: cn 7.6-7.8x, cnfast 15.8-16.8x, tailwind-merge 22.8-25.5x
  12 threads on both sides                                            9.87      106          11x      212          21x      275          27x
      cn-uncached 106, cnfast 212, tailwind-merge-uncached 275; range of the lead: cn 7.1-15.7x, cnfast 18.2-25.4x, tailwind-merge 22.5-32.1x
  one call per list, strings scattered in memory                      82.3      598         7.3x    1,077          13x    1,650          20x
      cn-uncached 598, cnfast 1,077, tailwind-merge-uncached 1,650; range of the lead: cn 6.8-7.6x, cnfast 12.1-14.0x, tailwind-merge 19.2-20.7x

New lists from other repositories
  one call per list                                                   69.4      562         8.1x    1,083          16x    1,770          26x
      cn 863, cn-uncached 562, cnfast 1,083, tailwind-merge 2,167, tailwind-merge-uncached 1,770; range of the lead: cn 7.8-8.5x, cnfast 14.2-17.1x, tailwind-merge 25.1-25.9x
  all in one Blood call, joining them included                        78.5      562         7.2x    1,083          14x    1,770          23x
      cn 863, cn-uncached 562, cnfast 1,083, tailwind-merge 2,167, tailwind-merge-uncached 1,770; range of the lead: cn 7.0-7.3x, cnfast 13.4-14.2x, tailwind-merge 21.5-23.7x
  12 threads on both sides                                            9.76      130          13x      290          30x      351          35x
      cn-uncached 130, cnfast 290, tailwind-merge-uncached 351; range of the lead: cn 12.1-14.3x, cnfast 28.4-31.3x, tailwind-merge 29.5-41.3x

cn(a) again
  1 call, parts are cn.List                                           0.52     6.50          13x     2.74         5.3x     15.4          30x
      cn 6.50, cnfast 4.76, cnfast-site 2.74, tailwind-merge 15.4; range of the lead: cn 12.5-13.5x, cnfast 5.3-5.4x, tailwind-merge 29.7-33.5x
  1 call, parts are text                                              2.01     6.50         3.2x     2.74         1.3x     15.4         7.6x
      cn 6.50, cnfast 4.76, cnfast-site 2.74, tailwind-merge 15.4; range of the lead: cn 2.9-3.3x, cnfast 1.1-1.4x, tailwind-merge 7.3-7.8x
  1,000 different calls, parts are cn.List                            0.53     7.48          14x     7.58          15x    1,507        2818x
      cn 7.48, cnfast 9.53, cnfast-site 7.58, tailwind-merge 1,507; range of the lead: cn 13.7-14.6x, cnfast 14.2-14.9x, tailwind-merge 2784.5-2981.2x
  1,000 different calls, parts are text                               2.82     7.48         2.6x     7.58         2.7x    1,507         536x
      cn 7.48, cnfast 9.53, cnfast-site 7.58, tailwind-merge 1,507; range of the lead: cn 2.3-2.8x, cnfast 2.5-2.9x, tailwind-merge 479.9-571.6x
  20,000 different calls, parts are cn.List                           0.85     14.2          17x     8.63          10x    1,667        1939x
      cn 14.2, cnfast 110, cnfast-site 8.63, tailwind-merge 1,667; range of the lead: cn 16.0-16.8x, cnfast 9.5-10.5x, tailwind-merge 1832.0-1975.5x
  20,000 different calls, parts are text                              3.23     14.2         4.4x     8.63         2.7x    1,667         513x
      cn 14.2, cnfast 110, cnfast-site 8.63, tailwind-merge 1,667; range of the lead: cn 4.3-4.6x, cnfast 2.6-2.8x, tailwind-merge 507.5-531.8x
  1,000 different calls, random order, parts are cn.List              0.51     9.47          18x     8.48          17x    1,135        2183x
      cn 9.47, cnfast 8.48, cnfast-site 9.61, tailwind-merge 1,135; range of the lead: cn 18.2-18.7x, cnfast 15.5-17.2x, tailwind-merge 2153.6-2239.0x
  1,000 different calls, random order, parts are text                 6.51     9.47         1.5x     8.48         1.3x    1,135         174x
      cn 9.47, cnfast 8.48, cnfast-site 9.61, tailwind-merge 1,135; range of the lead: cn 1.4-1.5x, cnfast 1.2-1.4x, tailwind-merge 167.6-177.5x

cn(a, b) again
  1 call, parts are cn.List                                           0.92     7.11         7.7x     3.30         3.6x      220         241x
      cn 7.11, cnfast 4.65, cnfast-site 3.30, tailwind-merge 220; range of the lead: cn 7.6-8.0x, cnfast 3.5-3.7x, tailwind-merge 235.5-243.2x
  1 call, parts are text                                              2.82     7.11         2.5x     3.30         1.2x      220          78x
      cn 7.11, cnfast 4.65, cnfast-site 3.30, tailwind-merge 220; range of the lead: cn 2.5-2.6x, cnfast 1.1-1.2x, tailwind-merge 75.5-79.8x
  1,000 different calls, parts are cn.List                            1.56     7.99         5.1x     6.48         4.1x    3,175        2040x
      cn 7.99, cnfast 6.48, cnfast-site 9.47, tailwind-merge 3,175; range of the lead: cn 5.0-5.3x, cnfast 4.0-4.2x, tailwind-merge 2019.8-2072.2x
  1,000 different calls, parts are text                               4.08     7.99         2.0x     6.48         1.6x    3,175         780x
      cn 7.99, cnfast 6.48, cnfast-site 9.47, tailwind-merge 3,175; range of the lead: cn 1.9-2.0x, cnfast 1.5-1.6x, tailwind-merge 772.7-794.9x
  20,000 different calls, parts are cn.List                           1.97      807         409x     13.8         7.0x    3,340        1703x
      cn 807, cnfast 524, cnfast-site 13.8, tailwind-merge 3,340; range of the lead: cn 360.5-427.1x, cnfast 6.6-7.5x, tailwind-merge 1654.5-1768.8x
  20,000 different calls, parts are text                              4.57      807         174x     13.8         3.0x    3,340         721x
      cn 807, cnfast 524, cnfast-site 13.8, tailwind-merge 3,340; range of the lead: cn 155.2-183.6x, cnfast 2.8-3.2x, tailwind-merge 711.9-760.2x
  40,000 different calls, parts are cn.List                           2.70    1,055         390x     17.7         6.2x    3,357        1225x
      cn 1,055, cnfast 1,566, cnfast-site 17.7, tailwind-merge 3,357; range of the lead: cn 361.4-420.7x, cnfast 6.0-7.7x, tailwind-merge 1159.3-1311.5x
  40,000 different calls, parts are text                              5.14    1,055         204x     17.7         3.4x    3,357         653x
      cn 1,055, cnfast 1,566, cnfast-site 17.7, tailwind-merge 3,357; range of the lead: cn 196.2-219.5x, cnfast 3.2-4.0x, tailwind-merge 619.1-689.1x
  1,000 different calls, random order, parts are cn.List              1.52     62.1          41x     11.8         7.7x    2,354        1545x
      cn 62.1, cnfast 31.6, cnfast-site 11.8, tailwind-merge 2,354; range of the lead: cn 39.8-41.3x, cnfast 7.6-7.9x, tailwind-merge 1535.6-1564.9x
  1,000 different calls, random order, parts are text                 9.63     62.1         6.4x     11.8         1.2x    2,354         245x
      cn 62.1, cnfast 31.6, cnfast-site 11.8, tailwind-merge 2,354; range of the lead: cn 6.3-6.5x, cnfast 1.2-1.2x, tailwind-merge 241.8-247.2x
  20,000 different calls, random order, parts are cn.List             2.93      840         291x     18.8         6.3x    3,442        1165x
      cn 840, cnfast 613, cnfast-site 18.8, tailwind-merge 3,442; range of the lead: cn 275.1-301.0x, cnfast 6.1-7.2x, tailwind-merge 1133.7-1237.6x
  20,000 different calls, random order, parts are text                15.9      840          53x     18.8         1.2x    3,442         217x
      cn 840, cnfast 613, cnfast-site 18.8, tailwind-merge 3,442; range of the lead: cn 51.6-56.8x, cnfast 1.1-1.3x, tailwind-merge 214.0-218.5x

cn(a, b, c) again
  1 call, parts are cn.List                                           1.10     8.59         7.8x     4.75         4.3x      322         295x
      cn 8.59, cnfast 5.47, cnfast-site 4.75, tailwind-merge 322; range of the lead: cn 7.2-8.2x, cnfast 4.3-4.4x, tailwind-merge 284.9-301.9x
  1 call, parts are text                                              3.76     8.59         2.3x     4.75         1.3x      322          86x
      cn 8.59, cnfast 5.47, cnfast-site 4.75, tailwind-merge 322; range of the lead: cn 2.1-2.4x, cnfast 1.2-1.3x, tailwind-merge 83.5-88.6x
  1,000 different calls, parts are cn.List                            2.02     9.39         4.5x     8.14         3.9x    4,823        2409x
      cn 9.39, cnfast 8.14, cnfast-site 11.2, tailwind-merge 4,823; range of the lead: cn 4.3-5.4x, cnfast 3.7-4.2x, tailwind-merge 2275.7-2428.2x
  1,000 different calls, parts are text                               5.55     9.39         1.7x     8.14         1.5x    4,823         873x
      cn 9.39, cnfast 8.14, cnfast-site 11.2, tailwind-merge 4,823; range of the lead: cn 1.6-1.9x, cnfast 1.4-1.5x, tailwind-merge 864.6-878.2x
  20,000 different calls, parts are cn.List                           2.32    1,068         454x     13.2         5.7x    4,903        2112x
      cn 1,068, cnfast 666, cnfast-site 13.2, tailwind-merge 4,903; range of the lead: cn 436.5-491.5x, cnfast 5.3-5.9x, tailwind-merge 2069.5-2150.1x
  20,000 different calls, parts are text                              5.78    1,068         185x     13.2         2.3x    4,903         849x
      cn 1,068, cnfast 666, cnfast-site 13.2, tailwind-merge 4,903; range of the lead: cn 177.8-196.2x, cnfast 2.1-2.4x, tailwind-merge 842.7-861.7x
  1,000 different calls, random order, parts are cn.List              1.75     72.2          41x     13.8         7.9x    3,507        1999x
      cn 72.2, cnfast 38.9, cnfast-site 13.8, tailwind-merge 3,507; range of the lead: cn 40.7-41.8x, cnfast 7.8-8.2x, tailwind-merge 1992.1-2011.9x
  1,000 different calls, random order, parts are text                 13.3     72.2         5.5x     13.8         1.1x    3,507         265x
      cn 72.2, cnfast 38.9, cnfast-site 13.8, tailwind-merge 3,507; range of the lead: cn 5.4-5.5x, cnfast 1.0-1.1x, tailwind-merge 264.2-267.0x

Results written into one page
  1,000 different cn(a, b), parts are cn.List                         4.59     17.5         3.8x     15.8         3.5x    3,286         728x
      cn 17.5, cnfast 15.8, cnfast-site 18.0, tailwind-merge 3,286; range of the lead: cn 3.7-3.9x, cnfast 3.4-3.6x, tailwind-merge 713.8-811.5x

The same text in new strings
  1 list                                                              2.25     83.9          37x     7.88         3.5x      119          53x
      cn 83.9, cnfast 84.0, cnfast-site 7.88, tailwind-merge 119; range of the lead: cn 35.9-45.9x, cnfast 3.4-3.5x, tailwind-merge 50.1-57.2x
  1,000 lists                                                         2.79     89.1          32x     93.6          34x    1,790         644x
      cn 89.1, cnfast 93.6, cnfast-site 112, tailwind-merge 1,790; range of the lead: cn 31.3-34.1x, cnfast 33.4-35.8x, tailwind-merge 628.6-690.2x
  20,000 lists                                                        4.09      114          28x      226          56x    1,832         453x
      cn 114, cnfast 226, cnfast-site 245, tailwind-merge 1,832; range of the lead: cn 27.0-29.3x, cnfast 55.0-57.9x, tailwind-merge 426.2-471.7x

cn's own benchmarks
  24 components, cn(base, variant, on && extra), parts are cn.List    1.25     8.07         6.5x     6.77         5.4x      183         146x
      cn 8.07, cnfast 6.77, cnfast-site 7.65, tailwind-merge 183; range of the lead: cn 6.2-6.6x, cnfast 5.3-6.1x, tailwind-merge 144.8-146.6x
  24 components, cn(base, variant, on && extra), parts are text       4.39     8.07         1.9x     6.77         1.6x      183          42x
      cn 8.07, cnfast 6.77, cnfast-site 7.65, tailwind-merge 183; range of the lead: cn 1.8-1.9x, cnfast 1.5-1.8x, tailwind-merge 40.6-42.7x
  the 3,265 calls of shadcn/ui in a row, parts are cn.List            1.65     9.25         5.6x     7.35         4.5x    1,735        1047x
      cn 9.25, cnfast 7.35, cnfast-site 8.74, tailwind-merge 1,735; range of the lead: cn 5.4-5.7x, cnfast 4.2-4.6x, tailwind-merge 1043.6-1073.5x
  the 3,265 calls of shadcn/ui in a row, parts are text               3.93     9.25         2.4x     7.35         1.9x    1,735         439x
      cn 9.25, cnfast 7.35, cnfast-site 8.74, tailwind-merge 1,735; range of the lead: cn 2.2-2.4x, cnfast 1.7-1.9x, tailwind-merge 430.2-447.3x

A page of 1,000 calls, 50 of them new
  known parts are cn.List, new ones text                              11.9      122          10x      132          11x    4,341         364x
      cn 122, cnfast 146, cnfast-site 132, tailwind-merge 4,341; range of the lead: cn 8.9-10.3x, cnfast 9.7-11.3x, tailwind-merge 307.9-369.0x
  all parts are text                                                  15.7      122         7.7x      132         8.3x    4,341         275x
      cn 122, cnfast 146, cnfast-site 132, tailwind-merge 4,341; range of the lead: cn 7.5-7.8x, cnfast 8.2-8.6x, tailwind-merge 260.9-278.4x

The first call in a new process
  make the cache and merge; JavaScript already loaded               55,000   488 us         9.2x   3.0 ms          59x   2.8 ms          52x
      cn 488 us, cnfast 3.0 ms, tailwind-merge 2.8 ms; range of the lead: cn 8.7-9.8x, cnfast 52.4-61.5x, tailwind-merge 50.9-55.9x
  the same, and JavaScript loads its library                        55,000   3.5 ms          69x   4.9 ms          94x   4.7 ms          87x
      cn 3.5 ms, cnfast 4.9 ms, tailwind-merge 4.7 ms; range of the lead: cn 62.4-74.0x, cnfast 83.0-96.5x, tailwind-merge 82.6-93.2x
  the whole program, start to end                                   1.9 ms  28.0 ms          15x  30.3 ms          16x  29.4 ms          15x
      cn 28.0 ms, cnfast 30.3 ms, tailwind-merge 29.4 ms; range of the lead: cn 13.5-16.9x, cnfast 15.3-17.1x, tailwind-merge 14.3-16.5x

Smallest lead of Blood, over all rows
  cn                      1.5x  cn(a) again, 1,000 different calls, random order, parts are text
  cnfast                  1.1x  cn(a, b, c) again, 1,000 different calls, random order, parts are text
  tailwind-merge          7.6x  cn(a) again, 1 call, parts are text

Making a cn.List is not in the times: 165 ns from new text, 14 ns from known text; joining two for the first time takes 318 ns
Results that differ from tailwind-merge 3.7.3 in 247,424 calls: Blood 0, cn 363, cnfast 413
Apple M4 Pro, 12 threads, darwin 27.2.0, Node v24.22.1; clsx 2.1.1, cn 0.5.2, cnfast 0.2.0, tailwind-merge 3.7.3; 582 s
```

## Intel Core i7-7700

Other programs were open, so the closest cases vary from round to round. The three with a single call as text were measured again
over 15 rounds. The median lead over `cnfast` was 1.03x, 0.98x and 1.04x for one, two and three parts: level. In the run below,
two of them show as slower.

```text
ns per call; how many times faster Blood is                          Blood                    cn                cnfast        tailwind-merge

New lists
  one call per list                                                    169    2,100          13x    4,119          24x    5,118          30x
      cn 3,540, cn-uncached 2,100, cnfast 4,119, tailwind-merge 7,418, tailwind-merge-uncached 5,118; range of the lead: cn 10.3-16.2x, cnfast 20.5-31.2x, tailwind-merge 28.2-34.9x
  all in one Blood call, joining them included                         238    2,100         9.7x    4,119          18x    5,118          22x
      cn 3,540, cn-uncached 2,100, cnfast 4,119, tailwind-merge 7,418, tailwind-merge-uncached 5,118; range of the lead: cn 6.3-12.0x, cnfast 12.1-23.1x, tailwind-merge 17.0-26.9x
  8 threads on both sides                                             56.7      470         9.7x      856          16x    1,436          25x
      cn-uncached 470, cnfast 856, tailwind-merge-uncached 1,436; range of the lead: cn 6.6-13.5x, cnfast 14.3-25.5x, tailwind-merge 22.8-45.2x
  one call per list, strings scattered in memory                       250    1,967         9.0x    3,351          15x    5,445          23x
      cn-uncached 1,967, cnfast 3,351, tailwind-merge-uncached 5,445; range of the lead: cn 6.5-9.7x, cnfast 10.4-17.0x, tailwind-merge 20.1-28.5x

New lists from other repositories
  one call per list                                                    160    1,664          11x    3,255          21x    6,130          39x
      cn 2,849, cn-uncached 1,664, cnfast 3,255, tailwind-merge 7,890, tailwind-merge-uncached 6,130; range of the lead: cn 8.5-12.6x, cnfast 18.5-22.5x, tailwind-merge 32.4-45.2x
  all in one Blood call, joining them included                         209    1,664         7.9x    3,255          16x    6,130          29x
      cn 2,849, cn-uncached 1,664, cnfast 3,255, tailwind-merge 7,890, tailwind-merge-uncached 6,130; range of the lead: cn 7.8-8.1x, cnfast 14.5-16.9x, tailwind-merge 29.1-29.6x
  8 threads on both sides                                             50.2      494         9.9x      995          20x    1,390          28x
      cn-uncached 494, cnfast 995, tailwind-merge-uncached 1,390; range of the lead: cn 9.7-10.1x, cnfast 17.3-22.8x, tailwind-merge 21.9-34.3x

cn(a) again
  1 call, parts are cn.List                                           0.93     17.3          20x     5.66         6.1x     48.8          54x
      cn 17.3, cnfast 15.5, cnfast-site 5.66, tailwind-merge 48.8; range of the lead: cn 18.3-25.5x, cnfast 5.5-10.1x, tailwind-merge 47.3-60.6x
  1 call, parts are text                                              5.51     17.3         3.2x     5.66  1.1x slower     48.8         8.5x
      cn 17.3, cnfast 15.5, cnfast-site 5.66, tailwind-merge 48.8; range of the lead: cn 3.1-3.8x, cnfast 0.8-2.0x, tailwind-merge 7.6-10.6x
  1,000 different calls, parts are cn.List                            1.00     21.7          22x     17.1          17x    4,562        4826x
      cn 21.7, cnfast 18.1, cnfast-site 17.1, tailwind-merge 4,562; range of the lead: cn 20.2-28.2x, cnfast 16.1-19.6x, tailwind-merge 4237.3-5984.6x
  1,000 different calls, parts are text                               6.85     21.7         3.2x     17.1         2.5x    4,562         703x
      cn 21.7, cnfast 18.1, cnfast-site 17.1, tailwind-merge 4,562; range of the lead: cn 2.9-4.3x, cnfast 2.2-3.0x, tailwind-merge 640.6-812.5x
  20,000 different calls, parts are cn.List                           1.98     39.5          20x     53.4          28x    5,390        2826x
      cn 39.5, cnfast 503, cnfast-site 53.4, tailwind-merge 5,390; range of the lead: cn 17.5-23.4x, cnfast 22.8-29.2x, tailwind-merge 2327.4-3031.4x
  20,000 different calls, parts are text                              12.0     39.5         3.1x     53.4         4.6x    5,390         405x
      cn 39.5, cnfast 503, cnfast-site 53.4, tailwind-merge 5,390; range of the lead: cn 3.0-3.6x, cnfast 3.7-5.1x, tailwind-merge 371.9-512.4x
  1,000 different calls, random order, parts are cn.List              1.04     42.9          39x     24.0          24x    4,636        4395x
      cn 42.9, cnfast 24.0, cnfast-site 42.2, tailwind-merge 4,636; range of the lead: cn 26.7-41.4x, cnfast 20.9-47.2x, tailwind-merge 3549.7-4542.3x
  1,000 different calls, random order, parts are text                 19.7     42.9         2.2x     24.0         1.4x    4,636         221x
      cn 42.9, cnfast 24.0, cnfast-site 42.2, tailwind-merge 4,636; range of the lead: cn 1.5-2.3x, cnfast 1.2-2.5x, tailwind-merge 196.5-255.2x

cn(a, b) again
  1 call, parts are cn.List                                           3.21     20.9         6.5x     8.09         2.6x      344         110x
      cn 20.9, cnfast 12.7, cnfast-site 8.09, tailwind-merge 344; range of the lead: cn 5.0-7.8x, cnfast 2.3-3.3x, tailwind-merge 92.2-124.8x
  1 call, parts are text                                              8.31     20.9         2.3x     8.09  1.0x slower      344          42x
      cn 20.9, cnfast 12.7, cnfast-site 8.09, tailwind-merge 344; range of the lead: cn 1.8-3.5x, cnfast 0.7-1.5x, tailwind-merge 35.2-49.4x
  1,000 different calls, parts are cn.List                            4.72     19.2         3.8x     16.7         3.2x   10,443        2249x
      cn 19.2, cnfast 16.7, cnfast-site 22.0, tailwind-merge 10,443; range of the lead: cn 3.8-4.3x, cnfast 3.0-3.8x, tailwind-merge 1939.6-3047.9x
  1,000 different calls, parts are text                               12.1     19.2         1.7x     16.7         1.4x   10,443         932x
      cn 19.2, cnfast 16.7, cnfast-site 22.0, tailwind-merge 10,443; range of the lead: cn 1.4-1.8x, cnfast 1.2-1.5x, tailwind-merge 864.2-1131.0x
  20,000 different calls, parts are cn.List                           9.15    2,334         253x      107         9.7x   11,621        1270x
      cn 2,334, cnfast 1,525, cnfast-site 107, tailwind-merge 11,621; range of the lead: cn 222.4-325.5x, cnfast 9.0-11.8x, tailwind-merge 1049.7-1392.9x
  20,000 different calls, parts are text                              24.1    2,334          97x      107         4.1x   11,621         482x
      cn 2,334, cnfast 1,525, cnfast-site 107, tailwind-merge 11,621; range of the lead: cn 83.3-149.6x, cnfast 3.4-4.4x, tailwind-merge 439.3-525.5x
  40,000 different calls, parts are cn.List                           14.8    4,766         274x      132         8.2x   10,384         677x
      cn 4,766, cnfast 5,602, cnfast-site 132, tailwind-merge 10,384; range of the lead: cn 181.6-345.5x, cnfast 5.4-11.0x, tailwind-merge 542.7-982.9x
  40,000 different calls, parts are text                              34.5    4,766         115x      132         3.4x   10,384         301x
      cn 4,766, cnfast 5,602, cnfast-site 132, tailwind-merge 10,384; range of the lead: cn 67.9-157.7x, cnfast 2.5-4.5x, tailwind-merge 227.8-450.8x
  1,000 different calls, random order, parts are cn.List              4.97      174          33x     51.1          10x    7,376        1485x
      cn 174, cnfast 86.7, cnfast-site 51.1, tailwind-merge 7,376; range of the lead: cn 31.8-36.4x, cnfast 8.9-11.2x, tailwind-merge 1403.1-1666.7x
  1,000 different calls, random order, parts are text                 29.7      174         6.0x     51.1         1.7x    7,376         249x
      cn 174, cnfast 86.7, cnfast-site 51.1, tailwind-merge 7,376; range of the lead: cn 3.7-6.7x, cnfast 1.3-1.8x, tailwind-merge 163.0-307.3x
  20,000 different calls, random order, parts are cn.List             10.6    3,093         271x      242          21x   11,943        1120x
      cn 3,093, cnfast 1,953, cnfast-site 242, tailwind-merge 11,943; range of the lead: cn 232.3-338.9x, cnfast 19.9-26.7x, tailwind-merge 676.2-1318.4x
  20,000 different calls, random order, parts are text                71.9    3,093          44x      242         3.0x   11,943         180x
      cn 3,093, cnfast 1,953, cnfast-site 242, tailwind-merge 11,943; range of the lead: cn 31.3-56.0x, cnfast 2.7-4.4x, tailwind-merge 93.9-217.8x

cn(a, b, c) again
  1 call, parts are cn.List                                           3.18     17.8         5.6x     13.4         4.2x      566         184x
      cn 17.8, cnfast 14.1, cnfast-site 13.4, tailwind-merge 566; range of the lead: cn 5.2-6.5x, cnfast 3.8-4.6x, tailwind-merge 152.2-198.0x
  1 call, parts are text                                              11.7     17.8         1.5x     13.4         1.0x      566          42x
      cn 17.8, cnfast 14.1, cnfast-site 13.4, tailwind-merge 566; range of the lead: cn 1.2-1.6x, cnfast 0.9-1.3x, tailwind-merge 39.6-53.8x
  1,000 different calls, parts are cn.List                            5.92     25.3         4.3x     16.8         2.8x   15,276        2581x
      cn 25.3, cnfast 16.8, cnfast-site 23.5, tailwind-merge 15,276; range of the lead: cn 3.5-5.2x, cnfast 2.6-3.0x, tailwind-merge 2371.0-3172.0x
  1,000 different calls, parts are text                               16.1     25.3         1.6x     16.8         1.1x   15,276         974x
      cn 25.3, cnfast 16.8, cnfast-site 23.5, tailwind-merge 15,276; range of the lead: cn 1.4-1.7x, cnfast 1.0-1.2x, tailwind-merge 836.4-1207.5x
  20,000 different calls, parts are cn.List                           11.2    3,754         316x     75.5         6.8x   15,096        1309x
      cn 3,754, cnfast 1,734, cnfast-site 75.5, tailwind-merge 15,096; range of the lead: cn 269.9-347.8x, cnfast 6.7-6.9x, tailwind-merge 1275.8-1421.9x
  20,000 different calls, parts are text                              35.3    3,754          94x     75.5         2.1x   15,096         434x
      cn 3,754, cnfast 1,734, cnfast-site 75.5, tailwind-merge 15,096; range of the lead: cn 84.6-118.3x, cnfast 2.1-2.3x, tailwind-merge 380.3-459.1x
  1,000 different calls, random order, parts are cn.List              5.87      163          27x     54.7         9.1x   10,379        1769x
      cn 163, cnfast 80.3, cnfast-site 54.7, tailwind-merge 10,379; range of the lead: cn 23.5-28.1x, cnfast 7.9-12.0x, tailwind-merge 1356.9-2176.7x
  1,000 different calls, random order, parts are text                 41.5      163         4.2x     54.7         1.4x   10,379         269x
      cn 163, cnfast 80.3, cnfast-site 54.7, tailwind-merge 10,379; range of the lead: cn 3.6-4.4x, cnfast 1.3-1.6x, tailwind-merge 224.8-328.5x

Results written into one page
  1,000 different cn(a, b), parts are cn.List                         11.2     61.9         5.5x     55.4         5.1x   13,999         970x
      cn 61.9, cnfast 55.4, cnfast-site 69.1, tailwind-merge 13,999; range of the lead: cn 4.5-5.9x, cnfast 3.5-6.5x, tailwind-merge 950.6-1583.9x

The same text in new strings
  1 list                                                              6.73      172          24x     29.5         4.4x      233          32x
      cn 172, cnfast 182, cnfast-site 29.5, tailwind-merge 233; range of the lead: cn 18.9-25.6x, cnfast 3.4-4.4x, tailwind-merge 24.5-37.5x
  1,000 lists                                                         10.3      209          20x      193          20x    5,956         712x
      cn 209, cnfast 193, cnfast-site 249, tailwind-merge 5,956; range of the lead: cn 19.1-29.0x, cnfast 18.5-23.4x, tailwind-merge 537.2-798.3x
  20,000 lists                                                        14.3      317          19x      733          46x    5,761         376x
      cn 317, cnfast 733, cnfast-site 815, tailwind-merge 5,761; range of the lead: cn 16.6-22.2x, cnfast 44.0-53.4x, tailwind-merge 290.5-452.4x

cn's own benchmarks
  24 components, cn(base, variant, on && extra), parts are cn.List    3.25     19.5         5.6x     17.0         5.3x      303          92x
      cn 19.5, cnfast 17.0, cnfast-site 18.6, tailwind-merge 303; range of the lead: cn 5.1-7.6x, cnfast 4.7-6.7x, tailwind-merge 87.3-123.8x
  24 components, cn(base, variant, on && extra), parts are text       12.2     19.5         1.7x     17.0         1.5x      303          27x
      cn 19.5, cnfast 17.0, cnfast-site 18.6, tailwind-merge 303; range of the lead: cn 1.3-1.8x, cnfast 1.3-1.6x, tailwind-merge 22.0-31.7x
  the 3,265 calls of shadcn/ui in a row, parts are cn.List            4.59     27.2         5.9x     21.0         4.6x    6,987        1496x
      cn 27.2, cnfast 21.4, cnfast-site 21.0, tailwind-merge 6,987; range of the lead: cn 4.8-7.0x, cnfast 3.6-4.8x, tailwind-merge 1277.6-1851.3x
  the 3,265 calls of shadcn/ui in a row, parts are text               14.2     27.2         1.9x     21.0         1.5x    6,987         488x
      cn 27.2, cnfast 21.4, cnfast-site 21.0, tailwind-merge 6,987; range of the lead: cn 1.7-2.0x, cnfast 1.2-1.6x, tailwind-merge 369.2-629.0x

A page of 1,000 calls, 50 of them new
  known parts are cn.List, new ones text                              35.2      332          10x      489          15x   13,101         414x
      cn 332, cnfast 489, cnfast-site 513, tailwind-merge 13,101; range of the lead: cn 8.9-12.9x, cnfast 13.9-19.6x, tailwind-merge 319.6-448.7x
  all parts are text                                                  56.6      332         6.2x      489         9.6x   13,101         258x
      cn 332, cnfast 489, cnfast-site 513, tailwind-merge 13,101; range of the lead: cn 5.0-8.5x, cnfast 8.1-13.1x, tailwind-merge 214.2-273.1x

The first call in a new process
  make the cache and merge; JavaScript already loaded               659 us   1.4 ms         2.2x  10.5 ms          16x   8.3 ms          13x
      cn 1.4 ms, cnfast 10.5 ms, tailwind-merge 8.3 ms; range of the lead: cn 1.6-2.4x, cnfast 13.5-22.2x, tailwind-merge 11.9-15.0x
  the same, and JavaScript loads its library                        659 us   9.7 ms          15x  15.8 ms          24x  13.5 ms          21x
      cn 9.7 ms, cnfast 15.8 ms, tailwind-merge 13.5 ms; range of the lead: cn 12.9-18.6x, cnfast 21.7-34.5x, tailwind-merge 19.5-22.4x
  the whole program, start to end                                   8.0 ms  56.2 ms         7.3x  62.3 ms         7.6x  59.3 ms         7.3x
      cn 56.2 ms, cnfast 62.3 ms, tailwind-merge 59.3 ms; range of the lead: cn 6.3-8.1x, cnfast 7.2-10.0x, tailwind-merge 7.2-8.4x

Smallest lead of Blood, over all rows
  cn                      1.5x  cn(a, b, c) again, 1 call, parts are text
  cnfast           1.1x slower  cn(a) again, 1 call, parts are text; behind in 2 of 48 rows
  tailwind-merge          7.3x  The first call in a new process, the whole program, start to end

Making a cn.List is not in the times: 580 ns from new text, 48 ns from known text; joining two for the first time takes 864 ns
Results that differ from tailwind-merge 3.7.3 in 247,424 calls: Blood 0, cn 363, cnfast 413
Intel(R) Core(TM) i7-7700 CPU @ 3.60GHz, 8 threads, linux 7.2.15-76070215-generic, Node v24.22.1; clsx 2.1.1, cn 0.5.2, cnfast 0.2.0, tailwind-merge 3.7.3; 808 s
```
