<script lang="ts">
  // The player's lives as hearts. A lost heart wobbles for a moment while still red, then empties (dashed outline,
  // not color alone). Screen readers get "Lives: n of m".
  import { onDestroy } from 'svelte';

  let { lives, max, size = 26 }: { lives: number; max: number; size?: number } = $props();
  // svelte-ignore state_referenced_locally
  let prev = lives;
  let breaking = $state<number | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const now = lives;
    if (now < prev) {
      breaking = now; // index of the heart that was just lost
      clearTimeout(timer);
      timer = setTimeout(() => (breaking = null), 560);
    }
    prev = now;
  });
  onDestroy(() => clearTimeout(timer));
</script>

<div class="lives" role="img" aria-label="Lives: {lives} of {max}" data-testid="lives" data-lives={lives}>
  {#each Array.from({ length: max }, (_, i) => i) as i (i)}
    {@const full = i < lives || i === breaking}
    <svg class="heart" class:wobble={i === breaking} viewBox="-3 -3 30 28" width={size} height={(size * 28) / 30} aria-hidden="true" data-full={full}>
      <path
        d="M12 21 C5 15 1 11 1 6.5 A5.5 5.5 0 0 1 12 4 A5.5 5.5 0 0 1 23 6.5 C23 11 19 15 12 21 Z"
        fill={full ? 'var(--boss)' : 'none'}
        stroke="var(--ink)"
        stroke-width="2.2"
        stroke-linejoin="round"
        stroke-dasharray={full ? undefined : '3 2.2'}
      />
      {#if full}<path d="M6 7.5 Q7 5 9.5 5" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />{/if}
    </svg>
  {/each}
</div>

<style>
  .lives {
    display: flex;
    gap: 4px;
    padding: 4px 2px;
  }
  .heart {
    display: block;
    overflow: visible;
    transform-origin: 50% 60%;
  }
  .heart.wobble {
    animation: wobble 540ms ease-in-out;
  }
  @keyframes wobble {
    0%,
    100% {
      transform: none;
    }
    20% {
      transform: rotate(-14deg) scale(1.12);
    }
    40% {
      transform: rotate(11deg) scale(1.08);
    }
    60% {
      transform: rotate(-7deg);
    }
    80% {
      transform: rotate(4deg) scale(0.94);
    }
  }
</style>
