// Small helpers the task builders share. Each task still decides its own context.
import type { Block } from '../context.ts';
import { excerpts, renderExcerpt } from '../context.ts';
import type { CodeSpan, Issue, Question, Repo } from '../../src/lib/types.ts';
import type { TaskSubject } from './types.ts';

export const need = <T>(v: T | undefined | null, what: string): T => {
  if (v === undefined || v === null) throw new Error(`grading context: ${what} missing`);
  return v;
};

export const questionOf = (s: TaskSubject): Question => need(s.question, 'question');
export const issueOf = (s: TaskSubject): Issue => need(s.issue, 'issue');
export const repoOf = (s: TaskSubject, id: string): Repo => s.content.repo(s.lang, id);

/** The question as the learner saw it, without any fenced code (code goes in its own block). */
export const questionBlock = (q: Question): Block => ({ tag: 'question', text: q.prompt.replace(/```[a-z]*\n[\s\S]*?```/g, '').trim() });

export const codeBlocks = (repo: Repo, spans: CodeSpan[], pad = 0): Block[] =>
  excerpts(repo, spans, pad).map((e) => ({
    tag: 'code',
    attrs: { file: e.file, lines: e.ranges.map(([a, b]) => `${a}-${b}`).join(',') },
    text: renderExcerpt(repo, e),
  }));

export const fencedCode = (prompt: string) => /```[a-z]*\n([\s\S]*?)```/.exec(prompt)?.[1];
