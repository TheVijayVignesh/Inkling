// File-backed per-provider usage tracking for the local Node proxy.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { dayKey, UsageCore, type JsonStore, type ProviderUsage } from '../shared/llm/usage.ts';

export { dayKey, type ProviderUsage };

export function fileJsonStore<T>(file: string): JsonStore<T> {
  return {
    load() {
      return JSON.parse(readFileSync(file, 'utf8')) as T;
    },
    save(value: T) {
      mkdirSync(dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, JSON.stringify(value));
      renameSync(tmp, file);
    },
  };
}

export class Usage extends UsageCore {
  constructor(file: string | null, now: () => number = Date.now) {
    super(file ? fileJsonStore<Record<string, ProviderUsage>>(file) : null, now);
  }
}
