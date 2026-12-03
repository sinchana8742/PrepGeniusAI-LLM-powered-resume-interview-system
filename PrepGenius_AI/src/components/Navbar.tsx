import React, { useState, useEffect } from 'react';
import { Shield, FileSearch, Key, Video, Terminal, Radio, BarChart3, Brain, User, History, LogIn, LogOut } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { initialsOf } from '../services/format';
import { subscribeAIStatus, getAIStatus, type AIStatusInfo } from '../services/geminiService';

export type AppTab = 'home' | 'interview' | 'dashboard' | 'aptitude' | 'profile' | 'history' | 'ats' | 'proctor-test' | 'auth';

interface NavbarProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onLoggedOut: () => void;
}

const TABS: { id: AppTab; label: string; Icon?: React.ComponentType<{ className?: string }>; iconClass?: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Dashboard', Icon: BarChart3, iconClass: 'text-emerald-400' },
  { id: 'interview', label: 'AI Interview', Icon: Video, iconClass: 'text-[#CCFF00]' },
  { id: 'aptitude', label: 'Aptitude', Icon: Brain, iconClass: 'text-purple-400' },
  { id: 'profile', label: 'Profile', Icon: User, iconClass: 'text-sky-400' },
  { id: 'history', label: 'History', Icon: History, iconClass: 'text-pink-400' },
  { id: 'ats', label: 'ATS Scanner', Icon: FileSearch, iconClass: 'text-cyan-400' },
  { id: 'proctor-test', label: 'Anti-Cheat Sandbox', Icon: Shield, iconClass: 'text-amber-400' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenSettings, onOpenAuth, onLoggedOut }) => {
  const { user, signOut } = useAppData();
  const [aiStatus, setAiStatus] = useState<AIStatusInfo>(getAIStatus());

  useEffect(() => {
    const unsubscribe = subscribeAIStatus((info) => {
      setAiStatus(info);
    });
    return unsubscribe;
  }, []);

  const getStatusDisplay = () => {
    if (aiStatus.status === 'VERIFIED_LIVE') {
      return {
        pillClass: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20',
        dotClass: 'bg-emerald-400 animate-pulse',
        label: 'GEMINI LIVE AI',
      };
    }
    if (aiStatus.status === 'KEY_ERROR') {
      return {
        pillClass: 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20',
        dotClass: 'bg-rose-400',
        label: 'KEY ERROR // FALLBACK',
      };
    }
    return {
      pillClass: 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20',
      dotClass: 'bg-amber-400',
      label: 'LOCAL ADAPTIVE MATRIX',
    };
  };

  const statusConfig = getStatusDisplay();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#05070D]/85 backdrop-blur-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo with Monospace Tactical Vibe */}
        <div 
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => setActiveTab('home')}
        >
          <div className="w-9 h-9 rounded-lg bg-dark-800 border border-white/15 flex items-center justify-center text-[#CCFF00] group-hover:border-[#CCFF00] group-hover:shadow-[0_0_15px_rgba(204,255,0,0.3)] transition-all">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white font-display group-hover:text-[#CCFF00] transition-colors">
                PREPGENIUS
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#CCFF00]/10 text-[#CCFF00] font-mono font-bold border border-[#CCFF00]/30 tracking-wider">
                v2.6
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[9px] text-slate-400 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse"></span>
              <span>CHAMBER: ACTIVE</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-0.5 p-1 rounded-xl bg-dark-900 border border-white/10 shadow-inner overflow-x-auto max-w-[60vw]">
          {TABS.map(({ id, label, Icon, iconClass }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === id
                  ? 'bg-[#1B2132] text-[#CCFF00] font-bold border border-white/10 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              {Icon && <Icon className={`w-3.5 h-3.5 ${iconClass ?? ''}`} />}
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {/* Real-time AI Engine Status Pill */}
          <button
            onClick={onOpenSettings}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-all cursor-pointer ${statusConfig.pillClass}`}
            title="Click to configure AI Engine API Key"
          >
            <span className={`w-2 h-2 rounded-full ${statusConfig.dotClass}`}></span>
            <span className="hidden sm:inline">
              {statusConfig.label}
            </span>
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-900 border border-white/10 hover:border-[#CCFF00]/40 text-xs font-mono text-slate-300 hover:text-white transition-all group cursor-pointer"
          >
            <Key className={`w-3.5 h-3.5 ${aiStatus.status === 'VERIFIED_LIVE' ? 'text-[#CCFF00]' : 'text-slate-400 group-hover:text-[#CCFF00]'}`} />
            <span className="hidden md:inline">API Config</span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActiveTab('profile')}
                title="Your profile"
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-lg bg-dark-900 border border-white/10 hover:border-[#CCFF00]/40 text-xs font-mono text-slate-200 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-md bg-[#CCFF00]/15 border border-[#CCFF00]/40 text-[#CCFF00] flex items-center justify-center text-[10px] font-black">
                  {initialsOf(user.fullName || user.email)}
                </span>
                <span className="hidden lg:inline max-w-[90px] truncate">{(user.fullName || user.email).split(' ')[0]}</span>
              </button>
              <button
                onClick={async () => {
                  await signOut();
                  onLoggedOut();
                }}
                title="Log out"
                aria-label="Log out"
                className="p-2 rounded-lg bg-dark-900 border border-white/10 hover:border-rose-400/50 text-slate-400 hover:text-rose-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuth('login')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-900 border border-white/10 hover:border-[#CCFF00]/40 text-xs font-mono text-slate-300 hover:text-white cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log in</span>
              </button>
              <button
                onClick={() => onOpenAuth('signup')}
                className="hidden sm:block px-3 py-1.5 rounded-lg bg-dark-900 border border-[#CCFF00]/30 text-xs font-mono font-bold text-[#CCFF00] hover:bg-[#CCFF00]/10 cursor-pointer"
              >
                Sign up
              </button>
            </div>
          )}

          <button
            onClick={() => setActiveTab('interview')}
            className="tactile-btn hidden xl:flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#CCFF00] hover:bg-[#b8e600] text-black text-xs font-mono font-extrabold shadow-[0_0_20px_rgba(204,255,0,0.25)] tracking-tight cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 animate-pulse text-black" />
            <span>ENTER CHAMBER</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <nav className="md:hidden flex items-center gap-1 px-3 pb-2 overflow-x-auto">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-mono whitespace-nowrap border cursor-pointer ${
              activeTab === id ? 'bg-[#1B2132] text-[#CCFF00] font-bold border-white/10' : 'text-slate-400 border-transparent'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
};
