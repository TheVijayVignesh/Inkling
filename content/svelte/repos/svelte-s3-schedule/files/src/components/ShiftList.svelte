<script>
  import ShiftRow from "./ShiftRow.svelte";
  let { shifts = [], onremove } = $props();
</script>
{#if shifts.length}
  <ul aria-label="Shifts">
    {#each shifts as shift (shift.id)}<ShiftRow shift={shift} onremove={onremove} />{/each}
  </ul>
{:else}
  <p>No shifts for this day.</p>
{/if}
<style>ul { list-style: none; padding: 0; }</style>
