// Which runner handles which language. JavaScript, Svelte and SQL keep their own dispatch (runCode, the Svelte
// compiler, PGlite); this registry is the one place a native language (C, C++) is turned into a `CRunner`. Pages ask it
// "can this language run here?" and "run this snippet", and never name a runner themselves.
import { isLanguage, isNative, TRACK_META, type Language } from '../types';
import { getCRunner, type CRunner, type CRunRequest, type CRunResult } from './c';
import { adaptResult, isCStd, langOfStd, LIMITS, makeResult, stdFor, toRunResult, validateRequest, withTimeout } from './cSupport';
import { unavailableResult } from './cStub';
import type { RunResult } from './sandbox';

/** Native language -> runner factory (looked up per call, so tests and E11 can swap the runner behind it). */
const RUNNERS: Partial<Record<Language, () => CRunner>> = { c: getCRunner, cpp: getCRunner };

/** The runner for a language, or null for the languages with their own dispatch (js, svelte, sql). */
export const runnerFor = (lang: Language): CRunner | null => RUNNERS[lang]?.() ?? null;

/** True when a snippet of this language can be compiled and run in this build right now. */
export const canRun = (lang: Language) => {
  const r = runnerFor(lang);
  return r !== null && r.status() !== 'unavailable';
};

/** `lang` as a Language if it is a native one (ConsolePanel's `language` prop is a plain string). */
export const nativeLanguage = (s: string | undefined): Language | null => isLanguage(s) && isNative(s) ? s : null;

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
  const runner = runnerFor(lang);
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
