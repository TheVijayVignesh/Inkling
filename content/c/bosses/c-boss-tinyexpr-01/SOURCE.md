# Source and verification

Issue: [tinyexpr #52](https://github.com/codeplea/tinyexpr/issues/52), upstream's own note "TODO POW FROM RIGHT IS STILL BUGGY" in `smoke.c`. Fix: commit `1e2ba481598e1937bd11318d395aecf810c32e31` "Fix unary operator handling with TE_POW_FROM_RIGHT, fixes #52" (2026-08-04); snapshot parent `40fad97d8d29c8d9cee49ad4b57b042882480ecf`. Licence: Zlib, Copyright (C) 2015-2026 Lewis Van Winkle (`LICENSE` kept in the snapshot; `tinyexpr.c` and `tinyexpr.h` carry `SPDX-License-Identifier: Zlib`).

Snapshot: `c/repos/c-boss-tinyexpr/files` at the original paths. Upstream `tinyexpr.c`, `tinyexpr.h`, `LICENSE` and `README.md` are byte-for-byte from the parent commit. Added: `driver.c` (Inkling's own; evaluates a table of expressions next to hand-computed values; no files or argv). Removed: `smoke.c` and `minctest.h` (upstream's test runner), `repl.c`, `benchmark.c`, `example*.c`, `Makefile`, `doc/`, `.github/`, so the snapshot has 5 files, about 1,400 lines.

Build: `driver.c` + `tinyexpr.c`, `-std=c17`, `-DTE_POW_FROM_RIGHT`; the engine adds `-lm`. `tinyexpr.c` raises about 100 `-Wpedantic` and `-Wvariadic-macro-arguments-omitted` warnings (upstream style), so `boss.json` sets `allowWarnings`. No source patches.

The full upstream diff (including the re-enabled tests in `smoke.c`) is in `upstream.diff`. `referenceDiff` is the `tinyexpr.c` part only (3 hunks) and is byte-identical to upstream. `boss.json` holds the exact driver output before and after.

Downloads: `git clone https://github.com/codeplea/tinyexpr` into a scratchpad directory; only the files listed above were copied.
