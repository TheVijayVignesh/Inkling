// Tracks (M9): JavaScript, Svelte and SQL, each its own pack, stages, XP and level. The active track is the one the
// home page, stage and skill pages show; pages about one item (lesson, question, repo, boss) use that item's track,
// read from its id prefix (every curriculum id starts with its track: js-…, svelte-…, sql-…, c-…, cpp-…, py-…, react-…, rust-…).
import { isLanguage, isListed, type Language } from './types';

/** Pages about one track: they honour `?track=<id>` (the world map's island links, and links into a track). */
const TRACK_PAGES = new Set(['/track', '/stage', '/skills', '/review', '/checkpoint', '/primer']);

/** The listed track a track page's `?track=` names, if any. */
export function trackFromQuery(path: string, query: Record<string, string>): Language | null {
  const t = query.track;
  return TRACK_PAGES.has(path) && isLanguage(t) && isListed(t) ? t : null;
}

export const TRACK_LABELS: Record<Language, string> = { js: 'JavaScript', svelte: 'Svelte', sql: 'SQL', c: 'C', cpp: 'C++', py: 'Python', react: 'React', rust: 'Rust' };
export const TRACK_BLURBS: Record<Language, string> = {
  js: 'Read and debug modern JavaScript: values, closures, async code and real repos.',
  svelte: 'Svelte 5 components and SvelteKit 3 apps. Builds on JavaScript.',
  sql: 'PostgreSQL schemas, queries and the application code that calls them.',
  c: 'Read and debug C: memory, pointers, strings and real open-source repos.',
  cpp: 'Read and debug modern C++: ownership, templates, the standard library and real repos. Builds on C.',
  py: 'Read and debug modern Python: values, functions, classes, the standard library and real repos.',
  react: 'Read and debug React 19: rendering, state, effects, context, Suspense and real repos. Builds on JavaScript.',
  rust: 'Read and debug Rust: ownership, borrowing, traits, the compiler\'s errors and real crates.',
};

const KEY = 'inkling-track';

/** The track an id belongs to. Ids without a track prefix (the engine-test fixtures) are JavaScript. */
export function trackOf(id: string | undefined | null): Language {
  const p = id?.split('-')[0];
  return isLanguage(p) && p !== 'js' ? p : 'js';
}

function load(): Language {
  try {
    const v = localStorage.getItem(KEY);
    return isLanguage(v) && isListed(v) ? v : 'js'; // an unlisted track is never restored
  } catch {
    return 'js';
  }
}

class TrackState {
  current = $state<Language>(typeof localStorage === 'undefined' ? 'js' : load());

  set(t: Language) {
    this.current = t;
    try {
      localStorage.setItem(KEY, t);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
  }
}

export const track = new TrackState();
