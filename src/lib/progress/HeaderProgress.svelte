<script lang="ts">
  // Header stats on every main screen: the active track's level and XP (named when there are several tracks), and the
  // streak, which counts answers in any track.
  import XPBar from '../ui/XPBar.svelte';
  import { progress } from './progress.svelte';
  import { track, TRACK_LABELS } from '../track.svelte';

  progress.ensure();
  const s = $derived(progress.snapshot);
</script>

<div class="stats" data-testid="header-stats">
  {#if s}
    {#if progress.tracks.length > 1}<span class="track" data-testid="header-track">{TRACK_LABELS[track.current]}</span>{/if}
    <XPBar level={s.xp.level} xp={s.xp.intoLevel} xpForLevel={s.xp.forLevel} totalXp={s.xp.total} width="120px" />
    <span class="streak" data-testid="streak">{`Streak ${s.streak.days} ${s.streak.days === 1 ? 'day' : 'days'}`}</span>
    {#if s.streak.freezeUsedThisWeek}<span class="streak" data-testid="freeze">Freeze used this week</span>{/if}
  {:else if progress.error}
    <span class="streak" role="alert">Progress unavailable: {progress.error}</span>
  {:else}
    <!-- Holds the stats' place until the snapshot loads, so the header doesn't jump. -->
    <span class="ghost" aria-hidden="true"></span>
  {/if}
</div>

<style>
  .stats {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .ghost {
    display: block;
    width: 240px;
    max-width: 100%;
    height: 40px;
  }
  .streak {
    font-size: 14px;
  }
  .track {
    font-size: 14px;
    font-weight: 700;
  }
</style>
