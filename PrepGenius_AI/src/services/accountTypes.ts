import type { InterviewEvaluationReport, InterviewStatus } from '../types';

/**
 * Account, profile and per-user history types, plus the storage contract.
 *
 * Every method of UserDataStore is scoped to ONE authenticated user. The Supabase
 * implementation also enforces this in the database with Row Level Security; the
 * local demo implementation keeps a separate data bucket per user id.
 */

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

/** Row of the `profiles` table. `id` equals the authenticated user's id. */
export interface AccountProfile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

/** Summary of one saved interview (the full report is loaded on demand). */
export interface InterviewRecord {
  /** interview_id */
  id: string;
  userId: string;
  createdAt: string;
  /** Local calendar day of the practice, YYYY-MM-DD */
  practiceDate: string;
  candidateName: string;
  targetRole: string;
  status: InterviewStatus;
  /** 0-10 */
  overallScore: number;
  verdict: string;
  experienceLevel: string;
  flagCount: number;
  questionsAttempted: number;
  questionsSkipped: number;
  questionsPlanned: number;
  durationSeconds: number;
  terminationReason?: string;
}

/** One practice event. The calendar is generated from these rows. */
export interface PracticeActivity {
  id: string;
  userId: string;
  /** Local calendar day, YYYY-MM-DD */
  activityDate: string;
  kind: 'interview';
  refId: string;
  createdAt: string;
}

export interface AptitudeResult {
  id: string;
  userId: string;
  createdAt: string;
  practiceDate: string;
  score: number;
  totalQuestions: number;
  /** 0-100 */
  percentage: number;
}

export interface SignUpResult {
  user: AuthUser | null;
  /** true when the project requires e-mail confirmation before the first login */
  needsEmailConfirmation: boolean;
}

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'user_already_exists'
  | 'weak_password'
  | 'email_not_confirmed'
  | 'session_expired'
  | 'network'
  | 'unknown';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export interface UserDataStore {
  /** 'supabase' = real accounts; 'local' = browser-only demo accounts */
  readonly mode: 'supabase' | 'local';

  // --- authentication ---
  getSessionUser(): Promise<AuthUser | null>;
  signUp(fullName: string, email: string, password: string): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<AuthUser>;
  signOut(): Promise<void>;

  // --- profile ---
  /** Returns the user's profile, creating it (once) if it does not exist yet. */
  ensureProfile(user: AuthUser): Promise<AccountProfile>;

  // --- interview history (idempotent by interview id) ---
  saveInterview(user: AuthUser, report: InterviewEvaluationReport): Promise<InterviewRecord>;
  listInterviews(user: AuthUser): Promise<InterviewRecord[]>;
  getInterviewReport(user: AuthUser, interviewId: string): Promise<InterviewEvaluationReport | null>;

  // --- practice calendar source ---
  listPracticeActivity(user: AuthUser): Promise<PracticeActivity[]>;

  // --- aptitude ---
  saveAptitudeResult(user: AuthUser, score: number, totalQuestions: number): Promise<AptitudeResult>;
  listAptitudeResults(user: AuthUser): Promise<AptitudeResult[]>;
}

/** Local calendar day as YYYY-MM-DD (not UTC, so late-evening practice stays on the right day). */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
