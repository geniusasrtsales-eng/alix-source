import React from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, ArrowLeft } from 'lucide-react';

export const CommunityGuidelinesPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-alix-emerald hover:underline">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to ALIX</span>
      </Link>

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <HeartHandshake className="w-7 h-7 text-alix-mint" />
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Community Guidelines</h1>
        </div>
        <p className="text-xs text-slate-400">Our commitment to creativity and authentic connection</p>
      </div>

      <div className="bg-white dark:bg-alix-darkSurface p-8 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Authentic Expression</h2>
          <p>
            ALIX is built for creators, photographers, artists, and friends. Share authentic moments and respect the creative work of others.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Respect & Safety</h2>
          <p>
            Bullying, harassment, hate speech, impersonation, and non-consensual sharing are strictly prohibited. Use our in-app reporting tools whenever you encounter violations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Intellectual Property</h2>
          <p>
            Post only content you created or have the right to share. Use the integrated Audio Catalogue for legal music overlays in Reels and Stories.
          </p>
        </section>
      </div>
    </div>
  );
};
