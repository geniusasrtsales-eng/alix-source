import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { useAuthStore } from '../stores/authStore.js';
import { User, Mail, Lock, Calendar, Check, ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptTerms) {
      setError('You must accept the Terms and Community Guidelines to create an account.');
      return;
    }

    // Check age >= 13
    const birthDate = new Date(dateOfBirth);
    const ageDiff = Date.now() - birthDate.getTime();
    const age = Math.abs(new Date(ageDiff).getUTCFullYear() - 1970);
    if (age < 13) {
      setError('You must be at least 13 years old to join ALIX.');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      await register({
        full_name: fullName,
        username,
        email,
        password,
        date_of_birth: dateOfBirth,
        accept_terms: true,
      });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white flex flex-col justify-center items-center p-4 selection:bg-alix-emerald selection:text-alix-navy py-12">
      <div className="w-full max-w-md bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-8 shadow-xl">
        <div className="flex flex-col items-center text-center mb-6">
          <Logo size={48} showText textClassName="text-3xl font-extrabold tracking-wider bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent font-sans mt-2" />
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Create your account to start sharing moments
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="e.g. Jordan Hayes"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Username
            </label>
            <div className="relative">
              <span className="text-slate-400 font-bold absolute left-4 top-1/2 -translate-y-1/2 text-sm">@</span>
              <input
                type="text"
                required
                placeholder="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Date of Birth
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 pt-2 cursor-pointer text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              required
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 accent-alix-emerald rounded"
            />
            <span>
              I agree to the ALIX{' '}
              <Link to="/legal/terms" className="text-alix-emerald underline">Terms</Link>,{' '}
              <Link to="/legal/privacy" className="text-alix-emerald underline">Privacy Policy</Link>, and{' '}
              <Link to="/legal/guidelines" className="text-alix-emerald underline">Community Guidelines</Link>.
            </span>
          </label>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-sm shadow-xl shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2 pt-3"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Complete Registration</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-alix-blue dark:text-alix-mint hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
