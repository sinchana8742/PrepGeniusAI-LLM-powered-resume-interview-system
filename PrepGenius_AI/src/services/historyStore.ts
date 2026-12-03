import type { InterviewRecord, PracticeActivity } from './accountTypes';
import { localDateKey } from './accountTypes';

/**
 * Pure helpers that turn stored records into dashboard / profile numbers.
 * Nothing here is hard-coded or static: everything is computed from the signed-in
 * user's saved interviews and practice activity (see AppDataContext).
 */

export type { InterviewRecord } from './accountTypes';

export interface DashboardStats {
  /** every saved interview, completed or terminated */
  practiceInterviews: number;
  completedInterviews: number;
  terminatedInterviews: number;
  /** average overall score (0-10) over COMPLETED interviews, null when there is none */
  averageScore: number | null;
  totalIntegrityFlags: number;
  latest: InterviewRecord | null;
  recent: InterviewRecord[];
}

export function computeDashboardStats(records: InterviewRecord[]): DashboardStats {
  const sorted = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const completed = sorted.filter((r) => r.status === 'completed');
  const avg = completed.length
    ? Math.round((completed.reduce((s, r) => s + r.overallScore, 0) / completed.length) * 10) / 10
    : null;
  return {
    practiceInterviews: sorted.length,
    completedInterviews: completed.length,
    terminatedInterviews: sorted.length - completed.length,
    averageScore: avg,
    totalIntegrityFlags: sorted.reduce((s, r) => s + r.flagCount, 0),
    latest: sorted[0] ?? null,
    recent: sorted.slice(0, 10),
  };
}

/** day (YYYY-MM-DD) -> number of practice interviews on that day */
export function practiceCountsByDay(activity: PracticeActivity[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const a of activity) counts[a.activityDate] = (counts[a.activityDate] ?? 0) + 1;
  return counts;
}

export interface PracticeStats {
  totalPracticeDays: number;
  totalInterviews: number;
  /** consecutive practice days ending today (or yesterday, so the streak is not lost before today's practice) */
  currentStreak: number;
  longestStreak: number;
}

const addDays = (key: string, delta: number): string => {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d + delta));
};

export function computePracticeStats(counts: Record<string, number>, today: string = localDateKey()): PracticeStats {
  const days = Object.keys(counts).sort();
  const set = new Set(days);

  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let prev = '';
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }

  return {
    totalPracticeDays: days.length,
    totalInterviews: Object.values(counts).reduce((a, b) => a + b, 0),
    currentStreak: current,
    longestStreak: longest,
  };
}
