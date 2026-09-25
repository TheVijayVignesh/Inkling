<script lang="ts">
  // Quick-open (Mod+P): fuzzy files and top-level symbols. Combobox + listbox pattern.
  import type { Study } from './study.svelte';
  import { filterQuick, quickItems, type QuickItem } from './quickopen';

  let { study, open = $bindable(false) }: { study: Study; open: boolean } = $props();

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let query = $state('');
  let index = $state(0);
  const items = $derived(quickItems(study.repo));
  const results = $derived(filterQuick(items, query));

  $effect(() => {
    if (open && !dialog.open) {
      query = '';
      index = 0;
      dialog.showModal();
      input.focus();
    } else if (!open && dialog.open) dialog.close();
  });

  $effect(() => {
    void results;
    index = 0;
  });

  function choose(item: QuickItem | undefined) {
    if (!item) return;
    open = false;
    if (item.type === 'file') study.open(item.file);
    else study.goTo({ file: item.file, line: item.line });
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') index = Math.min(results.length - 1, index + 1);
    else if (e.key === 'ArrowUp') index = Math.max(0, index - 1);
    else if (e.key === 'Enter') choose(results[index]);
    else return;
    e.preventDefault();
    document.getElementById(`qo-${index}`)?.scrollIntoView({ block: 'nearest' });
  }
</script>

<dialog bind:this={dialog} aria-label="Quick open" onclose={() => (open = false)}>
  <input
    bind:this={input}
    bind:value={query}
    type="text"
    role="combobox"
    aria-expanded="true"
    aria-controls="qo-list"
    aria-activedescendant={results.length ? `qo-${index}` : undefined}
    aria-autocomplete="list"
    aria-label="File or symbol name"
    placeholder="Go to file or symbol…"
    autocomplete="off"
    {onkeydown}
  />
  <ul id="qo-list" role="listbox" aria-label="Matches">
    {#each results as item, i (item.type + item.file + item.label)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li id="qo-{i}" role="option" aria-selected={i === index} class:selected={i === index} onclick={() => choose(item)}>
        {#if item.type === 'file'}
          <span class="label">{item.label}</span>
        {:else}
          <span class="label">{item.label}</span>
          <span class="meta">{item.kind} · {item.file}:{item.line}</span>
        {/if}
      </li>
    {:else}
      <li class="none" role="option" aria-selected="false" aria-disabled="true">No matches</li>
    {/each}
  </ul>
</dialog>

<style>
  dialog {
    margin-top: 10vh;
    width: min(560px, calc(100vw - 32px));
    padding: 10px;
    background: var(--panel);
    color: var(--ink);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }
  dialog::backdrop {
    background: var(--backdrop);
  }
  input {
    width: 100%;
    font: inherit;
    padding: 8px 10px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    color: var(--ink);
    background: var(--field);
  }
  ul {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
    max-height: 50vh;
    overflow: auto;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 8px;
    border: var(--border-thin) solid transparent;
    border-radius: var(--radius);
    cursor: pointer;
  }
  li.selected {
    color: var(--on-fill);
    background: var(--reward);
    border-color: var(--ink);
  }
  .meta,
  .none {
    color: var(--muted);
    font-size: 14px;
  }
  li.selected .meta {
    color: var(--ink);
  }
</style>
