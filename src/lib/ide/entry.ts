// Which file The Study opens first in a repo (pure, unit-tested): the entry of the language, else the first file by name.
import { C_ENTRY, JS_ENTRY } from './consoleSupport';
import type { RepoBuild } from '../types';

/** The repo's entry file: the build's first entry (C and C++), then `main.c` / `main.cpp` (also under a folder), then index/main.js|ts or App.svelte. */
export function defaultEntry(paths: string[], build?: Pick<RepoBuild, 'entries'>): string | undefined {
  const files = [...paths].sort();
  const built = build?.entries.find((e) => files.includes(e));
  return built ?? files.find((f) => C_ENTRY.test(f)) ?? files.find((f) => JS_ENTRY.test(f)) ?? files[0];
}
