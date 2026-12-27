<script lang="ts">
  // Python console (ENGINE-PY-2). "Run" executes the repo's `run.entry` with the arguments typed here (they start with
  // `run.args`) and the stdin typed here, over an in-memory copy of ALL the repo's files, and shows stdout, stderr (a traceback
  // whose `File "pkg/mod.py", line n` lines jump to that file and line in the editor), the exit code and the timing. The learner
  // can edit a copy of any file: edits live in this panel only and never change the repo. In a lesson there is no repo: the
  // snippet is the one file, `main.py`.
  import { runtimeStored } from '../runner/runtimeStored.svelte';
  import { onDestroy } from 'svelte';
  import type { Repo } from '../types';
  import { runnerFor } from '../runner/registry';
  import { runPyRequestFlow } from '../lesson/pyRunFlow';
  import { runtimeNote, type PyView } from '../lesson/pyOutput';
  import PyRunOutput from '../lesson/PyRunOutput.svelte';
  import { InkButton } from '../ui';
  import { modEnter } from './keys';
  import { joinArgs, planPyRun, splitArgs } from './consoleSupport';
  import { PY_ENTRY } from '../runner/pySupport';

  let {
    files,
    repo,
    snippet,
    onopen,
  }: {
    files?: Record<string, string>;
    repo?: Repo;
    snippet?: string;
    /** The Study: show this file and line in the editor (traceback frames jump there). */
    onopen?: (file: string, line: number) => void;
  } = $props();

  /** The files this console runs: the repo's, or the lesson snippet as the one file, `main.py`. */
  const base = $derived<Record<string, string>>(files ?? { [PY_ENTRY]: snippet ?? '' });
  const names = $derived(Object.keys(base).sort());

  let overlay = $state<Record<string, string>>({});
  let open = $state('');
  let stdinText = $state('');
  // The box starts with the repo's own arguments; one console is made per repo (the Study re-creates it), so reading once is intended.
  // svelte-ignore state_referenced_locally
  let argsText = $state(joinArgs(repo?.run?.args ?? []));
  let busy = $state(false);
  let epoch = $state(0);
  let progress = $state<{ done: number; total: number } | null>(null);
  let view = $state<PyView | null>(null);
  let ranFor = $state('');

  const plan = $derived(planPyRun({ files: base, run: repo?.run }, overlay, { args: splitArgs(argsText) }));
  const current = $derived(open && names.includes(open) ? open : (names.includes(plan.entry) ? plan.entry : (names[0] ?? '')));
  const text = $derived(overlay[current] ?? base[current] ?? '');
  const edited = $derived(Object.keys(overlay).filter((f) => overlay[f] !== base[f]));
  const status = $derived.by(() => {
    void epoch;
    return runnerFor('py')?.status() ?? 'unavailable';
  });
  const stored = $derived(runtimeStored.has('python'));
  const note = $derived(runtimeNote(status, stored));
  const pct = $derived(progress && progress.total ? Math.min(100, Math.round((100 * progress.done) / progress.total)) : null);

  // A new result is shown from its top, even when the panel is short (scrolling the panel too if it must).
  let resultEl = $state<HTMLDivElement>();
  $effect(() => {
    if (!view || !resultEl) return;
    resultEl.scrollTop = 0;
    resultEl.scrollIntoView({ block: 'nearest' });
  });

  let mounted = true;
  onDestroy(() => (mounted = false));

  async function go() {
    if (busy || plan.problem || status === 'unavailable') return;
    busy = true;
    ranFor = plan.entry;
    try {
      const { view: v } = await runPyRequestFlow({
        request: { ...plan.request, ...(stdinText ? { stdin: stdinText } : {}) },
        onProgress: (done, total) => (progress = { done, total }),
        onState: () => {
          progress = runnerFor('py')?.status() === 'ready' ? null : (progress ?? { done: 0, total: 0 });
          epoch++;
        },
      });
      if (mounted) view = v;
    } finally {
      progress = null;
      busy = false;
    }
  }

  function edit(value: string) {
    overlay = { ...overlay, [current]: value };
  }
  function reset() {
    overlay = {};
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      go();
    } else if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Tab types four spaces in the code box; Escape first to move on with Tab (keyboard users are never trapped).
      e.preventDefault();
      const t = e.currentTarget as HTMLTextAreaElement;
      const [a, b] = [t.selectionStart, t.selectionEnd];
      edit(text.slice(0, a) + '    ' + text.slice(b));
      queueMicrotask(() => t.setSelectionRange(a + 4, a + 4));
    }
  }
</script>

