<script lang="ts">
  // The chapter around a lesson: its lessons as numbered stops (filled when read, starred when mastered, this one
  // marked), with the previous and next lesson and the skill map either side, so a lesson always shows where it sits.
  import { progress } from '../progress/progress.svelte';
  import { partsDone } from './stepProgress';
  import type { Concept, ContentPack } from '../types';

  interface Props {
    pack: ContentPack;
    concept: Concept;
    lessonId: string;
    /** e.g. "Ch 0 · First steps". */
    chapterTitle: string;
    /** The lessons as a list with their names (the lesson rail on wide screens) instead of a strip of numbers. */
    list?: boolean;
  }
  let { pack, concept, lessonId, chapterTitle, list = false }: Props = $props();

  const stops = $derived.by(() => {
    const titleOf = (cid: string) => pack.concepts.find((c) => c.id === cid);
    const lessons = pack.lessons.filter((l) => {
      const c = titleOf(l.conceptId);
      return c?.stage === concept.stage && c.chapter === concept.chapter;
    });
    const read = partsDone(lessons.map((l) => l.id));
    return lessons.map((l) => ({
      id: l.id,
      title: titleOf(l.conceptId)?.title ?? l.id,
      read: !!l.steps?.length && read[l.id] >= l.steps.length,
      mastered: !!progress.snapshot?.concepts[l.conceptId]?.mastered,
    }));
  });
  const at = $derived(stops.findIndex((s) => s.id === lessonId));
  const prev = $derived(at > 0 ? stops[at - 1] : null);
  const next = $derived(at >= 0 && at < stops.length - 1 ? stops[at + 1] : null);
  const plain = (t: string) => t.replace(/`/g, '');
</script>

{#if list}
<nav class="list" aria-label="Lessons in {chapterTitle}" data-testid="chapter-lessons">
  <h2 class="display">{chapterTitle}</h2>
  <ol>
    {#each stops as s, i (s.id)}
      <li>
        <a class:read={s.read} class:cur={s.id === lessonId} class:nextup={i === at + 1} href="#/lesson?id={s.id}" aria-current={s.id === lessonId ? 'page' : undefined}>
          <span class="n" aria-hidden="true">{s.mastered ? '★' : s.read ? '✓' : i + 1}</span>
          <span class="t">{plain(s.title)}<span class="visually-hidden">{s.read ? ', read' : ''}{s.mastered ? ', mastered' : ''}</span></span>
          {#if i === at + 1}<span class="tag">next</span>{/if}
        </a>
      </li>
    {/each}
  </ol>
  <a class="map" href="#/skills">Skill map</a>
</nav>
{:else}
<nav class="strip" aria-label="Lessons in {chapterTitle}" data-testid="chapter-strip">
  <span class="name display">{chapterTitle}</span>
  <ol>
    {#each stops as s, i (s.id)}
      <li>
        <a
          class="stop"
          class:read={s.read}
          class:cur={s.id === lessonId}
          href="#/lesson?id={s.id}"
          title={plain(s.title)}
          aria-current={s.id === lessonId ? 'page' : undefined}
        >
          {s.mastered ? '★' : i + 1}<span class="visually-hidden">: {plain(s.title)}{s.read ? ', read' : ''}{s.mastered ? ', mastered' : ''}</span>
        </a>
      </li>
    {/each}
  </ol>
  <span class="nav">
    {#if prev}<a href="#/lesson?id={prev.id}" title={plain(prev.title)}>◀ Previous<span class="visually-hidden"> lesson: {plain(prev.title)}</span></a>{/if}
    <a href="#/skills">Skill map</a>
    {#if next}<a href="#/lesson?id={next.id}" title={plain(next.title)}>Next ▶<span class="visually-hidden"> lesson: {plain(next.title)}</span></a>{/if}
  </span>
</nav>
{/if}

<style>
  .strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    color: var(--ink);
    background: var(--panel);
    border: var(--border-thin) solid var(--line);
    border-radius: var(--radius);
    padding: 8px 12px;
  }
  .name {
    font-size: 18px;
  }
  ol {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .stop {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 700;
    text-decoration: none;
    color: var(--ink);
    background: var(--panel);
    border: 2px solid var(--line);
    border-radius: 50%;
  }
  .stop.read {
    color: var(--on-fill);
    background: var(--read);
  }
  .stop.cur {
    color: var(--on-fill);
    background: var(--reward);
    outline: 3px solid var(--boss);
    outline-offset: 1px;
  }
  .nav {
    margin-left: auto;
    display: flex;
    gap: 14px;
    font-size: 14px;
  }
  .nav a {
    color: var(--ink);
  }
  .list h2 {
    margin: 0 0 4px;
    font-size: 18px;
  }
  .list ol {
    display: block;
  }
  .list li a {
    display: flex;
    gap: 8px;
    align-items: baseline;
    padding: 4px 6px;
    font-size: 14px;
    color: var(--ink);
    text-decoration: none;
    border-left: 4px solid transparent;
  }
  .list li a:hover {
    background: var(--inset);
  }
  .list li a.cur {
    background: var(--inset);
    border-left-color: var(--boss);
  }
  .list li a.nextup {
    border-left-color: var(--reward);
  }
  .list .n {
    flex: none;
    width: 16px;
    color: var(--muted);
  }
  .list .read .n {
    color: var(--ink);
  }
  .list .tag {
    margin-left: auto;
    font-size: 11px;
    color: var(--on-fill);
    background: var(--reward);
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 0 4px;
  }
  .list .map {
    display: inline-block;
    margin-top: 6px;
    font-size: 14px;
    color: var(--ink);
  }
</style>
