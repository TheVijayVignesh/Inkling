import type { ContentPack, Language, Repo } from '../types';
import { validatePack, validateRepo } from './validate';

export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export interface LoaderOptions {
  /** Base URL that holds `content/`. Defaults to Vite's BASE_URL. */
  base?: string;
  fetch?: FetchLike;
}

/**
 * Loads static content. Layout:
 *   content/<language>/pack.json        concepts, lessons, questions, issues, repoIds
 *   content/<language>/repos/<id>.json  one Repo bundle each (lazy)
 */
export function createContentLoader(opts: LoaderOptions = {}) {
  const base = (opts.base ?? import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
  const doFetch: FetchLike = opts.fetch ?? ((u) => fetch(u));
  const packs = new Map<Language, Promise<ContentPack>>();
  const repos = new Map<string, Promise<Repo>>();

  async function getJson(path: string): Promise<unknown> {
    const res = await doFetch(base + path);
    if (!res.ok) throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
    return res.json();
  }

  function cached<K, V>(map: Map<K, Promise<V>>, key: K, load: () => Promise<V>): Promise<V> {
    let p = map.get(key);
    if (!p) {
      p = load();
      map.set(key, p);
      p.catch(() => map.delete(key)); // allow retry after a failure
    }
    return p;
  }

  return {
    loadPack(language: Language): Promise<ContentPack> {
      return cached(packs, language, async () => {
        const pack = validatePack(await getJson(`content/${language}/pack.json`));
        if (pack.language !== language) throw new Error(`content/${language}/pack.json declares ${pack.language}`);
        return pack;
      });
    },
    async loadRepo(language: Language, repoId: string): Promise<Repo> {
      const pack = await this.loadPack(language);
      if (!pack.repoIds.includes(repoId)) throw new Error(`Repo ${repoId} is not in the ${language} pack`);
      return cached(repos, `${language}/${repoId}`, async () =>
        validateRepo(await getJson(`content/${language}/repos/${repoId}.json`), repoId),
      );
    },
  };
}

export type ContentLoader = ReturnType<typeof createContentLoader>;
