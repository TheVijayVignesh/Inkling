// How a Python repo (Stage 2/3 repo or boss snapshot) runs: the `run` block of its source, shared by build-stages.mjs,
// build-bosses.mjs and the tests. `run` becomes `repo.run` in the published repo JSON (the Study's "Run").
//
//   run: { entry: 'main.py', args?: ['--verbose'] }
//
// entry   the script run as __main__ (a .py file of the repo; sys.path[0] is its directory, the cwd is the repo root)
// args    sys.argv[1:]
// The console sends every file of the repo (code, data, README): at most 32 files and 256 KB (the app's request caps).
import { isPython } from './tracks.mjs';

/** The app's request caps for the console (the same numbers as the native tracks: src/lib/runner/cSupport.ts LIMITS). */
export const REQUEST_LIMITS = { maxFiles: 32, maxBytes: 256 * 1024 };
export const isCodeFile = (p) => /\.py$/.test(p);

/** Problems with a repo's `run` block against its files ([] when fine). */
export function runProblems(track, run, files) {
  const out = [];
  if (!isPython(track)) return ['only py repos have a run block'];
  if (!run || typeof run !== 'object') return ['run required: { entry, args? }'];
  if (typeof run.entry !== 'string' || typeof files[run.entry] !== 'string') out.push(`run.entry: ${run.entry} is not in the repo`);
  else if (!isCodeFile(run.entry)) out.push(`run.entry: ${run.entry} is not a .py file`);
  if (run.args !== undefined && !(Array.isArray(run.args) && run.args.every((a) => typeof a === 'string'))) out.push('run.args: string[]');
  for (const k of Object.keys(run)) if (!['entry', 'args'].includes(k)) out.push(`run.${k}: unknown field`);
  const bytes = Object.values(files).reduce((n, t) => n + Buffer.byteLength(t), 0);
  if (Object.keys(files).length > REQUEST_LIMITS.maxFiles) out.push(`the console would send ${Object.keys(files).length} files (limit ${REQUEST_LIMITS.maxFiles}): trim the snapshot`);
  if (bytes > REQUEST_LIMITS.maxBytes) out.push(`the console would send ${Math.round(bytes / 1024)} KB (limit ${REQUEST_LIMITS.maxBytes / 1024} KB): trim the snapshot`);
  return out;
}

/**
 * A pyrun spec that runs the repo as the console does, plus a check's own fields: `spec.files` overlays repo files (a driver
 * `main.py`, a probe), `spec.entry` replaces the run's entry, `spec.args` its arguments. Everything else (stdin, output, error,
 * exit, stderr, allowWarnings) is the check's expectation or input.
 */
export function specWithRun(run, files, spec = {}) {
  return { ...spec, files: { ...files, ...(spec.files ?? {}) }, entry: spec.entry ?? run.entry, args: spec.args ?? run.args ?? [] };
}
