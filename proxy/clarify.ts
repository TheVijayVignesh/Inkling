// Clarifications: free-form questions to an AI tutor about one question or one boss objective, which must never give
// the answer away and only answers questions about that question's topic (off-topic requests are refused, free). Each request is (1) refused outright if it asks for the answer or to confirm a guess, (2) drafted by the
// tutor (classifying how much help it gives), (3) checked in code for answer material (target lines, line text,
// answer names, accepted answers), (4) judged by a separate leak check against everything already told. The cost is
// set from the draft's level (raised if the judge says it narrows the search) plus escalation for repeated paid help,
// and is shown before the text is released. Refusals, leaks and outages never cost anything.
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CodeSpan, ContentPack, Issue, Language, Question, Repo } from '../src/lib/types.ts';
import type { BossObjective, Clarification, ClarifyLevel, ClarifyRequest, ClarifyResponse } from '../src/lib/grading/llm/types.ts';
import type { Content } from './content.ts';
import { renderBlocks, renderCode, type Block } from './context.ts';
import { codeBlocks, fencedCode } from './tasks/common.ts';
import { BadRequest } from './grade.ts';
import type { Router } from './router.ts';

export const CLARIFY = {
  /** Hint units per level: concept free, explain ¼, guide ½, specific 1 hint. */
  units: [0, 0.25, 0.5, 1] as const,
  /** Each earlier paid clarification on the same target adds this much to a paid one, up to `escalationMax`. */
  escalationStep: 0.25,
  escalationMax: 0.5,
  /** Delivered clarifications allowed per question or per boss objective. */
  maxPerTarget: 6,
  maxQuestionChars: 600,
  maxResponseChars: 900,
  offerTtlMs: 15 * 60_000,
};

const here = dirname(fileURLToPath(import.meta.url));
const prompt = (task: string) => readFileSync(join(here, 'tasks', task, 'system.md'), 'utf8').trim();
const CLARIFY_SYSTEM = prompt('clarify');
const LEAK_SYSTEM = prompt('clarify-leak-check');
export const CLARIFY_VERSION = `clarify@1-${createHash('sha256').update(CLARIFY_SYSTEM + LEAK_SYSTEM).digest('hex').slice(0, 8)}`;

