import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-alix-emerald hover:underline">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to ALIX</span>
      </Link>

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <FileText className="w-7 h-7 text-alix-blue" />
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Terms & Conditions</h1>
        </div>
        <p className="text-xs text-slate-400">Last Updated: November 2026</p>
      </div>

      <div className="bg-white dark:bg-alix-darkSurface p-8 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Acceptance of Terms</h2>
          <p>
            By accessing or using ALIX, you agree to comply with and be legally bound by these Terms of Service. If you do not agree, you may not access or use the platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. User Accounts & Eligibility</h2>
          <p>
            You must be at least 13 years old to register. You are responsible for safeguarding your password and account sessions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Intellectual Property & Music Licensing</h2>
          <p>
            You retain ownership of the photos and videos you upload. Music in Stories and Reels must strictly utilize licensed or authorized tracks provided via the ALIX Audio Catalogue. Unauthorized redistribution of commercial music is strictly prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Account Termination</h2>
          <p>
            We reserve the right to suspend or terminate accounts that violate our community standards or engage in abusive, deceptive, or harmful behavior.
          </p>
        </section>
      </div>
    </div>
  );
};
