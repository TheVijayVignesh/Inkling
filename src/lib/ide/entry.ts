// Which file The Study opens first in a repo (pure, unit-tested): the entry of the language, else the first file by name.
import { C_ENTRY, JS_ENTRY } from './consoleSupport';
import type { RepoBuild } from '../types';

/** A Python repo's entry sits at its root: a boss's Inkling `driver.py` (its `run.entry`), else `main.py`. */
const PY_ENTRY = ['driver.py', 'main.py'];
/** A Rust crate opens on its binary (`src/main.rs`), else its library root (`src/lib.rs`); a boss's Inkling driver is `examples/driver.rs`. */
const RS_ENTRY = ['examples/driver.rs', 'src/main.rs', 'src/lib.rs', 'main.rs'];

/** The repo's entry file: the build's first entry (C and C++), then a Python root `driver.py` / `main.py`, then a Rust crate's `src/main.rs` / `src/lib.rs`, then `main.c` / `main.cpp` (also under a folder), then index/main.js|ts or App.svelte. */
export function defaultEntry(paths: string[], build?: Pick<RepoBuild, 'entries'>): string | undefined {
  const files = [...paths].sort();
  const built = build?.entries.find((e) => files.includes(e));
  const py = PY_ENTRY.map((e) => files.find((f) => f === e)).find(Boolean);
  const rs = RS_ENTRY.map((e) => files.find((f) => f === e)).find(Boolean);
  return built ?? py ?? rs ?? files.find((f) => C_ENTRY.test(f)) ?? files.find((f) => JS_ENTRY.test(f)) ?? files[0];
}
