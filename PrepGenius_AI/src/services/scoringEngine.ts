import type {
  AnswerClass,
  CategoryScores,
  DimensionScores,
  HiringVerdict,
  QuestionEvaluation,
  QuestionKind,
} from '../types';

/**
 * SCORING ENGINE
 *
 * The LLM only *rates dimensions* (0-10) and classifies the answer. Everything
 * after that is plain code, so the numbers are explainable and reproducible:
 *
 *   LLM raw dimension scores
 *     -> validateDimensionScores()   clamp, round, cap by answer class
 *     -> computeQuestionScore()      weighted by question kind
 *     -> aggregateCategories()       HR/behavioral vs technical/project
 *     -> computeOverallScore()       fixed weights between the two categories
 *
 * Scale for every number: 0 none/skipped, 1-2 very poor, 3-4 below expectations,
 * 5-6 basic/acceptable, 7-8 good, 9 excellent, 10 exceptional.
 */

export const DIMENSIONS: (keyof DimensionScores)[] = [
  'hr_soft_skill',
  'technical_depth',
  'project_understanding',
  'behavioral_fit',
  'communication',
  'confidence',
];

export const ZERO_SCORES: DimensionScores = {
  hr_soft_skill: 0,
  technical_depth: 0,
  project_understanding: 0,
  behavioral_fit: 0,
  communication: 0,
  confidence: 0,
};

/**
 * Which dimensions matter for which kind of question, and how much.
 * Weights of each kind sum to 1. A dimension that is absent (weight 0) can
 * not influence that question's score, which prevents double counting.
 */
export const QUESTION_WEIGHTS: Record<QuestionKind, Partial<Record<keyof DimensionScores, number>>> = {
  hr: { hr_soft_skill: 0.4, behavioral_fit: 0.2, communication: 0.25, confidence: 0.15 },
  behavioral: { behavioral_fit: 0.45, hr_soft_skill: 0.15, communication: 0.25, confidence: 0.15 },
  technical: { technical_depth: 0.65, communication: 0.2, confidence: 0.15 },
  project: { project_understanding: 0.45, technical_depth: 0.35, communication: 0.2 },
};

/** Dimensions the evaluator is asked to rate for each kind (everything else is forced to 0 / ignored). */
export function relevantDimensions(kind: QuestionKind): (keyof DimensionScores)[] {
  return Object.keys(QUESTION_WEIGHTS[kind]) as (keyof DimensionScores)[];
}

/** Upper bound a dimension may reach for a given answer classification. */
export const CLASS_CAP: Record<AnswerClass, number> = {
  skipped: 0,
  irrelevant: 2,
  incorrect: 3,
  incomplete: 5,
  partially_correct: 6,
  correct_shallow: 7,
  correct_detailed: 9,
  excellent: 10,
};

export const ANSWER_CLASSES = Object.keys(CLASS_CAP) as AnswerClass[];

/** Weight of each category in the overall score (renormalised if one category has no questions). */
export const CATEGORY_WEIGHTS = { hrBehavioral: 0.3, technicalProject: 0.7 } as const;

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function isAnswerClass(v: unknown): v is AnswerClass {
  return typeof v === 'string' && (ANSWER_CLASSES as string[]).includes(v);
}

/**
 * Turns raw (possibly invalid) LLM output into trustworthy dimension scores.
 *  - non numbers become 0
 *  - clamped to 0..10 and rounded to one decimal
 *  - dimensions irrelevant to the question kind are zeroed
 *  - every dimension is capped by the answer classification
 *  - very short answers can not earn "good" technical marks
 */
