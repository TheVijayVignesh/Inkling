// npm packages for a repo's console (M9): content/<language>/vendor/<repoId>.json, built by scripts/vendor-packages.mjs
// and published with the repo (Repo.packages lists them). A module map { specifier: source } that the sandbox links.
import type { Language } from '../types';

const cache = new Map<string, Promise<Record<string, string>>>();

export function loadVendor(language: Language, repoId: string): Promise<Record<string, string>> {
  const key = `${language}/${repoId}`;
  let p = cache.get(key);
  if (!p) {
    const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
    p = fetch(`${base}content/${language}/vendor/${repoId}.json`).then(async (r) => {
      if (!r.ok) throw new Error(`Could not load this repo's npm packages (HTTP ${r.status})`);
      return ((await r.json()) as { modules: Record<string, string> }).modules;
    });
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  return p;
}
