<script lang="ts">
  // Inkling: original ink-drop mascot. Static poses only (no animation). Decorative: state is always also given in text.
  import type { MascotPose } from '../home/model';

  let { pose = 'idle', size = 96 }: { pose?: MascotPose; size?: number } = $props();
</script>

<svg
  class="mascot"
  viewBox="0 0 120 120"
  width={size}
  height={size}
  aria-hidden="true"
  data-pose={pose}
>
  <!-- Arms first, so the body covers the shoulders. -->
  <g fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round">
    {#if pose === 'cheering'}
      <path d="M28 76 Q12 62 14 44" />
      <path d="M92 76 Q108 62 106 44" />
    {:else if pose === 'thinking'}
      <path d="M26 86 Q14 94 16 104" />
      <path d="M94 80 Q114 68 104 52" />
    {:else}
      <path d="M26 86 Q14 94 16 104" />
      <path d="M94 86 Q106 94 104 104" />
    {/if}
  </g>

  <path d="M60 8 C60 8 22 50 22 76 A38 38 0 0 0 98 76 C98 50 60 8 60 8 Z" fill="var(--ink)" />
  <ellipse cx="42" cy="54" rx="3.5" ry="7" transform="rotate(30 42 54)" fill="var(--panel)" />

  <g fill="var(--panel)" stroke="var(--panel)" stroke-linecap="round">
    {#if pose === 'idle'}
      <ellipse cx="47" cy="74" rx="7" ry="9" stroke="none" />
      <ellipse cx="73" cy="74" rx="7" ry="9" stroke="none" />
      <circle cx="48" cy="76" r="3.5" fill="var(--ink)" stroke="none" />
      <circle cx="74" cy="76" r="3.5" fill="var(--ink)" stroke="none" />
      <path d="M52 94 Q60 101 68 94" fill="none" stroke-width="3" />
    {:else if pose === 'cheering'}
      <path d="M40 76 Q47 66 54 76" fill="none" stroke-width="3.5" />
      <path d="M66 76 Q73 66 80 76" fill="none" stroke-width="3.5" />
      <path d="M49 88 Q60 106 71 88 Z" stroke-width="2" stroke-linejoin="round" />
    {:else if pose === 'thinking'}
      <ellipse cx="47" cy="74" rx="7" ry="9" stroke="none" />
      <ellipse cx="73" cy="74" rx="7" ry="9" stroke="none" />
      <circle cx="50" cy="70" r="3.5" fill="var(--ink)" stroke="none" />
      <circle cx="76" cy="70" r="3.5" fill="var(--ink)" stroke="none" />
      <path d="M53 96 L67 93" fill="none" stroke-width="3" />
    {:else}
      <path d="M40 75 Q47 81 54 75" fill="none" stroke-width="3.5" />
      <path d="M66 75 Q73 81 80 75" fill="none" stroke-width="3.5" />
      <circle cx="60" cy="95" r="3.5" stroke="none" />
    {/if}
  </g>

  {#if pose === 'cheering'}
    <g fill="var(--ink)">
      <path d="M12 22 L14 30 L22 32 L14 34 L12 42 L10 34 L2 32 L10 30 Z" />
      <path d="M108 22 L110 30 L118 32 L110 34 L108 42 L106 34 L98 32 L106 30 Z" />
    </g>
  {:else if pose === 'thinking'}
    <path
      d="M98 18 Q98 8 108 8 Q118 8 118 17 Q118 23 111 26 Q108 27.5 108 32"
      fill="none"
      stroke="var(--ink)"
      stroke-width="4"
      stroke-linecap="round"
    />
    <circle cx="108" cy="40" r="2.8" fill="var(--ink)" />
  {:else if pose === 'sleeping'}
    <g fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M90 34 H100 L90 44 H100" />
      <path d="M104 12 H116 L104 24 H116" />
    </g>
  {/if}
</svg>

<style>
  .mascot {
    flex: none;
    display: block;
  }
</style>
