<script lang="ts">
  // The tour on screen: a modal layer above the router (mounted in App.svelte while a tour runs), so it stays up as
  // the pages change under it. For each stop it brings the thing into view, lights it, walks Inky over to stand
  // beside it (never on it: place.ts) and lets Inky say its line. On a page Inky gets about with cartoon moves chosen
  // by direction (moves.ts): a walk, a dash, a hop or a leap up, a drip straight down, a run off a ledge. To another
  // page inside a chapter it dashes off one edge of the window and in from the other; the door (Doorway.svelte) is
  // only for going from one chapter to the next. Started from the home card, Inky first steps out of the card, pokes
  // the button that was pressed and leaps up to the first stop. When the tour proper ends it offers the optional
  // chapters. It is a modal <dialog>, so the page behind is inert and Esc closes it; closing
  // or finishing takes the learner back to where they started. Under reduced motion nothing walks, wipes or opens:
  // Inky and the bubble simply appear at each stop. The tour only looks: it never clicks anything on the page.
  import { onMount, tick, untrack } from 'svelte';
  import { settingsDialog } from '../settings.svelte';
  import { track } from '../track.svelte';
  import type { Language } from '../types';
  import { GESTURES } from '../avatar/art/gesture';
  import { CHAPTERS, EXTRAS_OFFER, type TourStep } from './chapters';
  import Doorway from './Doorway.svelte';
  import Guide, { walkMs as stride, type GuideGesture } from './Guide.svelte';
  import { chooseMove, WALK_MAX } from './moves';
  import { place, type Box, type Placement } from './place';
  import { tour, type TourIntro } from './tour.svelte';

  let dialog: HTMLDialogElement;
  let bubbleEl = $state<HTMLDivElement>();
  let nextBtn = $state<HTMLButtonElement>();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WIPE_MS = 200;
  /** A gesture the guide has, else the nearest it does have (the moving gestures were added after the standing ones). */
  const pose = (g: string, or: GuideGesture): GuideGesture => ((GESTURES as readonly string[]).includes(g) ? (g as GuideGesture) : or);

  let vw = $state(innerWidth);
  let vh = $state(innerHeight);
  const phone = $derived(vw < 700);
  const size = $derived(phone ? 84 : 120);
  const guideBox = $derived({ w: Math.round((size * 160) / 180), h: size });

  let spot = $state<Box | null>(null);
  let gpos = $state({ x: -400, y: 200 });
  let moveMs = $state(0);
  let bubble = $state<Box>({ x: 0, y: 0, w: 0, h: 0 });
  let gesture = $state<GuideGesture>('idle');
  let facing = $state<'left' | 'right'>('right');
  let aim = $state<'up' | 'level' | 'down'>('level');
  let phase = $state<'moving' | 'ready'>('moving');
  let wipe = $state<'off' | 'in' | 'out'>('off');
  let menu = $state(false);
  /** The door Inky is taking, if any; `away` while it is between pages (through one door, not yet out of the next). */
  let door = $state<'leave' | 'arrive' | null>(null);
  let away = $state(false);
  /** Stepping out of the home card: the page is not dimmed yet. */
  let intro = $state(false);
  let doorDone: (() => void) | null = null;
  /** Inky's box (moved across the window) and the body inside it (squashed and stretched), for the cartoon moves. */
  let standEl = $state<HTMLDivElement>();
  let bodyEl = $state<HTMLDivElement>();
  /** Speed lines trailing a dash, Inky off the ground (no shadow under it), and the puffs and puddles a move leaves. */
  let lines = $state(false);
  let airborne = $state(false);
  let fx = $state<{ id: number; kind: 'puff' | 'puddle'; x: number; y: number }[]>([]);
  let fxId = 0;
  const anims: Animation[] = [];
  /** The chapter the last stop belonged to: a change of chapter is what the door is for. */
  let lastChapter: number | null = null;
  let placed = false;
  let anchorEl: Element | null = null;
  let seq = 0;

  // Where the learner was, to put back at the end.
  const startY = scrollY;
  const startTrack = track.current;

  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const here = () => location.hash.replace(/^#/, '') || '/';
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const rectOf = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };

  /** The stop's thing, once it is on the page (lazy pages and their content take a moment); null if it never shows. */
  async function find(anchor: string, mine: number): Promise<Element | null> {
    for (const t0 = performance.now(); mine === seq && performance.now() - t0 < 4000; await wait(80)) {
      const sel = anchor.startsWith('testid:') ? `[data-testid="${CSS.escape(anchor.slice(7))}"]` : `[data-tour="${CSS.escape(anchor)}"]`;
      const el = [...document.querySelectorAll(sel)].find(visible);
      if (el) return el;
    }
    return null;
  }

  /** Wait until the page has stopped scrolling (the thing's box holds still). */
  async function settled(el: Element) {
    let last = NaN;
    let calm = 0;
    for (let i = 0; i < 30 && calm < 3; i++) {
      const top = el.getBoundingClientRect().top;
      calm = Math.abs(top - last) < 0.5 ? calm + 1 : 0;
      last = top;
      await wait(50);
    }
  }

  /** Where everything goes for the thing as it lies now; the lit box and the bubble take their places at once. */
  function arrange(): Placement {
    const b = { w: bubbleEl?.offsetWidth ?? 340, h: bubbleEl?.offsetHeight ?? 180 };
    const p = place(anchorEl && visible(anchorEl) ? rectOf(anchorEl) : null, vw, vh, guideBox, b, phone);
    spot = p.spot;
    bubble = p.bubble;
    return p;
  }
  function stand(x: number, y: number) {
    moveMs = 0;
    gpos = { x, y };
    placed = true;
  }

  /**
   * Walk Inky to (x, y): along the ground first, then any climb, at the pace of its step cycle (Guide's walkMs), so
   * the planted foot does not slide.
   */
  async function walkTo(x: number, y: number, mine: number) {
    const legs: [number, number][] = [
      [x, gpos.y],
      [x, y],
    ];
    for (const [tx, ty] of legs) {
      const dx = tx - gpos.x;
      const dist = Math.hypot(dx, ty - gpos.y);
      if (dist < 3) continue;
      if (Math.abs(dx) > 3) facing = dx < 0 ? 'left' : 'right';
      gesture = 'walk';
      moveMs = Math.max(80, stride(dist, size));
      await tick();
      gpos = { x: tx, y: ty };
      await wait(moveMs);
      if (mine !== seq) return;
    }
    moveMs = 0;
  }

  // ---- the cartoon moves. Each sets Inky's place to where the move ends and plays the way there over it (the Web
  // Animations API on the box and on the body), so stopping a move part-way leaves Inky standing at its end.
  const at = (x: number, y: number) => `translate(${x}px, ${y}px)`;
  function play(el: Element | undefined, frames: Keyframe[], ms: number): Promise<void> {
    if (!el) return wait(ms);
    const a = el.animate(frames, { duration: ms, fill: 'none' });
    anims.push(a);
    // Not for ever: in a tab that draws no frames an animation never finishes.
    return Promise.race([a.finished.then(() => {}, () => {}), wait(ms + 250)]);
  }
  /** Stop whatever is playing and take its effects off the screen. */
  function halt() {
    for (const a of anims.splice(0)) a.cancel();
    lines = false;
    airborne = false;
    fx = [];
  }
  function mark(kind: 'puff' | 'puddle', x: number, y: number) {
    const id = ++fxId;
    fx = [...fx, { id, kind, x: x + guideBox.w / 2, y: y + guideBox.h }];
    setTimeout(() => (fx = fx.filter((f) => f.id !== id)), 560);
  }
  const later = (ms: number, mine: number, f: () => void) => setTimeout(() => mine === seq && f(), ms);
  /** Take the place (x, y) at once; the animation played over it shows the way there. */
  async function jumpTo(x: number, y: number) {
    moveMs = 0;
    gpos = { x, y };
    await tick();
  }

  /** A dash: lean back, zip across with speed lines, skid to a stop in a puff of dust. About 0.9 s however far. */
  async function dash(x: number, y: number, mine: number, o: { windup?: boolean; skid?: boolean } = {}) {
    const { windup = true, skid = true } = o;
    const p0 = { ...gpos };
    const d = x < p0.x ? -1 : 1;
    const T = 380 + (windup ? 190 : 0) + (skid ? 270 : 0);
    const a = windup ? 190 / T : 0;
    const b = skid ? 1 - 270 / T : 1;
    facing = d < 0 ? 'left' : 'right';
    gesture = pose('run', 'walk');
    later(a * T, mine, () => (lines = true));
    later(b * T, mine, () => {
      lines = false;
      if (skid) mark('puff', x - d * 14, y);
    });
    await jumpTo(x, y);
    const lean = (deg: number, sx: number, sy: number) => `rotate(${deg * d}deg) scale(${sx}, ${sy})`;
    const body: Keyframe[] = [{ transform: 'none', offset: 0 }];
    if (windup) body.push({ transform: lean(-15, 0.93, 1.05), offset: a * 0.85 });
    body.push({ transform: lean(16, 1.2, 0.88), offset: a + 0.06 }, { transform: lean(16, 1.2, 0.88), offset: skid ? b : 1 });
    if (skid) body.push({ transform: lean(-13, 0.95, 1.04), offset: b + (1 - b) * 0.35 }, { transform: 'none', offset: 1 });
    await Promise.all([
      play(
        standEl,
        [
          { transform: at(p0.x, p0.y), offset: 0 },
          ...(windup ? [{ transform: at(p0.x - d * 10, p0.y), offset: a, easing: skid ? 'cubic-bezier(0.5, 0, 0.3, 1)' : 'cubic-bezier(0.6, 0, 0.9, 0.5)' }] : []),
          ...(skid ? [{ transform: at(x - d * 22, y), offset: b, easing: 'ease-out' }] : []),
          { transform: at(x, y), offset: 1 },
        ],
        T,
      ),
      play(bodyEl, body, T),
    ]);
  }

  /** A hop or a leap: a crouch, one arc through the air (stretching on the way up), a squash on landing. */
  async function arc(x: number, y: number, mine: number, kind: 'hop' | 'leap') {
    const p0 = { ...gpos };
    const dist = Math.hypot(x - p0.x, y - p0.y);
    const crouch = 120;
    const air = kind === 'hop' ? 360 : Math.max(600, Math.min(880, 480 + dist * 0.4));
    const land = 160;
    const T = crouch + air + land;
    const h = kind === 'hop' ? 34 + Math.abs(y - p0.y) * 0.3 : Math.max(70, Math.min(170, dist * 0.22));
    if (Math.abs(x - p0.x) > 3) facing = x < p0.x ? 'left' : 'right';
    gesture = 'idle';
    later(crouch, mine, () => {
      gesture = pose('jump', 'cheer');
      airborne = true;
    });
    later(crouch + air, mine, () => {
      gesture = 'idle';
      airborne = false;
      mark('puff', x, y);
    });
    await jumpTo(x, y);
    const N = 12;
    const flight: Keyframe[] = Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N;
      return { transform: at(p0.x + (x - p0.x) * t, p0.y + (y - p0.y) * t - h * 4 * t * (1 - t)), offset: (crouch + air * t) / T };
    });
    const f = (ms: number) => ms / T;
    await Promise.all([
      play(standEl, [{ transform: at(p0.x, p0.y), offset: 0 }, ...flight, { transform: at(x, y), offset: 1 }], T),
      play(
        bodyEl,
        [
          { transform: 'none', offset: 0 },
          { transform: 'scale(1.17, 0.76)', offset: f(crouch * 0.85) },
          { transform: 'scale(0.88, 1.2)', offset: f(crouch + air * 0.14) },
          { transform: 'scale(1, 1)', offset: f(crouch + air * 0.5) },
          { transform: 'scale(0.92, 1.12)', offset: f(crouch + air * 0.92) },
          { transform: 'scale(1.22, 0.74)', offset: f(crouch + air + land * 0.35) },
          { transform: 'none', offset: 1 },
        ],
        T,
      ),
    ]);
    airborne = false;
  }

  /** A drip: Inky is an ink drop, so straight down it stretches thin, falls, splats into a puddle and springs back. */
  async function drip(x: number, y: number, mine: number) {
    const p0 = { ...gpos };
    const [stretch, fall, splat, spring] = [160, 300, 140, 240];
    const T = stretch + fall + splat + spring;
    gesture = pose('fall', 'idle');
    airborne = true;
    later(stretch + fall, mine, () => {
      airborne = false;
      mark('puddle', x, y);
    });
    later(stretch + fall + splat, mine, () => (gesture = 'idle'));
    await jumpTo(x, y);
    const f = (ms: number) => ms / T;
    await Promise.all([
      play(
        standEl,
        [
          { transform: at(p0.x, p0.y), offset: 0, easing: 'ease-out' },
          { transform: at(p0.x, p0.y - 12), offset: f(stretch), easing: 'cubic-bezier(0.55, 0, 1, 0.5)' },
          { transform: at(x, y), offset: f(stretch + fall) },
          { transform: at(x, y), offset: 1 },
        ],
        T,
      ),
      play(
        bodyEl,
        [
          { transform: 'none', offset: 0 },
          { transform: 'scale(0.74, 1.28)', offset: f(stretch) },
          { transform: 'scale(0.6, 1.46)', offset: f(stretch + fall * 0.85) },
          { transform: 'scale(1.75, 0.22)', offset: f(stretch + fall + splat * 0.45) },
          { transform: 'scale(1.68, 0.26)', offset: f(stretch + fall + splat) },
          { transform: 'scale(0.86, 1.18)', offset: f(stretch + fall + splat + spring * 0.55) },
          { transform: 'none', offset: 1 },
        ],
        T,
      ),
    ]);
    airborne = false;
  }

  /** Off a ledge: across until it is over the place, a beat hanging in the air with nothing underfoot, then the drip. */
  async function ledge(x: number, y: number, mine: number) {
    if (Math.abs(x - gpos.x) > WALK_MAX) await dash(x, gpos.y, mine, { skid: false });
    else await walkTo(x, gpos.y, mine);
    if (mine !== seq) return;
    lines = false;
    gesture = 'idle';
    airborne = true;
    await play(bodyEl, [{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.04, 0.97)', offset: 0.45 }, { transform: 'translateY(-4px)', offset: 0.8 }, { transform: 'none' }], 300);
    if (mine !== seq) return;
    await drip(x, y, mine);
  }

  /** To (x, y) on this page, by the move its direction and distance call for (moves.ts). */
  async function travel(x: number, y: number, mine: number) {
    const m = chooseMove(x - gpos.x, y - gpos.y);
    dialog.dataset.move = m;
    if (m === 'walk') await walkTo(x, y, mine);
    else if (m === 'dash') await dash(x, y, mine);
    else if (m === 'hop' || m === 'leap') await arc(x, y, mine, m);
    else if (m === 'drip') await drip(x, y, mine);
    else if (m === 'ledge') await ledge(x, y, mine);
  }

  /** Off the nearer edge of the window (the way to another page of the same chapter), remembering which side. */
  let exit: -1 | 1 = 1;
  async function dashOff(mine: number) {
    exit = gpos.x + guideBox.w / 2 < vw / 2 ? -1 : 1;
    dialog.dataset.move = 'edge';
    await dash(exit < 0 ? -guideBox.w - 60 : vw + 60, gpos.y, mine, { skid: false });
    lines = false;
    away = true;
  }

  /** Play a door and wait for it (not for ever: a door that never reports is taken as done). */
  function through(mode: 'leave' | 'arrive'): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        if (doorDone !== done) return;
        doorDone = null;
        if (mode === 'leave') away = true;
        door = null;
        resolve();
      };
      doorDone = done;
      away = false;
      door = mode;
      setTimeout(done, 4000);
    });
  }

  /** From the home card: Inky steps out of the card, past its border, walks to the button that was pressed and pokes it. */
  async function stepOut(i: TourIntro, mine: number) {
    intro = true;
    gesture = 'idle';
    facing = 'right';
    stand(i.from.x + i.from.w / 2 - guideBox.w / 2, i.from.y + i.from.h - guideBox.h);
    await wait(120);
    const b = i.button.getBoundingClientRect();
    const out = Math.max(8, i.card.x - guideBox.w - 6);
    // Out past the card's border, then up or down to the button if that is a step or two; else it points from here.
    const level = Math.max(8, Math.min(vh - guideBox.h - 8, b.top + b.height / 2 - guideBox.h * 0.55));
    await walkTo(out, stride(Math.abs(level - gpos.y), size) < 600 ? level : gpos.y, mine);
    if (mine !== seq) return;
    const dy = b.top + b.height / 2 - (gpos.y + guideBox.h * 0.45);
    gesture = 'point';
    facing = 'right';
    aim = dy < -guideBox.h * 0.45 ? 'up' : dy > guideBox.h * 0.45 ? 'down' : 'level';
    await wait(220);
    i.button.classList.add('tour-poked');
    await wait(240);
    i.button.classList.remove('tour-poked');
    intro = false;
  }

  /** The Settings dialog, for stops inside it: Inky pokes the cog, it opens, and the tour steps back in front of it. */
  let openedSettings = false;
  async function settings(want: boolean) {
    if (want === settingsDialog.open) return;
    if (want) {
      const cog = document.querySelector('[data-tour="settings"]');
      if (!still) {
        cog?.classList.add('tour-poked');
        await wait(280);
        cog?.classList.remove('tour-poked');
      }
      settingsDialog.open = true;
      openedSettings = true;
      await tick();
      await wait(still ? 0 : 200);
      // Settings is a modal dialog too, and the last one shown is in front: show the tour again so it is this one.
      dialog.close();
      dialog.showModal();
    } else {
      settingsDialog.open = false;
      await tick();
    }
  }

  async function run(step: TourStep, mine: number) {
    halt();
    phase = 'moving';
    menu = false;
    // A new chapter (also the first stop of a tour started from a Tutorial button or the menu) is what the door is for.
    const fresh = lastChapter !== tour.chapterIndex;
    lastChapter = tour.chapterIndex;
    await tick();
    const opening = tour.intro;
    tour.intro = null;
    if (opening && !placed && !still && !phone) await stepOut(opening, mine);
    if (mine !== seq) return;
    const leapt = !!opening && placed;
    const viaDoor = fresh && !leapt;
    const turn = here() !== step.route;
    if (placed && !still) {
      if (viaDoor) {
        dialog.dataset.move = 'door';
        await through('leave');
      } else if (turn) await dashOff(mine);
    }
    if (mine !== seq) return;
    if (turn) {
      if (!still) {
        wipe = 'in';
        await wait(WIPE_MS);
      }
      location.hash = `#${step.route}`;
      // Let the router swap the pages first, so a thing both pages have (the cog) is looked for on the new one.
      await wait(90);
    }
    await settings(!!step.settings);
    if (mine !== seq) return;
    anchorEl = step.anchor ? await find(step.anchor, mine) : null;
    if (mine !== seq) return;
    // On the same page Inky sets off as the page starts to scroll, not after it has stopped: the places are taken
    // with the page already where it will end up (a jump there and back, never painted), then it scrolls and Inky
    // travels together.
    let early: Placement | null = null;
    if (anchorEl) {
      const tall = anchorEl.getBoundingClientRect().height > innerHeight * 0.6;
      const [x0, y0] = [scrollX, scrollY];
      anchorEl.scrollIntoView({ block: tall || phone ? 'start' : 'center', inline: 'center', behavior: 'instant' });
      if (phone || tall) scrollBy({ top: -12, behavior: 'instant' });
      const [x1, y1] = [scrollX, scrollY];
      const moved = x1 !== x0 || y1 !== y0;
      if (moved && !turn && !still) {
        if (placed && !viaDoor && !leapt && !away) early = arrange();
        scrollTo({ left: x0, top: y0, behavior: 'instant' });
        scrollTo({ left: x1, top: y1, behavior: 'smooth' });
      }
      // Nothing to wait for when the page did not have to move (a new page still settles its layout).
      if (!early && (moved || turn || !placed)) await settled(anchorEl);
      // A smooth scroll that never ran (a background tab): go there at once rather than light an empty screen.
      const r = anchorEl.getBoundingClientRect();
      if (r.bottom < 40 || r.top > innerHeight - 40) anchorEl.scrollIntoView({ block: tall || phone ? 'start' : 'center', inline: 'center', behavior: 'auto' });
    }
    if (wipe === 'in') {
      wipe = 'out';
      await wait(WIPE_MS);
      wipe = 'off';
    }
    if (mine !== seq) return;
    await tick();
    if (anchorEl && !anchorEl.isConnected && step.anchor) anchorEl = await find(step.anchor, mine);
    if (mine !== seq) return;
    const p = early ?? arrange();
    if (still) stand(p.guide.x, p.guide.y);
    else if (leapt) {
      // From the home card: one leap up to the first stop.
      dialog.dataset.move = 'leap';
      await arc(p.guide.x, p.guide.y, mine, 'leap');
    } else if (viaDoor || !placed) {
      // Out of a door at the new place: a new chapter, or a page's Tutorial button starting the tour.
      dialog.dataset.move = 'door';
      facing = p.facing;
      stand(p.guide.x, p.guide.y);
      await through('arrive');
    } else if (away) {
      // Another page of the same chapter: in from the edge opposite the one it left by.
      stand(exit < 0 ? vw + 60 : -guideBox.w - 60, p.guide.y);
      away = false;
      await tick();
      await dash(p.guide.x, p.guide.y, mine, { windup: false });
    } else await travel(p.guide.x, p.guide.y, mine);
    if (mine !== seq) return;
    if (early && anchorEl) await settled(anchorEl);
    if (mine !== seq) return;
    // If the page moved under Inky meanwhile (a scroll still easing out), take the places again from where things are now.
    const q = arrange();
    if (Math.hypot(q.guide.x - gpos.x, q.guide.y - gpos.y) > 4) stand(q.guide.x, q.guide.y);
    lines = false;
    airborne = false;
    away = false;
    gesture = step.gesture;
    facing = q.facing;
    aim = q.aim;
    phase = 'ready';
    // Once the line has been up a while, the hands rest.
    setTimeout(() => {
      if (mine === seq && phase === 'ready' && gesture === 'talk') gesture = 'idle';
    }, 9000);
    await tick();
    if (!dialog.contains(document.activeElement) || document.activeElement === dialog) nextBtn?.focus({ preventScroll: true });
  }

  $effect(() => {
    const step = tour.step;
    void tour.chapterIndex;
    void tour.stepIndex;
    if (step) untrack(() => void run(step, ++seq));
  });

  // The tour proper is over and the extras are on offer: Inky says so where it stands.
  $effect(() => {
    if (!tour.offering) return;
    untrack(() => {
      gesture = 'talk';
      void tick().then(() => {
        const p = arrange();
        stand(p.guide.x, p.guide.y);
        nextBtn?.focus({ preventScroll: true });
      });
    });
  });

  /** Back where the learner started: the page, the place on it and the track that was current. */
  function leave() {
    seq++;
    halt();
    if (openedSettings) settingsDialog.open = false;
    const origin = tour.origin;
    tour.stop();
    if ((location.hash || '#/') !== origin) location.hash = origin;
    else scrollTo(0, startY);
    if (track.current !== startTrack) setTimeout(() => track.set(startTrack as Language), 0);
  }
  // One thing at a time: while Inky is on its way the controls wait.
  const next = () => {
    if (phase !== 'ready') return;
    // With the extras on offer, the main button finishes; "Show me the extras" goes on.
    if (tour.offering || !tour.next()) leave();
  };
  const extras = () => {
    if (phase === 'ready' && tour.offering) tour.next();
  };
  const back = () => {
    if (phase === 'ready') tour.back();
  };
  const jump = (i: number) => {
    if (phase === 'ready') tour.open(i);
  };
  const first = $derived(tour.chapterIndex === 0 && tour.stepIndex === 0);
  const nextLabel = $derived(tour.offering ? 'Finish' : !tour.atChapterEnd ? 'Next' : tour.hasNextChapter ? 'Next chapter' : 'Finish');
  const words = $derived((tour.offering ? EXTRAS_OFFER : (tour.step?.say ?? '')).split(' '));
  /** "Chapter 2 of 5" for the tour proper, "Extra 1 of 2" for the optional chapters after it. */
  const kicker = $derived.by(() => {
    const c = tour.chapter;
    if (!c) return '';
    const group = CHAPTERS.filter((x) => !!x.optional === !!c.optional);
    return `${c.optional ? 'Extra' : 'Chapter'} ${group.indexOf(c) + 1} of ${group.length}`;
  });

  function keys(e: KeyboardEvent) {
    const onButton = e.target instanceof HTMLElement && e.target.closest('button');
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !onButton)) {
      e.preventDefault();
      if (phase === 'ready' && !tour.offering) next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!first && phase === 'ready') back();
    }
  }

  onMount(() => {
    dialog.showModal();
    const onSize = () => {
      vw = innerWidth;
      vh = innerHeight;
      if (phase === 'ready')
        tick().then(() => {
          const p = arrange();
          stand(p.guide.x, p.guide.y);
        });
    };
    // The page behind stays where the tour put it: the wheel and touch moves stop here.
    const hold = (e: Event) => e.preventDefault();
    addEventListener('resize', onSize);
    dialog.addEventListener('wheel', hold, { passive: false });
    dialog.addEventListener('touchmove', hold, { passive: false });
    return () => {
      seq++;
      removeEventListener('resize', onSize);
      if (dialog.open) dialog.close();
    };
  });

  const tail = $derived.by(() => {
    const gx = gpos.x + guideBox.w / 2;
    const gy = gpos.y + guideBox.h * 0.4;
    if (phone) return { side: 'top', at: Math.max(24, Math.min(bubble.w - 24, gx - bubble.x)) };
    if (bubble.x >= gpos.x + guideBox.w) return { side: 'left', at: Math.max(24, Math.min(bubble.h - 24, gy - bubble.y)) };
    if (bubble.x + bubble.w <= gpos.x) return { side: 'right', at: Math.max(24, Math.min(bubble.h - 24, gy - bubble.y)) };
    return { side: bubble.y < gpos.y ? 'bottom' : 'top', at: Math.max(24, Math.min(bubble.w - 24, gx - bubble.x)) };
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
  class="tour"
  class:still
  class:phone
  bind:this={dialog}
  data-testid="tour"
  data-state={phase}
  data-chapter={tour.chapter?.id}
  data-step={tour.stepIndex}
  data-offering={tour.offering}
  aria-label="Tour: {tour.chapter?.title}"
  onkeydown={keys}
  oncancel={(e) => {
    e.preventDefault();
    leave();
  }}
>
  <div
    class="spot"
    class:none={!spot}
    class:undimmed={intro}
    style:left="{spot ? spot.x : vw / 2}px"
    style:top="{spot ? spot.y : vh / 2}px"
    style:width="{spot?.w ?? 0}px"
    style:height="{spot?.h ?? 0}px"
  ></div>
  <div class="wipe {wipe}" aria-hidden="true"></div>
  {#each fx as f (f.id)}
    <svg class="fx" viewBox="-40 -24 80 30" width="80" height="30" style:left="{f.x - 40}px" style:top="{f.y - 24}px" aria-hidden="true">
      {#if f.kind === 'puff'}
        <g class="cloud"><circle cx="-16" cy="-4" r="8" /><circle cx="-3" cy="-9" r="10" /><circle cx="13" cy="-5" r="8" /></g>
      {:else}
        <ellipse class="pool" cx="0" cy="0" rx="34" ry="5" /><path class="drops" d="M-30 -8 l-5 -8 M0 -10 v-10 M30 -8 l5 -8" />
      {/if}
    </svg>
  {/each}
  <div class="stand" class:airborne bind:this={standEl} style:transform="translate({gpos.x}px, {gpos.y}px)" style:transition-duration="{moveMs}ms" style:width="{guideBox.w}px" style:height="{guideBox.h}px">
    {#if lines}
      <svg class="lines" class:left={facing === 'left'} viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><path d="M2 12 H46 M14 30 H58 M4 48 H40" /></svg>
    {/if}
    <div class="body" bind:this={bodyEl}>
      {#if door}
        {#key door}<Doorway mode={door} {facing} {size} ondone={() => doorDone?.()} />{/key}
      {:else if !away}
        <Guide {gesture} {facing} {aim} {size} />
      {/if}
    </div>
  </div>
  <div
    class="bubble tail-{tail.side}"
    class:shown={phase === 'ready'}
    bind:this={bubbleEl}
    style:left="{bubble.x}px"
    style:top="{bubble.y}px"
    style:--tail="{tail.at}px"
    data-testid="tour-bubble"
  >
    <p class="kicker"><span>{kicker}</span> {tour.chapter?.title}</p>
    {#if menu}
      <ol class="menu" data-testid="tour-menu">
        {#each CHAPTERS as c, i (c.id)}
          <li>
            <button type="button" aria-current={i === tour.chapterIndex ? 'step' : undefined} onclick={() => jump(i)}>
              <span>{i + 1}. {c.title}{#if c.optional}<i class="opt">optional</i>{/if}</span>{#if tour.isWatched(c.id)}<span class="seen" aria-hidden="true">✓</span><span class="visually-hidden">watched</span>{/if}
            </button>
          </li>
        {/each}
      </ol>
    {:else}
      <p class="say" aria-live="polite" data-testid="tour-say">
        {#key `${tour.chapterIndex}:${tour.stepIndex}:${phase}:${tour.offering}`}{#each words as w, i (i)}<span class="w" style:--i={i}>{w}</span>{' '}{/each}{/key}
      </p>
    {/if}
    <div class="controls">
      <button type="button" class="ctl" onclick={back} disabled={first} data-testid="tour-back">Back</button>
      <span class="dots" aria-label="Stop {tour.stepIndex + 1} of {tour.steps.length}" role="img">
        {#each tour.steps as _, i (i)}<i class:on={i === tour.stepIndex} class:past={i < tour.stepIndex}></i>{/each}
      </span>
      {#if tour.offering}
        <button type="button" class="ctl" onclick={extras} data-testid="tour-extras">Show me the extras</button>
      {:else}
        <button type="button" class="ctl" aria-expanded={menu} onclick={() => (menu = !menu)} data-testid="tour-chapters">Chapters</button>
      {/if}
      <button type="button" class="ctl go" bind:this={nextBtn} onclick={next} data-testid="tour-next">{nextLabel}</button>
    </div>
    <button type="button" class="close" aria-label="Close the tour" onclick={leave} data-testid="tour-close">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 2 L14 14 M14 2 L2 14" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></svg>
    </button>
  </div>
</dialog>

<style>
  .tour {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    overflow: hidden;
    color: var(--ink);
    background: transparent;
    border: 0;
  }
  .tour::backdrop {
    background: transparent;
  }
  .tour:focus-visible {
    outline: none;
  }
  /* The lit box: everything outside it dims. */
  .spot {
    position: fixed;
    border-radius: 6px;
    outline: 4px solid var(--reward);
    box-shadow: 0 0 0 200vmax var(--backdrop);
    transition:
      box-shadow 0.3s ease-out,
      left 0.42s cubic-bezier(0.3, 0, 0.2, 1),
      top 0.42s cubic-bezier(0.3, 0, 0.2, 1),
      width 0.42s cubic-bezier(0.3, 0, 0.2, 1),
      height 0.42s cubic-bezier(0.3, 0, 0.2, 1);
  }
  .spot.none {
    outline: none;
  }
  /* A button Inky pokes (the one pressed on the home card, the cog): it goes down for a moment. */
  :global(.tour-poked) {
    transform: translate(3px, 3px) !important;
    box-shadow: none !important;
    filter: brightness(0.9);
  }
  /* While Inky steps out of the home card the page is not dimmed yet. */
  .spot.undimmed {
    outline-color: transparent;
    box-shadow: 0 0 0 200vmax transparent;
  }
  /* The page turn between pages: a sheet of the page's own paper sweeps across, and off the far side. */
  .wipe {
    position: fixed;
    inset: 0 -8px;
    background:
      radial-gradient(var(--halftone) 20%, transparent 21%) 0 0 / 14px 14px,
      var(--bg);
    border-right: 8px solid var(--line);
    transform: translateX(-104%);
  }
  .wipe.in {
    transform: none;
    transition: transform 0.2s cubic-bezier(0.5, 0, 0.8, 0.4);
  }
  .wipe.out {
    transform: translateX(104%);
    transition: transform 0.2s cubic-bezier(0.2, 0.6, 0.5, 1);
  }
  .stand {
    position: fixed;
    left: 0;
    top: 0;
    transition: transform 0ms linear;
    will-change: transform;
  }
  /* Off the ground (a leap, a drip) Inky casts no shadow at its feet: the character's ground shadow is left out. */
  .stand.airborne :global(.guide ellipse[opacity='0.18']) {
    visibility: hidden;
  }
  /* The body squashes and stretches from the ground up. */
  .body {
    width: 100%;
    height: 100%;
    transform-origin: 50% 100%;
  }
  /* Speed lines trail a dash, on the side Inky came from. */
  .lines {
    position: absolute;
    top: 22%;
    right: 88%;
    overflow: visible;
    fill: none;
    stroke: var(--panel);
    stroke-width: 5;
    stroke-linecap: round;
    filter: drop-shadow(1.5px 1.5px 0 var(--line));
  }
  .lines.left {
    right: auto;
    left: 88%;
    transform: scaleX(-1);
  }
  /* What a move leaves at the feet: a puff of dust (a skid, a landing) or a puddle (the splat of a drip). */
  .fx {
    position: fixed;
    overflow: visible;
    pointer-events: none;
  }
  .fx .cloud circle {
    fill: var(--panel);
    stroke: var(--line);
    stroke-width: 2.5;
  }
  .fx .cloud {
    animation: tour-puff 0.52s ease-out both;
  }
  .fx .pool {
    fill: #111;
    stroke: var(--panel);
    stroke-width: 2;
    animation: tour-pool 0.52s ease-out both;
  }
  .fx .drops {
    fill: none;
    stroke: #111;
    stroke-width: 4;
    stroke-linecap: round;
    animation: tour-drops 0.4s ease-out both;
  }
  @keyframes tour-puff {
    from {
      opacity: 1;
      transform: scale(0.4);
    }
    to {
      opacity: 0;
      transform: scale(1.5) translateY(-8px);
    }
  }
  @keyframes tour-pool {
    0% {
      opacity: 1;
      transform: scaleX(0.3);
    }
    40% {
      opacity: 1;
      transform: scaleX(1);
    }
    100% {
      opacity: 0;
      transform: scaleX(0.5);
    }
  }
  @keyframes tour-drops {
    from {
      opacity: 1;
      transform: translateY(6px);
    }
    to {
      opacity: 0;
      transform: translateY(-10px);
    }
  }
  .opt {
    margin-left: 8px;
    padding: 0 5px;
    font-size: 11px;
    font-style: normal;
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
  }
  .stand :global(.guide) {
    position: relative;
  }
  .bubble {
    position: fixed;
    width: 340px;
    box-sizing: border-box;
    padding: 14px 16px 12px;
    background: var(--panel);
    border: var(--border) solid var(--line);
    border-radius: 18px;
    box-shadow: var(--shadow);
    visibility: hidden;
  }
  .phone .bubble {
    width: calc(100vw - 20px);
  }
  .bubble.shown {
    visibility: visible;
    animation: pop 0.32s cubic-bezier(0.2, 1.4, 0.4, 1);
  }
  .bubble::before {
    content: '';
    position: absolute;
    width: 16px;
    height: 16px;
    background: var(--panel);
    border-left: var(--border) solid var(--line);
    border-bottom: var(--border) solid var(--line);
  }
  .tail-left::before {
    left: -13px;
    top: calc(var(--tail) - 8px);
    rotate: 45deg;
  }
  .tail-right::before {
    right: -13px;
    top: calc(var(--tail) - 8px);
    rotate: 225deg;
  }
  .tail-top::before {
    top: -13px;
    left: calc(var(--tail) - 8px);
    rotate: 135deg;
  }
  .tail-bottom::before {
    bottom: -13px;
    left: calc(var(--tail) - 8px);
    rotate: -45deg;
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.7);
    }
  }
  .kicker {
    margin: 0 26px 6px 0;
    font-size: 13px;
    color: var(--muted);
  }
  .kicker span {
    padding: 1px 7px;
    margin-right: 4px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
  }
  .say {
    margin: 0 0 12px;
    min-height: 3em;
    font: 400 18px/1.45 var(--font-text);
  }
  .w {
    display: inline-block;
    animation: word 0.26s ease-out both;
    animation-delay: calc(0.12s + var(--i) * 30ms);
  }
  @keyframes word {
    from {
      opacity: 0;
      transform: translateY(0.4em);
    }
  }
  .still .w,
  .still .bubble.shown {
    animation: none;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ctl {
    min-height: 40px;
    padding: 4px 12px;
    font: 700 15px/1 var(--font-ui);
    color: var(--on-fill);
    background: var(--info);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .ctl.go {
    margin-left: auto;
    background: var(--reward);
    box-shadow: 2px 2px 0 var(--line);
  }
  .ctl:disabled {
    color: var(--muted);
    background: var(--locked);
    cursor: default;
  }
  .dots {
    display: inline-flex;
    gap: 4px;
  }
  .dots i {
    width: 8px;
    height: 8px;
    border: 2px solid var(--ink);
    border-radius: 50%;
  }
  .dots i.past {
    background: var(--ink);
  }
  .dots i.on {
    background: var(--reward);
    scale: 1.3;
  }
  .close {
    position: absolute;
    right: 8px;
    top: 8px;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: 50%;
    cursor: pointer;
  }
  .menu {
    display: grid;
    gap: 4px;
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }
  .menu button {
    display: flex;
    justify-content: space-between;
    width: 100%;
    min-height: 34px;
    padding: 3px 10px;
    font: 700 15px/1.2 var(--font-ui);
    text-align: left;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    cursor: pointer;
  }
  .menu button[aria-current] {
    color: var(--on-fill);
    background: var(--reward);
  }
  .seen {
    color: inherit;
  }
</style>
