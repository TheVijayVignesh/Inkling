<script lang="ts">
  // Bottom pane: global search, references/definitions, pins and the JS console (spec §8.1).
  import { tick } from 'svelte';
  import type { Study, BottomTab } from './study.svelte';
  import { searchFiles } from './search';
  import ConsolePanel from './ConsolePanel.svelte';

  let { study, searchInput = $bindable() }: { study: Study; searchInput?: HTMLInputElement } = $props();

  let query = $state('');
  let caseSensitive = $state(false);
  const result = $derived(searchFiles(study.repo.files, query, { caseSensitive }));

  // A search counts as one investigation step once typing pauses.
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const q = query.trim();
    clearTimeout(searchTimer);
    if (q) searchTimer = setTimeout(() => study.track({ kind: 'search', query: q }), 800);
    return () => clearTimeout(searchTimer);
  });
  const fileCount = $derived(new Set(result.matches.map((m) => m.file)).size);

  const tabs: { id: BottomTab; label: () => string }[] = [
    { id: 'search', label: () => 'Search' },
    { id: 'refs', label: () => 'References' },
    { id: 'pins', label: () => `Pins (${study.pins.length})` },
    { id: 'console', label: () => 'Console' },
  ];
  let tabEls: HTMLButtonElement[] = [];

  function onTabKey(e: KeyboardEvent, i: number) {
    const n = tabs.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : -1;
    if (to === -1) return;
    e.preventDefault();
    study.bottomTab = tabs[to].id;
    tabEls[to]?.focus();
  }

  const lineLabel = (r: [number, number]) => (r[0] === r[1] ? `line ${r[0]}` : `lines ${r[0]}–${r[1]}`);

  let pinList: HTMLUListElement | undefined = $state();
  $effect(() => {
    const id = study.focusPinId;
    if (id == null || study.bottomTab !== 'pins') return;
    tick().then(() => {
      pinList?.querySelector<HTMLInputElement>(`[data-pin="${id}"] input`)?.focus();
      study.focusPinId = null;
    });
  });
</script>

