// Node proxy grader wrapper around shared/llm/grade.ts with file-backed cache and Node-loaded task prompts.
import type { LlmGrading } from '../src/lib/grading/llm/types.ts';
import {
  BadRequest,
  BOSS_TASK,
  CacheCore,
  CONFLICT,
  createGraderCore,
  normalizeAnswer,
  resolveTarget,
  type Grader,
} from '../shared/llm/grade.ts';
import type { Content } from './content.ts';
import type { Router } from './router.ts';
import { TASKS } from './tasks/index.ts';
import { fileJsonStore } from './usage.ts';

export { BadRequest, BOSS_TASK, CONFLICT, normalizeAnswer, resolveTarget, type Grader };

export class Cache extends CacheCore {
  constructor(file: string | null) {
    super(file ? fileJsonStore<Record<string, LlmGrading>>(file) : null);
  }
}

export function createGrader(content: Content, router: Router, cache: Cache): Grader {
  return createGraderCore(content, router, cache, TASKS);
}
