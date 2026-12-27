<script lang="ts">
  // The phone map: the board's scrolling portrait map of direction A, full width, as tall as it needs. Same props,
  // drawings, plates and motion code as the laptop map (MainlandMap.svelte), with a smaller cast; choosing an island
  // flies the camera into its door (travel.ts) as on the laptop, and the door layer takes over.
  import { onMount } from 'svelte';
  import './map.css';
  import Mascot from '../../ui/Mascot.svelte';
  import Landmark from './Landmark.svelte';
  import Plate from './Plate.svelte';
  import Flag from './Flag.svelte';
  import type { MascotPose } from '../model';
  import { actorBox, defsMarkup } from './art';
  import { landmarkRect, type Camera } from './layout';
  import { DOOR_MS } from './doors';
  import { makeTravel, type Travel } from './travel';
  import { shotAt } from './shot';
  import type { PlayEntrance } from './doorway.svelte';
  import { travelSharpener } from './sharpen';
  import { trailOrder, type MapTrack } from './model';
  import { dolphins, DOLPHINS_MAX, poseAt, stillTime, type Pose } from './motion';
  import { P_BADGE_FLIP, P_PLATE_SCALE, P_RIVER_D, P_SPOTS, P_WORLD, PHONE_DOLPHINS, PHONE_TIMELINES, phoneGround, phonePieces } from './phone';

  let {
    tracks,
    currentId = null,
    pose = 'idle',
    suggest,
    still = false,
    speed = 1,
    pace = 1,
    onselect,
  }: {
    tracks: MapTrack[];
    currentId?: string | null;
    pose?: MascotPose;
    suggest?: string[];
    still?: boolean;
    speed?: number;
    pace?: number;
    onselect?: (id: string, how: { skipped: boolean; travel?: Travel }) => PlayEntrance | void;
  } = $props();

  const DEFS = defsMarkup();
  const GROUND = phoneGround();
  const PIECES = phonePieces();
  const STILL_T = stillTime(PHONE_TIMELINES);
  const W = P_WORLD;
  const slots = [
    ...PHONE_TIMELINES.map((tl) => ({ key: tl.actor.id, first: `${tl.actor.kind}-s`, vars: tl.actor.colors ? `--c:${tl.actor.colors.c};--s:${tl.actor.colors.s ?? '#f1c27d'}` : '', sc: tl.actor.scale ?? 1 })),
    ...Array.from({ length: DOLPHINS_MAX * 2 }, (_, i) => ({ key: `d-${i}`, first: i < DOLPHINS_MAX ? 'dolphin' : 'ripple', vars: '', sc: 1 })),
  ];

  let box: HTMLDivElement;
  let vw = $state(390);
  let reduced = $state(false);
  let hidden = $state(false);
  let going = $state<string | null>(null);
  let arriveMs = $state(0);
  let live = $state<Camera | null>(null);
  let labelsAlpha = $state(1);
  let castAlpha = $state(1);
  let hot = $state<string | null>(null);
  let els: HTMLElement[] = [];
  let uses: SVGUseElement[] = [];
  const shown = slots.map((s) => s.first);
  const calm = $derived(still || reduced);
  const s = $derived(vw / W.w);
  const byId = $derived(new Map(tracks.map((t) => [t.id, t])));
  const ordered = $derived(trailOrder(tracks.filter((t) => P_SPOTS[t.id])));
  const starts = $derived(suggest ?? (tracks.some((t) => t.started) ? [] : ['py', 'js']));
  const here = $derived(currentId && P_SPOTS[currentId] ? currentId : null);
  const transform = $derived(live ? `translate(${-live.x * live.s}px, ${-live.y * live.s}px) scale(${live.s})` : `scale(${s})`);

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
    for (const tl of PHONE_TIMELINES) place(i++, poseAt(tl, t));
    for (const p of dolphins(t, W, PHONE_DOLPHINS)) place(i++, p);
  }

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
    return () => {
      mq.removeEventListener('change', onMq);
      document.removeEventListener('visibilitychange', onVis);
    };
  });
  $effect(() => {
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

  let ride = $state(false);
  async function choose(e: MouseEvent, id: string) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (going) return;
    if (calm) return onselect?.(id, { skipped: true });
    going = id;
    hot = id;
    // Labels ride the camera's transform (same place, same frame) before the travel starts.
    ride = true;
    const frame = () => new Promise<number>((r) => requestAnimationFrame(r));
    await frame();
    const r = box.getBoundingClientRect();
    const ms = DOOR_MS.travel / pace;
    const tr = makeTravel(id, P_SPOTS[id], { s, x: 0, y: 0 }, { x: r.left, y: r.top }, innerWidth, innerHeight, { lifted: true, t0: Infinity, ms, pace });
    arriveMs = ms;
    // What the camera flies into is laid out at the size it has on screen, so it stays sharp (sharpen.ts).
    const sharp = travelSharpener(box.querySelector<HTMLElement>('.world')!, tr, tr.from);
    // The door layer mounts now (hidden); the move starts on the frame after.
    const play = onselect?.(id, { skipped: false, travel: tr });
    if (!play) {
      sharp.off();
      return;
    }
    await play.ready;
    if (!box?.isConnected || !play.active()) { sharp.off(); return; }
    const t0 = await frame();
    tr.t0 = t0;
    const step = (now: number) => {
      if (!going || !box?.isConnected || !play.active()) { sharp.off(); return; }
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
</script>

<div class="hm phone" class:calm class:shooting={!!going} class:paused={hidden} bind:this={box} bind:clientWidth={vw} style="height:{W.h * s}px;--pz:{P_PLATE_SCALE}" data-testid="mainland-map">
  <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>{@html DEFS}</defs></svg>
  <div class="world" style:transform>
    <svg class="layer" viewBox="-40 -40 {W.w + 80} {W.h + 80}" style="left:-40px;top:-40px;width:{W.w + 80}px;height:{W.h + 80}px" aria-hidden="true">{@html GROUND}</svg>
    <svg class="layer flow" viewBox="0 0 {W.w} {W.h}" style="left:0;top:0;width:{W.w}px;height:{W.h}px" aria-hidden="true">
      <g clip-path="url(#hmp-main)"><path d={P_RIVER_D} fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 16" stroke-linecap="round" opacity=".85" /></g>
    </svg>
    <div class="pieces" aria-hidden="true">
      {#each PIECES as p, i (i)}
        <div class="pc {p.kind === 'cloud' ? 'drift cloud' : p.kind}" style="left:{p.x}px;top:{p.y}px;animation-delay:{p.delay.toFixed(2)}s;animation-duration:{p.dur.toFixed(2)}s;{Object.entries(p.vars ?? {}).map(([k, v]) => `${k}:${v}`).join(';')}">
          <svg viewBox="{p.box[0]} {p.box[1]} {p.box[2]} {p.box[3]}" width={p.box[2] * p.s} height={p.box[3] * p.s} style="left:{p.box[0] * p.s}px;top:{p.box[1] * p.s}px" overflow="visible"><use href="#hm-{p.sprite}" /></svg>
        </div>
      {/each}
    </div>
    {#each Object.entries(P_SPOTS) as [id, sp] (id)}
      <Landmark spot={sp} lift={hot === id} {id} arrive={going === id ? arriveMs : 0} />
    {/each}
    <div class="cast" aria-hidden="true" style:opacity={castAlpha < 1 ? castAlpha : null} style:visibility={castAlpha <= 0 ? 'hidden' : null}>
      {#each slots as sl (sl.key)}
        {@const b = actorBox(sl.first)}
        <div class="actor" style="{sl.vars};visibility:hidden">
          <svg viewBox="{b[0]} {b[1]} {b[2]} {b[3]}" width={b[2]} height={b[3]} style="left:{b[0]}px;top:{b[1]}px" overflow="visible"><use href="#hm-a-{sl.first}" /></svg>
        </div>
      {/each}
    </div>
    {#if here}
      {@const [mx, my] = P_SPOTS[here].mascot}
      <div class="mascot" style="left:{mx - 31}px;top:{my - 66}px" style:opacity={castAlpha < 1 ? castAlpha : null} data-testid="map-mascot" aria-hidden="true"><Mascot {pose} size={62} scenery={false} /></div>
    {/if}
  </div>
  <!-- Plates and flags, laid out at the real size (CSS zoom) so their text stays sharp; they ride the zoom transform
       only while it plays. -->
  <div class="labels" style:transform={ride ? transform : 'none'} style:opacity={labelsAlpha < 1 ? labelsAlpha : null} style:visibility={labelsAlpha <= 0 ? 'hidden' : null}>
    <div class="labels-in" style:zoom={ride ? 1 : s}>
    {#each ordered as t (t.id)}
      <Flag spot={P_SPOTS[t.id]} track={t} lift={hot === t.id} />
    {/each}
    <ol class="islands" aria-label="Languages">
      {#each ordered as t (t.id)}
        <Plate
          track={t}
          spot={P_SPOTS[t.id]}
          lm={landmarkRect(t.id, P_SPOTS)}
          here={here === t.id}
          start={starts.includes(t.id)}
          flipDue={P_BADGE_FLIP.due.includes(t.id)}
          flipBoss={P_BADGE_FLIP.boss.includes(t.id)}
          onchoose={(e) => choose(e, t.id)}
          onhot={(on) => going || (on ? (hot = t.id) : hot === t.id && (hot = null))}
        />
      {/each}
    </ol>
  </div>
  </div>
</div>