<div class="bottom">
  <div class="tabs" role="tablist" aria-label="Bottom panel">
    {#each tabs as t, i (t.id)}
      <button
        type="button"
        role="tab"
        id="btab-{t.id}"
        aria-selected={study.bottomTab === t.id}
        aria-controls="bpanel-{t.id}"
        tabindex={study.bottomTab === t.id ? 0 : -1}
        bind:this={tabEls[i]}
        onclick={() => (study.bottomTab = t.id)}
        onkeydown={(e) => onTabKey(e, i)}>{t.label()}</button
      >
    {/each}
  </div>

  <div class="panel" role="tabpanel" id="bpanel-search" aria-labelledby="btab-search" hidden={study.bottomTab !== 'search'}>
    <div class="search-row">
      <label class="visually-hidden" for="global-search">Search all files</label>
      <input id="global-search" type="search" placeholder="Search all files (Mod+Shift+F)" bind:value={query} bind:this={searchInput} autocomplete="off" />
      <label class="check"><input type="checkbox" bind:checked={caseSensitive} /> Match case</label>
    </div>
    {#if query}
      <p class="summary" aria-live="polite">
        {result.matches.length}{result.truncated ? '+' : ''} result{result.matches.length === 1 ? '' : 's'} in {fileCount} file{fileCount === 1 ? '' : 's'}
      </p>
      <ul class="results" aria-label="Search results">
        {#each result.matches as m (m.file + ':' + m.line + ':' + m.col)}
          <li>
            <button type="button" onclick={() => study.goTo({ file: m.file, line: m.line, col: m.col, length: m.length })}>
              <span class="loc">{m.file}:{m.line}</span>
              <code
                >{m.preview.slice(0, m.col - 1).trimStart()}<mark>{m.preview.slice(m.col - 1, m.col - 1 + m.length)}</mark
                >{m.preview.slice(m.col - 1 + m.length)}</code
              >
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <div class="panel" role="tabpanel" id="bpanel-refs" aria-labelledby="btab-refs" hidden={study.bottomTab !== 'refs'}>
    {#if study.defChoices}
      <p class="summary">{study.defChoices.hits.length} possible definitions of <code>{study.defChoices.name}</code></p>
      <ul class="results" aria-label="Definitions">
        {#each study.defChoices.hits as h (h.file + h.range[0])}
          <li>
            <button type="button" onclick={() => study.goTo({ file: h.file, line: h.range[0] })}>
              <span class="loc">{h.file}:{h.range[0]}</span>
              <code>{h.kind} {h.name}</code>
            </button>
          </li>
        {/each}
      </ul>
    {:else if study.refs}
      <p class="summary">
        {study.refs.hits.length} reference{study.refs.hits.length === 1 ? '' : 's'} to <code>{study.refs.name}</code>
        <span class="hint">(approximate: matches by name)</span>
      </p>
      <ul class="results" aria-label="References">
        {#each study.refs.hits as r (r.file + ':' + r.line + ':' + r.col)}
          {@const text = study.repo.files[r.file].split('\n')[r.line - 1] ?? ''}
          <li>
            <button type="button" onclick={() => study.goTo({ file: r.file, line: r.line, col: r.col, length: r.name.length })}>
              <span class="loc">{r.file}:{r.line}</span>
              <code
                >{text.slice(0, r.col - 1).trimStart()}<mark>{text.slice(r.col - 1, r.col - 1 + r.name.length)}</mark
                >{text.slice(r.col - 1 + r.name.length).trimEnd()}</code
              >
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="summary">Put the cursor on a name and press Shift+F12 (or use Find references).</p>
    {/if}
  </div>

  <div class="panel" role="tabpanel" id="bpanel-pins" aria-labelledby="btab-pins" hidden={study.bottomTab !== 'pins'}>
    {#if study.pins.length === 0}
      <p class="summary">No pins yet. Select lines (click line numbers, Shift+click to extend) and press Alt+P or Pin selection.</p>
    {:else}
      <ul class="pins" aria-label="Pins" bind:this={pinList}>
        {#each study.pins as p (p.id)}
          <li data-pin={p.id}>
            <button type="button" class="loc-btn" onclick={() => study.goTo({ file: p.file, line: p.range[0], toLine: p.range[1] })}>
              {p.file}, {lineLabel(p.range)}
            </button>
            <label class="visually-hidden" for="pin-note-{p.id}">Note for {p.file}, {lineLabel(p.range)}</label>
            <input
              id="pin-note-{p.id}"
              type="text"
              maxlength="140"
              placeholder="One-line note"
              value={p.note}
              onchange={(e) => study.setPinNote(p.id, e.currentTarget.value)}
              onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            <button type="button" class="remove" aria-label="Remove pin {p.file}, {lineLabel(p.range)}" onclick={() => study.removePin(p.id)}
              >Remove</button
            >
          </li>
        {/each}
      </ul>
    {/if}
  </div>
  <div class="panel" role="tabpanel" id="bpanel-console" aria-labelledby="btab-console" hidden={study.bottomTab !== 'console'}>
    <ConsolePanel files={study.repo.files} language={study.repo.language} repo={study.repo} />
  </div>
</div>

<style>
  .bottom {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    gap: 6px;
  }
  .tabs {
    display: flex;
    gap: 4px;
    border-bottom: var(--border-thin) solid var(--ink);
  }
  .tabs button {
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
    padding: 3px 10px;
    cursor: pointer;
  }
  .tabs button[aria-selected='true'] {
    color: var(--on-fill);
    background: var(--reward);
  }
  .panel {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .panel[hidden] {
    display: none;
  }
  .search-row {
    display: flex;
    gap: 10px;
    align-items: center;
    flex-wrap: wrap;
  }
  input[type='search'],
  input[type='text'] {
    font: inherit;
    font-size: 14px;
    padding: 4px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    color: var(--ink);
    background: var(--panel);
  }
  input[type='search'] {
    flex: 1;
    min-width: 160px;
  }
  .check {
    font-size: 14px;
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .summary {
    font-size: 14px;
    margin: 6px 0;
  }
  .hint {
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .results button {
    display: flex;
    gap: 10px;
    width: 100%;
    text-align: left;
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    background: none;
    border: var(--border-thin) solid transparent;
    border-radius: var(--radius);
    padding: 1px 6px;
    cursor: pointer;
    align-items: baseline;
  }
  .results button:hover {
    border-color: var(--ink);
  }
  .loc {
    flex: none;
    color: var(--muted);
    min-width: 14ch;
  }
  code {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 14px;
    white-space: pre;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  mark {
    background: var(--highlight);
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
  }
  .pins li {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 3px 0;
  }
  .pins input {
    flex: 1;
    min-width: 120px;
  }
  .loc-btn,
  .remove {
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 3px 8px;
    cursor: pointer;
    flex: none;
  }
  .loc-btn {
    color: var(--ink);
    background: var(--panel);
  }
  .remove {
    color: var(--on-fill);
    background: var(--info);
  }
</style>
