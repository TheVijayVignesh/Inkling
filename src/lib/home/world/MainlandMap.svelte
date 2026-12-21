<script lang="ts">
  // The mainland map (direction A on the approved board): one continent split by a river, web tracks west and systems
  // tracks east, Python and SQL offshore, roads in the suggested order, a name plate on every landmark, and a lot of
  // life. Plain props in, `onselect(id)` out; it reads no stores, so the page decides where a choice leads.
  //
  // Layers, back to front: the still ground (one SVG), looping pieces (CSS), landmarks, the cast (moved here, once per
  // frame, with transforms and opacity only), scenery the cast walks behind, clouds, the mascot, then the plates: an
  // ordered list of real links in trail order. All drawing is aria-hidden; the links say everything in text.
  import { onMount } from 'svelte';
  import Mascot from '../../ui/Mascot.svelte';
  import type { MascotPose } from '../model';
  import { ACTOR_SPRITES, LANDMARKS, actorBox, defsMarkup } from './art';
  import { cameraTransform, DUE_SHIFT, fitCamera, landmarkRect, LM_W, SPOTS, visibleRect, WORLD, zoomCamera } from './layout';
  import { flagView, plateView, trackState, trailOrder, type MapTrack } from './model';
  import { dolphins, DOLPHINS_MAX, flock, jumpingFish, leaf, poseAt, shoal, shoreBirds, stillTime, TIMELINES, type Pose } from './motion';
  import { frontItems, groundMarkup, itemsMarkup, movingItems, pieces, RIVER_D, SWAYING } from './scene';

  let {
    tracks,
    currentId = null,
    pose = 'idle',
    suggest,
    still = false,
    speed = 1,
    onselect,
  }: {
    tracks: MapTrack[];
    /** The learner's track (the mascot stands there, its link has aria-current), or null for a fresh learner. */
    currentId?: string | null;
    pose?: MascotPose;
    /** Islands to mark "Start here" (default: Python and JavaScript, for a learner who hasn't started anything). */
    suggest?: string[];
    /** Hold everything still (as prefers-reduced-motion does). */
    still?: boolean;
    /** Speed of the cast's clock (the preview's fast-forward). */
    speed?: number;
    onselect?: (id: string) => void;
  } = $props();

  // ---- still drawing, built once
  const DEFS = defsMarkup();
  const GROUND = groundMarkup(movingItems());
  const FRONT = itemsMarkup(frontItems(TIMELINES));
  const PIECES = pieces();
  const STILL_T = stillTime();
  const W = WORLD;

  // ---- the cast: residents, the shore birds and the visitors, each one element moved per frame
  const strollerTl = TIMELINES.find((t) => t.actor.id === 'stroller')!;
  type Slot = { key: string; first: string; vars: string; sc: number };
  const people = (c?: { c: string; s?: string }) => (c ? `--c:${c.c};--s:${c.s ?? '#f1c27d'}` : '');
  const slots: Slot[] = [
    ...TIMELINES.map((tl) => ({ key: tl.actor.id, first: `${tl.actor.kind}-s`, vars: people(tl.actor.colors), sc: tl.actor.scale ?? 1 })),
    { key: 'shorebirds', first: 'birds-peck', vars: '', sc: 1 },
    ...Array.from({ length: DOLPHINS_MAX }, (_, i) => ({ key: `dolphin-${i}`, first: 'dolphin', vars: '', sc: 1 })),
    ...Array.from({ length: DOLPHINS_MAX }, (_, i) => ({ key: `ripple-${i}`, first: 'ripple', vars: '', sc: 1 })),
    { key: 'fish', first: 'fish', vars: '', sc: 1 },
    { key: 'fish-ripple', first: 'ripple', vars: '', sc: 1 },
    { key: 'shoal', first: 'shoal', vars: '', sc: 1 },
    { key: 'flock', first: 'flock-a', vars: '', sc: 1 },
    { key: 'leaf', first: 'leaf', vars: '', sc: 1 },
  ];
  let els: HTMLElement[] = [];
  let uses: SVGUseElement[] = [];
  const shown: string[] = slots.map((s) => s.first);

  // ---- size, camera, zoom
  let box: HTMLDivElement;
  let vw = $state(0);
  let vh = $state(0);
  let zoomTo = $state<string | null>(null);
  let gliding = $state(false);
  let hot = $state<string | null>(null);
  let reduced = $state(false);
  let hidden = $state(false);
  const calm = $derived(still || reduced);
  const cam = $derived(zoomTo ? zoomCamera(vw, vh, zoomTo) : fitCamera(vw, vh));
  const view = $derived(visibleRect(fitCamera(vw, vh), vw, vh));

  const byId = $derived(new Map(tracks.map((t) => [t.id, t])));
  const ordered = $derived(trailOrder(tracks.filter((t) => SPOTS[t.id])));
  const fresh = $derived(!tracks.some((t) => t.started));
  const starts = $derived(suggest ?? (fresh ? ['py', 'js'] : []));
  const here = $derived(currentId && SPOTS[currentId] ? currentId : null);

  function place(i: number, p: Pose) {
    const el = els[i];
    if (!el) return;
    const vis = p.opacity > 0.01;
    el.style.visibility = vis ? 'visible' : 'hidden';
    if (!vis) return;
    const sc = slots[i].sc * p.scale;
    el.style.transform = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px) rotate(${p.rot.toFixed(1)}deg) scale(${p.flip ? -sc : sc},${sc})`;
    el.style.opacity = p.opacity >= 0.99 ? '1' : p.opacity.toFixed(2);
    if (shown[i] !== p.sprite) {
      shown[i] = p.sprite;
      uses[i]?.setAttribute('href', `#hm-a-${p.sprite}`);
    }
  }

  function update(t: number) {
    let i = 0;
    for (const tl of TIMELINES) place(i++, poseAt(tl, t));
    place(i++, shoreBirds(strollerTl, t));
    const v = view;
    const ds = dolphins(t, v);
    for (const p of ds) place(i++, p);
    const [fish, splash] = jumpingFish(t, v);
    place(i++, fish);
    place(i++, splash);
    place(i++, shoal(t, v));
    place(i++, flock(t, v));
    place(i++, leaf(t, SWAYING));
  }

  // ---- the clock: runs while the tab is visible and motion is allowed
  let clock = 0;
  onMount(() => {
    els = [...box.querySelectorAll<HTMLElement>('.cast > .actor')];
    uses = els.map((el) => el.querySelector('use')!);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    reduced = mq.matches;
    const onMq = () => (reduced = mq.matches);
    mq.addEventListener('change', onMq);
    const onVis = () => (hidden = document.hidden);
    onVis();
    document.addEventListener('visibilitychange', onVis);
    comeBack();
    return () => {
      mq.removeEventListener('change', onMq);
      document.removeEventListener('visibilitychange', onVis);
    };
  });

  $effect(() => {
    void view;
    if (calm || hidden) {
      update(STILL_T + (calm ? 0 : clock));
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock += (Math.min(100, now - last) / 1000) * speed;
      last = now;
      update(clock);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  // ---- choosing an island: zoom in (about half a second, the rest fades), then hand over
  const BACK_KEY = 'inkling.map.back';
  const remember = (id: string) => {
    try {
      sessionStorage.setItem(BACK_KEY, id);
    } catch {
      /* private mode: no zoom-out on the way back */
    }
  };

  function choose(e: MouseEvent, id: string) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (zoomTo) return;
    remember(id);
    if (calm) {
      onselect?.(id);
      return;
    }
    gliding = true;
    zoomTo = id;
    setTimeout(() => onselect?.(id), 560);
  }

  /** Back from an island: start zoomed into it and pull out. */
  function comeBack() {
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(BACK_KEY);
      sessionStorage.removeItem(BACK_KEY);
    } catch {
      return;
    }
    if (!id || !SPOTS[id] || calm) return;
    gliding = false;
    zoomTo = id;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        gliding = true;
        zoomTo = null;
        setTimeout(() => (gliding = false), 600);
      }),
    );
  }

  // ---- pieces of a landmark, in its own units (ground line at y = 14)
  const px = (id: string, lx: number, ly: number) => `left:${(lx * SPOTS[id].sc).toFixed(1)}px;top:${(ly * SPOTS[id].sc).toFixed(1)}px`;
  const plateTop = (id: string) => SPOTS[id].y + 8 * SPOTS[id].sc;
