import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { Sparkles, Film, Heart, Shield, PhoneCall, ArrowRight, CheckCircle2 } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white transition-colors flex flex-col justify-between">
      {/* Top Header */}
      <header className="px-6 lg:px-16 py-6 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Logo size={42} showText textClassName="text-2xl font-extrabold tracking-wider bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent" />
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-full font-semibold text-sm hover:text-alix-emerald transition-colors"
          >
            Log In
          </Link>
          <Link
            to="/register"
            className="px-6 py-2.5 rounded-full bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-semibold text-sm shadow-lg shadow-alix-emerald/20 hover:opacity-95 transition-all"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 lg:px-16 py-12 flex-1 flex flex-col items-center text-center justify-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-alix-emerald/10 border border-alix-emerald/30 text-alix-emerald text-xs font-bold tracking-wide uppercase mb-6 animate-pulse-subtle">
          <Sparkles className="w-4 h-4" />
          <span>Electric Nature Social Networking</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-4xl leading-[1.1] mb-6">
          Moments, Stories & Real Connections on{' '}
          <span className="bg-gradient-to-r from-alix-blue via-alix-emerald to-alix-mint bg-clip-text text-transparent">
            ALIX
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mb-10 leading-relaxed">
          Share your world through high-resolution photography carousels, immersive vertical Reels, 24-hour Stories, direct messaging, and real-time WebRTC audio & video calls.
        </p>

        {/* Call to Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
          <Link
            to="/register"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-base shadow-xl shadow-alix-emerald/25 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <span>Create Your Account</span>
            <ArrowRight className="w-5 h-5" />
          </Link>

          <Link
            to="/login"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl border-2 border-alix-lightBorder dark:border-alix-darkBorder hover:border-alix-emerald dark:hover:border-alix-emerald font-bold text-base transition-all"
          >
            Explore as Guest / Log In
          </Link>
        </div>

        {/* Quick Demo Credentials Info Card */}
        <div className="w-full max-w-lg bg-white dark:bg-alix-darkSurface p-5 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-lg text-left mb-16">
          <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-alix-emerald mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Ready-to-Test Community Accounts</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-alix-navy border border-alix-lightBorder dark:border-alix-darkBorder">
              <span className="font-bold block text-slate-900 dark:text-white">Admin Account:</span>
              <p className="text-slate-500 font-mono">admin@alix.social</p>
              <p className="text-slate-500 font-mono">admin123</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-alix-navy border border-alix-lightBorder dark:border-alix-darkBorder">
              <span className="font-bold block text-slate-900 dark:text-white">Demo Creator:</span>
              <p className="text-slate-500 font-mono">demo@alix.social</p>
              <p className="text-slate-500 font-mono">Alix2026!</p>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full text-left">
          <div className="p-6 rounded-3xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-alix-blue/10 text-alix-blue flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2">Electric Nature</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Fresh aesthetic featuring Deep Navy, Electric Blue, and vibrant Emerald accents.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-alix-emerald/10 text-alix-emerald flex items-center justify-center mb-4">
              <Film className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2">Vertical Reels</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Fluid short videos powered by Cloudflare R2 range streaming and audio synchronization.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-alix-mint/10 text-teal-500 flex items-center justify-center mb-4">
              <PhoneCall className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2">WebRTC Calls</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Crisp 1-on-1 and group voice and video calling with real-time signaling.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2">Safety & Privacy</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Complete moderation dashboard, user blocking, reporting, and private accounts.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 lg:px-16 py-8 border-t border-alix-lightBorder dark:border-alix-darkBorder max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <div>© 2026 ALIX Platform. Official Orbiting A Brand Identity.</div>
        <div className="flex items-center gap-6">
          <Link to="/legal/privacy" className="hover:underline">Privacy Policy</Link>
          <Link to="/legal/terms" className="hover:underline">Terms & Conditions</Link>
          <Link to="/legal/guidelines" className="hover:underline">Community Guidelines</Link>
        </div>
      </footer>
    </div>
  );
};
