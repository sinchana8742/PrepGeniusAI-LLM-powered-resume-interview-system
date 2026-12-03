import React, { useState } from 'react';
import {
  Upload,
  CheckCircle,
  Copy,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  Zap,
  Target,
  Terminal,
} from 'lucide-react';
import type { ATSReport } from '../types';
import { extractTextFromPDF } from '../services/pdfParser';
import { analyzeResumeATS } from '../services/geminiService';

interface ATSScannerViewProps {
  onStartInterviewWithResume: (resumeText: string, targetRole: string, targetCompany: string) => void;
}

export const ATSScannerView: React.FC<ATSScannerViewProps> = ({ onStartInterviewWithResume }) => {
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [targetRole, setTargetRole] = useState('Full Stack Software Engineer');
  const [targetCompany, setTargetCompany] = useState('Google');
  const [jobDescription, setJobDescription] = useState('');

  const [isParsing, setIsParsing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [atsReport, setAtsReport] = useState<ATSReport | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const [parseError, setParseError] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setParseError('');
    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const extracted = await extractTextFromPDF(file);
        if (extracted.text && extracted.text.trim()) {
          setResumeText(extracted.text);
          setResumeFileName(file.name);
          if (extracted.suggestedRole) {
            setTargetRole(extracted.suggestedRole);
          }
        } else {
          setParseError('Could not automatically parse text from PDF. You can paste your resume text in the box below.');
        }
      } else {
        const text = await file.text();
        setResumeText(text);
        setResumeFileName(file.name);
      }
    } catch (err: any) {
      console.error('File parsing error:', err);
      setParseError(err.message || 'Error processing file. Please paste resume text directly.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim()) return;

    setIsAnalyzing(true);
    try {
      const report = await analyzeResumeATS(
        resumeText,
        targetRole,
        targetCompany,
        jobDescription
      );
      setAtsReport(report);
    } catch (err) {
      console.error('ATS audit error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[#CCFF00]';
    if (score >= 65) return 'text-amber-400';
    return 'text-rose-400';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 font-sans">
      
      {/* Header */}
      <div className="text-center sm:text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono font-bold uppercase tracking-wider mb-2">
          <Terminal className="w-3.5 h-3.5" />
          [ ATS DIAGNOSTIC // GOOGLE XYZ REWRITER ]
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white font-display uppercase tracking-tight">
          Applicant Tracking System Scanner
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl font-mono">
          Beat Workday, Greenhouse, and Lever filters. Detect missing hard skills and convert weak bullet points into quantified metrics.
        </p>
      </div>

      {/* Input Form & PDF Uploader */}
      <div className="hud-panel hud-corners p-6 sm:p-10 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden font-mono">
        <form onSubmit={handleRunAudit} className="space-y-6">
          
          <div className="space-y-4">
            {/* Target Role with Quick Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#CCFF00]" />
                  TARGET ROLE (ANY ROLE)
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Type freely or choose suggestion</span>
              </div>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Backend Engineer, AI Research Scientist, Mobile Lead..."
                className="w-full px-4 py-3 bg-dark-950 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#CCFF00] font-sans"
              />
              {/* Role Suggestions */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  'Full Stack Engineer',
                  'Backend Engineer',
                  'Frontend Engineer',
                  'AI / ML Engineer',
                  'DevOps / SRE',
                  'System Architect',
                  'Product Manager',
                ].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setTargetRole(role)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                      targetRole === role
                        ? 'bg-[#CCFF00]/15 text-[#CCFF00] border-[#CCFF00]/50'
                        : 'bg-dark-900/80 text-slate-400 border-white/5 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Company with Quick Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                  TARGET COMPANY (ANY COMPANY)
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Any tech company, startup, or enterprise</span>
              </div>
              <input
                type="text"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                placeholder="e.g. Google, Meta, Stripe, OpenAI, Anthropic, or Any Custom Startup..."
                className="w-full px-4 py-3 bg-dark-950 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#CCFF00] font-sans"
              />
              {/* Company Suggestions */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  'Google',
                  'Meta',
                  'Amazon',
                  'Microsoft',
                  'Apple',
                  'Stripe',
                  'OpenAI',
                  'Netflix',
                  'Uber',
                  'Custom Startup',
                ].map((comp) => (
                  <button
                    key={comp}
                    type="button"
                    onClick={() => setTargetCompany(comp)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                      targetCompany === comp
                        ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/50'
                        : 'bg-dark-900/80 text-slate-400 border-white/5 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    {comp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Upload Dropzone */}
          <div className="space-y-3">
            <div className="relative border-2 border-dashed border-white/15 hover:border-[#CCFF00]/50 rounded-2xl p-7 text-center transition-all bg-dark-950 group">
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-dark-900 border border-white/10 flex items-center justify-center text-[#CCFF00] mb-3 group-hover:scale-110 group-hover:border-[#CCFF00] transition-all">
                  <Upload className="w-6 h-6" />
                </div>
                {isParsing ? (
                  <p className="text-xs text-[#CCFF00] animate-pulse font-bold">
                    [ EXTRACTING PDF RESUME TEXT... ]
                  </p>
                ) : resumeFileName ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-[#CCFF00]">
                    <CheckCircle className="w-4 h-4" />
                    <span>LOADED: {resumeFileName}</span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-slate-200">
                      UPLOAD RESUME PDF OR DRAG & DROP
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Text-based PDF or TXT
                    </p>
                  </>
                )}
              </div>
            </div>

            {parseError && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Resume Text Box */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>RESUME CONTENT PREVIEW</span>
                {resumeText && (
                  <span className="text-[#CCFF00]">
                    {resumeText.split(/\s+/).length} words extracted
                  </span>
                )}
              </div>
              <textarea
                rows={3}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Or paste your raw resume text directly here..."
                className="w-full px-4 py-2.5 bg-dark-950 border border-white/10 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-[#CCFF00]"
              />
            </div>

            {/* Target Job Description */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 flex items-center justify-between">
                <span>TARGET JOB DESCRIPTION SPEC (OPTIONAL)</span>
              </label>
              <textarea
                rows={2}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description for exact keyword matching..."
                className="w-full px-4 py-2 bg-dark-950 border border-white/10 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-[#CCFF00]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!resumeText.trim() || isAnalyzing}
            className={`tactile-btn w-full py-4 rounded-xl font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2 ${
              resumeText.trim() && !isAnalyzing
                ? 'bg-[#CCFF00] hover:bg-[#b8e600] text-black shadow-[0_0_25px_rgba(204,255,0,0.35)] cursor-pointer'
                : 'bg-dark-900 text-slate-600 border border-white/5 cursor-not-allowed'
            }`}
          >
            <Sparkles className={`w-4 h-4 ${isAnalyzing ? 'animate-spin text-black' : ''}`} />
            <span>{isAnalyzing ? 'AUDITING RESUME AGAINST ATS ALGORITHMS...' : 'RUN DEEP ATS AUDIT'}</span>
          </button>
        </form>
      </div>

      {/* ATS Report Results Section */}
      {atsReport && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          <div className="hud-panel hud-corners p-6 sm:p-10 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              
              <div className="space-y-2 flex-1 font-mono">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-dark-950 border border-white/10 text-[#CCFF00]">
                    TARGET: {targetCompany.toUpperCase()} • {targetRole.toUpperCase()}
                  </div>
                  {atsReport.engineSource === 'LIVE_AI' ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      LIVE AI AUDIT ({atsReport.modelUsed || 'GEMINI'})
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-amber-500/10 border border-amber-500/30 text-amber-300">
                      <Terminal className="w-3.5 h-3.5" />
                      LOCAL ADAPTIVE AUDIT
                    </div>
                  )}
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-white font-display uppercase tracking-tight">
                  ATS Parseability Scorecard
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {atsReport.executiveSummary}
                </p>
              </div>

              {/* Score Badge */}
              <div className="flex items-center gap-5 self-center lg:self-auto p-5 rounded-2xl bg-dark-950 border border-white/10 shrink-0 font-mono shadow-inner">
                <div className="text-center">
                  <div className={`text-4xl sm:text-6xl font-black font-mono tracking-tighter ${getScoreColor(atsReport.overallAtsScore)}`}>
                    {atsReport.overallAtsScore}
                  </div>
                  <div className="text-[10px] uppercase text-slate-400 mt-1 font-bold">
                    ATS MATCH // 100
                  </div>
                </div>

                <div className="h-14 w-[1px] bg-white/10 mx-1"></div>

                <div className="text-xs space-y-1">
                  <div className="text-slate-400">
                    PARSEABILITY: <strong className="text-white">{atsReport.parseabilityScore}%</strong>
                  </div>
                  <div className="text-slate-400">
                    METRICS IMPACT: <strong className="text-[#CCFF00]">{atsReport.impactQuantificationScore}%</strong>
                  </div>
                  <div className="text-slate-400">
                    KEYWORDS: <strong className="text-cyan-400">{atsReport.keywordMatchScore}%</strong>
                  </div>
                </div>
              </div>

            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 pt-6 border-t border-white/10 font-mono">
              <div className="p-3 rounded-xl bg-dark-950 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400 flex justify-between">
                  PARSEABILITY <strong className="text-white">{atsReport.parseabilityScore}%</strong>
                </span>
                <div className="w-full h-1.5 rounded-full bg-dark-900">
                  <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${atsReport.parseabilityScore}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-dark-950 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400 flex justify-between">
                  METRICS IMPACT <strong className="text-[#CCFF00]">{atsReport.impactQuantificationScore}%</strong>
                </span>
                <div className="w-full h-1.5 rounded-full bg-dark-900">
                  <div className="h-full bg-[#CCFF00] rounded-full" style={{ width: `${atsReport.impactQuantificationScore}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-dark-950 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400 flex justify-between">
                  FORMATTING <strong className="text-white">{atsReport.formattingScore}%</strong>
                </span>
                <div className="w-full h-1.5 rounded-full bg-dark-900">
                  <div className="h-full bg-purple-400 rounded-full" style={{ width: `${atsReport.formattingScore}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-dark-950 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400 flex justify-between">
                  KEYWORDS <strong className="text-white">{atsReport.keywordMatchScore}%</strong>
                </span>
                <div className="w-full h-1.5 rounded-full bg-dark-900">
                  <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${atsReport.keywordMatchScore}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Keywords Match & Gap Heatmap */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono">
            
            <div className="hud-panel p-6 rounded-2xl border-emerald-500/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <CheckCircle className="w-4 h-4" />
                <span>// DETECTED TARGET KEYWORDS ({atsReport.matchedKeywords.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {atsReport.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-xs font-medium"
                  >
                    ✓ {kw}
                  </span>
                ))}
              </div>
            </div>

            <div className="hud-panel p-6 rounded-2xl border-rose-500/30 space-y-3">
              <div className="flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>// CRITICAL MISSING KEYWORDS ({atsReport.missingKeywords.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {atsReport.missingKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/30 text-xs font-medium"
                  >
                    + {kw}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 pt-1">
                💡 Add these terms directly to your experience bullets to satisfy automated ATS filters.
              </p>
            </div>

          </div>

          {/* AI Bullet Point Rewrites */}
          <div className="space-y-4 font-mono">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white uppercase tracking-wider font-display flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#CCFF00]" />
                Google XYZ Formula Bullet Rewriter
              </h3>
            </div>

            <div className="space-y-4">
              {atsReport.bulletPointFixes.map((fix, idx) => (
                <div
                  key={idx}
                  className="hud-panel p-5 rounded-2xl border border-white/10 space-y-3 relative group hover:border-[#CCFF00]/40 transition-all"
                >
                  <div className="p-3 rounded-xl bg-dark-950 border border-rose-500/25 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-rose-400">
                      ❌ ORIGINAL WEAK BULLET:
                    </span>
                    <p className="text-xs text-slate-300">
                      "{fix.original}"
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-dark-950 border border-[#CCFF00]/40 space-y-1.5 relative">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-[#CCFF00] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        ✓ IMPROVED QUANTIFIED BULLET:
                      </span>
                      <button
                        onClick={() => copyToClipboard(fix.improved, idx)}
                        className="px-2.5 py-1 rounded-lg bg-dark-900 border border-white/10 hover:border-[#CCFF00] text-[11px] text-slate-300 hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3 text-[#CCFF00]" />
                        <span>{copiedIndex === idx ? 'COPIED!' : 'COPY'}</span>
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm font-bold text-slate-100 leading-relaxed">
                      "{fix.improved}"
                    </p>

                    <div className="pt-1 text-[11px] text-slate-400">
                      <strong>Rationale:</strong> {fix.reason} • <span className="text-[#CCFF00]">Metric: {fix.metricAdded}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Bridge to Interview */}
          <div className="hud-panel hud-corners p-6 rounded-2xl border border-[#CCFF00]/40 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
            <div>
              <h4 className="text-base font-black text-white uppercase font-display">
                Ready to Test This Resume Live?
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Launch a real-time proctored mock interview targeting <strong>{targetCompany}</strong> with this exact resume context.
              </p>
            </div>

            <button
              onClick={() => onStartInterviewWithResume(resumeText, targetRole, targetCompany)}
              className="tactile-btn px-6 py-3.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-black text-xs shadow-[0_0_25px_rgba(204,255,0,0.3)] transition-all flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-black" />
              <span>LAUNCH MOCK INTERVIEW</span>
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
