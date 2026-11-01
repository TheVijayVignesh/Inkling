<script lang="ts">
  // React console (React track): write a component (JSX or TSX) and press Run; it is transformed in the page and rendered,
  // live and clickable, in a sandboxed preview (src/lib/runner/react.ts), on React's development build so React's own
  // warnings show. A default-exported component is rendered with createRoot; a module without one runs as a script. In The
  // Study it sits at the repo root, so it can import the repo's components ('./src/App.jsx'); in a lesson it starts from the
  // snippet. Console output, React warnings and uncaught errors appear under the preview. Each run starts fresh.
  import { onDestroy } from 'svelte';
  import type { Repo } from '../types';
  import type { RunLine } from '../runner/sandbox';
  import { compileReactApp, mountReactApp, reactRuntime, ReactCompileError, REACT_WATCHDOG_MS, type ReactMountHandle } from '../runner/react';
  import { loadVendor } from '../runner/vendor';
  import ErrorFrames from '../lesson/ErrorFrames.svelte';
  import { InkButton } from '../ui';
  import { modEnter } from './keys';

  let {
    files,
    repo,
    snippet,
    onopen,
  }: {
    files?: Record<string, string>;
    repo?: Repo;
    snippet?: string;
    /** The Study: show a repo file and line in the editor (where an error was thrown). */
    onopen?: (file: string, line: number) => void;
  } = $props();

  const components = $derived(Object.keys(files ?? {}).filter((f) => /\.(jsx|tsx)$/.test(f)).sort());
  const ENTRY = '__console__.jsx';
  const SAMPLE = "import { useState } from 'react';\n\nexport default function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>{count}</button>;\n}";
  const harness = (f: string) => {
    const name = f.split('/').pop()!.replace(/\.(jsx|tsx)$/, '').replace(/[^A-Za-z0-9_$]/g, '') || 'Component';
    const tag = /^[A-Z]/.test(name) ? name : 'C' + name;
    return `import ${tag} from './${f}';\n\nexport default function Preview() {\n  return <${tag} />;\n}\n`;
  };
  let code = $state('');
  let pick = $state('');
  let running = $state(false);
  let lines = $state<RunLine[]>([]);
  let status = $state<string | null>(null);
  let ran = $state(false);
  let preview: HTMLDivElement;
  let stageEl = $state<HTMLDivElement>();
  let handle: ReactMountHandle | null = null;
  onDestroy(() => handle?.stop());

  async function run() {
    if (running || !code.trim()) return;
    running = true;
    handle?.stop();
    lines = [];
    status = 'Compiling…';
    ran = true;
    try {
      const [runtime, vendor] = await Promise.all([
        reactRuntime(),
        repo?.packages?.length ? loadVendor(repo.language, repo.id) : Promise.resolve(undefined),
      ]);
      const app = await compileReactApp({ files: files ?? {}, vendor, entry: { path: ENTRY, source: code }, placeholders: !files });
      status = app.placeholders.length ? `Placeholders stand in for ${app.placeholders.join(', ')} (not part of the lesson).` : null;
      handle = mountReactApp(preview, app, runtime.modules, vendor, (l) => (lines = [...lines, l].slice(-500)), (why) => (status = why));
      const r = await handle.ready;
      if (r === 'error' && !status) status = 'The code threw an error while loading.';
    } catch (e) {
      preview.replaceChildren();
      const where = e instanceof ReactCompileError ? `${e.file === ENTRY ? 'your code' : e.file}${e.line ? `, line ${e.line}` : ''}: ` : '';
      lines = [{ level: 'error', text: `Syntax error in ${where}${e instanceof Error ? e.message : String(e)}` }];
      status = null;
    } finally {
      running = false;
      stageEl?.scrollIntoView({ block: 'nearest' });
    }
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      run();
    }
  }
</script>

