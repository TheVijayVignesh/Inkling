<script lang="ts">
  // "Stage 1 · Concepts": the chapter index. One line per chapter (number, title, a pip per concept, count); the current
  // chapter is open by default in a recessed inset with its blurb and its lessons, each with one button. A chapter ends in
  // its checkpoint. The "?" button opens the mastery rule on demand.
  import { Icon } from '../ui';
  import { RULES } from '../progress/rules';
  import { TRACK_LABELS, track } from '../track.svelte';
  import type { StageOverview } from '../progress/engine';
  import type { QuestionStatus } from '../store/db';
  import { isMastered, isStarted, rowAction, rowMark, rowSub, threshold, type ChapterGroup, type LessonRow } from './chapters';
  import type { Primer } from '../types';

  interface Props {
    groups: ChapterGroup[];
    view: StageOverview['view'];
    status: Record<string, QuestionStatus>;
    /** Lesson parts read, by lesson id (the primer too). */
    parts: Record<string, number>;
    /** Best checkpoint stars by chapter. */
    stars: Record<number, number>;
    primer: Primer | null;
    /** The lesson (or the primer) that is up next. */
    upNextId: string | undefined;
    /** A chapter to open and bring into view (from `#/stage?n=1&ch=`). */
    reveal: number | null;
  }
  let { groups, view, status, parts, stars, primer, upNextId, reveal }: Props = $props();

  const key = (n: number | null) => String(n ?? 'all');
  const solvedOf = (r: LessonRow) => r.questionIds.filter((id) => status[id]?.solved).length;
  const partsOf = (id: string) => parts[id] ?? 0;
  const masteredIn = (g: ChapterGroup) => g.rows.filter(isMastered).length;
  const total = $derived(groups.reduce((t, g) => t + g.rows.length, 0));
  const mastered = $derived(groups.reduce((t, g) => t + masteredIn(g), 0));

  // The chapter with the up-next lesson starts open (the only group of a pack without chapters always is).
  const home = $derived(groups.find((g) => g.rows.some((r) => r.id === upNextId) || (g.n === 0 && primer?.id === upNextId)) ?? groups.find((g) => masteredIn(g) < g.rows.length) ?? groups[0]);
  let touched = $state<Record<string, boolean>>({});
  const isOpen = (g: ChapterGroup) => (key(g.n) in touched ? touched[key(g.n)] : groups.length === 1 || g === home || (reveal !== null && g.n === reveal));
  $effect(() => {
    if (reveal !== null) touched[String(reveal)] = true;
  });

  // The mastery rule, on demand: a popover that Escape, a click elsewhere or the button again closes.
  let help = $state(false);
  let helpBtn = $state<HTMLButtonElement>();
  let pop = $state<HTMLElement>();
  $effect(() => {
    if (!help) return;
    const away = (e: MouseEvent) => {
      if (!pop?.contains(e.target as Node) && !helpBtn?.contains(e.target as Node)) help = false;
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        help = false;
        helpBtn?.focus();
      }
    };
    document.addEventListener('click', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('click', away);
      document.removeEventListener('keydown', esc);
    };
  });
  const rule = `A concept is mastered at ${threshold} over ${RULES.masteryMinQuestions} different questions of ${RULES.masteryMinTypes} kinds, or fewer when it has fewer to ask.`;
</script>

