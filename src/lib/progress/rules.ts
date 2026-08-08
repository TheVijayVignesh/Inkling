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
  },
} as const;

export const pct = (x: number) => `${Math.round(x * 100)}%`;
