import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { Compass, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-alix-grey dark:bg-alix-navy text-slate-900 dark:text-white flex flex-col items-center justify-center p-6 text-center">
      <Logo size={64} className="mb-6" />
      <span className="text-xs font-bold uppercase tracking-widest text-alix-emerald mb-2">404 Error</span>
      <h1 className="text-3xl sm:text-4xl font-extrabold mb-3">Page Not Found</h1>
      <p className="text-sm text-slate-500 max-w-sm mb-8">
        The link you followed may be broken, or the moment may have been removed.
      </p>
      <Link
        to="/"
        className="px-6 py-3 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-sm font-semibold shadow hover:opacity-95 flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to ALIX Feed</span>
      </Link>
    </div>
  );
};
