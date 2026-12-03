import React, { useState } from 'react';
import {
  Upload,
  FileText,
  CheckCircle,
  Briefcase,
  Award,
  ArrowRight,
  X,
  AlertCircle,
  Target,
  Terminal,
  User,
} from 'lucide-react';
import type { UserProfile, SeniorityLevel } from '../types';
import { extractTextFromPDF } from '../services/pdfParser';

interface SetupWizardProps {
  onComplete: (profile: UserProfile) => void;
}

const POPULAR_SKILLS = [
  'Python', 'Embedded C', 'C++', 'TensorFlow Lite', 'NodeMCU', 'IoT',
  'Firebase', 'React', 'TypeScript', 'Node.js', 'SQL', 'PostgreSQL',
  'Redis', 'Docker', 'Computer Hardware', 'System Design'
];

const COMPANY_TRACKS = [
  { name: 'Google', bar: 'Algorithms, Scalability & Engineering Bar' },
  { name: 'Amazon', bar: 'Leadership Principles, Systems & Scale' },
  { name: 'Meta', bar: 'High Velocity, Product & Systems Architecture' },
  { name: 'Stripe', bar: 'API Craftsmanship, Reliability & Concurrency' },
  { name: 'Qualcomm / Intel', bar: 'Hardware, Embedded C & Microcontrollers' },
  { name: 'YC AI Startup', bar: 'Fullstack Speed, AI Agents & Ownership' },
  { name: 'Other / Custom', bar: 'Enter any custom company, startup or firm' },
];

const POPULAR_ROLES = [
  'Full Stack Software Engineer',
  'Senior Backend Engineer',
  'Frontend Engineer',
  'AI / ML Engineer',
  'Embedded Systems Engineer',
  'DevOps / Cloud Architect',
  'Mobile Engineer (iOS/Android)',
  'Security Engineer',
];

