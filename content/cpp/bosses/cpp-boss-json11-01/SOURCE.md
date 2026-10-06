# Source and verification

Issue: json11 [#132](https://github.com/dropbox/json11/issues/132), fixed by PR [#133](https://github.com/dropbox/json11/pull/133) "has_shape() return true for NUL type only if element actually exists". Fix: commit `e2e3a11e99672b018e0e0657867e6a3439e180cf` (2019-11-04); snapshot parent `8ccf1f0c5ecab6151a65f216e7eeccd8588e5457`. Licence: MIT, Copyright (c) 2013 Dropbox, Inc. (`LICENSE.txt` kept in the snapshot). The project was archived in 2020, which makes the pinned snapshot stable.

Snapshot: `cpp/repos/cpp-boss-json11/files` at the original paths. Upstream `json11.cpp`, `json11.hpp`, `LICENSE.txt` and `README.md` are byte-for-byte from the parent commit. Added: `driver.cpp` (Inkling's own; validates five small documents against two shapes; no files or argv). Removed: `test.cpp` (upstream's test runner, uses threads), `CMakeLists.txt`, `Makefile`, `json11.pc.in`, `.gitignore`, so the snapshot has 5 files, about 1,100 lines.

Build: `driver.cpp` + `json11.cpp`, `-std=c++23`, no defines, `-fno-exceptions` (json11 throws nothing). The headers raise about 15 `-Wunqualified-std-cast-call` warnings under clang 22 (upstream style), so `boss.json` sets `allowWarnings`. No source patches.

The full upstream diff (fix plus the new tests in `test.cpp`) is in `upstream.diff`. `referenceDiff` is the `json11.cpp` part only (one hunk) and is byte-identical to upstream. `boss.json` holds the exact driver output before and after.

Downloads: `git clone https://github.com/dropbox/json11` into a scratchpad directory; only the files listed above were copied.
