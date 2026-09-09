<script lang="ts">
  // Inkling, mascot v3: the original 1930s rubber-hose ink drop (noodle limbs, white mitten gloves, pie-cut eyes,
  // big shoes, kerchief, curled tip), redrawn with a gloss, a ground shadow, a knotted kerchief and thumbed gloves,
  // and built from slots so wardrobe items can be worn (rig.ts, art/items). Deliberately distinct from existing
  // characters: no horns, no bow tie, no white face mask, no ink drips, no sepia. Static and decorative (aria-hidden).
  import type { Snippet } from 'svelte';
  import type { MascotPose } from '../../home/model';
  import { itemById, type Outfit } from '../catalog';
  import { INK, MOUTH, TONGUE, W } from './colors';
  import { RIGS, anchorTransform, type Anchor } from './rig';
  import { ITEM_ART } from './items';
  import Glove from './base/Glove.svelte';
  import Shoe from './base/Shoe.svelte';
  import Kerchief from './base/Kerchief.svelte';
  import Nightcap from './base/Nightcap.svelte';

  let { pose = 'idle', size = 96, outfit = {} }: { pose?: MascotPose; size?: number; outfit?: Outfit } = $props();

  const BODY = 'M80 20 C80 20 38 64 38 98 A42 42 0 0 0 122 98 C122 64 80 20 80 20 Z';
  const rig = $derived(RIGS[pose]);

  /** The equipped item's art for a slot, unless the item is hidden in this pose. */
  function art(slot: keyof Outfit) {
    const id = outfit[slot];
    const item = id ? itemById(id) : undefined;
    if (!item || item.hideIn?.includes(pose)) return null;
    return ITEM_ART[item.id];
  }
  const Hat = $derived(art('hat'));
  const Eyes = $derived(art('eyes'));
  const Neck = $derived(art('neck'));
  const Gloves = $derived(art('gloves'));
  const Shoes = $derived(art('shoes'));
  const Held = $derived(rig.held ? art('held') : null);
  const worn = $derived(
    Object.entries(outfit)
      .map(([, id]) => id)
      .join(' '),
  );
</script>