export function validateDimensionScores(
  raw: unknown,
  kind: QuestionKind,
  answerClass: AnswerClass,
  wordCount: number
): DimensionScores {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const relevant = new Set(relevantDimensions(kind));
  const cap = CLASS_CAP[answerClass];
  const out: DimensionScores = { ...ZERO_SCORES };

  for (const dim of DIMENSIONS) {
    if (!relevant.has(dim)) continue;
    const v = Number(src[dim]);
    let score = Number.isFinite(v) ? clamp(v, 0, 10) : 0;
    score = Math.min(score, cap);
    if (wordCount < 8) score = Math.min(score, 3);
    else if (wordCount < 20 && (dim === 'technical_depth' || dim === 'project_understanding')) score = Math.min(score, 6);
    out[dim] = round1(score);
  }
  return out;
}

/** Weighted average of the relevant dimensions: the question score (0-10). */
export function computeQuestionScore(scores: DimensionScores, kind: QuestionKind): number {
  const weights = QUESTION_WEIGHTS[kind];
  let total = 0;
  let weightSum = 0;
  for (const dim of DIMENSIONS) {
    const w = weights[dim] ?? 0;
    if (!w) continue;
    total += scores[dim] * w;
    weightSum += w;
  }
  return weightSum ? round1(total / weightSum) : 0;
}

const isHrKind = (k: QuestionKind) => k === 'hr' || k === 'behavioral';

const avg = (nums: number[]): number | null => (nums.length ? round1(nums.reduce((a, b) => a + b, 0) / nums.length) : null);

/**
 * Category aggregation. Skipped questions count as 0 (they were attempted by the
 * interview but not answered). Questions never reached (terminated interview)
 * must not be passed in.
 */
export function aggregateCategories(evals: QuestionEvaluation[]): CategoryScores {
  return {
    hrBehavioral: avg(evals.filter((e) => isHrKind(e.questionKind)).map((e) => e.score)),
    technicalProject: avg(evals.filter((e) => !isHrKind(e.questionKind)).map((e) => e.score)),
  };
}

export function computeOverallScore(categories: CategoryScores): number {
  const parts: { value: number; weight: number }[] = [];
  if (categories.hrBehavioral !== null) parts.push({ value: categories.hrBehavioral, weight: CATEGORY_WEIGHTS.hrBehavioral });
  if (categories.technicalProject !== null) parts.push({ value: categories.technicalProject, weight: CATEGORY_WEIGHTS.technicalProject });
  if (!parts.length) return 0;
  const weightSum = parts.reduce((a, p) => a + p.weight, 0);
  return round1(parts.reduce((a, p) => a + p.value * p.weight, 0) / weightSum);
}

/**
 * Report-level score for one dimension: the average of that dimension across
 * every question where the dimension carries weight. null when no question
 * measured it (for example no project question was reached).
 */
export function dimensionAverage(evals: QuestionEvaluation[], dim: keyof DimensionScores): number | null {
  const relevant = evals.filter((e) => (QUESTION_WEIGHTS[e.questionKind][dim] ?? 0) > 0);
  return avg(relevant.map((e) => e.scores[dim]));
}

export function verdictFor(overall: number): HiringVerdict {
  if (overall >= 8.5) return 'Strong Hire';
  if (overall >= 7) return 'Hire';
  if (overall >= 5) return 'Lean No-Hire';
  return 'Strong Reject';
}

export function skippedEvaluation(
  base: Pick<QuestionEvaluation, 'questionId' | 'questionNumber' | 'questionText' | 'questionKind' | 'difficulty'>
): QuestionEvaluation {
  return {
    ...base,
    candidateTranscript: '',
    skipped: true,
    answerClass: 'skipped',
    scores: { ...ZERO_SCORES },
    score: 0,
    feedback: 'Question skipped by candidate.',
    strengths: [],
    weaknesses: ['Question was skipped.'],
    missedTechnicalPoints: [],
    modelAnswer: '',
    improvementPlan: 'Attempt every question, even with a partial answer: a structured partial answer scores above a skip.',
  };
}

/** Deterministic filler-word count across transcripts. */
export function countFillerWords(transcripts: string[]): number {
  const re = /\b(um+|uh+|erm|you know|i mean|basically|actually|kind of|sort of|like,)\b/gi;
  return transcripts.reduce((n, t) => n + (t.match(re)?.length ?? 0), 0);
}
