import type { InterviewEvaluationReport } from '../types';
import {
  AuthError,
  localDateKey,
  type AccountProfile,
  type AptitudeResult,
  type AuthUser,
  type InterviewRecord,
  type PracticeActivity,
  type SignUpResult,
  type UserDataStore,
} from './accountTypes';
import {
  authPost,
  getAccessToken,
  loadSession,
  refreshSession,
  rest,
  saveSession,
  sessionFromAuthResponse,
  type SupabaseSession,
} from './supabaseClient';

/**
 * UserDataStore backed by Supabase (see supabase/migrations/*.sql for the tables and
 * Row Level Security policies). Every query filters by user_id AND is protected by RLS,
 * so one user can never read another user's rows.
 *
 * Saves are idempotent (unique keys + ignore-duplicates), so a retry after a network
 * failure can never create duplicate interviews, profiles or calendar entries.
 */

const IGNORE_DUPLICATES = 'resolution=ignore-duplicates,return=minimal';

function userFromSession(s: SupabaseSession, fallbackName = ''): AuthUser {
  return {
    id: s.user.id,
    email: s.user.email ?? '',
    fullName: s.user.user_metadata?.full_name || fallbackName,
    createdAt: s.user.created_at ?? new Date().toISOString(),
  };
}

const INTERVIEW_COLUMNS = [
  'interview_id', 'user_id', 'created_at', 'practice_date', 'candidate_name', 'target_role', 'status', 'overall_score',
  'verdict', 'experience_level', 'flag_count', 'questions_attempted', 'questions_skipped', 'questions_planned',
  'duration_seconds', 'termination_reason',
].join(',');

function toInterviewRecord(r: any): InterviewRecord {
  return {
    id: r.interview_id,
    userId: r.user_id,
    createdAt: r.created_at,
    practiceDate: r.practice_date,
    candidateName: r.candidate_name,
    targetRole: r.target_role,
    status: r.status,
    overallScore: Number(r.overall_score),
    verdict: r.verdict,
    experienceLevel: r.experience_level ?? '',
    flagCount: r.flag_count,
    questionsAttempted: r.questions_attempted,
    questionsSkipped: r.questions_skipped,
    questionsPlanned: r.questions_planned,
    durationSeconds: r.duration_seconds,
    terminationReason: r.termination_reason ?? undefined,
  };
}

function toActivity(r: any): PracticeActivity {
  return { id: r.id, userId: r.user_id, activityDate: r.activity_date, kind: r.kind, refId: r.ref_id, createdAt: r.created_at };
}

function toAptitude(r: any): AptitudeResult {
  return {
    id: r.id,
    userId: r.user_id,
    createdAt: r.created_at,
    practiceDate: r.practice_date,
    score: r.score,
    totalQuestions: r.total_questions,
    percentage: Number(r.percentage),
  };
}

