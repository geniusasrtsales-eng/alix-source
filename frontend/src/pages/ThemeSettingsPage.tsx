import React from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, Sparkles, Check } from 'lucide-react';
import { useAuthStore } from '../stores/authStore.js';
import { BRAND_COLORS } from '@alix/shared';

export const ThemeSettingsPage: React.FC = () => {
  const { theme, setTheme } = useAuthStore();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3 pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <div className="w-10 h-10 rounded-2xl bg-alix-mint/10 text-alix-emerald flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Theme Appearance</h1>
          <p className="text-xs text-slate-500">Electric Nature Design Direction</p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <Link
          to="/settings/account"
          className="px-4 py-2 rounded-xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 text-xs font-semibold hover:border-alix-emerald whitespace-nowrap"
        >
          General & Security
        </Link>
        <Link
          to="/settings/privacy"
          className="px-4 py-2 rounded-xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 text-xs font-semibold hover:border-alix-emerald whitespace-nowrap"
        >
          Privacy & Safety
        </Link>
        <Link
          to="/settings/theme"
          className="px-4 py-2 rounded-xl bg-alix-emerald text-alix-navy text-xs font-bold whitespace-nowrap"
        >
          Theme Appearance
        </Link>
      </div>

      {/* Mode Selection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Dark Mode Card */}
        <div
          onClick={() => setTheme('dark')}
          className={`p-6 rounded-3xl border-2 cursor-pointer transition-all ${
            theme === 'dark'
              ? 'border-alix-emerald bg-alix-darkSurface ring-2 ring-alix-emerald/30 shadow-xl'
              : 'border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface hover:border-alix-emerald/50'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-2xl bg-alix-navy text-alix-mint flex items-center justify-center border border-white/10">
              <Moon className="w-5 h-5" />
            </div>
            {theme === 'dark' && (
              <span className="w-6 h-6 rounded-full bg-alix-emerald text-alix-navy flex items-center justify-center font-bold text-xs">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Dark Mode (Electric Nature)</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Deep navy backgrounds (#101B35) with emerald accents and white text. Optimized for low-light vibrancy.
          </p>
        </div>

        {/* Light Mode Card */}
        <div
          onClick={() => setTheme('light')}
          className={`p-6 rounded-3xl border-2 cursor-pointer transition-all ${
            theme === 'light'
              ? 'border-alix-emerald bg-white ring-2 ring-alix-emerald/30 shadow-xl'
              : 'border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface hover:border-alix-emerald/50'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Sun className="w-5 h-5" />
            </div>
            {theme === 'light' && (
              <span className="w-6 h-6 rounded-full bg-alix-emerald text-alix-navy flex items-center justify-center font-bold text-xs">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Light Mode</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Pure white surfaces with dark navy typography and electric blue & emerald highlights. Crisp and airy.
          </p>
        </div>
      </div>

      {/* Palette Reference Swatches */}
      <div className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-6 space-y-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500">
          Official Brand Palette Swatches
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#101B35] border border-white/20" />
            <div>
              <span className="font-bold block text-slate-900 dark:text-white">Deep Navy</span>
              <span className="text-[11px] font-mono text-slate-400">#101B35</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#2563EB]" />
            <div>
              <span className="font-bold block text-slate-900 dark:text-white">Electric Blue</span>
              <span className="text-[11px] font-mono text-slate-400">#2563EB</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#16C784]" />
            <div>
              <span className="font-bold block text-slate-900 dark:text-white">Emerald</span>
              <span className="text-[11px] font-mono text-slate-400">#16C784</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#48E0B0]" />
            <div>
              <span className="font-bold block text-slate-900 dark:text-white">Mint</span>
              <span className="text-[11px] font-mono text-slate-400">#48E0B0</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#FFFFFF] border border-slate-300" />
            <div>
              <span className="font-bold block text-slate-900 dark:text-white">White</span>
              <span className="text-[11px] font-mono text-slate-400">#FFFFFF</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#F3F5F7] border border-slate-300" />
            <div>
              <span className="font-bold block text-slate-900 dark:text-white">Soft Grey</span>
              <span className="text-[11px] font-mono text-slate-400">#F3F5F7</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
