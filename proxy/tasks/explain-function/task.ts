// Explain a function (Stage 1–2): the function only, either the question's own code block or the codeRef span.
import type { TaskModule } from '../types.ts';
import { codeBlocks, fencedCode, need, questionBlock, questionOf, repoOf } from '../common.ts';
import { renderCode } from '../../context.ts';

export const task: TaskModule = {
  id: 'explain-function',
  version: 1,
  build(s) {
    const q = questionOf(s);
    const own = fencedCode(q.prompt);
    const code = own !== undefined
      ? [{ tag: 'code' as const, attrs: { file: 'question' }, text: renderCode(own) }]
      : codeBlocks(repoOf(s, need(q.codeRef, 'codeRef').repoId), [{ file: q.codeRef!.file, range: q.codeRef!.range }]);
    return { rubric: need(q.rubric, 'rubric'), blocks: [questionBlock(q), ...code] };
  },
};
