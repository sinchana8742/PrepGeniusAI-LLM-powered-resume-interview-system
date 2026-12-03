import React, { useState, useEffect, useRef, useMemo } from 'react';
import type {
  UserProfile,
  InterviewQuestion,
  CandidateAnswer,
  ProctorEvent,
  InterviewEvaluationReport,
  QuestionEvaluation,
  InterviewStatus,
} from '../types';
import {
  coverageGroupOfTopicKey,
  getRandomGeneralQuestions,
  markGeneralQuestionsUsed,
  pickReplacementGeneralQuestion,
} from '../data/generalQuestionsDb';
import { buildInterviewPlan, INTERVIEW_STRUCTURE, QUESTION_TREE, type InterviewSlot } from '../data/questionTree';
import { buildResumeContext } from '../services/resumeContext';
import {
  createInterviewContext,
  recordAnswer,
  recordSkip,
  setCurrentQuestion,
  type InterviewContext,
} from '../services/interviewContext';
import { evaluateAnswer, generateInterviewSummary, generateQuestion } from '../services/interviewAI';
import { QuestionHistory } from '../services/questionHistory';
import { buildGreeting, buildLocalAcknowledgement, CLOSING_LINE, type LastTurn } from '../services/conversation';
import { skippedEvaluation } from '../services/scoringEngine';
import { buildFinalReport, computeReportNumbers } from '../services/reportBuilder';
import { speechService } from '../services/speechService';
import { proctorService } from '../services/proctorService';
import {
  Shield,
  ShieldAlert,
  Volume2,
  Mic,
  ArrowRight,
  Maximize2,
  RotateCcw,
  Sparkles,
  Terminal,
  Activity,
  Radio,
  SkipForward,
  AlertTriangle,
} from 'lucide-react';

interface InterviewChamberProps {
  profile: UserProfile;
  onInterviewComplete: (report: InterviewEvaluationReport) => void;
  onCancel: () => void;
}

const TOTAL = INTERVIEW_STRUCTURE.totalQuestions;