/** Requests for the answer, its location or the output, or to confirm a guess: refused without a call (no charge). */
const SEEKING = [
  /\b(what|which)(?:'s| is| are| was)? (?:the )?(?:correct |right |real )?(answer|solution|option|choice|output|bug|culprit|root cause)\b/i,
  /\b(?:which|what) (line|lines|file|function|option|choice)\b.{0,40}\b(answer|bug|wrong|broken|cause|causes|caused|correct|right|faulty|fix)/i,
  /\b(?:tell|give|show|reveal) me (?:the |a )?(answer|solution|fix|output|bug|line|location)\b/i,
  /\b(?:is|was|are) (?:it|the (?:answer|bug|problem|cause|output|issue)) (?:in |on |at |line |option |choice |caused by )?(?:line\b|option\b|choice\b|[a-d]\b|src\/|\S+\.(?:js|ts|svelte|sql|c|h|cc|cpp|hpp|py|rs)\b|\d)/i,
  /\b(?:am i|is my (?:answer|guess|trace|pin)|is (?:this|that)(?: answer| guess)?) (?:right|correct|wrong)\b/i,
  /\bwhere(?:'s| is) the (bug|problem|mistake|error|issue)\b/i,
  /\b(just|simply) (?:tell|give|show)\b/i,
  /\b(?:what|how) (?:do i|should i|to) (?:fix|answer|solve)\b/i,
];
export const looksAnswerSeeking = (q: string) => SEEKING.some((r) => r.test(q));

/** What must not be revealed, in forms the code can check for. */
export interface Protected {
  /** For the prompts. */
  text: string;
  lineNumbers: Set<number>;
  lineTexts: string[];
  /** Identifiers or file names that only the answer would mention. */
  names: string[];
  /** Answer strings (correct option text, accepted short answers, fixed code lines). */
  phrases: string[];
  /** Steps of an ordered answer (trace): naming most of them in order would give it away. */
  steps: string[];
  /** The same, for other questions on the same lesson or repo. */
  siblingSteps: string[][];
}

const norm = (s: string) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasWord = (text: string, w: string) => new RegExp(`(^|[^A-Za-z0-9_$])${escape(w)}($|[^A-Za-z0-9_$])`, 'i').test(text);

/** Why a draft would leak (code-side check), or null. Things the learner already named themselves don't count. */
export function leakCheck(response: string, p: Protected, learnerQuestion: string): string | null {
  for (const m of response.matchAll(/\b(?:lines?|L)\s*(\d+)(?:\s*(?:-|–|to|and|through)\s*(\d+))?/gi)) {
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let n = a; n <= b && n - a < 50; n++) if (p.lineNumbers.has(n)) return 'names a target line';
  }
  const r = norm(response);
  for (const t of p.lineTexts) if (norm(t).length >= 10 && r.includes(norm(t)) && !norm(learnerQuestion).includes(norm(t))) return 'quotes the target code';
  for (const n of p.names) if (hasWord(response, n) && !hasWord(learnerQuestion, n)) return 'names part of the answer';
  for (const ph of p.phrases) {
    const x = norm(ph);
    if (x.length < 2) continue;
    const found = /^[\w$.-]+$/.test(x) ? hasWord(response, ph.trim()) : r.includes(x);
    if (found && !norm(learnerQuestion).includes(x)) return 'contains the answer';
  }
  for (const steps of [p.steps, ...p.siblingSteps]) {
    if (steps.length < 3) continue;
    const named = new Set(steps.filter((s) => hasWord(response, s)));
    if (named.size >= Math.max(3, Math.ceil(steps.length / 2))) return 'lays out the answer path';
  }
  return null;
}

const empty = (): Protected => ({ text: '', lineNumbers: new Set(), lineTexts: [], names: [], phrases: [], steps: [], siblingSteps: [] });
const fileLines = (repo: Repo, file: string) => (repo.files[file] ?? '').replace(/\n$/, '').split('\n');
const base = (f: string) => f.split('/').pop() ?? f;

/** Up to 3 symbols the learner names in their question (so the tutor can explain what they asked about). */
function namedSymbols(repo: Repo, q: string): CodeSpan[] {
  const out: CodeSpan[] = [];
  for (const [file, fs] of Object.entries(repo.symbolIndex.files))
    for (const s of fs.symbols)
      if (s.kind !== 'variable' && s.name.length > 2 && hasWord(q, s.name) && !out.some((o) => o.name === s.name)) out.push({ file, name: s.name });
  return out.slice(0, 3);
}

function questionContext(content: Content, lang: Language, pack: ContentPack, q: Question, learnerQ: string): { blocks: Block[]; prot: Protected } {
  const blocks: Block[] = [];
  const concepts = q.conceptIds.map((c) => pack.concepts.find((x) => x.id === c)?.title ?? c);
  const lesson = pack.lessons.find((l) => l.questionIds.includes(q.id));
  blocks.push({ tag: 'concept', text: `Concept: ${concepts.join(', ')}.${lesson ? ` Lesson idea: ${lesson.mentalModel}` : ''}` });
  const choices = q.choices?.length ? `\nOptions:\n${q.choices.map((c, i) => `${String.fromCharCode(65 + i)}. ${c}`).join('\n')}` : '';
  blocks.push({ tag: 'question', text: `${q.prompt.replace(/```[a-z]*\n[\s\S]*?```/g, '').trim()}${choices}` });

  const own = fencedCode(q.prompt);
  const code = own ?? (!q.codeRef && lesson ? lesson.snippet : undefined);
  if (code !== undefined) blocks.push({ tag: 'code', attrs: { file: own ? 'question' : 'lesson snippet' }, text: renderCode(code) });
  if (q.codeRef) {
    const repo = content.repo(lang, q.codeRef.repoId);
    blocks.push({ tag: 'outline', text: `Repo ${repo.id} (${lang}), files: ${Object.keys(repo.files).sort().join(', ')}` });
    blocks.push(...codeBlocks(repo, [{ file: q.codeRef.file }]));
    blocks.push(...codeBlocks(repo, namedSymbols(repo, learnerQ).filter((s) => s.file !== q.codeRef!.file)));
  }

  const prot = answerProtection(content, lang, pack, q);
  // Other questions in the same lesson and repo are secrets too: a clarification here must not answer them.
  const siblings = siblingQuestions(pack, q);
  if (siblings.length) {
    const sp = siblings.map((x) => ({ q: x, p: answerProtection(content, lang, pack, x) }));
    prot.text += `\n\nAlso secret: the answers to other questions on the same lesson or code. Don't reveal these either:\n${sp
      .map(({ q: x, p: xp }) => `- "${briefPrompt(x)}": ${xp.text}`)
      .join('\n')}`;
    // Line numbers and names are per file and per question, so only answer strings, code lines and paths carry over.
    for (const { p: xp } of sp) {
      prot.phrases.push(...xp.phrases);
      prot.lineTexts.push(...xp.lineTexts);
      if (xp.steps.length >= 3) prot.siblingSteps.push(xp.steps);
    }
  }
  return { blocks, prot };
}

/** Other questions sharing the lesson or the repo (at most 20, nearest first: same lesson, then same repo). */
export function siblingQuestions(pack: ContentPack, q: Question): Question[] {
  const lesson = pack.lessons.find((l) => l.questionIds.includes(q.id));
  const sameLesson = lesson ? lesson.questionIds.filter((id) => id !== q.id) : [];
  const sameRepo = q.codeRef ? pack.questions.filter((x) => x.id !== q.id && x.codeRef?.repoId === q.codeRef!.repoId).map((x) => x.id) : [];
  return [...new Set([...sameLesson, ...sameRepo])]
    .map((id) => pack.questions.find((x) => x.id === id))
    .filter((x): x is Question => !!x)
    .slice(0, 20);
}

const briefPrompt = (q: Question) => {
  const t = q.prompt.replace(/```[a-z]*\n[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim();
  return t.length > 120 ? `${t.slice(0, 117)}…` : t;
};

/** A question's answer as something to protect: words for the prompts, plus forms the code can check. */
function answerProtection(content: Content, lang: Language, pack: ContentPack, q: Question): Protected {
  const lesson = pack.lessons.find((l) => l.questionIds.includes(q.id));
  const own = fencedCode(q.prompt);
  const code = own ?? (!q.codeRef && lesson ? lesson.snippet : undefined);
  const repo: Repo | null = q.codeRef ? content.repo(lang, q.codeRef.repoId) : null;
  const p = empty();
  const k = q.answerKey as Record<string, unknown> | null;
  const codeLines = (code ?? '').replace(/\n$/, '').split('\n');
  switch (q.type) {
    case 'mcq': {
      const c = q.choices?.[(k as { correct: number }).correct] ?? '';
      p.text = `The correct option is ${String.fromCharCode(65 + (k as { correct: number }).correct)}: ${c}`;
      if (c.length >= 10) p.phrases.push(c);
      break;
    }
    case 'multi_select': {
      const cs = (k as { correct: number[] }).correct.map((i) => q.choices?.[i] ?? '');
      p.text = `The correct options are: ${cs.join(' | ')}`;
      p.phrases.push(...cs.filter((c) => c.length >= 10));
      break;
    }
    case 'short_answer': {
      const acc = (k as { accept: string[] }).accept;
      p.text = `Accepted answers: ${acc.join(' | ')}`;
      p.phrases.push(...acc.filter((a) => a.trim().length >= 3 || /\d{2,}/.test(a)));
      break;
    }
    case 'fill_blank': {
      const blanks = (k as { blanks: string[][] }).blanks;
      p.text = `The blanks are filled with: ${blanks.map((b) => b.join(' or ')).join('; ')}`;
      for (const b of blanks) p.phrases.push(...b.filter((a) => a.trim().length >= 3 || /\d{2,}/.test(a)));
      break;
    }
    case 'spot_error': {
      const lines = (k as { lines: number[] }).lines;
      p.text = `The faulty line(s): ${lines.map((n) => `${n}: ${codeLines[n - 1] ?? ''}`).join('; ')}`;
      for (const n of lines) {
        p.lineNumbers.add(n);
        if (codeLines[n - 1]) p.lineTexts.push(codeLines[n - 1]);
      }
      break;
    }
    case 'predict_output': {
      const out = (k as { stdout?: string } | null)?.stdout;
      p.text = 'The exact output the code prints. Do not state it, compute it, or walk through the values it prints.';
      if (typeof out === 'string' && out.trim().length >= 3) p.phrases.push(out.trim());
      break;
    }
    case 'click_line': {
      const { file, range } = k as { file: string; range: [number, number] };
      const ls = repo ? fileLines(repo, file) : [];
      p.text = `The target is ${file}, lines ${range[0]}–${range[1]}: ${ls.slice(range[0] - 1, range[1]).join(' / ')}`;
      for (let n = range[0]; n <= range[1]; n++) {
        p.lineNumbers.add(n);
        if (ls[n - 1]?.trim()) p.lineTexts.push(ls[n - 1]);
      }
      if (file !== q.codeRef?.file) p.names.push(base(file));
      break;
    }
    case 'click_function': {
      const { file, name } = k as { file: string; name: string };
      p.text = `The target function is ${name} in ${file}.`;
      p.names.push(name);
      break;
    }
    case 'ordered_trace': {
      const steps = (k as { steps: { file: string; name?: string }[] }).steps;
      p.text = `The trace, in order: ${steps.map((s) => (s.name ? `${s.name} (${s.file})` : s.file)).join(' → ')}`;
      p.steps.push(...steps.flatMap((s) => (s.name ? [s.name] : [])));
      break;
    }
    case 'free_text':
      p.text = `A full answer makes these points: ${(q.rubric ?? []).map((r) => r.point).join(' | ')}`;
      break;
  }
  return p;
}

const OBJECTIVE_TASK: Record<BossObjective, (i: Issue) => string> = {
  files: () => 'Locate the cause: pin the lines of code that cause the reported bug.',
  dataFlow: (i) => `Trace the data flow: ${i.tracePrompt}`,
  rootCause: () => 'Explain the root cause in writing: what the code does wrong and how that leads to the reported symptom.',
  fix: () => 'Plan the fix in writing: what to change, where, and what should stay as it is.',
  regressionTest: () => 'Describe a regression test in writing: inputs and expected results that fail now and pass after the fix.',
};
export const BOSS_OBJECTIVES = Object.keys(OBJECTIVE_TASK) as BossObjective[];

function bossContext(content: Content, lang: Language, issue: Issue, objective: BossObjective, learnerQ: string): { blocks: Block[]; prot: Protected } {
  const repo = content.repo(lang, issue.repoId);
  const blocks: Block[] = [
    { tag: 'issue', text: issue.text },
    { tag: 'question', text: `Boss fight objective. ${OBJECTIVE_TASK[objective](issue)}` },
    { tag: 'outline', text: `Files: ${Object.keys(repo.files).sort().join(', ')}` },
    ...codeBlocks(repo, namedSymbols(repo, learnerQ)),
  ];
  const p = empty();
  const ranges = issue.goldRanges.map((g) => {
    const ls = fileLines(repo, g.file);
    for (let n = g.range[0]; n <= g.range[1]; n++) {
      p.lineNumbers.add(n);
      if (ls[n - 1]?.trim()) p.lineTexts.push(ls[n - 1]);
    }
    return `${g.file} lines ${g.range[0]}–${g.range[1]}: ${ls.slice(g.range[0] - 1, g.range[1]).join(' / ')}`;
  });
  p.names.push(...issue.goldFunctions.map((f) => f.name), ...issue.goldFiles.map(base));
  p.phrases.push(...issue.referenceDiff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1).trim()).filter((l) => l.length >= 10));
  p.steps.push(...issue.goldTrace.flatMap((s) => (s.name ? [s.name] : [])));
  p.text = [
    `The bug is at ${ranges.join('; ')} (in ${issue.goldFunctions.map((f) => `${f.name}() in ${f.file}`).join(', ')}).`,
    `Root cause: ${issue.rootCauseRubric.map((r) => r.point).join('; ')}.`,
    `Fix: ${issue.fixRubric.map((r) => r.point).join('; ')}. Reference fix:\n${issue.referenceDiff}`,
    `Regression test: ${issue.regressionRubric.map((r) => r.point).join('; ')}.`,
    `Data-flow trace: ${issue.goldTrace.map((s) => (s.name ? `${s.name} (${s.file})` : s.file)).join(' → ')}.`,
  ].join('\n');
  return { blocks, prot: p };
}

const historyText = (h: Clarification[]) =>
  h.length ? h.map((c, i) => `${i + 1}. Learner: ${c.question}\n   Tutor: ${c.text}`).join('\n') : '(none)';

const CLARIFY_SCHEMA = {
  name: 'clarification',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['onTopic', 'answerSeeking', 'level', 'response', 'summary'],
    properties: {
      onTopic: { type: 'boolean' },
      answerSeeking: { type: 'boolean' },
      level: { type: 'integer', enum: [0, 1, 2, 3] },
      response: { type: 'string' },
      summary: { type: 'string' },
    },
  },
};
const LEAK_SCHEMA = {
  name: 'leak_check',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['onTopic', 'verdict', 'reason'],
    properties: { onTopic: { type: 'boolean' }, verdict: { type: 'string', enum: ['safe', 'narrows', 'reveals'] }, reason: { type: 'string' } },
  },
};

interface Draft {
  onTopic: boolean;
  answerSeeking: boolean;
  level: ClarifyLevel;
  response: string;
  summary: string;
}
function acceptDraft(json: unknown): Draft {
  const d = json as Record<string, unknown>;
  if (!d || typeof d !== 'object') throw new Error('invalid clarification: not an object');
  if (typeof d.onTopic !== 'boolean') throw new Error('invalid clarification: onTopic');
  if (typeof d.answerSeeking !== 'boolean') throw new Error('invalid clarification: answerSeeking');
  if (![0, 1, 2, 3].includes(d.level as number)) throw new Error('invalid clarification: level');
  if (typeof d.response !== 'string' || !d.response.trim()) throw new Error('invalid clarification: response');
  if (typeof d.summary !== 'string') throw new Error('invalid clarification: summary');
  return {
    onTopic: d.onTopic,
    answerSeeking: d.answerSeeking,
    level: d.level as ClarifyLevel,
    response: d.response.trim().slice(0, CLARIFY.maxResponseChars),
    summary: d.summary.trim().slice(0, 120),
  };
}
function acceptVerdict(json: unknown): { onTopic: boolean; verdict: 'safe' | 'narrows' | 'reveals'; reason: string } {
  const d = json as Record<string, unknown>;
  if (!d || typeof d.onTopic !== 'boolean' || !['safe', 'narrows', 'reveals'].includes(d.verdict as string) || typeof d.reason !== 'string')
    throw new Error('invalid leak check');
  return { onTopic: d.onTopic, verdict: d.verdict as 'safe' | 'narrows' | 'reveals', reason: d.reason };
}

/** Cost in hint units for a level, given how many paid clarifications this target already had. */
export const clarifyCost = (level: ClarifyLevel, paidBefore: number) =>
  level === 0 ? 0 : CLARIFY.units[level] + Math.min(CLARIFY.escalationMax, CLARIFY.escalationStep * paidBefore);

const REFUSE_SEEKING =
  "That asks for the answer (or to confirm a guess), which would spoil the challenge. Ask about a concept, or what a piece of code does, instead. Nothing was charged.";
const REFUSE_LEAK = 'A helpful reply to that would give part of the answer away. Try a more general question. Nothing was charged.';
const REFUSE_OFF_TOPIC = "That isn't about this question. Ask about its concept, its code, or the language features it uses. Nothing was charged.";

export class Clarifier {
  private log: Record<string, Clarification[]> = {};
  private offers = new Map<string, { key: string; item: Clarification; expires: number }>();
  private file: string | null;
  private content: Content;
  private router: Router;
  private now: () => number;

  constructor(content: Content, router: Router, file: string | null, now: () => number = Date.now) {
    this.content = content;
    this.router = router;
    this.file = file;
    this.now = now;
    if (file) {
      try {
        this.log = JSON.parse(readFileSync(file, 'utf8'));
      } catch {
        this.log = {};
      }
    }
  }

  history(key: string) {
    return this.log[key] ?? [];
  }

  private save() {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.log));
    renameSync(tmp, this.file);
  }

  private deliver(key: string, item: Clarification) {
    (this.log[key] ??= []).push(item);
    this.save();
  }

  async ask(req: ClarifyRequest): Promise<ClarifyResponse> {
    const learnerQ = typeof req?.question === 'string' ? req.question.trim() : '';
    if (!learnerQ) throw new BadRequest('question must be a non-empty string');
    if (learnerQ.length > CLARIFY.maxQuestionChars) throw new BadRequest(`question longer than ${CLARIFY.maxQuestionChars} characters`);
    const pack = this.content.pack(req.lang);
    const t = req.target;
    let ctx: { blocks: Block[]; prot: Protected };
    let key: string;
    if (t?.kind === 'question') {
      const q = pack.questions.find((x) => x.id === t.id);
      if (!q) throw new BadRequest(`no question ${String(t.id)}`);
      ctx = questionContext(this.content, req.lang, pack, q, learnerQ);
      key = `${req.lang}:q:${q.id}`;
    } else if (t?.kind === 'boss') {
      const issue = pack.issues.find((x) => x.id === t.issueId);
      if (!issue) throw new BadRequest(`no boss ${String(t.issueId)}`);
      if (!BOSS_OBJECTIVES.includes(t.objective)) throw new BadRequest(`no boss objective ${String(t.objective)}`);
      // Each objective has its own history and costs; every one protects the whole bug.
      ctx = bossContext(this.content, req.lang, issue, t.objective, learnerQ);
      key = `${req.lang}:boss:${issue.id}:${t.objective}`;
    } else throw new BadRequest('target must be a question or a boss');

    const history = this.history(key);
    if (history.length >= CLARIFY.maxPerTarget)
      return { status: 'refused', reason: `You've had ${history.length} clarifications here already. Try answering, or take a predefined hint. Nothing was charged.` };
    if (looksAnswerSeeking(learnerQ)) return { status: 'refused', reason: REFUSE_SEEKING };

    const protectedBlock: Block = { tag: 'protected_answer', text: ctx.prot.text || '(see the question)' };
    const earlier: Block = { tag: 'earlier_clarifications', text: historyText(history) };
    const asked: Block = { tag: 'learner_question', text: learnerQ };
    const drafted = await this.router.route({
      task: 'clarify',
      messages: [
        { role: 'system', content: CLARIFY_SYSTEM },
        { role: 'user', content: `Help the learner without giving the answer away. Data blocks follow.\n\n${renderBlocks([...ctx.blocks, protectedBlock, earlier, asked]).text}` },
      ],
      schema: CLARIFY_SCHEMA,
      accept: acceptDraft,
    });
    if (!drafted.ok) return { status: 'unavailable', reason: 'No AI provider is available right now, so no clarification. Nothing was charged.' };
    const d = drafted.value;
    if (!d.onTopic) return { status: 'refused', reason: REFUSE_OFF_TOPIC };
    if (d.answerSeeking) {
      const tip = leakCheck(d.response, ctx.prot, learnerQ) ? '' : ` ${d.response}`;
      return { status: 'refused', reason: `That would give the answer away.${tip} Nothing was charged.` };
    }
    if (leakCheck(d.response, ctx.prot, learnerQ) || leakCheck(d.summary, ctx.prot, learnerQ)) return { status: 'refused', reason: REFUSE_LEAK };

    // The judge sees what the question is about (the question, concept, repo file list; not the code) to decide relevance.
    const topic = ctx.blocks.filter((b) => b.tag === 'concept' || b.tag === 'question' || b.tag === 'issue' || b.tag === 'outline');
    const judged = await this.router.route({
      task: 'clarify-leak-check',
      messages: [
        { role: 'system', content: LEAK_SYSTEM },
        {
          role: 'user',
          content: `Decide whether the draft leaks the answer and stays on topic. Data blocks follow.\n\n${renderBlocks([...topic, protectedBlock, earlier, asked, { tag: 'draft', text: `Summary: ${d.summary}\n\n${d.response}` }]).text}`,
        },
      ],
      schema: LEAK_SCHEMA,
      accept: acceptVerdict,
    });
    // An unchecked draft is never sent.
    if (!judged.ok) return { status: 'unavailable', reason: "The answer-leak check couldn't run right now, so no clarification. Nothing was charged." };
    if (judged.value.verdict === 'reveals') return { status: 'refused', reason: REFUSE_LEAK };
    if (!judged.value.onTopic) return { status: 'refused', reason: REFUSE_OFF_TOPIC };

    const level = (judged.value.verdict === 'narrows' ? Math.max(d.level, 2) : d.level) as ClarifyLevel;
    const units = clarifyCost(level, history.filter((h) => h.units > 0).length);
    const item: Clarification = { ts: this.now(), question: learnerQ, text: d.response, level, units };
    const id = randomUUID();
    if (units === 0) {
      this.deliver(key, item);
      return { status: 'delivered', id, level, units, summary: d.summary, text: d.response };
    }
    for (const [k, o] of this.offers) if (o.expires < this.now() || o.key === key) this.offers.delete(k);
    this.offers.set(id, { key, item, expires: this.now() + CLARIFY.offerTtlMs });
    return { status: 'offer', id, level, units, summary: d.summary };
  }

  /** The learner accepted the cost: release the checked draft. An unknown or expired offer costs nothing. */
  confirm(id: unknown): ClarifyResponse {
    const o = typeof id === 'string' ? this.offers.get(id) : undefined;
    if (!o || o.expires < this.now()) return { status: 'refused', reason: 'That offer expired. Ask again (nothing was charged).' };
    this.offers.delete(id as string);
    const history = this.history(o.key);
    if (history.length >= CLARIFY.maxPerTarget)
      return { status: 'refused', reason: `You've had ${history.length} clarifications here already. Try answering, or take a predefined hint. Nothing was charged.` };
    const units = clarifyCost(o.item.level, history.filter((h) => h.units > 0).length);
    const item = { ...o.item, units, ts: this.now() };
    this.deliver(o.key, item);
    return { status: 'delivered', id: id as string, level: item.level, units: item.units, summary: '', text: item.text };
  }

  /** Withdraw an offer the learner declined. */
  decline(id: unknown) {
    if (typeof id === 'string') this.offers.delete(id);
  }
}
