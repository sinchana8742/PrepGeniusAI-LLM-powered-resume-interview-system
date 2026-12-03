import React, { useState, useEffect, useRef } from 'react';
import { Shield, ShieldAlert, ShieldCheck, UserCheck, Key, Maximize2, Trash2, Terminal } from 'lucide-react';
import { proctorService } from '../services/proctorService';
import type { ProctorEvent } from '../types';

export const ProctorSandboxView: React.FC = () => {
  const [events, setEvents] = useState<ProctorEvent[]>([]);
  const [strikes, setStrikes] = useState(0);
  const [faceCount, setFaceCount] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    proctorService.initialize((event: ProctorEvent) => {
      setEvents((prev) => [event, ...prev]);
      if (event.countsAsFlag) {
        setStrikes(event.flagNumber ?? 0);
      }
    }, 3);

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        proctorService.startFaceMonitoring(videoRef.current!, (count) => {
          setFaceCount(count);
        });
      })
      .catch((err) => {
        console.warn('Webcam sandbox error:', err);
      });

    return () => {
      proctorService.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleToggleFullscreen = async () => {
    if (containerRef.current) {
      if (proctorService.isFullscreen()) {
        proctorService.exitFullscreen();
        setIsFullscreen(false);
      } else {
        const success = await proctorService.requestFullscreen(containerRef.current);
        setIsFullscreen(success);
      }
    }
  };

  const handleClearLogs = () => {
    setEvents([]);
    setStrikes(0);
  };

  return (
    <div ref={containerRef} className="max-w-5xl mx-auto px-4 py-8 space-y-8 font-mono">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
            <Terminal className="w-3.5 h-3.5" />
            [ SECURITY SIMULATOR // ANTI-CHEAT LAB ]
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white font-display uppercase tracking-tight">
            Anti-Cheat Proctoring Simulator
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Test tripwires in real-time: screenshot shortcuts, Alt+Tab, window blur, rapid typing bursts, and face count verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleFullscreen}
            className="px-3.5 py-2 rounded-xl bg-dark-950 hover:bg-dark-900 border border-white/10 text-xs font-bold text-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>{isFullscreen ? 'EXIT FULLSCREEN' : 'ENTER FULLSCREEN'}</span>
          </button>
          <button
            onClick={handleClearLogs}
            className="px-3 py-2 rounded-xl bg-dark-950 hover:bg-rose-500/20 hover:text-rose-300 border border-white/10 text-xs font-bold text-slate-400 transition-all flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            CLEAR
          </button>
        </div>
      </div>

      {/* Grid: Live Camera & Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Video Monitor & Tripwire buttons (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="relative rounded-2xl bg-dark-950 border border-white/10 overflow-hidden aspect-video shadow-inner flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />

            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold backdrop-blur-md border ${
                faceCount === 1
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
              }`}>
                <UserCheck className="w-3 h-3" />
                {faceCount === 1 ? '1 FACE VERIFIED' : faceCount === 0 ? 'NO FACE DETECTED' : 'MULTIPLE FACES'}
              </span>
            </div>

            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-[10px] bg-dark-950/90 text-amber-400 border border-white/10 backdrop-blur-md">
              FLAGS: <strong>{strikes}/3</strong>
            </div>
          </div>

          {/* Interactive Test Triggers Guide */}
          <div className="hud-panel p-5 rounded-2xl border border-white/10 space-y-3">
            <h3 className="text-xs font-bold text-[#CCFF00] uppercase tracking-wider flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5" />
              TRY TRIGGERING THESE LIVE SHORTCUTS:
            </h3>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="p-2.5 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between">
                <span>📸 Press <strong>Cmd+Shift+3/4/5</strong> or <strong>PrintScreen</strong></span>
                <span className="text-[10px] text-rose-400 font-bold">SCREENSHOT</span>
              </div>
              <div className="p-2.5 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between">
                <span>🔀 Press <strong>Alt+Tab</strong>, <strong>Cmd+Tab</strong>, or click outside</span>
                <span className="text-[10px] text-amber-400 font-bold">TAB BLUR</span>
              </div>
              <div className="p-2.5 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between">
                <span>⚡ Type rapidly (12+ keys in 2s)</span>
                <span className="text-[10px] text-[#CCFF00] font-bold">KEY BURST</span>
              </div>
              <div className="p-2.5 rounded-xl bg-dark-950 border border-white/5 flex items-center justify-between">
                <span>🚫 Cover webcam or step away</span>
                <span className="text-[10px] text-rose-400 font-bold">FACE CHECK</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right: Live Event Telemetry Stream (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-[#CCFF00]" />
              REAL-TIME SECURITY SENSOR TELEMETRY ({events.length} LOGGED)
            </span>
          </div>

          <div className="hud-panel p-4 rounded-2xl border border-white/10 h-[430px] overflow-y-auto space-y-2.5">
            {events.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs">
                <ShieldCheck className="w-10 h-10 mb-2 opacity-40 text-[#CCFF00]" />
                <p>[ SECURITY SENSORS ARMED & MONITORING ]</p>
                <p className="text-[11px] mt-1 text-slate-600">Press a shortcut combo or switch tabs to test interceptor.</p>
              </div>
            ) : (
              events.map((evt) => (
                <div
                  key={evt.id}
                  className={`p-3 rounded-xl border transition-all text-xs flex items-start justify-between gap-3 ${
                    evt.severity === 'critical'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      : evt.severity === 'high'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-dark-950 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        evt.severity === 'critical'
                          ? 'text-rose-400'
                          : evt.severity === 'high'
                          ? 'text-amber-400'
                          : 'text-[#CCFF00]'
                      }`}
                    />
                    <div>
                      <div className="font-bold text-white flex items-center gap-2">
                        <span>[{evt.type.toUpperCase()}]</span>
                        <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-black/50 border border-white/10 font-bold">
                          {evt.severity}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-90 mt-0.5">{evt.message}</p>
                    </div>
                  </div>

                  <span className="text-[10px] text-slate-500 shrink-0">{evt.timestamp}</span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
