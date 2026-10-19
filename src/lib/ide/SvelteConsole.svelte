<script lang="ts">
  // Svelte console (M9): write a small component and press Run; it is compiled in the page and mounted, live and
  // clickable, in a sandboxed preview. In The Study it sits at the repo root, so it can import the repo's components
  // ('./src/App.svelte') and modules; in a lesson it starts from the snippet. Console output and uncaught errors from
  // the component appear under the preview. Each run starts fresh.
  import { onDestroy } from 'svelte';
  import type { Repo } from '../types';
  import type { RunLine } from '../runner/sandbox';
  import { compileApp, mountApp, svelteRuntime, SvelteCompileError, SVELTE_WATCHDOG_MS, type MountHandle } from '../runner/svelte';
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

  const components = $derived(Object.keys(files ?? {}).filter((f) => f.endsWith('.svelte')).sort());
  const ENTRY = '__console__.svelte';
  const SAMPLE = '<script>\n  let count = $state(0);\n<\/script>\n\n<button onclick={() => count++}>{count}</button>';
  const harness = (f: string) => {
    const name = f.split('/').pop()!.replace(/\.svelte$/, '').replace(/[^A-Za-z0-9_$]/g, '') || 'Component';
    const tag = /^[A-Z]/.test(name) ? name : 'C' + name;
    return `<script>\n  import ${tag} from './${f}';\n<\/script>\n\n<${tag} />\n`;
  };
  let code = $state('');
  let pick = $state('');
  let running = $state(false);
  let lines = $state<RunLine[]>([]);
  let status = $state<string | null>(null);
  let ran = $state(false);
  let preview: HTMLDivElement;
  let stageEl = $state<HTMLDivElement>();
  let handle: MountHandle | null = null;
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
        svelteRuntime(),
        repo?.packages?.length ? loadVendor(repo.language, repo.id) : Promise.resolve(undefined),
      ]);
      const app = await compileApp({
        files: files ?? {},
        transpiled: repo?.transpiled,
        vendor,
        entry: { path: ENTRY, source: code },
        placeholders: !files,
      });
      status = app.placeholders.length ? `Placeholders stand in for ${app.placeholders.join(', ')} (not part of the lesson).` : null;
      handle = mountApp(preview, app, runtime.modules, vendor, (l) => (lines = [...lines, l].slice(-500)), (why) => (status = why));
      const r = await handle.ready;
      if (r === 'error' && !status) status = 'The component threw an error while mounting.';
    } catch (e) {
      preview.replaceChildren();
      const where = e instanceof SvelteCompileError ? `${e.file === ENTRY ? 'your component' : e.file}${e.line ? `, line ${e.line}` : ''}: ` : '';
      lines = [{ level: 'error', text: `Compile error in ${where}${e instanceof Error ? e.message : String(e)}` }];
      status = null;
    } finally {
      running = false;
      // If the panel is too short to show everything, bring the preview and its output into view.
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

<div class="console" data-testid="svelte-console">
  <div class="layout">
    <div class="top">
      <details class="help" data-testid="console-help">
        <summary>How to use the Svelte console</summary>
        <ul>
          <li>Write a Svelte 5 component (markup, a <code>&lt;script&gt;</code> with runes like <code>$state</code>) and press <strong>Run</strong> (or <kbd>{modEnter}</kbd>). It is compiled and mounted in the preview, where you can click, type and watch it update.</li>
          {#if files}
            <li>Your component sits at the repo root: import a repo component by its path, for example <code>import App from './{components[0] ?? 'src/App.svelte'}'</code>, and pass it the props you want to test. <strong>Mount a repo component</strong> writes that for you.</li>
          {:else}
            <li><strong>Copy the snippet in</strong> starts from the lesson’s code. A component the lesson doesn’t show (say <code>./Avatar.svelte</code>) appears as a labelled placeholder.</li>
          {/if}
          <li><code>console.log(…)</code> inside the component (in the script, an <code>$effect</code> or an event handler) prints under the preview, so you can see when code runs and with which values. Uncaught errors appear there too, labelled.</li>
          {#if repo?.packages?.length}<li>This repo’s npm packages ({repo.packages.join(', ')}) are bundled for the console.</li>{/if}
          <li>Each run starts fresh. The preview is sandboxed: no network or storage. A component that stops responding for {SVELTE_WATCHDOG_MS / 1000} seconds is removed (in Safari an endless loop can freeze the tab briefly).</li>
        </ul>
      </details>
      <div class="tools">
        {#if snippet}<InkButton size="sm" onclick={() => (code = snippet)}>Copy the snippet in</InkButton>{/if}
        {#if components.length}
          <label>
            Mount a repo component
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
        <div class="preview" bind:this={preview} aria-live="polite" data-testid="svelte-preview"></div>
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
      <label class="visually-hidden" for="svelte-input">Svelte component to run</label>
      <textarea id="svelte-input" rows="3" bind:value={code} {onkeydown} spellcheck="false" placeholder={SAMPLE}></textarea>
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
