<script lang="ts" module>
  // "The Grand Lobby": the Porter's arena. An art-deco hotel lobby in teal and gold: sunburst fans on the walls, brass
  // lift doors with a dial, a revolving luggage rack whose shelves turn on their own, potted palms and a diamond
  // marble floor. Pale teal by day, deep lagoon at night. Fixed colors: they belong to this arena, not the theme.
  export const LOBBY = {
    light: { wall: '#cfe8e4', panel: '#b4dad4', line: '#1f5751', gold: '#d6ab45', lift: '#c8a050', floorA: '#eef3ef', floorB: '#bfd6d0', palm: '#4f8a5f', pot: '#b36b45', cases: ['#9c3d3d', '#3d5a9c', '#8a6a3a'] },
    dark: { wall: '#10302f', panel: '#164040', line: '#051514', gold: '#b88d34', lift: '#8f7236', floorA: '#1d3a38', floorB: '#122826', palm: '#2c5238', pot: '#6e3f28', cases: ['#6b2a2a', '#2a3d6b', '#5f4826'] },
  };
</script>

<script lang="ts">
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const uid = $props.id();
  const c = $derived(LOBBY[mode]);
</script>

{#snippet fan(x: number)}
  <g stroke={c.gold} stroke-width="3" fill="none">
    {#each [-60, -36, -12, 12, 36, 60] as a}<path d="M{x} 150 l{Math.sin((a * Math.PI) / 180) * 80} {-Math.cos((a * Math.PI) / 180) * 80}" />{/each}
    <path d="M{x - 30} 150 a30 30 0 0 1 60 0" />
  </g>
{/snippet}

{#snippet palm(x: number)}
  <path d="M{x - 14} 214 L{x - 10} 190 H{x + 10} L{x + 14} 214 Z" fill={c.pot} stroke={c.line} stroke-width="2" />
  <path d="M{x} 190 V120" stroke={c.line} stroke-width="4" />
  {#each [[-40, -10], [-34, 16], [40, -8], [34, 18], [0, -30]] as [dx, dy]}
    <path d="M{x} 122 Q{x + dx / 2} {122 + dy - 16} {x + dx} {122 + dy + 10}" fill="none" stroke={c.palm} stroke-width="8" stroke-linecap="round" />
  {/each}
{/snippet}

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="grand-lobby" data-mode={mode}>
  <defs>
    <pattern id="{uid}-marble" width="60" height="30" patternUnits="userSpaceOnUse">
      <rect width="60" height="30" fill={c.floorA} /><path d="M0 15 L30 0 L60 15 L30 30 Z" fill={c.floorB} />
    </pattern>
  </defs>
  <rect width="1200" height="260" fill={c.wall} />
  {#each [60, 360, 840, 1140] as x}<rect x={x - 50} y="20" width="100" height="190" fill={c.panel} stroke={c.line} stroke-width="1.5" />{/each}
  {@render fan(250)}
  {@render fan(950)}
  <!-- Brass lift doors with the floor dial. -->
  <rect x="530" y="70" width="140" height="144" fill={c.lift} stroke={c.line} stroke-width="4" />
  <path d="M600 70 V214 M546 86 V200 M654 86 V200" stroke={c.line} stroke-width="2" />
  <path d="M560 54 a40 40 0 0 1 80 0 Z" fill={c.gold} stroke={c.line} stroke-width="3" />
  <path d="M600 54 l-18 -18" stroke={c.line} stroke-width="3" stroke-linecap="round" />
  <!-- The revolving luggage rack. -->
  <g stroke={c.line} stroke-width="2">
    <path d="M780 214 V110" stroke-width="5" />
    <ellipse cx="780" cy="150" rx="56" ry="8" fill={c.gold} />
    <ellipse cx="780" cy="190" rx="56" ry="8" fill={c.gold} />
    <rect x="736" y="124" width="30" height="22" rx="3" fill={c.cases[0]} />
    <rect x="790" y="128" width="34" height="18" rx="3" fill={c.cases[1]} />
    <rect x="750" y="166" width="40" height="20" rx="3" fill={c.cases[2]} />
  </g>
  {@render palm(160)}
  {@render palm(1060)}
  <rect y="214" width="1200" height="46" fill="url(#{uid}-marble)" />
  <path d="M0 214 H1200" stroke={c.gold} stroke-width="4" />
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
