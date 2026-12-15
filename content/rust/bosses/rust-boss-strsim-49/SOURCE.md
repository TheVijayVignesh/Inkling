# Source and verification (DRAFT: nothing here has been run)

Issue: [dguo/strsim-rs #49](https://github.com/dguo/strsim-rs/issues/49) "Jaro Winkler transpositions handled incorrectly"
(2021-11-09; the repository has since moved to `rapidfuzz/strsim-rs`). Fix:
[PR #56](https://github.com/rapidfuzz/strsim-rs/pull/56) "Fix transposition counting in Jaro / JaroWinkler", squash-merged
2023-12-31 as `5b512dce33d186f4fbe7ed3fa7a5dc7e33d73823`. Snapshot parent (the only parent):
`cd2e7b3bddceb17bcac0fe319f6fd325107be7ce` (crate version 0.10.0, edition 2015: `Cargo.toml` has no `edition` key).
Licence: MIT, Copyright (c) 2015 Danny Guo, (c) 2016 Titus Wormer, (c) 2018 Akash Kurdekar (`LICENSE`, kept).
Dependencies at the parent: none, no dev-dependencies.

## The report, in our words
For strings with many transposed characters the Jaro and Jaro-Winkler scores are slightly wrong. The reporter's example,
"a jke" against "jane a k", scores 0.6833, which is 4 matches with 1 transposition; the out-of-order matched characters
are four ("a", " ", "j", "e"), so there are 2 transpositions and the right score is 0.6.

## Planned snapshot (`content/rust/repos/rust-boss-strsim-49/files/`, upstream paths)
Kept byte-for-byte: `Cargo.toml`, `src/lib.rs` (about 700 lines, 28.7 KB), `tests/lib.rs`, `LICENSE`, `README.md`,
`CHANGELOG.md` (optional). Added: `examples/driver.rs` (Inkling's own). Removed: `benches/` (`benches.rs` uses the nightly
`test` crate), `dev`, `.github/`, `.editorconfig`, `.gitattributes`, `.gitignore`. About 7 files, 1,000 lines, 45 KB.
`Cargo.toml` needs no edit (no dependencies, no `[[bench]]` section; confirm when cloned).

## Driver (`files/examples/driver.rs`, untested)
Prints a table: pair, m and t worked out by hand, Jaro by hand, the crate's `jaro`, Jaro-Winkler by hand, the crate's
`jaro_winkler`, to 4 decimals. The hand values were computed with Inkling's own textbook implementation (not upstream
code), and the old counting rule was modelled from the parent's code to predict `before`:

| pair | hand m, t | hand Jaro | hand JW | predicted crate before |
|---|---|---|---|---|
| martha / marhta | 6, 1 | 0.9444 | 0.9611 | same |
| dixon / dicksonx | 4, 0 | 0.7667 | 0.8133 | same |
| listen / silent | 6, 2 | 0.8889 | 0.8889 | 0.8333 (t counted 3) |
| a jke / jane a k | 4, 2 | 0.6000 | 0.6000 | 0.6833 (t counted 1; the report's value) |

`after` should equal the hand columns everywhere. If a hand value disagrees with the fixed crate, the hand value is wrong:
fix the constant in the driver, not the expectation. The boss text quotes 0.6833 (from the report) and says only that
"listen"/"silent" scores lower than 0.8889; add the exact number once the run confirms it.

## Reference fix
`upstream.diff` is the whole PR: `CHANGELOG.md`, the rewritten Jaro core in `src/lib.rs`, a behaviour-neutral rewrite of
`osa_distance`'s buffer set-up, and two new test assertions. `reference.diff` keeps the `src/lib.rs` hunks except the
`osa_distance` one (an unrelated refactor, dropped so the reference fix is only the Jaro change). Later hunks keep their
original `+` line numbers, so `git apply` places them with an offset of 4 lines; it accepts that (no fuzz).

## Gold (from the diff at the parent commit, confirm against the snapshot)
goldFiles `src/lib.rs`; goldFunctions `generic_jaro` (lines 71 to 143). The diff removes lines 80 to 141 in scattered
blocks; the gold ranges keep the transposition logic: 100 to 103 (counters), 120 to 133 (the matching loop that counts
transpositions), 135 to 141 (the formula). The search-range change (line 94) is a side fix for one-character strings and
is not gold.

## Runs
`[{ mode: 'run', example: 'driver' }, { mode: 'test' }]`. `cargo test` at the parent runs the in-file unit tests and
`tests/lib.rs` with no dependencies; with `reference.diff` applied it also runs the two new assertions.

## What could stop it reproducing in the sandbox
- Edition 2015: the driver uses `extern crate strsim;` for that reason. Match ergonomics in `for (a, b, …) in PAIRS.iter()`
  work in every edition since Rust 1.26.
- Floating-point printing: `{:.4}` rounds; values exactly halfway are not expected in these four pairs.
