<script lang="ts">
  // The mainland map (direction A on the approved board): one continent split by a river, web tracks west and systems
  // tracks east, Python and SQL offshore, roads in the suggested order, a name plate on every landmark, and a lot of
  // life. Plain props in, `onselect(id)` out; it reads no stores, so the page decides where a choice leads.
  //
  // Layers, back to front: the still ground (one SVG), looping pieces (CSS), landmarks, the cast (moved here, once per
  // frame, with transforms and opacity only), scenery the cast walks behind, clouds, the mascot, then the plates: an
  // ordered list of real links in trail order. All drawing is aria-hidden; the links say everything in text.
  import { onMount } from 'svelte';
  import './map.css';
  import Mascot from '../../ui/Mascot.svelte';
  import Landmark from './Landmark.svelte';
  import Plate from './Plate.svelte';
  import Flag from './Flag.svelte';
  import type { MascotPose } from '../model';
  import { actorBox, defsMarkup } from './art';
  import { BADGE_FLIP, cameraOffset, cameraTransform, DUE_SHIFT, fitCamera, landmarkRect, SPOTS, visibleRect, WORLD, type Camera } from './layout';
  import { DOOR_MS, HANDOFF } from './doors';
  import { cameraAt, makeTravel, ramp, travelEase, type Travel } from './travel';
  import { shotAt } from './shot';
  import type { PlayEntrance } from './doorway.svelte';
  import { travelSharpener } from './sharpen';
  import { trailOrder, type MapTrack } from './model';
  import { dolphins, DOLPHINS_MAX, flock, gullAt, jumpingFish, leaf, poseAt, shoal, shoreBirds, stillTime, TIMELINES, windowLight, type Pose } from './motion';
  import { frontItems, groundMarkup, gullHomes, itemsMarkup, movingItems, paddockMarkup, pieces, RIVER_D, SWAYING } from './scene';

  let {
    tracks,
    currentId = null,
    pose = 'idle',
    suggest,
    still = false,
    speed = 1,
    pace = 1,
    onselect,
    onrest,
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
    /** Playback rate of the way in and back (the preview's pace control: 0.75 is slower). */
    pace?: number;
    /** The labels are visible again after mounting or pulling back. */
    onrest?: () => void;
    /** Called as soon as an island is chosen: with the travel the camera is starting on (the door layer follows the
     *  same move and takes over from it), or `skipped` under reduced motion (go straight to the page). */
    onselect?: (id: string, how: { skipped: boolean; travel?: Travel }) => PlayEntrance | void;
  } = $props();

  // ---- still drawing, built once
  const DEFS = defsMarkup();
  const GROUND = groundMarkup(movingItems());
  const FRONT = itemsMarkup(frontItems(TIMELINES)) + paddockMarkup('front');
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
  let wins: HTMLElement[] = [];
  let gulls: HTMLElement[] = [];
  const GULLS = gullHomes();
  let uses: SVGUseElement[] = [];
  const shown: string[] = slots.map((s) => s.first);

  // ---- size, camera, zoom
  let box: HTMLDivElement;
  let vw = $state(0);
  let vh = $state(0);
  /** The camera while it moves (the way in or back), set every frame; null at rest (fitted to the area). */
  let live = $state<Camera | null>(null);
  /** The island the camera is travelling to (its plate stays hot, its landmark lifted, until the page changes). */
  let going = $state<string | null>(null);
  let arriveMs = $state(0);
  /** Labels (plates, badges, flags) normally sit in an unscaled layer sized with CSS zoom, so their text is laid out
   *  and rasterised at the real size. While the camera moves they ride the same transform as the world instead, and
   *  lift away (fade) early on the way in, coming back late on the way back. */
  let labelsRide = $state(false);
  let labelsAlpha = $state(1);
  let castAlpha = $state(1);
  let dpr = $state(1);
  let hot = $state<string | null>(null);
  let reduced = $state(false);
  let hidden = $state(false);
  const calm = $derived(still || reduced);
  const cam = $derived(live ?? fitCamera(vw, vh));
  /** The camera's transform while it moves: not snapped to the pixel grid (snapping would make it shimmer). */
  const moving = (c: Camera) => `translate(${-c.x * c.s}px, ${-c.y * c.s}px) scale(${c.s})`;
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
    // Window lights and gulls: on their own irregular times (opacity and transform only).
    wins.forEach((el, k) => {
      const o = windowLight(k, t);
      el.style.opacity = o < 0.01 ? '0' : o.toFixed(2);
    });
    gulls.forEach((el, k) => {
      const { home, r } = GULLS[k];
      const p = gullAt(k, home, r, t);
      el.style.transform = `translate(${(p.x - home[0]).toFixed(2)}px,${(p.y - home[1]).toFixed(2)}px)`;
    });
  }

  // ---- the clock: runs while the tab is visible and motion is allowed
  let clock = 0;
  onMount(() => {
    dpr = devicePixelRatio || 1;
    els = [...box.querySelectorAll<HTMLElement>('.cast > .actor')];
    wins = [...box.querySelectorAll<HTMLElement>('.pieces .window')];
    gulls = [...box.querySelectorAll<HTMLElement>('.pieces .gull-x')];
    uses = els.map((el) => el.querySelector('use')!);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    reduced = mq.matches;
    const onMq = () => (reduced = mq.matches);
    mq.addEventListener('change', onMq);
    const onVis = () => (hidden = document.hidden);
    onVis();
    document.addEventListener('visibilitychange', onVis);
    if (!comeBack()) onrest?.();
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

  const frame = () => new Promise<number>((r) => requestAnimationFrame(r));

  /** While the camera moves, what it flies into is laid out at the size it has on screen, so it stays sharp
   *  (sharpen.ts). */
  const sharpFor = (tr: Travel, c: Camera) => travelSharpener(box.querySelector<HTMLElement>('.world')!, tr, c);

  /**
   * The way in: one eased move from the whole map into the island's door (travel.ts), which the door layer follows
   * and takes over from. The page decides what happens with the travel (onselect); a click or key there skips it.
   */
  async function choose(e: MouseEvent, id: string) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (going) return;
    remember(id);
    if (calm) {
      onselect?.(id, { skipped: true });
      return;
    }
    // Hold the island lifted (as its plate is hot now) for the whole way, and hand the labels to the moving layer
    // first (same place, same frame).
    going = id;
    hot = id;
    labelsRide = true;
    await frame();
    const r = box.getBoundingClientRect();
    const ms = DOOR_MS.travel / pace;
    const tr = makeTravel(id, SPOTS[id], live ?? fitCamera(vw, vh), { x: r.left, y: r.top }, innerWidth, innerHeight, { lifted: true, t0: Infinity, ms, pace });
    arriveMs = ms;
    const sharp = sharpFor(tr, tr.from);
    const resetShot = () => {
      sharp.off();
      going = null;
      hot = null;
      live = null;
      labelsRide = false;
      labelsAlpha = 1;
      castAlpha = 1;
    };
    // Load and lay out the real destination before beginning the moving shot.
    const play = onselect?.(id, { skipped: false, travel: tr });
    if (!play) {
      resetShot();
      return;
    }
    await play.ready;
    if (!box?.isConnected || !play.active()) { resetShot(); return; }
    const t0 = await frame();
    tr.t0 = t0;
    const step = (now: number) => {
      if (!going || !box?.isConnected || !play.active()) { resetShot(); return; }
      const at = shotAt(tr, now);
      live = at.cam;
      if(at.move===0)sharp.at(at.cam);
      labelsAlpha = at.labels;
      castAlpha = at.cast;
      queueMicrotask(() => play.paint(at));
      if (!at.finished) requestAnimationFrame(step);
      else sharp.off();
    };
    step(t0);
  }

  /** Back from an island: start close on its landmark, part way along the way in, and pull back along the same path. */
  function comeBack() {
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(BACK_KEY);
      sessionStorage.removeItem(BACK_KEY);
    } catch {
      return;
    }
    if (!id || !SPOTS[id] || calm) return;
    const r = box.getBoundingClientRect();
    if (!r.width) return;
    const tr = makeTravel(id, SPOTS[id], fitCamera(r.width, r.height), { x: r.left, y: r.top }, innerWidth, innerHeight, { lifted: false, t0: 0, ms: 1, pace });
    const e0 = HANDOFF.back;
    const ms = DOOR_MS.back / pace;
    labelsRide = true;
    labelsAlpha = 0;
    castAlpha = 1 - ramp(e0, HANDOFF.cast);
    const close = cameraAt(tr, e0);
    live = close;
    const sharp = sharpFor(tr, close);
    const t0 = performance.now();
    const step = (now: number) => {
      if (!live || going) return;
      const t = Math.max(0, Math.min(1, (now - t0) / ms));
      const e = e0 * (1 - travelEase(t));
      const c = cameraAt(tr, e);
      live = c;
      sharp.at(c);
      labelsAlpha = 1 - ramp(e, HANDOFF.labels);
      castAlpha = 1 - ramp(e, HANDOFF.cast);
      if (t < 1) requestAnimationFrame(step);
      else {
        sharp.off();
        live = null;
        labelsRide = false;
        labelsAlpha = 1;
        castAlpha = 1;
        onrest?.();
      }
    };
    requestAnimationFrame(step);
    return true;
  }

