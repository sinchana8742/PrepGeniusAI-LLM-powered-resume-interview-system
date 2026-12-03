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

/**
 * LOCAL DEMO MODE (only used when Supabase is NOT configured).
 *
 * Accounts and history live in this browser's localStorage, one separate data bucket per
 * user id, so two accounts on the same browser never see each other's data. Passwords are
 * salted + hashed (PBKDF2-SHA256) but this is NOT real security: anyone with access to
 * the browser profile can read or delete the data. Configure Supabase for real accounts.
 */

const ACCOUNTS_KEY = 'pg_local_accounts_v1';
const SESSION_KEY = 'pg_local_session_v1';
const dataKey = (userId: string) => `pg_local_data_v1_${userId}`;

interface LocalAccount {
  id: string;
  email: string;
  fullName: string;
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
}

interface LocalBucket {
  interviews: { record: InterviewRecord; report: InterviewEvaluationReport }[];
  activity: PracticeActivity[];
  aptitude: AptitudeResult[];
}

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error('Browser storage is full or unavailable, so your data could not be saved.');
  }
};

const uid = () =>
  (globalThis.crypto as Crypto | undefined)?.randomUUID?.() ?? `u_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Secure password hashing is not available in this browser context (use https or localhost).');
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 120_000 }, key, 256);
  return toHex(bits);
}

const newSalt = () => toHex(globalThis.crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);

const accounts = () => read<LocalAccount[]>(ACCOUNTS_KEY, []);
const bucket = (userId: string) => read<LocalBucket>(dataKey(userId), { interviews: [], activity: [], aptitude: [] });
const toUser = (a: LocalAccount): AuthUser => ({ id: a.id, email: a.email, fullName: a.fullName, createdAt: a.createdAt });

export const localStore: UserDataStore = {
  mode: 'local',

  async getSessionUser() {
    const id = read<string | null>(SESSION_KEY, null);
    const acc = id ? accounts().find((a) => a.id === id) : undefined;
    return acc ? toUser(acc) : null;
  },

  async signUp(fullName, email, password): Promise<SignUpResult> {
    const normalized = email.trim().toLowerCase();
    const all = accounts();
    if (all.some((a) => a.email === normalized)) {
      throw new AuthError('user_already_exists', 'An account with this email already exists. Try logging in instead.');
    }
    const salt = newSalt();
    const now = new Date().toISOString();
    const acc: LocalAccount = {
      id: uid(),
      email: normalized,
      fullName: fullName.trim(),
      salt,
      hash: await hashPassword(password, salt),
      createdAt: now,
      updatedAt: now,
    };
    write(ACCOUNTS_KEY, [...all, acc]);
    write(SESSION_KEY, acc.id);
    return { user: toUser(acc), needsEmailConfirmation: false };
  },

  async signIn(email, password) {
    const acc = accounts().find((a) => a.email === email.trim().toLowerCase());
    // same message for unknown e-mail and wrong password
    const bad = new AuthError('invalid_credentials', 'Incorrect email or password.');
    if (!acc) throw bad;
    if ((await hashPassword(password, acc.salt)) !== acc.hash) throw bad;
    write(SESSION_KEY, acc.id);
    return toUser(acc);
  },

  async signOut() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  },

  async ensureProfile(user): Promise<AccountProfile> {
    const acc = accounts().find((a) => a.id === user.id);
    if (!acc) throw new AuthError('session_expired', 'Your session has expired. Please log in again.');
    // the profile id is the account id, so there can only ever be one per user
    return { id: acc.id, full_name: acc.fullName, email: acc.email, created_at: acc.createdAt, updated_at: acc.updatedAt };
  },

  async saveInterview(user, report) {
    const b = bucket(user.id);
    const existing = b.interviews.find((i) => i.record.id === report.id);
    if (existing) return existing.record; // idempotent
    const practiceDate = localDateKey();
    const record: InterviewRecord = {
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
    b.interviews.unshift({ record, report });
    b.activity.unshift({ id: uid(), userId: user.id, activityDate: practiceDate, kind: 'interview', refId: report.id, createdAt: record.createdAt });
    write(dataKey(user.id), b);
    return record;
  },

  async listInterviews(user) {
    return bucket(user.id).interviews.map((i) => i.record).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getInterviewReport(user, interviewId) {
    return bucket(user.id).interviews.find((i) => i.record.id === interviewId)?.report ?? null;
  },

  async listPracticeActivity(user) {
    return bucket(user.id).activity;
  },

  async saveAptitudeResult(user, score, totalQuestions) {
    const b = bucket(user.id);
    const result: AptitudeResult = {
      id: uid(),
      userId: user.id,
      createdAt: new Date().toISOString(),
      practiceDate: localDateKey(),
      score,
      totalQuestions,
      percentage: Math.round((score / totalQuestions) * 1000) / 10,
    };
    b.aptitude.unshift(result);
    write(dataKey(user.id), b);
    return result;
  },

  async listAptitudeResults(user) {
    return bucket(user.id).aptitude;
  },
};
