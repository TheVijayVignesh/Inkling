// Which file The Study opens first in a repo (pure, unit-tested): the entry of the language, else the first file by name.
import { C_ENTRY, JS_ENTRY } from './consoleSupport';
import type { RepoBuild } from '../types';

/** A Python repo's entry sits at its root: a boss's Inkling `driver.py` (its `run.entry`), else `main.py`. */
const PY_ENTRY = ['driver.py', 'main.py'];
/** A Rust crate opens on its binary (`src/main.rs`), else its library root (`src/lib.rs`); a boss's Inkling driver is `examples/driver.rs`. */
const RS_ENTRY = ['examples/driver.rs', 'src/main.rs', 'src/lib.rs', 'main.rs'];
/** A React boss's Inkling driver sits at its root. */
const REACT_ENTRY = ['inkling-driver.jsx'];

/** The language's entry file, if the repo has one (see `defaultEntry`). */
function languageEntry(paths: string[], build?: Pick<RepoBuild, 'entries'>): string | undefined {
  const files = [...paths].sort();
  const built = build?.entries.find((e) => files.includes(e));
  const py = PY_ENTRY.map((e) => files.find((f) => f === e)).find(Boolean);
  const rs = RS_ENTRY.map((e) => files.find((f) => f === e)).find(Boolean);
  const react = REACT_ENTRY.map((e) => files.find((f) => f === e)).find(Boolean);
  return built ?? py ?? rs ?? react ?? files.find((f) => C_ENTRY.test(f)) ?? files.find((f) => JS_ENTRY.test(f));
}

/** The repo's entry file: the build's first entry (C and C++), then a Python root `driver.py` / `main.py`, then a Rust crate's `src/main.rs` / `src/lib.rs`, then `main.c` / `main.cpp` (also under a folder), then index/main.js|ts or App.svelte, else the first file by name. */
export function defaultEntry(paths: string[], build?: Pick<RepoBuild, 'entries'>): string | undefined {
  return languageEntry(paths, build) ?? [...paths].sort()[0];
}

/** Files that are not where reading code starts: licences, readmes, manifests, lockfiles, data. */
const NOT_CODE = /(^|\/)(LICEN[CS]E|COPYING|NOTICE|README|CHANGELOG|CONTRIBUTING|AUTHORS|Cargo\.(toml|lock)|package(-lock)?\.json|tsconfig[^/]*\.json|[^/]*\.(md|txt|json|toml|lock|ya?ml))[^/]*$/i;

/** The file a boss fight opens on: `defaultEntry`, but when the repo has no entry of its language the first source file, never its licence or readme (a boss repo sorts `LICENSE` first). */
export function bossEntry(paths: string[], build?: Pick<RepoBuild, 'entries'>): string | undefined {
  return languageEntry(paths, build) ?? [...paths].sort().find((f) => !NOT_CODE.test(f)) ?? defaultEntry(paths, build);
}
