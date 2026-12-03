import React, { useEffect, useState } from 'react';
import type { InterviewEvaluationReport } from '../types';
import confetti from 'canvas-confetti';
import { EXPERIENCE_LABEL } from '../services/resumeContext';
import {
  Award,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  RotateCcw,
  FileSearch,
  Printer,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Flame,
  MessageSquare,
  Terminal,
  Target,
} from 'lucide-react';

interface EvaluationReportViewProps {
  report: InterviewEvaluationReport;
  onRetake: () => void;
  onGoToATS: () => void;
}

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? 'N/A' : n.toFixed(1));
const pct = (n: number | null | undefined) => (n === null || n === undefined ? 0 : Math.max(0, Math.min(100, n * 10)));

const formatDuration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
};

const scoreTone = (score: number) =>
  score >= 7.5
    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
    : score >= 5
    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
    : 'bg-rose-500/10 text-rose-400 border-rose-500/30';

const KIND_LABEL: Record<string, string> = {
  hr: 'HR',
  behavioral: 'BEHAVIORAL',
  technical: 'TECHNICAL',
  project: 'PROJECT',
};

const CLASS_LABEL: Record<string, string> = {
  skipped: 'Skipped',
  irrelevant: 'Irrelevant',
  incorrect: 'Incorrect',
  incomplete: 'Incomplete',
  partially_correct: 'Partially correct',
  correct_shallow: 'Correct but shallow',
  correct_detailed: 'Correct and detailed',
  excellent: 'Excellent',
};

const DIM_LABEL: Record<string, string> = {
  hr_soft_skill: 'HR / Soft',
  technical_depth: 'Technical',
  project_understanding: 'Project',
  behavioral_fit: 'Behavioral',
  communication: 'Communication',
  confidence: 'Confidence',
};

const FLAG_LABEL: Record<string, string> = {
  multiple_people: 'Multiple people',
  no_person: 'No person',
  tab_switch: 'Tab switch',
  rapid_typing: 'Rapid typing',
  screenshot: 'Screenshot',
  other_supported_integrity_event: 'Other',
};

const DimensionBar: React.FC<{ label: string; value: number | null; color: string; barColor: string }> = ({
  label,
  value,
  color,
  barColor,
}) => (
  <div className="p-3.5 rounded-xl bg-dark-950 border border-white/5 space-y-1.5">
    <span className="text-[11px] text-slate-400 flex items-center justify-between">
      {label}
      <span className={`font-bold ${color}`}>{value === null ? 'N/A' : `${fmt(value)}/10`}</span>
    </span>
    <div className="w-full h-1.5 rounded-full bg-dark-900 overflow-hidden">
      <div className={`h-full ${barColor} transition-all duration-500`} style={{ width: `${pct(value)}%` }} />
    </div>
  </div>
);

