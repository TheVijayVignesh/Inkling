<script lang="ts">
  // A lesson check: a comic panel around the shared question form.
  import type { QuestionAttempt } from '../grading/attempt.svelte';
  import { ComicBadge, PaperPanel } from '../ui';
  import QuestionBody from './QuestionBody.svelte';

  interface Props {
    attempt: QuestionAttempt;
    lessonSnippet: string;
    title: string;
    showLessonSnippet?: boolean;
    ongraded?: (correct: boolean) => void;
  }
  let { attempt, lessonSnippet, title, showLessonSnippet = false, ongraded }: Props = $props();
</script>

<PaperPanel {title} level={2} data-testid="check-{attempt.question.id}">
  {#snippet actions()}
    {#if attempt.solved}<ComicBadge tone="reward">Solved</ComicBadge>{/if}
    <span class="level">Difficulty {attempt.question.difficulty}/5</span>
  {/snippet}
  <QuestionBody {attempt} {lessonSnippet} {showLessonSnippet} {ongraded} />
</PaperPanel>

<style>
  .level {
    font-size: 13px;
    border: var(--border-thin) solid var(--ink);
    border-radius: var(--radius);
    padding: 0 6px;
  }
</style>
