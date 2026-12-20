import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { useAuthStore } from '../stores/authStore.js';
import { Lock, Mail, ArrowRight, Sparkles } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [loginInput, setLoginInput] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginInput || !password) {
      setError('Please fill in both email/username and password.');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      await login({ login: loginInput, password });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoLogin = async (userType: 'demo' | 'admin') => {
    setIsLoading(true);
    setError('');
    try {
      if (userType === 'admin') {
        await login({ login: 'admin@alix.social', password: 'admin123' });
      } else {
        await login({ login: 'demo@alix.social', password: 'Alix2026!' });
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white flex flex-col justify-center items-center p-4 selection:bg-alix-emerald selection:text-alix-navy">
      <div className="w-full max-w-md bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-8 shadow-xl">
        {/* Logo and Brand */}
        <div className="flex flex-col items-center text-center mb-8">
          <Logo size={52} showText textClassName="text-3xl font-extrabold tracking-wider bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent font-sans mt-2" />
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Welcome back to the ALIX community
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Email or Username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="Enter email or username"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-alix-blue dark:text-alix-mint hover:underline font-medium"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-sm shadow-xl shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2 mt-2"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Login Helpers */}
        <div className="mt-6 pt-6 border-t border-alix-lightBorder dark:border-alix-darkBorder">
          <span className="block text-center text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Quick One-Click Test Accounts
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('demo')}
              className="py-2.5 px-3 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder hover:border-alix-emerald bg-slate-50 dark:bg-alix-navy text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-alix-emerald" />
              <span>Demo User</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('admin')}
              className="py-2.5 px-3 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder hover:border-alix-blue bg-slate-50 dark:bg-alix-navy text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-alix-blue" />
              <span>Admin User</span>
            </button>
          </div>
        </div>

        {/* Link to Register */}
        <p className="text-center text-sm text-slate-500 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-alix-blue dark:text-alix-mint hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};
