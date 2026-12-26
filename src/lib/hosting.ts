// Whether a grading proxy (proxy/server.ts) sits behind this build. `pnpm dev` runs one; a static host (the hosted build,
// `pnpm build:subpath`, sets VITE_INKLING_PROXY=off) has none. Without it the app makes no /api calls at all: written
// answers are saved as pending instead of graded, the AI tutor and the quota panel are hidden, and progress stays in this
// browser (IndexedDB), with "Download a copy" and "Restore from a file" as the only backups.
export const PROXY: boolean = import.meta.env?.VITE_INKLING_PROXY !== 'off';

/** Why a written answer stays pending on a build without the proxy. */
export const NO_PROXY_REASON = 'AI grading is not part of this hosted version, so written answers are saved without a grade.';
