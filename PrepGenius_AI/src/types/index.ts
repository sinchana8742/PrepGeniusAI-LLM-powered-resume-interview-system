export type InterviewMode = 'resume_based' | 'skills_based' | 'custom_company';

export type SeniorityLevel = 'intern' | 'junior' | 'mid' | 'senior' | 'lead_staff';

export interface UserProfile {
  name: string;
  resumeFileName?: string;
  resumeText: string;
  skills: string[];
  targetCompany: string;
  targetRole: string;
  seniority: SeniorityLevel;
  experienceYears: number;
  customJobDescription?: string;
}

export type ProctorViolationType =
  | 'tab_switch'
  | 'window_blur'
  | 'fullscreen_exit'
  | 'screenshot_attempt'
  | 'unauthorized_keystroke'
  | 'devtools_open'
  | 'face_missing'
  | 'multiple_faces'
  | 'audio_anomaly';

export interface ProctorEvent {
  id: string;
  timestamp: string;
  type: ProctorViolationType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  /** true when this event consumed one of the (max 3) integrity flags */
  countsAsFlag?: boolean;
  /** the flag number (1..max) when countsAsFlag is true */
  flagNumber?: number;
}

/** Canonical integrity flag types used by the central flag system. */
export type IntegrityFlagType =
  | 'multiple_people'
  | 'no_person'
  | 'tab_switch'
  | 'rapid_typing'
  | 'screenshot'
  | 'other_supported_integrity_event';

export interface IntegrityFlag {
  type: IntegrityFlagType;
  timestamp: string;
  description: string;
}

export interface IntegrityState {
  flag_count: number;
  max_flags: number;
  flags: IntegrityFlag[];
  terminated: boolean;
}

// ---------------------------------------------------------------------------
// Experience / question-type / scoring model
// ---------------------------------------------------------------------------
export type ExperienceLevel = 'fresher' | 'one_year' | 'two_years' | 'three_years' | 'four_plus';

/** Evaluation lens used for a question. Drives which dimensions count. */
export type QuestionKind = 'hr' | 'behavioral' | 'technical' | 'project';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

/** Every numeric dimension uses a 0-10 scale. */
export interface DimensionScores {
  hr_soft_skill: number;
  technical_depth: number;
  project_understanding: number;
  behavioral_fit: number;
  communication: number;
  confidence: number;
}

export type AnswerClass =
  | 'skipped'
  | 'irrelevant'
  | 'incorrect'
  | 'incomplete'
  | 'partially_correct'
  | 'correct_shallow'
  | 'correct_detailed'
  | 'excellent';

export interface InterviewQuestion {
  id: string;
  index: number;
  questionText: string;
  category:
    | 'general_hr'
    | 'icebreaker'
    | 'resume_deepdive'
    | 'technical'
    | 'project_deepdive'
    | 'system_design'
    | 'behavioral'
    | 'company_specific'
    | 'follow_up';
  targetFocus: string;
  expectedKeyPoints: string[];
  estimatedTimeSec: number;
  phase?: 'general_hr' | 'technical_resume' | 'interactive_followup';
  isFollowUp?: boolean;
  parentQuestionId?: string;
  engineSource?: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
  modelUsed?: string;
  /** Evaluation lens (hr / behavioral / technical / project) */
  kind?: QuestionKind;
  difficulty?: QuestionDifficulty;
  /** Question-tree node this question covers, e.g. "project.technologies" */
  treeNode?: string;
  /** Short natural acknowledgement spoken before the question */
  acknowledgement?: string;
  /** What the candidate said earlier that this question builds on (if any) */
  buildsOn?: string;
  /** Database id for bank questions (used by the duplicate guard) */
  sourceId?: string;
  /** Coverage key checked by the duplicate guard, e.g. "project.technologies#0" */
  topicKey?: string;
}

export interface CandidateAnswer {
  questionId: string;
  transcript: string;
  durationSeconds: number;
  timestamp: string;
  skipped?: boolean;
}

export interface QuestionEvaluation {
  questionId: string;
  questionNumber: number;
  questionText: string;
  candidateTranscript: string;
  questionKind: QuestionKind;
  difficulty: QuestionDifficulty;
  skipped: boolean;
  answerClass: AnswerClass;
  /** Validated 0-10 dimension scores (all 0 when skipped) */
  scores: DimensionScores;
  /** Weighted 0-10 score calculated by the application, never by the LLM */
  score: number;
  /** Short explanation of why the scores were given, grounded in the answer */
  feedback: string;
  strengths: string[];
  weaknesses: string[];
  missedTechnicalPoints: string[];
  modelAnswer: string;
  improvementPlan: string;
  engineSource?: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
}

export type HiringVerdict = 'Strong Hire' | 'Hire' | 'Lean No-Hire' | 'Strong Reject';

export type InterviewStatus = 'completed' | 'terminated';

export interface CategoryScores {
  /** average question score (0-10) over HR + behavioral questions, null if none */
  hrBehavioral: number | null;
  /** average question score (0-10) over technical + project questions, null if none */
  technicalProject: number | null;
}

export interface InterviewEvaluationReport {
  id: string;
  candidateName: string;
  targetCompany: string;
  targetRole: string;
  seniority: string;
  experienceLevel: ExperienceLevel;
  timestamp: string;
  status: InterviewStatus;
  terminationReason?: string;
  durationSeconds: number;
  questionsAttempted: number;
  questionsSkipped: number;
  questionsPlanned: number;

  /** Final overall score, 0-10, calculated by the application */
  overallScore: number;
  hiringVerdict: HiringVerdict;
  verdictSummary: string;

  // Dimension scores, all 0-10. null = no question measured this dimension.
  hrSoftSkillsScore: number | null;
  technicalDepthScore: number | null;
  projectUnderstandingScore: number | null;
  behavioralFitScore: number | null;
  communicationStructureScore: number | null;
  confidenceDeliveryScore: number | null;
  categoryScores: CategoryScores;

  // Analysis
  redFlagsCount: number;
  fillerWordsEstimate: number;
  vagueAnswersCount: number;
  topStrengths: string[];
  criticalWeaknesses: string[];
  missedTechnicalPoints: string[];

  // Question breakdown (question-level scores)
  questionEvaluations: QuestionEvaluation[];

  // Integrity
  totalProctorStrikes: number;
  integrityFlags: IntegrityFlag[];
  proctorEvents: ProctorEvent[];
  integrityVerdict: 'Clean' | 'Minor Flags' | 'Suspicious' | 'Compromised';

  // Improvement plan
  fourteenDayPlan: { day: string; task: string; focus: string }[];
  engineSource?: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
  modelUsed?: string;
}

export interface ATSBulletPointFix {
  original: string;
  improved: string;
  reason: string;
  metricAdded: string;
}

export interface ATSReport {
  id: string;
  fileName: string;
  timestamp: string;
  overallAtsScore: number; // 0-100
  parseabilityScore: number;
  impactQuantificationScore: number;
  formattingScore: number;
  keywordMatchScore: number;
  
  matchedKeywords: string[];
  missingKeywords: string[];
  
  formattingIssues: { issue: string; severity: 'low' | 'medium' | 'high'; fix: string }[];
  bulletPointFixes: ATSBulletPointFix[];
  executiveSummary: string;
  recommendedRoleTitles: string[];
  engineSource?: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
  modelUsed?: string;
}
