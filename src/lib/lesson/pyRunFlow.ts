// One "Run" press on a Python snippet or repo, without any UI (so it is unit-tested with the fake runner): download the runtime
// first if it is not there yet, run the program, and return what to show.
import type { PyRunRequest, PyRunResult } from '../runner/py';
import { makePyResult } from '../runner/pySupport';
import { pySnippetRequest, runnerFor, runPyRequest } from '../runner/registry';
import { viewOf, type PyView } from './pyOutput';

export interface PyFlow {
  /** Called while the runtime downloads. */
  onProgress?: (done: number, total: number) => void;
  /** Called when the runtime changes state (cold -> downloading -> ready), so the UI can re-read `status()`. */
  onState?: () => void;
}

const failure = (message: string): PyView => viewOf(makePyResult({ stderr: message, crashed: message }));

/** Download the runtime if it is not there yet. Returns an error view when that fails, else null. */
async function ensureRuntime(f: PyFlow): Promise<PyView | null> {
  const runner = runnerFor('py');
  if (runner?.status() !== 'cold') return null;
  f.onState?.();
  try {
    await runner.prepare(f.onProgress);
    return null;
  } catch (e) {
    return failure(`Python could not be downloaded: ${e instanceof Error ? e.message : String(e)}. Check your connection and try again.`);
  } finally {
    f.onState?.();
  }
}

/** One press of Run with a ready-made request (the console): the runtime first, then the run, as a view plus the raw result. */
export async function runPyRequestFlow(f: PyFlow & { request: PyRunRequest }): Promise<{ view: PyView; raw: PyRunResult | null }> {
  const bad = await ensureRuntime(f);
  if (bad) return { view: bad, raw: null };
  const raw = await runPyRequest(f.request);
  return { view: viewOf(raw), raw };
}

/** One press of "Run the snippet": `main.py` with the input box's text (undefined when the step declares no stdin). */
export async function runPySnippetFlow(f: PyFlow & { snippet: string; stdin?: string }): Promise<PyView> {
  return (await runPyRequestFlow({ ...f, request: pySnippetRequest(f.snippet, f.stdin !== undefined ? { stdin: f.stdin } : {}) })).view;
}
