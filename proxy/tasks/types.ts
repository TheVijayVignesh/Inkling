// What a grading task module provides. Each lives in its own folder with its prompt (system.md) and is versioned
// independently: changing one never touches the others.
import type { ContentSource } from '../../shared/llm/content.ts';
import type { Block } from '../context.ts';
import type { Issue, Language, Question, Rubric } from '../../src/lib/types.ts';
import type { GradingTask } from '../../src/lib/grading/llm/types.ts';

export interface TaskSubject {
  content: ContentSource;
  lang: Language;
  question?: Question;
  issue?: Issue;
}

export interface BuiltContext {
  rubric: Rubric;
  /** Data blocks before the learner's answer. */
  blocks: Block[];
}

export interface TaskModule {
  id: GradingTask;
  /** Bump when the builder or schema changes; prompt text changes are picked up by hash automatically. */
  version: number;
  build(s: TaskSubject): BuiltContext;
}