<section class="panel" id="stage1" data-testid="stage-lessons" data-tour="track-path" aria-labelledby="s1-h">
  <div class="s1head">
    <h2 class="display" id="s1-h">Stage 1 · Concepts</h2>
    <div class="fig">
      <span data-testid="s1-count"><b>{mastered}/{total}</b> <span class="muted">concepts mastered</span></span>
      <span class="helpwrap">
        <button
          type="button"
          class="help"
          bind:this={helpBtn}
          aria-label="How mastery works"
          aria-expanded={help}
          aria-controls="mastery-pop"
          onclick={() => (help = !help)}
        >
          <Icon name="help" size={26} />
        </button>
        {#if help}
          <div class="pop" id="mastery-pop" role="dialog" aria-label="How mastery works" bind:this={pop}>
            <b>How mastery works</b>{rule} Stage 2 opens when every Stage 1 concept reaches {threshold}.
          </div>
        {/if}
      </span>
    </div>
  </div>

  <div class="chaps">
    {#each groups as g (key(g.n))}
      {@const open = isOpen(g)}
      {@const done = masteredIn(g)}
      <div class="chap" class:open id={g.n !== null ? `chapter-${g.n}` : undefined} data-testid="chapter-{key(g.n)}">
        {#if g.n !== null}
          <h3>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="chapter-body-{g.n}"
              onclick={() => (touched[key(g.n)] = !open)}
            >
              <span class="num">{g.n}</span>
              <span class="name">{g.title}</span>
              <span class="pips" aria-hidden="true">
                {#each g.rows as r (r.id)}
                  <i class="pip {isMastered(r) ? 'full' : isStarted(r, solvedOf(r), partsOf(r.id)) ? 'half' : ''}"></i>
                {/each}
              </span>
              <span class="cnt">{done}/{g.rows.length}<span class="visually-hidden"> concepts mastered</span></span>
              <span class="chev"><Icon name="chevron" size={18} /></span>
            </button>
          </h3>
        {/if}
        {#if open}
          <div class="body" id="chapter-body-{g.n}" class:flat={g.n === null}>
            {#if g.blurb}<p class="blurb">{g.blurb}</p>{/if}
            {#if g.needs}
              <p class="blurb prose" data-testid="chapter-needs-{g.n}">
                Do first:
                <a href="#/stage?n=1&ch={g.needs.upTo}&track={g.needs.language}" onclick={() => track.set(g.needs!.language)}>{TRACK_LABELS[g.needs.language]} Chapter{g.needs.upTo ? `s 0 to ${g.needs.upTo}` : ' 0'}</a>.
                This chapter uses what they teach (suggested, nothing is locked).
              </p>
            {/if}

            {#if g.n === 0 && primer}
              {@const read = partsOf(primer.id)}
              {@const fin = read >= primer.steps.length}
              <div class="lesson" class:cur={upNextId === primer.id} data-testid="primer-row">
                <span><Icon name={fin ? 'mastered' : read ? 'progress' : 'todo'} size={22} /></span>
                <div class="ttl">
                  <span>Start here: {primer.title}</span>{#if upNextId === primer.id}<span class="tag"><Icon name="next" size={12} />up next</span>{/if}
                  <small>Reading, about {primer.minutes} minutes · {read} of {primer.steps.length} parts read · self-checks, not scored</small>
                </div>
                <span class="chk"></span>
                <span class="act"><a class="btn sm" class:go={!fin} href="#/primer?track={track.current}">{fin ? 'Reread' : read ? 'Continue' : 'Start'}<span class="visually-hidden">: {primer.title}</span></a></span>
              </div>
            {/if}

            {#each g.rows as r (r.id)}
              {@const solved = solvedOf(r)}
              {@const p = partsOf(r.id)}
              {@const action = rowAction(r, view, solved, p)}
              {@const sub = rowSub(r, p)}
              <div class="lesson" class:cur={r.id === upNextId} data-testid="lesson-{r.id}">
                <span><Icon name={rowMark(r, solved, p)} size={22} /></span>
                <div class="ttl">
                  <span>{r.title}</span>{#if r.id === upNextId}<span class="tag"><Icon name="next" size={12} />up next</span>{/if}
                  {#if sub}<small>{sub}</small>{/if}
                </div>
                <span class="chk"><b>{solved}</b>/{r.questionIds.length} checks</span>
                {#if view !== 'hidden'}
                  <span class="act"><a class="btn sm" class:go={action === 'Continue' || action === 'Start'} href="#/lesson?id={r.id}">{action}<span class="visually-hidden">: {r.title}</span></a></span>
                {:else}<span class="act"></span>{/if}
              </div>
            {/each}

            {#if g.n !== null && g.checks}
              {@const blocked = g.rows.some((r) => r.lockedBy.length)}
              <div class="lesson check" data-testid="checkpoint-{g.n}">
                <span><Icon name="star" size={22} /></span>
                <div class="ttl">
                  <span>Chapter checkpoint</span>
                  <small>
                    {g.checks} mixed checks ·
                    {#if stars[g.n]}
                      best <span class="stars" role="img" aria-label="{stars[g.n]} of 3 stars">{#each Array(stars[g.n]) as _, i (i)}<Icon name="star" size={14} />{/each}</span>
                    {:else}earns up to three stars{/if}
                    {#if blocked} · opens when every lesson in the chapter is open{/if}
                  </small>
                </div>
                <span class="chk"></span>
                <span class="act">{#if view === 'open' && !blocked}<a class="btn sm" href="#/checkpoint?ch={g.n}">Try<span class="visually-hidden">: Chapter {g.n} checkpoint</span></a>{/if}</span>
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
</section>

<style>
  .s1head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }
  .fig {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
  }
  .helpwrap {
    position: relative;
    display: inline-flex;
  }
  .help {
    all: unset;
    cursor: pointer;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .help:focus-visible,
  .chap > h3 > button:focus-visible {
    outline: 3px solid var(--info);
    outline-offset: 2px;
  }
  .help:hover :global(.icon) {
    transform: scale(1.1);
  }
  .pop {
    position: absolute;
    right: 0;
    top: calc(100% + 10px);
    width: 300px;
    z-index: 20;
    background: var(--panel);
    border: 3px solid var(--ink);
    border-radius: 8px;
    box-shadow: 4px 4px 0 #000;
    padding: 12px 14px;
    font-size: 14px;
    line-height: 1.45;
    text-align: left;
  }
  .pop::before {
    content: '';
    position: absolute;
    right: 8px;
    top: -9px;
    width: 14px;
    height: 14px;
    background: var(--panel);
    border-left: 3px solid var(--ink);
    border-top: 3px solid var(--ink);
    transform: rotate(45deg);
  }
  .pop b {
    display: block;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 19px;
    letter-spacing: 0.03em;
    margin-bottom: 2px;
  }

  .chap {
    border-top: 1px solid var(--hair);
    scroll-margin-top: 16px;
  }
  .chap:first-child {
    border-top: 0;
  }
  .chap > h3 {
    margin: 0;
    font: inherit;
  }
  .chap > h3 > button {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) auto 46px 24px;
    gap: 14px;
    align-items: center;
    min-height: 58px;
    padding: 8px 8px;
    cursor: pointer;
    font-family: var(--font-ui);
    font-weight: 700;
    border-radius: 8px;
  }
  .chap > h3 > button:hover {
    background: var(--inset);
  }
  .num {
    font-family: var(--font-display);
    font-weight: 400; /* Bangers has one weight: inheriting 700 makes the browser fake a smeared bold */
    font-size: 26px;
    color: var(--muted);
    text-align: right;
    line-height: 1;
  }
  .name {
    font-size: 19px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pips {
    display: flex;
    gap: 4px;
    justify-content: flex-end;
  }
  .pip {
    width: 12px;
    height: 16px;
    border-radius: 3px;
    border: 2px solid color-mix(in srgb, var(--ink) 45%, transparent);
    background: transparent;
  }
  .pip.full {
    background: var(--read);
    border-color: var(--ink);
  }
  .pip.half {
    background: linear-gradient(180deg, transparent 50%, var(--read) 50%);
    border-color: var(--ink);
  }
  .cnt {
    text-align: right;
    font-size: 15px;
    color: var(--muted);
  }
  .chev {
    display: grid;
    place-items: center;
    transition: transform 0.15s;
  }
  .chap.open .chev {
    transform: rotate(90deg);
  }
  .chap.open .num {
    color: var(--muted);
  }
  .chap.open .name {
    color: var(--ink);
  }
  .body {
    margin: 4px 0 14px 58px;
    background: var(--inset);
    border-radius: 12px;
    padding: 12px 14px 10px;
    box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.14);
  }
  .body.flat {
    margin-left: 0;
  }
  .blurb {
    margin: 0 0 10px 4px;
    font-size: 14px;
    color: var(--muted);
  }
  .lesson {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr) auto 96px;
    gap: 12px;
    align-items: center;
    padding: 8px 10px;
    margin-bottom: 4px;
    border-radius: 8px;
    border-left: 4px solid transparent;
  }
  .lesson.cur {
    background: linear-gradient(90deg, color-mix(in srgb, var(--reward) 22%, transparent), transparent 75%);
    border-left-color: var(--reward);
  }
  .ttl {
    font-size: 17px;
    line-height: 1.2;
    min-width: 0;
  }
  .ttl small {
    display: block;
    color: var(--muted);
    font-size: 13px;
    font-weight: 700;
  }
  .chk {
    font-size: 14px;
    color: var(--muted);
    white-space: nowrap;
  }
  .chk b {
    color: var(--ink);
  }
  .act {
    text-align: right;
  }
  .tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    border: var(--border-thin) solid var(--ink);
    border-radius: 10px;
    padding: 0 8px 0 4px;
    margin-left: 8px;
    background: var(--reward);
    color: #111;
    vertical-align: 2px;
  }
  .stars {
    display: inline-flex;
    gap: 2px;
    vertical-align: -2px;
  }

  @media (max-width: 1200px) {
    .body {
      margin-left: 8px;
    }
  }
  @media (max-width: 700px) {
    .chap > h3 > button {
      grid-template-columns: 30px minmax(0, 1fr) 40px 20px;
      gap: 8px;
    }
    .pips {
      display: none;
    }
    .lesson {
      grid-template-columns: 26px minmax(0, 1fr) 84px;
    }
    .chk {
      display: none;
    }
  }
</style>
