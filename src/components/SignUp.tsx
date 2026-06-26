import React, { useState } from 'react';
import { Mail, Lock, User, Loader2, Eye, EyeOff, Sparkles, CheckCircle, XCircle, ShieldCheck } from 'lucide-react';
import { signUpUser } from '../auth';
import { UserProfile } from '../types';

interface SignUpProps {
  onSignUpSuccess: (profile: UserProfile) => void;
  onGoToLogin: () => void;
}

export default function SignUp({ onSignUpSuccess, onGoToLogin }: SignUpProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Client-side username validation indicators
  const isUsernameValid = username.trim().length >= 3 && username.trim().length <= 20 && /^[a-zA-Z0-9_]+$/.test(username);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password) return;

    if (!isUsernameValid) {
      setError('Username must be 3-20 characters and contain only letters, numbers, or underscores.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const profile = await signUpUser(username, email, password);
      onSignUpSuccess(profile);
    } catch (err: any) {
      console.error(err);
      let errMsg = err.message || 'Registration failed. Please check details and try again.';
      if (err.code === 'auth/email-already-in-use') {
        errMsg = 'This email address is already in use.';
      } else if (err.code === 'auth/invalid-email') {
        errMsg = 'Invalid email address format.';
      } else if (err.code === 'auth/weak-password') {
        errMsg = 'Password is too weak. Must be at least 6 characters.';
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 md:p-10 bg-white/90 dark:bg-slate-900/90 rounded-[24px] shadow-2xl border border-slate-100/80 dark:border-slate-800 backdrop-blur-md transition-all duration-300 relative overflow-hidden">
      
      {/* Decorative accent background glows */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl" />
      
      <div className="text-center mb-6 relative">
        <div className="inline-flex p-3 bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-2xl mb-4.5 shadow-sm">
          <Sparkles size={30} />
        </div>
        <h2 id="signup-title" className="text-3xl font-sans font-extrabold tracking-tight text-slate-900 dark:text-white">
          Create Account
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-sans">
          Join Zingo and initiate secure peer chats today.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4.5 relative">
        {/* Username Field */}
        <div>
          <label htmlFor="signup-username" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 font-bold">
            Username
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
              <User size={18} />
            </span>
            <input
              id="signup-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))} // No spaces
              placeholder="choose_username"
              className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
            />
          </div>
          {username.length > 0 && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-sans">
              {isUsernameValid ? (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                  <CheckCircle size={12} /> Valid structure
                </span>
              ) : (
                <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1">
                  <XCircle size={12} /> Alphanumeric/Underscore, 3-20 chars
                </span>
              )}
            </div>
          )}
        </div>

        {/* Email Field */}
        <div>
          <label htmlFor="signup-email" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 font-bold">
            Email Address
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
              <Mail size={18} />
            </span>
            <input
              id="signup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your_email@example.com"
              className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
            />
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label htmlFor="signup-password" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 font-bold">
            Password
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
              <Lock size={18} />
            </span>
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="•••••••• (Min 6 chars)"
              className="w-full pl-11 pr-11 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
            />
            <button
              id="btn-signup-toggle-pwd"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 transition cursor-pointer"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Confirm Password Field */}
        <div>
          <label htmlFor="signup-confirm-password" className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 font-bold">
            Confirm Password
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 dark:text-purple-400">
              <Lock size={18} />
            </span>
            <input
              id="signup-confirm-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm transition"
            />
          </div>
        </div>

        {error && (
          <div id="signup-error-container" className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100/50 dark:border-rose-900/40 rounded-2xl flex items-start gap-2.5">
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">
              {error}
            </p>
          </div>
        )}

        <button
          id="btn-submit-signup"
          type="submit"
          disabled={loading || (username.length > 0 && !isUsernameValid)}
          className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white py-3.5 rounded-2xl font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-purple-500/10 cursor-pointer mt-2"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Creating Account...</span>
            </>
          ) : (
            <span>Sign Up</span>
          )}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/60 text-center flex flex-col gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <button
            id="btn-signup-goto-login"
            onClick={onGoToLogin}
            className="font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
          >
            Log in here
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
