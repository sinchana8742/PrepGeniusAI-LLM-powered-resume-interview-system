import React from 'react';
import { FileSearch, ArrowRight, Flame, Sparkles, Terminal, Mic, Shield } from 'lucide-react';

interface HeroProps {
  onStartInterview: () => void;
  onOpenATS: () => void;
  onOpenProctorSandbox: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onStartInterview, onOpenATS, onOpenProctorSandbox }) => {
  return (
    <div className="relative pt-12 pb-20 overflow-hidden">
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Top Minimal Pill */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dark-900 border border-white/10 text-xs font-mono text-slate-300 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse"></span>
            <span className="font-semibold text-white tracking-wide">AI MOCK INTERVIEWER & ATS AUDITOR</span>
            <span className="text-slate-600">|</span>
            <span className="text-[#CCFF00]">ZERO FLUFF</span>
          </div>
        </div>

        {/* Hero Title & Subtitle */}
        <div className="text-center max-w-4xl mx-auto mb-10">
          <h1 className="text-3xl sm:text-6xl font-black tracking-tight text-white font-display leading-[1.1] uppercase">
            Stop Getting Cooked in Tech Interviews.
          </h1>
          <p className="mt-5 text-sm sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Practice spoken mock interviews that actually challenge your resume projects out loud. Get honest Staff-level feedback, fix your ATS resume score, and walk in fully prepared.
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-8">
            <button
              onClick={onStartInterview}
              className="tactile-btn w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-mono font-black text-xs sm:text-sm shadow-[0_0_25px_rgba(204,255,0,0.25)] flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Terminal className="w-4 h-4" />
              <span>START MOCK INTERVIEW</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onOpenATS}
              className="tactile-btn w-full sm:w-auto px-7 py-3.5 rounded-xl bg-dark-900 hover:bg-dark-850 border border-white/10 hover:border-white/25 text-slate-200 hover:text-white font-mono font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <FileSearch className="w-4 h-4 text-cyan-400" />
              <span>SCAN RESUME (ATS)</span>
            </button>
          </div>
        </div>

        {/* 3 Clean Minimal Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14 text-left">
          
          {/* Card 1: Adaptive Voice Chamber */}
          <div 
            onClick={onStartInterview}
            className="hud-panel p-6 rounded-2xl border border-white/10 hover:border-[#CCFF00]/40 transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-dark-900 border border-white/10 flex items-center justify-center text-[#CCFF00] mb-4 group-hover:border-[#CCFF00] transition-colors">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white font-display mb-1.5 group-hover:text-[#CCFF00] transition-colors">
                Unscripted AI Chamber
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Adaptive spoken interviewer that grills your actual resume projects, technical decisions, and architecture trade-offs out loud.
              </p>
            </div>

            <div className="pt-5 border-t border-white/5 mt-5 flex items-center justify-between text-xs font-mono text-slate-400 group-hover:text-[#CCFF00] transition-colors">
              <span>LAUNCH SIMULATION</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 2: Brutal Roast Scorecard */}
          <div 
            onClick={onStartInterview}
            className="hud-panel p-6 rounded-2xl border border-white/10 hover:border-rose-500/40 transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-dark-900 border border-white/10 flex items-center justify-center text-rose-400 mb-4 group-hover:border-rose-500 transition-colors">
                <Flame className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white font-display mb-1.5 group-hover:text-rose-400 transition-colors">
                Brutal Hiring Scorecard
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Zero sugarcoating. Detailed evaluation of hand-waving, technical depth, filler words, and Staff L6 model answers.
              </p>
            </div>

            <div className="pt-5 border-t border-white/5 mt-5 flex items-center justify-between text-xs font-mono text-slate-400 group-hover:text-rose-400 transition-colors">
              <span>VIEW HIRING BAR</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Card 3: ATS Diagnostic & Google XYZ */}
          <div 
            onClick={onOpenATS}
            className="hud-panel p-6 rounded-2xl border border-white/10 hover:border-cyan-400/40 transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-dark-900 border border-white/10 flex items-center justify-center text-cyan-400 mb-4 group-hover:border-cyan-400 transition-colors">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white font-display mb-1.5 group-hover:text-cyan-400 transition-colors">
                ATS Scanner & XYZ Rewriter
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Detect missing keywords, calculate parseability scores, and turn weak bullets into quantified Google XYZ achievements.
              </p>
            </div>

            <div className="pt-5 border-t border-white/5 mt-5 flex items-center justify-between text-xs font-mono text-slate-400 group-hover:text-cyan-400 transition-colors">
              <span>SCAN RESUME</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

        </div>

        {/* Anti-Cheat Pill Banner */}
        <div className="mt-8 p-4 rounded-2xl bg-dark-900/60 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2 text-slate-300">
            <Shield className="w-4 h-4 text-[#CCFF00]" />
            <span>Anti-Cheat Citadel: Fullscreen Lockdown • Tab Switch Traps • Screenshot Keystroke Interceptor • Webcam Face Verify</span>
          </div>

          <button
            onClick={onOpenProctorSandbox}
            className="text-xs text-[#CCFF00] hover:underline font-bold shrink-0 cursor-pointer"
          >
            Test Proctor Sandbox →
          </button>
        </div>

      </div>
    </div>
  );
};
