import React, { useState, useEffect } from 'react';
import { X, Key, CheckCircle, Volume2, Shield, ExternalLink, Terminal, Sparkles, Activity, AlertTriangle } from 'lucide-react';
import {
  getStoredApiKey,
  setStoredApiKey,
  getStoredApiBaseUrl,
  setStoredApiBaseUrl,
  getStoredModel,
  setStoredModel,
  testAIConnection,
} from '../services/geminiService';
import { speechService } from '../services/speechService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  
  const [isSaved, setIsSaved] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [speechRate, setSpeechRate] = useState(1.0);
  const [testSpeechStatus, setTestSpeechStatus] = useState(false);

  // Live Ping State
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latencyMs: number; model: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setApiKey(getStoredApiKey());
      setBaseUrl(getStoredApiBaseUrl());
      setModel(getStoredModel());
      setTestResult(null);

      speechService.getVoices().then((v) => {
        setVoices(v);
        const englishVoices = v.filter((item) => item.lang.startsWith('en'));
        if (englishVoices.length > 0 && !selectedVoice) {
          setSelectedVoice(englishVoices[0].name);
        }
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    setStoredApiKey(apiKey);
    setStoredApiBaseUrl(baseUrl);
    setStoredModel(model);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 600);
  };

  const handleTestApiKey = async () => {
    setIsTestingKey(true);
    setTestResult(null);
    try {
      const res = await testAIConnection(apiKey, baseUrl, model);
      setTestResult(res);
    } catch (e: any) {
      setTestResult({
        success: false,
        message: e.message || 'Testing error',
        latencyMs: 0,
        model: 'Error',
      });
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleTestVoice = () => {
    setTestSpeechStatus(true);
    speechService.speak(
      'Hello, I am your AI interviewer. I will evaluate your technical architecture, trade-offs, and communication depth today.',
      {
        rate: speechRate,
        voiceName: selectedVoice,
      },
      undefined,
      () => setTestSpeechStatus(false),
      () => setTestSpeechStatus(false)
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200 font-mono">
      <div className="relative w-full max-w-lg bg-dark-950 border border-white/15 rounded-3xl p-6 sm:p-7 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-dark-900 border border-[#CCFF00]/30 text-[#CCFF00]">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase">[ SYSTEM & AI TELEMETRY CONFIG ]</h3>
              <p className="text-[11px] text-slate-400">Configure AI engine keys, custom gateways, and voice</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="py-5 space-y-5 text-xs">
          
          {/* API Key Configuration */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-200 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[#CCFF00]" />
                API KEY (GEMINI OR PROXY GATEWAY)
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[10px] text-[#CCFF00] hover:underline flex items-center gap-1"
              >
                GET FREE GEMINI KEY <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste Google AI Studio Key (AIzaSy...) or OpenRouter Key (sk-or-v1-...)..."
              className="w-full px-3.5 py-2.5 bg-dark-900 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] transition-all font-mono"
            />

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-500 font-mono">QUICK PRESET:</span>
              <button
                type="button"
                onClick={() => {
                  setBaseUrl('');
                  setModel('gemini-3.6-flash');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                  !baseUrl
                    ? 'bg-[#CCFF00]/15 text-[#CCFF00] border-[#CCFF00]/40'
                    : 'bg-dark-900 text-slate-400 border-white/5 hover:text-slate-200'
                }`}
              >
                Google Gemini Direct
              </button>
              <button
                type="button"
                onClick={() => {
                  setBaseUrl('https://openrouter.ai/api/v1');
                  setModel('google/gemini-2.0-flash-exp:free');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                  baseUrl.includes('openrouter.ai')
                    ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/40'
                    : 'bg-dark-900 text-slate-400 border-white/5 hover:text-slate-200'
                }`}
              >
                OpenRouter.ai
              </button>
              <button
                type="button"
                onClick={() => {
                  setBaseUrl('https://api.openai.com/v1');
                  setModel('gpt-4o-mini');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                  baseUrl.includes('openai.com')
                    ? 'bg-purple-500/15 text-purple-400 border-purple-500/40'
                    : 'bg-dark-900 text-slate-400 border-white/5 hover:text-slate-200'
                }`}
              >
                OpenAI Standard
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  CUSTOM PROXY / BASE URL (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="e.g. https://openrouter.ai/api/v1"
                  className="w-full px-3 py-2 bg-dark-900 border border-white/10 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  MODEL ID / SELECTOR
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. gemini-3.6-flash or meta-llama/llama-3.3-70b-instruct"
                  className="w-full px-3 py-2 bg-dark-900 border border-white/10 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] font-mono"
                />
              </div>
            </div>

            {/* Quick Model Chips */}
            <div className="flex flex-wrap gap-1">
              <span className="text-[10px] text-slate-500 font-mono py-0.5">SUGGESTED:</span>
              {[
                'gemini-3.6-flash',
                'gemini-3.5-flash',
                'gemini-3.1-flash-lite',
                'google/gemini-2.0-flash-exp:free',
                'meta-llama/llama-3.3-70b-instruct',
                'anthropic/claude-3.5-sonnet',
                'deepseek/deepseek-chat',
              ].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                    model === m
                      ? 'bg-[#CCFF00]/15 text-[#CCFF00] border-[#CCFF00]/50 font-bold'
                      : 'bg-dark-900/60 text-slate-400 border-white/5 hover:border-white/20 hover:text-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Test Ping Action */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={handleTestApiKey}
                disabled={isTestingKey || !apiKey.trim()}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  apiKey.trim()
                    ? 'bg-dark-900 border border-[#CCFF00]/40 text-[#CCFF00] hover:bg-[#CCFF00]/10'
                    : 'bg-dark-900/50 border border-white/5 text-slate-600 cursor-not-allowed'
                }`}
              >
                <Activity className={`w-3.5 h-3.5 ${isTestingKey ? 'animate-spin' : ''}`} />
                <span>{isTestingKey ? 'PINGING AI BACKEND...' : 'TEST AI CONNECTION'}</span>
              </button>

              {testResult && (
                <div
                  className={`flex-1 p-2 rounded-xl text-[11px] border flex items-center gap-2 ${
                    testResult.success
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  )}
                  <span className="truncate">
                    {testResult.success
                      ? `🟢 Connected: ${testResult.model} (${testResult.latencyMs}ms)`
                      : `🔴 Error: ${testResult.message}`}
                  </span>
                </div>
              )}
            </div>

            <p className="text-[10px] text-slate-400">
              💡 <em>Note:</em> Works with <strong>Google Gemini</strong> keys (supports <code>gemini-3.6-flash</code>, <code>gemini-3.5-flash</code>, <code>gemini-3.1-flash-lite</code>), and <strong>OpenRouter keys</strong> (e.g. <code>sk-or-v1-...</code> with base URL <code>https://openrouter.ai/api/v1</code> and any custom model string).
            </p>
          </div>

          {/* Voice Engine Settings */}
          <div className="space-y-3 pt-3 border-t border-white/10">
            <label className="font-bold text-slate-200 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
              AI INTERVIEWER VOICE SYNTHESIZER
            </label>

            <div className="space-y-2">
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-full px-3 py-2 bg-dark-900 border border-white/10 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-[#CCFF00]"
              >
                {voices.length === 0 && <option value="">Default System Voice</option>}
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-between gap-4 pt-1 text-slate-400">
                <span>SPEECH PACE: {speechRate}x</span>
                <input
                  type="range"
                  min="0.8"
                  max="1.3"
                  step="0.1"
                  value={speechRate}
                  onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                  className="w-36 accent-[#CCFF00] cursor-pointer"
                />
              </div>
            </div>

            <button
              onClick={handleTestVoice}
              disabled={testSpeechStatus}
              className="w-full py-2 rounded-xl bg-dark-900 border border-white/10 hover:border-[#CCFF00] text-xs font-bold text-slate-200 hover:text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Volume2 className={`w-3.5 h-3.5 ${testSpeechStatus ? 'text-[#CCFF00] animate-ping' : 'text-slate-400'}`} />
              {testSpeechStatus ? 'SPEAKING SAMPLE...' : 'TEST AI AUDIO SAMPLE'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-dark-900 border border-white/10 flex items-start gap-2.5 text-[11px] text-slate-300">
            <Shield className="w-4 h-4 text-[#CCFF00] mt-0.5 shrink-0" />
            <p>
              <strong>Security Protocol Active:</strong> Fullscreen lock, tab focus tracking, and client-side single-face proctoring are automatically enforced in all interview chambers.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            CANCEL
          </button>
          <button
            onClick={handleSave}
            className="tactile-btn px-5 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black text-xs font-black shadow-[0_0_15px_rgba(204,255,0,0.3)] transition-all flex items-center gap-1.5 cursor-pointer"
          >
            {isSaved ? (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-black" />
                SAVED & READY!
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-black" />
                SAVE & APPLY
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
