# Source and verification

Issue: [inih PR #197](https://github.com/benhoyt/inih/pull/197), "Fix bug when INI_ALLOW_NO_VALUE is set where name only options are not processed after an error has occurred". Fix: commit `498f34b78610cf9e42197d22730c91f942431ea4` (2025-07-09); snapshot parent `57188e8acd8051b39a503faa30d27c50b94d8770`. Licence: BSD-3-Clause, Copyright (c) 2009 Ben Hoyt (`LICENSE.txt` kept in the snapshot; `ini.c` and `ini.h` carry `SPDX-License-Identifier: BSD-3-Clause`).

Snapshot: `c/repos/c-boss-inih/files` at the original paths. Upstream files `ini.c`, `ini.h`, `LICENSE.txt` and `README.md` are byte-for-byte from the parent commit. Added: `driver.c` (Inkling's own, parses a config string and prints what the handler receives; no files or argv). Removed: `cpp/` (INIReader), `examples/`, `fuzzing/`, `tests/`, `meson.build`, `.github/`, so the snapshot has 5 files, about 750 lines.

Build: `driver.c` + `ini.c`, `-std=c17`, `-DINI_ALLOW_NO_VALUE=1`. No source patches.

The full upstream diff (source plus tests and baselines) is in `upstream.diff`. `referenceDiff` is the `ini.c` part only (2 hunks, 3 changed lines) and is byte-identical to upstream. `boss.json` holds the exact driver output before and after; `build-bosses.mjs` re-runs both on the wasm engine and writes `verification/log.txt`.

Downloads: `git clone https://github.com/benhoyt/inih` into a scratchpad directory; only the files listed above were copied.
