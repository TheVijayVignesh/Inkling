# Source and verification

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

## Snapshot (`content/rust/repos/rust-boss-strsim-49/files/`, upstream paths)
Kept byte-for-byte (cloned 2026-11-10 at the parent): `Cargo.toml`, `src/lib.rs`, `tests/lib.rs`, `LICENSE`, `README.md`.
Added: `examples/driver.rs` (Inkling's own). Removed: `CHANGELOG.md`, `benches/` (`benches.rs` uses the nightly `test`
crate), `dev`, `.github/`, `.editorconfig`, `.gitattributes`, `.gitignore`. 6 files, about 1,240 lines, 48 KB.
`Cargo.toml` is unedited (no dependencies, no `[[bench]]` section: confirmed in the clone).

## Driver (`files/examples/driver.rs`)
Prints a table: pair, m and t worked out by hand, Jaro by hand, the crate's `jaro`, Jaro-Winkler by hand, the crate's
`jaro_winkler`, to 4 decimals. The hand values were computed with Inkling's own textbook implementation (not upstream
code), and the old counting rule was modelled from the parent's code to predict `before`:

| pair | hand m, t | hand Jaro | hand JW | predicted crate before |
|---|---|---|---|---|
| martha / marhta | 6, 1 | 0.9444 | 0.9611 | same |
| dixon / dicksonx | 4, 0 | 0.7667 | 0.8133 | same |
| listen / silent | 6, 2 | 0.8889 | 0.8889 | 0.8333 (t counted 3) |
| a jke / jane a k | 4, 2 | 0.6000 | 0.6000 | 0.6833 (t counted 1; the report's value) |

Recorded 2026-11-10 with rustc 1.97.1 in the sandbox (`build-bosses.mjs rust`): every prediction held. Before, the
library columns read 0.8333 (Jaro and Jaro-Winkler, no common prefix) for listen/silent and 0.6833 for "a jke"/"jane a k";
the other rows equal the hand columns. After, every library column equals its hand column. The boss text now quotes 0.8333.

## Reference fix
`upstream.diff` is the whole PR: `CHANGELOG.md`, the rewritten Jaro core in `src/lib.rs`, a behaviour-neutral rewrite of
`osa_distance`'s buffer set-up, and two new test assertions. `reference.diff` keeps the `src/lib.rs` hunks except the
`osa_distance` one (an unrelated refactor, dropped so the reference fix is only the Jaro change) and the two test
assertions in the in-file `mod tests` (the build requires the gold lines to cover every changed line, and test hunks are
not the fix; they stay in `upstream.diff`). `reference.diff` is now the single Jaro hunk.

## Gold (confirmed against the snapshot)
goldFiles `src/lib.rs`; goldFunctions `generic_jaro` (lines 71 to 143). goldRanges 80 to 141: the fix rewrites the
function body in scattered blocks (lines 80 to 141), and the build requires the gold to cover every changed pre-fix line,
so the draft's narrower ranges (100-103, 120-133, 135-141, the transposition logic) were widened to the whole changed body.
The heart of the bug is still lines 125 to 127 (`if j < b_match_index { transpositions += 1.0 }`).

## Runs
`[{ mode: 'run', example: 'driver' }, { mode: 'test' }]`. `cargo test` at the parent passes with no dependencies (88 unit
tests, 8 in `tests/lib.rs`, 11 doctests; cargo prints a warning that `package.edition` is unspecified and defaults to 2015).
The console shows both recorded runs.

## What could stop it reproducing in the sandbox
- Edition 2015: the driver uses `extern crate strsim;` for that reason. Match ergonomics in `for (a, b, …) in PAIRS.iter()`
  work in every edition since Rust 1.26.
- Floating-point printing: `{:.4}` rounds; values exactly halfway are not expected in these four pairs.
