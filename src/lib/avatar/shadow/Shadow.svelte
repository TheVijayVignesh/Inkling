<script lang="ts">
  // Shadow: the second, optional character. An original silhouette fighter (no gear by default; everything worn comes
  // from its store), drawn from a skeleton (rig.ts) so gear follows the limbs in every pose. Fixed colours: it looks
  // the same in every theme and mode. Decorative (aria-hidden); the page says the same things in text.
  import type { Component } from 'svelte';
  import type { MascotPose } from '../../home/model';
  import Materials from './Materials.svelte';
  import { provideMaterials, C } from './materials';
  import { skeleton, frameTransform, MUSCLE, type Part, type ShadowPose, type Side } from './rig';
  import { SHADOW_SLOTS, AURA, shadowItem, type ShadowOutfit } from './catalog';
  import { resolvePose, fullSet } from './poses';
  import { GEAR_ART, WEAPON_ART } from './items';
  import Aura from './Aura.svelte';
  import BoneThrone from './props/BoneThrone.svelte';
  import Cloud from './props/Cloud.svelte';
  import RiverDragon from './props/RiverDragon.svelte';
  import BoneChariot from './props/BoneChariot.svelte';
  import ShadowFox from './props/ShadowFox.svelte';

  let {
    pose = 'idle',
    size = 96,
    outfit = {},
    frame,
    flare = false,
    scenery = true,
  }: {
    pose?: MascotPose;
    size?: number;
    outfit?: ShadowOutfit;
    /** An explicit pose (an attack frame from `attackPoseAt`), instead of the one resolved from `pose`. */
    frame?: ShadowPose;
    /** Attacking: the full-set aura flares. */
    flare?: boolean;
    /** False where the page is already the scene (the boss arena): mounts drop their own backdrop. */
    scenery?: boolean;
  } = $props();

  const uid = $props.id();
  provideMaterials(uid);
  const m = (n: string) => `url(#${uid}-${n})`;

  const resolved = $derived(resolvePose(pose, outfit));
  const P = $derived(frame ?? resolved);
  const prop = $derived(frame ? undefined : resolved.prop);
  const ride = $derived(resolved.ride);
  /** The mount's art, drawn in two layers: behind Shadow and in front of it (a chariot's guard, the fox's flank). */
  const MOUNTS = { wukong: Cloud, dragon: RiverDragon, devil: BoneChariot, ninja: ShadowFox } as const;
  const Mount = $derived(ride ? MOUNTS[ride.set] : null);
  /** A mount variation is the same mount recoloured (a hue turn, optionally desaturated or dimmed), as an SVG colour filter. */
  const tint = $derived(ride ? shadowItem(outfit.mount)?.tint : undefined);
  /** Scene scale (the mount's own, times the figure's usual 1.04). */
  const k = $derived(1.04 * (ride?.scale ?? 1));
  /** The fox's nine tails fan wider than the box: its clip leaves them room at the sides (the other mounts stay inside the frame). */
  const clipSpill = $derived(ride?.set === 'ninja' ? 70 : 0);
  const aura = $derived.by(() => {
    const s = fullSet(outfit);
    return s ? AURA[s] : null;
  });
  /** Box around the figure for the aura (joints, head, grip). */
  const box = $derived.by(() => {
    const pts = [sk.head, sk.torso, ...(['near', 'far'] as const).flatMap((s) => Object.values(sk.parts[s]))];
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return { x0: Math.min(...xs) - 6, y0: Math.min(...ys) - 14, x1: Math.max(...xs) + 6, y1: Math.max(...ys) + 8 };
  });
  const weapon = $derived(shadowItem(outfit.weapon));
  /** Planted at rest: the chosen end in the ground (y 171, or the mount's surface), upright. */
  const planted = $derived.by(() => {
    if (!P.planted || !weapon?.plant) return null;
    const tip = weapon.plant.end === 'tip';
    const g = ride?.ground ?? 171;
    return { x: P.planted.x, y: tip ? g - weapon.plant.reach + 2 : g - weapon.plant.reach, rot: tip ? 180 : 0 };
  });
  const sk = $derived(skeleton(P));
  /** Worn armour pieces, drawn back to front in this order on every part. */
  const gear = $derived(
    (['boots', 'armour', 'gauntlets', 'head'] as const)
      .map((s) => outfit[s])
      .filter((id): id is string => !!id && !!GEAR_ART[id])
      .map((id) => GEAR_ART[id]),
  );
  const Weapon = $derived(weapon ? WEAPON_ART[weapon.id] : null);
  const worn = $derived(SHADOW_SLOTS.map((s) => outfit[s]).filter(Boolean).join(' '));
