// What the console can do with a repo's files (pure, unit-tested): a sample import line for the help text, whether
// the repo is CommonJS, and the npm packages / Node built-ins it uses (the console loads those a repo bundles, M9).
import { isCStd } from '../runner/cSupport';
import type { CRunRequest, CStd } from '../runner/c';
import type { PyRunRequest } from '../runner/py';
import { PY_ENTRY, validatePyRequest } from '../runner/pySupport';
import { TRACK_META, type Language, type RepoBuild, type RepoRun } from '../types';

const JS = /\.(m?js|cjs)$/;
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(['"])([^'"]+)\1/g;
const EXPORT = /\bexport\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/;

export interface ConsoleSupport {
  example: string;
  commonJs: boolean;
  packages: string[];
}

export function consoleSupport(files: Record<string, string>): ConsoleSupport {
  const js = Object.keys(files).filter((f) => JS.test(f)).sort();
  const packages = new Set<string>();
  let commonJs = false;
  for (const f of js) {
    const src = files[f];
    if (/\bmodule\.exports\b|\brequire\s*\(\s*['"]/.test(src) && !/^\s*(import|export)\s/m.test(src)) commonJs = true;
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[2];
      if (!spec.startsWith('.') && !spec.startsWith('/')) packages.add(spec.replace(/^node:/, '').split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/'));
    }
  }
  // Prefer an entry-like file that exports something, so the sample line actually runs.
  const pref = (f: string) => (/(^|\/)(index|main)\.m?js$/.test(f) ? 0 : /^src\//.test(f) ? 1 : 2) + (/(^|\/)tests?\//.test(f) ? 5 : 0);
  let example = '';
  for (const f of [...js].sort((a, b) => pref(a) - pref(b))) {
    const name = EXPORT.exec(files[f])?.[1];
    if (name && !commonJs) {
      example = `import { ${name} } from './${f}';`;
      break;
    }
  }
  if (!example && commonJs) {
    const main = js.find((f) => /(^|\/)index\.js$/.test(f) && !/tests?\//.test(f)) ?? js[0];
    if (main) example = `const lib = require('./${main.replace(/\.js$/, '')}');`;
  }
  return { example, commonJs, packages: [...packages].sort() };
}

// ---------------------------------------------------------------------------------------------------------------
// C and C++ (E6)

/** The entry files The Study opens first. */
export const JS_ENTRY = /(^|\/)(index|main)\.[jt]s$|(^|\/)App\.svelte$/;
export const C_ENTRY = /(^|\/)main\.(c|cpp|cc|cxx)$/;

const SOURCE = { c: /\.c$/i, cpp: /\.(cpp|cc|cxx)$/i } as const;
const HEADER = /\.(h|hpp|hh|ipp)$/i;
const MAIN = /\bmain\s*\(/;

export interface CConsoleSupport {
  /** Source files of the language, sorted. */
  sources: string[];
  headers: string[];
  /** Sources that define `main`. */
  mains: string[];
}

/** What the C / C++ console can do with a set of files: the sources, the headers and which source has `main`. */
export function cConsoleSupport(files: Record<string, string>, language: 'c' | 'cpp'): CConsoleSupport {
  const paths = Object.keys(files).sort();
  const sources = paths.filter((f) => SOURCE[language].test(f));
  return { sources, headers: paths.filter((f) => HEADER.test(f)), mains: sources.filter((f) => MAIN.test(files[f])) };
}

/** True for the files the console lets the learner open and edit (sources and headers, either language). */
export const isCodeFile = (f: string) => SOURCE.c.test(f) || SOURCE.cpp.test(f) || HEADER.test(f);

export interface BuildPlan {
  /** The request without stdin and args (the console adds those). */
  request: CRunRequest;
  entries: string[];
  std: CStd;
  defines: string[];
  /** Why there is nothing to build (no entry, no main), or null. */
  problem: string | null;
}

/**
 * The request "Build and run" sends: every code file of the repo (with the learner's edited copies on top, `overlay`) plus
 * the data files the build lists in `library`; the entries are `build.entries`, else every source file. `std` overrides the
 * repo's standard (the console's select). The repo's files are never changed.
 */
export function planBuild(
  repo: { language: Language; files: Record<string, string>; build?: RepoBuild },
  overlay: Record<string, string> = {},
  over: { std?: CStd } = {},
): BuildPlan {
  const language = repo.language === 'cpp' ? 'cpp' : 'c';
  const merged = { ...repo.files, ...overlay };
  const files: Record<string, string> = {};
  for (const [p, text] of Object.entries(merged)) if (isCodeFile(p) || repo.build?.library?.includes(p)) files[p] = text;
  const sup = cConsoleSupport(files, language);
  const entries = repo.build?.entries ?? sup.sources;
  const std = over.std ?? (repo.build?.std && isCStd(repo.build.std) ? repo.build.std : (TRACK_META[language].std as CStd));
  const defines = repo.build?.defines ?? [];
  let problem: string | null = null;
  if (!entries.length) problem = `This repo has no ${language === 'c' ? '.c' : '.cpp'} file to build.`;
  else if (!entries.some((e) => MAIN.test(files[e] ?? ''))) problem = 'None of the files being built defines main, so there is nothing to run.';
  return { request: { files, entries, std, ...(defines.length ? { defines } : {}) }, entries, std, defines, problem };
}

// ---------------------------------------------------------------------------------------------------------------
// Python (ENGINE-PY-2)

/** Arguments as typed in the box: whitespace separates them, single or double quotes keep spaces inside one (no escapes). */
export function splitArgs(text: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  for (const m of text.matchAll(re)) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

/** The inverse of `splitArgs` for showing a repo's `run.args` in the box. */
export const joinArgs = (args: readonly string[]) => args.map((a) => (/[\s"']/.test(a) || a === '' ? (a.includes('"') ? `'${a}'` : `"${a}"`) : a)).join(' ');

export interface PyRunPlan {
  /** Every file of the repo with the learner's edited copies on top, the entry, and the arguments. */
  request: PyRunRequest;
  entry: string;
  /** Why there is nothing to run (no entry, too many files...), or null. */
  problem: string | null;
}

/**
 * The request "Run" sends: every file of the repo (the learner's edited copies, `overlay`, on top), run from `repo.run.entry`
 * (else `main.py`) with the arguments typed in the box (else `repo.run.args`). The repo's own files are never changed. In a
 * lesson there is no repo: `files` is the snippet as `main.py`.
 */
export function planPyRun(
  repo: { files: Record<string, string>; run?: RepoRun },
  overlay: Record<string, string> = {},
  over: { args?: string[] } = {},
): PyRunPlan {
  const files = { ...repo.files, ...overlay };
  const entry = repo.run?.entry ?? PY_ENTRY;
  const args = over.args ?? repo.run?.args ?? [];
  const request: PyRunRequest = { files, entry, ...(args.length ? { args } : {}) };
  return { request, entry, problem: validatePyRequest(request) };
}
