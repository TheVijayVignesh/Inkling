// Whether a local Node server (proxy/server.ts) sits behind this build. `pnpm dev` and the Mac app run one (for local
// SQLite backups and optional .env-backed grading); a static host (`pnpm build:subpath`, VITE_INKLING_PROXY=off) has
// none. Even without the local proxy, learners can configure browser-direct BYOK providers in Settings for the AI tutor
// and written-answer grading.
export const PROXY: boolean = import.meta.env?.VITE_INKLING_PROXY !== 'off';

/** Why a written answer stays pending when neither the local proxy nor browser BYOK is active. */
export const NO_PROXY_REASON = 'Written answer saved without a grade. Add an AI provider key in Settings → AI Tutor & Grading to enable grading.';
