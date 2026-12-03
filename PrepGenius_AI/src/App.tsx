import { useEffect, useRef, useState } from 'react';
import { Navbar, type AppTab } from './components/Navbar';
import { Hero } from './components/Hero';
import { SetupWizard } from './components/SetupWizard';
import { HardwareLobby } from './components/HardwareLobby';
import { InterviewChamber } from './components/InterviewChamber';
import { EvaluationReportView } from './components/EvaluationReportView';
import { ATSScannerView } from './components/ATSScannerView';
import { ProctorSandboxView } from './components/ProctorSandboxView';
import { SettingsModal } from './components/SettingsModal';
import { DashboardView } from './components/DashboardView';
import { AuthView } from './components/AuthView';
import { ProfileView } from './components/ProfileView';
import { AptitudeView } from './components/AptitudeView';
import { useAppData } from './context/AppDataContext';
import type { UserProfile, InterviewEvaluationReport } from './types';

export function App() {
  const { user, authLoading, saveInterviewReport, loadReport } = useAppData();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [saveStatus, setSaveStatus] = useState<{ state: 'saving' | 'saved' | 'failed'; error?: string } | null>(null);
  const prevUserId = useRef<string | undefined>(undefined);
  const [interviewStep, setInterviewStep] = useState<'setup' | 'hardware' | 'chamber' | 'report'>('setup');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Active Session State
  const [currentProfile, setCurrentProfile] = useState<UserProfile>({
    name: 'Alex Miller',
    resumeText: '',
    skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'System Design'],
    targetCompany: 'Google',
    targetRole: 'Full Stack Software Engineer',
    seniority: 'mid',
    experienceYears: 3,
  });

  const [lastEvaluationReport, setLastEvaluationReport] = useState<InterviewEvaluationReport | null>(null);

  useEffect(() => {
    if (prevUserId.current !== user?.id) {
      // a different account (or logout): drop the previous user's report and interview progress
      setLastEvaluationReport(null);
      setInterviewStep('setup');
      setSaveStatus(null);
    }
    prevUserId.current = user?.id;
  }, [user?.id]);

  const PROTECTED: AppTab[] = ['interview', 'dashboard', 'aptitude', 'profile', 'history'];
  const needsLogin = PROTECTED.includes(activeTab) && !user;

  // Handlers
  const handleStartInterviewFromHero = () => {
    setActiveTab('interview');
    setInterviewStep('setup');
  };

  const handleStartInterviewWithResume = (resumeText: string, targetRole: string, targetCompany: string) => {
    setCurrentProfile((prev) => ({
      ...prev,
      resumeText,
      targetRole: targetRole || prev.targetRole,
      targetCompany: targetCompany || prev.targetCompany,
    }));
    setActiveTab('interview');
    setInterviewStep('setup');
  };

  const handleSetupComplete = (profile: UserProfile) => {
    setCurrentProfile(profile);
    setInterviewStep('hardware');
  };

  const handleEnterChamber = () => {
    setInterviewStep('chamber');
  };

  const handleInterviewComplete = (report: InterviewEvaluationReport) => {
    // Show the report immediately and save it to the signed-in user's history in the background.
    // Both completed and terminated interviews are saved. If saving fails the report is kept
    // on this device and retried on the next login/visit.
    setLastEvaluationReport(report);
    setInterviewStep('report');
    setSaveStatus({ state: 'saving' });
    void saveInterviewReport(report).then((outcome) => {
      setSaveStatus(outcome.saved ? { state: 'saved' } : { state: 'failed', error: outcome.error });
    });
  };

  /** Opens a saved report from the history list (throws a readable message on failure). */
  const handleOpenSavedReport = async (interviewId: string) => {
    const report = await loadReport(interviewId);
    if (!report) throw new Error('This report could not be found.');
    setSaveStatus(null);
    setLastEvaluationReport(report);
    setActiveTab('interview');
    setInterviewStep('report');
  };

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setActiveTab('auth');
  };

  const handleTabChange = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab === 'interview') setInterviewStep('setup');
  };

  const afterAuth = () => setActiveTab('dashboard');
  const afterLogout = () => {
    setActiveTab('home');
    setInterviewStep('setup');
  };

  const handleRetakeInterview = () => {
    setInterviewStep('setup');
  };

  const handleGoToATS = () => {
    setActiveTab('ats');
  };

  return (
    <div className="min-h-screen bg-dark-900 text-slate-100 flex flex-col font-sans selection:bg-brand-primary/30 selection:text-white">
      
      {/* Top Navbar */}
      {interviewStep !== 'chamber' && (
        <Navbar
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenAuth={openAuth}
          onLoggedOut={afterLogout}
        />
      )}

      {/* Main View Router */}
      <div className="flex-1">
        
        {/* Tab 1: Home / Hero */}
        {activeTab === 'home' && (
          <Hero
            onStartInterview={handleStartInterviewFromHero}
            onOpenATS={() => setActiveTab('ats')}
            onOpenProctorSandbox={() => setActiveTab('proctor-test')}
          />
        )}

        {/* Login required for everything that stores or shows personal data */}
        {(needsLogin || activeTab === 'auth') && !user && (
          authLoading && needsLogin ? (
            <div className="max-w-md mx-auto px-4 py-20 text-center text-xs font-mono text-slate-400">Checking your session...</div>
          ) : (
            <AuthView
              key={authMode}
              initialMode={authMode}
              notice={needsLogin ? 'Please log in or create an account to continue.' : undefined}
              onAuthenticated={afterAuth}
            />
          )
        )}
        {activeTab === 'auth' && user && (
          <div className="max-w-md mx-auto px-4 py-20 text-center font-mono space-y-3">
            <p className="text-sm text-slate-300">You are logged in as {user.email}.</p>
            <button onClick={afterAuth} className="px-4 py-2 rounded-xl bg-[#CCFF00] text-black text-xs font-black cursor-pointer">
              Go to dashboard
            </button>
          </div>
        )}

        {/* Dashboard: real stats, calendar and recent interviews for the signed-in user */}
        {activeTab === 'dashboard' && user && (
          <DashboardView
            onOpenReport={handleOpenSavedReport}
            onStartInterview={handleStartInterviewFromHero}
            onOpenAptitude={() => setActiveTab('aptitude')}
            onOpenProfile={() => setActiveTab('profile')}
          />
        )}

        {activeTab === 'aptitude' && user && <AptitudeView />}

        {(activeTab === 'profile' || activeTab === 'history') && user && (
          <ProfileView
            section={activeTab === 'history' ? 'history' : 'profile'}
            onViewReport={handleOpenSavedReport}
            onStartInterview={handleStartInterviewFromHero}
            onOpenAptitude={() => setActiveTab('aptitude')}
            onLoggedOut={afterLogout}
          />
        )}

        {/* Tab 2: Proctored AI Mock Interview Flow */}
        {activeTab === 'interview' && user && (
          <>
            {interviewStep === 'setup' && (
              <SetupWizard onComplete={handleSetupComplete} />
            )}

            {interviewStep === 'hardware' && (
              <HardwareLobby
                profile={currentProfile}
                onEnterChamber={handleEnterChamber}
                onBack={() => setInterviewStep('setup')}
              />
            )}

            {interviewStep === 'chamber' && (
              <InterviewChamber
                profile={currentProfile}
                onInterviewComplete={handleInterviewComplete}
                onCancel={() => setInterviewStep('setup')}
              />
            )}

            {interviewStep === 'report' && lastEvaluationReport && saveStatus && (
              <div className="max-w-5xl mx-auto px-4 pt-4 print:hidden">
                {saveStatus.state === 'saving' && (
                  <div className="text-xs font-mono text-slate-300 bg-dark-950 border border-white/10 rounded-xl px-3 py-2">Saving this interview to your profile...</div>
                )}
                {saveStatus.state === 'saved' && (
                  <div className="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2">
                    Saved to your interview history. You can reopen this report any time from your Profile.
                  </div>
                )}
                {saveStatus.state === 'failed' && (
                  <div role="alert" className="text-xs font-mono text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                    We could not save this interview to your account{saveStatus.error ? ` (${saveStatus.error})` : ''}. It is kept on this
                    device and will be saved automatically the next time you open PrepGenius while logged in.
                  </div>
                )}
              </div>
            )}
            {interviewStep === 'report' && lastEvaluationReport && (
              <EvaluationReportView
                report={lastEvaluationReport}
                onRetake={handleRetakeInterview}
                onGoToATS={handleGoToATS}
              />
            )}
          </>
        )}

        {/* Tab 3: ATS Resume Scanner & Optimizer */}
        {activeTab === 'ats' && (
          <ATSScannerView
            onStartInterviewWithResume={handleStartInterviewWithResume}
          />
        )}

        {/* Tab 4: Anti-Cheat Proctor Sandbox */}
        {activeTab === 'proctor-test' && (
          <ProctorSandboxView />
        )}

      </div>

      {/* Footer */}
      {interviewStep !== 'chamber' && (
        <footer className="border-t border-white/10 bg-dark-900/90 py-8 px-4 text-center text-xs text-slate-500 font-mono">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© 2026 PrepGenius AI. Real-Time Proctored Mock Interview & ATS Diagnostic Platform.</p>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="hover:text-slate-300 transition-colors"
              >
                AI Model & Voice Settings
              </button>
              <span>•</span>
              <button
                onClick={() => setActiveTab('proctor-test')}
                className="hover:text-slate-300 transition-colors"
              >
                Anti-Cheat Sandbox
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Global AI & Voice Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

    </div>
  );
}

export default App;
