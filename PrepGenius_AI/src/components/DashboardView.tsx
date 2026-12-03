import React, { useMemo } from 'react';
import { BarChart3, ShieldAlert, Trophy, Video, Activity, CalendarCheck, Flame, Brain, User } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { PracticeCalendar } from './PracticeCalendar';
import { InterviewHistory } from './InterviewHistory';
import { computeDashboardStats, computePracticeStats, practiceCountsByDay } from '../services/historyStore';
import { formatDuration, formatLongDate, formatScore } from '../services/format';

interface DashboardViewProps {
  onOpenReport: (interviewId: string) => Promise<void>;
  onStartInterview: () => void;
  onOpenAptitude: () => void;
  onOpenProfile: () => void;
}

const tone = (score: number) => (score >= 7.5 ? 'text-emerald-400' : score >= 5 ? 'text-amber-400' : 'text-rose-400');

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string; sub?: string }> = ({ icon, label, value, sub }) => (
  <div className="hud-panel p-5 rounded-2xl border border-white/10 font-mono space-y-2">
    <div className="flex items-center gap-2 text-[11px] text-slate-400 uppercase font-bold tracking-wider">
      {icon}
      <span>{label}</span>
    </div>
    <div className="text-3xl font-black text-white">{value}</div>
    {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
  </div>
);

/** Everything on this page is computed from the signed-in user's stored records. */
export const DashboardView: React.FC<DashboardViewProps> = ({ onOpenReport, onStartInterview, onOpenAptitude, onOpenProfile }) => {
  const { user, profile, interviews, activity, aptitude, dataLoading, dataError, refresh } = useAppData();

  const stats = useMemo(() => computeDashboardStats(interviews), [interviews]);
  const counts = useMemo(() => practiceCountsByDay(activity), [activity]);
  const practice = useMemo(() => computePracticeStats(counts), [counts]);

  const firstName = (profile?.full_name || user?.fullName || '').split(' ')[0];
  const bestAptitude = aptitude.length ? Math.max(...aptitude.map((a) => a.percentage)) : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-[#CCFF00] font-bold uppercase">[ DASHBOARD // YOUR PROGRESS ]</div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-display uppercase tracking-tight">
            {firstName ? `Welcome back, ${firstName}` : 'Interview Dashboard'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono">
          <button onClick={onOpenProfile} className="px-3.5 py-2 rounded-xl bg-dark-950 border border-white/10 hover:border-[#CCFF00]/50 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer">
            <User className="w-3.5 h-3.5" /> Profile
          </button>
          <button onClick={onOpenAptitude} className="px-3.5 py-2 rounded-xl bg-dark-950 border border-white/10 hover:border-[#CCFF00]/50 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer">
            <Brain className="w-3.5 h-3.5" /> Aptitude
          </button>
          <button onClick={onStartInterview} className="tactile-btn px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black text-xs font-black flex items-center gap-1.5 cursor-pointer">
            <Video className="w-3.5 h-3.5" /> New Interview
          </button>
        </div>
      </div>

      {dataError && (
        <div role="alert" className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-amber-200 flex items-center justify-between gap-3">
          <span>Could not load your data: {dataError}</span>
          <button onClick={() => void refresh()} className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 font-bold cursor-pointer">
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={<Activity className="w-4 h-4 text-[#CCFF00]" />} label="Practice Interviews" value={String(stats.practiceInterviews)} sub={`${stats.completedInterviews} completed • ${stats.terminatedInterviews} terminated`} />
        <StatCard icon={<Trophy className="w-4 h-4 text-amber-400" />} label="Average Score" value={stats.averageScore === null ? '—' : `${stats.averageScore.toFixed(1)}/10`} sub="completed interviews only" />
        <StatCard icon={<CalendarCheck className="w-4 h-4 text-cyan-400" />} label="Practice Days" value={String(practice.totalPracticeDays)} sub={`${practice.totalInterviews} interview${practice.totalInterviews === 1 ? '' : 's'} in total`} />
        <StatCard icon={<Flame className="w-4 h-4 text-orange-400" />} label="Current Streak" value={`${practice.currentStreak}d`} sub={`longest ${practice.longestStreak}d`} />
        <StatCard icon={<ShieldAlert className="w-4 h-4 text-rose-400" />} label="Aptitude Best" value={bestAptitude === null ? '—' : `${bestAptitude}%`} sub={`${aptitude.length} attempt${aptitude.length === 1 ? '' : 's'}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <PracticeCalendar counts={counts} />
        </div>

        <div className="lg:col-span-3 space-y-6">
          {stats.latest ? (
            <div className="hud-panel p-6 rounded-2xl border border-[#CCFF00]/25 font-mono space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#CCFF00] uppercase tracking-wider">
                <BarChart3 className="w-4 h-4" />
                <span>// LATEST RESULT</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-white font-bold">{stats.latest.targetRole}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {formatLongDate(stats.latest.practiceDate || stats.latest.createdAt)} • {stats.latest.verdict} •{' '}
                    {stats.latest.status === 'terminated' ? 'TERMINATED' : 'COMPLETED'} • {stats.latest.questionsAttempted} answered,{' '}
                    {stats.latest.questionsSkipped} skipped • {formatDuration(stats.latest.durationSeconds)}
                  </div>
                  {stats.latest.terminationReason && <div className="text-xs text-rose-300 mt-1">{stats.latest.terminationReason}</div>}
                </div>
                <div className="flex items-center gap-4">
                  <div className={`text-4xl font-black ${tone(stats.latest.overallScore)}`}>
                    {stats.latest.overallScore.toFixed(1)}
                    <span className="text-base text-slate-500">/10</span>
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500">{formatScore(stats.latest.overallScore)}</div>
            </div>
          ) : (
            <div className="hud-panel p-8 rounded-2xl border border-white/10 text-center font-mono space-y-3">
              <p className="text-sm text-slate-300">
                {dataLoading ? 'Loading your results...' : 'No interviews yet. Your results and statistics appear here after your first interview.'}
              </p>
              {!dataLoading && (
                <button onClick={onStartInterview} className="px-4 py-2 rounded-xl bg-[#CCFF00] text-black text-xs font-black cursor-pointer">
                  Start your first interview
                </button>
              )}
            </div>
          )}

          <div className="hud-panel p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono font-bold text-white uppercase tracking-wider">Recent interviews</div>
              {interviews.length > 3 && (
                <button onClick={onOpenProfile} className="text-xs font-mono font-bold text-[#CCFF00] hover:underline cursor-pointer">
                  See all →
                </button>
              )}
            </div>
            <InterviewHistory records={interviews} loading={dataLoading} onViewReport={onOpenReport} limit={3} />
          </div>
        </div>
      </div>
    </div>
  );
};
