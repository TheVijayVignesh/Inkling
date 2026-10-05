// The curriculum tracks, for the content tools and scripts (the app's own table is TRACK_META in src/lib/types.ts;
// content/tools/tracks.test.ts keeps the two in step). C and C++ are "native": compiled and run by clang, not by the
// JS, Svelte or SQL runners.
export const TRACKS = ['js', 'svelte', 'sql', 'c', 'cpp'];
export const NATIVE_TRACKS = ['c', 'cpp'];
export const isNative = (track) => NATIVE_TRACKS.includes(track);

/** The interpreter-backed tracks (js, svelte, sql). Since E9 every build script takes all of TRACKS; this is kept for tests that check the unchanged tracks. */
export const TOOLED_TRACKS = TRACKS.filter((t) => !isNative(t));
/** Tracks build-stage1.mjs supports (E8: the native tracks run on the WebAssembly clang, content/tools/crun.mjs). */
export const STAGE1_TRACKS = TRACKS;

/** Fence tag per track: write ```c or ```cpp, never ```c++ (every fence regex is ```[a-z]*). */
export const FENCE = { js: 'js', svelte: 'svelte', sql: 'sql', c: 'c', cpp: 'cpp' };

/** Source file extensions per track (what counts as code in a repo or a briefing). */
export const EXTENSIONS = {
  js: ['.js', '.mjs', '.cjs', '.ts'],
  svelte: ['.svelte', '.js', '.ts'],
  sql: ['.sql'],
  c: ['.c', '.h'],
  cpp: ['.cpp', '.cc', '.cxx', '.hpp', '.hh', '.ipp'],
};

/** Code lines allowed per lesson part and question: 14, or 20 for the native tracks (a C program costs about 5 lines of boilerplate). */
export const codeLineLimit = (track) => (isNative(track) ? 20 : 14);

/** Usage text for the scripts: `js|svelte|sql` (or the given list). */
export const usageTracks = (list = TOOLED_TRACKS) => list.join('|');
