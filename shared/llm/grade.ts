// One grade: pick the task for the target, build its minimal context, route the call, check the reply, apply the
// low-confidence and re-grade rules, cache. Pure portable orchestration shared by Node proxy and browser BYOK.
import type { GradeRequest, GradingTask, LlmGrading, WrittenObjective } from '../../src/lib/grading/llm/types.ts';
import type { Issue, Question } from '../../src/lib/types.ts';
import type { TaskModule } from '../../proxy/tasks/types.ts';
import { BadRequest, type ContentSource } from './content.ts';
import { renderBlocks, rubricText } from './context.ts';
import { evaluate, replySchema, RULES, wordCount } from './evaluate.ts';
import { sha256Hex } from './hash.ts';
import type { RouterCore } from './router.ts';
import type { JsonStore } from './usage.ts';

export interface LoadedTask extends TaskModule {
  system: string;
  promptVersion: string;
}

export const BOSS_TASK: Record<WrittenObjective, GradingTask> = {
  rootCause: 'boss-root-cause',
  fix: 'boss-fix-plan',
  regressionTest: 'boss-regression-test',
};

/** A re-grade "conflicts significantly" with the first grade when the scores differ by this much or more. */
export const CONFLICT = 0.25;

export { BadRequest };

const MAX_CACHE_ENTRIES = 2000;

export class CacheCore {
  private data: Record<string, LlmGrading> = {};
  private store: JsonStore<Record<string, LlmGrading>> | null;

  constructor(store: JsonStore<Record<string, LlmGrading>> | null = null) {
    this.store = store;
    if (store) {
      try {
        this.data = store.load() ?? {};
      } catch {
        this.data = {};
      }
    }
  }

  get(k: string) {
    return this.data[k];
  }

  set(k: string, v: LlmGrading) {
    delete this.data[k];
    this.data[k] = v;
    const keys = Object.keys(this.data);
    while (keys.length > MAX_CACHE_ENTRIES) delete this.data[keys.shift()!];
    if (!this.store) return;
    try {
      this.store.save(this.data);
    } catch {
      // Ignore storage quota errors.
    }
  }
}

export const normalizeAnswer = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();

export function resolveTarget(content: ContentSource, req: GradeRequest): { task: GradingTask; question?: Question; issue?: Issue; id: string } {
  const pack = content.pack(req.lang);
  const t = req.target;
  if (t?.kind === 'question') {
    const q = pack.questions.find((x) => x.id === t.id);
    if (!q || q.type !== 'free_text' || !q.task) throw new BadRequest(`no free-text question ${String(t.id)}`);
    return { task: q.task, question: q, id: `q:${q.id}` };
  }
  if (t?.kind === 'boss') {
    const issue = pack.issues.find((x) => x.id === t.issueId);
    const task = BOSS_TASK[t.objective];
    if (!issue || !task) throw new BadRequest(`no boss objective ${String(t.issueId)}/${String(t.objective)}`);
    return { task, issue, id: `boss:${issue.id}:${t.objective}` };
  }
  throw new BadRequest('target must be a question or a boss objective');
}

export interface Grader {
  grade(req: GradeRequest): Promise<LlmGrading>;
}

export function createGraderCore(
  content: ContentSource,
  router: RouterCore,
  cache: CacheCore,
  tasks: Record<GradingTask, LoadedTask>,
): Grader {
  return {
    async grade(req) {
      if (typeof req?.answer !== 'string') throw new BadRequest('answer must be a string');
      if (req.answer.length > RULES.maxAnswerChars) throw new BadRequest(`answer longer than ${RULES.maxAnswerChars} characters`);
      const target = resolveTarget(content, req);
      const task = tasks[target.task];
      const built = task.build({ content, lang: req.lang, question: target.question, issue: target.issue });
      const base = { task: target.task, promptVersion: task.promptVersion };

      // Trivial-answer check: no call.
      if (wordCount(req.answer) < RULES.minWords) {
        return {
          ...base,
          status: 'final',
          score: 0,
          trivial: true,
          items: built.rubric.map((r) => ({ id: r.id, level: 'missing', covered: false, evidence: [] })),
          errors: [],
          notes: 'Write a bit more: explain your reasoning in a few sentences.',
          flags: [],
        };
      }

      const key = sha256Hex(
        [target.task, task.promptVersion, target.id, sha256Hex(JSON.stringify([built.rubric, built.blocks])), normalizeAnswer(req.answer)].join('\u0000'),
      );
      if (!req.regrade) {
        const hit = cache.get(key);
        if (hit) return { ...hit, cached: true };
      }

      const answer = req.answer;
      const { text } = renderBlocks([
        ...built.blocks,
        { tag: 'rubric', text: rubricText(built.rubric) },
        { tag: 'learner_answer', text: answer },
      ]);
      const messages = [
        { role: 'system' as const, content: task.system },
        { role: 'user' as const, content: `Grade the learner's answer against the rubric. Data blocks follow.\n\n${text}` },
      ];
      const routed = await router.route({
        task: target.task,
        messages,
        schema: replySchema(built.rubric),
        accept: (json) => evaluate(json, built.rubric, answer),
        exclude: req.regrade?.provider ? [req.regrade.provider] : undefined,
      });

      if (!routed.ok) {
        const why = routed.attempts.map((a) => `${router.name(a.provider)}: ${a.detail ?? a.outcome}`).join('; ') || 'no providers configured';
        return {
          ...base,
          status: 'pending',
          score: 0,
          items: [],
          errors: [],
          notes: '',
          flags: [],
          reason: req.regrade ? `No other provider could re-grade it right now (${why}).` : `No grading provider is available right now (${why}).`,
        };
      }

      const ev = routed.value;
      let result: LlmGrading = {
        ...base,
        status: ev.flags.length ? 'held' : 'final',
        score: ev.score,
        items: ev.items,
        errors: ev.errors,
        notes: ev.notes,
        flags: ev.flags,
        provider: routed.provider,
        model: routed.model,
      };
      if (req.regrade) {
        const previous = { score: req.regrade.score, provider: req.regrade.provider, flags: req.regrade.flags ?? [] };
        const agrees = result.status === 'final' && Math.abs(result.score - req.regrade.score) < CONFLICT;
        result = agrees
          ? { ...result, previous }
          : {
              ...result,
              status: 'unresolved',
              previous,
              reason:
                result.status !== 'final'
                  ? 'The re-grade was also uncertain, so no score is given.'
                  : 'The two graders disagreed too much, so no score is given.',
            };
      }
      if (result.status !== 'unresolved') cache.set(key, result);
      return result;
    },
  };
}
