<script lang="ts">
  // Skill map: concepts as comic panels in stage columns, prerequisite arrows (plain SVG), mastery and coverage per
  // concept, achievements below. The nodes are an ordered list, so keyboard and screen readers get the same order.
  import { ComicBadge, LockNote, PaperPanel } from '../lib/ui';
  import TopBar from '../lib/ui/TopBar.svelte';
  import HeaderProgress from '../lib/progress/HeaderProgress.svelte';
  import { progress } from '../lib/progress/progress.svelte';
  import { conceptRequirement, type ConceptProgress } from '../lib/progress/engine';
  import { RULES } from '../lib/progress/rules';
  import { STAGE_TITLES } from '../lib/home/model';
  import type { Stage } from '../lib/types';

  const COL_W = 230;
  const COL_GAP = 80;
  const NODE_H = 168;
  const ROW_GAP = 44;
  const HEAD_H = 44;

  progress.ensure();
  const snap = $derived(progress.snapshot);

  /** Depth inside the same stage, so prerequisites sit above what needs them. */
  function depth(c: ConceptProgress, all: Record<string, ConceptProgress>, seen = new Set<string>()): number {
    if (seen.has(c.id)) return 0;
    seen.add(c.id);
    const same = c.prerequisites.map((p) => all[p]).filter((p) => p && p.stage === c.stage);
    return same.length ? 1 + Math.max(...same.map((p) => depth(p, all, seen))) : 0;
  }

  const layout = $derived.by(() => {
    if (!snap) return null;
    const all = snap.concepts;
    const order = (progress.pack?.concepts ?? []).map((c) => all[c.id]).filter(Boolean);
    const stages = ([1, 2, 3, 4] as Stage[]).filter((s) => order.some((c) => c.stage === s));
    const nodes = stages.flatMap((s, col) =>
      order
        .filter((c) => c.stage === s)
        .map((c, i) => ({ c, i, d: depth(c, all) }))
        .sort((a, b) => a.d - b.d || a.i - b.i)
        .map(({ c }, row) => ({ c, x: col * (COL_W + COL_GAP), y: HEAD_H + row * (NODE_H + ROW_GAP), row, col })),
    );
    const at = new Map(nodes.map((n) => [n.c.id, n]));
    const edges = nodes.flatMap((n) =>
      n.c.prerequisites.flatMap((p) => {
        const from = at.get(p);
        if (!from) return [];
        let d: string;
        if (from.col === n.col && n.row === from.row + 1) {
          const x = n.x + COL_W / 2;
          d = `M ${x} ${from.y + NODE_H} L ${x} ${n.y - 6}`;
        } else if (from.col === n.col) {
          const x = n.x - 2;
          d = `M ${x} ${from.y + NODE_H / 2} C ${x - 40} ${from.y + NODE_H / 2}, ${x - 40} ${n.y + NODE_H / 2}, ${x - 6} ${n.y + NODE_H / 2}`;
        } else {
          const x1 = from.x + COL_W;
          const y1 = from.y + NODE_H / 2;
          const x2 = n.x - 6;
          const y2 = n.y + NODE_H / 2;
          d = `M ${x1} ${y1} C ${x1 + COL_GAP / 2} ${y1}, ${x2 - COL_GAP / 2} ${y2}, ${x2} ${y2}`;
        }
        return [{ key: `${p}->${n.c.id}`, d }];
      }),
    );
    const rows = Math.max(1, ...stages.map((s) => order.filter((c) => c.stage === s).length));
    return {
      stages,
      nodes,
      edges,
      width: stages.length * COL_W + (stages.length - 1) * COL_GAP,
      height: HEAD_H + rows * NODE_H + (rows - 1) * ROW_GAP + 4,
    };
  });

  const pctText = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
  const needsVariety = (c: ConceptProgress) =>
    !c.mastered && c.value !== null && c.value >= RULES.masteryThreshold && (c.questions < RULES.masteryMinQuestions || c.types < RULES.masteryMinTypes);
  const dateText = (ts: number) => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<TopBar><HeaderProgress /></TopBar>
<main>
  <h1 class="display">Skill map</h1>
  {#if progress.error && !snap}
    <p role="alert" class="box">Could not load progress: {progress.error}</p>
  {:else if !snap || !layout}
    <p class="box">Loading…</p>
  {:else}
    <PaperPanel title="Concepts" level={2}>
      <p class="prose legend">
        Mastered = at least {Math.round(RULES.masteryThreshold * 100)}% over {RULES.masteryMinQuestions} different questions of
        {RULES.masteryMinTypes}+ kinds. Arrows point from a concept to what builds on it.
      </p>
      <div class="scroller">
        <div class="map" style:width="{layout.width}px" style:height="{layout.height}px">
          <svg class="edges" width={layout.width} height={layout.height} aria-hidden="true">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink)" />
              </marker>
            </defs>
            {#each layout.edges as e (e.key)}
              <path d={e.d} fill="none" stroke="var(--ink)" stroke-width="2.5" marker-end="url(#arrow)" />
            {/each}
          </svg>
          {#each layout.stages as s, col (s)}
            <p class="col-head" style:left="{col * (COL_W + COL_GAP)}px" style:width="{COL_W}px">Stage {s} · {STAGE_TITLES[s]}</p>
          {/each}
          <ol aria-label="Concepts">
            {#each layout.nodes as n (n.c.id)}
              {@const c = n.c}
              {@const locked = c.lockedBy.length > 0}
              <li
                class="node"
                class:locked
                class:mastered={c.mastered}
                style:left="{n.x}px"
                style:top="{n.y}px"
                style:width="{COL_W}px"
                style:height="{NODE_H}px"
                data-testid="node-{c.id}"
              >
                {#if c.lessonId}
                  <a class="title display" href="#/lesson?id={c.lessonId}">{c.title}</a>
                {:else}
                  <span class="title display">{c.title}</span>
                {/if}
                <span class="line">Mastery {pctText(c.value)}</span>
                {#if c.mastered}
                  <ComicBadge>★ Mastered</ComicBadge>
                {:else if locked}
                  <LockNote requirement={conceptRequirement(c.lockedBy)} />
                {:else if needsVariety(c)}
                  <span class="line small">Needs {RULES.masteryMinQuestions} questions across {RULES.masteryMinTypes} kinds</span>
                {/if}
                <span class="line small">{c.total ? `Questions ${c.answered}/${c.total} answered` : 'No questions yet'}</span>
                {#if !c.lessonId}<span class="line small">No lesson yet</span>{/if}
              </li>
            {/each}
          </ol>
        </div>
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
    padding: 4px 8px 12px 48px;
  }
  .map {
    position: relative;
  }
  .edges {
    position: absolute;
    inset: 0;
  }
  .col-head {
    position: absolute;
    top: 0;
    margin: 0;
    font-size: 15px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .node {
    position: absolute;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding: 10px 12px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow-small);
  }
  .node.mastered,
  .node.mastered .title {
    color: var(--on-fill);
    background: var(--reward);
  }
  .node.locked {
    color: var(--ink);
    background: var(--locked);
    border-style: dashed;
  }
  .title {
    font-size: 24px;
    line-height: 1.05;
    color: var(--ink);
  }
  a.title {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }
  .line {
    font-size: 15px;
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