export const InterviewChamber: React.FC<InterviewChamberProps> = ({
  profile,
  onInterviewComplete,
  onCancel,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const resume = useMemo(() => buildResumeContext(profile), [profile]);

  // ---- Rendering state -------------------------------------------------------
  const [currentQ, setCurrentQ] = useState<InterviewQuestion | null>(null);
  const [greetingText, setGreetingText] = useState<string | null>(null);
  const [position, setPosition] = useState(0);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isBusy, setIsBusy] = useState(false); // waiting for the next question after a submitted answer
  const [finishError, setFinishError] = useState<string | null>(null);

  const [aiState, setAiState] = useState<'thinking' | 'speaking' | 'listening' | 'finished'>('thinking');
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isMicActive, setIsMicActive] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalSessionSeconds, setTotalSessionSeconds] = useState(0);
  const [inputNotice, setInputNotice] = useState<string | null>(null);

  // Integrity
  const [flagCount, setFlagCount] = useState(0);
  const [flagModalEvent, setFlagModalEvent] = useState<ProctorEvent | null>(null);
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const [terminationReason, setTerminationReason] = useState<string | null>(null);
  const [faceCount, setFaceCount] = useState(1);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // ---- Mutable interview state (refs: safe inside async callbacks) ------------
  const planRef = useRef<InterviewSlot[]>([]);
  const ctxRef = useRef<InterviewContext | null>(null);
  const historyRef = useRef<QuestionHistory>(new QuestionHistory());
  const lastTurnRef = useRef<LastTurn | undefined>(undefined);
  const speakTokenRef = useRef(0);
  const transcriptRef = useRef('');
  const askedRef = useRef<InterviewQuestion[]>([]);
  const answersRef = useRef<CandidateAnswer[]>([]);
  const evalPromisesRef = useRef<Map<string, Promise<QuestionEvaluation>>>(new Map());
  const skippedEvalsRef = useRef<Map<string, QuestionEvaluation>>(new Map());
  const proctorLogsRef = useRef<ProctorEvent[]>([]);
  const positionRef = useRef(0);
  const elapsedRef = useRef(0);
  const sessionSecondsRef = useRef(0);
  const finishingRef = useRef(false);
  const busyRef = useRef(false);
  const runIdRef = useRef(0);
  const hrMarkedRef = useRef(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const timerIntervalRef = useRef<any>(null);
  const sessionTimerRef = useRef<any>(null);
  const warningTimerRef = useRef<any>(null);

  // ---------------------------------------------------------------------------
  // Initialise: integrity monitor, camera, plan, first question
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const runId = ++runIdRef.current;
    const alive = () => runIdRef.current === runId;

    finishingRef.current = false;
    busyRef.current = false;
    answersRef.current = [];
    askedRef.current = [];
    historyRef.current = new QuestionHistory();
    lastTurnRef.current = undefined;
    evalPromisesRef.current = new Map();
    skippedEvalsRef.current = new Map();
    proctorLogsRef.current = [];

    proctorService.initialize(
      (event: ProctorEvent) => {
        if (!alive()) return;
        proctorLogsRef.current = [event, ...proctorLogsRef.current];
        if (event.countsAsFlag) {
          setFlagCount(event.flagNumber ?? proctorService.getStrikesCount());
          setFlagModalEvent(event);
        } else {
          setWarningBanner(event.message);
          if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
          warningTimerRef.current = setTimeout(() => setWarningBanner(null), 6000);
        }
      },
      3,
      (reason) => {
        if (!alive()) return;
        setTerminationReason(reason);
        setFlagModalEvent(null);
        void finishInterview('terminated', reason);
      }
    );

    if (containerRef.current) {
      proctorService.requestFullscreen(containerRef.current);
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: 'user' },
        audio: true,
      })
      .then((stream) => {
        if (!alive()) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        proctorService.startFaceMonitoring(videoRef.current!, (count) => {
          if (alive()) setFaceCount(count);
        });
      })
      .catch((err) => {
        console.warn('Camera/microphone permission error in chamber:', err);
        if (alive()) {
          setCameraError(
            'Camera or microphone access was denied. Person detection is unavailable and you will need to type your answers.'
          );
        }
      });

    sessionTimerRef.current = setInterval(() => {
      sessionSecondsRef.current += 1;
      setTotalSessionSeconds(sessionSecondsRef.current);
    }, 1000);

    // Plan = 3 HR questions (database) + 8 tree-driven technical slots = 11
    const hrQuestions = getRandomGeneralQuestions(INTERVIEW_STRUCTURE.hrQuestions, {
      experienceLevel: resume.experienceLevel,
      markUsed: false,
    });
    planRef.current = buildInterviewPlan(resume, hrQuestions);
    ctxRef.current = createInterviewContext(resume);
    positionRef.current = 0;
    setIsLoadingQuestions(false);

    // Greeting first, then the introduction question. The greeting is not a question.
    const greeting = buildGreeting(profile.name);
    setGreetingText(greeting);
    setAiState('speaking');
    const beginInterview = () => {
      if (!alive() || finishingRef.current) return;
      setGreetingText(null);
      void startQuestionAt(0);
    };
    speechService.speak(greeting, { rate: 1.0 }, undefined, beginInterview, beginInterview);

    return () => {
      runIdRef.current++; // invalidates in-flight async work of this run
      proctorService.stop();
      speechService.stopSpeaking();
      speechService.stopListening();
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (aiState === 'listening') {
      timerIntervalRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
      }, 1000);
    } else if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [aiState]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // ---------------------------------------------------------------------------
  // Question cycle
  // ---------------------------------------------------------------------------

  /** Single place that updates the answer text (state for the UI, ref for async code). */
  const updateTranscript = (text: string) => {
    transcriptRef.current = text;
    setCurrentTranscript(text);
  };

  const startCandidateListening = () => {
    if (finishingRef.current) return;
    setIsMicActive(true);
    // Seeded with what was already captured, so resuming (for example after replaying the
    // question) continues the same answer instead of starting over.
    const started = speechService.startListening(
      (transcript) => {
        setInputNotice(null);
        updateTranscript(transcript);
      },
      (err) => {
        console.warn('STT error in chamber:', err);
        const msg = typeof err === 'string' ? err : err?.message || String(err);
        if (/not-allowed|service-not-allowed|permission/i.test(msg)) {
          setInputNotice('Microphone access was blocked. Please type your answer in the box below.');
        } else if (/not supported/i.test(msg)) {
          setInputNotice('Speech recognition is not supported in this browser (use Chrome or Edge). Please type your answer.');
        } else if (/network/i.test(msg)) {
          setInputNotice('Speech recognition lost its connection. It will keep retrying; you can also type your answer.');
        }
      },
      transcriptRef.current
    );
    if (!started) setIsMicActive(false);
  };

  const speakQuestion = (q: InterviewQuestion, withAcknowledgement: boolean) => {
    const text = withAcknowledgement && q.acknowledgement ? `${q.acknowledgement} ${q.questionText}` : q.questionText;
    const token = ++speakTokenRef.current;
    const runId = runIdRef.current;
    // A cancelled / replaced utterance fires its callbacks too: only the latest one may open the mic.
    const goListen = () => {
      if (finishingRef.current || token !== speakTokenRef.current || runId !== runIdRef.current) return;
      setAiState('listening');
      startCandidateListening();
    };
    setAiState('speaking');
    speechService.speak(text, { rate: 1.0 }, undefined, goListen, goListen);
  };

  /**
   * Chooses the question for a position and guarantees it has passed the
   * duplicate guard (id, text, semantic similarity, topic coverage) BEFORE it is shown.
   */
  const produceQuestionAt = async (pos: number): Promise<InterviewQuestion | null> => {
    const slot = planRef.current[pos];
    const ctx = ctxRef.current;
    if (!slot || !ctx) return null;
    const history = historyRef.current;
    const turn = lastTurnRef.current;

    if (slot.hrQuestion) {
      let q: InterviewQuestion = { ...slot.hrQuestion, index: pos + 1 };
      const verdict = history.check({ id: q.sourceId, text: q.questionText, topicKey: q.topicKey });
      if (!verdict.ok) {
        const replacement = pickReplacementGeneralQuestion(pos + 1, {
          experienceLevel: resume.experienceLevel,
          group: coverageGroupOfTopicKey(q.topicKey),
          isAcceptable: (c) => history.check({ id: c.id, text: c.text, topicKey: c.topicKey }).ok,
        });
        if (replacement) q = { ...replacement, index: pos + 1 };
      }
      // Database questions get a short grounded transition (no AI call, no delay).
      const intro = pos > 0 ? buildLocalAcknowledgement(turn) : '';
      const prevSlot = planRef.current[pos - 1];
      const stepBack =
        pos > 0 && !turn?.skipped && prevSlot && prevSlot.branch !== 'hr' ? ' Let me ask something a little more general.' : '';
      return { ...q, acknowledgement: intro ? `${intro}${stepBack}` : undefined };
    }

    if (!turn?.skipped) setAiState('thinking');
    return generateQuestion({
      slot,
      resume,
      profile,
      ctx,
      history,
      questionNumber: pos + 1,
      lastTurn: turn,
    });
  };

  /** Presents the question for a position (validated, registered, then spoken). */
  const startQuestionAt = async (pos: number) => {
    const runId = runIdRef.current;
    const ctx = ctxRef.current;
    if (!ctx) return;
    // Hard cap: the interview can never exceed 11 questions.
    if (pos >= TOTAL || historyRef.current.count >= TOTAL) {
      void finishInterview('completed');
      return;
    }

    updateTranscript('');
    speechService.setTranscript('');
    elapsedRef.current = 0;
    setElapsedSeconds(0);
    setInputNotice(null);

    const q = await produceQuestionAt(pos);
    if (!q) return;
    if (runIdRef.current !== runId || finishingRef.current) return; // interview ended or unmounted while waiting

    // Register BEFORE it is displayed so nothing can be asked twice.
    historyRef.current.register({ id: q.sourceId ?? q.id, text: q.questionText, topicKey: q.topicKey });
    setCurrentQuestion(ctx, q, planRef.current[pos].branch);

    positionRef.current = pos;
    askedRef.current = [...askedRef.current, q];
    setPosition(pos);
    setCurrentQ(q);
    setIsBusy(false);
    busyRef.current = false;
    speakQuestion(q, pos > 0);
  };

  const handleReplayQuestion = () => {
    if (!currentQ) return;
    speechService.stopListening();
    setIsMicActive(false);
    speakQuestion({ ...currentQ, acknowledgement: undefined }, false);
  };

  const advance = (fromPos: number) => {
    const next = fromPos + 1;
    if (next >= TOTAL || next >= planRef.current.length) {
      void finishInterview('completed');
      return;
    }
    void startQuestionAt(next);
  };

  const ensureHrMarkedUsed = () => {
    if (hrMarkedRef.current) return;
    hrMarkedRef.current = true;
    markGeneralQuestionsUsed(
      planRef.current.filter((s) => s.hrQuestion).map((s) => s.hrQuestion!.id.replace(/^gen_q_\d+_/, ''))
    );
  };

  /** Candidate submits a spoken/typed answer. */
  const handleFinishAnswer = async () => {
    if (busyRef.current || finishingRef.current || !currentQ || !ctxRef.current) return;

    // Stop recording and wait for the last words the browser is still finalising.
    // This is the only moment an answer ends: a pause in speaking never gets here.
    busyRef.current = true;
    setIsBusy(true);
    speechService.stopSpeaking();
    const collected = await speechService.stopAndCollect();
    setIsMicActive(false);
    if (finishingRef.current) return;

    const transcript = (collected.trim() || transcriptRef.current.trim());
    if (!transcript) {
      // nothing captured: reopen the microphone instead of submitting an empty answer
      busyRef.current = false;
      setIsBusy(false);
      setInputNotice('No answer was captured yet. Speak or type your answer, or use Skip to move on.');
      setAiState('listening');
      startCandidateListening();
      return;
    }
    updateTranscript(transcript);

    setAiState('thinking');
    ensureHrMarkedUsed();

    const answer: CandidateAnswer = {
      questionId: currentQ.id,
      transcript,
      durationSeconds: Math.max(5, elapsedRef.current),
      timestamp: new Date().toLocaleTimeString(),
    };
    answersRef.current = [...answersRef.current, answer];

    const slot = planRef.current[positionRef.current];
    const project = slot?.projectIndex !== undefined ? resume.projects[slot.projectIndex] : undefined;
    const analysis = recordAnswer(ctxRef.current, currentQ, transcript, positionRef.current + 1, project?.name);
    lastTurnRef.current = { skipped: false, answer: transcript, analysis };

    // Evaluate in the background (one call per answer); the interview keeps moving.
    evalPromisesRef.current.set(
      currentQ.id,
      evaluateAnswer({ question: currentQ, answer, questionNumber: positionRef.current + 1, profile, resume })
    );

    advance(positionRef.current);
  };

  /** Skip: no audio processing, no STT, no LLM call, score 0, immediately next. */
  const handleSkip = () => {
    if (busyRef.current || finishingRef.current || !currentQ || !ctxRef.current) return;
    busyRef.current = true;
    speechService.stopListening();
    speechService.stopSpeaking();
    setIsMicActive(false);
    ensureHrMarkedUsed();

    const pos = positionRef.current;
    const answer: CandidateAnswer = {
      questionId: currentQ.id,
      transcript: '',
      durationSeconds: 0,
      timestamp: new Date().toLocaleTimeString(),
      skipped: true,
    };
    answersRef.current = [...answersRef.current, answer];
    skippedEvalsRef.current.set(
      currentQ.id,
      skippedEvaluation({
        questionId: currentQ.id,
        questionNumber: pos + 1,
        questionText: currentQ.questionText,
        questionKind: currentQ.kind ?? 'technical',
        difficulty: currentQ.difficulty ?? 'medium',
      })
    );
    // A skip is not an answer: it adds no evidence to the context and is never acknowledged like one.
    recordSkip(ctxRef.current, currentQ, pos + 1);
    lastTurnRef.current = { skipped: true };

    advance(pos);
  };

  // ---------------------------------------------------------------------------
  // Finish / terminate
  // ---------------------------------------------------------------------------

  const stopAllMedia = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }
  };

  const finishInterview = async (status: InterviewStatus, reason?: string) => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    setAiState('finished');
    setIsEvaluating(true);
    setIsBusy(false);
    speechService.stopListening();
    speechService.stopSpeaking();
    setIsMicActive(false);

    const integrity = proctorService.getIntegrityState();
    proctorService.stop();
    stopAllMedia();
    if (status === 'completed') speechService.speak(CLOSING_LINE, { rate: 1.0 });

    try {
      // Questions that were reached, in order. Unreached questions are not part of the report.
      const evaluations: QuestionEvaluation[] = [];
      for (const q of askedRef.current) {
        const skipped = skippedEvalsRef.current.get(q.id);
        if (skipped) {
          evaluations.push(skipped);
          continue;
        }
        const pending = evalPromisesRef.current.get(q.id);
        if (pending) evaluations.push(await pending);
        // else: question was on screen when the interview ended and never answered: not attempted
      }
      evaluations.forEach((e, i) => (e.questionNumber = i + 1));

      const { overallScore, verdict } = computeReportNumbers(evaluations);
      const summary = await generateInterviewSummary({
        profile,
        resume,
        evaluations,
        overallScore,
        verdict,
        terminated: status === 'terminated',
        terminationReason: reason,
      });

      const report = buildFinalReport(
        {
          profile,
          resume,
          evaluations,
          plannedQuestions: TOTAL,
          status,
          terminationReason: reason,
          durationSeconds: sessionSecondsRef.current,
          flags: integrity.flags,
          proctorEvents: [...proctorLogsRef.current].reverse(),
        },
        summary
      );
      onInterviewComplete(report);
    } catch (err) {
      console.error('Report generation failed:', err);
      setFinishError('The report could not be generated. Please try again.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleAbort = () => {
    if (!window.confirm('Exit the interview? Your progress will not be saved or scored.')) return;
    runIdRef.current++;
    finishingRef.current = true;
    stopAllMedia();
    proctorService.stop();
    speechService.stopListening();
    speechService.stopSpeaking();
    if (proctorService.isFullscreen()) proctorService.exitFullscreen();
    onCancel();
  };

  const handleReEnterFullscreen = () => {
    if (containerRef.current) {
      proctorService.requestFullscreen(containerRef.current);
    }
    setFlagModalEvent(null);
  };

  const isHrPhase = !!currentQ && planRef.current[position]?.branch === 'hr';
  const treeLabel = currentQ?.treeNode ? QUESTION_TREE[currentQ.treeNode]?.label : undefined;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-[#04060A] text-white flex flex-col justify-between overflow-hidden select-none font-sans"
    >
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(121,40,202,0.12)_0%,transparent_60%)] pointer-events-none"></div>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"></div>

      {/* Top HUD Bar */}
      <header className="relative z-20 px-6 py-3.5 border-b border-white/10 bg-[#07090F]/90 backdrop-blur-2xl flex items-center justify-between font-mono">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-dark-900 border border-white/10 text-xs">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            <span className="text-rose-400 font-bold">REC</span>
            <span className="text-slate-400">[{formatTimer(totalSessionSeconds)}]</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-md bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] text-xs font-bold">
            <span>{profile.targetCompany.toUpperCase()}</span>
            <span className="text-slate-500">//</span>
            <span>{profile.targetRole.toUpperCase()}</span>
          </div>

          {!isLoadingQuestions && (
            <span className="text-xs text-slate-300">
              {currentQ ? (
                <>
                  Q: <strong className="text-[#CCFF00]">{String(position + 1).padStart(2, '0')}</strong> / {TOTAL}
                </>
              ) : (
                <strong className="text-[#CCFF00]">WELCOME</strong>
              )}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-dark-900 border border-white/10 text-xs">
            <Shield className={`w-3.5 h-3.5 ${flagCount > 0 ? 'text-amber-400' : 'text-[#CCFF00]'}`} />
            <span className="text-slate-400">
              FLAGS: <strong className={flagCount > 0 ? 'text-amber-400' : 'text-[#CCFF00]'}>{flagCount}/3</strong>
            </span>
          </div>

          <button
            onClick={handleAbort}
            className="px-3 py-1 rounded-md bg-dark-900 hover:bg-rose-500/20 hover:text-rose-300 border border-white/10 text-xs text-slate-400 transition-all cursor-pointer"
          >
            EXIT
          </button>
        </div>
      </header>

      {/* Soft warning banner (does not consume a flag) */}
      {warningBanner && !isEvaluating && (
        <div className="relative z-20 mx-auto mt-3 max-w-3xl w-[92%] px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="flex-1">WARNING: {warningBanner}</span>
          {!proctorService.isFullscreen() && (
            <button
              onClick={handleReEnterFullscreen}
              className="px-2 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-100 text-[10px] font-bold cursor-pointer"
            >
              FULL SCREEN
            </button>
          )}
        </div>
      )}

      {/* Main Chamber Stage */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-6 py-6 flex flex-col justify-between overflow-y-auto">
        {isLoadingQuestions ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 font-mono">
            <div className="w-16 h-16 rounded-2xl bg-dark-900 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00] shadow-[0_0_30px_rgba(204,255,0,0.2)] animate-pulse">
              <Terminal className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white uppercase tracking-wider font-display">
                [ PREPARING YOUR INTERVIEW... ]
              </h3>
              <p className="text-xs text-slate-400 mt-2 max-w-md">
                Reading your resume and planning {TOTAL} questions around your experience level.
              </p>
            </div>
          </div>
        ) : isEvaluating || finishError ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 font-mono">
            <div className="w-16 h-16 rounded-2xl bg-dark-900 border border-rose-500/40 flex items-center justify-center text-rose-400 shadow-[0_0_30px_rgba(255,77,0,0.2)] animate-pulse">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white uppercase tracking-wider font-display">
                {terminationReason ? '[ INTERVIEW TERMINATED ]' : '[ GENERATING YOUR REPORT... ]'}
              </h3>
              {terminationReason && <p className="text-sm text-rose-300 mt-2 max-w-md">{terminationReason}</p>}
              <p className="text-xs text-slate-400 mt-2 max-w-md">
                {finishError
                  ? finishError
                  : 'Finalising answer evaluations, calculating scores and compiling your report.'}
              </p>
              {finishError && (
                <button
                  onClick={onCancel}
                  className="mt-4 px-4 py-2 rounded-lg bg-dark-900 border border-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  Back to setup
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-6">
              {/* AI Avatar Pulse Orb */}
              <div className="flex flex-col items-center justify-center text-center">
                <div className="relative mb-4">
                  <div
                    className={`w-28 h-28 rounded-2xl flex items-center justify-center transition-all duration-500 border ${
                      aiState === 'speaking'
                        ? 'bg-dark-900 border-[#CCFF00] shadow-[0_0_35px_rgba(204,255,0,0.4)] scale-105'
                        : aiState === 'listening'
                        ? 'bg-dark-900 border-cyan-400 shadow-[0_0_35px_rgba(0,223,216,0.3)] scale-100'
                        : 'bg-dark-950 border-white/10'
                    }`}
                  >
                    <div className="w-20 h-20 rounded-xl bg-[#07090F] flex items-center justify-center border border-white/10">
                      {aiState === 'speaking' ? (
                        <Radio className="w-8 h-8 text-[#CCFF00] animate-pulse" />
                      ) : aiState === 'listening' ? (
                        <Mic className="w-8 h-8 text-cyan-400 animate-bounce" />
                      ) : (
                        <Volume2 className="w-8 h-8 text-slate-500" />
                      )}
                    </div>
                  </div>

                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-mono uppercase font-bold tracking-wider backdrop-blur-md border shadow-md whitespace-nowrap bg-dark-950 border-white/20">
                    {aiState === 'speaking' && <span className="text-[#CCFF00]">● INTERVIEWER SPEAKING...</span>}
                    {aiState === 'listening' && <span className="text-cyan-400">● LISTENING TO YOUR ANSWER...</span>}
                    {aiState === 'thinking' && <span className="text-amber-400">● INTERVIEWER IS THINKING...</span>}
                  </div>
                </div>

                {currentQ && (
                  <div className="flex flex-wrap items-center justify-center gap-2 mb-3 mt-1 font-mono">
                    {currentQ.isFollowUp ? (
                      <span className="text-[10px] text-purple-300 font-bold uppercase tracking-widest bg-purple-500/20 border border-purple-500/40 px-3 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-purple-300" />
                        BUILDS ON YOUR PREVIOUS ANSWER
                      </span>
                    ) : isHrPhase ? (
                      <span className="text-[10px] text-cyan-300 font-bold uppercase tracking-widest bg-cyan-500/10 border border-cyan-500/30 px-3 py-0.5 rounded-full">
                        GENERAL / HR QUESTION
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#CCFF00] font-bold uppercase tracking-widest bg-[#CCFF00]/10 border border-[#CCFF00]/30 px-3 py-0.5 rounded-full">
                        RESUME & PROJECT
                      </span>
                    )}

                    <span className="text-[10px] text-slate-300 uppercase tracking-widest bg-white/5 border border-white/10 px-3 py-0.5 rounded-full">
                      {(treeLabel ?? currentQ.targetFocus).toUpperCase()}
                    </span>

                    {currentQ.engineSource === 'LIVE_AI' ? (
                      <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-400" />
                        LIVE AI ({currentQ.modelUsed || 'GEMINI'})
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Terminal className="w-3 h-3 text-amber-400" />
                        {isHrPhase ? 'GENERAL QUESTION DB' : 'LOCAL ENGINE'}
                      </span>
                    )}
                  </div>
                )}

                {/* Welcome greeting (spoken before the first question) */}
                {greetingText && !currentQ && (
                  <div className="hud-panel p-6 sm:p-7 rounded-2xl border border-white/10 max-w-3xl mx-auto shadow-2xl">
                    <p className="text-base sm:text-xl font-semibold text-white font-display leading-relaxed">{greetingText}</p>
                  </div>
                )}

                {/* Big Question Card */}
                {currentQ && (
                  <div className="hud-panel p-6 sm:p-7 rounded-2xl border border-white/10 max-w-3xl mx-auto shadow-2xl relative group">
                    {currentQ.acknowledgement && (
                      <p className="text-xs sm:text-sm text-slate-400 italic mb-2 font-mono">
                        {currentQ.acknowledgement}
                      </p>
                    )}
                    <p className="text-lg sm:text-2xl font-bold text-white font-display leading-relaxed">
                      "{currentQ.questionText}"
                    </p>

                    <div className="mt-4 flex items-center justify-center gap-3">
                      <button
                        onClick={handleReplayQuestion}
                        className="text-xs font-mono text-slate-400 hover:text-[#CCFF00] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Replay Audio Prompt
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Candidate Speech & Text Box */}
              <div className="max-w-3xl mx-auto w-full hud-panel p-5 rounded-2xl border border-white/10 relative space-y-3 font-mono">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
                    <Activity className={`w-4 h-4 ${isMicActive ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`} />
                    YOUR ANSWER (SPEAK — TRANSCRIPT APPEARS HERE)
                  </span>

                  <span className="text-xs text-slate-400">
                    DURATION: <strong className="text-white">{elapsedSeconds}s</strong>
                  </span>
                </div>

                {(inputNotice || cameraError) && (
                  <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                    {inputNotice || cameraError}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={currentTranscript}
                  onChange={(e) => {
                    updateTranscript(e.target.value);
                    speechService.setTranscript(e.target.value);
                  }}
                  disabled={isBusy}
                  placeholder={
                    aiState === 'speaking'
                      ? 'Interviewer is speaking. Your microphone will open automatically...'
                      : 'Speak into your microphone. Use this box only to correct the transcript.'
                  }
                  className="w-full bg-dark-950/80 border border-white/10 rounded-xl p-3 text-xs sm:text-sm text-[#CCFF00] placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] transition-all resize-none font-mono"
                />

                {isMicActive && (
                  <div className="flex items-center justify-center gap-1 h-3.5 pt-1">
                    {[20, 60, 40, 90, 70, 100, 50, 80, 40, 95, 60, 30, 85, 50, 75, 30].map((h, i) => (
                      <div
                        key={i}
                        className="w-1 bg-gradient-to-t from-cyan-500 to-[#CCFF00] rounded-t-sm animate-pulse"
                        style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Chamber Actions */}
            <div className="max-w-3xl mx-auto w-full pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono">
              <div className="text-[11px] text-slate-400 text-center sm:text-left">
                💡 <strong className="text-white">TIP:</strong> Explain your reasoning and give a real example from your own work.
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={isBusy || !currentQ}
                  onClick={handleSkip}
                  className="tactile-btn flex-1 sm:flex-none px-5 py-3.5 rounded-xl bg-dark-950 border border-white/15 hover:border-rose-400/60 hover:text-rose-300 disabled:opacity-40 text-slate-300 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>SKIP</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy || !currentQ}
                  onClick={handleFinishAnswer}
                  className="tactile-btn flex-1 sm:flex-none px-7 py-3.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] disabled:opacity-50 text-black font-black text-xs shadow-[0_0_25px_rgba(204,255,0,0.3)] transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                >
                  {isBusy ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" />
                      <span>INTERVIEWER IS THINKING...</span>
                    </>
                  ) : (
                    <>
                      <span>SUBMIT ANSWER & CONTINUE</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Floating Picture-in-Picture Webcam & Integrity HUD */}
      <div className="fixed bottom-4 right-4 z-30 w-44 sm:w-56 rounded-2xl bg-dark-950 border border-white/15 backdrop-blur-2xl overflow-hidden shadow-2xl transition-all font-mono">
        <div className="relative aspect-video bg-black">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
          <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
            <span
              className={`w-2 h-2 rounded-full ${
                faceCount === 1 ? 'bg-[#CCFF00] animate-pulse' : 'bg-rose-500 animate-ping'
              }`}
            />
            <span className="text-[8px] font-bold text-white bg-black/80 px-1.5 py-0.5 rounded border border-white/10">
              {faceCount === 1 ? '1 PERSON' : faceCount === 0 ? 'NO PERSON' : `${faceCount} PEOPLE`}
            </span>
          </div>
        </div>
        <div className="p-2 flex items-center justify-between text-[9px] text-slate-400 bg-dark-900 border-t border-white/5">
          <span>INTEGRITY // MONITORED</span>
          <span className={flagCount > 0 ? 'text-amber-400 font-bold' : 'text-[#CCFF00]'}>{flagCount}/3 FLAGS</span>
        </div>
      </div>

      {/* Integrity Flag Modal */}
      {flagModalEvent && !terminationReason && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl font-mono">
          <div className="relative w-full max-w-md bg-dark-950 border border-rose-500/50 rounded-2xl p-6 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto animate-bounce">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-base font-black text-white uppercase tracking-wider font-display">
                [ INTEGRITY FLAG {flagModalEvent.flagNumber ?? flagCount} OF 3 ]
              </h3>
              <p className="text-xs text-rose-400 mt-1">{flagModalEvent.message}</p>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              At 3 flags the interview ends automatically and a report is generated. Keep exactly one person in view,
              stay on this page, answer by speaking and do not take screenshots.
            </p>

            <button
              onClick={handleReEnterFullscreen}
              className="tactile-btn w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>UNDERSTOOD — RETURN TO INTERVIEW</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
