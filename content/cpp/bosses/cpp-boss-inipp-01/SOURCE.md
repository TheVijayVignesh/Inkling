# Source and verification

Upstream: [mcmtroffaes/inipp](https://github.com/mcmtroffaes/inipp). Fix: commit `c6331ed74cca76d5b9a02a54758d02ad5017fcaf` "Fix minor bug with malformed ini, add test." (2017-11-26); snapshot parent `91577b5ae03717138a80acc56c105d0dc23ba04f`. Licence: MIT, Copyright (c) 2017 Matthias C. M. Troffaes (`LICENSE.txt` kept in the snapshot; the notice is also at the top of `inipp.h`).

Snapshot: `cpp/repos/cpp-boss-inipp/files`, upstream layout kept. Upstream `LICENSE.txt` and `README.md` are byte-for-byte from the parent commit. Added: `driver.cpp` (Inkling's own; parses a settings text with two typos from an `std::istringstream` and prints the error list and the kept entries; no files or argv). Removed: `example/`, `unittest/`, `nuget/`, `CMakeLists.txt`, `.github/`, so the snapshot has 4 files, about 320 lines.

Local patch to `inipp/inipp.h` (not part of the fix, not in `referenceDiff`): in `ltrim` (line 44) and `rtrim` (line 50), `std::not1(std::ptr_fun<int, int>(std::isspace))` is replaced by the lambda `[](int c) { return !std::isspace(c); }`. `std::ptr_fun` and `std::not1` were removed from the standard library in C++17, and the app's runner offers only C++17, C++20 and C++23 (upstream's own C++14 build is not available). Line numbers are unchanged, so the upstream hunk applies as is. Without the patch the snapshot does not compile under any standard the runner has.

Build: `driver.cpp` alone (header-only library), `-std=c++17`, no defines, no warnings.

The full upstream diff (fix, the new `test4` files and the test list) is in `upstream.diff`. `referenceDiff` is the `inipp/inipp.h` fixing hunk only, byte-identical to upstream (the upstream diff does not touch the two trim lines). `boss.json` holds the exact driver output before and after.

Downloads: `git clone https://github.com/mcmtroffaes/inipp` into a scratchpad directory; only the files listed above were copied.