</script>

<div class="hm" class:calm class:shooting={!!going} class:paused={hidden} class:zoomed={!!live} bind:this={box} bind:clientWidth={vw} bind:clientHeight={vh} data-testid="mainland-map">
  <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>{@html DEFS}</defs></svg>

  <div class="world" style:transform={live ? moving(live) : cameraTransform(cam, dpr)}>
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
      <Landmark spot={s} lift={hot === id} {id} arrive={going === id ? arriveMs : 0} />
    {/each}

    <div class="cast" aria-hidden="true" style:opacity={castAlpha < 1 ? castAlpha : null} style:visibility={castAlpha <= 0 ? 'hidden' : null}>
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
          <div class="pc gull-x" style="left:{p.x}px;top:{p.y}px">
            <div class="gull-y">
              <svg viewBox="-6 -4 12 6" width={12 * p.s} height={6 * p.s} style="left:{-6 * p.s}px;top:{-4 * p.s}px" overflow="visible">
                <g transform="scale({p.s * 1.6})" style="--flap:{p.dur.toFixed(2)}s;--flap-at:{p.delay.toFixed(2)}s"><use class="wing-a" href="#hm-a-gull-a" /><use class="wing-b" href="#hm-a-gull-b" /></g>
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
      <div class="mascot" style="left:{mx - 44}px;top:{my - 93.5}px" style:opacity={castAlpha < 1 ? castAlpha : null} data-testid="map-mascot" aria-hidden="true"><Mascot {pose} size={88} scenery={false} /></div>
    {/if}

  </div>
  <!-- Plates, badges and flags: one layer over the scene, laid out at the real size (CSS zoom, not a scale transform)
       so every glyph is rasterised sharp; it rides the camera's transform only while the camera moves. -->
  <div
    class="labels"
    style:transform={labelsRide ? (live ? moving(live) : cameraTransform(cam, dpr)) : `translate(${cameraOffset(cam, dpr).join('px, ')}px)`}
    style:opacity={labelsAlpha < 1 ? labelsAlpha : null}
    style:visibility={labelsAlpha <= 0 ? 'hidden' : null}
  >
    <!-- The zoom sits on an inner box: CSS zoom also scales the element's own transform, so the offset stays outside it. -->
    <div class="labels-in" style:zoom={labelsRide ? 1 : cam.s}>
      {#each ordered as t (t.id)}
        <Flag spot={SPOTS[t.id]} track={t} lift={hot === t.id} />
      {/each}
      <ol class="islands" aria-label="Languages">
        {#each ordered as t (t.id)}
          <Plate
            track={t}
            spot={SPOTS[t.id]}
            lm={landmarkRect(t.id)}
            here={here === t.id}
            start={starts.includes(t.id)}
            dueShift={DUE_SHIFT[t.id] ?? 0}
            flipDue={BADGE_FLIP.due.includes(t.id)}
            flipBoss={BADGE_FLIP.boss.includes(t.id)}
            bossTop={BADGE_FLIP.bossTop.includes(t.id)}
            onchoose={(e) => choose(e, t.id)}
            onhot={(on) => going || (on ? (hot = t.id) : hot === t.id && (hot = null))}
          />
        {/each}
      </ol>
    </div>
  </div>
</div>


