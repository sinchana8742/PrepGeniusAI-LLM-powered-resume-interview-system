import React, { useState } from 'react';
import { LogIn, UserPlus, Terminal, AlertTriangle, MailCheck, Eye, EyeOff } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { AuthError } from '../services/accountTypes';
import { PASSWORD_RULES, validateLogin, validateSignUp } from '../services/authValidation';

interface AuthViewProps {
  initialMode?: 'login' | 'signup';
  /** why the user is seeing this screen, e.g. "Log in to start an interview" */
  notice?: string;
  onAuthenticated: () => void;
}

const inputCls =
  'w-full bg-dark-950/80 border rounded-xl px-3.5 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00] transition-all font-mono';

export const AuthView: React.FC<AuthViewProps> = ({ initialMode = 'login', notice, onAuthenticated }) => {
  const { signIn, signUp, storageMode } = useAppData();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setErrors({});
    setServerError(null);
    setPassword('');
    setConfirmPassword('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setServerError(null);
    setInfo(null);

    const found: Record<string, string | undefined> =
      mode === 'signup' ? validateSignUp({ fullName, email, password, confirmPassword }) : validateLogin({ email, password });
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      if (mode === 'signup') {
        const result = await signUp(fullName.trim(), email.trim(), password);
        if (result.needsEmailConfirmation) {
          setInfo('Account created. Check your inbox and confirm your email address, then log in.');
          switchMode('login');
          return;
        }
      } else {
        await signIn(email.trim(), password);
      }
      onAuthenticated();
    } catch (err) {
      setServerError(err instanceof AuthError || err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const field = (name: string) => (errors[name] ? 'border-rose-500/60' : 'border-white/10');

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="hud-panel hud-corners p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] text-xs font-mono font-bold uppercase tracking-wider">
            <Terminal className="w-3.5 h-3.5" />
            {mode === 'login' ? '[ ACCESS // LOGIN ]' : '[ ACCESS // SIGN UP ]'}
          </div>
          <h1 className="text-2xl font-black text-white font-display uppercase tracking-tight">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            {mode === 'login'
              ? 'Log in to see your interview history, practice calendar and aptitude progress.'
              : 'Your interviews, scores and practice days are saved to your own profile.'}
          </p>
        </div>

        {notice && (
          <div className="text-xs font-mono text-cyan-200 bg-cyan-500/10 border border-cyan-500/30 rounded-xl px-3 py-2">{notice}</div>
        )}

        {storageMode === 'local' && (
          <div className="text-[11px] font-mono text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <span>
              <strong>Demo mode:</strong> Supabase is not configured, so accounts and history are stored only in this browser. Set
              VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for real accounts.
            </span>
          </div>
        )}

        {info && (
          <div className="text-xs font-mono text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 flex gap-2">
            <MailCheck className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={submit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-[11px] font-mono font-bold text-slate-400 uppercase">
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`${inputCls} ${field('fullName')}`}
                placeholder="Your full name"
              />
              {errors.fullName && <p className="text-[11px] text-rose-400 font-mono">{errors.fullName}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-[11px] font-mono font-bold text-slate-400 uppercase">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputCls} ${field('email')}`}
              placeholder="you@example.com"
            />
            {errors.email && <p className="text-[11px] text-rose-400 font-mono">{errors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-[11px] font-mono font-bold text-slate-400 uppercase">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls} pr-11 ${field('password')}`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-[11px] text-rose-400 font-mono">{errors.password}</p>}
            {mode === 'signup' && !errors.password && <p className="text-[11px] text-slate-500 font-mono">{PASSWORD_RULES}</p>}
          </div>

          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="text-[11px] font-mono font-bold text-slate-400 uppercase">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`${inputCls} ${field('confirmPassword')}`}
                placeholder="••••••••"
              />
              {errors.confirmPassword && <p className="text-[11px] text-rose-400 font-mono">{errors.confirmPassword}</p>}
            </div>
          )}

          {serverError && (
            <div role="alert" className="text-xs font-mono text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="tactile-btn w-full py-3.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] disabled:opacity-60 text-black font-black text-xs shadow-[0_0_25px_rgba(204,255,0,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer font-mono"
          >
            {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {busy ? 'PLEASE WAIT...' : mode === 'login' ? 'LOG IN' : 'CREATE ACCOUNT'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 font-mono">
          {mode === 'login' ? (
            <>
              New to PrepGenius?{' '}
              <button onClick={() => switchMode('signup')} className="text-[#CCFF00] font-bold hover:underline cursor-pointer">
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button onClick={() => switchMode('login')} className="text-[#CCFF00] font-bold hover:underline cursor-pointer">
                Log in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
};
