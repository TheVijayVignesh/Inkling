# Source and verification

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

## Snapshot (`content/rust/repos/rust-boss-humantime-66/files/`, upstream paths)
Kept byte-for-byte (cloned 2026-11-10 at the parent): `src/lib.rs`, `src/duration.rs`, `src/date.rs`, `src/wrapper.rs`,
`LICENSE-MIT`, `LICENSE-APACHE`, `README.md`. Edited (the only upstream file changed): `Cargo.toml`, where the whole
`[dev-dependencies]` table (bencher, time, chrono, rand) and both `[[bench]]` sections are deleted; `[features] mu = []` is
kept. Removed: `benches/` (they use `bencher`, `time`, `chrono`), `deny.toml`, `.github/`, `.gitignore`. Added:
`examples/driver.rs`. 9 files, about 2,100 lines, 88 KB.

The in-file `#[cfg(test)] mod test` blocks of `date.rs` and `duration.rs` import `rand` and `time`; they are kept unchanged
(no upstream source patches) and never compiled, because the boss runs only the example (`cargo run --example driver` does
not build `cfg(test)` code). That is why `runs` has no `{ mode: 'test' }` for this boss (decision recorded in the RESUME).

## Driver (`files/examples/driver.rs`)
Parses six inputs in order and prints `ok <Debug> = <format_duration>` or `error <Display>`:
`1h 30m`, `2s 500ms`, `1s 999999999ns 1ns`, `500000000ns 500000000ns` (the last two reach exactly one second of
nanoseconds below the maximum and parse correctly before and after: the latent bug), then `u64::MAX` seconds with
`999999999ns 1ns`, then with `1000000000ns`. Recorded 2026-11-10 with rustc 1.97.1 in the sandbox: every prediction
held. Before: four lines, then a panic at the fifth input, `thread 'main' panicked at
/rustc/library/core/src/time.rs:201:18: overflow in Duration::new` (exit 101; `before.panic` is the substring
`overflow in Duration::new`). After: all six lines (the last two `error number is too large or cannot be represented
without a lack of precision (values below 1ns are not supported)`) and `all inputs handled`.

The boss text's claim that `"18446744073709551615s 1s"` returns an overflow error was checked with an extra run on the
parent: `Err(NumberOverflow)`, so the sentence stays. The same run showed `"18446744073709551615s1000ms"` panics at the
parent too (a third route to exactly one second of nanoseconds, used in upstream's new test).

## Reference fix
`upstream.diff` is the whole commit: it touches only `src/duration.rs`: `>` becomes `>=` in `add_current`, and two
assertions are added to `test_overlow` in the in-file tests. `reference.diff` keeps only the `add_current` hunk: the build
requires the gold to cover every changed line, and the test hunk is not the fix (it compiles only under `cfg(test)`).

## Gold (confirmed against the snapshot)
goldFiles `src/duration.rs`; goldFunctions `add_current` (lines 294 to 303); goldRanges 296 (the condition). The
goldTrace names `parse` and `parse_first_char`, `parse_unit` (methods of `impl Parser`) and `from_str` (`impl FromStr for
Unit`); the build confirms each is in the Rust index.

## What could stop it reproducing in the sandbox
- The panic text comes from the standard library (`Duration::new` uses `checked_add(...).expect("overflow in
  Duration::new")`); a different toolchain may word it differently. Use the substring the real run prints.
- Panics with `RUST_BACKTRACE` set print extra lines on stderr; `before.panic` is matched as a substring, so it should not
  matter.
