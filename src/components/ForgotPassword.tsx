import React, { useState } from 'react';
import { Mail, ArrowLeft, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { forgotPassword } from '../auth';

interface ForgotPasswordProps {
  onBackToLogin: () => void;
}

export default function ForgotPassword({ onBackToLogin }: ForgotPasswordProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await forgotPassword(email.trim());
      setSuccess(true);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to send password reset email. Please verify your email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 md:p-10 bg-white/90 dark:bg-slate-900/90 rounded-[24px] shadow-2xl border border-slate-100/80 dark:border-slate-800 backdrop-blur-md transition-all duration-300 relative overflow-hidden">
      
      {/* Back button link header */}
      <div className="flex items-center gap-2 mb-6.5 relative z-10">
        <button
          id="btn-back-to-login"
          onClick={onBackToLogin}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition text-slate-500 dark:text-slate-400 cursor-pointer"
          aria-label="Back to Login"
        >
          <ArrowLeft size={18} />
        </button>
        <span className="text-xs font-sans font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Back to Login</span>
      </div>

      <div className="text-center mb-8 relative z-10">
        <h2 id="forgot-password-title" className="text-3xl font-sans font-extrabold tracking-tight text-slate-900 dark:text-white">
          Reset Password
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-sans">
          Enter your email and we'll dispatch a secure recovery link.
        </p>
      </div>

      {success ? (
        <div
          id="forgot-password-success"
          className="p-6 bg-emerald-55/40 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl text-center relative z-10"
        >
          <CheckCircle2 size={40} className="text-emerald-500 mx-auto mb-3 animate-pulse" />
          <p className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
            Link dispatched successfully
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1.5 leading-relaxed font-sans">
            Please check the inbox of <span className="font-mono bg-white dark:bg-slate-800 px-1 py-0.5 rounded border border-emerald-100 dark:border-slate-800">{email}</span> to recover your key.
          </p>
          <button
            id="btn-success-login-back"
            onClick={onBackToLogin}
            className="mt-6 w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-purple-500/10"
          >
            Return to Login
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div>
            <label htmlFor="reset-email" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 font-bold">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
                <Mail size={18} />
              </span>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
              />
            </div>
          </div>

          {error && (
            <div id="forgot-password-error" className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100/50 dark:border-rose-900/40 rounded-2xl">
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">
                {error}
              </p>
            </div>
          )}

          <button
            id="btn-send-reset"
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white py-3.5 rounded-2xl font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-purple-500/10 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Sending Link...</span>
              </>
            ) : (
              <span>Send Recovery Link</span>
            )}
          </button>
        </form>
      )}

      <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/60 text-center relative z-10 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-mono">
        <ShieldCheck size={14} className="text-emerald-500" />
        <span>Secure directory synchronization active</span>
      </div>
    </div>
  );
}