</script>

{#snippet wear(part: Part, side: Side)}
  {#each gear as G}<G {part} {side} />{/each}
{/snippet}

{#snippet segment(part: 'upperArm' | 'forearm' | 'thigh' | 'shin', side: Side)}
  {@const f = sk.parts[side][part]}
  <g transform={frameTransform(f)}>
    <path d={MUSCLE[part]} fill={m('body')} stroke={C.bodyEdge} stroke-width="0.7" />
    {@render wear(part, side)}
  </g>
{/snippet}

{#snippet leg(side: Side)}
  {@render segment('thigh', side)}
  {@render segment('shin', side)}
  <g transform={frameTransform(sk.parts[side].foot)}>
    <path d="M-4.5 -3 L3 -3.5 C8 -2 13 1.5 14.5 4.5 L14.5 6.5 L-6 6.5 Q-6.5 1 -4.5 -3 Z" fill={m('body')} />
    {@render wear('foot', side)}
  </g>
{/snippet}

{#snippet arm(side: Side, W: Component<{ grip?: 'main' | 'off' }> | null, grip: 'main' | 'off')}
  {@render segment('upperArm', side)}
  {@render segment('forearm', side)}
  {@const wf = grip === 'main' ? sk.weapon : sk.offhand}
  {#if W && wf}<g transform={frameTransform(wf)}><W {grip} /></g>{/if}
  <g transform={frameTransform(sk.parts[side].hand)}>
    <path d="M-4 0 L4 0 C6 2 6.5 7 4.5 9 C2 10.5 -2.5 10.5 -4.5 8.5 C-6 6 -5.5 2 -4 0 Z" fill={m('body')} />
    {@render wear('hand', side)}
  </g>
{/snippet}

<svg
  class="shadow"
  viewBox="0 0 160 180"
  width={size}
  height={(size * 180) / 160}
  aria-hidden="true"
  data-pose={pose}
  data-outfit={worn}
  data-ride={ride?.set}
>
  <Materials {uid} />
  {#if !ride || ride.set === 'wukong'}<ellipse cx="80" cy="171" rx="46" ry="4" fill={C.line} opacity="0.28" />{/if}
  <!-- Riding: the mount's art (a dragon's dive, a chariot's ground) stays inside the frame; Shadow and its weapon may not. -->
  {#if tint}<defs><filter id="{uid}-tint" filterUnits="userSpaceOnUse" x="-240" y="-320" width="640" height="720" color-interpolation-filters="sRGB">{#if tint.hue}<feColorMatrix type="hueRotate" values={String(tint.hue)} />{/if}{#if tint.sat !== undefined}<feColorMatrix type="saturate" values={String(tint.sat)} />{/if}{#if tint.dim}<feComponentTransfer><feFuncR type="linear" slope={tint.dim} /><feFuncG type="linear" slope={tint.dim} /><feFuncB type="linear" slope={tint.dim} /></feComponentTransfer>{/if}</filter></defs>{/if}
  {#if ride}<defs><clipPath id="{uid}-frame"><rect x={80 - 80 / k - clipSpill} y="-200" width={160 / k + 2 * clipSpill} height={371 + 9 / k} /></clipPath></defs>{/if}
  <g transform="translate(80 171) scale({k}) translate(-80 -171)">
  {#if Mount && ride}<g clip-path="url(#{uid}-frame)"><g filter={tint ? `url(#${uid}-tint)` : undefined} data-tint={tint ? shadowItem(outfit.mount)?.id : undefined}><Mount pose={ride.pose} layer="back" {flare} {scenery} /></g></g>{/if}
  <g transform={ride ? `translate(0 ${ride.lift.toFixed(2)})` : undefined}>
  <!-- Astride (the fox): the rider rocks gently about the seat in time with the fox's tail sway. -->
  <g class:rock={ride?.astride} style={ride?.astride ? `transform-origin: ${P.pelvis[0]}px ${P.pelvis[1] + 7}px` : undefined}>
  {#if aura}<Aura color={aura} {box} {flare} {uid} />{/if}
  {#if prop === 'throne'}<BoneThrone />{/if}

  <g transform={frameTransform(sk.torso)}>{@render wear('back', 'far')}</g>

  {#if Weapon && planted}
    <g transform={frameTransform(planted)}><Weapon grip="main" /></g>
    {#if weapon?.paired}<g transform="{frameTransform({ ...planted, x: planted.x + 8 })} rotate(8)"><Weapon grip="off" /></g>{/if}
  {/if}

  <g class="far">
    {@render leg('far')}
    {@render arm('far', Weapon && weapon?.paired && P.offhand !== null ? Weapon : null, 'off')}
  </g>

  <g transform={frameTransform(sk.torso)}>
    <path d="M-3.5 -49 L5.5 -49 L6.5 -41 L-4.5 -41 Z" fill={m('body')} />
    <!-- V-shaped torso: broad shoulders and chest, narrow waist. -->
    <path
      d="M-4 -45.5 C4 -46.5 12 -44.5 15 -38.5 C17 -31 13.5 -23 9.5 -15 C9 -9 10 -3 8.5 3 L-9.5 3 C-11 -3 -10 -9 -9 -15 C-13 -23 -16.5 -31 -14.5 -38.5 C-12.5 -43.5 -9.5 -45.5 -4 -45.5 Z"
      fill={m('body')}
    />
    {@render wear('torso', 'near')}
  </g>

  <g transform={frameTransform(sk.head)}>
    <path d="M-8 -2 C-8.5 -8 -4 -11 1 -11 C6.5 -11 9 -7 8.5 -2 C9.5 0 9 2 8 3 C7.5 6 5 9 1 9.5 C-3 10 -7 6 -8 -2 Z" fill={m('body')} />
    {#if !outfit.head || shadowItem(outfit.head)?.showsHair}
      <!-- Swept-back spiky hair: Shadow's own silhouette mark. -->
      <path d="M5 -10 C0 -14.5 -7 -13 -10.5 -9 L-17.5 -12.5 L-12 -6 L-18 -4.5 L-11 -2 L-15 2 L-8.5 1 C-9 -5 -4 -10.5 5 -10 Z" fill={m('body')} />
    {/if}
    <circle cx="5.5" cy="-1.5" r="4.5" fill={m('eyeGlow')} />
    <path d="M3.4 -1.6 L8 -2.4 L7.6 -0.9 Z" fill={C.eye} />
    {@render wear('head', 'near')}
  </g>

  {@render leg('near')}
  {@render arm('near', Weapon && P.weapon !== null ? Weapon : null, 'main')}
  </g>
  </g>
  {#if Mount && ride}<g clip-path="url(#{uid}-frame)"><g filter={tint ? `url(#${uid}-tint)` : undefined}><Mount pose={ride.pose} layer="front" {flare} {scenery} /></g></g>{/if}
  </g>
</svg>

<style>
  .shadow {
    flex: none;
    display: block;
    overflow: visible;
  }
  /* Dark mode: no backdrop shape; a faint cool rim glow keeps the dark figure readable in any scene. */
  :global(:root[data-mode='dark']) .shadow {
    filter: drop-shadow(0 0 1.5px rgb(190 215 255 / 0.55)) drop-shadow(0 0 6px rgb(150 185 255 / 0.18));
  }
  .rock {
    transform-box: view-box;
    animation: rock 2.8s ease-in-out infinite alternate;
  }
  @keyframes rock {
    from {
      transform: rotate(-1.6deg);
    }
    to {
      transform: rotate(1.6deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rock {
      animation: none;
    }
  }
  /* Limbs on the far side sit in shade. */
  .far {
    filter: brightness(0.62);
  }
</style>
