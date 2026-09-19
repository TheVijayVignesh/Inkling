// The number of Stage 1 checks per concept: between MIN_CHECKS and MAX_CHECKS (keys a, b, c, … in order, easiest first).
// One definition for the Stage 1 build and the content audit tests.
export const MIN_CHECKS = 4;
export const MAX_CHECKS = 8;
export const CHECK_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/** A problem text when `n` checks is outside the allowed range, else null. */
export const checkCountProblem = (n) =>
  Number.isInteger(n) && n >= MIN_CHECKS && n <= MAX_CHECKS ? null : `${MIN_CHECKS} to ${MAX_CHECKS} questions (has ${n})`;
