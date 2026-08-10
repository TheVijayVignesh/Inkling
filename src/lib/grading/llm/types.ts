// Shared between the app and the grading proxy (proxy/): what a rubric grade looks like and how it is requested.
// Type-only: the proxy imports this file with Node's type stripping, so it must not contain runtime code.
import type { FreeTextTask, Language } from '../../types';

/** One narrowly scoped grading task = one prompt, schema and context builder in proxy/tasks/<task>/. */
export type { FreeTextTask };
export type BossTask = 'boss-root-cause' | 'boss-fix-plan' | 'boss-regression-test';
export type GradingTask = FreeTextTask | BossTask;

export type WrittenObjective = 'rootCause' | 'fix' | 'regressionTest';

export type ItemLevel = 'full' | 'partial' | 'missing';

export interface GradedItem {
  /** Rubric item id. */
  id: string;
  level: ItemLevel;
  /** Spec §5.2 field: level !== 'missing'. */
  covered: boolean;
  /** Verbatim excerpts of the learner's answer that earned the point (several allowed). */
  evidence: string[];
}

/** A factual mistake about the code, with the rubric item it relates to (null: outside every item). */
export interface GradedError {
  quote: string;
  correction: string;
  item: string | null;
}

/** Why a grade is low confidence. */
export type GradeFlag = 'model-unsure' | 'evidence-mismatch' | 'missing-evidence' | 'injection';

/**
 * final: counts toward XP, mastery and damage. held: low confidence, not counted until accepted or confirmed by a
 * re-grade. unresolved: the re-grade was still unsure or disagreed; never counted, never penalized. pending: no
 * provider could grade it yet; graded later.
 */
export type GradeStatus = 'final' | 'held' | 'unresolved' | 'pending';

export interface LlmGrading {
  status: GradeStatus;
  task: GradingTask;
  promptVersion: string;
  /** 0..1, computed in code from rubric weights (0 while pending or unresolved). */
  score: number;
  items: GradedItem[];
  errors: GradedError[];
  /** One or two sentences for the learner; never about points they missed. */
  notes: string;
  flags: GradeFlag[];
  provider?: string;
  model?: string;
  /** Served from the proxy's cache. */
  cached?: boolean;
  /** Too short to grade: scored 0 without a call. */
  trivial?: boolean;
  /** The earlier, low-confidence grade, kept when a re-grade was made. */
  previous?: { score: number; provider?: string; flags: GradeFlag[] };
  /** The learner accepted a held grade. */
  accepted?: boolean;
  /** Why it is pending or unresolved, in plain words. */
  reason?: string;
}

export type GradeTarget = { kind: 'question'; id: string } | { kind: 'boss'; issueId: string; objective: WrittenObjective };

export interface GradeRequest {
  lang: Language;
  target: GradeTarget;
  answer: string;
  /** Re-grade a held grade on a different provider. */
  regrade?: { provider?: string; score: number; flags: GradeFlag[] };
}

export interface LimitSet {
  rpm?: number;
  rpd?: number;
  tpm?: number;
  tpd?: number;
}

export interface ProviderQuota {
  id: string;
  name: string;
  model: string;
  hasKey: boolean;
  limits: LimitSet;
  used: { rpm: number; rpd: number; tpm: number; tpd: number };
  /** Time zone whose midnight resets the daily counters. */
  dayResetTz: string;
  /** Rate-limit headers from the provider's last reply, when it sends them. */
  live?: { remainingRequests?: number; remainingTokens?: number; at: number };
  blockedUntil?: number;
  lastError?: { at: number; kind: string; message: string };
}

export interface QuotaReport {
  providers: ProviderQuota[];
  now: number;
}

// ---- Clarifications (free-form questions to an AI tutor that never gives the answer away) ----

/** Boss objectives (mirrors the boss engine's ObjectiveId). */
export type BossObjective = 'files' | 'dataFlow' | WrittenObjective;

/** What a clarification is about: a question, or one objective of a boss fight. */
export type ClarifyTarget = { kind: 'question'; id: string } | { kind: 'boss'; issueId: string; objective: BossObjective };

/**
 * How much help a clarification gives. 0 concept: a general idea, free. 1 explain: what code the learner points at does.
 * 2 guide: what to compare or check, narrows the search. 3 specific: points close to the answer, short of it.
 */
export type ClarifyLevel = 0 | 1 | 2 | 3;

export interface ClarifyRequest {
  lang: Language;
  target: ClarifyTarget;
  question: string;
}

/** Cost is in hint units: 1 unit = one predefined hint (a lesson score cap step of 25%, or 5 boss rank points). */
export type ClarifyResponse =
  | { status: 'offer'; id: string; level: ClarifyLevel; units: number; summary: string }
  | { status: 'delivered'; id: string; level: ClarifyLevel; units: number; summary: string; text: string }
  | { status: 'refused'; reason: string }
  | { status: 'unavailable'; reason: string };

/** A delivered clarification, as the app records it. */
export interface Clarification {
  /** Boss fights: the objective it was asked under. */
  objective?: BossObjective;
  ts: number;
  question: string;
  text: string;
  level: ClarifyLevel;
  units: number;
}
