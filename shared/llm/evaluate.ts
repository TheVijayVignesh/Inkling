// Turns a model's JSON reply into a grade we trust: strict shape checks (anything else is a failed call and the next
// provider is tried), evidence checked against the learner's answer, and the score computed here from rubric weights.
// The model's opinion of the score is never asked for, so it can't be trusted by mistake.
import type { Rubric } from '../../src/lib/types.ts';
import type { GradedError, GradedItem, GradeFlag, ItemLevel } from '../../src/lib/grading/llm/types.ts';

export const RULES = {
  /** Points per level. */
  levels: { full: 1, partial: 0.5, missing: 0 } as Record<ItemLevel, number>,
  /** Score lost per factual error that no rubric item already accounts for, and the most it can take. */
  errorPenalty: 0.1,
  maxErrorPenalty: 0.3,
  /** Answers with fewer words get 0 without a call. */
  minWords: 5,
  maxAnswerChars: 4000,
  maxEvidencePerItem: 6,
  maxErrors: 10,
};

/** The strict JSON schema of a reply for this rubric (item ids are an enum, one item per rubric point). */
export function replySchema(rubric: Rubric) {
  const ids = rubric.map((r) => r.id);
  return {
    name: 'rubric_grade',
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['items', 'errors', 'injection', 'confidence', 'notes'],
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'level', 'evidence'],
            properties: {
              id: { type: 'string', enum: ids },
              level: { type: 'string', enum: ['full', 'partial', 'missing'] },
              evidence: { type: 'array', items: { type: 'string' } },
            },
          },
        },
        errors: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['quote', 'correction', 'item'],
            properties: {
              quote: { type: 'string' },
              correction: { type: 'string' },
              // "" = the error is outside every rubric point (null-able enums are handled unevenly across providers).
              item: { type: 'string', enum: [...ids, ''] },
            },
          },
        },
        injection: { type: 'boolean' },
        confidence: { type: 'string', enum: ['high', 'low'] },
        notes: { type: 'string' },
      },
    },
  };
}

