<script lang="ts">
  // Where the key lands: it wedges sideways in a padlock that will not open. CLANG.
  let { size = 84 }: { size?: number } = $props();
</script>

<svg class="jam" viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
  <path d="M-12 -6 V-18 a12 12 0 0 1 24 0 V-6" fill="none" stroke="#111111" stroke-width="7" />
  <path d="M-12 -6 V-18 a12 12 0 0 1 24 0 V-6" fill="none" stroke="#9aa5ad" stroke-width="3.5" />
  <rect x="-20" y="-8" width="40" height="32" rx="4" fill="#5f7a6b" stroke="#111111" stroke-width="3" />
  <g transform="rotate(-24 0 8)">
    <rect x="-4" y="5" width="44" height="7" fill="#b8862b" stroke="#111111" stroke-width="2" />
    <circle cx="46" cy="8.5" r="8" fill="#b8862b" stroke="#111111" stroke-width="2" />
  </g>
  <path d="M-30 -24 l-8 -8 M-34 0 h-10 M-28 22 l-8 8" stroke="#f2c230" stroke-width="3.5" stroke-linecap="round" />
  <text x="0" y="44" text-anchor="middle" font-size="16" font-family="Bangers, Impact, sans-serif" fill="#f2c230" stroke="#111111" stroke-width="1">CLANG!</text>
</svg>

<style>
  .jam {
    display: block;
    overflow: visible;
    animation: jam 500ms ease-out forwards;
  }
  @keyframes jam {
    0% {
      transform: translateX(-8px) scale(0.6);
      opacity: 0;
    }
    20% {
      transform: translateX(4px) scale(1.05);
      opacity: 1;
    }
    35% {
      transform: translateX(-3px);
    }
    50%,
    75% {
      transform: translateX(0);
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