</script>

<div class="hm" class:calm class:paused={hidden} class:zoomed={!!zoomTo} bind:this={box} bind:clientWidth={vw} bind:clientHeight={vh} data-testid="mainland-map">
  <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>{@html DEFS}</defs></svg>

  <div class="world" class:glide={gliding} style:transform={cameraTransform(cam)}>
    <svg class="layer" viewBox="{W.x} {W.y} {W.w} {W.h}" style="left:{W.x}px;top:{W.y}px;width:{W.w}px;height:{W.h}px" aria-hidden="true">{@html GROUND}</svg>
    <svg class="layer flow" viewBox="{W.x} {W.y} {W.w} {W.h}" style="left:{W.x}px;top:{W.y}px;width:{W.w}px;height:{W.h}px" aria-hidden="true">
      <g clip-path="url(#hm-main)"><path d={RIVER_D} fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 16" stroke-linecap="round" opacity=".85" /></g>
    </svg>

    <div class="pieces" aria-hidden="true">
      {#each PIECES as p, i (i)}
        {#if p.kind !== 'cloud' && p.kind !== 'shadow' && p.kind !== 'gull'}
          <div class="pc {p.kind}" style="left:{p.x}px;top:{p.y}px;animation-delay:{p.delay.toFixed(2)}s;animation-duration:{p.dur.toFixed(2)}s;{Object.entries(p.vars ?? {}).map(([k, v]) => `${k}:${v}`).join(';')}">
            <svg viewBox="{p.box[0]} {p.box[1]} {p.box[2]} {p.box[3]}" width={p.box[2] * p.s} height={p.box[3] * p.s} style="left:{p.box[0] * p.s}px;top:{p.box[1] * p.s}px" overflow="visible"><use href="#hm-{p.sprite}" transform="scale({p.flip ? -1 : 1} 1)" /></svg>
          </div>
        {/if}
      {/each}
    </div>

    {#each Object.entries(SPOTS) as [id, s] (id)}
      {@const t = byId.get(id)}
      {@const flag = t ? flagView(t) : null}
      <div class="lm" class:lift={hot === id} style="left:{s.x}px;top:{s.y - 14 * s.sc}px" aria-hidden="true">
        <div class="lm-shadow" style="width:{132 * s.sc}px;height:{24 * s.sc}px;left:{-66 * s.sc}px;top:{2 * s.sc}px"></div>
        <div class="lm-body">
          <svg viewBox="-80 -90 160 122" width={160 * s.sc} height={122 * s.sc} style="left:{-80 * s.sc}px;top:{-90 * s.sc}px">
            {#if s.mound}<ellipse cx="0" cy="14" rx="66" ry="12" fill={s.mound} stroke="#111" stroke-width={2.5 / s.sc} />{/if}
            <use href="#hm-lm-{s.art}" />
          </svg>
          {#if s.art === 'windmill'}
            <div class="part sails" style={px(id, 0, -30)}><svg viewBox="-44 -44 88 88" width={88 * s.sc} height={88 * s.sc} style="left:{-44 * s.sc}px;top:{-44 * s.sc}px"><use href="#hm-m-sails" /></svg></div>
          {:else if s.art === 'lighthouse'}
            <div class="part beam" style={px(id, 0, -43)}><svg viewBox="0 -22 68 44" width={68 * s.sc} height={44 * s.sc} style="left:0;top:{-22 * s.sc}px"><use href="#hm-m-beam" /></svg></div>
            <div class="part glint" style={px(id, 0, -43)}><svg viewBox="-8 -8 16 16" width={16 * s.sc} height={16 * s.sc} style="left:{-8 * s.sc}px;top:{-8 * s.sc}px"><circle r="7" fill="#fff6b0" /></svg></div>
          {:else if s.art === 'castle'}
            {#each [-28, 28] as bx (bx)}
              <div class="part banner" style="{px(id, bx, -51)};animation-delay:{bx > 0 ? -0.4 : 0}s"><svg viewBox="-1 -1 15 10" width={15 * s.sc} height={10 * s.sc} style="left:{-1 * s.sc}px;top:{-1 * s.sc}px"><use href="#hm-m-banner" /></svg></div>
            {/each}
          {:else if s.art === 'mountain'}
            <div class="part pennant" style={px(id, -18, -49)}><svg viewBox="-2 -16 14 17" width={14} height={17} style="left:-2px;top:-16px"><use href="#hm-m-pennant" /></svg></div>
          {:else if s.art === 'jungle'}
            <div class="part snake" style={px(id, 0, 14)}><svg viewBox="-42 -12 84 24" width={84 * s.sc} height={24 * s.sc} style="left:{-42 * s.sc}px;top:{-12 * s.sc}px"><g transform="translate(0 -14)"><use href="#hm-m-snake" /></g></svg></div>
          {/if}
          {#if flag}
            <div class="flag" style={px(id, -(LM_W[s.art] + 6), 15)}>
              <svg viewBox="-4 -34 34 36" width="34" height="36" style="left:-4px;top:-34px">
                <ellipse cx="0" cy="0" rx="4.5" ry="1.6" fill="#111" opacity=".3" />
                {#if flag.kind === 'pole'}
                  <path d="M0 0 V-27" stroke="#111" stroke-width="2.6" stroke-linecap="round" />
                  <path d="M0 0 V-27" stroke="#e9d8a6" stroke-width="1" stroke-linecap="round" />
                  <path d="M1.5 -20 H25 L28 -16 L25 -12 H1.5 Z" fill="#fbf3dc" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
                  <text x="13.5" y="-13.4" text-anchor="middle" font-family="var(--font-ui)" font-weight="700" font-size="7.4" fill="#111">Start</text>
                {:else}
                  {#each [0, 1, 2, 3] as k (k)}<path d="M-3 {-8 - k * 6} h2" stroke="#111" stroke-width="1.2" />{/each}
                  <path d="M0 0 V-30" stroke="#111" stroke-width="2.6" stroke-linecap="round" />
                  <path d="M0 0 V-30" stroke={flag.kind === 'gold' ? '#f2b705' : '#e9d8a6'} stroke-width="1" stroke-linecap="round" />
                  {#if flag.kind === 'gold'}
                    <path d="M1 -31 L19 -25.5 L1 -20 Z" fill="#f2b705" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
                    <path transform="translate(7.5 -25.5) scale(.36)" d="M0 -10 L2.9 -3.6 L9.6 -3.1 L4.5 1.4 L6 8.1 L0 4.6 L-6 8.1 L-4.5 1.4 L-9.6 -3.1 L-2.9 -3.6 Z" fill="#fff" stroke="#111" stroke-width="2.2" stroke-linejoin="round" />
                    <circle cx="0" cy="-31.5" r="2" fill="#f2b705" stroke="#111" stroke-width="1" />
                  {:else}
                    <path d="M1 {-14 - flag.notch * 6} L13 {-10.5 - flag.notch * 6} L1 {-7 - flag.notch * 6} Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round" />
                  {/if}
                {/if}
              </svg>
            </div>
          {/if}
        </div>
      </div>
    {/each}

    <div class="cast" aria-hidden="true">
      {#each slots as s, i (s.key)}
        {@const b = actorBox(s.first)}
        <div class="actor" style="{s.vars};visibility:hidden">
          <svg viewBox="{b[0]} {b[1]} {b[2]} {b[3]}" width={b[2]} height={b[3]} style="left:{b[0]}px;top:{b[1]}px" overflow="visible"><use href="#hm-a-{s.first}" /></svg>
        </div>
      {/each}
    </div>

    <svg class="layer" viewBox="{W.x} {W.y} {W.w} {W.h}" style="left:{W.x}px;top:{W.y}px;width:{W.w}px;height:{W.h}px" aria-hidden="true">{@html FRONT}</svg>

    <div class="pieces sky" aria-hidden="true">
      {#each PIECES as p, i (i)}
        {#if p.kind === 'gull'}
          <div class="pc gull-x" style="left:{p.x}px;top:{p.y}px;animation-delay:{p.delay}s;animation-duration:{p.dur}s;{Object.entries(p.vars ?? {}).map(([k, v]) => `${k}:${v}`).join(';')}">
            <div class="gull-y" style="animation-delay:{p.delay - p.dur / 4}s;animation-duration:{p.dur}s">
              <svg viewBox="-6 -4 12 6" width={12 * p.s} height={6 * p.s} style="left:{-6 * p.s}px;top:{-4 * p.s}px" overflow="visible">
                <g transform="scale({p.s * 1.6})"><use class="wing-a" href="#hm-a-gull-a" /><use class="wing-b" href="#hm-a-gull-b" /></g>
              </svg>
            </div>
          </div>
        {:else if p.kind === 'shadow' || p.kind === 'cloud'}
          <div class="pc drift {p.kind}" style="left:{p.x}px;top:{p.y}px;animation-delay:{p.delay.toFixed(1)}s;animation-duration:{p.dur}s;{Object.entries(p.vars ?? {}).map(([k, v]) => `${k}:${v}`).join(';')}">
            <svg viewBox="{p.box[0]} {p.box[1]} {p.box[2]} {p.box[3]}" width={p.box[2] * p.s} height={p.box[3] * p.s} style="left:{p.box[0] * p.s}px;top:{p.box[1] * p.s}px" overflow="visible"><use href="#hm-{p.sprite}" /></svg>
          </div>
        {/if}
      {/each}
    </div>

    {#if here}
      {@const [mx, my] = SPOTS[here].mascot}
      <div class="mascot" style="left:{mx - 44}px;top:{my - 93.5}px" data-testid="map-mascot" aria-hidden="true"><Mascot {pose} size={88} /></div>
    {/if}

    <ol class="islands" aria-label="Languages">
      {#each ordered as t (t.id)}
        {@const s = SPOTS[t.id]}
        {@const v = plateView(t)}
        {@const lr = landmarkRect(t.id)}
        {@const top = plateTop(t.id)}
        <li class="isle" style="left:{s.x}px;top:{top}px" data-state={trackState(t)}>
          {#snippet body()}
              <span class="hit" style="left:calc(50% + {lr.x - s.x}px);top:{lr.y - top}px;width:{lr.w}px;height:{top - lr.y}px"></span>
              <span class="plate" data-state={v.state}>
                {#if v.state === 'done'}
                  <svg class="stamp" viewBox="-14 -14 28 28" width="30" height="30" aria-hidden="true"
                    ><circle r="12.5" fill="#f2b705" stroke="#111" stroke-width="2.4" /><circle r="9" fill="none" stroke="#111" stroke-width="1" stroke-dasharray="2 2" /><path
                      transform="scale(.62)"
                      d="M0 -10 L2.9 -3.6 L9.6 -3.1 L4.5 1.4 L6 8.1 L0 4.6 L-6 8.1 L-4.5 1.4 L-9.6 -3.1 L-2.9 -3.6 Z"
                      fill="#fff"
                      stroke="#111"
                      stroke-width="2.6"
                      stroke-linejoin="round"
                    /></svg
                  >
                {/if}
                <span class="name">{t.name}</span>
                <span class="row">
                  <span class="meter" aria-hidden="true">{#each v.segments as g, k (k)}<i data-seg={g}></i>{/each}</span>
                  <span class="txt">{v.text}</span>
                </span>
              </span>
              <span class="visually-hidden">, {v.detail}{here === t.id ? ', you are here' : ''}</span>
              {#if v.due}
                <span class="badge due" style:margin-left="{DUE_SHIFT[t.id] ?? 0}px"><svg viewBox="-9 -10 18 18" width="15" height="15" aria-hidden="true"><use href="#hm-card" /></svg>{v.due} due</span>
              {/if}
              {#if v.boss}
                <span class="badge boss"><svg viewBox="-16 -25 32 32" width="17" height="17" aria-hidden="true"><use href="#hm-bosshead" /></svg>Boss open</span>
              {/if}
              {#if starts.includes(t.id) && t.available}
                <span class="start" style="top:{lr.y - top - 4}px">Start here</span>
              {/if}
          {/snippet}
          {#if t.available}
            <a
              class="plate-link"
              href="#/track?track={t.id}"
              data-testid="island-{t.id}"
              aria-current={here === t.id ? 'location' : undefined}
              onclick={(e) => choose(e, t.id)}
              onpointerenter={() => (hot = t.id)}
              onpointerleave={() => hot === t.id && (hot = null)}
              onfocus={() => (hot = t.id)}
              onblur={() => hot === t.id && (hot = null)}>{@render body()}</a
            >
          {:else}
            <span class="plate-link" data-testid="island-{t.id}">{@render body()}</span>
          {/if}
        </li>
      {/each}
    </ol>
  </div>
  <div class="veil" class:on={!!zoomTo}></div>
</div>

<style>
  .hm {
    position: relative;
    overflow: hidden;
    background: var(--info);
    contain: strict;
    isolation: isolate;
  }
  .defs {
    position: absolute;
    width: 0;
    height: 0;
  }
  .world {
    position: absolute;
    left: 0;
    top: 0;
    width: 0;
    height: 0;
    transform-origin: 0 0;
  }
  .world.glide {
    transition: transform 0.54s cubic-bezier(0.45, 0, 0.2, 1);
  }
  .layer,
  .lm,
  .pc,
  .actor,
  .mascot,
  .isle,
  .part,
  .flag,
  .pieces,
  .cast,
  .islands {
    position: absolute;
  }
  .layer {
    pointer-events: none;
    overflow: visible;
  }
  .pieces,
  .cast {
    left: 0;
    top: 0;
    pointer-events: none;
  }
  .pc svg,
  .actor svg,
  .lm svg,
  .part svg,
  .flag svg {
    position: absolute;
    overflow: visible;
  }
  .actor {
    left: 0;
    top: 0;
    will-change: transform, opacity;
  }

  /* ---- landmarks: hover or focus on the plate lifts the island a little */
  .lm {
    pointer-events: none;
  }
  .lm-body {
    position: absolute;
    left: 0;
    top: 0;
    transition: transform 0.18s ease-out;
  }
  .lm-shadow {
    position: absolute;
    border-radius: 50%;
    background: #111;
    opacity: 0;
    transition: opacity 0.18s ease-out;
  }
  .lm.lift .lm-body {
    transform: translateY(-5px);
  }
  .lm.lift .lm-shadow {
    opacity: 0.18;
  }

  /* ---- looping pieces: transforms and opacity only */
  .pc {
    animation-iteration-count: infinite;
    animation-timing-function: ease-in-out;
    transform-origin: 0 0;
  }
  .wave {
    animation-name: hm-bob;
    animation-direction: alternate;
  }
  .sway {
    animation-name: hm-sway;
    animation-direction: alternate;
  }
  .buoy {
    animation-name: hm-buoy;
    animation-direction: alternate;
  }
  .squid {
    animation-name: hm-squid;
    animation-direction: alternate;
  }
  .foam {
    animation-name: hm-foam;
    opacity: 0;
  }
  .chimney {
    animation-name: hm-chimney;
    animation-timing-function: linear;
    opacity: 0;
  }
  .smoke {
    animation-name: hm-smoke;
    animation-timing-function: linear;
    opacity: 0;
  }
  .glow {
    animation-name: hm-glow;
    animation-direction: alternate;
    opacity: 0.2;
  }
  .window {
    animation-name: hm-window;
    animation-timing-function: linear;
    opacity: 0;
  }
  .spout {
    animation-name: hm-spout;
    transform-origin: -12px -22px;
    opacity: 0;
  }
  .steam {
    animation-name: hm-steam;
  }
  .owl {
    animation-name: hm-blink;
    animation-timing-function: linear;
  }
  .drift {
    animation-name: hm-drift;
    animation-timing-function: linear;
  }
  .gull-x {
    animation-name: hm-gx;
    animation-direction: alternate;
  }
  .gull-y {
    position: absolute;
    animation: hm-gy 7s ease-in-out infinite alternate;
  }
  .wing-a {
    animation: hm-flap 0.5s steps(1) infinite;
  }
  .wing-b {
    animation: hm-flap 0.5s steps(1) infinite reverse;
  }
  .part {
    width: 0;
    height: 0;
  }
  .sails {
    animation: hm-spin 16s linear infinite;
  }
  .beam {
    opacity: 0.6;
    animation: hm-beam 9s linear infinite;
  }
  .glint {
    opacity: 0;
    animation: hm-glint 4.5s linear infinite;
  }
  .banner {
    animation: hm-banner 0.9s ease-in-out infinite alternate;
  }
  .pennant {
    animation: hm-banner 1.1s ease-in-out infinite alternate;
  }
  .snake {
    animation: hm-snake 2.8s ease-in-out infinite alternate;
  }
  .flow path {
    animation: hm-flow 2.6s linear infinite;
  }
  .flow {
    will-change: transform;
  }

  @keyframes hm-bob {
    from {
      transform: translateY(0);
      opacity: 0.75;
    }
    to {
      transform: translateY(-1.8px);
      opacity: 1;
    }
  }
  @keyframes hm-sway {
    from {
      transform: rotate(-1.3deg);
    }
    to {
      transform: rotate(1.3deg);
    }
  }
  @keyframes hm-buoy {
    from {
      transform: rotate(-5deg) translateY(0);
    }
    to {
      transform: rotate(5deg) translateY(-1.5px);
    }
  }
  @keyframes hm-squid {
    from {
      transform: translateY(0);
    }
    to {
      transform: translateY(-3px);
    }
  }
  @keyframes hm-foam {
    0% {
      opacity: 0;
      transform: translate(0, 0) rotate(var(--rot));
    }
    35% {
      opacity: 0.95;
    }
    100% {
      opacity: 0;
      transform: translate(var(--dx), var(--dy)) rotate(var(--rot));
    }
  }
  @keyframes hm-chimney {
    0% {
      opacity: 0;
      transform: translate(0, 0) scale(0.5);
    }
    15% {
      opacity: 0.95;
    }
    100% {
      opacity: 0;
      transform: translate(4px, -16px) scale(1.5);
    }
  }
  @keyframes hm-smoke {
    0% {
      opacity: 0;
      transform: translate(0, 0) scale(0.45);
    }
    12% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(10px, -40px) scale(1.7);
    }
  }
  @keyframes hm-glow {
    from {
      opacity: 0.1;
    }
    to {
      opacity: 0.6;
    }
  }
  @keyframes hm-window {
    0%,
    40% {
      opacity: 0;
    }
    46%,
    88% {
      opacity: 1;
    }
    94%,
    100% {
      opacity: 0;
    }
  }
  @keyframes hm-spout {
    0%,
    55% {
      opacity: 0;
      transform: scale(0.2);
    }
    62% {
      opacity: 1;
      transform: scale(1);
    }
    80% {
      opacity: 0;
      transform: scale(1.08);
    }
    100% {
      opacity: 0;
      transform: scale(0.2);
    }
  }
  @keyframes hm-steam {
    0% {
      transform: translateY(0);
      opacity: 0.9;
    }
    50% {
      transform: translateY(-4px);
      opacity: 0.35;
    }
    100% {
      transform: translateY(0);
      opacity: 0.9;
    }
  }
  @keyframes hm-blink {
    0%,
    90%,
    97%,
    100% {
      transform: scaleY(1);
    }
    93.5% {
      transform: scaleY(0.1);
    }
  }
  @keyframes hm-drift {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(var(--drift));
    }
  }
  @keyframes hm-gx {
    from {
      transform: translateX(calc(var(--rx) * -1));
    }
    to {
      transform: translateX(var(--rx));
    }
  }
  @keyframes hm-gy {
    from {
      transform: translateY(calc(var(--ry, 8px) * -1));
    }
    to {
      transform: translateY(var(--ry, 8px));
    }
  }
  @keyframes hm-flap {
    0% {
      opacity: 1;
    }
    50% {
      opacity: 0;
    }
  }
  @keyframes hm-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* The beam turns round the lantern: full length to one side, end-on (a glint), full length to the other. */
  @keyframes hm-beam {
    0% {
      transform: scaleX(-1);
      animation-timing-function: ease-in;
    }
    25% {
      transform: scaleX(0.02);
      animation-timing-function: ease-out;
    }
    50% {
      transform: scaleX(1);
      animation-timing-function: ease-in;
    }
    75% {
      transform: scaleX(0.02);
      animation-timing-function: ease-out;
    }
    100% {
      transform: scaleX(-1);
    }
  }
  @keyframes hm-glint {
    0%,
    40% {
      opacity: 0;
      transform: scale(0.4);
    }
    50% {
      opacity: 0.95;
      transform: scale(1);
    }
    60%,
    100% {
      opacity: 0;
      transform: scale(0.4);
    }
  }
  @keyframes hm-banner {
    from {
      transform: scaleX(1) skewY(0deg);
    }
    to {
      transform: scaleX(0.82) skewY(5deg);
    }
  }
  @keyframes hm-snake {
    from {
      transform: skewX(-5deg) translateX(-0.8px);
    }
    to {
      transform: skewX(5deg) translateX(0.8px);
    }
  }
  @keyframes hm-flow {
    to {
      stroke-dashoffset: 44;
    }
  }

  /* ---- reduced motion, or a hidden tab: everything holds still */
  .calm .pc,
  .calm .part,
  .calm .wing-a,
  .calm .wing-b,
  .calm .gull-y,
  .calm .flow path {
    animation: none !important;
  }
  .calm .foam,
  .calm .smoke,
  .calm .chimney,
  .calm .spout,
  .calm .wing-b {
    opacity: 0;
  }
  .calm .glint {
    opacity: 0;
  }
  .paused .pc,
  .paused .part,
  .paused .gull-y,
  .paused .wing-a,
  .paused .wing-b,
  .paused .flow path {
    animation-play-state: paused;
  }
  .calm .lm-body,
  .calm .lm-shadow {
    transition: none;
  }

  /* ---- the mascot */
  .mascot {
    pointer-events: none;
  }

  /* ---- plates: real links, above everything */
  .islands {
    list-style: none;
    margin: 0;
    padding: 0;
    left: 0;
    top: 0;
  }
  .isle {
    width: 0;
    height: 0;
  }
  .plate-link {
    position: absolute;
    left: 0;
    top: 0;
    transform: translateX(-50%);
    display: block;
    color: var(--ink);
    text-decoration: none;
    outline: none;
  }
  .hit {
    position: absolute;
  }
  .plate {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: 50px;
    min-width: 168px;
    max-width: 232px;
    padding: 0 26px;
    background: var(--panel);
    border: 3px solid #111;
    border-radius: 25px;
    box-shadow: 4px 4px 0 #111;
    white-space: nowrap;
    transition:
      transform 0.16s ease-out,
      box-shadow 0.16s ease-out;
  }
  .plate[data-state='done'] {
    background: var(--reward);
    color: #111;
  }
  .plate-link:hover .plate,
  .plate-link:focus-visible .plate {
    transform: translate(-1px, -3px);
    box-shadow: 6px 7px 0 #111;
  }
  .plate-link:focus-visible .plate {
    outline: 3px solid var(--ink);
    outline-offset: 4px;
  }
  span.plate-link .plate {
    background: var(--locked);
    border-style: dashed;
  }
  .name {
    font-family: var(--font-display);
    font-size: 22px;
    line-height: 1;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    margin-top: 2px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 7px;
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 12.5px;
    line-height: 1;
    margin-top: 3px;
  }
  .txt {
    color: var(--muted);
  }
  .plate[data-state='done'] .txt {
    color: #111;
  }
  .meter {
    display: flex;
    gap: 3px;
  }
  .meter i {
    display: block;
    box-sizing: border-box;
    width: 13px;
    height: 8px;
    border: 2px solid #111;
    border-radius: 2px;
    background: var(--panel);
  }
  .meter i[data-seg='ink'] {
    background: var(--ink);
  }
  .plate[data-state='done'] .meter i[data-seg='ink'] {
    background: #111;
  }
  .meter i[data-seg='part'] {
    background: repeating-linear-gradient(45deg, var(--reward) 0 2.5px, #fff 2.5px 5px);
  }
  .stamp {
    position: absolute;
    left: -9px;
    top: 50%;
    margin-top: -15px;
    transform: rotate(-14deg);
  }
  .badge {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 9px 0 6px;
    box-sizing: border-box;
    border: 2.5px solid #111;
    border-radius: 12px;
    box-shadow: 3px 3px 0 #111;
    color: #111;
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 13px;
    white-space: nowrap;
  }
  .due {
    left: calc(100% - 38px);
    top: -16px;
    background: var(--info);
  }
  .boss {
    right: calc(100% - 16px);
    top: 13px;
    background: #ffb3b8;
  }
  .start {
    position: absolute;
    left: 50%;
    transform: translate(-50%, -100%);
    padding: 3px 12px 2px;
    background: var(--reward);
    color: #111;
    border: 3px solid #111;
    border-radius: 6px;
    box-shadow: 3px 3px 0 #111;
    font-family: var(--font-display);
    font-size: 18px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .start::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -10px;
    margin-left: -8px;
    border: 8px solid transparent;
    border-top-color: #111;
    border-bottom: 0;
  }

  /* ---- the zoom: everything but the chosen island fades */
  .veil {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.5s ease-in;
    background: radial-gradient(ellipse 34% 40% at 50% 50%, transparent 55%, color-mix(in srgb, var(--bg) 92%, transparent) 100%);
  }
  .veil.on {
    opacity: 1;
  }
  .calm .veil {
    transition: none;
  }
</style>
