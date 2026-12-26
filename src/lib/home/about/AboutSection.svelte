<script lang="ts">
  // Under the map: what this place is, in a few cheeky paragraphs, the tour's card, and one button to get going.
  // The text moves as it is read. The headline sits its own test ("write" is struck out and corrected to "read"), a
  // blank types itself in, the five moves of a lesson run as a traced function, the numbers count up, and the rest
  // takes ink word by word as it passes the reading line, with a marker for the good bits (Ink.svelte, reveal.ts).
  // The page always holds the finished text: the faint, untyped and uncounted states exist only under `.live`, which
  // script adds when motion is allowed, and one passive scroll listener drives all of it through CSS variables.
  import { onMount, tick } from 'svelte';
  import { CATALOG } from '../../avatar/catalog';
  import { SHADOW_CATALOG } from '../../avatar/shadow/catalog';
  import { progress } from '../../progress/progress.svelte';
  import TourCard from '../../tour/TourCard.svelte';
  import { launchTour } from '../../tour/launch';
  import { LISTED_LANGUAGES, type ContentPack } from '../../types';
  import { InkButton } from '../../ui';
  import { FIRST_ISLANDS, nextStep, type LearnerSummary, type MapTrack } from '../world/model';
  import Ink from './Ink.svelte';
  import { backOut, clamp01, countAt, enter, inked, traceStep, typed, wordInk } from './reveal';

  let { tracks, currentId = null, summary }: { tracks: MapTrack[]; currentId?: string | null; summary: LearnerSummary } = $props();

  const step = $derived(nextStep(tracks, currentId, summary));
  /** The island the tour shows: the learner's, else the first suggested one in this build. */
  const tourTrack = $derived(currentId ?? FIRST_ISLANDS.find((id) => tracks.some((t) => t.id === id && t.available)) ?? null);

  const BLANK = 'small, stubborn';
  const MOVES: [string, string][] = [
    ['guess(you);', 'You will be wrong. That is the point.'],
    ['explain();', 'Short. Nobody says "so, um, let\'s get started".'],
    ['watch();', 'It runs line by line. Like this.'],
    ['gotcha();', 'There is always a gotcha.'],
    ['recap();', 'So it sticks.'],
  ];
  const items = CATALOG.length + SHADOW_CATALOG.length;
  const FEATURES: { title: string; text: string }[] = [
    {
      title: 'It runs right here',
      text: 'Python, C, C++, SQL, JavaScript, React and Svelte all run [[hl:inside this tab.]] Nothing to install, nothing to configure, nobody asking you to update Node. Rust shows recorded runs instead. [[ring:Rust has standards.]]',
    },
    { title: 'It remembers what you forget', text: 'Old questions come back [[hl:just before they slip your mind.]] That is spaced repetition, which is science, [[sq:not nagging.]]' },
    {
      title: 'There are bosses',
      text: 'At the end of every island: [[hl:a bug report]] about a codebase you have never seen. Find the files, follow the data, name the cause. Rank S if you never ask for a hint. [[ring:No pressure.]]',
    },
    { title: 'You can buy a hat', text: `Right answers earn Ink Drops. There are ${items} things to spend them on, and [[sq:at least one of them is a dragon.]]` },
    { title: 'No sign-up. No paywall.', text: 'Your progress lives [[hl:in this browser.]] Every island is open from the start, so begin wherever looks like trouble.' },
  ];

  // The numbers, from what this build really holds.
  const packs = $derived(Object.values(progress.packs) as ContentPack[]);
  const sum = (f: (p: ContentPack) => number) => packs.reduce((n, p) => n + f(p), 0);
  const NUMS = $derived([
    { to: LISTED_LANGUAGES.length, from: 0, label: 'languages' },
    { to: sum((p) => p.lessons.length), from: 0, label: 'lessons' },
    { to: sum((p) => p.questions.length), from: 0, label: 'questions' },
    { to: sum((p) => p.issues.length), from: 0, label: 'bosses' },
    { to: 0, from: 3, label: 'sign-up forms' },
  ]);
  const fmt = new Intl.NumberFormat('en-GB');

  let root: HTMLElement;
  let headEl: HTMLElement;
  let ledeEl: HTMLElement;
  let traceEl: HTMLElement;
  let numsEl: HTMLElement;
  let closeEl: HTMLElement;
  let blankEl: HTMLElement;

  /** Motion is on: the text starts faint and the scroll inks it in. Off (reduced motion, no script): all of it is there. */
  let live = $state(false);
  let strike = $state(1);
  let fix = $state(1);
  let blankText = $state(BLANK);
  let blankW = $state(0);
  let move = $state(MOVES.length + 1);
  let counted = $state(1);
  let landed = $state(true);

  onMount(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    type Group = { el: HTMLElement; words: HTMLElement[]; edge: number; last: number[]; marks: { m: HTMLElement; idx: number[] }[] };
    let groups: Group[] = [];
    const collect = () => {
      groups = [...root.querySelectorAll<HTMLElement>('[data-ink]')].map((el) => {
        const words = [...el.querySelectorAll<HTMLElement>('.w')];
        const marks = [...el.querySelectorAll<HTMLElement>('.mk')].map((m) => ({ m, idx: [...m.querySelectorAll<HTMLElement>('.w')].map((w) => words.indexOf(w)) }));
        return { el, words, edge: Number(el.dataset.ink) || 4, last: words.map(() => -1), marks };
      });
    };
    const update = () => {
      if (!live || document.hidden) return;
      const vh = innerHeight;
      const box = root.getBoundingClientRect();
      if (box.bottom < -vh || box.top > 2 * vh) return;
      for (const g of groups) {
        const r = g.el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > 2 * vh) continue;
        const lit = inked(r.top, r.height, vh, g.words.length, g.edge);
        const ps = g.words.map((w, i) => {
          const p = wordInk(lit, i, g.edge);
          if (p !== g.last[i]) w.style.setProperty('--p', String((g.last[i] = p)));
          return p;
        });
        for (const { m, idx } of g.marks) {
          const p = idx.reduce((s, i) => s + ps[i], 0) / Math.max(1, idx.length);
          m.style.setProperty('--p', p.toFixed(2));
          m.classList.toggle('on', p > 0.5);
        }
      }
      const hp = enter(headEl.getBoundingClientRect().top, vh, 0.7, 0.36);
      strike = clamp01(hp / 0.55);
      fix = hp > 0.5 ? backOut((hp - 0.5) / 0.4) : 0;
      blankText = typed(BLANK, enter(ledeEl.getBoundingClientRect().top, vh, 0.8, 0.5));
      move = traceStep(enter(traceEl.getBoundingClientRect().top, vh, 0.72, 0.2), MOVES.length);
      counted = enter(numsEl.getBoundingClientRect().top, vh, 0.94, 0.6);
      landed = enter(closeEl.getBoundingClientRect().top, vh, 0.9, 0.85) > 0;
    };
    const set = async () => {
      live = !mq.matches;
      if (live) {
        await tick();
        collect();
        update();
      } else {
        for (const g of groups) for (const el of [...g.words, ...g.marks.map((x) => x.m)]) el.style.removeProperty('--p');
        [strike, fix, blankText, move, counted, landed] = [1, 1, BLANK, MOVES.length + 1, 1, true];
      }
    };
    blankW = blankEl.offsetWidth;
    document.fonts?.ready.then(() => {
      if (blankText === BLANK) blankW = blankEl.offsetWidth;
    });
    void set();
    mq.addEventListener('change', set);
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      mq.removeEventListener('change', set);
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      document.removeEventListener('visibilitychange', update);
    };
  });

  const toTop = () => scrollTo({ top: 0, behavior: live ? 'smooth' : 'auto' });
