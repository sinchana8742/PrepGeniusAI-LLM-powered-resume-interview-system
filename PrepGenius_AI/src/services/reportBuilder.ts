import type {
  IntegrityFlag,
  InterviewEvaluationReport,
  InterviewStatus,
  ProctorEvent,
  QuestionEvaluation,
  UserProfile,
} from '../types';
import type { ResumeContext } from './resumeContext';
import type { InterviewSummary } from './interviewAI';
import {
  aggregateCategories,
  computeOverallScore,
  countFillerWords,
  dimensionAverage,
  verdictFor,
} from './scoringEngine';

export interface ReportInput {
  profile: UserProfile;
  resume: ResumeContext;
  /** Evaluations for every question that was reached (answered or skipped), in order */
  evaluations: QuestionEvaluation[];
  plannedQuestions: number;
  status: InterviewStatus;
  terminationReason?: string;
  durationSeconds: number;
  flags: IntegrityFlag[];
  proctorEvents: ProctorEvent[];
}

export interface ReportNumbers {
  overallScore: number;
  verdict: ReturnType<typeof verdictFor>;
}

/** Overall score and verdict only (needed before the AI summary so it can quote them). */
export function computeReportNumbers(evaluations: QuestionEvaluation[]): ReportNumbers {
  const overallScore = computeOverallScore(aggregateCategories(evaluations));
  return { overallScore, verdict: verdictFor(overallScore) };
}

function integrityVerdictFor(flagCount: number): InterviewEvaluationReport['integrityVerdict'] {
  if (flagCount === 0) return 'Clean';
  if (flagCount === 1) return 'Minor Flags';
  if (flagCount === 2) return 'Suspicious';
  return 'Compromised';
}

function topUnique(lists: string[][], max: number): string[] {
  const out: string[] = [];
  for (const item of lists.flat()) {
    if (item && !out.some((x) => x.toLowerCase() === item.toLowerCase())) out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

export function buildFinalReport(input: ReportInput, summary: InterviewSummary): InterviewEvaluationReport {
  const { evaluations, profile, resume } = input;
  const categoryScores = aggregateCategories(evaluations);
  const overallScore = computeOverallScore(categoryScores);
  const answered = evaluations.filter((e) => !e.skipped);
  const skipped = evaluations.filter((e) => e.skipped);

  const vague = answered.filter(
    (e) => e.candidateTranscript.split(/\s+/).filter(Boolean).length < 25 || e.answerClass === 'incomplete' || e.answerClass === 'irrelevant'
  ).length;

  const terminatedNote =
    input.status === 'terminated' && input.terminationReason ? ` ${input.terminationReason}` : '';

  return {
    id: 'eval_' + Date.now(),
    candidateName: profile.name || 'Candidate',
    targetCompany: profile.targetCompany || 'Tech Company',
    targetRole: profile.targetRole || 'Software Engineer',
    seniority: profile.seniority || 'mid',
    experienceLevel: resume.experienceLevel,
    timestamp: new Date().toLocaleString(),
    status: input.status,
    terminationReason: input.status === 'terminated' ? input.terminationReason : undefined,
    durationSeconds: input.durationSeconds,
    questionsAttempted: answered.length,
    questionsSkipped: skipped.length,
    questionsPlanned: input.plannedQuestions,

    overallScore,
    hiringVerdict: verdictFor(overallScore),
    verdictSummary: `${summary.verdictSummary}${terminatedNote && !summary.verdictSummary.includes(input.terminationReason ?? '###') ? terminatedNote : ''}`.trim(),

    hrSoftSkillsScore: dimensionAverage(evaluations, 'hr_soft_skill'),
    technicalDepthScore: dimensionAverage(evaluations, 'technical_depth'),
    projectUnderstandingScore: dimensionAverage(evaluations, 'project_understanding'),
    behavioralFitScore: dimensionAverage(evaluations, 'behavioral_fit'),
    communicationStructureScore: dimensionAverage(evaluations, 'communication'),
    confidenceDeliveryScore: dimensionAverage(evaluations, 'confidence'),
    categoryScores,

    redFlagsCount: answered.filter((e) => e.answerClass === 'incorrect' || e.answerClass === 'irrelevant').length,
    fillerWordsEstimate: countFillerWords(answered.map((e) => e.candidateTranscript)),
    vagueAnswersCount: vague,
    topStrengths: summary.topStrengths,
    criticalWeaknesses: summary.criticalWeaknesses,
    missedTechnicalPoints: topUnique(answered.map((e) => e.missedTechnicalPoints), 8),

    questionEvaluations: evaluations,

    totalProctorStrikes: input.flags.length,
    integrityFlags: input.flags,
    proctorEvents: input.proctorEvents,
    integrityVerdict: integrityVerdictFor(input.flags.length),

    fourteenDayPlan: summary.fourteenDayPlan,
    engineSource: summary.engineSource,
    modelUsed: summary.modelUsed,
  };
}
