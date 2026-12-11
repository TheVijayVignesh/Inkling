<script lang="ts">
  // "The Branching Rail Yard": the Stubborn Switchman's arena. Dusk over a yard whose tracks fork like the branches of a
  // tree, a signal gantry with one red and one clear arm, and a little brick signal box with a lit window.
  import { YARD } from './palettes';
  let { mode = 'light' }: { mode?: 'light' | 'dark' } = $props();
  const c = $derived(YARD[mode]);
</script>

<svg class="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene="rail-yard" data-mode={mode}>
  <rect width="1200" height="260" fill={c.sky} />
  <circle cx="980" cy="150" r="60" fill={c.lamp} opacity="0.4" />
  <!-- Tracks forking from one trunk on the left into branches toward the horizon: a tree of rails. -->
  <path d="M0 196 H1200 V220 H0 Z" fill={c.ballast} />
  {#each [[0, 208, 420, 208], [420, 208, 760, 186], [420, 208, 1200, 208], [760, 186, 1200, 176], [760, 186, 1200, 196]] as [x1, y1, x2, y2]}
    <path d="M{x1} {y1 - 4} L{x2} {y2 - 4} M{x1} {y1 + 4} L{x2} {y2 + 4}" stroke={c.rail} stroke-width="3" />
  {/each}
  {#each Array.from({ length: 40 }, (_, i) => i) as i}<path d="M{i * 30 + 6} 202 l4 14" stroke={c.sleeper} stroke-width="5" />{/each}
  <!-- The signal box. -->
  <rect x="70" y="80" width="200" height="116" fill={c.brick} stroke={c.line} stroke-width="5" />
  {#each Array.from({ length: 6 }, (_, i) => i) as r}<path d="M70 {96 + r * 18} H270" stroke={c.brickB} stroke-width="2" />{/each}
  <rect x="96" y="96" width="148" height="44" fill={c.lamp} stroke={c.line} stroke-width="4" />
  {#each [133, 170, 207] as x}<path d="M{x} 96 V140" stroke={c.line} stroke-width="3" />{/each}
  <path d="M56 84 L170 40 L284 84 Z" fill={c.iron} stroke={c.line} stroke-width="5" stroke-linejoin="round" />
  <rect x="150" y="150" width="40" height="46" fill={c.iron} stroke={c.line} stroke-width="3.5" />
  <!-- The signal gantry. -->
  <path d="M520 196 V40 M820 196 V40 M508 46 H832" stroke={c.iron} stroke-width="10" />
  <path d="M520 196 V40 M820 196 V40 M508 46 H832" stroke={c.line} stroke-width="2.5" />
  {#each [[600, 56, 0], [740, 56, -40]] as [x, y, a]}
    <path d="M{x} {y} V120" stroke={c.iron} stroke-width="6" />
    <g transform="rotate({a} {x} {y + 16})">
      <path d="M{x} {y + 10} L{x - 60} {y + 6} L{x - 60} {y + 22} L{x} {y + 20} Z" fill={c.signal} stroke={c.line} stroke-width="3" stroke-linejoin="round" />
      <path d="M{x - 46} {y + 7} V{y + 21}" stroke="#ffffff" stroke-width="6" />
    </g>
    <circle cx={x} cy={y + 34} r="9" fill={a === 0 ? c.signal : c.lamp} stroke={c.line} stroke-width="3" />
  {/each}
  <!-- A buffer stop at the far right. -->
  <path d="M1140 196 V170 H1180 V196" fill="none" stroke={c.line} stroke-width="5" />
  <rect x="1134" y="160" width="52" height="12" rx="3" fill={c.signal} stroke={c.line} stroke-width="3" />
  <path d="M0 220 H1200 V260 H0 Z" fill={c.floor} stroke={c.line} stroke-width="2" />
  {#each Array.from({ length: 30 }, (_, i) => i) as i}<circle cx={i * 41 + 10} cy={232 + (i % 3) * 8} r="3" fill={c.ballast} stroke={c.line} stroke-width="1.2" />{/each}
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
