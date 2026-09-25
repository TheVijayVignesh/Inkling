<script lang="ts">
  // File tree with filter (spec §8.1). WAI-ARIA tree: one tab stop, arrows move, Right/Left expand/collapse, Enter opens.
  import { tick, untrack } from 'svelte';
  import type { Study } from './study.svelte';
  import { ancestors, buildTree, visibleRows, type TreeNode } from './tree';

  let { study, onopen }: { study: Study; /** Called when a file is opened from the tree. */ onopen?: () => void } = $props();

  const tree = $derived(buildTree(Object.keys(study.repo.files)));
  const allFolders = (nodes: TreeNode[]): string[] =>
    nodes.flatMap((n) => (n.type === 'folder' ? [n.path, ...allFolders(n.children)] : []));
  let expanded = $state(new Set<string>());
  // Small repos: everything starts expanded.
  $effect(() => {
    const folders = allFolders(tree);
    untrack(() => (expanded = new Set(folders)));
  });
  let filter = $state('');
  let focused = $state<string | null>(null);
  let list: HTMLUListElement;

  const rows = $derived(visibleRows(tree, expanded, filter));

  // Reveal the active file.
  $effect(() => {
    const file = study.active;
    if (!file) return;
    untrack(() => {
      const missing = ancestors(file).filter((a) => !expanded.has(a));
      if (missing.length) expanded = new Set([...expanded, ...missing]);
      focused = file;
    });
  });

  const tabStop = $derived(rows.some((r) => r.node.path === focused) ? focused : (rows[0]?.node.path ?? null));

  function toggle(path: string, open?: boolean) {
    const next = new Set(expanded);
    if (open ?? !next.has(path)) next.add(path);
    else next.delete(path);
    expanded = next;
  }

  async function focusRow(path: string) {
    focused = path;
    await tick();
    list.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)?.focus();
  }

  /** Enter/click open the file and move focus to the editor; Space opens it and keeps focus in the tree. */
  function activate(path: string, type: 'file' | 'folder', focusEditor = true) {
    focused = path;
    if (type === 'folder') toggle(path);
    else {
      onopen?.();
      study.open(path, focusEditor);
    }
  }

  function onkeydown(e: KeyboardEvent, i: number) {
    const row = rows[i];
    const n = row.node;
    let handled = true;
    if (e.key === 'ArrowDown') rows[i + 1] && focusRow(rows[i + 1].node.path);
    else if (e.key === 'ArrowUp') rows[i - 1] && focusRow(rows[i - 1].node.path);
    else if (e.key === 'Home') rows[0] && focusRow(rows[0].node.path);
    else if (e.key === 'End') rows.length && focusRow(rows[rows.length - 1].node.path);
    else if (e.key === 'ArrowRight') {
      if (n.type === 'folder' && !expanded.has(n.path) && !filter) toggle(n.path, true);
      else if (n.type === 'folder' && rows[i + 1]?.depth === row.depth + 1) focusRow(rows[i + 1].node.path);
    } else if (e.key === 'ArrowLeft') {
      if (n.type === 'folder' && expanded.has(n.path) && !filter) toggle(n.path, false);
      else {
        for (let j = i - 1; j >= 0; j--) {
          if (rows[j].depth === row.depth - 1) {
            focusRow(rows[j].node.path);
            break;
          }
        }
      }
    } else if (e.key === 'Enter') activate(n.path, n.type);
    else if (e.key === ' ') activate(n.path, n.type, false);
    else handled = false;
    if (handled) e.preventDefault();
  }
</script>

<div class="file-tree">
  <label class="visually-hidden" for="tree-filter">Filter files</label>
  <input id="tree-filter" class="filter" type="search" placeholder="Filter files" bind:value={filter} autocomplete="off" />
  <ul role="tree" aria-label="Files" bind:this={list}>
    {#each rows as row, i (row.node.path)}
      {@const n = row.node}
      <li
        role="treeitem"
        data-path={n.path}
        aria-level={row.depth + 1}
        aria-expanded={n.type === 'folder' ? filter !== '' || expanded.has(n.path) : undefined}
        aria-selected={n.type === 'file' ? study.active === n.path : undefined}
        tabindex={tabStop === n.path ? 0 : -1}
        class="row {n.type}"
        class:active={study.active === n.path}
        style:padding-left="{6 + row.depth * 14}px"
        onclick={() => activate(n.path, n.type)}
        onkeydown={(e) => onkeydown(e, i)}
        onfocus={() => (focused = n.path)}
      >
        <span class="twisty" aria-hidden="true">
          {#if n.type === 'folder'}{filter !== '' || expanded.has(n.path) ? '▾' : '▸'}{/if}
        </span>
        {n.name}
      </li>
    {:else}
      <li class="empty" role="none">No files match.</li>
    {/each}
  </ul>
</div>

<style>
  .file-tree {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
  }
  .filter {
    font: inherit;
    font-size: 14px;
    padding: 4px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    background: var(--field);
    color: var(--ink);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-top: 2px;
    padding-bottom: 2px;
    padding-right: 6px;
    border: var(--border-thin) solid transparent;
    border-radius: var(--radius);
    cursor: pointer;
    font-size: 15px;
    white-space: nowrap;
  }
  .row:hover {
    border-color: var(--ink);
  }
  .row.active {
    color: var(--on-fill);
    background: var(--reward);
    border-color: var(--ink);
  }
  .row:focus-visible {
    outline-offset: 0;
  }
  .twisty {
    width: 1ch;
    flex: none;
  }
  .empty {
    color: var(--muted);
    font-size: 14px;
  }
</style>
