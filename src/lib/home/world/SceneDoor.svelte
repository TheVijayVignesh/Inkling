<svelte:options namespace="svg" />

<script lang="ts">
  // A track's door as drawn on its landmark (inside the landmark's SVG, in landmark units): the same drawing as the
  // full-screen door (DoorArt), at the same proportions, in the same place the camera flies into, with the map's ink
  // outline and the door's trim. Stone surrounds and the barn doors' rail are drawn here and full screen alike.
  import DoorArt from './DoorArt.svelte';
  import { DESIGN_W, DOORS, openingPath, SCENE_DOORS, surround } from './doors';

  let { id }: { id: string } = $props();
  const d = $derived(SCENE_DOORS[id]);
  const spec = $derived(DOORS[id]);
  const dh = $derived(DESIGN_W / spec.aspect);
  const two = $derived(spec.motion === 'swing' || spec.motion === 'slide');
  const outline = $derived(openingPath(spec, d));
  const ring = $derived(surround(id, d));
</script>

<g class="scene-door" data-door={id}>
  {#if ring}
    <path d={ring.ring} fill={ring.fill} fill-rule="evenodd" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
    <path d={ring.joints} fill="none" stroke="#111" stroke-width={ring.jointW} opacity=".55" />
  {/if}
  <clipPath id="hm-door-{id}"><path d={outline} /></clipPath>
  <g clip-path="url(#hm-door-{id})">
    <svg x={d.x} y={d.y} width={d.w} height={d.h} viewBox="0 0 {DESIGN_W} {dh}" preserveAspectRatio="none" overflow="hidden">
      {#if two}
        <g data-leaf="a"><svg width="300" height={dh} overflow="hidden"><DoorArt {id} part="left" h={dh} /></svg></g>
        <g data-leaf="b"><svg x="300" width="300" height={dh} overflow={id === 'js' ? 'visible' : 'hidden'}><DoorArt {id} part="right" h={dh} /></svg></g>
      {:else}
        <g data-leaf="a"><DoorArt {id} part="single" h={dh} /></g>
      {/if}
    </svg>
  </g>
  <path class="door-aperture" d={outline} fill="none" stroke="#111" stroke-width="1.8" stroke-linejoin="round" />
  <path class="door-trim" d={outline} fill="none" stroke={spec.trim} stroke-width=".8" stroke-linejoin="round" />
  {#if id === 'react'}
    <rect x={d.x - 0.7 * d.w} y={d.y - 0.075 * d.h} width={2.4 * d.w} height={0.07 * d.h} rx=".3" fill="#3a3a40" stroke="#111" stroke-width=".6" />
  {/if}
</g>
