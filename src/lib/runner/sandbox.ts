// Sandboxed JS runner (agreed in M4): an opaque-origin iframe (sandbox="allow-scripts", no allow-same-origin)
// hosts a dedicated Worker that runs the code. The iframe cannot reach the app's IndexedDB/localStorage, its CSP
// blocks all network, and the Worker keeps runaway code off the page's thread. A fresh iframe per run; removing it
// terminates the Worker (timeout or done).
import inspectSrc from '../../../shared/runner/inspect.js?raw';
import workerSrc from './worker.js?raw';
import { locate, type ErrorSite, type Frame } from './stack';

export interface RunLine {
  level: 'log' | 'info' | 'debug' | 'warn' | 'error';
  text: string;
  /** An uncaught error: where it was thrown (innermost first), in repo files or the typed code. Not part of `output`. */
  frames?: Frame[];
}

export interface RunResult {
  lines: RunLine[];
  /** Everything printed, one line per console call, as the learner would see it. */
  output: string;
  status: 'ok' | 'error' | 'timeout' | 'truncated';
  ms: number;
}

export const DEFAULT_TIMEOUT_MS = 3000;
export const DEFAULT_MAX_LINES = 1000;

const WORKER = inspectSrc.replace(/^export /gm, '') + '\n' + workerSrc;

const CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:";

const HOST = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">
<script>
const SRC = ${JSON.stringify(WORKER).replace(/<\//g, '<\\/')};
addEventListener('message', (ev) => {
  if (ev.source !== parent || !ev.data || ev.data.type !== 'run') return;
  const w = new Worker(URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })));
  w.onmessage = (m) => parent.postMessage(m.data, '*');
  w.onerror = (e) => {
    e.preventDefault();
    parent.postMessage({ type: 'line', level: 'error', text: 'Uncaught ' + String(e.message).replace(/^Uncaught /, ''), uncaught: true }, '*');
    parent.postMessage({ type: 'done' }, '*');
  };
  w.postMessage({ code: ev.data.code, maxLines: ev.data.maxLines, modules: ev.data.modules, vendor: ev.data.vendor });
});
parent.postMessage({ type: 'ready' }, '*');
</script>`;

export interface RunOptions {
  timeoutMs?: number;
  maxLines?: number;
  /** Repo files: `code` then runs as an ES module at the repo root and can import them ('./src/cart.js'). */
  modules?: Record<string, string>;
  /** npm packages bundled for the repo (scripts/vendor-packages.mjs): imports and requires of them resolve (M9). */
  vendor?: Record<string, string>;
}

export function runCode(
  code: string,
  { timeoutMs = DEFAULT_TIMEOUT_MS, maxLines = DEFAULT_MAX_LINES, modules, vendor }: RunOptions = {},
): Promise<RunResult> {
  return new Promise((resolve) => {
    const started = performance.now();
    const lines: RunLine[] = [];
    let truncated = false;
    let failed = false;
    let startedRun = false;
    let bootTimer: ReturnType<typeof setTimeout> | undefined = setTimeout(() => end('timeout'), Math.max(timeoutMs, 5000));
    let timer: ReturnType<typeof setTimeout> | undefined;

    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
    frame.srcdoc = HOST;

    const end = (status: RunResult['status']) => {
      clearTimeout(bootTimer);
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      frame.remove(); // also terminates the Worker
      const finalStatus = truncated ? 'truncated' : status === 'ok' && failed ? 'error' : status;
      resolve({ lines, output: lines.map((l) => l.text).join('\n'), status: finalStatus, ms: Math.round(performance.now() - started) });
    };

    function onMessage(ev: MessageEvent) {
      if (ev.source !== frame.contentWindow) return;
      const m = ev.data as { type?: string; level?: RunLine['level']; text?: string; uncaught?: boolean; where?: ErrorSite } | null;
      if (!m || typeof m !== 'object') return;
      if (m.type === 'ready') {
        if (startedRun) return;
        startedRun = true;
        clearTimeout(bootTimer);
        bootTimer = undefined;
        frame.contentWindow!.postMessage({ type: 'run', code, maxLines, modules, vendor }, '*');
        timer = setTimeout(() => end('timeout'), timeoutMs);
      } else if (m.type === 'line' && lines.length < maxLines) {
        const frames = m.where ? locate(m.where) : [];
        lines.push({ level: m.level ?? 'log', text: String(m.text), ...(frames.length && { frames }) });
        if (m.uncaught) failed = true;
      } else if (m.type === 'truncated') {
        truncated = true;
        end('truncated');
      } else if (m.type === 'done') {
        end('ok');
      }
    }

    window.addEventListener('message', onMessage);
    document.body.appendChild(frame);
  });
}
