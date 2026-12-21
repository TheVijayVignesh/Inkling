<script lang="ts">
  // The door between the map and a track page. Lives above the router (App.svelte), so the page can open and lay out
  // behind it: the door fades in over the zoomed map, the route changes while it is shut, and only once the track
  // page is laid out does it unlatch, open with weight and let the view pass through. A click or any key skips to
  // the page. Decorative (aria-hidden); the page's own heading takes focus as on any route change.
  import { onMount } from 'svelte';
  import DoorArt from './DoorArt.svelte';
  import { doorway, type DoorVisit } from './doorway.svelte';
  import { DESIGN_W, DOOR_MS, DOORS, openingPath, openingRect } from './doors';

  let { visit }: { visit: DoorVisit } = $props();
  const spec = $derived(DOORS[visit.id]);

  let W = $state(typeof innerWidth === 'number' ? innerWidth : 1280);
  let H = $state(typeof innerHeight === 'number' ? innerHeight : 800);
  let phase = $state<'in' | 'shut' | 'latch' | 'open'>('in');
  let through = $state(false);
  const o = $derived(openingRect(spec, W, H));
  const u = $derived(H / 100);
  const dh = $derived(DESIGN_W / spec.aspect);
  const two = $derived(spec.motion === 'swing' || spec.motion === 'slide');

  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

  let gone = false;
  let opened = false;
  function go() {
    if (opened) return;
    opened = true;
    location.hash = visit.href;
  }
  function end() {
    if (gone) return;
    gone = true;
    doorway.finish();
  }

  /** The track page is mounted and laid out behind the door: the map is gone, a heading is there, no loading panel, fonts in. */
  async function pageReady() {
    const t0 = performance.now();
    while (performance.now() - t0 < DOOR_MS.maxWait) {
      await frame();
      const map = document.querySelector('[data-testid="mainland-map"]');
      const h1 = document.querySelector('main h1');
      if (!map && h1 && !document.querySelector('.route-loading')) break;
    }
    await document.fonts?.ready;
    await frame();
    await frame();
  }

  onMount(() => {
    const skip = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      go();
      end();
    };
    const resize = () => {
      W = innerWidth;
      H = innerHeight;
    };
    addEventListener('resize', resize);
    const arm = setTimeout(() => {
      addEventListener('pointerdown', skip, true);
      addEventListener('keydown', skip, true);
    });
    (async () => {
      await frame();
      phase = 'shut';
      await wait(DOOR_MS.in);
      go();
      await pageReady();
      if (gone) return;
      phase = 'latch';
      await wait(DOOR_MS.latch);
      phase = 'open';
      await wait(DOOR_MS.throughAt);
      through = true;
      await wait(Math.max(DOOR_MS.open - DOOR_MS.throughAt, DOOR_MS.through) + 20);
      end();
    })();
    return () => {
      clearTimeout(arm);
      removeEventListener('resize', resize);
      removeEventListener('pointerdown', skip, true);
      removeEventListener('keydown', skip, true);
      go();
    };
  });
</script>

