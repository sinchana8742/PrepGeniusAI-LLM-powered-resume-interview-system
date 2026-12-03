import React, { useEffect, useMemo } from 'react';
import { LogOut, Mail, CalendarClock, Flame, Activity, Trophy, CalendarCheck, Brain, History } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { PracticeCalendar } from './PracticeCalendar';
import { InterviewHistory } from './InterviewHistory';
import { computeDashboardStats, computePracticeStats, practiceCountsByDay } from '../services/historyStore';
import { formatLongDate, formatScore, initialsOf } from '../services/format';

interface ProfileViewProps {
  /** 'history' scrolls straight to the interview history section */
  section?: 'profile' | 'history';
  onViewReport: (interviewId: string) => Promise<void>;
  onStartInterview: () => void;
  onOpenAptitude: () => void;
  onLoggedOut: () => void;
}

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string; sub?: string }> = ({ icon, label, value, sub }) => (
  <div className="p-4 rounded-2xl bg-dark-950 border border-white/10 font-mono space-y-1.5">
    <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
      {icon}
      <span>{label}</span>
    </div>
    <div className="text-2xl font-black text-white">{value}</div>
    {sub && <div className="text-[10px] text-slate-500">{sub}</div>}
  </div>
);

export const ProfileView: React.FC<ProfileViewProps> = ({ section = 'profile', onViewReport, onStartInterview, onOpenAptitude, onLoggedOut }) => {
  const { user, profile, interviews, activity, aptitude, dataLoading, dataError, refresh, signOut, storageMode } = useAppData();

  const stats = useMemo(() => computeDashboardStats(interviews), [interviews]);
  const counts = useMemo(() => practiceCountsByDay(activity), [activity]);
  const practice = useMemo(() => computePracticeStats(counts), [counts]);

  useEffect(() => {
    if (section === 'history') document.getElementById('interview-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [section]);

  if (!user) return null;
  const fullName = profile?.full_name || user.fullName || user.email;
  const email = profile?.email || user.email;
  const created = profile?.created_at || user.createdAt;
  const bestAptitude = aptitude.length ? Math.max(...aptitude.map((a) => a.percentage)) : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 font-sans">
      {/* Account header */}
      <div className="hud-panel hud-corners p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-2xl bg-[#CCFF00]/10 border border-[#CCFF00]/40 text-[#CCFF00] flex items-center justify-center text-xl font-black font-mono shrink-0">
            {initialsOf(fullName)}
          </div>
          <div className="min-w-0 font-mono">
            <div className="text-xs text-[#CCFF00] font-bold uppercase">[ PROFILE ]</div>
            <h1 className="text-2xl font-black text-white font-display truncate">{fullName}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 mt-1">
              <span className="flex items-center gap-1.5 truncate">
                <Mail className="w-3.5 h-3.5" /> {email}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5" /> Member since {formatLongDate(created)}
              </span>
            </div>
            {storageMode === 'local' && <div className="text-[10px] text-amber-300 mt-1">Demo mode: data is stored in this browser only.</div>}
          </div>
        </div>
        <button
          onClick={async () => {
            await signOut();
            onLoggedOut();
          }}
          className="px-4 py-2.5 rounded-xl bg-dark-950 border border-white/10 hover:border-rose-400/50 text-xs font-mono font-bold text-slate-300 hover:text-rose-300 flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Log out
        </button>
      </div>

      {dataError && (
        <div role="alert" className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-amber-200 flex items-center justify-between gap-3">
          <span>Could not load your data: {dataError}</span>
          <button onClick={() => void refresh()} className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 font-bold cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={<Activity className="w-3.5 h-3.5 text-[#CCFF00]" />} label="Practice interviews" value={String(stats.practiceInterviews)} sub={`${stats.completedInterviews} completed • ${stats.terminatedInterviews} terminated`} />
        <Stat icon={<Trophy className="w-3.5 h-3.5 text-amber-400" />} label="Average score" value={stats.averageScore === null ? '—' : `${stats.averageScore.toFixed(1)}/10`} sub="completed interviews" />
        <Stat icon={<CalendarCheck className="w-3.5 h-3.5 text-cyan-400" />} label="Practice days" value={String(practice.totalPracticeDays)} sub={`longest streak ${practice.longestStreak} day${practice.longestStreak === 1 ? '' : 's'}`} />
        <Stat icon={<Flame className="w-3.5 h-3.5 text-orange-400" />} label="Current streak" value={`${practice.currentStreak} day${practice.currentStreak === 1 ? '' : 's'}`} sub="consecutive practice days" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <PracticeCalendar counts={counts} />

          <div className="hud-panel p-5 rounded-2xl border border-white/10 font-mono space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
              <Brain className="w-4 h-4 text-purple-400" /> Aptitude practice
            </div>
            {aptitude.length ? (
              <div className="text-xs text-slate-300 space-y-1">
                <div>
                  Attempts: <strong className="text-white">{aptitude.length}</strong> • Best: <strong className="text-emerald-400">{bestAptitude}%</strong>
                </div>
                <div className="text-slate-500">
                  Latest: {aptitude[0].score}/{aptitude[0].totalQuestions} ({aptitude[0].percentage}%) on {formatLongDate(aptitude[0].practiceDate)}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No aptitude attempts yet.</p>
            )}
            <button onClick={onOpenAptitude} className="text-xs font-bold text-[#CCFF00] hover:underline cursor-pointer">
              Go to Aptitude →
            </button>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <div className="hud-panel p-5 rounded-2xl border border-white/10 font-mono space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
              <Activity className="w-4 h-4 text-[#CCFF00]" /> Recent interview activity
            </div>
            {stats.recent.length === 0 ? (
              <div className="text-xs text-slate-400 space-y-2">
                <p>You have not practiced yet.</p>
                <button onClick={onStartInterview} className="px-3 py-1.5 rounded-lg bg-[#CCFF00] text-black font-black cursor-pointer">
                  Start your first interview
                </button>
              </div>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {stats.recent.slice(0, 3).map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-dark-950 border border-white/5">
                    <span className="text-slate-300">{formatLongDate(r.practiceDate || r.createdAt)}</span>
                    <span className={r.status === 'terminated' ? 'text-rose-300' : 'text-emerald-300'}>{r.status === 'terminated' ? 'Terminated' : 'Completed'}</span>
                    <strong className="text-white">{formatScore(r.overallScore)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <section id="interview-history" className="hud-panel p-5 rounded-2xl border border-white/10 space-y-4 scroll-mt-24">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-white uppercase tracking-wider">
              <History className="w-4 h-4 text-[#CCFF00]" /> Interview history
            </div>
            <InterviewHistory records={interviews} loading={dataLoading} onViewReport={onViewReport} />
          </section>
        </div>
      </div>
    </div>
  );
};