<div class="console py-console" data-testid="py-console">
  <div class="layout">
    <details class="help">
      <summary>How to use the console</summary>
      <ul>
        <li>
          <strong>Run</strong> (<kbd>{modEnter}</kbd>) runs <code>{plan.entry}</code> as the program, the way <code>python {plan.entry}</code> would, with every file of {repo ? 'the repo' : 'the snippet'} next to it. Its output, errors and exit code are shown.
        </li>
        <li>You can edit a copy of any file here to test an idea. Your copy stays in this panel; the repo is not changed.</li>
        <li>In a traceback, click a <code>File "…", line n</code> line to jump to it{onopen ? ' in the editor' : ''}. In the code box, Tab types spaces; press Escape, then Tab, to leave the box.</li>
        <li>Runs are sandboxed: no network, no threads or subprocesses, 5 seconds. Each run starts a fresh Python.</li>
      </ul>
    </details>
    <div class="opts">
      {#if names.length > 1}
        <div class="row">
          <label for="py-file">File</label>
          <select id="py-file" value={current} onchange={(e) => (open = e.currentTarget.value)} data-testid="pyc-file">
            {#each names as f (f)}<option value={f}>{f}{f === plan.entry ? ' (runs)' : ''}{edited.includes(f) ? ' (edited)' : ''}</option>{/each}
          </select>
        </div>
      {/if}
      <div class="row">
        <label for="py-args">Arguments</label>
        <input id="py-args" bind:value={argsText} spellcheck="false" autocomplete="off" placeholder="sys.argv[1:]" data-testid="pyc-args" />
      </div>
    </div>
    <label class="visually-hidden" for="py-code">{current || 'Code'}</label>
    <textarea id="py-code" class="code" rows="7" value={text} oninput={(e) => edit(e.currentTarget.value)} {onkeydown} spellcheck="false" autocapitalize="off" data-testid="pyc-code"></textarea>
    <div class="row stdin">
      <label for="py-stdin-box">Input (stdin)</label>
      <textarea id="py-stdin-box" rows="1" bind:value={stdinText} spellcheck="false" data-testid="pyc-stdin"></textarea>
    </div>
    <div class="row actions">
      <InkButton size="sm" variant="primary" onclick={go} disabled={busy || !!plan.problem || status === 'unavailable'} data-testid="pyc-run">
        {busy ? (status === 'downloading' ? (stored ? 'Starting…' : 'Downloading…') : 'Running…') : status === 'cold' && !stored ? 'Download Python and run' : 'Run'}
      </InkButton>
      <InkButton size="sm" onclick={reset} disabled={!edited.length}>Reset my copy</InkButton>
    </div>
    <div class="result" aria-live="polite" bind:this={resultEl}>
      {#if plan.problem}<p class="limits" data-testid="pyc-problem">{plan.problem}</p>{/if}
      {#if note}<p class="limits" data-testid="py-console-note">{note}</p>{/if}
      {#if progress}<p class="limits" role="status" data-testid="py-progress">Downloading Python{pct !== null ? `: ${pct}%` : '…'}</p>{/if}
      {#if view}
        <p class="ran">Ran {ranFor}</p>
        <PyRunOutput {view} online={onopen ? (file, l) => onopen(file, l) : undefined} />
      {/if}
    </div>
  </div>
</div>

<style>
  /* Wide panel: the code on the left, the help and the result on the right, so the result is on screen the moment it
     arrives. Narrow panel (a phone, a lesson column): one column, and the panel scrolls to the new result. */
  .console {
    height: 100%;
    min-height: 0;
    overflow: auto;
    container-type: inline-size;
  }
  .layout {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 100%;
  }
  .opts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    align-items: center;
  }
  .result {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .code {
    min-height: 72px;
  }
  @container (min-width: 580px) {
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: auto auto minmax(72px, 1fr) auto auto;
      grid-template-areas:
        'opts opts'
        'code help'
        'code result'
        'stdin result'
        'actions result';
      gap: 6px 10px;
      height: 100%;
      min-height: 0;
    }
    .opts {
      grid-area: opts;
    }
    .help {
      grid-area: help;
      align-self: start;
      min-width: 0;
    }
    .help ul {
      max-height: 9em;
      overflow: auto;
    }
    .code {
      grid-area: code;
      resize: none;
    }
    .stdin {
      grid-area: stdin;
    }
    .actions {
      grid-area: actions;
    }
    .result {
      grid-area: result;
      min-height: 0;
      overflow: auto;
    }
  }
  .help {
    font-size: 14px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    padding: 4px 10px;
    background: var(--panel);
  }
  .help summary {
    cursor: pointer;
    font-weight: 700;
  }
  .help ul {
    margin: 6px 0 4px;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .help code {
    font-family: var(--font-code);
    font-weight: 400;
  }
  .row {
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
    font-size: 14px;
  }
  .stdin {
    flex-wrap: nowrap;
  }
  .stdin label {
    flex: none;
  }
  .stdin textarea {
    flex: 1;
    min-width: 0;
    max-height: 120px;
    resize: vertical;
  }
  .opts select {
    max-width: 180px;
  }
  .opts input {
    width: 150px;
  }
  select,
  input {
    font: inherit;
    font-size: 14px;
    padding: 3px 6px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--panel);
    color: var(--ink);
  }
  textarea {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    resize: vertical;
    color: var(--code-text);
    background: var(--code-background);
    tab-size: 4;
  }
  .limits {
    margin: 0;
    font-size: 14px;
    border-left: 4px solid var(--info);
    padding: 4px 10px;
  }
  .ran {
    margin: 0 0 4px;
    font-size: 13px;
    color: var(--muted);
  }
</style>
