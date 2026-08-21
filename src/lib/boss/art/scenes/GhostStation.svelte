<script lang="ts" module>
  // "The Ghost Station": the Twin Conductor's arena. A disused underground platform in mauve tile: an enamel sign for
  // SINGLETON ST., a dark tunnel mouth, a row of turnstiles, and a crowd of pale passengers all holding the same brass
  // token. Mauve by day, plum-dark at night with the ghosts glowing. Fixed colors: they belong to this arena.
  export const STATION = {
    light: { wall: '#f1e1ea', tile: '#e4cbd8', line: '#5e3550', sign: '#5e3550', signText: '#f1e1ea', tunnel: '#3a2234', ghost: '#ffffff', token: '#c79a3a', floor: '#d9c2cf', gate: '#8a6a80' },
    dark: { wall: '#24131f', tile: '#2e1a29', line: '#0e070c', sign: '#5e3550', signText: '#f1e1ea', tunnel: '#0c0509', ghost: '#cfe0e8', token: '#c79a3a', floor: '#1a0e17', gate: '#4a3245' },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(STATION[mode]);
</script>

{#snippet ghost(x: number, h: number)}
  <path d="M{x - 12} 214 V{214 - h + 14} C{x - 12} {214 - h} {x + 12} {214 - h} {x + 12} {214 - h + 14} V214 L{x + 6} 208 L{x} 214 L{x - 6} 208 Z" fill={c.ghost} opacity="0.55" stroke={c.line} stroke-width="1.5" />
  <circle cx={x - 4} cy={214 - h + 14} r="2" fill={c.line} /><circle cx={x + 4} cy={214 - h + 14} r="2" fill={c.line} />
  <circle cx={x + 12} cy={214 - h + 32} r="4" fill={c.token} stroke={c.line} stroke-width="1.2" />
{/snippet}

{#snippet turnstile(x: number)}
  <rect x={x - 14} y="178" width="28" height="36" rx="4" fill={c.gate} stroke={c.line} stroke-width="2" />
  <path d="M{x} 186 L{x - 24} 192 M{x} 186 L{x + 22} 196" stroke={c.line} stroke-width="4" stroke-linecap="round" />
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="ghost-station" data-mode={mode}>
  <defs>
    <pattern id="{uid}-tiles" width="24" height="12" patternUnits="userSpaceOnUse">
      <rect width="24" height="12" fill={c.wall} />
      <path d="M0 12 H24 M12 0 V6 M0 6 H24 M0 6 V12 M24 6 V12" stroke={c.tile} stroke-width="1.5" />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill="url(#{uid}-tiles)" />
  <!-- Tunnel mouth. -->
  <path d="M480 214 V110 C480 40 720 40 720 110 V214 Z" fill={c.tunnel} stroke={c.line} stroke-width="5" />
  <path d="M520 214 L560 150 M680 214 L640 150" stroke={c.gate} stroke-width="3" />
  <!-- Enamel station sign. -->
  <rect x="160" y="40" width="220" height="44" rx="22" fill={c.sign} stroke={c.line} stroke-width="3" />
  <text x="270" y="70" text-anchor="middle" font-size="20" font-family="Bangers, Impact, sans-serif" fill={c.signText}>SINGLETON ST.</text>
  <rect x="820" y="40" width="220" height="44" rx="22" fill={c.sign} stroke={c.line} stroke-width="3" />
  <text x="930" y="70" text-anchor="middle" font-size="20" font-family="Bangers, Impact, sans-serif" fill={c.signText}>ONE AT A TIME</text>
  {#each [400, 430, 760, 790, 820] as x, i}{@render ghost(x, 64 + (i % 2) * 10)}{/each}
  {@render turnstile(320)}{@render turnstile(880)}
  <path d="M0 214 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  <path d="M0 220 H1200" stroke={c.token} stroke-width="3" stroke-dasharray="20 14" />
</svg>

<style>
  .scene {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
</style>
