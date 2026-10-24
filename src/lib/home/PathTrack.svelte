<script lang="ts">
  // "Your path": one sideways-scrolling track. Each stage is a diamond (green when cleared, yellow when open, grey with a
  // padlock when locked); the stage you are in is expanded to show its stops: Stage 1 its chapters (read ring and
  // mastery dot, as on the skill map), Stages 2 and 3 their repos, Stage 4 its bosses. Any diamond can be opened to look
  // inside, locked ones too. Every stop keeps one width, so a long stage scrolls instead of squeezing; round arrows and
  // edge fades appear only where there is more to scroll. The card under the track says what to do next there.
  import { tick } from 'svelte';
  import { InkButton, LockIcon } from '../ui';
  import { stageRequirement, type ProgressSnapshot } from '../progress/engine';
  import { partsDone } from '../lesson/stepProgress';
  import { createProgressStore, type QuestionStatus } from '../store/db';
  import { STAGE_TITLES, type ContinueTarget } from './model';
  import type { ContentPack, Stage } from '../types';

  interface Props {
    pack: ContentPack;
    snap: ProgressSnapshot | null;
    /** The lesson to continue (Stage 1), and the primer when it comes first. */
    target: ContinueTarget | null;
    primer?: { title: string } | null;
  }
  let { pack, snap, target, primer = null }: Props = $props();

  type Stop = { key: string; kicker: string; title: string; desc?: string; meta: string; read: number; fill: number; href: string; here: boolean };
  type State = 'cleared' | 'open' | 'locked' | 'loading';

  let status = $state<Record<string, QuestionStatus>>({});
  $effect(() => {
    const ids = pack.questions.filter((q) => q.codeRef && q.stage > 1).map((q) => q.id);
    const store = createProgressStore();
    store.questionStatus(ids).then((s) => (status = s));
  });

  const stateOf = (n: Stage): State => {
    const s = snap?.stages.find((x) => x.stage === n);
    return !s ? 'loading' : s.clearedAt != null && n < 4 ? 'cleared' : s.unlocked ? 'open' : 'locked';
  };
  /** The stage you are in: the furthest one open and not yet cleared (Stage 1 until the snapshot loads). */
  const current = $derived(([4, 3, 2, 1] as Stage[]).find((n) => stateOf(n) === 'open') ?? 1);
  let chosen = $state<Stage | null>(null);
  const expanded = $derived(chosen ?? current);

  const plain = (t: string) => t.replace(/`/g, '');
  const repoName = (id: string) => {
    const tail = id.replace(/^[a-z]+-s\d-/, '');
    return tail.charAt(0).toUpperCase() + tail.slice(1);
  };
  const firstSentence = (t?: string) => (t ? plain(t.split(/\.\s/)[0]).replace(/\.$/, '') : undefined);

  const stops = $derived.by((): Record<Stage, Stop[]> => {
    const steps = new Map(pack.lessons.map((l) => [l.id, l.steps?.length ?? 0]));
    const parts = partsDone(pack.lessons.map((l) => l.id));
    const chapters = (pack.chapters ?? []).filter((h) => h.stage === 1).map((h): Stop => {
      const cs = pack.concepts.filter((c) => c.stage === 1 && c.chapter === h.n);
      const lessons = pack.lessons.filter((l) => cs.some((c) => c.id === l.conceptId));
      const share = (id: string) => Math.min(1, (parts[id] ?? 0) / Math.max(1, steps.get(id) ?? 0));
      const readAll = lessons.filter((l) => share(l.id) >= 1).length;
      const mastered = cs.filter((c) => snap?.concepts[c.id]?.mastered).length;
      return {
        key: `ch${h.n}`,
        kicker: `CH ${h.n}`,
        title: h.title,
        meta: `${readAll} of ${lessons.length} read · ${mastered} mastered`,
        read: lessons.length ? Math.round((lessons.reduce((t, l) => t + share(l.id), 0) / lessons.length) * 100) : 0,
        fill: cs.length ? Math.round((mastered / cs.length) * 100) : 0,
        href: `#/stage?n=1&ch=${h.n}`,
        here: target?.stage === 1 && target.chapter === h.n,
      };
    });
    const repos = (n: Stage): Stop[] => {
      const byRepo = new Map<string, string[]>();
      for (const q of pack.questions) if (q.stage === n && q.codeRef) byRepo.set(q.codeRef.repoId, [...(byRepo.get(q.codeRef.repoId) ?? []), q.id]);
      const list = [...byRepo];
      const firstOpen = list.findIndex(([, ids]) => ids.some((id) => !status[id]?.solved));
      return list.map(([repoId, ids], j): Stop => {
        const solved = ids.filter((id) => status[id]?.solved).length;
        return {
          key: repoId,
          kicker: `REPO ${j + 1}`,
          title: repoName(repoId),
          desc: firstSentence(pack.briefings?.[repoId]?.about),
          meta: `${solved} of ${ids.length} solved`,
          read: 0,
          fill: Math.round((solved / ids.length) * 100),
          href: `#/ide?repo=${repoId}`,
          here: stateOf(n) === 'open' && j === firstOpen,
        };
      });
    };
    const bosses = pack.issues.map((b, j): Stop => ({
      key: b.id,
      kicker: `BOSS ${j + 1}`,
      title: b.title,
      desc: `A real bug in ${b.repoId.replace(/^[a-z]+-boss-/, '')}`,
      meta: 'Not fought yet',
      read: 0,
      fill: 0,
      href: `#/boss?id=${b.id}`,
      here: false,
    }));
    return { 1: chapters, 2: repos(2), 3: repos(3), 4: bosses };
  });

  const stageMeta = (n: Stage) => {
    const s = snap?.stages.find((x) => x.stage === n);
    return n < 4 ? `Mastery ${s?.mastery == null ? '—' : `${Math.round(s.mastery * 100)}%`}` : '';
  };
  const hereStop = $derived(stops[expanded].find((s) => s.here) ?? stops[expanded][0]);

  // Scrolling: arrows and edge fades only where there is more, and the open stage brought into view.
  let box = $state<HTMLElement>();
  let canLeft = $state(false);
  let canRight = $state(false);
  function edges() {
    if (!box) return;
    canLeft = box.scrollLeft > 4;
    canRight = box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
  }
  function toStage(smooth: boolean) {
    const d = box?.querySelector<HTMLElement>(`[data-dia="${expanded}"]`);
    if (box && d) box.scrollTo({ left: Math.max(0, d.offsetLeft - 20), behavior: smooth ? 'smooth' : 'auto' });
    requestAnimationFrame(edges);
  }
  $effect(() => {
    void expanded;
    void stops;
    tick().then(() => toStage(chosen !== null));
  });
  $effect(() => {
    if (!box) return;
    const ro = new ResizeObserver(edges);
    ro.observe(box);
    return () => ro.disconnect();
  });
  const turn = (d: number) => box?.scrollBy({ left: d * Math.max(360, box.clientWidth * 0.6), behavior: 'smooth' });
