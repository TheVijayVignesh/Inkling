// One "Run" press on a C or C++ snippet, without any UI (so it is unit-tested with the fake runner): download the
// toolchain first if it is not there yet, run the snippet (or its listed files), and return what to show.
import type { CRunRequest, CRunResult } from '../runner/c';
import { runnerFor, runNative, runRequest } from '../runner/registry';
import { stdFor, makeResult } from '../runner/cSupport';
import type { Language } from '../types';
import { viewOf, type NativeView } from './cOutput';
import { nativeListing } from './snippet';

export interface RunFlow {
  language: Language;
  snippet: string;
  /** The input box's text; undefined when the step declares no stdin. */
  stdin?: string;
  /** Called while the toolchain downloads. */
  onProgress?: (done: number, total: number) => void;
  /** Called when the toolchain changes state (cold -> downloading -> ready), so the UI can re-read `status()`. */
  onState?: () => void;
}

const failure = (message: string): NativeView =>
  viewOf(makeResult({ compileErrors: [{ file: '', line: 0, col: 0, severity: 'error', message }] }));

/** Download the toolchain if it is not there yet. Returns an error view when that fails, else null. */
async function ensureTools(f: Pick<RunFlow, 'language' | 'onProgress' | 'onState'>): Promise<NativeView | null> {
  const runner = runnerFor(f.language);
  if (runner?.status() !== 'cold') return null;
  f.onState?.();
  try {
    await runner.prepare(f.onProgress);
    return null;
  } catch (e) {
    return failure(`The C tools could not be downloaded: ${e instanceof Error ? e.message : String(e)}. Check your connection and try again.`);
  } finally {
    f.onState?.();
  }
}

/** One press of "Build and run" with a ready-made request (the console): tools first, then the run, as a view plus the raw result. */
export async function runRequestFlow(f: Pick<RunFlow, 'language' | 'onProgress' | 'onState'> & { request: CRunRequest }): Promise<{ view: NativeView; raw: CRunResult | null }> {
  const bad = await ensureTools(f);
  if (bad) return { view: bad, raw: null };
  const raw = await runRequest(f.language, f.request);
  return { view: viewOf(raw), raw };
}

export async function runSnippetFlow(f: RunFlow): Promise<NativeView> {
  const bad = await ensureTools(f);
  if (bad) return bad;
  const listing = nativeListing(f.snippet);
  const over = {
    ...(f.stdin !== undefined ? { stdin: f.stdin } : {}),
    ...(listing ? { files: listing.files, std: stdFor(f.language, f.snippet) } : {}),
  };
  const { raw } = await runNative(f.language, listing ? '' : f.snippet, over);
  return viewOf(raw, { offsets: listing?.offsets });
}
