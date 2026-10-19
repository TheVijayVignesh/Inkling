<script lang="ts">
  // The Study's workspace: file tree, outline, editor, bottom pane and a right-hand panel supplied by the screen
  // (questions in The Study, the issue and objectives in a boss fight). Owns the global shortcuts and quick-open.
  import { tick, untrack, type Snippet } from 'svelte';
  import IdeShell, { type PaneId } from './IdeShell.svelte';
  import CodeView from './CodeView.svelte';
  import FileTree from './FileTree.svelte';
  import Outline from './Outline.svelte';
  import EditorTabs from './EditorTabs.svelte';
  import BottomPanel from './BottomPanel.svelte';
  import QuickOpen from './QuickOpen.svelte';
  import type { Study } from './study.svelte';
  import { InkButton, PaperPanel } from '../ui';
  import { isMac, mod } from './keys';

  interface Props {
    study: Study;
    /** Repos offered in the Files panel picker (none: no picker). */
    repoIds?: string[];
    rightTitle: string;
    right: Snippet;
  }
  let { study, repoIds = [], rightTitle, right }: Props = $props();

  const s = $derived(study);
  let quickOpen = $state(false);
  let searchInput = $state<HTMLInputElement>();
  // Narrow screens show one pane at a time (a tab strip); actions that land somewhere else follow them there.
  let tab = $state<PaneId>('center');
  let narrow = $state(false);
  // Back/Forward: Alt+←/→ everywhere (Ctrl+- is browser zoom on Windows/Linux); Ctrl+- also works on Mac.
  const backKeys = isMac ? 'Alt+← or Ctrl+-' : 'Alt+←';
  const forwardKeys = isMac ? 'Alt+→ or Ctrl+Shift+-' : 'Alt+→';

  let lastNonce = untrack(() => study.reveal?.nonce);
  $effect(() => {
    const n = s.reveal?.nonce;
    untrack(() => {
      if (n !== lastNonce && narrow) tab = 'center';
      lastNonce = n;
    });
  });
  let seen = untrack(() => ({ refs: study.refs, defs: study.defChoices, pin: study.focusPinId }));
  $effect(() => {
    const now = { refs: s.refs, defs: s.defChoices, pin: s.focusPinId };
    untrack(() => {
      if (narrow && (now.refs !== seen.refs || now.defs !== seen.defs || (now.pin != null && now.pin !== seen.pin))) tab = 'bottom';
      seen = now;
    });
  });

  const inField = (el: EventTarget | null) =>
    el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');

  function onkeydown(e: KeyboardEvent) {
    const modKey = isMac ? e.metaKey : e.ctrlKey;
    if (modKey && !e.shiftKey && !e.altKey && e.code === 'KeyP') {
      e.preventDefault();
      quickOpen = true;
    } else if (quickOpen) {
      return;
    } else if (modKey && e.shiftKey && e.code === 'KeyF') {
      e.preventDefault();
      study.bottomTab = 'search';
      tab = 'bottom';
      const sel = window.getSelection()?.toString() ?? '';
      tick().then(() => {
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
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
      e.preventDefault();
      if (e.code === 'ArrowRight') study.forward();
      else study.back();
    } else if (isMac && e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'Minus') {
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

<svelte:window {onkeydown} onpagehide={() => study.saveNow()} />

<IdeShell bind:tab bind:narrow rightLabel={rightTitle} bottomWants={s.bottomTab === 'console' ? 'tall' : 'normal'}>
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
        <FileTree study={s} onopen={() => narrow && (tab = 'center')} />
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
          <InkButton size="sm" onclick={() => s.back()} disabled={!s.canBack} aria-label="Back" title="Back ({backKeys})">◀ Back</InkButton>
          <InkButton size="sm" onclick={() => s.forward()} disabled={!s.canForward} aria-label="Forward" title="Forward ({forwardKeys})"
            >Forward ▶</InkButton
          >
          <InkButton size="sm" onclick={() => (quickOpen = true)} title="Quick open ({mod}P)">Open… <kbd>{mod}P</kbd></InkButton>
          <InkButton size="sm" onclick={() => s.findRequest++} disabled={!s.active} title="Find in this file ({mod}F)"
            >Find <kbd>{mod}F</kbd></InkButton
          >
          <InkButton size="sm" onclick={() => s.goToDefinition()} disabled={!s.word} title="Go to definition (F12, {mod}click)"
            >Definition <kbd>F12</kbd></InkButton
          >
          <InkButton size="sm" onclick={() => s.findReferences()} disabled={!s.word} title="Find references (Shift+F12)"
            >References <kbd>⇧F12</kbd></InkButton
          >
          <InkButton size="sm" variant="primary" onclick={() => s.pinSelection()} title="Pin selected lines (Alt+P)">Pin <kbd>Alt+P</kbd></InkButton>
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
    <PaperPanel title={rightTitle} level={2} as="aside" fill compact>
      {@render right()}
    </PaperPanel>
  {/snippet}

  {#snippet bottom()}
    <PaperPanel title="Search · References · Pins · Console" level={2} fill compact>
      <BottomPanel study={s} bind:searchInput />
    </PaperPanel>
  {/snippet}
</IdeShell>
<QuickOpen study={s} bind:open={quickOpen} />

<style>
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
    background: var(--field);
    color: var(--ink);
    max-width: 130px;
  }
  .toolbar {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }
  kbd {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 11px;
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