</script>

<div class="path" data-testid="path">
  <div class="bar">
    <button type="button" class="nav l" aria-label="Scroll the path back" hidden={!canLeft} onclick={() => turn(-1)}>◀</button>
    <div class="scroll" bind:this={box} onscroll={edges} style:--fl={canLeft ? '70px' : '0px'} style:--fr={canRight ? '70px' : '0px'}>
      <ol class="track" aria-label="Stages">
        {#each [1, 2, 3, 4] as Stage[] as n (n)}
          {@const st = stateOf(n)}
          <li class="dia-stop {st}" class:expanded={expanded === n} data-dia={n} data-testid="stage-{n}">
            <button type="button" class="dia-btn" aria-expanded={expanded === n} onclick={() => (chosen = n)}>
              <span class="dia" aria-hidden="true"><span class="num">{n}</span></span>
              {#if st === 'open' || st === 'locked'}<span class="badge-lock"><LockIcon open={st === 'open'} size={22} /></span>{/if}
              <span class="txt">
                <span class="kick">STAGE {n}</span>
                <b class="display">{STAGE_TITLES[n]}</b>
                {#if n < 4}<span>{stageMeta(n)}</span>{/if}
                <span class="state">
                  {#if st === 'cleared'}✓ Cleared{:else if st === 'open'}Open{:else if st === 'locked'}<span class="visually-hidden">{'Locked: '}</span>{stageRequirement(n)}{:else}Loading…{/if}
                </span>
              </span>
            </button>
          </li>
          {#if expanded === n}
            <li class="group">
              <ol class="inner" aria-label="Stage {n}: {STAGE_TITLES[n]}">
                {#each stops[n] as s (s.key)}
                  <li class="stop" class:here={s.here} class:dim={st === 'locked'}>
                    <a href={s.href} class="stop-link">
                      <span class="ring" style:--rp="{s.read}%" aria-hidden="true"><span class="dot" style:--fill="{s.fill}%">{s.fill === 100 ? '✓' : ''}</span></span>
                      <span class="txt">
                        <span class="kick">{s.kicker}</span>
                        <b class="display">{plain(s.title)}</b>
                        {#if s.desc}<span class="desc">{s.desc}</span>{/if}
                        <span>{s.meta}</span>
                      </span>
                    </a>
                    {#if s.here}<span class="you">You are here</span>{/if}
                  </li>
                {:else}
                  <li class="stop empty"><span class="desc">Nothing here yet.</span></li>
                {/each}
              </ol>
            </li>
          {/if}
        {/each}
      </ol>
    </div>
    <button type="button" class="nav r" aria-label="Scroll the path on" hidden={!canRight} onclick={() => turn(1)}>▶</button>
  </div>

  <div class="card" data-testid="path-card">
    {#if stateOf(expanded) === 'locked'}
      <span class="lockline"><LockIcon size={22} /><span><strong>Stage {expanded}: {STAGE_TITLES[expanded]}</strong> is locked: {stageRequirement(expanded).replace(/^M/, 'm')} to open it. You can look around until then.</span></span>
    {:else if expanded === 1 && stateOf(1) !== 'cleared' && target}
      <span>
        <span class="small">{primer ? 'Start here' : target.kind === 'start' ? 'First lesson' : 'Next lesson'}</span><br />
        <strong>{primer ? primer.title : plain(target.title)}</strong>
      </span>
      <InkButton onclick={() => (location.hash = primer ? `#/primer?track=${pack.language}` : `#/lesson?id=${target!.lessonId}`)}>
        {primer ? 'Go to the primer' : 'Go to lesson'} ▶
      </InkButton>
    {:else if stateOf(expanded) === 'cleared'}
      <span class="lockline"><LockIcon open size={22} /><span><strong>Stage {expanded} cleared.</strong> Its {expanded === 1 ? 'chapters' : 'repos'} stay open for review.</span></span>
    {:else if hereStop}
      <span><span class="small">Next in Stage {expanded}</span><br /><strong>{plain(hereStop.title)}</strong>{#if hereStop.desc} · {hereStop.desc}{/if}</span>
      <a class="go" href={hereStop.href}>{expanded === 4 ? 'Fight' : 'Open in The Study'} ▶</a>
    {/if}
    <a href="#/stage?n={expanded}">View stage {expanded}</a>
  </div>
</div>

<style>
  .path {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .bar {
    position: relative;
  }
  .nav {
    position: absolute;
    top: 22px;
    z-index: 3;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    font-size: 15px;
    color: var(--on-fill);
    background: var(--reward);
    border: 3px solid var(--line);
    box-shadow: 3px 3px 0 var(--line);
    cursor: pointer;
  }
  .nav[hidden] {
    display: none;
  }
  .nav.l {
    left: -6px;
  }
  .nav.r {
    right: -6px;
  }
  .nav:active {
    transform: translate(2px, 2px);
    box-shadow: 1px 1px 0 var(--line);
  }
  .scroll {
    position: relative;
    overflow-x: auto;
    scroll-behavior: smooth;
    scroll-snap-type: x proximity;
    padding: 4px 0 10px;
    scrollbar-width: thin;
    mask-image: linear-gradient(to right, transparent 0, #000 var(--fl), #000 calc(100% - var(--fr)), transparent 100%);
  }
  .track,
  .inner {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    align-items: flex-start;
    width: max-content;
  }
  /* Each item draws its own piece of the line, so it runs through the expanded group too. */
  .track > li,
  .inner > li {
    position: relative;
    scroll-snap-align: start;
  }
  .track > li:not(.group)::before,
  .inner > li::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 35px;
    height: 10px;
    background: var(--ink);
  }
  .track > li:first-child::before {
    left: 50%;
  }
  .track > li:last-child::before {
    right: 50%;
  }
  .group {
    padding: 0 6px;
  }
  .inner {
    background: var(--field);
    border: 2px dashed var(--line);
    border-radius: 12px;
    padding-bottom: 10px;
  }
  .stop,
  .dia-stop {
    width: 180px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 0 8px;
    text-align: center;
  }
  .stop-link,
  .dia-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    color: var(--ink);
    text-decoration: none;
    background: none;
    border: 0;
    padding: 0;
    font: inherit;
    cursor: pointer;
  }
  .txt {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    font-size: 13px;
    min-width: 0;
  }
  .txt b {
    font-size: 19px;
    font-weight: 400;
    line-height: 1.05;
  }
  .kick {
    font-size: 12px;
    font-weight: 700;
    color: var(--muted);
  }
  .desc {
    color: var(--muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ring {
    position: relative;
    z-index: 1;
    margin-top: 21px;
    width: 38px;
    height: 38px;
    display: grid;
    place-items: center;
    border: 3px solid var(--line);
    border-radius: 50%;
    background: conic-gradient(var(--read) var(--rp, 0%), var(--panel) 0);
  }
  .dot {
    width: 22px;
    height: 22px;
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 700;
    color: var(--on-fill);
    border: 2px solid var(--line);
    border-radius: 50%;
    background: conic-gradient(var(--reward) var(--fill), var(--panel) 0);
  }
  .here .txt b {
    color: var(--on-fill);
    background: var(--reward);
    border: 2px solid var(--line);
    padding: 0 5px;
  }
  .dim .txt b,
  .locked .txt b {
    color: var(--muted);
  }
  .you {
    font-family: var(--font-display);
    font-size: 13px;
    letter-spacing: 0.6px;
    white-space: nowrap;
    color: var(--on-fill);
    background: var(--boss);
    border: 2px solid var(--line);
    padding: 0 5px;
  }
  .dia {
    position: relative;
    z-index: 1;
    width: 50px;
    height: 50px;
    margin-top: 15px;
    transform: rotate(45deg);
    display: grid;
    place-items: center;
    border: 4px solid var(--line);
    background: var(--locked);
    box-shadow: 3px 3px 0 var(--line);
  }
  .num {
    transform: rotate(-45deg);
    font-family: var(--font-display);
    font-size: 24px;
    color: var(--ink);
  }
  .open .dia {
    background: var(--reward);
  }
  .cleared .dia {
    background: var(--read);
  }
  .open .num,
  .cleared .num {
    color: var(--on-fill);
  }
  .expanded .dia {
    outline: 3px solid var(--boss);
    outline-offset: 5px;
  }
  .dia-stop .txt {
    margin-top: 12px;
  }
  .badge-lock {
    position: absolute;
    top: 4px;
    left: calc(50% + 18px);
    z-index: 2;
  }
  .card {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 18px;
    align-items: center;
    padding: 10px 14px;
    color: var(--ink);
    background: var(--field);
    border: 3px solid var(--line);
    border-radius: var(--radius);
  }
  .card a {
    color: var(--ink);
  }
  .small {
    font-size: 13px;
    color: var(--muted);
  }
  .lockline {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }
  .go {
    font-weight: 700;
    text-decoration: none;
    color: var(--on-fill) !important;
    background: var(--reward);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: 2px 2px 0 var(--line);
    padding: 6px 14px;
  }
  @media (prefers-reduced-motion: reduce) {
    .scroll {
      scroll-behavior: auto;
    }
  }
</style>