export const SetupWizard: React.FC<SetupWizardProps> = ({ onComplete }) => {
  const [tab, setTab] = useState<'upload' | 'manual'>('upload');
  
  // Profile State
  const [candidateName, setCandidateName] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkillInput, setCustomSkillInput] = useState('');
  
  const [selectedCompanyTrack, setSelectedCompanyTrack] = useState('Google');
  const [customCompanyName, setCustomCompanyName] = useState('');
  const [targetRole, setTargetRole] = useState('Full Stack Software Engineer');
  const [seniority, setSeniority] = useState<SeniorityLevel>('mid');
  const [experienceYears, setExperienceYears] = useState(3);
  const [customJobDescription, setCustomJobDescription] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setParseError('');
    try {
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        const extracted = await extractTextFromPDF(file);
        if (!extracted.text || extracted.text.length < 10) {
          throw new Error('PDF content was empty or protected. You can paste the resume text directly in the box below.');
        }
        setResumeText(extracted.text);
        setResumeFileName(file.name);
        
        if (extracted.name && !candidateName) {
          setCandidateName(extracted.name);
        }
        if (extracted.suggestedRole) {
          setTargetRole(extracted.suggestedRole);
        }
        if (extracted.skills && extracted.skills.length > 0) {
          setSelectedSkills(Array.from(new Set([...selectedSkills, ...extracted.skills])));
        }
      } else {
        const text = await file.text();
        setResumeText(text);
        setResumeFileName(file.name);
      }
    } catch (err: any) {
      console.warn('PDF extraction warning:', err);
      setParseError(err.message || 'Failed to parse PDF document. You can paste your resume text in the box below.');
    } finally {
      setIsParsing(false);
    }
  };

  const toggleSkill = (skill: string) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const addCustomSkill = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && customSkillInput.trim()) {
      e.preventDefault();
      if (!selectedSkills.includes(customSkillInput.trim())) {
        setSelectedSkills([...selectedSkills, customSkillInput.trim()]);
      }
      setCustomSkillInput('');
    }
  };

  const removeSkill = (skill: string) => {
    setSelectedSkills(selectedSkills.filter((s) => s !== skill));
  };

  const effectiveCompany =
    selectedCompanyTrack === 'Other / Custom'
      ? customCompanyName.trim() || 'Custom Tech Company'
      : selectedCompanyTrack;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({
      name: candidateName.trim() || 'Candidate',
      resumeFileName,
      resumeText,
      skills: selectedSkills,
      targetCompany: effectiveCompany,
      targetRole: targetRole.trim() || 'Full Stack Software Engineer',
      seniority,
      experienceYears,
      customJobDescription,
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      
      {/* Wizard Card with Cyber HUD styling */}
      <div className="hud-panel hud-corners p-6 sm:p-10 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
        
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] text-xs font-mono font-bold uppercase tracking-wider mb-2">
              <Terminal className="w-3.5 h-3.5" />
              [ CONFIG // INTERVIEW MATRIX ]
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display uppercase tracking-tight">
              Calibrate Your Interview Bar
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Feed your resume claims and target company standards to generate an unscripted real-time gauntlet.
            </p>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-dark-900 border border-white/10 text-xs font-mono text-slate-300">
            <span className="w-2 h-2 rounded-full bg-[#CCFF00] animate-pulse"></span>
            <span>PROCTOR READY</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Section 1: Candidate Basic & Source */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
              <label className="text-xs font-mono font-bold text-[#CCFF00] uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4" />
                // 01. RESUME & BACKGROUND SOURCE
              </label>

              {/* Source Switcher */}
              <div className="flex items-center p-1 rounded-xl bg-dark-950 border border-white/10 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setTab('upload')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    tab === 'upload'
                      ? 'bg-[#CCFF00] text-black font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Upload PDF Resume
                </button>
                <button
                  type="button"
                  onClick={() => setTab('manual')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    tab === 'manual'
                      ? 'bg-[#CCFF00] text-black font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Manual Skills Entry
                </button>
              </div>
            </div>

            {/* Candidate Name Input */}
            <div>
              <label className="block text-xs font-mono text-slate-300 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#CCFF00]" />
                CANDIDATE NAME / ALIAS
              </label>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g. Alex Morgan, Jane Doe"
                className="w-full px-4 py-3 bg-dark-950 border border-white/10 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] transition-all font-mono"
              />
            </div>

            {tab === 'upload' ? (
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
                      <p className="text-xs text-[#CCFF00] animate-pulse font-mono font-bold">
                        [ PARSING PDF & EXTRACTING RESUME GRAPH... ]
                      </p>
                    ) : resumeFileName ? (
                      <div className="flex flex-col items-center gap-1 text-xs font-mono font-bold text-[#CCFF00]">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          <span>LOADED: {resumeFileName}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-normal">
                          Extracted {resumeText.split(/\s+/).length} words • {selectedSkills.length} skills auto-detected
                        </span>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs font-mono font-semibold text-slate-200">
                          CLICK OR DRAG RESUME PDF HERE
                        </p>
                        <p className="text-[11px] font-mono text-slate-500 mt-1">
                          Auto-extracts candidate name, projects, skills, and experience
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {parseError && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{parseError}</span>
                  </div>
                )}

                {/* Resume Text Box (Always visible so candidate can see/edit extracted text) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>RESUME CONTENT PREVIEW & EDIT</span>
                    {resumeText && (
                      <span className="text-[#CCFF00]">
                        {resumeText.split(/\s+/).length} words extracted
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Resume text will appear here automatically when you upload a PDF, or paste text directly..."
                    className="w-full px-3.5 py-2.5 bg-dark-950 border border-white/10 rounded-xl text-xs text-slate-300 font-mono focus:outline-none focus:border-[#CCFF00]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-mono text-slate-300">
                  PASTE COMPLEX PROJECTS & ARCHITECTURAL ACHIEVEMENTS
                </label>
                <textarea
                  rows={4}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="e.g. Architected high-throughput microservices handling 1.5M daily active users with Redis caching and PostgreSQL..."
                  className="w-full px-4 py-3 bg-dark-950 border border-white/10 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] transition-all font-mono"
                />
              </div>
            )}

            {/* Skills Badges */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-mono text-slate-300 flex items-center justify-between">
                <span>TECHNICAL TOPICS TO PROBE ({selectedSkills.length} selected)</span>
                <span className="text-[10px] text-slate-500">Auto-extracted from resume</span>
              </label>

              {/* Selected Pills */}
              <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2.5 bg-dark-950 border border-white/10 rounded-xl">
                {selectedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-dark-900 text-[#CCFF00] border border-[#CCFF00]/40 text-xs font-mono font-medium"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={customSkillInput}
                  onChange={(e) => setCustomSkillInput(e.target.value)}
                  onKeyDown={addCustomSkill}
                  placeholder="+ Add skill & Enter..."
                  className="bg-transparent border-none text-xs text-white placeholder-slate-600 focus:outline-none px-2 py-1 flex-1 min-w-[140px] font-mono"
                />
              </div>

              {/* Quick Add Pills */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {POPULAR_SKILLS.filter((s) => !selectedSkills.includes(s)).slice(0, 8).map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="px-2.5 py-1 rounded-lg bg-dark-900 hover:bg-dark-800 text-slate-400 hover:text-slate-200 border border-white/5 text-[11px] font-mono transition-all cursor-pointer"
                  >
                    + {skill}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Target Company & Role Bar */}
          <div className="space-y-4 pt-6 border-t border-white/10">
            <label className="text-xs font-mono font-bold text-[#CCFF00] uppercase tracking-wider flex items-center gap-2">
              <Target className="w-4 h-4" />
              // 02. TARGET COMPANY & SENIORITY BAR
            </label>

            {/* Company Track Cards */}
            <div className="space-y-2.5">
              <label className="text-xs font-mono text-slate-300">
                SELECT TARGET HIRING COMMITTEE STANDARDS
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {COMPANY_TRACKS.map((track) => (
                  <div
                    key={track.name}
                    onClick={() => setSelectedCompanyTrack(track.name)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all font-mono text-left ${
                      selectedCompanyTrack === track.name
                        ? 'bg-dark-900 border-[#CCFF00] shadow-[0_0_15px_rgba(204,255,0,0.15)] text-white'
                        : 'bg-dark-950 border-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{track.name}</span>
                      {selectedCompanyTrack === track.name && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]"></span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 truncate">
                      {track.bar}
                    </p>
                  </div>
                ))}
              </div>

              {/* Custom Company Input (if Other / Custom is selected) */}
              {selectedCompanyTrack === 'Other / Custom' && (
                <div className="p-3.5 rounded-xl bg-dark-900 border border-[#CCFF00]/40 space-y-1.5 animate-in fade-in duration-200">
                  <label className="text-[11px] font-mono font-bold text-[#CCFF00] uppercase">
                    ENTER CUSTOM TARGET COMPANY / FIRM NAME:
                  </label>
                  <input
                    type="text"
                    value={customCompanyName}
                    onChange={(e) => setCustomCompanyName(e.target.value)}
                    placeholder="e.g. Netflix, OpenAI, Uber, Airbnb, Citadel, Local Tech Startup..."
                    className="w-full px-3.5 py-2 bg-dark-950 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                    autoFocus
                  />
                </div>
              )}
            </div>

            {/* Target Role & Seniority */}
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                    TARGET POSITION / ROLE TITLE
                  </span>
                  <span className="text-[10px] text-slate-500">Type any custom title or click suggestions</span>
                </label>
                
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Senior Distributed Systems Engineer, AI Agent Architect..."
                  className="w-full px-3.5 py-2.5 bg-dark-950 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                />

                {/* Quick Role Suggestions */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {POPULAR_ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setTargetRole(r)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                        targetRole === r
                          ? 'bg-[#CCFF00]/15 text-[#CCFF00] border border-[#CCFF00]/50 font-bold'
                          : 'bg-dark-950 hover:bg-dark-900 text-slate-400 hover:text-slate-200 border border-white/5'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  SENIORITY BAR ({experienceYears} YRS EXP)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <select
                    value={seniority}
                    onChange={(e) => setSeniority(e.target.value as SeniorityLevel)}
                    className="w-full px-3.5 py-2.5 bg-dark-950 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                  >
                    <option value="intern">Intern / New Grad / Undergraduate (Entry Bar)</option>
                    <option value="junior">Junior Engineer (1-2 yrs)</option>
                    <option value="mid">Mid-Level Engineer (2-5 yrs)</option>
                    <option value="senior">Senior Engineer (5-8 yrs - High Bar)</option>
                    <option value="lead_staff">Staff / Principal (8+ yrs - Extreme Bar)</option>
                  </select>

                  <div className="flex items-center gap-2 bg-dark-950 px-3 py-2 border border-white/10 rounded-xl">
                    <span className="text-[11px] text-slate-400 font-mono shrink-0">EXP: {experienceYears}y</span>
                    <input
                      type="range"
                      min="0"
                      max="15"
                      step="1"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(parseInt(e.target.value))}
                      className="w-full accent-[#CCFF00] cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Specific Job Description */}
            <div className="space-y-1.5 pt-2">
              <label className="text-xs font-mono text-slate-400 flex items-center justify-between">
                <span>RECRUITER JD / INTERVIEW SPEC (OPTIONAL)</span>
              </label>
              <textarea
                rows={2}
                value={customJobDescription}
                onChange={(e) => setCustomJobDescription(e.target.value)}
                placeholder="Paste specific job requirements or role details..."
                className="w-full px-3.5 py-2 bg-dark-950 border border-white/10 rounded-xl text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] font-mono"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs font-mono text-slate-400">
              🔒 FULLSCREEN LOCK & AUDIO VERIFICATION ON NEXT STEP
            </div>

            <button
              type="submit"
              className="tactile-btn w-full sm:w-auto px-8 py-4 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-mono font-black text-sm shadow-[0_0_25px_rgba(204,255,0,0.3)] flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
            >
              <span>LOCK IN & GO TO HARDWARE LOBBY</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
