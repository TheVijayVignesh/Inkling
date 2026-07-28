<script lang="ts">
  import MeterBar from './MeterBar.svelte';

  interface Props {
    hp: number;
    maxHp?: number;
    name?: string;
    width?: string;
  }

  let { hp, maxHp = 100, name = 'Boss', width = '200px' }: Props = $props();
  const clamped = $derived(Math.max(0, Math.min(maxHp, hp)));
</script>

<div class="hp">
  <span class="caption">BOSS HP {clamped}/{maxHp}</span>
  <MeterBar
    value={clamped}
    max={maxHp}
    label="{name} HP"
    valueText="{clamped} of {maxHp} HP"
    fill="var(--boss)"
    durationVar="--damage-ms"
    {width}
  />
</div>

<style>
  .hp {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .caption {
    font-size: 14px;
  }
</style>