</script>

<section class="about" class:live bind:this={root} id="about" data-testid="about" aria-labelledby="about-h">
  <div class="in">
    <div class="top">
      <div class="pitch">
        <h2 class="head display" id="about-h" bind:this={headEl}>
          <span class="visually-hidden">Learn to read code.</span>
          <span aria-hidden="true"
            >Learn to <span class="wrong" style:--p={strike} style:--q={fix}>write<span class="strike"></span><span class="fix">read</span></span> code.</span
          >
        </h2>
        <p class="aside">(Writing comes later. It goes better when you know what you are writing.)</p>
        <div class="panel lede" bind:this={ledeEl}>
          <p data-ink="4">
            <Ink text="Inkling is a" />
            <span class="visually-hidden">{BLANK}</span><span class="blank" class:typing={live && blankText.length < BLANK.length} aria-hidden="true" bind:this={blankEl} style:min-width={blankW ? `${blankW}px` : null}
              >{blankText}</span
            >
            <Ink text="school for reading code. You guess what a program does, find out [[sq:how wrong you were,]] and watch it run line by line until it makes sense." />
          </p>
        </div>
      </div>
      <TourCard fresh={step.fresh} track={tourTrack} />
    </div>

    <div class="how">
      <h3 class="display sub" data-ink="2"><Ink text="How a lesson goes" /></h3>
      <div class="panel trace" bind:this={traceEl} role="group" aria-label="The five moves of a lesson">
        <span class="stepno" aria-hidden="true">{move === 0 ? 'Ready?' : `Step ${Math.min(move, MOVES.length)} of ${MOVES.length}`}</span>
        <span class="tl"><span class="kw">function</span> lesson(you) {'{'}</span>
        {#each MOVES as [call, note], i (call)}
          <span class="tl" class:now={live && i === move - 1} class:todo={live && i > move - 1}>{'  '}{call.padEnd(13)}<span class="cm">// {note}</span></span>
        {/each}
        <span class="tl">{'}'}</span>
      </div>
    </div>

    <div class="feats">
      {#each FEATURES as f (f.title)}
        <article class="panel feat">
          <h3 class="display" data-ink="2"><Ink text={f.title} /></h3>
          <p data-ink="4"><Ink text={f.text} /></p>
        </article>
      {/each}
    </div>

    <dl class="nums" bind:this={numsEl} data-testid="about-numbers">
      {#each NUMS as n (n.label)}
        <div class="panel num">
          <dd class="display">{fmt.format(countAt(n.from, n.to, counted))}</dd>
          <dt>{n.label}</dt>
        </div>
      {/each}
    </dl>

    <div class="close" class:landed bind:this={closeEl}>
      <h3 class="display stamp">
        {#each (step.fresh ? 'Right. Pick an island.' : 'Back to it, then.').split(' ') as w, i (i)}<span class="sw" style:--i={i}>{w}</span>{' '}{/each}
      </h3>
      <a class="cta" href={step.href} data-testid="about-cta">
        <svg viewBox="-8 -9 16 18" width="16" height="18" aria-hidden="true"><path d="M-6 -8 L9 0 L-6 8 Z" fill="currentColor" /></svg>
        <span class="display">{step.fresh ? 'Get started' : 'Get back into it'}</span>
      </a>
      <p class="note" data-testid="about-cta-note">{step.note}</p>
      <div class="more">
        <InkButton variant="secondary" data-testid="about-tour" onclick={() => launchTour(undefined, tourTrack)}>Take the tour</InkButton>
        <button type="button" class="up" onclick={toTop} data-testid="about-up">Back up to the map <span aria-hidden="true">↑</span></button>
      </div>
    </div>
  </div>
</section>

<style>
  .about {
    padding: clamp(56px, 11vh, 120px) 18px 96px;
    color: var(--ink);
  }
  .in {
    max-width: 1120px;
    margin: 0 auto;
  }
  .panel {
    background: var(--panel);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }
  .top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(300px, 370px);
    gap: 28px 48px;
    align-items: start;
  }
  .head {
    margin: 0 0 0.3em;
    padding-top: 0.55em;
    font-size: clamp(46px, 7.2vw, 104px);
    line-height: 0.98;
  }
  .wrong {
    position: relative;
    display: inline-block;
  }
  .strike {
    position: absolute;
    left: -5%;
    right: -5%;
    top: 44%;
    height: 0.15em;
    background: var(--boss);
    border: 2px solid var(--line);
    transform-origin: 0 50%;
    transform: rotate(-4deg) scaleX(var(--p, 1));
  }
  .fix {
    position: absolute;
    left: 50%;
    bottom: 84%;
    translate: -50% 0;
    padding: 0.06em 0.22em 0;
    font-size: 0.62em;
    white-space: nowrap;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border) solid var(--line);
    box-shadow: var(--shadow-small);
    rotate: -7deg;
    transform: scale(var(--q, 1));
  }
  .aside {
    margin: 0 0 clamp(20px, 4vh, 36px);
    font-size: clamp(16px, 1.5vw, 20px);
  }
  .lede {
    max-width: 760px;
    padding: 24px 28px;
    font: 400 clamp(19px, 2vw, 26px) / 1.5 var(--font-text);
  }
  .lede p {
    margin: 0;
  }
  .blank {
    display: inline-block;
    padding: 0 0.3em;
    text-align: left;
    white-space: pre;
    color: var(--ink);
    background: var(--blank);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
  }
  .blank.typing::after {
    content: '';
    display: inline-block;
    width: 3px;
    height: 1em;
    margin-left: 2px;
    vertical-align: -0.12em;
    background: var(--ink);
    animation: caret 0.7s steps(1) infinite;
  }
  @keyframes caret {
    50% {
      opacity: 0;
    }
  }
  .how {
    margin-top: clamp(64px, 12vh, 130px);
  }
  .sub {
    margin: 0 0 14px;
    font-size: clamp(34px, 4vw, 52px);
    line-height: 1;
  }
  .trace {
    position: relative;
    max-width: 860px;
    padding: 22px 0;
    overflow-x: auto;
    font: 400 clamp(14px, 1.45vw, 18px) / 1.9 var(--font-code);
  }
  .tl {
    position: relative;
    display: block;
    padding: 0 26px 0 44px;
    white-space: pre;
  }
  .tl.now {
    background: var(--highlight);
  }
  .tl.now::before {
    content: '▶';
    position: absolute;
    left: 16px;
  }
  .kw {
    color: var(--keyword);
  }
  .cm {
    color: var(--muted);
  }
  .tl.todo .cm {
    visibility: hidden;
  }
  .stepno {
    position: absolute;
    right: 14px;
    top: 12px;
    padding: 6px 10px 4px;
    font: 400 20px/1 var(--font-display);
    letter-spacing: 1px;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    box-shadow: 2px 2px 0 var(--line);
    rotate: 3deg;
  }
  .feats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 26px;
    margin-top: clamp(64px, 12vh, 130px);
  }
  .feat {
    padding: 22px 24px;
  }
  .feat:nth-child(even) {
    rotate: 0.6deg;
  }
  .feat:nth-child(odd) {
    rotate: -0.5deg;
  }
  .feat h3 {
    margin: 0 0 0.25em;
    font-size: clamp(30px, 3.2vw, 42px);
    line-height: 1;
  }
  .feat p {
    margin: 0;
    font: 400 clamp(17px, 1.5vw, 20px) / 1.5 var(--font-text);
  }
  .nums {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 18px;
    margin: clamp(64px, 12vh, 130px) 0 0;
  }
  .num {
    display: flex;
    flex-direction: column;
    padding: 16px 14px 12px;
    text-align: center;
  }
  .num dd {
    margin: 0;
    font-size: clamp(44px, 5vw, 68px);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .num dt {
    font-size: 15px;
  }
  .close {
    display: grid;
    justify-items: center;
    gap: 14px;
    margin-top: clamp(72px, 14vh, 150px);
    text-align: center;
  }
  .stamp {
    margin: 0;
    font-size: clamp(44px, 6.4vw, 92px);
    line-height: 1;
  }
  .sw {
    display: inline-block;
  }
  .live .sw {
    opacity: 0;
  }
  .live .landed .sw {
    animation: stamp 0.46s cubic-bezier(0.2, 1.5, 0.4, 1) both;
    animation-delay: calc(var(--i) * 95ms);
  }
  @keyframes stamp {
    from {
      opacity: 0;
      transform: scale(2.6) rotate(-12deg);
    }
    55% {
      opacity: 1;
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  .cta {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-height: 64px;
    padding: 8px 30px 6px 24px;
    font-size: clamp(30px, 3.4vw, 44px);
    letter-spacing: 1px;
    text-decoration: none;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border) solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    transition:
      transform var(--press-ms) ease-out,
      box-shadow var(--press-ms) ease-out;
  }
  .cta:hover {
    transform: translate(-2px, -2px);
    box-shadow: 8px 8px 0 var(--line);
  }
  .cta:active {
    transform: translate(3px, 3px);
    box-shadow: 2px 2px 0 var(--line);
  }
  .note {
    margin: 0;
    padding: 4px 12px;
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 10px 18px;
    margin-top: 8px;
  }
  .up {
    min-height: 44px;
    padding: 4px 12px;
    font: inherit;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    cursor: pointer;
  }
  @media (max-width: 900px) {
    .top {
      grid-template-columns: minmax(0, 1fr);
    }
    .about {
      padding-left: 14px;
      padding-right: 14px;
    }
  }
</style>
