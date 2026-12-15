# Source and verification (DRAFT: nothing here has been run)

Issue: [humantime #66](https://github.com/chronotope/humantime/issues/66) "Off-by-one error in `parse_duration` can lead to
panic on user-controlled input" (2026-03-13). Fix: [PR #73](https://github.com/chronotope/humantime/pull/73), merged
2026-07-13 as `ed7cc7dcd2566facfce2a1a6af8087993d1887c3` "fix: avoid panic on exact nanosecond carry overflow". Snapshot
parent (the only parent): `fc092817fa8689298eaac28ff49bd8bede4ff605` (crate version 2.4.0, edition 2021). Licence:
`MIT OR Apache-2.0`; `LICENSE-MIT`: Copyright (c) 2016 The humantime Developers (it also credits Pyfisch for parts taken
from the http date code); `LICENSE-APACHE` is the plain Apache 2.0 text. Both kept.

## The report, in our words
`parse_duration` panics on some inputs instead of returning `Err(NumberOverflow)`. When the accumulated nanoseconds are
exactly one second, the code that carries them into the seconds is skipped (its test is "greater than", not "greater than
or equal"), and the unnormalised value reaches `Duration::new`, which panics if the seconds are already `u64::MAX`. The
reporter gave two inputs: `u64::MAX` seconds plus `1000000000ns`, and the same with `999999999ns 1ns`. Note: the report
itself names the file, the function and the fix; the boss text (ours) describes only the symptom.

## Planned snapshot (`content/rust/repos/rust-boss-humantime-66/files/`, upstream paths)
Kept byte-for-byte: `src/lib.rs`, `src/duration.rs` (about 860 lines), `src/date.rs` (about 620), `src/wrapper.rs`,
`LICENSE-MIT`, `LICENSE-APACHE`, `README.md`. Edited: `Cargo.toml` (delete the whole `[dev-dependencies]` table and both
`[[bench]]` sections; keep `[features] mu = []`). Removed: `benches/` (they use `bencher`, `time`, `chrono`), `deny.toml`,
`.github/`, `.gitignore`. Added: `examples/driver.rs`. About 8 files, 1,700 lines, 70 KB.

The in-file `#[cfg(test)] mod test` blocks of `date.rs` and `duration.rs` import `rand` and `time`; they are kept unchanged
(no upstream source patches) and never compiled, because the boss runs only the example (`cargo run --example driver` does
not build `cfg(test)` code). That is why `runs` has no `{ mode: 'test' }` for this boss (decision recorded in the RESUME).

## Driver (`files/examples/driver.rs`, untested)
Parses six inputs in order and prints `ok <Debug> = <format_duration>` or `error <Display>`:
`1h 30m`, `2s 500ms`, `1s 999999999ns 1ns`, `500000000ns 500000000ns` (the last two reach exactly one second of
nanoseconds below the maximum and parse correctly before and after: the latent bug), then `u64::MAX` seconds with
`999999999ns 1ns`, then with `1000000000ns`. Expected from reading: before, four lines and a panic at the fifth input
(`overflow in Duration::new`, exit 101); after, all six lines (the last two `error number is too large or cannot be
represented without a lack of precision (values below 1ns are not supported)`) and `all inputs handled`. The boss text's
claim that `"18446744073709551615s 1s"` returns an overflow error is read from the code (`add_current` adds seconds with
checked arithmetic); confirm it with one extra run or drop that sentence.

## Reference fix
`upstream.diff` = `reference.diff`: the whole commit touches only `src/duration.rs`: `>` becomes `>=` in `add_current`,
and two assertions are added to `test_overlow` in the in-file tests (kept in the reference fix; they compile only under
`cfg(test)`).

## Gold (from the diff at the parent commit, confirm against the snapshot)
goldFiles `src/duration.rs`; goldFunctions `add_current` (lines 294 to 303); goldRanges 296 (the condition). The
goldTrace names `parse` and `parse_first_char`, `parse_unit` (methods of `impl Parser`) and `from_str` (`impl FromStr for
Unit`); confirm the Rust indexer's names for impl methods.

## What could stop it reproducing in the sandbox
- The panic text comes from the standard library (`Duration::new` uses `checked_add(...).expect("overflow in
  Duration::new")`); a different toolchain may word it differently. Use the substring the real run prints.
- Panics with `RUST_BACKTRACE` set print extra lines on stderr; `before.panic` is matched as a substring, so it should not
  matter.