<div class="door-layer {spec.motion}" data-door={visit.id} data-phase={phase} class:through aria-hidden="true" data-testid="door-layer">
  <div class="scene" style="transform-origin:{o.x + o.w / 2}px {o.y + o.h / 2}px">
    <div class="opening" style="left:{o.x}px;top:{o.y}px;width:{o.w}px;height:{o.h}px;perspective:{o.w * 2.2}px">
      {#if visit.id === 'svelte'}<div class="spill light"></div>{/if}
      {#if visit.id === 'rust'}<div class="spill fire"></div>{/if}
      {#if two}
        {#each ['left', 'right'] as const as side (side)}
          <div class="leaf {side}">
            <svg viewBox="0 0 300 {dh}" preserveAspectRatio="none" width="100%" height="100%" overflow={visit.id === 'js' ? 'visible' : 'hidden'}><DoorArt id={visit.id} part={side} h={dh} /></svg>
          </div>
        {/each}
      {:else}
        <div class="leaf single">
          <svg viewBox="0 0 600 {dh}" preserveAspectRatio="none" width="100%" height="100%" overflow="hidden"><DoorArt id={visit.id} part="single" h={dh} /></svg>
        </div>
      {/if}
      {#if visit.id === 'react'}<div class="rail"></div>{/if}
      <div class="bits">
        {#each Array.from({ length: 14 }, (_, i) => i) as i (i)}
          <i style="--i:{i};--x:{(i * 37) % 100}%;--d:{(i * 53) % 400}ms"></i>
        {/each}
      </div>
    </div>
    <svg class="wall" width={W} height={H} viewBox="0 0 {W} {H}">
      <defs>
        <DoorArt id={visit.id} part="pattern" {u} />
        <radialGradient id="dw-vignette" cx="50%" cy="55%" r="75%">
          <stop offset="0.45" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity=".35" />
        </radialGradient>
      </defs>
      <path d="M0 0 H{W} V{H} H0 Z {openingPath(spec, o)}" fill-rule="evenodd" fill="url(#dw-{visit.id})" />
      <path d="M0 0 H{W} V{H} H0 Z {openingPath(spec, o)}" fill-rule="evenodd" fill="url(#dw-vignette)" />
      <path d={openingPath(spec, o)} fill="none" stroke="#111" stroke-width={u * 3.2} stroke-linejoin="round" />
      <path d={openingPath(spec, o)} fill="none" stroke={visit.id === 'sql' ? '#5d6f86' : visit.id === 'rust' ? '#3d2f25' : visit.id === 'cpp' || visit.id === 'py' ? '#a79f90' : visit.id === 'svelte' ? '#d9d3c4' : '#9a6634'} stroke-width={u * 2} stroke-linejoin="round" />
      <path d="M{o.x - u * 2} {o.y + o.h + u * 0.9} H{o.x + o.w + u * 2}" stroke="#111" stroke-width={u * 1.6} stroke-linecap="round" />
    </svg>
  </div>
</div>

<style>
  .door-layer {
    position: fixed;
    inset: 0;
    z-index: 1000;
    overflow: hidden;
    pointer-events: auto;
    cursor: pointer;
  }
  .scene {
    position: absolute;
    inset: 0;
    opacity: 0;
    transform: scale(1.06);
    transition:
      opacity 0.22s ease-out,
      transform 0.22s ease-out;
  }
  .door-layer:not([data-phase='in']) .scene {
    opacity: 1;
    transform: none;
  }
  .door-layer.through .scene {
    animation: through 0.4s ease-in forwards;
  }
  @keyframes through {
    0% {
      opacity: 1;
      transform: scale(1);
    }
    65% {
      opacity: 0;
    }
    100% {
      opacity: 0;
      transform: scale(1.35);
    }
  }
  .wall {
    position: absolute;
    inset: 0;
  }
  .opening {
    position: absolute;
    transform-style: preserve-3d;
  }
  .leaf {
    position: absolute;
    top: 0;
    height: 100%;
    backface-visibility: hidden;
  }
  .leaf svg {
    display: block;
  }
  .leaf.left {
    left: 0;
    width: 50%;
    transform-origin: 0 50%;
  }
  .leaf.right {
    right: 0;
    width: 50%;
    transform-origin: 100% 50%;
  }
  .leaf.single {
    left: 0;
    width: 100%;
    transform-origin: 100% 50%;
  }
  .vault .leaf.single {
    transform-origin: 0 50%;
  }

  /* ---- the latch beat: a nudge, and each door's own catch letting go */
  [data-phase='latch'] .leaf {
    animation: nudge 0.18s ease-in-out;
  }
  @keyframes nudge {
    40% {
      translate: 0 -0.4%;
    }
    100% {
      translate: 0 0;
    }
  }
  :global(.door-layer .latch) {
    transition: transform 0.18s ease-in;
  }
  :global(.door-layer:not([data-phase='in']):not([data-phase='shut']) .latch) {
    transform: rotate(-80deg);
  }
  :global(.door-layer .wheel) {
    transition: transform 0.55s cubic-bezier(0.5, 0, 0.3, 1);
  }
  :global(.door-layer:not([data-phase='in']):not([data-phase='shut']) .wheel) {
    transform: rotate(200deg);
  }

  /* ---- opening, with weight: slow to start, a small settle at the end */
  [data-phase='open'] .leaf {
    animation-duration: 0.65s;
    animation-fill-mode: forwards;
  }
  .swing[data-phase='open'] .leaf.left {
    animation-name: swing-l;
  }
  .swing[data-phase='open'] .leaf.right {
    animation-name: swing-r;
  }
  .swing1[data-phase='open'] .leaf.single {
    animation-name: swing-r;
  }
  .vault[data-phase='open'] .leaf.single {
    animation-name: swing-l;
    animation-delay: 0.12s;
  }
  .slide[data-phase='open'] .leaf.left {
    animation-name: slide-l;
  }
  .slide[data-phase='open'] .leaf.right {
    animation-name: slide-r;
  }
  .rise[data-phase='open'] .leaf.single {
    animation-name: rise;
  }
  @keyframes swing-l {
    0% {
      transform: rotateY(0deg);
      animation-timing-function: cubic-bezier(0.55, 0, 0.6, 1);
    }
    82% {
      transform: rotateY(84deg);
      animation-timing-function: ease-out;
    }
    100% {
      transform: rotateY(78deg);
    }
  }
  @keyframes swing-r {
    0% {
      transform: rotateY(0deg);
      animation-timing-function: cubic-bezier(0.55, 0, 0.6, 1);
    }
    82% {
      transform: rotateY(-84deg);
      animation-timing-function: ease-out;
    }
    100% {
      transform: rotateY(-78deg);
    }
  }
  @keyframes slide-l {
    0% {
      transform: translateX(0);
      animation-timing-function: cubic-bezier(0.6, 0, 0.5, 1);
    }
    85% {
      transform: translateX(-104%);
      animation-timing-function: ease-out;
    }
    100% {
      transform: translateX(-100%);
    }
  }
  @keyframes slide-r {
    0% {
      transform: translateX(0);
      animation-timing-function: cubic-bezier(0.6, 0, 0.5, 1);
    }
    85% {
      transform: translateX(104%);
      animation-timing-function: ease-out;
    }
    100% {
      transform: translateX(100%);
    }
  }
  @keyframes rise {
    0% {
      transform: translateY(0);
      animation-timing-function: cubic-bezier(0.6, 0, 0.45, 1);
    }
    84% {
      transform: translateY(-96%);
      animation-timing-function: ease-out;
    }
    100% {
      transform: translateY(-92%);
    }
  }

  /* ---- secondary details */
  .rail {
    position: absolute;
    left: -6%;
    right: -6%;
    top: -1.5%;
    height: 3.4%;
    background: #3a3a40;
    border: 3px solid #111;
    border-radius: 4px;
  }
  .spill {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 0.5s ease-out;
  }
  .light {
    background: radial-gradient(ellipse 60% 70% at 50% 55%, rgb(255 246 176 / 0.95), rgb(255 246 176 / 0.4) 60%, transparent 100%);
  }
  .fire {
    background: radial-gradient(ellipse 60% 70% at 50% 60%, rgb(255 159 67 / 0.95), rgb(230 57 70 / 0.45) 60%, transparent 100%);
  }
  [data-phase='latch'] .spill,
  [data-phase='open'] .spill {
    opacity: 1;
  }
  .through .spill {
    opacity: 0;
  }
  .bits {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .bits i {
    position: absolute;
    left: var(--x);
    bottom: 1%;
    width: 1.2%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #e9d8a6;
    border: 1px solid #111;
    opacity: 0;
  }
  [data-phase='open'] .bits i {
    animation: dust 0.9s ease-out var(--d) forwards;
  }
  @keyframes dust {
    0% {
      opacity: 0;
      transform: translate(0, 0) scale(0.6);
    }
    20% {
      opacity: 0.9;
    }
    100% {
      opacity: 0;
      transform: translate(calc((var(--i) - 7) * 6px), -30px) scale(1.4);
    }
  }
  /* The mine drops grit from the lintel; the forge throws sparks up; the barn sheds hay. */
  [data-door='c'] .bits i {
    top: 0;
    bottom: auto;
    background: #7a7468;
  }
  [data-door='c'][data-phase='open'] .bits i {
    animation-name: grit;
  }
  @keyframes grit {
    0% {
      opacity: 0;
      transform: translateY(0);
    }
    15% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translateY(260px);
    }
  }
  [data-door='rust'] .bits i {
    background: #ffd84a;
    border-color: #e63946;
    width: 0.8%;
    bottom: 10%;
  }
  [data-door='rust'][data-phase='open'] .bits i {
    animation-name: spark;
  }
  @keyframes spark {
    0% {
      opacity: 0;
      transform: translate(0, 0);
    }
    20% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(calc((var(--i) - 7) * 10px), -220px);
    }
  }
  [data-door='react'] .bits i {
    border-radius: 1px;
    width: 2.4%;
    aspect-ratio: 5;
    background: #e9c46a;
    top: 2%;
    bottom: auto;
  }
  [data-door='react'][data-phase='open'] .bits i {
    animation-name: grit;
  }
  [data-door='svelte'] .bits i,
  [data-door='sql'] .bits i {
    display: none;
  }
</style>
