<script>
  import { writable } from "svelte/store";
  const notices = writable([]);
  let { heading = "Notices" } = $props();
  function dismiss(id) {
    notices.update((items) => items.filter((item) => item.id !== id));
  }
</script>

<section aria-label={heading}>
  <h2>{heading}</h2>
  {#if $notices.length === 0}
    <p>No new notices.</p>
  {:else}
    <ul>
      {#each $notices as notice (notice.id)}
        <li>
          <span>{notice.message}</span>
          <button onclick={() => dismiss(notice.id)}>Dismiss</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  section { border-inline-start: 0.25rem solid #568; padding: 1rem; }
  ul { list-style: none; padding: 0; }
  li { display: flex; gap: 0.75rem; }
  button { margin-inline-start: auto; }
  h2 { margin-block-start: 0; }
  p { color: #555; }
  span { overflow-wrap: anywhere; }
  button:focus-visible { outline: 2px solid currentColor; }
  button:disabled { cursor: not-allowed; }
  button:not(:disabled) { transition: opacity 120ms ease; }
  h2 { line-height: 1.3; }
  p { line-height: 1.5; }
  small { font-size: 0.875rem; }
  [aria-label] { box-sizing: border-box; }
  li { align-items: center; }
  section { box-sizing: border-box; }
  header { align-items: baseline; }
  footer { padding-block: 0.5rem; }
  input:focus-visible { outline: 2px solid currentColor; }
  dd { font-variant-numeric: tabular-nums; }
  strong { padding-block-start: 0.5rem; }
  .focus:focus-visible { outline-offset: 2px; }
  [role="status"] { padding: 0.5rem; }
</style>
