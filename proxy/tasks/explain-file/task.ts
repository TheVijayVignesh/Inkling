// Explain this file (Stage 2): the file in full, then the definitions it imports (with the constants they use).
import type { TaskModule } from '../types.ts';
import { codeBlocks, need, questionBlock, questionOf, repoOf } from '../common.ts';
import { importedDefinitions } from '../../context.ts';

export const task: TaskModule = {
  id: 'explain-file',
  version: 1,
  build(s) {
    const q = questionOf(s);
    const ref = need(q.codeRef, 'codeRef');
    const repo = repoOf(s, ref.repoId);
    const main = codeBlocks(repo, [{ file: ref.file }]).map((b) => ({ ...b, attrs: { ...b.attrs, role: 'subject' } }));
    const imported = importedDefinitions(repo, ref.file).filter((x) => x.file !== ref.file);
    const extra = codeBlocks(repo, [...imported, ...(q.graderContext ?? [])]).map((b) => ({ ...b, attrs: { ...b.attrs, role: 'imported' } }));
    return { rubric: need(q.rubric, 'rubric'), blocks: [questionBlock(q), ...main, ...extra] };
  },
};
