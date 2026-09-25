<script lang="ts">
  // Open-file tabs (WAI-ARIA tabs, arrows move between them) and breadcrumbs for the cursor position.
  import { tick } from 'svelte';
  import type { Study } from './study.svelte';
  import { enclosingSymbols } from './symbols';

  let { study, panelId }: { study: Study; panelId: string } = $props();
  let list: HTMLDivElement;

  const crumbs = $derived(study.active ? enclosingSymbols(study.repo, study.active, study.cursorLine) : []);
  const base = (f: string) => f.slice(f.lastIndexOf('/') + 1);

  async function onkeydown(e: KeyboardEvent, i: number) {
    const n = study.tabs.length;
    let to = -1;
    if (e.key === 'ArrowRight') to = (i + 1) % n;
    else if (e.key === 'ArrowLeft') to = (i - 1 + n) % n;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = n - 1;
    else if (e.key === 'Delete') {
      e.preventDefault();
      study.closeTab(study.tabs[i]);
      await tick();
      list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
      return;
    }
    if (to === -1) return;
    e.preventDefault();
    study.activate(study.tabs[to]);
    await tick();
    list.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  }
</script>

<div class="tabs" role="tablist" aria-label="Open files" bind:this={list}>
  {#each study.tabs as file, i (file)}
    {@const selected = study.active === file}
    <div class="tab" class:selected>
      <button
        type="button"
        role="tab"
        id="tab-{i}"
        aria-selected={selected}
        aria-controls={panelId}
        tabindex={selected ? 0 : -1}
        title={file}
        onclick={() => study.activate(file)}
        onkeydown={(e) => onkeydown(e, i)}
        onauxclick={(e) => e.button === 1 && study.closeTab(file)}
      >
        {base(file)}
      </button>
      <button type="button" class="close" aria-label="Close {base(file)}" tabindex="-1" onclick={() => study.closeTab(file)}>×</button>
    </div>
  {/each}
</div>

{#if study.active}
  <nav class="crumbs" aria-label="Breadcrumbs">
    <ol>
      {#each study.active.split('/') as part, i}
        <li>{part}</li>
      {/each}
      {#each crumbs as c (c.name + c.range[0])}
        <li>
          <button type="button" onclick={() => study.goTo({ file: c.file, line: c.range[0] })}>{c.name}</button>
        </li>
      {/each}
    </ol>
  </nav>
{/if}

<style>
  .tabs {
    display: flex;
    gap: 4px;
    overflow-x: auto;
    min-height: 34px;
    align-items: flex-end;
  }
  .tab {
    display: flex;
    align-items: center;
    border: var(--border-thin) solid var(--ink);
    border-bottom: none;
    border-radius: var(--radius) var(--radius) 0 0;
    color: var(--ink);
    background: var(--panel);
    flex: none;
  }
  .tab:not(.selected):hover {
    background: var(--locked);
  }
  .tab.selected {
    color: var(--on-fill);
    background: var(--reward);
    padding-bottom: 2px;
  }
  .tab button {
    font: inherit;
    font-size: 14px;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px 8px;
  }
  .tab .close {
    padding: 4px 6px 4px 0;
    font-size: 16px;
    line-height: 1;
  }
  .tab .close:hover {
    color: var(--on-fill);
    background: var(--info);
    border-radius: var(--radius);
  }
  .crumbs ol {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    margin: 0;
    padding: 2px 0;
    font-size: 13px;
    color: var(--muted);
  }
  .crumbs li + li::before {
    content: '›';
    margin: 0 4px;
  }
  .crumbs button {
    font: inherit;
    color: var(--ink);
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    text-decoration: underline;
  }
</style>
