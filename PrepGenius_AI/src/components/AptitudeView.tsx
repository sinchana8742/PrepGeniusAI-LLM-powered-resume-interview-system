import React, { useMemo, useRef, useState } from 'react';
import { Brain, CheckCircle2, XCircle, ArrowRight, RotateCcw, Play } from 'lucide-react';
import { APTITUDE_QUESTIONS, APTITUDE_TOTAL } from '../data/aptitudeQuestions';
import { useAppData } from '../context/AppDataContext';
import { formatLongDate } from '../services/format';

type Phase = 'intro' | 'quiz' | 'result';

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * Aptitude practice: 30 fixed multiple-choice questions, no AI involved.
 * Pick an answer, Submit, see correct/incorrect with the explanation, then Next.
 * The final score is saved against the signed-in user.
 */
export const AptitudeView: React.FC = () => {
  const { aptitude, saveAptitude } = useAppData();

  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const savedRef = useRef(false);

  const question = APTITUDE_QUESTIONS[index];

  const start = () => {
    setPhase('quiz');
    setIndex(0);
    setSelected(null);
    setSubmitted(false);
    setAnswers({});
    setSaveState('idle');
    setSaveError(null);
    savedRef.current = false;
  };

  const submit = () => {
    if (!selected || submitted) return;
    setAnswers((a) => ({ ...a, [question.id]: selected }));
    setSubmitted(true);
  };

  const finish = async (finalAnswers: Record<number, string>) => {
    setPhase('result');
    if (savedRef.current) return;
    savedRef.current = true; // one saved result per attempt
    const score = APTITUDE_QUESTIONS.filter((q) => finalAnswers[q.id] === q.correct_answer).length;
    setSaveState('saving');
    const outcome = await saveAptitude(score, APTITUDE_TOTAL);
    setSaveState(outcome.saved ? 'saved' : 'failed');
    setSaveError(outcome.error ?? null);
  };

  const next = () => {
    if (!submitted) return;
    if (index + 1 >= APTITUDE_TOTAL) {
      void finish(answers);
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setSubmitted(false);
  };

  const result = useMemo(() => {
    const correct = APTITUDE_QUESTIONS.filter((q) => answers[q.id] === q.correct_answer).length;
    const byTopic: Record<string, { correct: number; total: number }> = {};
    APTITUDE_QUESTIONS.forEach((q) => {
      byTopic[q.topic] ??= { correct: 0, total: 0 };
      byTopic[q.topic].total++;
      if (answers[q.id] === q.correct_answer) byTopic[q.topic].correct++;
    });
    return {
      correct,
      incorrect: APTITUDE_TOTAL - correct,
      percentage: Math.round((correct / APTITUDE_TOTAL) * 100),
      byTopic,
    };
  }, [answers]);

  // ------------------------------------------------------------------ intro
  if (phase === 'intro') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 font-mono">
        <div className="hud-panel hud-corners p-6 sm:p-8 rounded-3xl border border-white/10 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs text-[#CCFF00] font-bold uppercase">
            <Brain className="w-4 h-4" /> [ APTITUDE // PRACTICE ]
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-display uppercase tracking-tight">Aptitude Practice</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {APTITUDE_TOTAL} important multiple-choice questions across 15 topics: percentages, profit and loss, ratio, averages, simple and
            compound interest, time and work, speed and distance, ages, number system, HCF and LCM, probability, permutations and
            combinations, data interpretation and logical reasoning. This is not an AI interview: the questions and answers are fixed and
            verified.
          </p>
          <button
            onClick={start}
            className="tactile-btn px-6 py-3.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-black text-xs shadow-[0_0_25px_rgba(204,255,0,0.3)] flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" /> START PRACTICE
          </button>
        </div>

        <div className="hud-panel p-5 rounded-2xl border border-white/10 space-y-3">
          <div className="text-xs font-bold text-white uppercase tracking-wider">Your recent attempts</div>
          {aptitude.length === 0 ? (
            <p className="text-xs text-slate-400">No attempts yet.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {aptitude.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between p-2.5 rounded-lg bg-dark-950 border border-white/5">
                  <span className="text-slate-300">{formatLongDate(a.practiceDate)}</span>
                  <span className="text-white font-bold">
                    {a.score}/{a.totalQuestions}
                  </span>
                  <span className={a.percentage >= 70 ? 'text-emerald-400' : a.percentage >= 40 ? 'text-amber-400' : 'text-rose-400'}>{a.percentage}%</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------------- result
  if (phase === 'result') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 font-mono">
        <div className="hud-panel hud-corners p-6 sm:p-8 rounded-3xl border border-white/10 space-y-6">
          <div className="text-xs text-[#CCFF00] font-bold uppercase">[ APTITUDE // RESULT ]</div>
          <h1 className="text-2xl font-black text-white font-display uppercase">Aptitude Result</h1>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Score', `${result.correct} / ${APTITUDE_TOTAL}`, 'text-[#CCFF00]'],
              ['Percentage', `${result.percentage}%`, 'text-cyan-400'],
              ['Correct', String(result.correct), 'text-emerald-400'],
              ['Incorrect', String(result.incorrect), 'text-rose-400'],
            ].map(([label, value, color]) => (
              <div key={label} className="p-4 rounded-2xl bg-dark-950 border border-white/10 text-center">
                <div className="text-[10px] text-slate-500 uppercase font-bold">{label}</div>
                <div className={`text-2xl font-black mt-1 ${color}`}>{value}</div>
              </div>
            ))}
          </div>

          <div className="text-[11px]">
            {saveState === 'saving' && <span className="text-slate-400">Saving your result...</span>}
            {saveState === 'saved' && <span className="text-emerald-400">Result saved to your profile.</span>}
            {saveState === 'failed' && (
              <span className="text-amber-300">Could not save this result{saveError ? `: ${saveError}` : '.'}</span>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-white uppercase tracking-wider">By topic</div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {Object.entries(result.byTopic).map(([topic, t]) => (
                <li key={topic} className="flex items-center justify-between p-2.5 rounded-lg bg-dark-950 border border-white/5">
                  <span className="text-slate-300 truncate pr-2">{topic}</span>
                  <strong className={t.correct === t.total ? 'text-emerald-400' : t.correct === 0 ? 'text-rose-400' : 'text-amber-400'}>
                    {t.correct}/{t.total}
                  </strong>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={start}
            className="tactile-btn px-6 py-3.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-black text-xs flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> TRY AGAIN
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------- quiz
  const isCorrect = submitted && selected === question.correct_answer;
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-5 font-mono">
      <div className="flex items-center justify-between text-xs">
        <div className="font-black text-white uppercase tracking-wider">Aptitude Practice</div>
        <div className="text-slate-400">
          Question <strong className="text-[#CCFF00]">{index + 1}</strong> of {APTITUDE_TOTAL}
        </div>
      </div>
      <div className="w-full h-1.5 rounded-full bg-dark-900 overflow-hidden">
        <div className="h-full bg-[#CCFF00] transition-all duration-300" style={{ width: `${((index + (submitted ? 1 : 0)) / APTITUDE_TOTAL) * 100}%` }} />
      </div>

      <div className="hud-panel p-6 rounded-2xl border border-white/10 space-y-5">
        <div className="text-[10px] uppercase tracking-widest text-cyan-300 font-bold">{question.topic}</div>
        <p className="text-base sm:text-lg font-bold text-white leading-relaxed">{question.question}</p>

        <div role="radiogroup" aria-label="Answer options" className="space-y-2.5">
          {question.options.map((opt, i) => {
            const chosen = selected === opt;
            const isRight = submitted && opt === question.correct_answer;
            const isWrongChoice = submitted && chosen && opt !== question.correct_answer;
            return (
              <button
                key={opt}
                role="radio"
                aria-checked={chosen}
                disabled={submitted}
                onClick={() => setSelected(opt)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm flex items-center gap-3 transition-all cursor-pointer disabled:cursor-default ${
                  isRight
                    ? 'bg-emerald-500/10 border-emerald-500/60 text-emerald-100'
                    : isWrongChoice
                    ? 'bg-rose-500/10 border-rose-500/60 text-rose-100'
                    : chosen
                    ? 'bg-[#CCFF00]/10 border-[#CCFF00]/60 text-white'
                    : 'bg-dark-950 border-white/10 text-slate-200 hover:border-white/30'
                }`}
              >
                <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] font-bold shrink-0 ${chosen || isRight ? 'border-current' : 'border-white/20 text-slate-400'}`}>
                  {LETTERS[i]}
                </span>
                <span className="flex-1">{opt}</span>
                {isRight && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                {isWrongChoice && <XCircle className="w-4 h-4 text-rose-400" />}
              </button>
            );
          })}
        </div>

        {submitted && (
          <div role="status" className={`p-4 rounded-xl border space-y-2 ${isCorrect ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-rose-500/5 border-rose-500/30'}`}>
            <div className={`text-sm font-black ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>{isCorrect ? 'Correct!' : 'Incorrect'}</div>
            {!isCorrect && (
              <div className="text-xs text-slate-300">
                Correct answer: <strong className="text-white">{question.correct_answer}</strong>
              </div>
            )}
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">Explanation:</strong> {question.explanation}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          {!submitted ? (
            <button
              onClick={submit}
              disabled={!selected}
              className="tactile-btn px-6 py-3 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] disabled:opacity-40 disabled:cursor-not-allowed text-black font-black text-xs cursor-pointer"
            >
              SUBMIT
            </button>
          ) : (
            <button
              onClick={next}
              className="tactile-btn px-6 py-3 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-black font-black text-xs flex items-center gap-2 cursor-pointer"
            >
              {index + 1 >= APTITUDE_TOTAL ? 'SEE RESULT' : 'NEXT QUESTION'} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
