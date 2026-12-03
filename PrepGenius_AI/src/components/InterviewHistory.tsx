import React, { useState } from 'react';
import { CheckCircle2, XOctagon, Clock, FileText, Loader2 } from 'lucide-react';
import type { InterviewRecord } from '../services/accountTypes';
import { formatDuration, formatLongDate, formatScore } from '../services/format';

interface InterviewHistoryProps {
  records: InterviewRecord[];
  loading?: boolean;
  /** opens the saved full report; may throw, the message is shown on the row */
  onViewReport: (interviewId: string) => Promise<void>;
  emptyText?: string;
  limit?: number;
}

const tone = (score: number) => (score >= 7.5 ? 'text-emerald-400' : score >= 5 ? 'text-amber-400' : 'text-rose-400');

export const InterviewHistory: React.FC<InterviewHistoryProps> = ({
  records,
  loading,
  onViewReport,
  emptyText = 'No interviews yet. Your completed and terminated interviews will appear here.',
  limit,
}) => {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [errorById, setErrorById] = useState<Record<string, string>>({});

  const shown = limit ? records.slice(0, limit) : records;

  const open = async (id: string) => {
    setOpeningId(id);
    setErrorById((e) => ({ ...e, [id]: '' }));
    try {
      await onViewReport(id);
    } catch (e) {
      setErrorById((prev) => ({ ...prev, [id]: e instanceof Error ? e.message : 'Could not open this report.' }));
    } finally {
      setOpeningId(null);
    }
  };

  if (loading && !records.length) {
    return <div className="text-xs text-slate-400 font-mono p-4">Loading your interview history...</div>;
  }
  if (!shown.length) {
    return <div className="text-xs text-slate-400 font-mono p-4 border border-white/10 rounded-xl bg-dark-950">{emptyText}</div>;
  }

  return (
    <ul className="space-y-3 font-mono">
      {shown.map((r) => {
        const terminated = r.status === 'terminated';
        const asked = r.questionsAttempted + r.questionsSkipped;
        return (
          <li key={r.id} className="p-4 rounded-xl bg-dark-950 border border-white/10 hover:border-white/20 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="text-sm font-bold text-white">{formatLongDate(r.practiceDate || r.createdAt)}</div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                  <span>
                    Score: <strong className={tone(r.overallScore)}>{formatScore(r.overallScore)}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Duration: <strong className="text-slate-200">{formatDuration(r.durationSeconds)}</strong>
                  </span>
                  <span>
                    Questions: <strong className="text-slate-200">{asked}</strong>
                    {r.questionsSkipped > 0 && <span className="text-slate-500"> ({r.questionsSkipped} skipped)</span>}
                  </span>
                  <span>
                    Flags: <strong className="text-slate-200">{r.flagCount}/3</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {terminated ? (
                    <span className="px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 font-bold flex items-center gap-1">
                      <XOctagon className="w-3 h-3" /> Terminated
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Completed
                    </span>
                  )}
                  <span className="text-slate-500">{r.targetRole}</span>
                </div>
                {terminated && (
                  <div className="text-[11px] text-rose-300">
                    Reason: {r.flagCount >= 3 ? `${r.flagCount} integrity flags detected` : r.terminationReason || 'Terminated'}
                  </div>
                )}
                {errorById[r.id] && <div className="text-[11px] text-amber-300">{errorById[r.id]}</div>}
              </div>

              <button
                onClick={() => open(r.id)}
                disabled={openingId === r.id}
                className="shrink-0 px-4 py-2 rounded-xl bg-dark-900 border border-white/10 hover:border-[#CCFF00]/50 text-xs font-bold text-slate-200 hover:text-white disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {openingId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-[#CCFF00]" />}
                View Report
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