export const supabaseStore: UserDataStore = {
  mode: 'supabase',

  // --- authentication ---------------------------------------------------------
  async getSessionUser() {
    let s = loadSession();
    if (!s) return null;
    if (s.expires_at - 60 <= Math.floor(Date.now() / 1000)) {
      s = await refreshSession(s);
      if (!s) return null;
    }
    return userFromSession(s);
  },

  async signUp(fullName, email, password): Promise<SignUpResult> {
    const body = await authPost('signup', { email: email.trim(), password, data: { full_name: fullName.trim() } });

    // With "confirm email" on, an already registered address returns an obfuscated user without identities.
    if (Array.isArray(body?.identities) && body.identities.length === 0) {
      throw new AuthError('user_already_exists', 'An account with this email already exists. Try logging in instead.');
    }
    const session = sessionFromAuthResponse(body);
    if (!session) return { user: null, needsEmailConfirmation: true };

    saveSession(session);
    const user = userFromSession(session, fullName.trim());
    await this.ensureProfile({ ...user, fullName: fullName.trim() }); // normally created by the DB trigger already
    return { user: { ...user, fullName: fullName.trim() }, needsEmailConfirmation: false };
  },

  async signIn(email, password) {
    const body = await authPost('token?grant_type=password', { email: email.trim(), password });
    const session = sessionFromAuthResponse(body);
    if (!session) throw new AuthError('unknown', 'Login failed. Please try again.');
    saveSession(session);
    return userFromSession(session);
  },

  async signOut() {
    const s = loadSession();
    saveSession(null);
    if (s) {
      try {
        await authPost('logout', {}, s.access_token);
      } catch {
        // the local session is already gone; the server token expires on its own
      }
    }
  },

  // --- profile ----------------------------------------------------------------
  async ensureProfile(user) {
    const q = `id=eq.${encodeURIComponent(user.id)}&select=id,full_name,email,created_at,updated_at`;
    let rows: AccountProfile[] = (await rest('GET', 'profiles', { query: q })) ?? [];
    if (!rows.length) {
      // primary key = auth user id, so this can never create a second profile for the same user
      await rest('POST', 'profiles', {
        query: 'on_conflict=id',
        prefer: IGNORE_DUPLICATES,
        body: { id: user.id, full_name: user.fullName, email: user.email },
      });
      rows = (await rest('GET', 'profiles', { query: q })) ?? [];
    }
    if (!rows.length) throw new Error('Your profile could not be loaded.');
    return rows[0];
  },

  // --- interview history --------------------------------------------------------
  async saveInterview(user, report) {
    const practiceDate = localDateKey();
    const row = {
      user_id: user.id,
      interview_id: report.id,
      practice_date: practiceDate,
      candidate_name: report.candidateName,
      target_role: report.targetRole,
      status: report.status,
      overall_score: report.overallScore,
      verdict: report.hiringVerdict,
      experience_level: report.experienceLevel,
      hr_soft_skill_score: report.hrSoftSkillsScore,
      technical_depth_score: report.technicalDepthScore,
      project_understanding_score: report.projectUnderstandingScore,
      behavioral_fit_score: report.behavioralFitScore,
      communication_score: report.communicationStructureScore,
      confidence_score: report.confidenceDeliveryScore,
      flag_count: report.integrityFlags.length,
      integrity_flags: report.integrityFlags,
      questions_attempted: report.questionsAttempted,
      questions_skipped: report.questionsSkipped,
      questions_planned: report.questionsPlanned,
      duration_seconds: report.durationSeconds,
      termination_reason: report.terminationReason ?? null,
      strengths: report.topStrengths,
      weaknesses: report.criticalWeaknesses,
      missed_technical_points: report.missedTechnicalPoints,
      improvement_plan: report.fourteenDayPlan,
      // the complete report, so nothing is ever lost
      report,
    };
    await rest('POST', 'interview_records', { query: 'on_conflict=user_id,interview_id', prefer: IGNORE_DUPLICATES, body: row });

    if (report.questionEvaluations.length) {
      await rest('POST', 'interview_question_results', {
        query: 'on_conflict=user_id,interview_id,question_number',
        prefer: IGNORE_DUPLICATES,
        body: report.questionEvaluations.map((e) => ({
          user_id: user.id,
          interview_id: report.id,
          question_number: e.questionNumber,
          question_text: e.questionText,
          question_kind: e.questionKind,
          difficulty: e.difficulty,
          skipped: e.skipped,
          answer_class: e.answerClass,
          answer_text: e.candidateTranscript,
          score: e.score,
          scores: e.scores,
          feedback: e.feedback,
          strengths: e.strengths,
          weaknesses: e.weaknesses,
          missed_technical_points: e.missedTechnicalPoints,
          model_answer: e.modelAnswer,
          improvement_plan: e.improvementPlan,
        })),
      });
    }

    // calendar source: one row per interview, so several interviews on one day still mark that day
    await rest('POST', 'practice_activity', {
      query: 'on_conflict=user_id,kind,ref_id',
      prefer: IGNORE_DUPLICATES,
      body: { user_id: user.id, activity_date: practiceDate, kind: 'interview', ref_id: report.id },
    });

    return {
      id: report.id,
      userId: user.id,
      createdAt: new Date().toISOString(),
      practiceDate,
      candidateName: report.candidateName,
      targetRole: report.targetRole,
      status: report.status,
      overallScore: report.overallScore,
      verdict: report.hiringVerdict,
      experienceLevel: report.experienceLevel,
      flagCount: report.integrityFlags.length,
      questionsAttempted: report.questionsAttempted,
      questionsSkipped: report.questionsSkipped,
      questionsPlanned: report.questionsPlanned,
      durationSeconds: report.durationSeconds,
      terminationReason: report.terminationReason,
    };
  },

  async listInterviews(user) {
    const rows = await rest('GET', 'interview_records', {
      query: `user_id=eq.${encodeURIComponent(user.id)}&select=${INTERVIEW_COLUMNS}&order=created_at.desc&limit=200`,
    });
    return (rows ?? []).map(toInterviewRecord);
  },

  async getInterviewReport(user, interviewId) {
    const rows = await rest('GET', 'interview_records', {
      query: `user_id=eq.${encodeURIComponent(user.id)}&interview_id=eq.${encodeURIComponent(interviewId)}&select=report&limit=1`,
    });
    return (rows?.[0]?.report as InterviewEvaluationReport) ?? null;
  },

  // --- calendar -----------------------------------------------------------------
  async listPracticeActivity(user) {
    const rows = await rest('GET', 'practice_activity', {
      query: `user_id=eq.${encodeURIComponent(user.id)}&select=id,user_id,activity_date,kind,ref_id,created_at&order=activity_date.desc&limit=5000`,
    });
    return (rows ?? []).map(toActivity);
  },

  // --- aptitude -------------------------------------------------------------------
  async saveAptitudeResult(user, score, totalQuestions) {
    const rows = await rest('POST', 'aptitude_results', {
      prefer: 'return=representation',
      body: {
        user_id: user.id,
        practice_date: localDateKey(),
        score,
        total_questions: totalQuestions,
        percentage: Math.round((score / totalQuestions) * 1000) / 10,
      },
    });
    return toAptitude(rows[0]);
  },

  async listAptitudeResults(user) {
    const rows = await rest('GET', 'aptitude_results', {
      query: `user_id=eq.${encodeURIComponent(user.id)}&select=*&order=created_at.desc&limit=200`,
    });
    return (rows ?? []).map(toAptitude);
  },
};

// kept so tests / callers can reuse token handling
export { getAccessToken };
