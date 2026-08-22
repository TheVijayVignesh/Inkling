// Progress numbers agreed in Batch 3 (docs/DECISIONS.md). Config, not logic: the engine reads everything from here.

export const RULES = {
  /** Mastery: recency-weighted average of each question's latest evidence. */
  masteryThreshold: 0.8,
  masteryMinQuestions: 3,
  masteryMinTypes: 2,
  /** Evidence weight halves every this many days of age. */
  masteryHalfLifeDays: 14,

  /** Each hint caps the attempt's score: 1 hint 0.75, 2 hints 0.5, 3+ 0.25. */
  hintCapStep: 0.25,
  hintCapFloor: 0.25,

  /** XP for a full first solve = xpPerDifficulty × difficulty. */
  xpPerDifficulty: 10,
  /** First-try correct answer to a never-seen question. */
  noveltyBonus: 0.5,
  /** Repeats of a solved question earn this share... */
  repeatShare: 0.2,
  /** ...up to this much per local day (per language). */
  repeatDailyCap: 50,
  /** Daily challenge (M9): bonus for the first fully correct answer to that day's challenge. */
  dailyBonus: 25,
  /** Level n → n+1 costs levelStep × n XP. */
  levelStep: 100,

  /** Streak: automatic freezes per (Monday-based) week. */
  freezesPerWeek: 1,
  streakAchievementDays: 7,

  /** Boss defaults, used by the boss engine (M6). */
  boss: {
    hp: 100,
    damage: { files: 15, dataFlow: 20, rootCause: 30, fix: 20, regressionTest: 15 },
    stamina: 3,
    /** A data-flow trace scoring below this costs stamina (a wrong location always does). */
    traceStaminaBelow: 0.5,
    maxPins: 3,
    /** Graded submissions per written objective (root cause, fix plan, regression test); the best counts (M7). */
    writtenTries: 3,
    /** Rank: damage (0–100) − per hint − per stamina lost + up to `efficiencyMax` for files needed / files opened. */
    rankHintPenalty: 5,
    rankStaminaPenalty: 5,
    efficiencyMax: 10,
    ranks: [
      ['S', 90],
      ['A', 75],
      ['B', 55],
    ] as [string, number][],
    /** Time on a file counts at most this long per visit (idle tabs don't inflate it). */
    maxVisitMs: 5 * 60_000,
  },
} as const;

export const pct = (x: number) => `${Math.round(x * 100)}%`;
