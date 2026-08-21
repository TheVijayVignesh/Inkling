<script>
  import ShiftRow from "./ShiftRow.svelte";
  let { shifts = [] } = $props();
</script>
{#if shifts.length}
  <ul>{#each shifts as shift (shift.id)}<ShiftRow shift={shift} />{/each}</ul>
{:else}
  <p>No shifts for this day.</p>
{/if}
<style>ul { list-style: none; padding: 0; }</style>
