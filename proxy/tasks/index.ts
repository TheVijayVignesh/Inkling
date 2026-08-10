// Registry of grading tasks. Each task's system prompt = its own system.md + the shared rules; its prompt version is
// "<task>@<version>-<hash of the prompt>", so any prompt edit changes the cache key and is recorded with the grade.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GradingTask } from '../../src/lib/grading/llm/types.ts';
import type { TaskModule } from './types.ts';
import { task as explainFunction } from './explain-function/task.ts';
import { task as explainFile } from './explain-file/task.ts';
import { task as codebaseSummary } from './codebase-summary/task.ts';
import { task as dataFlow } from './data-flow/task.ts';
import { task as bossRootCause } from './boss-root-cause/task.ts';
import { task as bossFixPlan } from './boss-fix-plan/task.ts';
import { task as bossRegressionTest } from './boss-regression-test/task.ts';

const here = dirname(fileURLToPath(import.meta.url));
const SHARED = readFileSync(join(here, 'shared-rules.md'), 'utf8');

export interface LoadedTask extends TaskModule {
  system: string;
  promptVersion: string;
}

function load(t: TaskModule): LoadedTask {
  const system = `${readFileSync(join(here, t.id, 'system.md'), 'utf8').trim()}\n\n${SHARED.trim()}\n`;
  const hash = createHash('sha256').update(system).digest('hex').slice(0, 8);
  return { ...t, system, promptVersion: `${t.id}@${t.version}-${hash}` };
}

export const TASKS: Record<GradingTask, LoadedTask> = Object.fromEntries(
  [explainFunction, explainFile, codebaseSummary, dataFlow, bossRootCause, bossFixPlan, bossRegressionTest].map((t) => [t.id, load(t)]),
) as Record<GradingTask, LoadedTask>;
