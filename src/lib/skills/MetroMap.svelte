<script lang="ts">
  // Skill map as a metro map (M10): one line per Stage 1 chapter (then one per later stage); stations are concepts in
  // course order. Each station shows two things: an outer ring for how much of its lesson has been read and an inner dot
  // filled to its mastery. "Up next" flags the first lesson not yet read or mastered. Choosing a station draws every link
  // it has, on its own line or across lines: blue arrows in from what it needs, red arrows out to what builds on it
  // (dashed: suggested background); those stations get a "Needed first" or "Comes after" tag and the rest fade. Its
  // card opens right under its line with progress, the links as chips, and the lesson. Shown on the home page and on
  // the skill map page; it follows the progress snapshot, so answers show up as soon as they are saved.
  import { tick } from 'svelte';
  import { ComicBadge, LockNote } from '../ui';
  import { progress } from '../progress/progress.svelte';
  import { conceptRequirement, type ConceptProgress } from '../progress/engine';
  import { RULES } from '../progress/rules';
  import { STAGE_TITLES } from '../home/model';
  import { partsDone } from '../lesson/stepProgress';
  import InlineText from '../lesson/InlineText.svelte';
  import type { Stage } from '../types';

  type Edge = { from: string; to: string; kind: 'needs' | 'builds' };

  progress.ensure();
  const snap = $derived(progress.snapshot);
  const pack = $derived(progress.pack);
  let chosen = $state<string | null | undefined>(undefined);
  let linesEl = $state<HTMLElement>();
  let svgEl = $state<SVGSVGElement>();

  const map = $derived.by(() => {
    if (!snap || !pack) return null;
    const all = snap.concepts;
    const order = pack.concepts.filter((c) => all[c.id]);
    const groups: { key: string; label: string; ids: string[] }[] = [];
    for (const h of (pack.chapters ?? []).filter((h) => h.stage === 1))
      groups.push({ key: `ch${h.n}`, label: `Ch ${h.n} · ${h.title}`, ids: order.filter((c) => c.stage === 1 && c.chapter === h.n).map((c) => c.id) });
    for (const s of [1, 2, 3, 4] as Stage[]) {
      const ids = order.filter((c) => c.stage === s && (s !== 1 || c.chapter === undefined)).map((c) => c.id);
      if (ids.length) groups.push({ key: `s${s}`, label: `Stage ${s} · ${STAGE_TITLES[s]}`, ids });
    }
    // How much of each concept's lesson has been read (0 to 100).
    const steps = new Map(pack.lessons.map((l) => [l.id, l.steps?.length ?? 0]));
    const parts = partsDone(pack.lessons.map((l) => l.id));
    const read = (c: ConceptProgress) => {
      const n = c.lessonId ? (steps.get(c.lessonId) ?? 0) : 0;
      return n ? Math.min(100, Math.round(((parts[c.lessonId!] ?? 0) / n) * 100)) : 0;
    };
    const lines = groups
      .filter((g) => g.ids.length)
      .map((g) => {
        const stations = g.ids.map((id) => ({ c: all[id], read: read(all[id]) }));
        return { ...g, stations, mastered: stations.filter((s) => s.c.mastered).length, readAll: stations.filter((s) => s.read === 100).length };
      });
    const next = lines.flatMap((l) => l.stations).find((s) => s.c.lessonId && s.read < 100 && !s.c.mastered)?.c.id ?? null;
    const known = new Set(order.map((c) => c.id));
    const edges: Edge[] = order.flatMap((c) => [
      ...all[c.id].prerequisites.filter((p) => known.has(p)).map((p): Edge => ({ from: p, to: c.id, kind: 'needs' })),
      ...(c.buildsOn ?? []).filter((p) => known.has(p)).map((p): Edge => ({ from: p, to: c.id, kind: 'builds' })),
    ]);
    return { lines, next, edges };
  });

  // Until the learner picks, the card shows what's up next.
  const selected = $derived(chosen === undefined ? (map?.next ?? null) : chosen);
  const detail = $derived(selected && snap ? snap.concepts[selected] : null);
  const readOf = (id: string) => map?.lines.flatMap((l) => l.stations).find((s) => s.c.id === id)?.read ?? 0;
  const ins = $derived(map && selected ? map.edges.filter((e) => e.to === selected) : []);
  const outs = $derived(map && selected ? map.edges.filter((e) => e.from === selected) : []);
  const relation = (id: string) => (ins.some((e) => e.from === id) ? 'in' : outs.some((e) => e.to === id) ? 'out' : null);
  const titleOf = (id: string) => snap?.concepts[id]?.title ?? id;
  const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
  // Partial progress: the mastery score weighted by how much of the required evidence exists, so one right answer
  // shows as a third of the way, not as full.
  const fill = (c: ConceptProgress) =>
    Math.round((c.mastered ? 1 : Math.min(c.value ?? 0, 1) * Math.min(1, c.questions / RULES.masteryMinQuestions) * 0.95) * 100);
  const needsVariety = (c: ConceptProgress) =>
    !c.mastered && c.value !== null && c.value >= RULES.masteryThreshold && (c.questions < RULES.masteryMinQuestions || c.types < RULES.masteryMinTypes);
  const choose = (id: string) => (chosen = selected === id ? null : id);
  const goLabel = (c: ConceptProgress) => {
    const r = readOf(c.id);
    return r === 100 || c.mastered ? 'Review lesson' : r || c.answered ? 'Continue lesson' : 'Start lesson';
  };

  // Arrows, measured from where the stations ended up. Same line: one arch over the stations between, nearer ones
  // lower and wider so arches from one station fan out. Across lines: an S-curve from the bottom of one into the top
  // of the other. Heads are fixed-size and turn with the curve's end.
  function draw() {
    if (!linesEl || !svgEl) return;
    if (!selected) return void (svgEl.innerHTML = '');
    const box = linesEl.getBoundingClientRect();
    const stepW = linesEl.querySelector('.station')?.getBoundingClientRect().width || 108;
    const at = (id: string) => {
      const d = linesEl!.querySelector(`[data-sid="${CSS.escape(id)}"] .ring`);
      if (!d) return null;
      const r = d.getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, r: r.width / 2 + 3 };
    };
    const edge = (p: { x: number; y: number; r: number }, deg: number) => ({
      x: p.x + p.r * Math.cos((deg * Math.PI) / 180),
      y: p.y + p.r * Math.sin((deg * Math.PI) / 180),
    });
    const head = (id: string, color: string) =>
      `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto"><path d="M0 1 L10 5 L0 9 z" style="fill:${color};stroke:none"/></marker>`;
    let out = `<defs>${head('metro-in', 'var(--link-in)')}${head('metro-out', 'var(--link-out)')}</defs>`;
    for (const e of [...ins, ...outs]) {
      const a = at(e.from);
      const b = at(e.to);
      if (!a || !b) continue;
      let d: string;
      if (Math.abs(a.y - b.y) < 2) {
        const dir = Math.sign(b.x - a.x);
        const steps = Math.abs(b.x - a.x) / stepW;
        const tilt = 62 - Math.min(44, (steps - 1) * 14);
        const s = edge(a, -90 + dir * tilt);
        const t = edge(b, -90 - dir * tilt);
        const h = 12 + Math.min(22, steps * 6);
        d = `M ${s.x} ${s.y} Q ${(s.x + t.x) / 2} ${s.y - 2 * h}, ${t.x} ${t.y}`;
      } else {
        const down = a.y < b.y;
        const s = edge(a, down ? 90 : -90);
        const t = edge(b, down ? -90 : 90);
        const my = (s.y + t.y) / 2;
        d = `M ${s.x} ${s.y} C ${s.x} ${my}, ${t.x} ${my}, ${t.x} ${t.y}`;
      }
      const cls = e.to === selected ? 'in' : 'out';
      out += `<path class="halo" d="${d}"/><path class="${cls}${e.kind === 'builds' ? ' sugg' : ''}" d="${d}" marker-end="url(#metro-${cls})"/>`;
    }
    svgEl.innerHTML = out;
  }
  $effect(() => {
    void selected;
    void map;
    tick().then(draw);
  });
  $effect(() => {
    if (!linesEl) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(linesEl);
    document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  });
