// Re-exports portable rubric evaluation from shared/llm/evaluate.ts.
export {
  evaluate,
  looksLikeInjection,
  normalizeQuote,
  quoteInAnswer,
  replySchema,
  RULES,
  wordCount,
  type Evaluation,
} from '../shared/llm/evaluate.ts';
