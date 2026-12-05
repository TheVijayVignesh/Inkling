// How a Rust repo (Stage 2/3 repo or boss snapshot) runs: the `runs` block of its source, shared by build-stages.mjs,
// build-bosses.mjs and the tests. Every repo is a Cargo project (a Cargo.toml at its root) built offline: no registry, so it may
// depend only on crates inside its own files (path dependencies). Rust does not run in the browser: each run is made at build time
// with the pinned toolchain (rustrun.mjs) and published as `repo.recorded`, which the Study's console shows.
//
//   runs: [{ mode?: 'run' | 'test', args?, stdin?, bin?, example?, profile?: 'debug' | 'release', exit?, output?, allowWarnings? }]
//
// The first run is the repo's "main" run (default: { mode: 'run' }) and every check spec starts from it. `exit` (default 0) and
// `output` are what that run must give; warnings fail a run unless allowWarnings. A check spec is a rustrun spec overlaid on the
// repo: `files` overlays or adds files (a probe binary in `src/bin/probe.rs`, an `examples/driver.rs`, a changed test), `append` adds text to the end of a file (a probe test module after a patched `src/main.rs`), the other
// fields (mode, args, stdin, bin, example, profile) replace the run's.
import { isRust } from './tracks.mjs';
import { toolchain } from './rustrun.mjs';

/** The console's request caps of the other tracks, kept for Rust so snapshots stay readable in the Study. */
export const REQUEST_LIMITS = { maxFiles: 48, maxBytes: 384 * 1024 };
export const isCodeFile = (p) => /\.rs$/.test(p);
const RUN_KEYS = ['mode', 'args', 'stdin', 'bin', 'example', 'profile', 'exit', 'output', 'allowWarnings', 'stderr', 'panic'];

/** Dependencies of a Cargo.toml that are not `path = …` dependencies (in [dependencies], [dev-dependencies], [build-dependencies], target tables). */
export function registryDeps(toml) {
  const out = [];
  let section = '';
  let table = null; // [dependencies.name]
  let tablePath = false;
  const close = () => {
    if (table && !tablePath) out.push(table);
    table = null;
  };
  for (const raw of toml.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const h = /^\[([^\]]+)\]$/.exec(line);
    if (h) {
      close();
      section = h[1].trim();
      const t = /(?:^|\.)(?:dev-|build-)?dependencies\.([\w-]+)$/.exec(section);
      if (t) ((table = t[1]), (tablePath = false));
      continue;
    }
    if (table) {
      if (/^path\s*=/.test(line)) tablePath = true;
      continue;
    }
    if (!/(?:^|\.)(?:dev-|build-)?dependencies$/.test(section)) continue;
    const m = /^([\w-]+)\s*=\s*(.*)$/.exec(line);
    if (m && !/\bpath\s*=/.test(m[2]) && !/\bworkspace\s*=\s*true/.test(m[2])) out.push(m[1]);
  }
  close();
  return out;
}

/** The runs of a source, defaulted. */
export const runsOf = (runs) => (Array.isArray(runs) && runs.length ? runs : [{ mode: 'run' }]);