export const EvaluationReportView: React.FC<EvaluationReportViewProps> = ({ report, onRetake, onGoToATS }) => {
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(
    report.questionEvaluations[0]?.questionId || null
  );

  useEffect(() => {
    if (report.status === 'completed' && (report.hiringVerdict === 'Strong Hire' || report.hiringVerdict === 'Hire')) {
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
    }
  }, [report.hiringVerdict, report.status]);

  const getVerdictStyle = (verdict: string) => {
    switch (verdict) {
      case 'Strong Hire':
        return { badgeBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', icon: Award };
      case 'Hire':
        return { badgeBg: 'bg-blue-500/20 text-blue-400 border-blue-500/40', icon: CheckCircle2 };
      case 'Lean No-Hire':
        return { badgeBg: 'bg-amber-500/20 text-amber-400 border-amber-500/40', icon: AlertTriangle };
      default:
        return { badgeBg: 'bg-rose-500/20 text-rose-400 border-rose-500/40', icon: XCircle };
    }
  };

  const verdictStyle = getVerdictStyle(report.hiringVerdict);
  const VerdictIcon = verdictStyle.icon;
  const terminated = report.status === 'terminated';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 print:p-0 print:m-0 font-sans">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-dark-950 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#CCFF00] uppercase font-bold">
              [ INTERVIEW REPORT // {terminated ? 'TERMINATED' : 'COMPLETED'} ]
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-white font-display uppercase tracking-tight">
              {report.targetCompany} Interview Scorecard
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-dark-950 hover:bg-dark-900 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Save PDF
          </button>
          <button
            onClick={onRetake}
            className="tactile-btn px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black text-xs font-black shadow-[0_0_20px_rgba(204,255,0,0.3)] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-black" />
            New Interview
          </button>
        </div>
      </div>

      {/* Termination notice */}
      {terminated && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 flex items-start gap-3 font-mono">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-black text-rose-300 uppercase">Interview terminated</div>
            <p className="text-xs text-rose-200/90 mt-1">
              {report.terminationReason || 'Interview terminated due to multiple integrity violations.'} Scores below only
              reflect the {report.questionEvaluations.length} question(s) reached before termination.
            </p>
          </div>
        </div>
      )}

      {/* Main Verdict & Score Banner */}
      <div className="hud-panel hud-corners p-6 sm:p-10 rounded-3xl border border-white/10 relative overflow-hidden shadow-2xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className={`px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider border flex items-center gap-1.5 ${verdictStyle.badgeBg}`}>
                <VerdictIcon className="w-4 h-4" />
                VERDICT: {report.hiringVerdict}
              </span>

              <span className="px-3 py-1 rounded-md text-xs font-medium bg-dark-950 border border-white/10 text-slate-300">
                {report.targetCompany.toUpperCase()} • {report.targetRole.toUpperCase()}
              </span>

              <span className="px-3 py-1 rounded-md text-xs bg-dark-950 border border-white/10 text-[#CCFF00]">
                EXPERIENCE: {EXPERIENCE_LABEL[report.experienceLevel].toUpperCase()}
              </span>

              {report.engineSource === 'LIVE_AI' ? (
                <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  LIVE AI ({report.modelUsed || 'GEMINI'})
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1">
                  <Terminal className="w-3.5 h-3.5" />
                  LOCAL SUMMARY
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-4xl font-black text-white font-display uppercase tracking-tight">
              {report.candidateName}'s Interview Report
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl font-mono">{report.verdictSummary}</p>
          </div>

          {/* Overall Score Gauge */}
          <div className="flex items-center gap-5 self-center lg:self-auto p-5 rounded-2xl bg-dark-950 border border-white/10 shrink-0 font-mono shadow-inner">
            <div className="text-center">
              <div className="text-4xl sm:text-6xl font-black text-[#CCFF00] font-mono tracking-tighter">
                {report.overallScore.toFixed(1)}
              </div>
              <div className="text-[10px] uppercase text-slate-400 mt-0.5 font-bold">OVERALL // 10</div>
            </div>

            <div className="h-14 w-[1px] bg-white/10 mx-1"></div>

            <div className="space-y-1 text-left text-xs">
              <div className="text-slate-400">
                INTEGRITY:{' '}
                <strong className={report.integrityVerdict === 'Clean' ? 'text-emerald-400' : 'text-amber-400'}>
                  {report.integrityVerdict.toUpperCase()}
                </strong>
              </div>
              <div className="text-slate-400">
                FLAGS: <strong className="text-white">{report.integrityFlags.length}/3</strong>
              </div>
              <div className="text-slate-400">
                RED FLAGS: <strong className="text-rose-400">{report.redFlagsCount}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Interview facts */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-8 pt-6 border-t border-white/10 font-mono text-xs">
          {[
            ['STATUS', terminated ? 'TERMINATED' : 'COMPLETED'],
            ['DURATION', formatDuration(report.durationSeconds)],
            ['ATTEMPTED', `${report.questionsAttempted}/${report.questionsPlanned}`],
            ['SKIPPED', String(report.questionsSkipped)],
            ['DATE', report.timestamp],
          ].map(([k, v]) => (
            <div key={k} className="p-3 rounded-xl bg-dark-950 border border-white/5">
              <div className="text-[10px] text-slate-500 font-bold">{k}</div>
              <div className="text-slate-100 font-bold mt-0.5 break-words">{v}</div>
            </div>
          ))}
        </div>

        {/* Category scores (average of question scores) */}
        <div className="mt-6 font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">
            Category scores (average of question scores) → overall (30% HR/behavioral + 70% technical/project)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DimensionBar label="HR & BEHAVIORAL QUESTIONS" value={report.categoryScores.hrBehavioral} color="text-cyan-400" barColor="bg-cyan-400" />
            <DimensionBar label="TECHNICAL & PROJECT QUESTIONS" value={report.categoryScores.technicalProject} color="text-[#CCFF00]" barColor="bg-[#CCFF00]" />
          </div>
        </div>

        {/* Dimension scores */}
        <div className="mt-6 font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">
            Dimension scores (0–10, only questions where the dimension applies)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <DimensionBar label="HR / SOFT SKILLS" value={report.hrSoftSkillsScore} color="text-cyan-400" barColor="bg-cyan-400" />
            <DimensionBar label="TECHNICAL DEPTH" value={report.technicalDepthScore} color="text-[#CCFF00]" barColor="bg-[#CCFF00]" />
            <DimensionBar label="PROJECT UNDERSTANDING" value={report.projectUnderstandingScore} color="text-purple-400" barColor="bg-purple-400" />
            <DimensionBar label="BEHAVIORAL FIT" value={report.behavioralFitScore} color="text-amber-400" barColor="bg-amber-400" />
            <DimensionBar label="COMMUNICATION" value={report.communicationStructureScore} color="text-sky-400" barColor="bg-sky-400" />
            <DimensionBar label="CONFIDENCE" value={report.confidenceDeliveryScore} color="text-pink-400" barColor="bg-pink-400" />
          </div>
        </div>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="hud-panel p-6 rounded-2xl border-rose-500/30 space-y-4">
          <div className="flex items-center gap-2 text-rose-400 text-xs font-mono font-bold uppercase tracking-wider">
            <Flame className="w-4 h-4" />
            <span>// WEAKNESSES</span>
          </div>

          <ul className="space-y-2.5">
            {report.criticalWeaknesses.map((weakness, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-rose-200/90 leading-relaxed font-mono">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{weakness}</span>
              </li>
            ))}
          </ul>

          <div className="p-3 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>FILLER WORDS: <strong className="text-white">{report.fillerWordsEstimate}</strong></span>
            <span>VAGUE ANSWERS: <strong className="text-rose-400">{report.vagueAnswersCount}</strong></span>
          </div>
        </div>

        <div className="hud-panel p-6 rounded-2xl border-emerald-500/30 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4" />
            <span>// STRENGTHS</span>
          </div>

          <ul className="space-y-2.5">
            {report.topStrengths.map((strength, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed font-mono">
                <CheckCircle2 className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5" />
                <span>{strength}</span>
              </li>
            ))}
          </ul>

          <div className="p-3 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between text-xs font-mono text-slate-300">
            <span>RESUME OPTIMIZER:</span>
            <button
              onClick={onGoToATS}
              className="text-xs font-bold text-[#CCFF00] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <FileSearch className="w-3.5 h-3.5" />
              Tune Resume (ATS)
            </button>
          </div>
        </div>
      </div>

      {/* Missed technical points (overall) */}
      {report.missedTechnicalPoints.length > 0 && (
        <div className="hud-panel p-6 rounded-2xl border border-amber-500/25 space-y-3 font-mono">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <Target className="w-4 h-4" />
            <span>// MISSED TECHNICAL POINTS</span>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {report.missedTechnicalPoints.map((p, i) => (
              <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                <span className="text-amber-400">•</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Question-by-question */}
      <div className="space-y-4">
        <h3 className="text-lg font-black text-white uppercase tracking-wider font-display flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#CCFF00]" />
          Question-by-Question Evaluation
        </h3>

        <div className="space-y-3">
          {report.questionEvaluations.map((ev) => {
            const isExpanded = expandedQuestionId === ev.questionId;
            return (
              <div key={ev.questionId} className="hud-panel rounded-2xl border border-white/10 overflow-hidden transition-all">
                <div
                  onClick={() => setExpandedQuestionId(isExpanded ? null : ev.questionId)}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/5 transition-all font-mono"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="w-7 h-7 rounded-md bg-dark-950 border border-white/15 text-xs font-bold text-[#CCFF00] flex items-center justify-center shrink-0">
                      {String(ev.questionNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">"{ev.questionText}"</p>
                      <p className="text-[10px] text-slate-500 uppercase mt-0.5">
                        {KIND_LABEL[ev.questionKind]} • {ev.difficulty} • {CLASS_LABEL[ev.answerClass]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${scoreTone(ev.score)}`}>
                      {ev.score.toFixed(1)}/10
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-6 pt-2 space-y-4 border-t border-white/5 bg-dark-950/80 font-mono">
                    {ev.skipped ? (
                      <div className="p-3.5 rounded-xl bg-dark-900 border border-white/5 text-xs text-slate-300">
                        {ev.feedback}
                      </div>
                    ) : (
                      <>
                        <div className="p-3.5 rounded-xl bg-dark-900 border border-white/5 space-y-1">
                          <div className="text-[10px] text-slate-500 uppercase font-bold">YOUR ANSWER (TRANSCRIPT):</div>
                          <p className="text-xs text-slate-300 italic leading-relaxed">"{ev.candidateTranscript}"</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {Object.entries(ev.scores)
                            .filter(([, v]) => v > 0)
                            .map(([k, v]) => (
                              <span key={k} className="text-[10px] px-2 py-1 rounded bg-dark-900 border border-white/10 text-slate-300">
                                {DIM_LABEL[k]}: <strong className="text-white">{v.toFixed(1)}</strong>
                              </span>
                            ))}
                        </div>

                        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                          <div className="text-[10px] font-bold text-slate-300 uppercase">WHY THIS SCORE:</div>
                          <p className="text-xs text-slate-200 leading-relaxed">{ev.feedback}</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                            <div className="text-[10px] font-bold text-emerald-400 uppercase mb-1">STRENGTHS</div>
                            {ev.strengths.length ? (
                              <ul className="space-y-1">
                                {ev.strengths.map((s, i) => (
                                  <li key={i} className="text-[11px] text-slate-300">• {s}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[11px] text-slate-500">None identified.</p>
                            )}
                          </div>
                          <div className="p-3.5 rounded-xl bg-rose-500/5 border border-rose-500/20">
                            <div className="text-[10px] font-bold text-rose-400 uppercase mb-1">WEAKNESSES</div>
                            {ev.weaknesses.length ? (
                              <ul className="space-y-1">
                                {ev.weaknesses.map((s, i) => (
                                  <li key={i} className="text-[11px] text-rose-200/90">• {s}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[11px] text-slate-500">None identified.</p>
                            )}
                          </div>
                        </div>

                        {ev.missedTechnicalPoints.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20">
                            <div className="text-[10px] font-bold text-amber-400 uppercase mb-1">MISSED TECHNICAL POINTS</div>
                            <ul className="space-y-1">
                              {ev.missedTechnicalPoints.map((s, i) => (
                                <li key={i} className="text-[11px] text-slate-300">• {s}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="p-4 rounded-xl bg-[#CCFF00]/5 border border-[#CCFF00]/30 space-y-2">
                          <div className="text-[10px] font-bold text-[#CCFF00] uppercase flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            MODEL ANSWER (REFERENCE, NOT THE ONLY CORRECT ANSWER):
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">{ev.modelAnswer}</p>
                        </div>

                        <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/25 space-y-1">
                          <div className="text-[10px] font-bold text-purple-300 uppercase">IMPROVEMENT PLAN:</div>
                          <p className="text-xs text-slate-200 leading-relaxed">{ev.improvementPlan}</p>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {report.questionEvaluations.length === 0 && (
            <div className="hud-panel p-5 rounded-2xl border border-white/10 text-xs text-slate-400 font-mono">
              No question was answered before the interview ended.
            </div>
          )}
        </div>
      </div>

      {/* Integrity audit */}
      <div className="hud-panel p-6 rounded-2xl border border-white/10 space-y-4 font-mono">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#CCFF00]" />
            <span>// INTEGRITY AUDIT</span>
          </div>
          <span className="text-xs text-slate-400">
            FLAGS: <strong className="text-[#CCFF00]">{report.integrityFlags.length}/3</strong> • {report.integrityVerdict.toUpperCase()}
          </span>
        </div>

        {report.integrityFlags.length === 0 ? (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#CCFF00]" />
            <span>Clean session: no integrity flags were recorded.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {report.integrityFlags.map((flag, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-300 min-w-0">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold shrink-0">
                    {FLAG_LABEL[flag.type] ?? flag.type}
                  </span>
                  <span className="truncate">{flag.description}</span>
                </div>
                <span className="text-slate-500 text-[10px] shrink-0">{new Date(flag.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Improvement plan */}
      <div className="hud-panel p-6 rounded-2xl border border-purple-500/20 space-y-4 font-mono">
        <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider">
          <Calendar className="w-4 h-4" />
          <span>// 14-DAY IMPROVEMENT PLAN</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {report.fourteenDayPlan.map((plan, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-dark-950 border border-white/5 space-y-1 hover:border-purple-500/40 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#CCFF00]">{plan.day}</span>
                <span className="text-[9px] uppercase px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/30 font-bold">
                  {plan.focus}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed pt-1">{plan.task}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom CTAs */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4 print:hidden font-mono">
        <button
          onClick={onRetake}
          className="tactile-btn w-full sm:w-auto px-8 py-4 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-black text-xs shadow-[0_0_25px_rgba(204,255,0,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-black" />
          <span>START ANOTHER INTERVIEW</span>
        </button>

        <button
          onClick={onGoToATS}
          className="tactile-btn w-full sm:w-auto px-8 py-4 rounded-xl bg-dark-950 border border-white/10 hover:border-cyan-400/50 text-slate-200 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <FileSearch className="w-4 h-4 text-cyan-400" />
          <span>TUNE RESUME IN ATS SCANNER</span>
        </button>
      </div>
    </div>
  );
};
