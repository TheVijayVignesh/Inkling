// The curriculum tracks, for the content tools and scripts (the app's own table is TRACK_META in src/lib/types.ts;
// content/tools/tracks.test.ts keeps the two in step). C and C++ are "native": compiled and run by clang, not by the
// JS, Svelte or SQL runners. Python (py) is interpreted on Pyodide (content/tools/pyrun.mjs): it has a runtime that may be
// absent in the browser like the native tracks, so its predict keys are also filled by a real run. Rust (rust) is compiled
// and run by the native toolchain at build time only (content/tools/rustrun.mjs): the app shows the recorded runs.
export const TRACKS = ['js', 'svelte', 'sql', 'c', 'cpp', 'py', 'react', 'rust'];
export const NATIVE_TRACKS = ['c', 'cpp'];
export const PY_TRACKS = ['py'];
/** React (react): components run on React's development build, in the browser frame and in jsdom for the content tools (content/tools/reactrun.mjs). */
export const REACT_TRACKS = ['react'];
export const RUST_TRACKS = ['rust'];
export const isNative = (track) => NATIVE_TRACKS.includes(track);
export const isPython = (track) => PY_TRACKS.includes(track);
export const isReact = (track) => REACT_TRACKS.includes(track);
export const isRust = (track) => RUST_TRACKS.includes(track);
/** Tracks whose predict_output keys are filled from a real run of the code (src/keys.json): native, Python and Rust. Mirrors `hasRuntime` in src/lib/types.ts. */
export const hasRuntime = (track) => isNative(track) || isPython(track) || isRust(track);

/** The tracks without a downloadable runtime (js, svelte, sql, react). Since E9 every build script takes all of TRACKS; this is kept for tests that check the unchanged tracks. */
export const TOOLED_TRACKS = TRACKS.filter((t) => !hasRuntime(t));
/** Tracks build-stage1.mjs supports (E8: the native tracks run on the WebAssembly clang, content/tools/crun.mjs). */
export const STAGE1_TRACKS = TRACKS;

/** Fence tag per track: write ```c or ```cpp, never ```c++; ```python, never ```py (every fence regex is ```[a-z]*). */
export const FENCE = { js: 'js', svelte: 'svelte', sql: 'sql', c: 'c', cpp: 'cpp', py: 'python', react: 'jsx', rust: 'rust' };
/** Fence tags a React prompt may use: ```jsx, or ```tsx for TypeScript (both run the same way: lesson code is read as TSX). */
export const REACT_FENCES = ['jsx', 'tsx'];

/** Source file extensions per track (what counts as code in a repo or a briefing). */
export const EXTENSIONS = {
  js: ['.js', '.mjs', '.cjs', '.ts'],
  svelte: ['.svelte', '.js', '.ts'],
  sql: ['.sql'],
  c: ['.c', '.h'],
  cpp: ['.cpp', '.cc', '.cxx', '.hpp', '.hh', '.ipp'],
  py: ['.py'],
  react: ['.jsx', '.tsx', '.js', '.ts'],
  rust: ['.rs'],
};

/** Code lines allowed per lesson part and question: 14 (js, svelte, sql, py), 16 for React (an import line and the component's
 * own function cost what Svelte's markup does not), 18 for Rust (`fn main` costs 2 lines, types and impls are verbose), or 20 for the native tracks (a C program costs about 5 lines of boilerplate). */
export const codeLineLimit = (track) => (isNative(track) ? 20 : isReact(track) ? 16 : isRust(track) ? 18 : 14);

/** Usage text for the scripts: `js|svelte|sql` (or the given list). */
export const usageTracks = (list = TOOLED_TRACKS) => list.join('|');