{#snippet at(a: Anchor, part: Snippet)}
  <g transform={anchorTransform(a)}>{@render part()}</g>
{/snippet}

{#snippet limbs(d: string)}
  <path {d} fill="none" stroke={INK} stroke-width="5.5" stroke-linecap="round" />
{/snippet}

{#snippet pupil(cx: number, cy: number)}
  <ellipse {cx} {cy} rx="6" ry="9.5" fill={INK} />
  <path d="M{cx} {cy} L{cx + 7} {cy - 5} L{cx + 2} {cy - 11} Z" fill={W} />
{/snippet}

{#snippet shoe()}
  {#if Shoes}<Shoes />{:else}<Shoe />{/if}
{/snippet}
{#snippet glove()}
  {#if Gloves}<Gloves />{:else}<Glove />{/if}
{/snippet}
{#snippet neck()}
  {#if Neck}<Neck />{:else}<Kerchief />{/if}
{/snippet}
{#snippet hat()}
  {#if Hat}<Hat />{:else if pose === 'sleeping'}<Nightcap />{/if}
{/snippet}
{#snippet eyewear()}
  {#if Eyes}<Eyes />{/if}
{/snippet}
{#snippet held()}
  {#if Held}<Held />{/if}
{/snippet}

{#snippet face()}
  {#if pose === 'idle'}
    <ellipse cx="66" cy="82" rx="12" ry="16" fill={W} />
    <ellipse cx="94" cy="82" rx="12" ry="16" fill={W} />
    {@render pupil(68, 85)}
    {@render pupil(96, 85)}
    <path d="M62 102 Q80 126 98 102 Q80 109 62 102 Z" fill={MOUTH} stroke={W} stroke-width="2.5" stroke-linejoin="round" />
    <ellipse cx="80" cy="113" rx="6.5" ry="3.5" fill={TONGUE} />
  {:else if pose === 'cheering'}
    <path d="M54 86 Q66 66 78 86" fill="none" stroke={W} stroke-width="5.5" stroke-linecap="round" />
    <path d="M82 86 Q94 66 106 86" fill="none" stroke={W} stroke-width="5.5" stroke-linecap="round" />
    <path d="M60 98 Q80 136 100 98 Q80 106 60 98 Z" fill={MOUTH} stroke={W} stroke-width="2.5" stroke-linejoin="round" />
    <ellipse cx="80" cy="114" rx="8" ry="4.5" fill={TONGUE} />
  {:else if pose === 'thinking'}
    <ellipse cx="66" cy="80" rx="12" ry="17" fill={W} />
    <ellipse cx="94" cy="84" rx="12" ry="14" fill={W} />
    {@render pupil(62, 72)}
    {@render pupil(92, 88)}
    <path d="M80 84 A14 14 0 0 1 108 84 Z" fill={INK} />
    <path d="M56 58 Q66 52 77 56" fill="none" stroke={W} stroke-width="3.5" stroke-linecap="round" />
    <path d="M62 108 q6 -5 12 0 t12 0" fill="none" stroke={W} stroke-width="3" stroke-linecap="round" />
  {:else if pose === 'sleeping'}
    <path d="M55 84 Q66 94 77 84" fill="none" stroke={W} stroke-width="4.5" stroke-linecap="round" />
    <path d="M83 84 Q94 94 105 84" fill="none" stroke={W} stroke-width="4.5" stroke-linecap="round" />
    <ellipse cx="80" cy="108" rx="4.5" ry="5.5" fill={MOUTH} stroke={W} stroke-width="2" />
  {:else}
    <ellipse cx="66" cy="86" rx="12" ry="14" fill={W} />
    <ellipse cx="94" cy="86" rx="12" ry="14" fill={W} />
    {@render pupil(70, 90)}
    {@render pupil(91, 90)}
    <path d="M50 70 L80 82 L80 70 Z M110 70 L80 82 L80 70 Z" fill={INK} />
    <rect x="64" y="104" width="32" height="11" rx="4" fill={W} stroke={INK} stroke-width="1.5" />
    <path d="M72 104 V115 M80 104 V115 M88 104 V115 M64 109.5 H96" stroke={INK} stroke-width="1.5" />
  {/if}
{/snippet}

{#snippet effects()}
  {#if pose === 'idle'}
    <path d="M146 46 Q153 54 148 64 M152 40 Q162 52 155 66" fill="none" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {:else if pose === 'cheering'}
    <g fill={INK}>
      <path d="M12 74 L14 82 L22 84 L14 86 L12 94 L10 86 L2 84 L10 82 Z" />
      <path d="M148 18 L150 26 L158 28 L150 30 L148 38 L146 30 L138 28 L146 26 Z" />
      <path d="M144 88 L145.5 93 L150 94 L145.5 95 L144 100 L142.5 95 L138 94 L142.5 93 Z" />
    </g>
  {:else if pose === 'thinking'}
    <path d="M126 22 Q126 10 138 10 Q150 10 150 21 Q150 28 142 31 Q138 33 138 39" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    <circle cx="138" cy="48" r="3.5" fill={INK} />
  {:else if pose === 'sleeping'}
    <g fill="none" stroke={INK} stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 46 H24 L14 56 H24" />
      <path d="M26 20 H40 L26 34 H40" />
    </g>
  {:else}
    <path d="M14 70 H24 M10 80 H22 M140 58 H152 M142 68 H156" stroke={INK} stroke-width="2.5" stroke-linecap="round" />
  {/if}
{/snippet}

<svg
  class="mascot"
  viewBox="0 0 160 180"
  width={size}
  height={(size * 180) / 160}
  aria-hidden="true"
  data-pose={pose}
  data-outfit={worn}
>
  <!-- shadow -->
  {#if pose === 'cheering'}
    <ellipse cx="80" cy="174" rx="26" ry="3.5" fill={INK} opacity="0.18" />
  {:else}
    <ellipse cx="80" cy="171" rx={pose === 'fighting' ? 52 : 38} ry="4.5" fill={INK} opacity="0.18" />
  {/if}

  <g transform={rig.body}>
    <!-- legs, shoes, arms -->
    {#if pose === 'cheering'}
      {@render limbs('M72 136 C64 148 54 150 46 146 M88 136 C96 148 106 150 114 146')}
    {:else if pose === 'fighting'}
      {@render limbs('M70 136 C64 150 54 158 46 164 M90 136 C96 150 106 158 114 164')}
    {:else}
      {@render limbs('M72 136 C71 150 68 157 65 162 M88 136 C90 150 94 157 97 162')}
    {/if}
    {@render at(rig.footL, shoe)}
    {@render at(rig.footR, shoe)}
    {#if pose === 'idle'}
      {@render limbs('M42 104 C24 104 22 120 38 124 M118 102 C134 96 138 78 134 64')}
    {:else if pose === 'cheering'}
      {@render limbs('M42 100 C28 86 22 66 28 48 M118 100 C132 86 138 66 132 48')}
    {:else if pose === 'thinking'}
      {@render limbs('M42 104 C24 104 22 120 38 124 M118 102 C138 110 126 132 104 120')}
    {:else if pose === 'sleeping'}
      {@render limbs('M42 104 C32 116 34 128 33 136 M118 104 C128 116 126 128 127 136')}
    {:else}
      {@render limbs('M44 108 C30 112 26 98 34 86 M116 104 C132 106 138 92 130 78')}
    {/if}

    <!-- curl (hidden under any hat, and the nightcap), body, gloss, face -->
    {#if !Hat && pose !== 'sleeping'}
      <path d="M80 24 C82 10 98 6 100 16 C101 24 91 26 91 19" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
    {/if}
    <path d={BODY} fill={INK} />
    <path d="M44 104 C42 90 46 76 53 66" fill="none" stroke={W} stroke-width="3" stroke-linecap="round" opacity="0.35" />
    <circle cx="45" cy="113" r="1.8" fill={W} opacity="0.35" />
    {@render face()}

    <!-- slots -->
    {@render at(rig.eyes, eyewear)}
    {@render at(rig.neck, neck)}
    {@render at(rig.head, hat)}
    {#if rig.held}{@render at(rig.held, held)}{/if}
    {@render at(rig.handL, glove)}
    {@render at(rig.handR, glove)}
  </g>

  <!-- effects: a light halo first (dark mode only) so they stay visible outside the spotlight -->
  <g class="halo">{@render effects()}</g>
  {@render effects()}
</svg>

<style>
  .mascot {
    flex: none;
    display: block;
    /* The round dark-mode spotlight must not clip the corner effects ("?", Z z, sparkles). */
    overflow: visible;
  }
  /* Dark mode: the black character stands in a halftone spotlight of the reward color, like a night-edition panel. */
  :global(:root[data-mode='dark']) .mascot {
    background:
      radial-gradient(rgb(0 0 0 / 0.18) 20%, transparent 22%) 0 0 / 8px 8px,
      radial-gradient(ellipse 50% 46% at 50% 54%, var(--reward) 98%, transparent 100%);
    border-radius: 50%;
  }
  .halo {
    display: none;
  }
  :global(:root[data-mode='dark']) .halo {
    display: inline;
  }
  .halo :global(*) {
    stroke: #f3ecd9;
    stroke-width: 7px;
    stroke-linejoin: round;
  }
</style>