<div class="console" data-testid="react-console">
  <div class="layout">
    <div class="top">
      <details class="help" data-testid="console-help">
        <summary>How to use the React console</summary>
        <ul>
          <li>Write a React component (JSX or TSX) with a <code>default</code> export and press <strong>Run</strong> (or <kbd>{modEnter}</kbd>). It is rendered with <code>createRoot</code> in the preview, where you can click, type and watch it update. Code without a default export runs as a script (it may call <code>createRoot</code> on <code>document.getElementById('root')</code> itself).</li>
          {#if files}
            <li>Your code sits at the repo root: import a repo component by its path, for example <code>import App from './{components[0] ?? 'src/App.jsx'}'</code>, and render it with the props you want to test. <strong>Render a repo component</strong> writes that for you.</li>
          {:else}
            <li><strong>Copy the snippet in</strong> starts from the lesson’s code. A component the lesson doesn’t show (say <code>./Avatar</code>) appears as a labelled placeholder.</li>
          {/if}
          <li><code>console.log(…)</code> in a component, an effect or an event handler prints under the preview, so you can see when code runs and with which values. React’s own warnings (a missing <code>key</code>, an input without <code>onChange</code>) and uncaught errors appear there too, labelled.</li>
          <li>Available: <code>react</code>, <code>react-dom</code>, <code>react-dom/client</code>, <code>react-dom/server</code> and the Testing Library (<code>@testing-library/react</code>, <code>/dom</code>, <code>/user-event</code>){#if repo?.packages?.length}, plus this repo’s npm packages ({repo.packages.join(', ')}){/if}. CSS files are ignored; inline styles work.</li>
          <li>Each run starts fresh, without <code>StrictMode</code> unless your code wraps itself in it. The preview is sandboxed: no network or storage. A preview that stops responding for {REACT_WATCHDOG_MS / 1000} seconds is removed.</li>
        </ul>
      </details>
      <div class="tools">
        {#if snippet}<InkButton size="sm" onclick={() => (code = snippet)}>Copy the snippet in</InkButton>{/if}
        {#if components.length}
          <label>
            Render a repo component
            <select bind:value={pick} onchange={() => pick && (code = harness(pick))}>
              <option value="">Choose…</option>
              {#each components as f (f)}<option value={f}>{f}</option>{/each}
            </select>
          </label>
        {/if}
      </div>
    </div>
    <div class="stage" bind:this={stageEl}>
      <div class="preview-wrap">
        <div class="preview" bind:this={preview} aria-live="polite" data-testid="react-preview"></div>
        {#if !ran}<p class="empty">The preview appears here after Run.</p>{/if}
      </div>
      {#if status}<p class="status" role="status">{status}</p>{/if}
      {#if lines.length}
        <pre class="out" aria-label="Component output" data-testid="run-output">{#each lines as l, i (i)}<span class="line {l.level}"
              >{#if l.level === 'warn' || l.level === 'error'}<span class="lvl">{l.level === 'warn' ? 'warning' : 'error'}</span> {/if}{l.text}</span
            >{i < lines.length - 1 ? '\n' : ''}{/each}</pre>
        <ErrorFrames frames={[...lines].reverse().find((l) => l.frames?.length)?.frames ?? []} {onopen} />
      {/if}
    </div>
    <div class="input-row">
      <label class="visually-hidden" for="react-input">React code to run</label>
      <textarea id="react-input" rows="3" bind:value={code} {onkeydown} spellcheck="false" placeholder={SAMPLE}></textarea>
      <div class="buttons">
        <InkButton size="sm" variant="primary" onclick={run} disabled={running || !code.trim()}>{running ? 'Running…' : 'Run'}</InkButton>
      </div>
    </div>
  </div>
</div>

<style>
  /* Wide panel: the code on the left, the preview and its output on the right, so the result is on screen the moment it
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
  @container (min-width: 580px) {
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: auto minmax(120px, 1fr);
      grid-template-areas:
        'top top'
        'input stage';
      gap: 6px 10px;
      height: 100%;
      min-height: 0;
    }
    .top {
      grid-area: top;
    }
    .stage {
      grid-area: stage;
      min-height: 0;
    }
    .input-row {
      grid-area: input;
      flex-direction: column;
      min-height: 0;
    }
    .input-row textarea {
      flex: 1;
      min-height: 72px;
      resize: none;
    }
    .input-row .buttons {
      flex: none;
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
  /* The preview and its output are the flexible part: they take what the panel has left, never less than a few lines, and scroll. */
  .stage {
    flex: 1 0 96px;
    overflow: auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .stage > * {
    flex: none;
  }
  .preview-wrap {
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: #fff;
    color: #111;
    min-height: 48px;
  }
  .empty {
    margin: 0;
    padding: 12px;
    font-size: 14px;
    color: #555;
  }
  .status {
    margin: 0;
    font-size: 14px;
    border-left: 4px solid var(--info);
    padding: 2px 8px;
  }
  .out {
    margin: 0;
    padding: 6px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
    color: var(--code-text);
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 13px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    max-height: 200px;
    overflow: auto;
  }
  .lvl {
    font-weight: 700;
    text-transform: uppercase;
    font-size: 11px;
    border: 1px solid var(--code-text);
    border-radius: 3px;
    padding: 0 3px;
  }
  .error {
    background: var(--error-fill);
  }
  .input-row {
    display: flex;
    gap: 8px;
    align-items: stretch;
  }
  textarea {
    flex: 1;
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    padding: 6px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    resize: vertical;
    color: var(--code-text);
    background: var(--code-background);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 6px;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: flex-start;
  }
  .top .help {
    flex: 1 1 220px;
    min-width: 0;
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    font-size: 13px;
  }
  .tools label {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  select {
    font: inherit;
    max-width: 280px;
    color: var(--ink);
    background: var(--field);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
</style>
