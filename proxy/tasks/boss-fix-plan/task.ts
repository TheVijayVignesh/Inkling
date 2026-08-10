// Boss fix plan: the issue, the faulty function(s), and the reference fix as ground truth.
import type { TaskModule } from '../types.ts';
import { codeBlocks, issueOf, repoOf } from '../common.ts';

export const task: TaskModule = {
  id: 'boss-fix-plan',
  version: 1,
  build(s) {
    const i = issueOf(s);
    const repo = repoOf(s, i.repoId);
    return {
      rubric: i.fixRubric,
      blocks: [
        { tag: 'issue', text: i.text },
        ...codeBlocks(repo, [...i.goldFunctions, ...(i.graderContext?.fix ?? [])]),
        { tag: 'reference_fix', text: i.referenceDiff },
      ],
    };
  },
};
