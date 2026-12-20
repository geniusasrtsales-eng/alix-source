import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { api } from '../services/api.js';
import { Mail, Lock, CheckCircle2, ArrowLeft } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setError('');
    setIsLoading(true);
    try {
      const res = await api.forgotPassword(email);
      setMessage(res.message || 'Password reset link has been dispatched.');
      if (res.data?.reset_token) {
        setToken(res.data.reset_token);
        setStep('reset');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to process request');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newPassword) return;

    setError('');
    setIsLoading(true);
    try {
      const res = await api.resetPassword(token, newPassword);
      setMessage(res.message || 'Your password has been successfully updated.');
      setStep('request');
      setToken('');
      setNewPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-8 shadow-xl">
        <div className="flex flex-col items-center text-center mb-6">
          <Logo size={46} showText textClassName="text-2xl font-extrabold tracking-wider bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent font-sans mt-2" />
          <h2 className="text-xl font-bold mt-4 text-slate-900 dark:text-white">
            {step === 'request' ? 'Reset Your Password' : 'Create New Password'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {step === 'request'
              ? 'Enter your registered email address to receive reset instructions'
              : 'Enter your new secure password'}
          </p>
        </div>

        {message && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-xs">
            {error}
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-sm shadow-xl shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all"
            >
              {isLoading ? 'Sending...' : 'Send Recovery Link'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="Min 8 characters, 1 uppercase, 1 number"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-sm shadow-xl shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all"
            >
              {isLoading ? 'Resetting...' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="text-center mt-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-alix-emerald transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
