<script lang="ts">
  // Skill map as a metro map (M10): one line per Stage 1 chapter (then one per later stage), told apart by line style
  // and label; stations are concepts filled to their mastery; each line is drawn filled up to its share of mastered
  // stations. For the chosen station, arrows join prerequisites across lines (dashed: "builds on" links). The stations are an ordered
  // list of buttons in course order; choosing one shows its details below the map.
  import { ComicBadge, LockNote, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { conceptRequirement, type ConceptProgress } from '../lib/progress/engine';
  import { RULES } from '../lib/progress/rules';
  import { STAGE_TITLES } from '../lib/home/model';
  import type { Stage } from '../lib/types';

  const STEP = 120;
  const LINE_H = 140;
  const PAD_L = 70;
  const PAD_T = 56;
  const R = 15;
  const STYLES = [
    { dash: '', word: 'solid line' },
    { dash: '1 13', word: 'dotted line' },
    { dash: '18 9', word: 'dashed line' },
    { dash: '18 7 1 7', word: 'dash-dot line' },
    { dash: '6 7', word: 'short dashes' },
    { dash: '28 7 1 7 1 7', word: 'dash-dot-dot line' },
  ];

  progress.ensure();
  const snap = $derived(progress.snapshot);
  const pack = $derived(progress.pack);
  let selected = $state<string | null>(null);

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
    const lines = groups
      .filter((g) => g.ids.length)
      .map((g, i) => {
        const style = STYLES[i % STYLES.length];
        const y = PAD_T + i * LINE_H;
        const stations = g.ids.map((id, j) => ({ c: all[id], x: PAD_L + j * STEP, y }));
        const mastered = stations.filter((st) => st.c.mastered).length;
        const x2 = stations[stations.length - 1].x;
        const fillTo = stations.length > 1 ? PAD_L + (x2 - PAD_L) * (mastered / stations.length) : mastered ? x2 : PAD_L;
        return { ...g, style, y, stations, mastered, x2, fillTo };
      });
    const at = new Map(lines.flatMap((l) => l.stations.map((st) => [st.c.id, { ...st, line: l.key }])));
    const link = (from: string, to: string, kind: 'needs' | 'builds') => {
      const a = at.get(from);
      const b = at.get(to);
      if (!a || !b || a.line === b.line) return [];
      const my = (a.y + b.y) / 2;
      return [{ key: `${kind}:${from}->${to}`, kind, from, to, d: `M ${a.x} ${a.y + R} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y - R - 4}` }];
    };
    const edges = order.flatMap((c) => [
      ...all[c.id].prerequisites.flatMap((p) => link(p, c.id, 'needs')),
      ...(c.buildsOn ?? []).flatMap((p) => link(p, c.id, 'builds')),
    ]);
    const longest = Math.max(1, ...lines.map((l) => l.stations.length));
    return { lines, edges, width: PAD_L + (longest - 1) * STEP + 80, height: PAD_T + lines.length * LINE_H - 30 };
  });

  const detail = $derived(selected && snap ? snap.concepts[selected] : null);
  const unlocks = (id: string) => Object.values(snap?.concepts ?? {}).filter((c) => c.prerequisites.includes(id));
  const titleOf = (id: string) => snap?.concepts[id]?.title ?? id;
  const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
  const fill = (c: ConceptProgress) => Math.round((c.mastered ? 1 : Math.min(c.value ?? 0, 1)) * 100);
  const needsVariety = (c: ConceptProgress) =>
    !c.mastered && c.value !== null && c.value >= RULES.masteryThreshold && (c.questions < RULES.masteryMinQuestions || c.types < RULES.masteryMinTypes);
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  <h1 class="display">Skill map</h1>
  {#if progress.error && !snap}
    <p role="alert" class="box">Could not load progress: {progress.error}</p>
  {:else if !snap || !map}
    <p class="box">Loading…</p>
  {:else}
    <PaperPanel title="Concepts" level={2}>
      <p class="prose legend">
        One line per chapter. A station fills up as you master its concept (at least {Math.round(RULES.masteryThreshold * 100)}% over
        {RULES.masteryMinQuestions} different questions of {RULES.masteryMinTypes}+ kinds), and each line fills up to its share of
        mastered stations. Choose a station for its details: arrows then join it to what it needs and what it unlocks on other
        lines (dashed: suggested background).
      </p>
      <div class="scroller">
        <div class="map" style:width="{map.width}px" style:height="{map.height}px">
          <svg class="edges" width={map.width} height={map.height} aria-hidden="true">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink)" />
              </marker>
            </defs>
            {#each map.edges.filter((e) => selected && (e.from === selected || e.to === selected)) as e (e.key)}
              <path d={e.d} fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray={e.kind === 'builds' ? '5 5' : undefined} marker-end="url(#arrow)" />
            {/each}
            {#each map.lines as l (l.key)}
              <path d="M {PAD_L} {l.y} H {l.x2}" fill="none" stroke="var(--line)" stroke-width="12" stroke-linecap="round" stroke-dasharray={l.style.dash || undefined} />
              {#if l.mastered}
                <path d="M {PAD_L} {l.y} H {l.fillTo}" fill="none" stroke="var(--reward)" stroke-width="6" stroke-linecap="round" />
              {/if}
            {/each}
          </svg>
          {#each map.lines as l (l.key)}
            <p class="line-label display" style:left="{PAD_L - R}px" style:top="{l.y - 44}px">
              {l.label} <span class="line-meta">· {l.mastered} of {l.stations.length} · {l.style.word}</span>
            </p>
          {/each}
          <ol aria-label="Concepts">
            {#each map.lines as l (l.key)}
              {#each l.stations as st (st.c.id)}
                {@const c = st.c}
                {@const locked = c.lockedBy.length > 0}
                <li class="station" style:left="{st.x - STEP / 2}px" style:top="{st.y - R}px" style:width="{STEP}px" data-testid="node-{c.id}">
                  <button
                    type="button"
                    class="stop"
                    class:locked
                    class:mastered={c.mastered}
                    class:on={selected === c.id}
                    aria-expanded={selected === c.id}
                    aria-controls="station-detail"
                    onclick={() => (selected = selected === c.id ? null : c.id)}
                  >
                    <span class="dot" style:--fill="{fill(c)}%" aria-hidden="true">{c.mastered ? '✓' : ''}</span>
                    <span class="name">{c.title}</span>
                  </button>
                  <span class="visually-hidden">
                    {l.label}. Mastery {pctText(c.value)}{c.mastered ? ', ★ Mastered' : locked ? `, Locked: ${conceptRequirement(c.lockedBy)}` : ''}.
                    {c.total ? `Questions ${c.answered}/${c.total} answered` : 'No questions yet'}.
                  </span>
                </li>
              {/each}
            {/each}
          </ol>
        </div>
      </div>
      <div id="station-detail" class="detail" aria-live="polite" data-testid="station-detail">
        {#if detail}
          <h3 class="display">{detail.title}</h3>
          <p class="row">
            <span>Mastery {pctText(detail.value)}</span>
            <span>{detail.total ? `Questions ${detail.answered}/${detail.total} answered` : 'No questions yet'}</span>
            {#if detail.mastered}<ComicBadge>★ Mastered</ComicBadge>{/if}
          </p>
          {#if detail.lockedBy.length}<LockNote requirement={conceptRequirement(detail.lockedBy)} />{/if}
          {#if needsVariety(detail)}<p>Needs {RULES.masteryMinQuestions} questions across {RULES.masteryMinTypes} kinds.</p>{/if}
          <p><strong>Needs:</strong> {detail.prerequisites.map(titleOf).join(', ') || 'nothing'}</p>
          <p><strong>Unlocks:</strong> {unlocks(detail.id).map((c) => c.title).join(', ') || 'nothing yet'}</p>
          {#if detail.lessonId}
            <a class="go" href="#/lesson?id={detail.lessonId}">{detail.answered ? 'Open lesson' : 'Start lesson'}<span class="visually-hidden">: {detail.title}</span></a>
          {:else}
            <p>No lesson yet.</p>
          {/if}
        {:else}
          <p class="prose">Choose a station to see what it needs, what it unlocks and how far along you are.</p>
        {/if}
      </div>
    </PaperPanel>

    <PaperPanel title="Achievements" level={2} data-testid="achievements">
      <ul class="achievements">
        {#each snap.achievements as a (a.id)}
          <li class:got={a.at !== null}>
            <span class="mark" aria-hidden="true">{a.at !== null ? '★' : '☐'}</span>
            <span>
              <strong>{a.title}</strong>
              <span class="small">{a.at !== null ? `Unlocked ${dateText(a.at)}` : `Not yet: ${a.description}`}</span>
            </span>
          </li>
        {/each}
      </ul>
    </PaperPanel>
  {/if}
</main>

<style>
  main {
    max-width: 1180px;
    margin: 0 auto;
    padding: 20px 16px 48px;
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  h1 {
    margin: 0;
    font-size: 44px;
    line-height: 1.05;
    align-self: flex-start;
    color: var(--ink);
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
    padding: 4px 14px;
  }
  .box {
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--ink);
    padding: 8px 12px;
    margin: 0;
  }
  .legend {
    margin: 0;
  }
  .scroller {
    overflow-x: auto;
    padding: 4px 4px 8px;
  }
  .map {
    position: relative;
  }
  .edges {
    position: absolute;
    inset: 0;
  }
  .line-label {
    position: absolute;
    margin: 0;
    font-size: 18px;
    white-space: nowrap;
  }
  .line-label {
    background: var(--panel);
    padding: 0 4px;
  }
  .line-meta {
    font-family: var(--font-ui);
    font-size: 13px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .station {
    position: absolute;
  }
  .stop {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 0;
    font: inherit;
    color: var(--ink);
    background: none;
    border: 0;
    cursor: pointer;
  }
  .dot {
    width: 30px;
    height: 30px;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    font-size: 14px;
    color: var(--on-fill);
    border: 4px solid var(--line);
    border-radius: 50%;
    background: linear-gradient(to top, var(--reward) var(--fill), var(--panel) var(--fill));
  }
  .locked .dot {
    background: var(--locked);
    border-style: dashed;
  }
  .on .dot {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .name {
    font-size: 12.5px;
    line-height: 1.15;
    text-align: center;
    padding: 1px 3px;
    background: var(--panel);
    border-radius: 3px;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .on .name {
    text-decoration: underline;
    text-decoration-thickness: 2px;
  }
  .detail {
    margin-top: 12px;
    padding: 10px 12px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .detail h3 {
    margin: 0;
    font-size: 24px;
  }
  .detail p {
    margin: 0;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    align-items: center;
  }
  .go {
    align-self: flex-start;
    font-weight: 700;
    text-decoration: none;
    color: var(--on-fill);
    background: var(--reward);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    box-shadow: 2px 2px 0 var(--line);
    padding: 4px 12px;
  }
  .small {
    font-size: 13px;
  }
  .achievements {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
    gap: 10px;
  }
  .achievements li {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 8px 10px;
    border: var(--border-thin) dashed var(--ink);
    border-radius: var(--radius);
    color: var(--ink);
    background: var(--locked);
  }
  .achievements li.got {
    border-style: solid;
    color: var(--on-fill);
    background: var(--reward);
  }
  .achievements li > span:last-child {
    display: flex;
    flex-direction: column;
  }
  .mark {
    font-size: 20px;
    line-height: 1;
  }
</style>
