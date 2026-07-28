<script lang="ts">
  import MeterBar from './MeterBar.svelte';

  interface Props {
    level: number;
    /** XP earned inside the current level. */
    xp: number;
    /** XP needed to finish the current level. */
    xpForLevel: number;
    totalXp?: number;
    width?: string;
  }

  let { level, xp, xpForLevel, totalXp, width = '170px' }: Props = $props();
  const fmt = (n: number) => n.toLocaleString('en-US');
</script>

<div class="xp">
  <span class="caption">
    {#if totalXp !== undefined}XP {fmt(totalXp)} · {/if}LV {level}
  </span>
  <MeterBar
    value={xp}
    max={xpForLevel}
    label="Level {level} progress"
    valueText="{fmt(xp)} of {fmt(xpForLevel)} XP"
    fill="var(--reward)"
    durationVar="--xp-ms"
    {width}
  />
</div>

<style>
  .xp {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .caption {
    font-size: 14px;
  }
</style>
