<script lang="ts">
  import IdeShell from '../lib/ide/IdeShell.svelte';
  import CodeView from '../lib/ide/CodeView.svelte';
  import FileTree from '../lib/ide/FileTree.svelte';
  import Outline from '../lib/ide/Outline.svelte';
  import EditorTabs from '../lib/ide/EditorTabs.svelte';
  import BottomPanel from '../lib/ide/BottomPanel.svelte';
  import QuickOpen from '../lib/ide/QuickOpen.svelte';
  import TaskPanel from '../lib/ide/TaskPanel.svelte';
  import { Study } from '../lib/ide/study.svelte';
  import { loadSession } from '../lib/ide/session';
  import { PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { createContentLoader } from '../lib/content/loader';
  import { createProgressStore } from '../lib/store/db';
  import { router } from '../lib/router.svelte';
  import type { Question } from '../lib/types';

  // Until tasks choose the repo (M4+), The Study opens ?repo=<id>, defaulting to the multi-file fixture.
  const DEFAULT_REPO = 'sample-shop';

  const loader = createContentLoader();
  const store = createProgressStore();

  let repoIds = $state<string[]>([]);
  let questions = $state<Question[]>([]);
  let study = $state<Study | null>(null);
  let error = $state<string | null>(null);
  let quickOpen = $state(false);
  let searchInput = $state<HTMLInputElement>();

  const repoId = $derived(router.query.repo ?? DEFAULT_REPO);

  function selectQuestion(id: string | null) {
    const params = new URLSearchParams({ repo: repoId, ...(id ? { q: id } : {}) });
    location.hash = `#/ide?${params}`;
  }
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  const mod = isMac ? '⌘' : 'Ctrl+';

  async function load(id: string) {
    study = null;
    error = null;
    try {
      const pack = await loader.loadPack('js');
      repoIds = pack.repoIds;
      questions = pack.questions.filter((q) => q.codeRef?.repoId === id && q.type !== 'free_text');
      if (!pack.repoIds.includes(id)) throw new Error(`Unknown repo "${id}"`);
      const s = new Study(await loader.loadRepo('js', id), store);
      await s.loadPins();
      const saved = loadSession(s.repo.id, s.repo.files);
      if (saved) s.restore(saved);
      else {
        const files = Object.keys(s.repo.files).sort();
        const entry = files.find((f) => /(^|\/)(index|main)\.[jt]s$/.test(f)) ?? files[0];
        if (entry) s.goTo({ file: entry, line: 1 }, false);
      }
      study = s;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  $effect(() => {
    load(repoId);
  });

  const inField = (el: EventTarget | null) =>
    el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');

  function onkeydown(e: KeyboardEvent) {
    if (!study) return;
    const modKey = isMac ? e.metaKey : e.ctrlKey;
    if (modKey && !e.shiftKey && !e.altKey && e.code === 'KeyP') {
      e.preventDefault();
      quickOpen = true;
    } else if (quickOpen) {
      return;
    } else if (modKey && e.shiftKey && e.code === 'KeyF') {
      e.preventDefault();
      study.bottomTab = 'search';
      const sel = window.getSelection()?.toString() ?? '';
      queueMicrotask(() => {
        if (searchInput) {
          if (sel && !sel.includes('\n')) searchInput.value = sel;
          searchInput.dispatchEvent(new Event('input'));
          searchInput.focus();
          searchInput.select();
        }
      });
    } else if (modKey && !e.shiftKey && !e.altKey && e.code === 'KeyF') {
      // Find in the current file. Inside the editor its own keymap opens the panel.
      if (e.target instanceof HTMLElement && e.target.closest('.cm-editor')) return;
      if (!study.active) return;
      e.preventDefault();
      study.findRequest++;
    } else if (inField(e.target)) {
      return;
    } else if (e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'Minus') {
      e.preventDefault();
      if (e.shiftKey) study.forward();
      else study.back();
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyP') {
      e.preventDefault();
      study.pinSelection();
    } else if (e.key === 'F12' && !(e.target instanceof HTMLElement && e.target.closest('.cm-editor'))) {
      // Inside the editor its own keymap handles F12.
      e.preventDefault();
      if (e.shiftKey) study.findReferences();
      else study.goToDefinition();
    }
  }
</script>

<svelte:window {onkeydown} onpagehide={() => study?.saveNow()} />

<div class="page">
  <TopBar>
    <h1 class="screen-title display">The Study</h1>
    <HeaderProgress />
  </TopBar>
  <main class="main">
    {#if error}
      <p role="alert" class="error">Could not open the repo: {error}</p>
    {:else if !study}
      <p class="loading">Loading…</p>
    {:else}
      {@const s = study}
      <IdeShell>
        {#snippet left()}
          <div class="left">
            <PaperPanel title="Files" level={2} as="nav" fill compact>
              {#snippet actions()}
                {#if repoIds.length > 1}
                  <label class="visually-hidden" for="repo-select">Repository</label>
                  <select id="repo-select" value={s.repo.id} onchange={(e) => (location.hash = `#/ide?repo=${e.currentTarget.value}`)}>
                    {#each repoIds as id}<option value={id}>{id}</option>{/each}
                  </select>
                {/if}
              {/snippet}
              <FileTree study={s} />
            </PaperPanel>
            <PaperPanel title="Outline" level={2} fill compact>
              <Outline study={s} />
            </PaperPanel>
          </div>
        {/snippet}

        {#snippet center()}
          <PaperPanel fill compact aria-labelledby="code-h">
            <h2 id="code-h" class="visually-hidden">Code</h2>
            <div class="center">
              <div class="toolbar" role="toolbar" aria-label="Code navigation">
                <button type="button" onclick={() => s.back()} disabled={!s.canBack} aria-label="Back" title="Back (Ctrl+-)">◀ Back</button>
                <button type="button" onclick={() => s.forward()} disabled={!s.canForward} aria-label="Forward" title="Forward (Ctrl+Shift+-)"
                  >Forward ▶</button
                >
                <button type="button" onclick={() => (quickOpen = true)} title="Quick open ({mod}P)">Open… <kbd>{mod}P</kbd></button>
                <button type="button" onclick={() => s.findRequest++} disabled={!s.active} title="Find in this file ({mod}F)"
                  >Find <kbd>{mod}F</kbd></button
                >
                <button type="button" onclick={() => s.goToDefinition()} disabled={!s.word} title="Go to definition (F12, {mod}click)"
                  >Definition <kbd>F12</kbd></button
                >
                <button type="button" onclick={() => s.findReferences()} disabled={!s.word} title="Find references (Shift+F12)"
                  >References <kbd>⇧F12</kbd></button
                >
                <button type="button" class="pin" onclick={() => s.pinSelection()} title="Pin selected lines (Alt+P)">Pin <kbd>Alt+P</kbd></button>
              </div>
              <EditorTabs study={s} panelId="code-panel" />
              <div class="editor-box" id="code-panel" role="tabpanel" aria-label={s.active ?? 'No file open'} data-testid="editor-box">
                {#if s.active}
                  <CodeView study={s} />
                {:else}
                  <p class="empty">Open a file from the tree or with {mod}P.</p>
                {/if}
              </div>
              <p class="status" role="status" aria-live="polite" data-testid="study-status">{s.status}</p>
            </div>
          </PaperPanel>
        {/snippet}

        {#snippet right()}
          <PaperPanel title="Task" level={2} as="aside" fill compact>
            <TaskPanel study={s} {store} {questions} selectedId={router.query.q ?? null} onselect={selectQuestion} />
          </PaperPanel>
        {/snippet}

        {#snippet bottom()}
          <PaperPanel title="Search · References · Pins · Console" level={2} fill compact>
            <BottomPanel study={s} bind:searchInput />
          </PaperPanel>
        {/snippet}
      </IdeShell>
      <QuickOpen study={s} bind:open={quickOpen} />
    {/if}
  </main>
</div>

<style>
  .page {
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .screen-title {
    margin: 0 auto 0 0;
    font-size: 24px;
    line-height: 1;
  }
  .main {
    flex: 1;
    min-height: 0;
  }
  .error,
  .loading {
    margin: 16px;
    padding: 8px 12px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    display: inline-block;
  }
  .left {
    display: grid;
    grid-template-rows: minmax(0, 3fr) minmax(0, 2fr);
    gap: 14px;
    height: 100%;
  }
  select {
    font: inherit;
    font-size: 13px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--panel);
    color: var(--ink);
    max-width: 130px;
  }
  .toolbar {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    margin-bottom: 6px;
  }
  .toolbar button {
    font: inherit;
    font-size: 13px;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 2px 8px;
    min-height: 28px;
    cursor: pointer;
  }
  kbd {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 11px;
  }
  .toolbar .pin {
    color: var(--on-fill);
    background: var(--reward);
  }
  .toolbar button:disabled {
    color: var(--ink);
    background: var(--panel);
    border-style: dashed;
    cursor: not-allowed;
  }
  .center {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  /* The editor is never decorated: no texture, filters or animation. */
  .editor-box {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    background: var(--code-background);
  }
  .empty {
    color: var(--muted);
    padding: 12px;
    margin: 0;
  }
  .status {
    margin: 4px 0 0;
    min-height: 1.3em;
    font-size: 13px;
  }
</style>
