// The react pack of the engine tests' fixture content (tests/fixtures/content/react, written by scripts/build-react-fixtures.mjs from
// the real content tools): it validates like any pack, routes to its track (unlisted), grades predict_output against a run like JS,
// keeps the extra files a step example imports, and its Stage 2 repo has a JSX symbol index The Study can pick answers from.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
import { gradeAnswer } from '../../src/lib/grading/graders';
import { computeProgress, type AttemptInput } from '../../src/lib/progress/engine';
import { enclosingSymbols } from '../../src/lib/ide/symbols';
import { hasRuntime, isListed, isReact, type ContentPack, type Repo } from '../../src/lib/types';
import { trackOf } from '../../src/lib/track.svelte';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const react = validatePack(read('tests/fixtures/content/react/pack.json')) as ContentPack;
const tally = validateRepo(read('tests/fixtures/content/react/repos/react-s2-tally.json'), 'react-s2-tally') as Repo;

describe('react fixture pack', () => {
  it('validates, belongs to the react track, which has no downloadable runtime and is not listed yet', () => {
    expect(react.language).toBe('react');
    expect(isReact('react') && !hasRuntime('react') && !isListed('react')).toBe(true);
    for (const id of [...react.questions.map((q) => q.id), ...react.lessons.map((l) => l.id), ...react.concepts.map((x) => x.id), ...react.repoIds]) expect(trackOf(id), id).toBe('react');
    expect(react.chapters?.[0].needs).toEqual({ language: 'js', upTo: 0 });
  });

  it('predict questions have no key (graded against the browser’s run); the other keys grade their own answers', () => {
    const predict = react.questions.find((q) => q.id === 'react-s1-fx-state-a')!;
    expect([predict.answerKey, predict.expectedOutput]).toEqual([null, undefined]);
    expect(predict.prompt).toMatch(/```jsx\n/);
    expect(gradeAnswer(predict, 'render 0\neffect 0', { actualOutput: 'render 0\neffect 0' }).score).toBe(1);
    const blank = react.questions.find((q) => q.id === 'react-s1-fx-render-b')!;
    expect(gradeAnswer(blank, ['key']).score).toBe(1);
    const spot = react.questions.find((q) => q.id === 'react-s1-fx-render-c')!;
    expect(gradeAnswer(spot, 3).score).toBe(1);
  });

  it('a step example that imports another component keeps that file for the lesson preview', () => {
    const steps = react.lessons.find((l) => l.conceptId === 'react-fx-state')!.steps!;
    expect(steps.find((s) => s.kind === 'explain')).toMatchObject({ files: { 'Row.jsx': expect.stringContaining('function Row') } });
  });

  it('the Stage 2 repo indexes JSX components and resolves extensionless imports; its answers can be picked in The Study', () => {
    expect(tally.symbolIndex.files['src/Tally.jsx'].symbols.map((s) => `${s.kind}:${s.parent ?? ''}.${s.name}`)).toEqual(expect.arrayContaining(['function:.Tally', 'function:Tally.add']));
    expect(tally.symbolIndex.files['src/main.jsx'].imports.find((i) => i.source === './Tally')?.resolvedFile).toBe('src/Tally.jsx');
    expect(tally.symbolIndex.files['src/main.jsx'].refs.some((r) => r.name === 'Tally')).toBe(true);
    expect(enclosingSymbols(tally, 'src/total.js', 2).at(-1)?.name).toBe('total');
    const click = react.questions.find((q) => q.id === 'react-s2-tally-q2')!;
    expect(gradeAnswer(click, { file: 'src/total.js', name: 'total' } as never, { repo: tally }).score).toBe(1);
  });

  it('the progress engine masters the fixture track from its attempts (the same path as any pack)', () => {
    const atts: AttemptInput[] = react.questions.filter((q) => q.stage === 1).map((q, i) => ({ id: i + 1, questionId: q.id, score: 1, hintsUsed: 0, ts: Date.UTC(2026, 10, 1, 9) + i * 60_000 }));
    const p = computeProgress(react, atts, [], Date.UTC(2026, 10, 2));
    expect(Object.values(p.concepts).every((x) => x.mastered)).toBe(true);
  });
});
