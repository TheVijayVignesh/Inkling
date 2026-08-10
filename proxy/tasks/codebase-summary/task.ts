// Codebase summary (Stage 3): every file when the repo is small; otherwise an outline (files, imports, exported
// signatures) plus the bodies named in graderContext, within a character budget.
import type { TaskModule } from '../types.ts';
import type { Block } from '../../context.ts';
import { codeBlocks, need, questionBlock, questionOf, repoOf } from '../common.ts';
import type { Repo } from '../../../src/lib/types.ts';

/** Above this many characters of source, the summary grader gets an outline instead of every file. */
export const FULL_SOURCE_BUDGET = 16_000;

function outline(repo: Repo): string {
  return Object.keys(repo.files)
    .sort()
    .map((f) => {
      const fs = repo.symbolIndex.files[f];
      const src = repo.files[f].split('\n');
      const imports = (fs?.imports ?? []).map((i) => `  imports ${i.names.join(', ') || '(side effects)'} from ${i.resolvedFile ?? i.source}`);
      const exported = (fs?.symbols ?? []).filter((x) => x.exported).map((x) => `  exports ${x.kind} ${x.name}: ${src[x.range[0] - 1]?.trim()}`);
      return [f, ...imports, ...exported].join('\n');
    })
    .join('\n');
}

export const task: TaskModule = {
  id: 'codebase-summary',
  version: 1,
  build(s) {
    const q = questionOf(s);
    const repo = repoOf(s, need(q.codeRef, 'codeRef').repoId);
    const size = Object.values(repo.files).reduce((t, x) => t + x.length, 0);
    const files = Object.keys(repo.files).sort();
    const blocks: Block[] =
      size <= FULL_SOURCE_BUDGET
        ? codeBlocks(repo, files.map((file) => ({ file })))
        : [{ tag: 'outline', text: outline(repo) }, ...codeBlocks(repo, q.graderContext ?? [])];
    return { rubric: need(q.rubric ?? repo.summaryRubric, 'rubric'), blocks: [questionBlock(q), ...blocks] };
  },
};
