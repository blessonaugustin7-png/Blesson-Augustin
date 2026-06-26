import React, { useState } from 'react';
import { Mail, Lock, Loader2, Eye, EyeOff, Sparkles, ShieldCheck, Send } from 'lucide-react';
import { loginUser, resendVerificationEmail } from '../auth';
import { UserProfile } from '../types';

interface LoginProps {
  onLoginSuccess: (profile: UserProfile) => void;
  onGoToSignUp: () => void;
  onGoToForgotPassword: () => void;
}

export default function Login({ onLoginSuccess, onGoToSignUp, onGoToForgotPassword }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setLoading(true);
    setError('');
    setShowResend(false);
    setResendMessage('');

    try {
      const profile = await loginUser(email.trim(), password);
      onLoginSuccess(profile);
    } catch (err: any) {
      console.error(err);
      let errMsg = 'Invalid email or password. Please try again.';
      if (err.code === 'auth/user-not-found') {
        errMsg = 'No user found with this email.';
      } else if (err.code === 'auth/wrong-password') {
        errMsg = 'Incorrect password.';
      } else if (err.code === 'auth/invalid-email') {
        errMsg = 'Invalid email address format.';
      } else if (err.code === 'auth/email-not-verified') {
        errMsg = err.message;
        setShowResend(true);
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setLoading(true);
    setError('');
    setResendMessage('');
    try {
      await resendVerificationEmail(email.trim(), password);
      setResendMessage('Verification email resent successfully! Check your inbox.');
      setShowResend(false);
    } catch (err: any) {
      setError('Failed to resend verification email. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 md:p-10 bg-white/90 dark:bg-slate-900/90 rounded-[24px] shadow-2xl border border-slate-100/80 dark:border-slate-800 backdrop-blur-md transition-all duration-300 relative overflow-hidden">
      
      {/* Decorative accent background glows */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl" />
      
      <div className="text-center mb-8 relative">
        <div className="inline-flex p-3 bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-2xl mb-4.5 shadow-sm">
          <Sparkles size={30} />
        </div>
        <h2 id="login-title" className="text-3xl font-sans font-extrabold tracking-tight text-slate-900 dark:text-white">
          Welcome back
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-sans">
          Log in to your secure Zingo chat channel.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 relative">
        
        {/* Email Address */}
        <div>
          <label htmlFor="login-email" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 font-bold">
            Email Address
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
              <Mail size={18} />
            </span>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label htmlFor="login-password" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold">
              Password
            </label>
            <button
              id="btn-goto-forgot"
              type="button"
              onClick={onGoToForgotPassword}
              className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
            >
              Forgot?
            </button>
          </div>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
              <Lock size={18} />
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-11 pr-11 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
            />
            <button
              id="btn-toggle-password-view"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 transition cursor-pointer"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && (
          <div id="login-error-container" className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100/50 dark:border-rose-900/40 rounded-2xl flex flex-col items-start gap-2.5">
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">
              {error}
            </p>
            {showResend && (
              <button
                type="button"
                onClick={handleResendVerification}
                className="text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100/50 dark:bg-rose-900/40 px-3 py-1.5 rounded-lg hover:bg-rose-200/50 dark:hover:bg-rose-800/40 transition cursor-pointer flex items-center gap-1.5"
              >
                <Send size={12} />
                <span>Resend Verification Email</span>
              </button>
            )}
          </div>
        )}

        {resendMessage && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-900/40 rounded-2xl flex items-start gap-2.5">
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium leading-relaxed">
              {resendMessage}
            </p>
          </div>
        )}

        <button
          id="btn-submit-login"
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white py-3.5 rounded-2xl font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-purple-500/10 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Logging in...</span>
            </>
          ) : (
            <span>Log In</span>
          )}
        </button>
      </form>

      <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/60 text-center flex flex-col gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Don't have an account?{' '}
          <button
            id="btn-goto-signup"
            onClick={onGoToSignUp}
            className="font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
          >
            Sign up now
          </button>
        </p>
        
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-mono">
          <ShieldCheck size={14} className="text-emerald-500" />
          <span>Real-time Secure Connection active</span>
        </div>
      </div>
    </div>
  );
}
