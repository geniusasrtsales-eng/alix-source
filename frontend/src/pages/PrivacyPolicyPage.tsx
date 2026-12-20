import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-alix-emerald hover:underline">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to ALIX</span>
      </Link>

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-alix-emerald" />
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Privacy Policy</h1>
        </div>
        <p className="text-xs text-slate-400">Effective Date: November 2026</p>
      </div>

      <div className="bg-white dark:bg-alix-darkSurface p-8 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">1. Information We Collect</h2>
          <p>
            When you register and use ALIX, we collect your name, username, email address, date of birth (to verify age eligibility of at least 13 years), profile information, and media content uploaded to our Cloudflare R2 infrastructure.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">2. Real-Time Communications & Calling</h2>
          <p>
            Voice and video calls on ALIX use direct peer-to-peer WebRTC connections facilitated by Cloudflare Durable Objects for signaling. We do not store raw audio or video streams from private calls on our servers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">3. Content Visibility & Ephemeral Stories</h2>
          <p>
            Stories expire after 24 hours and are automatically removed from public availability. Private account media is only visible to approved followers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">4. Data Security</h2>
          <p>
            We implement industry-standard encryption, secure session tokens, strict MIME-type validation, and Cloudflare perimeter protection to safeguard your information.
          </p>
        </section>
      </div>
    </div>
  );
};
