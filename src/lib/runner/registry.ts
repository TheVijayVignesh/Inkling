// Which runner handles which language. JavaScript, Svelte and SQL keep their own dispatch (runCode, the Svelte
// compiler, PGlite); this registry is the one place a language with a downloadable runtime is turned into a runner: C and C++
// into a `CRunner`, Python into a `PyRunner`. Pages ask it "can this language run here?", "what state is its runtime in?" and
// "run this snippet", and never name a runner themselves.
import { hasRuntime, isLanguage, isNative, isPython, TRACK_META, type Language } from '../types';
import { getPyRunner, type PyRunRequest, type PyRunResult } from './py';
import { adaptPyResult, PY_LIMITS, refusedResult, toRunResult as pyToRunResult, validatePyRequest } from './pySupport';
import { unavailablePyResult } from './pyStub';
import { getCRunner, type CRunner, type CRunRequest, type CRunResult } from './c';
import { adaptResult, isCStd, langOfStd, LIMITS, makeResult, stdFor, toRunResult, validateRequest, withTimeout } from './cSupport';
import { unavailableResult } from './cStub';
import type { RunResult } from './sandbox';

/** Native language -> runner factory (looked up per call, so tests and E11 can swap the runner behind it). */
const RUNNERS: Partial<Record<Language, () => CRunner>> = { c: getCRunner, cpp: getCRunner };

/** What every runtime-backed language offers the UI: its state, and the one-time download. */
export type Runtime = Pick<CRunner, 'status' | 'prepare' | 'dispose'>;

/** The runtime of a language that downloads one (c, cpp, py), or null for the languages with their own dispatch (js, svelte, sql). */
export const runnerFor = (lang: Language): Runtime | null => (isPython(lang) ? getPyRunner() : (RUNNERS[lang]?.() ?? null));

/** True when a snippet of this language can be compiled and run in this build right now. */
export const canRun = (lang: Language) => {
  const r = runnerFor(lang);
  return r !== null && r.status() !== 'unavailable';
};

/** `lang` as a Language if it is a native one (ConsolePanel's `language` prop is a plain string). */
export const nativeLanguage = (s: string | undefined): Language | null => isLanguage(s) && isNative(s) ? s : null;
/** `lang` as a Language if it is Python. */
export const pythonLanguage = (s: string | undefined): Language | null => (isLanguage(s) && isPython(s) ? s : null);

/** The request for one snippet: a single `main.c` / `main.cpp`, the track's standard unless a `// std=` comment says otherwise. */
export function snippetRequest(lang: Language, code: string, over: Partial<CRunRequest> = {}): CRunRequest {
  return { files: { [TRACK_META[lang].entry]: code }, std: stdFor(lang, code), ...over };
}

const failed = (message: string): CRunResult =>
  makeResult({ compileErrors: [{ file: '', line: 0, col: 0, severity: 'error', message }] });

/**
 * Validate, run through the language's runner under an overall deadline, and make the result safe to show. Never rejects:
 * a runner that throws or hangs becomes an error result. An unavailable runner returns `unavailable: true`.
 */
export async function runRequest(lang: Language, req: CRunRequest): Promise<CRunResult> {
  const runner = RUNNERS[lang]?.();
  if (!runner) return failed(`There is no runner for ${TRACK_META[lang].name}.`);
  if (runner.status() === 'unavailable') return unavailableResult();
  const problem = validateRequest(req) ?? (isCStd(req.std) && langOfStd(req.std) !== lang ? `-std=${req.std} is not a ${TRACK_META[lang].name} standard.` : null);
  if (problem) return failed(problem);
  const deadline = (req.compileTimeoutMs ?? LIMITS.compileTimeoutMs) + (req.timeoutMs ?? LIMITS.timeoutMs) + 2000;
  try {
    const done = await withTimeout(runner.compileAndRun(req), deadline, () => runner.dispose());
    return done.timedOut ? makeResult({ timedOut: true, stderr: 'The run took too long and was stopped.' }) : adaptResult(done.value);
  } catch (e) {
    return makeResult({ stderr: `The C tools failed: ${e instanceof Error ? e.message : String(e)}`, exitCode: null });
  }
}

/** Run one snippet; `result` is in the shape the lesson UIs already render (`output` = stdout, for predict-output grading). */
export async function runNative(lang: Language, code: string, over: Partial<CRunRequest> = {}): Promise<{ raw: CRunResult; result: RunResult }> {
  const raw = await runRequest(lang, snippetRequest(lang, code, over));
  return { raw, result: toRunResult(raw) };
}

// ---------------------------------------------------------------------------------------------------------------
// Python

/** The request for one snippet: a single `main.py`. */
export function pySnippetRequest(code: string, over: Partial<PyRunRequest> = {}): PyRunRequest {
  return { files: { [TRACK_META.py.entry]: code }, ...over };
}

/**
 * Validate, run through the Python runner under an overall deadline, and make the result safe to show. Never rejects: a runner
 * that throws or hangs becomes an error result. An unavailable runner returns `unavailable: true`.
 */
export async function runPyRequest(req: PyRunRequest): Promise<PyRunResult> {
  const runner = getPyRunner();
  if (runner.status() === 'unavailable') return unavailablePyResult();
  const problem = validatePyRequest(req);
  if (problem) return refusedResult(problem);
  // The run limit starts once the interpreter is up; the overall deadline also covers loading it (and a reload after a timeout).
  const deadline = (req.timeoutMs ?? PY_LIMITS.timeoutMs) + (runner.status() === 'ready' ? 30_000 : 300_000);
  try {
    const done = await withTimeout(runner.run(req), deadline, () => runner.dispose());
    return done.timedOut ? makePyTimeout() : adaptPyResult(done.value);
  } catch (e) {
    return adaptPyResult({ stdout: '', stderr: `Python failed: ${e instanceof Error ? e.message : String(e)}`, exitCode: null, timedOut: false, crashed: e instanceof Error ? e.message : String(e), ms: { load: 0, run: 0 } });
  }
}
const makePyTimeout = (): PyRunResult => ({ stdout: '', stderr: 'The run took too long and was stopped.', exitCode: null, timedOut: true, ms: { load: 0, run: 0 } });

/** Run one snippet; `result` is in the shape the lesson UIs already render (`output` = stdout, for predict-output grading). */
export async function runPython(code: string, over: Partial<PyRunRequest> = {}): Promise<{ raw: PyRunResult; result: RunResult }> {
  const raw = await runPyRequest(pySnippetRequest(code, over));
  return { raw, result: pyToRunResult(raw) };
}

/** True when the language downloads a runtime (the real meaning of "may be absent"): c, cpp and py. */
export const hasRuntimeLanguage = (lang: Language) => hasRuntime(lang);
