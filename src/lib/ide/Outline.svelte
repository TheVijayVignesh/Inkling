<script lang="ts">
  // Symbol outline plus imports/exports for the active file (spec §8.1, §8.3).
  import type { Study } from './study.svelte';
  import { symbolKindLabel } from './symbols';

  let { study }: { study: Study } = $props();

  const fs = $derived(study.active ? study.repo.symbolIndex.files[study.active] : undefined);
  const depthOf = (name: string | undefined): number => {
    if (!name || !fs) return 0;
    const parent = fs.symbols.find((s) => s.name === name);
    return 1 + depthOf(parent?.parent);
  };
  const exported = $derived(fs?.symbols.filter((s) => s.exported) ?? []);
</script>

<div class="outline">
  {#if !study.active}
    <p class="empty">No file open.</p>
  {:else if !fs}
    <p class="empty">No symbols indexed for this file.</p>
  {:else}
    <ul aria-label="Symbols">
      {#each fs.symbols as s (s.name + s.range[0])}
        <li style:padding-left="{depthOf(s.parent) * 14}px">
          <button
            type="button"
            onclick={() => study.goTo({ file: study.active!, line: s.range[0] })}
            aria-label="{s.name}, {s.kind}, line {s.range[0]}"
          >
            <span class="kind" aria-hidden="true">{symbolKindLabel(s.kind)}</span>
            {s.name}
          </button>
        </li>
      {/each}
    </ul>

    {#if fs.imports.length}
      <h3 class="sub">Imports</h3>
      <ul aria-label="Imports">
        {#each fs.imports as imp (imp.source)}
          <li>
            {#if imp.resolvedFile}
              <button type="button" onclick={() => study.open(imp.resolvedFile!)}>
                {imp.names.join(', ')} <span class="from">from {imp.source}</span>
              </button>
            {:else}
              <span class="static">{imp.names.join(', ')} <span class="from">from {imp.source}</span></span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if exported.length}
      <h3 class="sub">Exports</h3>
      <p class="exports">{exported.map((s) => s.name).join(', ')}</p>
    {/if}
  {/if}
</div>

<style>
  .outline {
    font-size: 14px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  button {
    font: inherit;
    color: var(--ink);
    background: none;
    border: var(--border-thin) solid transparent;
    border-radius: var(--radius);
    padding: 1px 6px;
    cursor: pointer;
    text-align: left;
    width: 100%;
    display: flex;
    gap: 6px;
    align-items: baseline;
  }
  button:hover {
    border-color: var(--ink);
  }
  .kind {
    font-family: var(--font-code);
    font-weight: 400;
    font-size: 12px;
    color: var(--muted);
    min-width: 4ch;
  }
  .sub {
    font-family: var(--font-display);
    font-weight: 400;
    letter-spacing: 1px;
    font-size: 16px;
    margin: 10px 0 2px;
  }
  .from,
  .exports,
  .empty {
    color: var(--muted);
  }
  .exports,
  .empty {
    margin: 0;
  }
  .static {
    padding: 1px 6px;
    display: block;
  }
</style>
