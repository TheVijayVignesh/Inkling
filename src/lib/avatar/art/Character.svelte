<script lang="ts">
  // Inkling, mascot v3: the original 1930s rubber-hose ink drop (noodle limbs, white mitten gloves, pie-cut eyes,
  // big shoes, kerchief, curled tip), redrawn with a gloss, a ground shadow, a knotted kerchief and thumbed gloves,
  // and built from slots so wardrobe items can be worn (rig.ts, art/items). Deliberately distinct from existing
  // characters: no horns, no bow tie, no white face mask, no ink drips, no sepia. Static and decorative (aria-hidden).
  // The tour's guide moves it: `motion` (gesture.ts) replaces the pose's rig and limb curves for one moment of a
  // walk or a gesture (with its face: where the eyes look, the mouth, a blink), `effects` false leaves out the
  // pose's corner marks and `spotlight` false the dark-mode disc behind it; `pose` then only picks the face.
  // `view` "back" is the same drop seen from behind (the tour's guide turning to a door): no face, the kerchief's
  // knot at the nape, the backs of the gloves, the heels of the shoes, and the curl and gloss on the other side.
  import type { Snippet } from 'svelte';
  import type { MascotPose } from '../../home/model';
  import { itemById, type Outfit } from '../catalog';
  import { INK, MOUTH, TONGUE, W } from './colors';
  import { RIGS, anchorTransform, heldAnchor, heldMotion, type Anchor } from './rig';
  import type { BodyMotion } from './gesture';
  import { ITEM_ART } from './items';
  import Glove from './base/Glove.svelte';
  import PointGlove from './base/PointGlove.svelte';
  import Shoe from './base/Shoe.svelte';
  import Kerchief from './base/Kerchief.svelte';
  import Nightcap from './base/Nightcap.svelte';
  import Pattern from './Pattern.svelte';
  import Companion from './companions/Companion.svelte';
  import { BODY_COLOURS } from './looks';
  import { RED, REWARD } from './colors';

  let {
    pose = 'idle',
    size = 96,
    outfit = {},
    motion: moving,
    effects: marksShown = true,
    spotlight = true,
    view = 'front',
  }: { pose?: MascotPose; size?: number; outfit?: Outfit; motion?: BodyMotion; effects?: boolean; spotlight?: boolean; view?: 'front' | 'back' } = $props();
  const back = $derived(view === 'back');
  /** From behind, what leans one way leans the other (the curl, the gloss), and a glove shows its other side. */
  const mirror = $derived(back ? 'translate(160 0) scale(-1 1)' : undefined);
  const turned = (a: Anchor): Anchor => (back ? { ...a, flip: !a.flip } : a);
  /** The moving face (the tour's guide); undefined for the still poses, which draw their own. */
  const live = $derived(moving?.face);
  /** The eyes, and a little of the whole face, shift the way the guide is looking. */
  const gaze = $derived((live?.look ?? 0) * 3);

  const BODY = 'M80 20 C80 20 38 64 38 98 A42 42 0 0 0 122 98 C122 64 80 20 80 20 Z';
  const rig = $derived(moving?.rig ?? RIGS[pose]);
  // Unique per instance: many mascots share a page, and gradient/clip ids must not collide.
  const uid = $props.id();

  // Looks (body colour, pattern, eyes, companion): drawn here, by id. An unknown id draws the default.
  const colour = $derived(outfit.body ? BODY_COLOURS[outfit.body] : undefined);
  const bodyFill = $derived(colour?.light ? `url(#${uid}-ink)` : (colour?.fill ?? INK));
  const pattern = $derived(outfit.pattern);
  const look = $derived(outfit.face);
  /** Face lines (closed eyes, brows, mouth edge) are white on ink, ink on pale metallic inks. */
  const lineW = $derived(colour?.pale ? INK : W);
  const pupilStyle = $derived(look === 'face-hearts' || look === 'face-stars' || look === 'face-button' || look === 'face-sparkle' ? look : null);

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
  // Held item: placed by how it hangs (grip, hang, float), with a settle on every pose change and a small idle loop.
  const hold = $derived(itemById(outfit.held)?.hold ?? 'grip');
  const heldAt = $derived(heldAnchor(pose, hold));
  const Held = $derived(heldAt ? art('held') : null);
  const motion = $derived(heldMotion(pose, hold));
  /** Outer eye corners per pose (left x, y, right x, y), for lashes. */
  const LASHES: Record<MascotPose, [number, number, number, number]> = {
    idle: [56, 72, 104, 72],
    cheering: [55, 84, 105, 84],
    thinking: [56, 70, 104, 76],
    sleeping: [56, 84, 104, 84],
    fighting: [56, 78, 104, 78],
  };
  // Precious metals (gold, silver ink): sheen, glint, sparkles and glow. Timings are random per instance so two
  // mascots on one page never glint or twinkle in step; sparkles are dropped at small sizes (they turn into noise).
  const metal = $derived(colour?.metal);
  const sparkles = $derived(size >= 64);
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const glintMs = Math.round(rnd(9000, 14000));
  const glintDelay = -Math.round(rnd(0, glintMs));
  /** Sparkles: [x, y, scale, period ms]; periods are coprime-ish so the pattern never visibly repeats. */
  const SPARKS: [number, number, number, number][] = [
    [54, 56, 1.5, 5300],
    [117, 90, 1.2, 6700],
    [114, 124, 1.05, 7900],
    [26, 34, 1.35, 9100],
    [138, 126, 1.1, 10300],
    [106, 44, 0.9, 11700],
  ];
  const sparkDelays = SPARKS.map(([, , , ms]) => -Math.round(rnd(0, ms)));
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
  {#if pupilStyle === 'face-hearts'}
    <path d="M{cx} {cy + 7} C{cx - 10} {cy} {cx - 7} {cy - 9} {cx} {cy - 4} C{cx + 7} {cy - 9} {cx + 10} {cy} {cx} {cy + 7} Z" fill={RED} stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
    <circle cx={cx - 3} cy={cy - 3} r="1.5" fill={W} />
  {:else if pupilStyle === 'face-stars'}
    <path d="M{cx} {cy - 9} L{cx + 2.6} {cy - 3} L{cx + 8.5} {cy - 2.6} L{cx + 4} {cy + 1.6} L{cx + 5.3} {cy + 8} L{cx} {cy + 4.6} L{cx - 5.3} {cy + 8} L{cx - 4} {cy + 1.6} L{cx - 8.5} {cy - 2.6} L{cx - 2.6} {cy - 3} Z" fill={REWARD} stroke={INK} stroke-width="1.6" stroke-linejoin="round" />
  {:else if pupilStyle === 'face-button'}
    <circle {cx} {cy} r="6.5" fill={INK} />
    <circle cx={cx + 2.5} cy={cy - 2.5} r="2.2" fill={W} />
  {:else if pupilStyle === 'face-sparkle'}
    <ellipse {cx} {cy} rx="7.5" ry="10.5" fill={INK} />
    <circle cx={cx + 2.5} cy={cy - 4} r="3.2" fill={W} />
    <circle cx={cx - 3} cy={cy + 4.5} r="1.6" fill={W} />
    <path d="M{cx - 3} {cy - 6} l1 -2.5 l1 2.5 l2.5 1 l-2.5 1 l-1 2.5 l-1 -2.5 l-2.5 -1 Z" fill={W} />
  {:else}
    <ellipse {cx} {cy} rx="6" ry="9.5" fill={INK} />
    <path d="M{cx} {cy} L{cx + 7} {cy - 5} L{cx + 2} {cy - 11} Z" fill={W} />
  {/if}
{/snippet}

{#snippet white(cx: number, cy: number, rx: number, ry: number)}
  <ellipse {cx} {cy} {rx} {ry} fill={W} stroke={colour?.pale ? INK : 'none'} stroke-width="2" />
{/snippet}

<!-- Face marks drawn in every pose: lashes at the outer corner of each eye (open or closed), blush on the cheeks. -->
{#snippet marks()}
  {#if look === 'face-blush'}
    <ellipse cx="50" cy="104" rx="7" ry="4" fill={TONGUE} opacity="0.8" />
    <ellipse cx="110" cy="104" rx="7" ry="4" fill={TONGUE} opacity="0.8" />
  {:else if look === 'face-lashes'}
    {@const at = LASHES[pose]}
    <g stroke={lineW} stroke-width="2.6" stroke-linecap="round" fill="none">
      <path d="M{at[0]} {at[1]} l-6 -4 M{at[0] + 1} {at[1] + 5} l-7 0" />
      <path d="M{at[2]} {at[3]} l6 -4 M{at[2] - 1} {at[3] + 5} l7 0" />
    </g>
  {/if}
{/snippet}

{#snippet shoe()}
  {#if Shoes}<Shoes />{:else}<Shoe />{/if}
{/snippet}
{#snippet glove()}
  {#if Gloves}<Gloves />{:else}<Glove />{/if}
{/snippet}
{#snippet heel()}
  <!-- a shoe from behind: the round back of it and the heel block -->
  <ellipse cx="0" cy="-1" rx="10.5" ry="7.5" fill={INK} />
  <rect x="-8" y="1" width="16" height="6.5" rx="2" fill={INK} />
  <path d="M-6 -4 Q0 -7 6 -4" fill="none" stroke={W} stroke-width="1.2" stroke-linecap="round" opacity="0.55" />
{/snippet}
{#snippet knot()}
  <!-- the kerchief from behind: its band round the neck and the knot with two short ends -->
  <path d="M-21 -1 Q0 7 21 -1" fill="none" stroke={INK} stroke-width="9" stroke-linecap="round" />
  <path d="M-21 -1 Q0 7 21 -1" fill="none" stroke={REWARD} stroke-width="5" stroke-linecap="round" />
  <g fill={REWARD} stroke={INK} stroke-width="2" stroke-linejoin="round">
    <path d="M-2 5 L-9 18 L-1 14 Z" />
    <path d="M2 5 L9 17 L1 13 Z" />
    <circle cx="0" cy="4" r="4.5" />
  </g>
{/snippet}
{#snippet pointer()}
  {#if moving?.point}<PointGlove />{:else}{@render glove()}{/if}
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

{#snippet face()}
  {#if pose === 'idle' && live}
    <!-- the guide's face: the idle one, with eyes that look and blink and a mouth that opens and shuts -->
    {#if live.blink}
      <path d="M55 82 Q66 91 77 82" fill="none" stroke={lineW} stroke-width="4.5" stroke-linecap="round" />
      <path d="M83 82 Q94 91 105 82" fill="none" stroke={lineW} stroke-width="4.5" stroke-linecap="round" />
    {:else if live.oh}
      <!-- falling: the eyes wide, the pupils small in the middle of them -->
      {@render white(65, 81, 13.5, 18)}
      {@render white(95, 81, 13.5, 18)}
      <circle cx="66" cy="83" r="4.6" fill={INK} />
      <circle cx="96" cy="83" r="4.6" fill={INK} />
      <circle cx="67.6" cy="81.4" r="1.6" fill={W} />
      <circle cx="97.6" cy="81.4" r="1.6" fill={W} />
    {:else}
      {@render white(66, 82, 12, 16)}
      {@render white(94, 82, 12, 16)}
      {@render pupil(68 + gaze, 85)}
      {@render pupil(96 + gaze, 85)}
    {/if}
    {#if live.oh}
      <ellipse cx="80" cy="108" rx="5" ry="6.5" fill={MOUTH} stroke={lineW} stroke-width="2.5" />
    {:else}
      <path d="M62 102 Q80 {110 + 16 * live.mouth} 98 102 Q80 {105 + 4 * live.mouth} 62 102 Z" fill={MOUTH} stroke={lineW} stroke-width="2.5" stroke-linejoin="round" />
      {#if live.mouth > 0.3}<ellipse cx="80" cy={106 + 7 * live.mouth} rx={6.5 * live.mouth} ry={3.5 * live.mouth} fill={TONGUE} />{/if}
    {/if}
  {:else if pose === 'idle'}
    {@render white(66, 82, 12, 16)}
    {@render white(94, 82, 12, 16)}
    {@render pupil(68, 85)}
    {@render pupil(96, 85)}
    <path d="M62 102 Q80 126 98 102 Q80 109 62 102 Z" fill={MOUTH} stroke={lineW} stroke-width="2.5" stroke-linejoin="round" />
    <ellipse cx="80" cy="113" rx="6.5" ry="3.5" fill={TONGUE} />
  {:else if pose === 'cheering'}
    <path d="M54 86 Q66 66 78 86" fill="none" stroke={lineW} stroke-width="5.5" stroke-linecap="round" />
    <path d="M82 86 Q94 66 106 86" fill="none" stroke={lineW} stroke-width="5.5" stroke-linecap="round" />
    <path d="M60 98 Q80 136 100 98 Q80 106 60 98 Z" fill={MOUTH} stroke={lineW} stroke-width="2.5" stroke-linejoin="round" />
    <ellipse cx="80" cy="114" rx="8" ry="4.5" fill={TONGUE} />
  {:else if pose === 'thinking'}
    {@render white(66, 80, 12, 17)}
    {@render white(94, 84, 12, 14)}
    {@render pupil(62, 72)}
    {@render pupil(92, 88)}
    <!-- the half-closed lid is body-coloured (it read as a black patch on coloured inks) -->
    <path d="M80 84 A14 14 0 0 1 108 84 Z" fill={colour ? (colour.light ? colour.fill : bodyFill) : INK} stroke={colour ? INK : 'none'} stroke-width="2" />
    <path d="M56 58 Q66 52 77 56" fill="none" stroke={lineW} stroke-width="3.5" stroke-linecap="round" />
    <path d="M62 108 q6 -5 12 0 t12 0" fill="none" stroke={lineW} stroke-width="3" stroke-linecap="round" />
  {:else if pose === 'sleeping'}
    <path d="M55 84 Q66 94 77 84" fill="none" stroke={lineW} stroke-width="4.5" stroke-linecap="round" />
    <path d="M83 84 Q94 94 105 84" fill="none" stroke={lineW} stroke-width="4.5" stroke-linecap="round" />
    <ellipse cx="80" cy="108" rx="4.5" ry="5.5" fill={MOUTH} stroke={lineW} stroke-width="2" />
  {:else}
    {@render white(66, 86, 12, 14)}
    {@render white(94, 86, 12, 14)}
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
  class:bare={!spotlight}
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

  <!-- companion: behind the character, so limbs and held items stay in front -->
  {#if outfit.companion}<Companion id={outfit.companion} {pose} />{/if}

  <g transform={rig.body}>
    {#if metal}
      <!-- a gentle glow round the metal body: a radial fade (no blur filter), breathing slowly -->
      <defs>
        <radialGradient id="{uid}-glow" cx="0.5" cy="0.55" r="0.5">
          <stop offset="0.55" stop-color={metal.glow} stop-opacity="0.55" />
          <stop offset="1" stop-color={metal.glow} stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse class="glow" cx="80" cy="92" rx="60" ry="72" fill="url(#{uid}-glow)" style="animation-delay: {glintDelay}ms" data-metal-glow />
    {/if}
    <!-- legs, shoes, arms -->
    {#if moving}
      {@render limbs(moving.legs)}
    {:else if pose === 'cheering'}
      {@render limbs('M72 136 C64 148 54 150 46 146 M88 136 C96 148 106 150 114 146')}
    {:else if pose === 'fighting'}
      {@render limbs('M70 136 C64 150 54 158 46 164 M90 136 C96 150 106 158 114 164')}
    {:else}
      {@render limbs('M72 136 C71 150 68 157 65 162 M88 136 C90 150 94 157 97 162')}
    {/if}
    {@render at(rig.footL, back ? heel : shoe)}
    {@render at(rig.footR, back ? heel : shoe)}
    {#if moving}
      {@render limbs(moving.arms)}
    {:else if pose === 'idle'}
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
      <g transform={mirror}>
        <path d="M80 24 C82 10 98 6 100 16 C101 24 91 26 91 19" fill="none" stroke={INK} stroke-width={colour ? 7.5 : 5} stroke-linecap="round" />
        {#if colour}<path d="M80 24 C82 10 98 6 100 16 C101 24 91 26 91 19" fill="none" stroke={bodyFill} stroke-width="3.5" stroke-linecap="round" />{/if}
      </g>
    {/if}
    {#if metal}
      <defs>
        <linearGradient id="{uid}-ink" x1="0.1" y1="0" x2="0.9" y2="1">
          {#each metal.sheen as [o, c] (o)}<stop offset={o} stop-color={c} />{/each}
        </linearGradient>
        <linearGradient id="{uid}-glint" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color={metal.shine} stop-opacity="0" />
          <stop offset="0.35" stop-color={metal.shine} stop-opacity="0.55" />
          <stop offset="0.5" stop-color="#ffffff" stop-opacity="1" />
          <stop offset="0.65" stop-color={metal.shine} stop-opacity="0.55" />
          <stop offset="1" stop-color={metal.shine} stop-opacity="0" />
        </linearGradient>
        <clipPath id="{uid}-body"><path d={BODY} /></clipPath>
      </defs>
    {:else if colour?.light}
      <defs>
        <linearGradient id="{uid}-ink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color={colour.light} />
          <stop offset="0.55" stop-color={colour.fill} />
          <stop offset="1" stop-color={colour.fill} />
        </linearGradient>
      </defs>
    {/if}
    <path d={BODY} fill={bodyFill} stroke={colour ? INK : 'none'} stroke-width="3" />
    {#if pattern}<Pattern id={pattern} clip={BODY} uid="{uid}-pat" />{/if}
    {#if metal}
      <!-- the glint: a soft band that sweeps across the body now and then (clipped to it, under the face) -->
      <g clip-path="url(#{uid}-body)" data-metal-glint>
        <g class="glint" style="--glint-ms: {glintMs}ms; animation-delay: {glintDelay}ms">
          <rect x="-18" y="-10" width="34" height="200" fill="url(#{uid}-glint)" transform="rotate(24 0 90)" />
          <rect x="22" y="-10" width="9" height="200" fill="url(#{uid}-glint)" opacity="0.8" transform="rotate(24 0 90)" />
        </g>
      </g>
      <!-- the outline again on top, so the glint never softens the comic edge -->
      <path d={BODY} fill="none" stroke={INK} stroke-width="3" />
    {/if}
    <g transform={mirror}>
      <path d="M44 104 C42 90 46 76 53 66" fill="none" stroke={W} stroke-width="3" stroke-linecap="round" opacity="0.35" />
      <circle cx="45" cy="113" r="1.8" fill={W} opacity="0.35" />
    </g>
    {#if back}
      <!-- nothing on the back of the head -->
    {:else if live}
      <g transform="translate({gaze * 0.8} 0)">{@render face()}{@render marks()}</g>
    {:else}
      {@render face()}
      {@render marks()}
    {/if}

    <!-- slots -->
    {#if !back}{@render at(rig.eyes, eyewear)}{/if}
    {@render at(rig.neck, back ? knot : neck)}
    {@render at(rig.head, hat)}
    {#if heldAt && Held}
      <g transform={anchorTransform(heldAt)} data-held={hold}>
        {#key `${pose} ${outfit.held}`}
          <g class="settle" style="--settle: {motion.settle}deg">
            <g class="life {hold}" style="--amp: {motion.amp}deg; --period: {motion.ms}ms"><Held /></g>
          </g>
        {/key}
      </g>
    {/if}
    {@render at(turned(rig.handL), glove)}
    {@render at(turned(rig.handR), pointer)}
    {#if metal && sparkles}
      <g data-metal-sparkles>
        {#each SPARKS as [x, y, k, ms], i (i)}
          <g transform="translate({x} {y}) scale({k})">
            <path
              class="spark"
              class:still={i === 0 || i === 4}
              d="M0 -7 C0.6 -2 2 -0.6 7 0 C2 0.6 0.6 2 0 7 C-0.6 2 -2 0.6 -7 0 C-2 -0.6 -0.6 -2 0 -7 Z"
              fill={metal.shine}
              stroke={metal.edge}
              stroke-width="0.9"
              stroke-linejoin="round"
              style="animation-duration: {ms}ms; animation-delay: {sparkDelays[i]}ms"
            />
          </g>
        {/each}
      </g>
    {/if}
  </g>

  <!-- effects: a light halo first (dark mode only) so they stay visible outside the spotlight -->
  {#if marksShown}
    <g class="halo">{@render effects()}</g>
    {@render effects()}
  {/if}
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
  /* Where the page is the backdrop (the tour's guide), no disc. */
  :global(:root[data-mode='dark']) .mascot.bare {
    background: none;
  }
  .halo {
    display: none;
  }
  /* Held items pivot on the grip point (their local origin). The settle is a damped swing into the new pose; the
     life loop is a slow sway (grip), a pendulum (hang) or a bob (float), in the timing of the other idle loops. */
  .settle,
  .life {
    transform-box: view-box;
    transform-origin: 0 0;
  }
  .settle {
    animation: settle 900ms ease-out;
  }
  .life {
    animation: sway var(--period) ease-in-out infinite alternate;
  }
  .life.float {
    animation-name: bob;
  }
  @keyframes settle {
    0% {
      transform: rotate(var(--settle));
    }
    30% {
      transform: rotate(calc(var(--settle) * -0.5));
    }
    55% {
      transform: rotate(calc(var(--settle) * 0.22));
    }
    80% {
      transform: rotate(calc(var(--settle) * -0.08));
    }
    100% {
      transform: none;
    }
  }
  @keyframes sway {
    from {
      transform: rotate(calc(var(--amp) * -1));
    }
    to {
      transform: rotate(var(--amp));
    }
  }
  @keyframes bob {
    from {
      transform: rotate(calc(var(--amp) * -1)) translateY(0);
    }
    to {
      transform: rotate(var(--amp)) translateY(-2px);
    }
  }
  /* Precious metals. Only transforms and opacity animate; the glint spends most of its cycle off the body. */
  .glint {
    transform-box: view-box;
    transform: translateX(-90px);
    animation: glint var(--glint-ms) ease-in-out infinite;
  }
  @keyframes glint {
    0% {
      transform: translateX(-90px);
    }
    13% {
      transform: translateX(190px);
    }
    100% {
      transform: translateX(190px);
    }
  }
  .glow {
    opacity: 0.75;
    animation: glow 7s ease-in-out infinite alternate;
  }
  @keyframes glow {
    to {
      opacity: 1;
    }
  }
  .spark {
    transform-box: fill-box;
    transform-origin: center;
    transform: scale(0);
    opacity: 0;
    animation: twinkle 7s ease-in-out infinite;
  }
  @keyframes twinkle {
    0%,
    100% {
      transform: scale(0) rotate(0deg);
      opacity: 0;
    }
    3% {
      transform: scale(1) rotate(20deg);
      opacity: 1;
    }
    7% {
      transform: scale(0.15) rotate(45deg);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .settle,
    .life {
      animation: none;
    }
    .glow {
      animation: none;
    }
    /* A still, good-looking pose: the sheen, the glow, and two sparkles held lit; no glint. */
    .glint {
      animation: none;
      opacity: 0;
    }
    .spark {
      animation: none;
    }
    .spark.still {
      transform: scale(0.85) rotate(20deg);
      opacity: 1;
    }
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
