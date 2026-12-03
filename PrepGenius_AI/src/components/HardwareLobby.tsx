import React, { useState, useEffect, useRef } from 'react';
import { Camera, Mic, Volume2, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, UserCheck, Lock, Terminal } from 'lucide-react';
import type { UserProfile } from '../types';
import { speechService } from '../services/speechService';

interface HardwareLobbyProps {
  profile: UserProfile;
  onEnterChamber: () => void;
  onBack: () => void;
}

export const HardwareLobby: React.FC<HardwareLobbyProps> = ({ profile, onEnterChamber, onBack }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  
  const [rulesAgreed, setRulesAgreed] = useState(false);
  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [speechTestText, setSpeechTestText] = useState('');
  const [isListeningTest, setIsListeningTest] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const streamRef = useRef<MediaStream | null>(null);

  const stopAllMedia = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (e) {}
      });
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const initHardware = async () => {
    setErrorMessage('');
    try {
      stopAllMedia();

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: true,
      });

      streamRef.current = mediaStream;
      setCameraReady(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(mediaStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        setMicLevel(normalized);

        animationFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (err: any) {
      console.error('Media stream error:', err);
      setErrorMessage(
        'Unable to access camera or microphone. Please enable browser device permissions to continue.'
      );
      setCameraReady(false);
    }
  };

  useEffect(() => {
    initHardware();

    return () => {
      stopAllMedia();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
      speechService.stopSpeaking();
      speechService.stopListening();
    };
  }, []);

  const handleTestSpeaker = () => {
    setIsTestingAudio(true);
    speechService.speak(
      'System audio check verified. I am ready to conduct your interview.',
      {},
      undefined,
      () => setIsTestingAudio(false),
      () => setIsTestingAudio(false)
    );
  };

  const handleTestSpeechRecognition = () => {
    if (isListeningTest) {
      speechService.stopListening();
      setIsListeningTest(false);
      return;
    }

    setSpeechTestText('Listening... Say something like "Hello World"...');
    setIsListeningTest(true);

    speechService.startListening(
      (transcript) => {
        setSpeechTestText(transcript);
      },
      (err) => {
        setSpeechTestText('Error: ' + err);
        setIsListeningTest(false);
      }
    );

    setTimeout(() => {
      speechService.stopListening();
      setIsListeningTest(false);
    }, 6000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="hud-panel hud-corners p-6 sm:p-10 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider mb-2">
              <Terminal className="w-3.5 h-3.5" />
              [ PRE-FLIGHT // HARDWARE & PROCTORING CHECK ]
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display uppercase tracking-tight">
              Calibrate Hardware Sensors
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-mono">
              TARGET: <strong className="text-[#CCFF00]">{profile.targetCompany}</strong> ({profile.targetRole})
            </p>
          </div>

          <button
            onClick={initHardware}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-dark-950 hover:bg-dark-900 border border-white/10 text-xs font-mono text-slate-300 flex items-center gap-2 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-test Devices
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-bold">Hardware Device Permission Blocked</p>
              <p className="text-[11px] opacity-90">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* 2-Column Hardware Preview & Anti-Cheat Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-8">
          
          {/* Left: Video & Audio Test (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Webcam Live Preview Box with Crosshairs */}
            <div className="relative rounded-2xl bg-dark-950 border border-white/10 overflow-hidden aspect-video flex items-center justify-center shadow-inner group">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />

              {/* Status Overlay */}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold backdrop-blur-md border ${
                  cameraReady
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                }`}>
                  <Camera className="w-3.5 h-3.5" />
                  {cameraReady ? 'CAMERA // ONLINE' : 'CAMERA // OFFLINE'}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-dark-950/80 text-[#CCFF00] backdrop-blur-md border border-white/10">
                  <UserCheck className="w-3.5 h-3.5" />
                  FACE SENSOR: ACTIVE
                </span>
              </div>

              {/* Tactical Crosshair Bracket */}
              {cameraReady && (
                <div className="absolute inset-x-1/4 inset-y-10 border-2 border-dashed border-[#CCFF00]/40 rounded-3xl pointer-events-none flex items-start justify-center pt-2">
                  <span className="text-[9px] font-mono uppercase bg-dark-950 text-[#CCFF00] px-2 py-0.5 rounded-full border border-[#CCFF00]/40">
                    [ KEEP FACE CENTERED ]
                  </span>
                </div>
              )}
            </div>

            {/* Mic Level & Speaker Test */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              
              <div className="p-3.5 rounded-xl bg-dark-950 border border-white/10 space-y-2 font-mono">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 flex items-center gap-1.5 font-bold">
                    <Mic className="w-3.5 h-3.5 text-[#CCFF00]" />
                    MIC INPUT
                  </span>
                  <span className="text-[10px] text-[#CCFF00]">
                    {micLevel > 5 ? `${micLevel}%` : 'SPEAK TO TEST'}
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-dark-900 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#CCFF00]/60 to-[#CCFF00] transition-all duration-75"
                    style={{ width: `${Math.max(4, micLevel)}%` }}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-dark-950 border border-white/10 flex flex-col justify-between font-mono">
                <div className="flex items-center justify-between text-xs mb-1 font-bold text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                    AI VOICE TEST
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleTestSpeaker}
                  disabled={isTestingAudio}
                  className="w-full py-1.5 rounded-lg bg-dark-900 hover:bg-dark-850 text-xs text-slate-200 font-bold transition-all flex items-center justify-center gap-1.5 border border-white/10 cursor-pointer"
                >
                  <Volume2 className={`w-3 h-3 ${isTestingAudio ? 'animate-bounce text-[#CCFF00]' : ''}`} />
                  {isTestingAudio ? 'SPEAKING SAMPLE...' : 'TEST AI AUDIO'}
                </button>
              </div>
            </div>

            {/* STT Recognition Live Test */}
            <div className="p-3.5 rounded-xl bg-dark-950 border border-white/10 space-y-2 font-mono">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">
                  SPEECH RECOGNITION TRANSCRIBER
                </span>
                <button
                  type="button"
                  onClick={handleTestSpeechRecognition}
                  className={`text-[11px] px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    isListeningTest
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                      : 'bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30 hover:bg-[#CCFF00]/20'
                  }`}
                >
                  {isListeningTest ? 'STOP LISTENING' : 'TEST LIVE MIC SPEECH'}
                </button>
              </div>

              {speechTestText && (
                <div className="p-2.5 rounded-lg bg-dark-900 border border-white/5 text-xs text-slate-200">
                  "{speechTestText}"
                </div>
              )}
            </div>

          </div>

          {/* Right: Anti-Cheat Strict Guidelines (5 Cols) */}
          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between font-mono">
            <div className="p-5 rounded-2xl bg-dark-950 border border-white/10 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <Lock className="w-4 h-4" />
                <span>// ANTI-CHEAT CITADEL RULES</span>
              </div>

              <ul className="space-y-3 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5" />
                  <span><strong>Fullscreen Enforced:</strong> Exiting full-screen pauses session and logs a strike.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5" />
                  <span><strong>Key Interceptor:</strong> Shortcuts (`Alt+Tab`, `Cmd+Tab`, `Cmd+Shift+3/4`, `PrintScreen`) are intercepted.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5" />
                  <span><strong>Tab Lock:</strong> Switching to ChatGPT or secondary monitor triggers alerts.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5" />
                  <span><strong>Single-Face Lock:</strong> 1 candidate must remain visible at all times.</span>
                </li>
              </ul>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] leading-relaxed">
                ⚠️ Receiving 3 strikes flags your evaluation report with a <strong>Compromised Integrity</strong> badge.
              </div>

              <label className="flex items-start gap-3 pt-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={rulesAgreed}
                  onChange={(e) => setRulesAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-white/20 bg-dark-900 text-[#CCFF00] focus:ring-[#CCFF00] accent-[#CCFF00]"
                />
                <span className="text-xs text-slate-300 group-hover:text-white transition-colors">
                  I agree to enter the full-screen proctored chamber and adhere to the strict anti-cheat policy.
                </span>
              </label>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  stopAllMedia();
                  onEnterChamber();
                }}
                disabled={!rulesAgreed}
                className={`tactile-btn w-full py-4 rounded-xl font-mono font-black text-sm shadow-xl transition-all flex items-center justify-center gap-2 ${
                  rulesAgreed
                    ? 'bg-[#CCFF00] hover:bg-[#b8e600] text-black shadow-[0_0_25px_rgba(204,255,0,0.35)] cursor-pointer'
                    : 'bg-dark-900 text-slate-600 border border-white/5 cursor-not-allowed'
                }`}
              >
                <span>ENTER CHAMBER IN FULLSCREEN</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopAllMedia();
                  onBack();
                }}
                className="w-full py-2 text-xs text-slate-500 hover:text-white transition-colors cursor-pointer"
              >
                ← Return to Configuration
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
