// Explain a data flow (Stage 3): only the functions on the path (graderContext), with the constants they use.
import type { TaskModule } from '../types.ts';
import { codeBlocks, need, questionBlock, questionOf, repoOf } from '../common.ts';
import { referencedConstants, spanRange } from '../../context.ts';

export const task: TaskModule = {
  id: 'data-flow',
  version: 1,
  build(s) {
    const q = questionOf(s);
    const repo = repoOf(s, need(q.codeRef, 'codeRef').repoId);
    const path = need(q.graderContext, 'graderContext');
    const consts = path.flatMap((p) => referencedConstants(repo, p.file, spanRange(repo, p)));
    return { rubric: need(q.rubric, 'rubric'), blocks: [questionBlock(q), ...codeBlocks(repo, [...path, ...consts])] };
  },
};
