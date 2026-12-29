// Node proxy clarifier wrapper around shared/llm/clarify.ts with file-backed history and Node-loaded prompts.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Clarification } from '../src/lib/grading/llm/types.ts';
import {
  BOSS_OBJECTIVES,
  CLARIFY,
  clarifyCost,
  ClarifierCore,
  clarifyVersion,
  leakCheck,
  looksAnswerSeeking,
  siblingQuestions,
  type Protected,
} from '../shared/llm/clarify.ts';
import type { Content } from './content.ts';
import type { Router } from './router.ts';
import { fileJsonStore } from './usage.ts';

export { BOSS_OBJECTIVES, CLARIFY, clarifyCost, leakCheck, looksAnswerSeeking, siblingQuestions, type Protected };

const here = dirname(fileURLToPath(import.meta.url));
const prompt = (task: string) => readFileSync(join(here, 'tasks', task, 'system.md'), 'utf8').trim();
const PROMPTS = { clarify: prompt('clarify'), leakCheck: prompt('clarify-leak-check') };
export const CLARIFY_VERSION = clarifyVersion(PROMPTS);

export class Clarifier extends ClarifierCore {
  constructor(content: Content, router: Router, file: string | null, now: () => number = Date.now) {
    super(content, router, PROMPTS, file ? fileJsonStore<Record<string, Clarification[]>>(file) : null, now);
  }
}
