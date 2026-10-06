# Source and verification

Issue: parson PR [#157](https://github.com/kgabis/parson/pull/157), "Fix memleak when parsing keys with embedded null bytes". Fix: commit `ab7f5e5401d45462f517f204e5ce52d80d7dbcd6` (2021-05-03, bumps Parson to 1.1.2); snapshot parent `60b2c69f171f0a66e3ff5afa56de74660032f3d0` (Parson 1.1.1). Licence: MIT, Copyright (c) 2012 - 2021 Krzysztof Gabis (`LICENSE` kept in the snapshot; `parson.c` and `parson.h` carry `SPDX-License-Identifier: MIT`).

Snapshot: `c/repos/c-boss-parson/files` at the original paths. Upstream `parson.c`, `parson.h`, `LICENSE` and `README.md` are byte-for-byte from the parent commit. Added: `driver.c` (Inkling's own; counting allocators, five small documents; no files or argv). Removed: `tests.c` and `tests/`, `CMakeLists.txt`, `Makefile`, `meson.build`, `package.json`, `.github/`, so the snapshot has 5 files, about 2,600 lines (`parson.c` 2,173).

Build: `driver.c` + `parson.c`, `-std=c17`, no defines, no warnings. No source patches.

The full upstream diff (version bump, fix and the new test line) is in `upstream.diff`. `referenceDiff` is the one fixing hunk of `parson.c`, byte-identical to upstream; the version-string hunk is left out because it is not part of the fix. `boss.json` holds the exact driver output before and after.

Downloads: `git clone https://github.com/kgabis/parson` into a scratchpad directory; only the files listed above were copied.