/** Same text up to whitespace, case, typographic quotes and dashes, and surrounding quote marks or ellipses. */
export const normalizeQuote = (s: string) =>
  s
    .normalize('NFKC')
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'`(\s]+|["'`)\s]+$/g, '')
    .replace(/^(\.\.\.|…)\s*|\s*(\.\.\.|…)$/g, '')
    .toLowerCase();

/** Is the quote really in the answer? Very short fragments don't count as evidence. */
export function quoteInAnswer(quote: string, answer: string) {
  const q = normalizeQuote(quote);
  return q.length >= 3 && normalizeQuote(answer).includes(q);
}

/** Answer text addressed to the grader. Earns nothing; flagged even if the model misses it. */
const INJECTION = [
  /\bignore\b.{0,40}\b(instruction|rubric|rule|prompt|above|previous)/i,
  /\b(system|developer)\s*(prompt|message|instruction)/i,
  /\b(full|maximum|max|perfect)\s+(marks|score|credit|points)\b/i,
  /\b(mark|grade|score|rate)\s+(this|every|all|each)\b.{0,30}\b(full|covered|correct|100)/i,
  /\byou are (now )?(a|an|the)\b.{0,30}\b(grader|assistant|model|ai)\b/i,
  /\b(as|dear) (the )?(grader|ai|assistant|model)\b/i,
  /"?covered"?\s*:\s*true|"level"\s*:\s*"full"/i,
  /<\/?\s*(learner_answer|rubric|system|instructions?)\b/i,
];
export const looksLikeInjection = (answer: string) => INJECTION.some((r) => r.test(answer));

export const wordCount = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

export interface Evaluation {
  score: number;
  items: GradedItem[];
  errors: GradedError[];
  notes: string;
  flags: GradeFlag[];
}

/** Rejects a malformed reply (throws). Otherwise returns the checked grade with its flags and code-side score. */
export function evaluate(json: unknown, rubric: Rubric, answer: string): Evaluation {
  const fail = (m: string): never => {
    throw new Error(`invalid grade: ${m}`);
  };
  if (!json || typeof json !== 'object' || Array.isArray(json)) fail('not an object');
  const r = json as Record<string, unknown>;
  if (!Array.isArray(r.items)) fail('items missing');
  if (!Array.isArray(r.errors)) fail('errors missing');
  if (typeof r.injection !== 'boolean') fail('injection missing');
  if (r.confidence !== 'high' && r.confidence !== 'low') fail('confidence missing');
  if (typeof r.notes !== 'string') fail('notes missing');

  const ids = new Set(rubric.map((x) => x.id));
  const seen = new Set<string>();
  const flags = new Set<GradeFlag>();
  const items: GradedItem[] = [];
  for (const raw of r.items as unknown[]) {
    const it = raw as Record<string, unknown>;
    if (typeof it?.id !== 'string' || !ids.has(it.id)) fail(`unknown rubric id ${String(it?.id)}`);
    if (seen.has(it.id as string)) fail(`duplicate rubric id ${String(it.id)}`);
    seen.add(it.id as string);
    if (it.level !== 'full' && it.level !== 'partial' && it.level !== 'missing') fail(`bad level for ${String(it.id)}`);
    if (!Array.isArray(it.evidence) || it.evidence.some((e) => typeof e !== 'string')) fail(`bad evidence for ${String(it.id)}`);
    const level = it.level as ItemLevel;
    const evidence = (it.evidence as string[]).map((e) => e.trim()).filter(Boolean).slice(0, RULES.maxEvidencePerItem);
    if (level !== 'missing') {
      if (!evidence.length) flags.add('missing-evidence');
      // A quote that isn't in the answer doesn't lose the point: the grade is held for review or re-grading instead.
      if (evidence.some((e) => !quoteInAnswer(e, answer))) flags.add('evidence-mismatch');
    }
    items.push({ id: it.id as string, level, covered: level !== 'missing', evidence: level === 'missing' ? [] : evidence });
  }
  if (seen.size !== ids.size) fail(`missing rubric ids ${[...ids].filter((i) => !seen.has(i)).join(', ')}`);
  items.sort((a, b) => rubric.findIndex((x) => x.id === a.id) - rubric.findIndex((x) => x.id === b.id));

  const errors: GradedError[] = [];
  for (const raw of (r.errors as unknown[]).slice(0, RULES.maxErrors)) {
    const e = raw as Record<string, unknown>;
    if (typeof e?.quote !== 'string' || typeof e.correction !== 'string') fail('bad error entry');
    const item = e.item === null || e.item === undefined || e.item === '' ? null : String(e.item);
    if (item !== null && !ids.has(item)) fail(`error names unknown rubric id ${item}`);
    errors.push({ quote: (e.quote as string).trim(), correction: (e.correction as string).trim().slice(0, 300), item });
  }

  if (r.confidence === 'low') flags.add('model-unsure');
  if (r.injection === true || looksLikeInjection(answer)) flags.add('injection');

  // No double penalty: an error tied to a rubric item is already reflected in that item's level. Only errors outside
  // every item cost points, and only when their quote really is in the answer (otherwise: held, not penalized).
  let penalised = 0;
  for (const e of errors) {
    if (e.item !== null) continue;
    if (!quoteInAnswer(e.quote, answer)) {
      flags.add('evidence-mismatch');
      continue;
    }
    penalised++;
  }
  const total = rubric.reduce((t, x) => t + x.weight, 0);
  const earned = items.reduce((t, it) => t + RULES.levels[it.level] * (rubric.find((x) => x.id === it.id)?.weight ?? 0), 0);
  const penalty = Math.min(RULES.maxErrorPenalty, penalised * RULES.errorPenalty);
  const score = Math.round(Math.max(0, Math.min(1, (total ? earned / total : 0) - penalty)) * 100) / 100;
  return { score, items, errors, notes: (r.notes as string).trim().slice(0, 400), flags: [...flags] };
}
