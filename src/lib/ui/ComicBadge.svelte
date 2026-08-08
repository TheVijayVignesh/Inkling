<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    tone?: 'reward' | 'info' | 'boss' | 'plain';
    tilt?: boolean;
    children: Snippet;
  }

  // Text is always ink; boss red is a fill only (ink on #E63946 measures 4.53:1).
  let { tone = 'reward', tilt = false, children }: Props = $props();
</script>

<span class="comic-badge {tone}" class:tilt>{@render children()}</span>

<style>
  .comic-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: 2px 2px 0 var(--line);
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 13px;
    line-height: 1.3;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--ink);
    white-space: nowrap;
  }
  .reward {
    color: var(--on-fill);
    background: var(--reward);
  }
  .info {
    color: var(--on-fill);
    background: var(--info);
  }
  .boss {
    color: var(--on-fill);
    background: var(--boss);
  }
  .plain {
    color: var(--ink);
    background: var(--panel);
  }
  .tilt {
    transform: rotate(-3deg);
  }
</style>
