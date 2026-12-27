<script lang="ts">
  // C and C++ console (E6). "Build and run" compiles the repo the way its `build` metadata says (entries, standard, macros)
  // and runs it with the stdin and arguments typed here, showing warnings, compile errors (each one jumps to its line in
  // the editor), stdout, stderr and the exit code. The learner can edit a copy of any source or header: edits live in this
  // panel only and never change the repo. In a lesson there is no repo: the snippet is the one file, `main.c` / `main.cpp`.
  import { runtimeStored } from '../runner/runtimeStored.svelte';
  import { onDestroy } from 'svelte';
  import type { Language, Repo } from '../types';
  import { TRACK_META } from '../types';
  import { C_STDS, CPP_STDS } from '../runner/cSupport';
  import type { CStd } from '../runner/c';
  import { runnerFor } from '../runner/registry';
  import { runRequestFlow } from '../lesson/nativeRunFlow';
  import { toolsNote, type NativeView } from '../lesson/cOutput';
  import CRunOutput from '../lesson/CRunOutput.svelte';
  import { InkButton } from '../ui';
  import { modEnter } from './keys';
  import { cConsoleSupport, isCodeFile, planBuild } from './consoleSupport';

  let {
    language,
    files,
    repo,
    snippet,
    onopen,
  }: {
    language: Language;
    files?: Record<string, string>;
    repo?: Repo;
    snippet?: string;
    /** The Study: show this file and line in the editor. */
    onopen?: (file: string, line: number) => void;
  } = $props();

  const lang = $derived<'c' | 'cpp'>(language === 'cpp' ? 'cpp' : 'c');
  const entryName = $derived(TRACK_META[lang].entry);
  /** The files this console builds: the repo's, or the lesson snippet as the one entry file. */
  const base = $derived<Record<string, string>>(files ?? { [entryName]: snippet ?? '' });
  const build = $derived(repo?.build);
  const codeFiles = $derived(Object.keys(base).filter(isCodeFile).sort());
  const stds = $derived<readonly CStd[]>(lang === 'c' ? C_STDS : CPP_STDS);

  let overlay = $state<Record<string, string>>({});
  let open = $state('');
  let stdinText = $state('');
  let argsText = $state('');
  let stdPick = $state<CStd | ''>('');
  let busy = $state(false);
  let epoch = $state(0);
  let progress = $state<{ done: number; total: number } | null>(null);
  let view = $state<NativeView | null>(null);
  let ranFor = $state('');

  const current = $derived(open && codeFiles.includes(open) ? open : (build?.entries[0] ?? cConsoleSupport(base, lang).mains[0] ?? codeFiles[0] ?? ''));
  const text = $derived(overlay[current] ?? base[current] ?? '');
  const edited = $derived(Object.keys(overlay).filter((f) => overlay[f] !== base[f]));
  const plan = $derived(planBuild({ language: lang, files: base, build }, overlay, stdPick ? { std: stdPick } : {}));
  const status = $derived.by(() => {
    void epoch;
    return runnerFor(lang)?.status() ?? 'unavailable';
  });
  const stored = $derived(runtimeStored.has('clang'));
  const note = $derived(toolsNote(status, stored));
  const pct = $derived(progress && progress.total ? Math.round((100 * progress.done) / progress.total) : null);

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
    ranFor = plan.entries.join(', ');
    try {
      const args = argsText.trim() ? argsText.trim().split(/\s+/) : undefined;
      const { view: v } = await runRequestFlow({
        language: lang,
        request: { ...plan.request, ...(stdinText ? { stdin: stdinText } : {}), ...(args ? { args } : {}) },
        onProgress: (done, total) => (progress = { done, total }),
        onState: () => {
          progress = runnerFor(lang)?.status() === 'ready' ? null : (progress ?? { done: 0, total: 0 });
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

<div class="console c-console" data-testid="c-console">
  <div class="layout">
    <details class="help">
      <summary>How to use the console</summary>
      <ul>
        <li>
          <strong>Build and run</strong> (<kbd>{modEnter}</kbd>) compiles {#if build}<code>{build.entries.join(', ')}</code>{:else if files}every {lang === 'c' ? '.c' : '.cpp'} file{:else}your code{/if}
          as <code>{plan.std}</code>{#if plan.defines.length}, with <code>{plan.defines.map((d) => `-D${d}`).join(' ')}</code>{/if}, then runs it.
          Warnings are shown and never stop a run.
        </li>
        <li>You can edit a copy of any file here to test an idea. Your copy stays in this panel; the repo is not changed.</li>
        <li>Click a compiler message to jump to its line{onopen ? ' in the editor' : ''}. In the code box, Tab types spaces; press Escape, then Tab, to leave the box.</li>
        <li>Runs are sandboxed: no network, 5 seconds, 64 MB. Each run starts fresh.</li>
      </ul>
    </details>
    <div class="opts">
      {#if codeFiles.length > 1}
        <div class="row">
          <label for="c-file">File</label>
          <select id="c-file" value={current} onchange={(e) => (open = e.currentTarget.value)} data-testid="c-file">
            {#each codeFiles as f (f)}<option value={f}>{f}{edited.includes(f) ? ' (edited)' : ''}</option>{/each}
          </select>
        </div>
      {/if}
      <div class="row">
        <label for="c-std">Standard</label>
        <select id="c-std" bind:value={stdPick} data-testid="c-std">
          <option value="">{build?.std ?? TRACK_META[lang].std} (this {repo ? 'repo' : 'track'})</option>
          {#each stds as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </div>
      <div class="row">
        <label for="c-args">Arguments</label>
        <input id="c-args" bind:value={argsText} spellcheck="false" autocomplete="off" placeholder="argv[1] argv[2]" data-testid="c-args" />
      </div>
    </div>
    <label class="visually-hidden" for="c-code">{current || 'Code'}</label>
    <textarea id="c-code" class="code" rows="7" value={text} oninput={(e) => edit(e.currentTarget.value)} {onkeydown} spellcheck="false" autocapitalize="off" data-testid="c-code"></textarea>
    <div class="row stdin">
      <label for="c-stdin">Input (stdin)</label>
      <textarea id="c-stdin" rows="1" bind:value={stdinText} spellcheck="false" data-testid="c-stdin"></textarea>
    </div>
    <div class="row actions">
      <InkButton size="sm" variant="primary" onclick={go} disabled={busy || !!plan.problem || status === 'unavailable'} data-testid="c-build">
        {busy ? (status === 'downloading' ? (stored ? 'Starting…' : 'Downloading…') : 'Running…') : status === 'cold' && !stored ? 'Download the C tools and run' : 'Build and run'}
      </InkButton>
      <InkButton size="sm" onclick={reset} disabled={!edited.length}>Reset my copy</InkButton>
    </div>
    <div class="result" aria-live="polite" bind:this={resultEl}>
      {#if plan.problem}<p class="limits" data-testid="c-problem">{plan.problem}</p>{/if}
      {#if note}<p class="limits" data-testid="native-console-note">{note}</p>{/if}
      {#if progress}<p class="limits" role="status" data-testid="native-progress">Downloading the C tools{pct !== null ? `: ${pct}%` : '…'}</p>{/if}
      {#if view}
        <p class="ran">Built {ranFor}</p>
        <CRunOutput {view} online={onopen ? (l, d) => onopen(d.file || current, l) : undefined} />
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
    max-width: 150px;
  }
  .opts input {
    width: 110px;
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
