<script lang="ts">
  // The streak in the nav bar of the home map, with its flame: shown from the first answer on (a streak of 0 days
  // says nothing, so a fresh learner sees none). The freeze note follows it, as in the header of the other pages.
  let { days, freeze = false }: { days: number; freeze?: boolean } = $props();
</script>

{#if days > 0}
  <span class="streak" data-testid="streak"
    ><svg viewBox="-8 -22 16 23" width="14" height="20" aria-hidden="true"
      ><path d="M0 0 C-8 0 -9 -8 -5 -13 C-4 -9 -2 -9 -2 -10 C-3 -15 0 -19 3 -21 C3 -15 8 -13 7 -6 C7 -2 4 0 0 0 Z" fill="#ef6c3c" stroke="#111" stroke-width="2" stroke-linejoin="round" /></svg
    >Streak {days} {days === 1 ? 'day' : 'days'}</span
  >
  {#if freeze}<span class="streak" data-testid="freeze">Freeze used this week</span>{/if}
{/if}

<style>
  .streak {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 15px;
  }
</style>