/** Problems with a repo's `runs` block against its files ([] when fine). */
export function runsProblems(track, runs, files) {
  const out = [];
  if (!isRust(track)) return ['only rust repos have a runs block'];
  if (typeof files['Cargo.toml'] !== 'string') out.push('a Rust repo is a Cargo project: Cargo.toml at the root of files/');
  else for (const d of registryDeps(files['Cargo.toml'])) out.push(`Cargo.toml depends on the registry crate ${d}: builds are offline, so only path dependencies inside the repo work (vendor it under the repo, or drop it)`);
  if (runs !== undefined && !(Array.isArray(runs) && runs.length)) return [...out, 'runs: a non-empty array of { mode?, args?, stdin?, bin?, example?, profile?, exit?, output? }'];
  for (const [i, r] of runsOf(runs).entries()) {
    for (const k of Object.keys(r)) if (!RUN_KEYS.includes(k)) out.push(`runs[${i}].${k}: unknown field`);
    if (r.mode !== undefined && !['run', 'test'].includes(r.mode)) out.push(`runs[${i}].mode: run | test`);
    if (r.args !== undefined && !(Array.isArray(r.args) && r.args.every((a) => typeof a === 'string'))) out.push(`runs[${i}].args: string[]`);
    if (r.example !== undefined && typeof files[`examples/${r.example}.rs`] !== 'string') out.push(`runs[${i}].example: no examples/${r.example}.rs`);
  }
  if (Object.keys(files).length > REQUEST_LIMITS.maxFiles) out.push(`${Object.keys(files).length} files (limit ${REQUEST_LIMITS.maxFiles}): trim the snapshot`);
  const bytes = Object.values(files).reduce((n, t) => n + Buffer.byteLength(t), 0);
  if (bytes > REQUEST_LIMITS.maxBytes) out.push(`${Math.round(bytes / 1024)} KB (limit ${REQUEST_LIMITS.maxBytes / 1024} KB): trim the snapshot`);
  return out;
}

/** A rustrun spec for one run of the repo plus a check's own fields (see the header). */
export function specWithRuns(run, files, spec = {}) {
  const { files: extra, append, ...rest } = spec;
  const base = Object.fromEntries(Object.entries(run ?? {}).filter(([k]) => ['mode', 'args', 'stdin', 'bin', 'example', 'profile'].includes(k)));
  const merged = { ...files, ...(extra ?? {}) };
  // `append: { 'src/main.rs': text }` adds text to the end of a file AS IT IS in this variant of the repo (so a probe test module
  // follows a patched file; an overlay in `files` would replace the patch).
  for (const [f, add] of Object.entries(append ?? {})) merged[f] = `${(merged[f] ?? '').replace(/\n*$/, '\n')}\n${add}`;
  return { ...base, ...rest, files: merged };
}

/** The expectation of one declared run: exit (default 0), output, allowWarnings, stderr, panic. */
export const expectOf = (run) => ({ exit: run.exit ?? (run.panic !== undefined ? 101 : 0), ...Object.fromEntries(Object.entries(run).filter(([k]) => ['output', 'allowWarnings', 'stderr', 'panic'].includes(k))) });

/** The command a learner would type for a run: `cargo test`, `cargo run --release -- --limit 3`, `cargo run --example driver`. */
export function commandOf(run) {
  const parts = ['cargo', run.mode === 'test' ? 'test' : 'run'];
  if (run.profile === 'release') parts.push('--release');
  if (run.bin) parts.push('--bin', run.bin);
  if (run.example && run.mode !== 'test') parts.push('--example', run.example);
  if (run.args?.length) parts.push('--', ...run.args);
  return parts.join(' ');
}

/** What the console shows for a run (`RecordedRun` in src/lib/types.ts), from a rustrun result. */
export function recordedOf(run, r) {
  const cut = (s) => (s.length > 16000 ? s.slice(0, 16000) + '\n[… cut: the recorded output is longer than 16,000 characters]\n' : s);
  const diag = [...(r.compileErrors ?? []), ...(r.warnings ?? [])].filter((d) => d.file).map((d) => ({ file: d.file, line: d.line, col: d.col, severity: d.severity, message: d.message, ...(d.code ? { code: d.code } : {}) }));
  return {
    command: commandOf(run),
    toolchain: toolchain.label,
    exit: r.exitCode ?? null,
    ...(run.stdin ? { stdin: run.stdin } : {}),
    ...(r.stdout ? { stdout: cut(r.stdout) } : {}),
    ...(r.stderr ? { stderr: cut(r.stderr) } : {}),
    ...(r.diagnosticsText ? { compiler: cut(r.diagnosticsText) } : {}),
    ...(diag.length ? { diagnostics: diag } : {}),
  };
}
