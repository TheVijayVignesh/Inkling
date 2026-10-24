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
  }
  let { pack, concept, lessonId, chapterTitle }: Props = $props();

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
</style>
