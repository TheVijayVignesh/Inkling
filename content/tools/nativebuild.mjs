// How a C or C++ repo (Stage 2/3 repo or boss snapshot) is built: the `build` block of its source, shared by build-stages.mjs,
// build-bosses.mjs and the tests. `build` becomes `repo.build` in the published repo JSON (the Study's "Build and run").
//
//   build: { entries: ['main.c', 'util.c'], std?: 'c17', defines?: ['NAME', 'LIMIT=3'], library?: ['data/in.txt'] }
//
// entries   translation units to compile and link (source files of the language; the ones with `main` and what they need)
// std       c11 | c17 | c23 (c) or c++17 | c++20 | c++23 (cpp); default: the track's (C17, C++23)
// defines   -D flags (feature switches such as INI_ALLOW_NO_VALUE=1)
// library   repo files the program may open at run time (copied next to it); everything else the console sends is source/headers
import { EXTENSIONS, isNative } from './tracks.mjs';

const SRC = { c: /\.c$/, cpp: /\.(cpp|cc|cxx)$/ };
export const STDS = { c: ['c11', 'c17', 'c23'], cpp: ['c++17', 'c++20', 'c++23'] };
const DEFINE = /^[A-Za-z_]\w*(=.*)?$/;
/** The app's request caps (src/lib/runner/cSupport.ts LIMITS). */
export const REQUEST_LIMITS = { maxFiles: 32, maxBytes: 256 * 1024 };

const CODE = new RegExp(`(${[...EXTENSIONS.c, ...EXTENSIONS.cpp].map((e) => e.replace('.', '\\.')).join('|')})$`);
export const isCodeFile = (p) => CODE.test(p);

/** Problems with a repo's `build` block against its files ([] when fine). */
export function buildProblems(track, build, files) {
  const out = [];
  if (!isNative(track)) return ['only c and cpp repos have a build'];
  if (!build || typeof build !== 'object') return ['build required: { entries, std?, defines?, library? }'];
  const have = (f) => typeof files[f] === 'string';
  if (!Array.isArray(build.entries) || !build.entries.length) out.push('build.entries: a non-empty list of source files');
  for (const e of build.entries ?? []) {
    if (!have(e)) out.push(`build.entries: ${e} is not in the repo`);
    else if (!SRC[track].test(e)) out.push(`build.entries: ${e} is not a ${track === 'c' ? '.c' : '.cpp/.cc/.cxx'} file`);
  }
  if (build.std !== undefined && !STDS[track].includes(build.std)) out.push(`build.std: one of ${STDS[track].join(', ')}`);
  if (build.defines !== undefined && !(Array.isArray(build.defines) && build.defines.every((d) => typeof d === 'string' && DEFINE.test(d)))) out.push('build.defines: NAME or NAME=value strings');
  if (build.library !== undefined && !(Array.isArray(build.library) && build.library.every(have))) out.push('build.library: paths of repo files');
  for (const k of Object.keys(build)) if (!['entries', 'std', 'defines', 'library'].includes(k)) out.push(`build.${k}: unknown field`);
  const sent = sentFiles(build, files);
  const bytes = Object.values(sent).reduce((n, t) => n + Buffer.byteLength(t), 0);
  if (Object.keys(sent).length > REQUEST_LIMITS.maxFiles) out.push(`the console would send ${Object.keys(sent).length} files (limit ${REQUEST_LIMITS.maxFiles}): trim the snapshot`);
  if (bytes > REQUEST_LIMITS.maxBytes) out.push(`the console would send ${Math.round(bytes / 1024)} KB (limit ${REQUEST_LIMITS.maxBytes / 1024} KB): trim the snapshot`);
  return out;
}

/** The files the console sends for a build: every code file of the repo plus `library`. */
export function sentFiles(build, files) {
  const keep = new Set(build?.library ?? []);
  return Object.fromEntries(Object.entries(files).filter(([p]) => isCodeFile(p) || keep.has(p)));
}

/**
 * A crun spec that builds the repo as the console does, plus a check's own fields: `spec.files` overlays repo files (a driver),
 * `spec.entries` replaces the build entries, `spec.std` the standard, `spec.defines` adds to the build's.
 * Everything else (output, error, exit, stdin, args, allowWarnings, trap, stderr) is the check's expectation.
 */
export function specWithBuild(track, build, files, spec = {}) {
  const sent = sentFiles(build, files);
  const lib = Object.fromEntries((build.library ?? []).map((p) => [p, files[p]]));
  return {
    ...spec,
    lang: track,
    files: { ...sent, ...(spec.files ?? {}) },
    entries: spec.entries ?? build.entries,
    ...((spec.std ?? build.std) && { std: spec.std ?? build.std }),
    defines: [...(build.defines ?? []), ...(spec.defines ?? [])],
    runFiles: { ...lib, ...(spec.runFiles ?? {}) },
  };
}
