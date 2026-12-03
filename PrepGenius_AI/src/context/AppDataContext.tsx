import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { InterviewEvaluationReport } from '../types';
import {
  AuthError,
  type AccountProfile,
  type AptitudeResult,
  type AuthUser,
  type InterviewRecord,
  type PracticeActivity,
  type SignUpResult,
} from '../services/accountTypes';
import { getDataStore } from '../services/dataStore';

/**
 * One provider for: who is signed in, their profile, and ONLY their data
 * (interview history, practice activity for the calendar, aptitude results).
 *
 * All state is cleared on logout and results that arrive after the user changed are
 * ignored, so one account's data can never show up under another account.
 */

export interface SaveOutcome {
  saved: boolean;
  error?: string;
}

interface AppData {
  storageMode: 'supabase' | 'local';
  authLoading: boolean;
  user: AuthUser | null;
  profile: AccountProfile | null;
  interviews: InterviewRecord[];
  activity: PracticeActivity[];
  aptitude: AptitudeResult[];
  dataLoading: boolean;
  dataError: string | null;
  signUp: (fullName: string, email: string, password: string) => Promise<SignUpResult>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  saveInterviewReport: (report: InterviewEvaluationReport) => Promise<SaveOutcome>;
  loadReport: (interviewId: string) => Promise<InterviewEvaluationReport | null>;
  saveAptitude: (score: number, total: number) => Promise<SaveOutcome>;
}

const Ctx = createContext<AppData | null>(null);

/** Exported for tests and storybook-style rendering with injected data. */
export const AppDataContext = Ctx;
export type { AppData };

const pendingKey = (userId: string) => `pg_pending_interviews_v1_${userId}`;

function readPending(userId: string): InterviewEvaluationReport[] {
  try {
    const raw = localStorage.getItem(pendingKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePending(userId: string, list: InterviewEvaluationReport[]) {
  try {
    if (list.length) localStorage.setItem(pendingKey(userId), JSON.stringify(list));
    else localStorage.removeItem(pendingKey(userId));
  } catch {
    // storage full: nothing more we can do
  }
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');

export function AppDataProvider({ children }: { children: ReactNode }) {
  const store = useMemo(() => getDataStore(), []);

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [activity, setActivity] = useState<PracticeActivity[]>([]);
  const [aptitude, setAptitude] = useState<AptitudeResult[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const userRef = useRef<AuthUser | null>(null);

  const clearUserState = useCallback(() => {
    userRef.current = null;
    setUser(null);
    setProfile(null);
    setInterviews([]);
    setActivity([]);
    setAptitude([]);
    setDataError(null);
  }, []);

  /** Re-sends interviews that could not be saved earlier (saving is idempotent). */
  const flushPending = useCallback(
    async (u: AuthUser) => {
      const queue = readPending(u.id);
      if (!queue.length) return;
      const stillPending: InterviewEvaluationReport[] = [];
      for (const report of queue) {
        try {
          await store.saveInterview(u, report);
        } catch {
          stillPending.push(report);
        }
      }
      writePending(u.id, stillPending);
    },
    [store]
  );

  const loadAll = useCallback(
    async (u: AuthUser) => {
      setDataLoading(true);
      setDataError(null);
      try {
        await flushPending(u);
        const [p, i, a, ap] = await Promise.all([
          store.ensureProfile(u),
          store.listInterviews(u),
          store.listPracticeActivity(u),
          store.listAptitudeResults(u),
        ]);
        if (userRef.current?.id !== u.id) return; // user changed meanwhile: drop these results
        setProfile(p);
        setInterviews(i);
        setActivity(a);
        setAptitude(ap);
      } catch (e) {
        if (e instanceof AuthError && e.code === 'session_expired') {
          clearUserState();
          return;
        }
        if (userRef.current?.id === u.id) setDataError(messageOf(e));
      } finally {
        if (userRef.current?.id === u.id) setDataLoading(false);
      }
    },
    [store, flushPending, clearUserState]
  );

  // restore an existing session on first load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const existing = await store.getSessionUser();
        if (cancelled) return;
        if (existing) {
          userRef.current = existing;
          setUser(existing);
          void loadAll(existing);
        }
      } catch {
        // no usable session: stay logged out
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [store, loadAll]);

  const signUp = useCallback(
    async (fullName: string, email: string, password: string) => {
      const result = await store.signUp(fullName, email, password);
      if (result.user) {
        userRef.current = result.user;
        setUser(result.user);
        void loadAll(result.user);
      }
      return result;
    },
    [store, loadAll]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const u = await store.signIn(email, password);
      userRef.current = u;
      setUser(u);
      void loadAll(u);
    },
    [store, loadAll]
  );

  const signOut = useCallback(async () => {
    clearUserState();
    await store.signOut();
  }, [store, clearUserState]);

  const refresh = useCallback(async () => {
    if (userRef.current) await loadAll(userRef.current);
  }, [loadAll]);

  const saveInterviewReport = useCallback(
    async (report: InterviewEvaluationReport): Promise<SaveOutcome> => {
      const u = userRef.current;
      if (!u) return { saved: false, error: 'You are not logged in.' };
      try {
        const record = await store.saveInterview(u, report);
        if (userRef.current?.id === u.id) {
          setInterviews((prev) => [record, ...prev.filter((r) => r.id !== record.id)]);
          void store.listPracticeActivity(u).then((a) => {
            if (userRef.current?.id === u.id) setActivity(a);
          });
        }
        return { saved: true };
      } catch (e) {
        // keep the finished interview on this device and retry later: it must not be lost
        const queue = readPending(u.id).filter((r) => r.id !== report.id);
        writePending(u.id, [...queue, report]);
        return { saved: false, error: messageOf(e) };
      }
    },
    [store]
  );

  const loadReport = useCallback(
    async (interviewId: string) => {
      const u = userRef.current;
      if (!u) return null;
      const pending = readPending(u.id).find((r) => r.id === interviewId);
      if (pending) return pending;
      return store.getInterviewReport(u, interviewId);
    },
    [store]
  );

  const saveAptitude = useCallback(
    async (score: number, total: number): Promise<SaveOutcome> => {
      const u = userRef.current;
      if (!u) return { saved: false, error: 'You are not logged in.' };
      try {
        const saved = await store.saveAptitudeResult(u, score, total);
        if (userRef.current?.id === u.id) setAptitude((prev) => [saved, ...prev]);
        return { saved: true };
      } catch (e) {
        return { saved: false, error: messageOf(e) };
      }
    },
    [store]
  );

  const value: AppData = {
    storageMode: store.mode,
    authLoading,
    user,
    profile,
    interviews,
    activity,
    aptitude,
    dataLoading,
    dataError,
    signUp,
    signIn,
    signOut,
    refresh,
    saveInterviewReport,
    loadReport,
    saveAptitude,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppData must be used inside <AppDataProvider>');
  return v;
}
