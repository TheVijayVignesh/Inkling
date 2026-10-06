# Source and verification

Issue: mapbox/variant [#164](https://github.com/mapbox/variant/issues/164) (self-assignment). Fix: commit `4da455725290df0ca89db93a7ba367a30fd9bb3c` "add self-assignment checks in copy and move assignment operator= (ref #164)" (2019-08-13); snapshot parent `cb02ad487e069e050e5db11b1e5e9ccbe269e2fa`. Later upstream commits rewrote this fix; the boss uses only the 2019-08-13 state. Licences: `variant.hpp`, `variant_visitor.hpp` and the repository `LICENSE` are BSD-3-Clause, Copyright (c) MapBox; `recursive_wrapper.hpp` is BSL-1.0 by its own header ("Based on variant/recursive_wrapper.hpp from boost ... Boost Software License, Version 1.0") and `LICENSE_1_0.txt` is kept next to it. Both licence files are in the snapshot; `boss.json` lists the second in `license.also`.

Snapshot: `cpp/repos/cpp-boss-variant/files`, upstream layout kept. Upstream `include/mapbox/recursive_wrapper.hpp`, `include/mapbox/variant_visitor.hpp`, `LICENSE`, `LICENSE_1_0.txt` and `README.md` are byte-for-byte from the parent commit. Added: `driver.cpp` (Inkling's own; a variant holding a handle that logs its lifetime, assigned to itself by copy and by move; no files or argv). Removed: tests, benchmarks, docs, CI and build files, `variant_io.hpp`, `variant_cast.hpp` and `optional.hpp` (not used by the driver), so the snapshot has 7 files, about 1,500 lines.

Local patch to `include/mapbox/variant.hpp` (not part of the fix, not in `referenceDiff`): the two includes `<mapbox/recursive_wrapper.hpp>` and `<mapbox/variant_visitor.hpp>` (lines 16-17) are written as `"recursive_wrapper.hpp"` and `"variant_visitor.hpp"`. The in-app runner has no `-I` option, and an angle-bracket include does not search the including file's directory. Line numbers are unchanged. `referenceDiff` keeps only the two fixing hunks (not the whitespace-only hunk) and applies to the patched file because its context lines are untouched.

Build: `driver.cpp` alone (a header-only library), `-std=c++17` (mapbox/variant 2019 fails to compile at C++20 and C++23: `std::result_of` was removed), no defines, no warnings.

The full upstream diff is in `upstream.diff`. `boss.json` holds the exact driver output before and after.

Downloads: `git clone https://github.com/mapbox/variant` into a scratchpad directory; only the files listed above were copied.
