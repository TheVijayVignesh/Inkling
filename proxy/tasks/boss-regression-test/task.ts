// Boss regression test: the issue and the functions under test with their constants (graderContext.regressionTest).
import type { TaskModule } from '../types.ts';
import { codeBlocks, issueOf, repoOf } from '../common.ts';
import { referencedConstants, spanRange } from '../../context.ts';

export const task: TaskModule = {
  id: 'boss-regression-test',
  version: 1,
  build(s) {
    const i = issueOf(s);
    const repo = repoOf(s, i.repoId);
    const spans = [...i.goldFunctions, ...(i.graderContext?.regressionTest ?? [])];
    const consts = spans.flatMap((p) => referencedConstants(repo, p.file, spanRange(repo, p)));
    return { rubric: i.regressionRubric, blocks: [{ tag: 'issue', text: i.text }, ...codeBlocks(repo, [...spans, ...consts])] };
  },
};
