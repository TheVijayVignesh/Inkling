// Boss root cause: the issue, the gold location ± 3 lines with the constants it uses, and the data it reads
// (graderContext.rootCause).
import type { TaskModule } from '../types.ts';
import { codeBlocks, issueOf, repoOf } from '../common.ts';
import { referencedConstants, spanRange } from '../../context.ts';

export const task: TaskModule = {
  id: 'boss-root-cause',
  version: 1,
  build(s) {
    const i = issueOf(s);
    const repo = repoOf(s, i.repoId);
    const gold = [...i.goldRanges.map((g) => ({ file: g.file, range: g.range })), ...i.goldFunctions];
    const consts = gold.flatMap((g) => referencedConstants(repo, g.file, spanRange(repo, g)));
    return {
      rubric: i.rootCauseRubric,
      blocks: [{ tag: 'issue', text: i.text }, ...codeBlocks(repo, [...gold, ...consts], 3), ...codeBlocks(repo, i.graderContext?.rootCause ?? [])],
    };
  },
};
