// Helpers shared by the React Stage 2 and Stage 3 sources (content/react/src/stage2|stage3/*.mjs).
/** A question: q(key, type, concepts, prompt, file, difficulty, answerKey, verify, extra). */
export const q = (key, type, concepts, prompt, file, difficulty, answerKey, verify, extra = {}) => ({
  key,
  type,
  concepts,
  prompt,
  file,
  difficulty,
  answerKey,
  hints: [],
  verify,
  ...extra,
});

/** A harness file for checks: renders `jsx` (with `imports`) as the entry's default export. */
export const harness = (imports, jsx, name = '__check__.jsx') => ({ [name]: `${imports}\nexport default () => ${jsx};\n` });

/** A free-text question; `evidence` maps each rubric id to 'file:lines why it is true'. */
export const freeText = (key, task, concepts, prompt, file, difficulty, rubric, evidence, extra = {}) => ({
  key,
  type: 'free_text',
  concepts,
  task,
  prompt,
  file,
  difficulty,
  answerKey: null,
  hints: [],
  rubric,
  verify: { evidence },
  ...extra,
});
