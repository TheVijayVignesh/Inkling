<script lang="ts">
  // Header stats on every main screen: this language's level and XP, and the streak.
  import XPBar from '../ui/XPBar.svelte';
  import { progress } from './progress.svelte';

  progress.ensure();
  const s = $derived(progress.snapshot);
</script>

<div class="stats" data-testid="header-stats">
  {#if s}
    <XPBar level={s.xp.level} xp={s.xp.intoLevel} xpForLevel={s.xp.forLevel} totalXp={s.xp.total} width="120px" />
    <span class="streak" data-testid="streak">{`Streak ${s.streak.days} ${s.streak.days === 1 ? 'day' : 'days'}`}</span>
    {#if s.streak.freezeUsedThisWeek}<span class="streak" data-testid="freeze">Freeze used this week</span>{/if}
  {:else if progress.error}
    <span class="streak" role="alert">Progress unavailable: {progress.error}</span>
  {/if}
</div>

<style>
  .stats {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .streak {
    font-size: 14px;
  }
</style>