</script>

{#if map}
<div class="metro">
  <div class="key">
    <span><i class="sw read" aria-hidden="true"></i>Outer ring: lesson read</span>
    <span><i class="sw mastery" aria-hidden="true"></i>Inner dot: mastery from checks</span>
    <span><i class="sw next" aria-hidden="true"></i>Up next</span>
    <span><i class="arrow in" aria-hidden="true"></i>Needed first</span>
    <span><i class="arrow out" aria-hidden="true"></i>Comes after</span>
  </div>
  <p class="prose legend">
    A concept is mastered at {Math.round(RULES.masteryThreshold * 100)}% over {RULES.masteryMinQuestions} different questions
    of {RULES.masteryMinTypes} kinds, or fewer when a concept has fewer to ask. Choose a station to see what it builds on and what builds on it.
  </p>
  <div class="scroller">
    <div class="lines" class:focus={!!selected} bind:this={linesEl}>
      <svg class="links" aria-hidden="true" bind:this={svgEl}></svg>
      {#each map.lines as l (l.key)}
        <div class="mline">
          <p class="lbl display">{l.label} <span class="meta">· {l.readAll} of {l.stations.length} read · {l.mastered} mastered</span></p>
          <ol class="stations" aria-label="Concepts in {l.label}">
            {#each l.stations as st (st.c.id)}
              {@const c = st.c}
              {@const locked = c.lockedBy.length > 0}
              {@const rel = relation(c.id)}
              <li class="station" data-testid="node-{c.id}" data-sid={c.id}>
                <button
                  type="button"
                  class="stop"
                  class:locked
                  class:on={selected === c.id}
                  class:rin={rel === 'in'}
                  class:rout={rel === 'out'}
                  aria-expanded={selected === c.id}
                  aria-controls="station-detail-{l.key}"
                  onclick={() => choose(c.id)}
                >
                  <span class="ring" style:--rp="{st.read}%" aria-hidden="true"><span class="dot" style:--fill="{fill(c)}%">{c.mastered ? '✓' : ''}</span></span>
                  <span class="name"><InlineText text={c.title} /></span>
                  {#if rel === 'in'}<span class="tag tag-in" aria-hidden="true">◀ Needed first</span>{/if}
                  {#if rel === 'out'}<span class="tag tag-out" aria-hidden="true">Comes after ▶</span>{/if}
                  {#if map.next === c.id}<span class="flag" aria-hidden="true">Up next</span>{/if}
                </button>
                <span class="visually-hidden">
                  {l.label}. Read {st.read}%. Mastery {pctText(c.value)}{c.mastered ? ', ★ Mastered' : locked ? `, Locked: ${conceptRequirement(c.lockedBy)}` : ''}.
                  {c.total ? `Questions ${c.answered}/${c.total} answered` : 'No questions yet'}.{map.next === c.id ? ' Up next.' : ''}{rel === 'in' ? ' Needed first.' : rel === 'out' ? ' Comes after.' : ''}
                </span>
              </li>
            {/each}
          </ol>
          {#if detail && l.stations.some((s) => s.c.id === detail.id)}
            <div id="station-detail-{l.key}" class="card" aria-live="polite" data-testid="station-detail">
              <h3 class="display"><InlineText text={detail.title} /></h3>
              <div class="meters">
                <div class="meter">
                  <span>Read {readOf(detail.id)}%</span>
                  <span class="bar"><span class="read" style:width="{readOf(detail.id)}%"></span></span>
                </div>
                <div class="meter">
                  <span>Mastery {pctText(detail.value)} · {detail.total ? `Questions ${detail.answered}/${detail.total} answered` : 'No questions yet'}</span>
                  <span class="bar"><span class="mastery" style:width="{fill(detail)}%"></span></span>
                </div>
                {#if detail.mastered}<ComicBadge>★ Mastered</ComicBadge>{/if}
              </div>
              <div class="rels">
                <p class="relrow">
                  <span class="reltag tag-in">◀ Needs</span>
                  {#each ins as e (e.from + e.kind)}
                    <button type="button" class="chip" class:sugg={e.kind === 'builds'} title={e.kind === 'builds' ? 'Suggested background' : 'Required'} onclick={() => choose(e.from)}>
                      <InlineText text={titleOf(e.from)} />{#if e.kind === 'builds'}<span class="visually-hidden"> (suggested)</span>{/if}
                    </button>
                  {:else}
                    <span class="none">nothing: a starting point</span>
                  {/each}
                </p>
                <p class="relrow">
                  <span class="reltag tag-out">Leads to ▶</span>
                  {#each outs as e (e.to + e.kind)}
                    <button type="button" class="chip" class:sugg={e.kind === 'builds'} title={e.kind === 'builds' ? 'Suggested background' : 'Required'} onclick={() => choose(e.to)}>
                      <InlineText text={titleOf(e.to)} />{#if e.kind === 'builds'}<span class="visually-hidden"> (suggested)</span>{/if}
                    </button>
                  {:else}
                    <span class="none">nothing yet</span>
                  {/each}
                </p>
                {#if detail.lockedBy.length}<LockNote requirement={conceptRequirement(detail.lockedBy)} /><p class="none">You can read the lesson now; its checks open then.</p>{/if}
                {#if needsVariety(detail)}<p class="none">Needs {RULES.masteryMinQuestions} questions across {RULES.masteryMinTypes} kinds.</p>{/if}
              </div>
              {#if detail.lessonId}
                <a class="go" href="#/lesson?id={detail.lessonId}">{goLabel(detail)}<span class="visually-hidden">: {detail.title}</span> ▶</a>
              {:else}
                <p class="none">No lesson yet.</p>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</div>
{:else}
  <p class="prose">Loading…</p>
{/if}

<style>
  /* Stations spread out to use the width: one eighth of the map each, between 108px and 330px. */
  .metro {
    container: metro / inline-size;
    --link-in: var(--keyword);
    --link-out: var(--boss);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    align-items: center;
    font-size: 14px;
  }
  .key span {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }
  .sw {
    width: 14px;
    height: 14px;
    border: 2px solid var(--line);
    border-radius: 50%;
  }
  .sw.read {
    background: var(--read);
  }
  .sw.mastery {
    background: var(--reward);
  }
  .sw.next {
    background: var(--boss);
    border-radius: 0;
  }
  .arrow {
    width: 22px;
    height: 3px;
    position: relative;
  }
  .arrow::after {
    content: '';
    position: absolute;
    right: -2px;
    top: -4px;
    border: 5px solid transparent;
    border-left: 7px solid currentColor;
  }
  .arrow.in {
    background: var(--link-in);
    color: var(--link-in);
  }
  .arrow.out {
    background: var(--link-out);
    color: var(--link-out);
  }
  .legend {
    margin: 0;
    font-size: 15px;
  }
  .scroller {
    overflow-x: auto;
    padding-bottom: 6px;
  }
  .lines {
    position: relative;
    min-width: max-content;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  /* Line bars < arrows < station dots and names < the card. */
  .links {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    z-index: 2;
  }
  .links :global(path) {
    fill: none;
    stroke-width: 3;
    stroke-linecap: round;
  }
  .links :global(.halo) {
    stroke: var(--panel);
    stroke-width: 8;
  }
  .links :global(.in) {
    stroke: var(--link-in);
  }
  .links :global(.out) {
    stroke: var(--link-out);
  }
  .links :global(.sugg) {
    stroke-dasharray: 7 6;
  }
  .lbl {
    margin: 10px 0 0;
    font-size: 19px;
  }
  .meta {
    font-family: var(--font-ui);
    font-size: 13px;
  }
  /* A lane above each line's stations keeps the arches clear of the line's label. */
  .stations {
    --step: clamp(108px, calc((100cqw - 40px) / 8), 330px);
    position: relative;
    display: flex;
    list-style: none;
    margin: 0;
    padding: 44px 2px 6px;
    width: max-content;
  }
  .stations::before {
    content: '';
    position: absolute;
    left: calc(var(--step) / 2);
    right: calc(var(--step) / 2);
    top: 57px;
    height: 12px;
    background: var(--ink);
    border-radius: 6px;
  }
  .station {
    width: var(--step);
    display: flex;
    justify-content: center;
  }
  .stop {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    padding: 0 4px;
    font: inherit;
    color: var(--ink);
    background: none;
    border: 0;
    cursor: pointer;
    transition: opacity 200ms;
  }
  .focus .stop:not(.on, .rin, .rout) {
    opacity: 0.38;
  }
  .ring {
    position: relative;
    z-index: 3;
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
  .locked .ring {
    border-style: dashed;
  }
  .locked .name {
    color: var(--muted);
  }
  .name,
  .tag,
  .flag {
    position: relative;
    z-index: 3;
  }
  .name {
    font-size: 13px;
    font-weight: 700;
    line-height: 1.15;
    text-align: center;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .on .name {
    color: var(--on-fill);
    background: var(--reward);
    border: 2px solid var(--line);
    padding: 1px 5px;
  }
  .tag,
  .flag,
  .reltag {
    font-family: var(--font-display);
    font-weight: 400; /* Bangers has one weight: inheriting 700 makes the browser fake a smeared bold */
    font-size: 13px;
    letter-spacing: 0.6px;
    white-space: nowrap;
    border: 2px solid var(--line);
    padding: 0 5px;
  }
  .tag-in {
    color: var(--panel);
    background: var(--link-in);
  }
  .tag-out,
  .flag {
    color: var(--on-fill);
    background: var(--link-out);
  }
  .card {
    position: sticky;
    left: 0;
    z-index: 4;
    contain: inline-size;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 22px;
    margin: 2px 0 8px;
    padding: 10px 14px;
    color: var(--ink);
    background: var(--field);
    border: 3px solid var(--line);
    border-radius: var(--radius);
  }
  .card h3 {
    flex-basis: 100%;
    margin: 0;
    font-size: 22px;
  }
  .meters {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 22px;
    align-items: center;
    font-size: 14px;
  }
  .meter {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .bar {
    width: 150px;
    height: 10px;
    border: 2px solid var(--line);
    border-radius: 2px;
    background: var(--panel);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
  }
  .bar .read {
    background: var(--read);
  }
  .bar .mastery {
    background: var(--reward);
  }
  .rels {
    flex: 1 1 280px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
  }
  .relrow {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    margin: 0;
  }
  .reltag {
    font-size: 15px;
  }
  .chip {
    font-family: var(--font-text);
    font-size: 13px;
    color: var(--ink);
    background: var(--panel);
    border: 2px solid var(--line);
    border-radius: 12px;
    padding: 1px 9px;
    cursor: pointer;
  }
  .chip.sugg {
    border-style: dashed;
  }
  .chip:hover {
    color: var(--on-fill);
    background: var(--reward);
  }
  .none {
    margin: 0;
    color: var(--muted);
  }
  .go {
    font-weight: 700;
    text-decoration: none;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: 2px 2px 0 var(--line);
    padding: 6px 14px;
  }
  @media (prefers-reduced-motion: reduce) {
    .stop {
      transition: none;
    }
  }
</style>
