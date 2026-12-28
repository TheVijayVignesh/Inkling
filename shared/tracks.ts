// Browser and content tools use the same ordered track metadata. Keep this module free of browser APIs.
export const LANGUAGES = ['js', 'svelte', 'sql', 'c', 'cpp', 'py', 'react', 'rust'] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * Which runner family a track uses: the browser JS sandbox, the Svelte compiler, PGlite, the C/C++ toolchain, Pyodide (Python), React in the sandbox frame, or
 * none in the browser (Rust runs are recorded during the build).
 */
export type TrackKind = 'js' | 'svelte' | 'sql' | 'native' | 'py' | 'react' | 'rust';
export interface TrackMeta {
  /** Display name (matches TRACK_LABELS in track.svelte.ts). */
  name: string;
  kind: TrackKind;
  /** Markdown fence tag for the track's code: ```c, ```cpp (never ```c++, the app's fence regexes are [a-z]*). */
  fence: string;
  /** Primary file extension, and every extension the track's files may use. */
  ext: string;
  exts: readonly string[];
  /** Default entry file name for a runnable program or repo. */
  entry: string;
  /** Most code lines in one lesson part or question (a complete C program costs about 5 lines of boilerplate). */
  codeCap: number;
  /** Default language standard passed to the compiler (native tracks only). */
  std?: string;
  /** Shown on the home page, track tabs, skill map and daily. A track whose content is still in progress stays false. */
  listed: boolean;
}
export const TRACK_META: Record<Language, TrackMeta> = {
  js: {
    name: 'JavaScript',
    kind: 'js',
    fence: 'js',
    ext: '.js',
    exts: ['.js', '.mjs', '.cjs', '.ts'],
    entry: 'index.js',
    codeCap: 14,
    listed: true,
  },
  svelte: {
    name: 'Svelte',
    kind: 'svelte',
    fence: 'svelte',
    ext: '.svelte',
    exts: ['.svelte', '.js', '.ts'],
    entry: 'App.svelte',
    codeCap: 14,
    listed: true,
  },
  sql: { name: 'SQL', kind: 'sql', fence: 'sql', ext: '.sql', exts: ['.sql'], entry: 'schema.sql', codeCap: 14, listed: true },
  c: { name: 'C', kind: 'native', fence: 'c', ext: '.c', exts: ['.c', '.h'], entry: 'main.c', codeCap: 20, std: 'c17', listed: true },
  cpp: {
    name: 'C++',
    kind: 'native',
    fence: 'cpp',
    ext: '.cpp',
    exts: ['.cpp', '.cc', '.cxx', '.hpp', '.hh', '.ipp'],
    entry: 'main.cpp',
    codeCap: 20,
    std: 'c++23',
    listed: true,
  },
  // Python (Pyodide, CPython 3.14 on WebAssembly): interpreted, no compile step and no standard, but a downloadable runtime like the native tracks.
  py: { name: 'Python', kind: 'py', fence: 'python', ext: '.py', exts: ['.py'], entry: 'main.py', codeCap: 14, listed: true },
  // React (19.3, development build in the sandbox frame, src/lib/runner/react.ts): JSX and TSX through sucrase; ```jsx fences (```tsx
  // for TypeScript).
  react: {
    name: 'React',
    kind: 'react',
    fence: 'jsx',
    ext: '.jsx',
    exts: ['.jsx', '.tsx', '.js', '.ts'],
    entry: 'App.jsx',
    codeCap: 16,
    listed: true,
  },
  // Rust (rustc 1.97.1, edition 2024): compiled natively when the content is built; the app shows the recorded run of the exact code shown.
  rust: {
    name: 'Rust',
    kind: 'rust',
    fence: 'rust',
    ext: '.rs',
    exts: ['.rs'],
    entry: 'main.rs',
    codeCap: 18,
    std: 'edition 2024',
    listed: true,
  },
};
export const isLanguage = (v: unknown): v is Language => typeof v === 'string' && (LANGUAGES as readonly string[]).includes(v);
/** An id named like the curriculum's (`js-…`, `svelte-…`, `sql-…`, `c-…`, `cpp-…`, `py-…`, `react-…`): every curriculum id starts with its track. */
export const isCurriculumId = (id: string) => isLanguage(id.split('-')[0]);
export const isNative = (l: Language) => TRACK_META[l].kind === 'native';
export const isPython = (l: Language) => TRACK_META[l].kind === 'py';
export const isReact = (l: Language) => TRACK_META[l].kind === 'react';
export const isRust = (l: Language) => TRACK_META[l].kind === 'rust';
/**
 * Every example of the track is compiled and run by the content build, which records the result: predict_output keys are filled
 * from that run (`Question.expectedOutput`) and lesson code carries its `BuildRun`. C, C++ and Python also run in the browser
 * (a downloadable runtime that may be absent; the recording is the fallback); Rust never does, so the recording is what it shows.
 */
export const hasRuntime = (l: Language) => isNative(l) || isPython(l) || isRust(l);
/** The track can run code in the browser, given its runtime: C and C++ (clang) and Python (Pyodide). Rust cannot. */
export const runsInBrowser = (l: Language) => isNative(l) || isPython(l);
export const isListed = (l: Language) => TRACK_META[l].listed;
/** Tracks the app shows, in display order. */
export const LISTED_LANGUAGES: readonly Language[] = LANGUAGES.filter(isListed);
/** Code-line cap per lesson part for a track (14 for JavaScript, Svelte, SQL and Python; 16 for React; 18 for Rust; 20 for C and C++). */
export const codeLineLimit = (l: Language) => TRACK_META[l].codeCap;
