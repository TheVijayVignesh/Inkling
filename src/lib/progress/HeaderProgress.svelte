<script lang="ts">
  // Header stats on every main screen: the active track's level and XP (named, and a link to its Today page, when there
  // are several tracks), and the streak, which counts answers in any track. Pages about every track (the world map, the
  // Wardrobe) show the streak only: no one track's level belongs there.
  import XPBar from '../ui/XPBar.svelte';
  import Icon from '../ui/Icon.svelte';
  import { progress } from './progress.svelte';
  import { track, TRACK_LABELS } from '../track.svelte';
  import { router } from '../router.svelte';

  const ALL_TRACKS = new Set(['/', '/wardrobe']);

  progress.ensure();
  const s = $derived(progress.snapshot);
  const trackless = $derived(ALL_TRACKS.has(router.path));
</script>

<div class="stats" data-testid="header-stats" data-tour="stats">
  {#if s}
    {#if !trackless}
      {#if progress.tracks.length > 1}<a class="track" href="#/track?track={track.current}" data-testid="header-track">{TRACK_LABELS[track.current]}</a>{/if}
      <XPBar level={s.xp.level} xp={s.xp.intoLevel} xpForLevel={s.xp.forLevel} totalXp={s.xp.total} width="120px" />
    {/if}
    <span class="streak chip" data-testid="streak" title="Streak: {s.streak.days} {s.streak.days === 1 ? 'day' : 'days'}"><Icon name="flame" size={20} /><span class="vh">Streak</span> {`${s.streak.days} ${s.streak.days === 1 ? 'day' : 'days'}`}</span>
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
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-weight: 700;
    padding: 2px 10px 2px 6px;
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
  }
  .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .track {
    font-size: 14px;
    font-weight: 700;
    color: var(--ink);
  }
</style>
