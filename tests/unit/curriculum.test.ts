// The real JavaScript curriculum as the app serves it (public/content/js, published from content/js by
// scripts/publish-content.mjs): it validates, every reference resolves in the app's own symbol index, and the
// progress engine opens the stages in order as it is mastered. Engine mechanics are tested on tests/fixtures.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
import { computeProgress, stageOverview, type AttemptInput } from '../../src/lib/progress/engine';
import { gradeAnswer } from '../../src/lib/grading/graders';
import { BOSS_ART } from '../../src/lib/boss/art';
import type { ContentPack, Question, Repo } from '../../src/lib/types';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const pack = validatePack(read('public/content/js/pack.json')) as ContentPack;
const repos = Object.fromEntries(pack.repoIds.map((id) => [id, validateRepo(read(`public/content/js/repos/${id}.json`), id) as Repo]));
const T0 = Date.UTC(2026, 9, 1, 9);
const att = (q: Question, i: number): AttemptInput => ({ id: i + 1, questionId: q.id, score: 1, hintsUsed: 0, ts: T0 + i * 60_000 });

describe('published JavaScript curriculum', () => {
  it('matches the audited staging pack and has the agreed shape', () => {
    expect(read('content/js/pack.json')).toEqual(read('public/content/js/pack.json'));
    expect([pack.concepts.length, pack.lessons.length, pack.issues.length, pack.repoIds.length]).toEqual([27, 27, 3, 13]);
    const byStage = [1, 2, 3].map((s) => pack.questions.filter((q) => q.stage === s).length);
    expect(byStage).toEqual([108, 25, 30]);
    // No fixture-era ids are left anywhere (the legacy reset relies on the js- prefix).
    expect(pack.questions.every((q) => q.id.startsWith('js-'))).toBe(true);
    expect(pack.issues.every((i) => i.id.startsWith('js-'))).toBe(true);
  });

  it('every locate, trace and boss reference resolves in the app’s symbol index', () => {
    const sym = (repo: string, file: string, name: string) => repos[repo].symbolIndex.files[file]?.symbols.some((s) => s.name === name);
    for (const q of pack.questions.filter((x) => x.codeRef)) {
      const repo = q.codeRef!.repoId;
      expect(repos[repo].files[q.codeRef!.file], q.id).toBeTypeOf('string');
      const k = q.answerKey as never as { file: string; name?: string; steps?: { file: string; name?: string }[] };
      if (q.type === 'click_function') expect(sym(repo, k.file, k.name!), q.id).toBe(true);
      if (q.type === 'ordered_trace') for (const s of k.steps!) expect(!s.name || sym(repo, s.file, s.name), `${q.id} ${s.name}`).toBe(true);
    }
    for (const i of pack.issues) {
      for (const g of [...i.goldFunctions, ...i.goldTrace.filter((s) => s.name)]) expect(sym(i.repoId, g.file, g.name!), `${i.id} ${g.name}`).toBe(true);
      expect(BOSS_ART[i.art!], `${i.id} art`).toBeDefined();
    }
  });

  it('each deterministic key grades its own answer as correct', () => {
    for (const q of pack.questions) {
      const k = q.answerKey as never as Record<string, unknown>;
      const answer = (
        {
          mcq: () => k.correct,
          multi_select: () => k.correct,
          short_answer: () => (k.accept as string[])[0],
          fill_blank: () => (k.blanks as string[][]).map((b) => b[0]),
          spot_error: () => (k.lines as number[])[0],
          click_line: () => ({ file: k.file, line: (k.range as number[])[0] }),
          click_function: () => ({ file: k.file, name: k.name }),
          ordered_trace: () => k.steps,
        } as Record<string, () => unknown>
      )[q.type];
      if (!answer) continue; // predict_output (graded against the real run) and free_text (rubric)
      const g = gradeAnswer(q as never, answer() as never, { repo: q.codeRef ? repos[q.codeRef.repoId] : undefined });
      expect(g.score, q.id).toBe(1);
    }
  });

  it('opens the stages in order as each one is mastered, and the bosses after Stage 3', () => {
    const atts: AttemptInput[] = [];
    const upTo = (stage: number) => pack.questions.filter((q) => q.stage <= stage && q.type !== 'free_text').forEach((q) => atts.push(att(q, atts.length)));
    const unlocked = () => computeProgress(pack, atts, [], T0 + 86_400_000).stages.map((s) => s.unlocked);
    expect(unlocked()).toEqual([true, false, false, false]);
    upTo(1);
    expect(unlocked()).toEqual([true, true, false, false]);
    upTo(2);
    expect(unlocked()).toEqual([true, true, true, false]);
    upTo(3);
    expect(unlocked()).toEqual([true, true, true, true]);
    const s = computeProgress(pack, atts, [], T0 + 86_400_000);
    expect(s.xp.total).toBeGreaterThan(0);
    expect(Object.values(s.concepts).every((c) => c.mastered)).toBe(true);
  });

  it('stage overviews list the lessons, the per-repo exercises and the bosses’ stage', () => {
    const s = computeProgress(pack, [], [], T0);
    expect(stageOverview(pack, s, 1).lessons).toHaveLength(27);
    expect(stageOverview(pack, s, 2).exercises.map((e) => e.repoId)).toEqual(['js-s2-agenda', 'js-s2-ingest', 'js-s2-orchard', 'js-s2-sessions', 'js-s2-tasks']);
    expect(stageOverview(pack, s, 2).view).toBe('readonly');
    expect(stageOverview(pack, s, 3).exercises.map((e) => [e.repoId, e.questions.length])).toEqual([
      ['js-s3-dispatch', 6],
      ['js-s3-monthly', 6],
      ['js-s3-packets', 6],
      ['js-s3-shift', 6],
      ['js-s3-workshop', 6],
    ]);
  });
});
