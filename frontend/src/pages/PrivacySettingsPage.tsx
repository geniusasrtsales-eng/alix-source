import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Eye, MessageCircle, UserX, VolumeX, Check } from 'lucide-react';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';

export const PrivacySettingsPage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.is_private));
  const [allowTags, setAllowTags] = useState('everyone');
  const [showActivity, setShowActivity] = useState(true);
  const [messageRequests, setMessageRequests] = useState(true);
  const [savedMessage, setSavedMessage] = useState('');

  const handleSave = async () => {
    try {
      const updated = await api.updateProfile({ is_private: isPrivate });
      updateUser(updated);
      setSavedMessage('Privacy settings updated!');
      setTimeout(() => setSavedMessage(''), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update settings');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3 pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <div className="w-10 h-10 rounded-2xl bg-alix-emerald/10 text-alix-emerald flex items-center justify-center">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Privacy & Safety</h1>
          <p className="text-xs text-slate-500">Control who can see your content and contact you</p>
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
          className="px-4 py-2 rounded-xl bg-alix-emerald text-alix-navy text-xs font-bold whitespace-nowrap"
        >
          Privacy & Safety
        </Link>
        <Link
          to="/settings/theme"
          className="px-4 py-2 rounded-xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 text-xs font-semibold hover:border-alix-emerald whitespace-nowrap"
        >
          Theme Appearance
        </Link>
      </div>

      {savedMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{savedMessage}</span>
        </div>
      )}

      {/* Account Privacy */}
      <div className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-6 space-y-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-2">
          <Lock className="w-4 h-4 text-alix-emerald" />
          <span>Account Privacy</span>
        </h3>

        <div className="flex items-center justify-between py-2">
          <div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white block">
              Private Account
            </span>
            <span className="text-xs text-slate-500 max-w-md block mt-0.5">
              When enabled, only accounts you approve can see your photos, reels, and stories.
            </span>
          </div>
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="w-5 h-5 accent-alix-emerald rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-t border-alix-lightBorder dark:border-alix-darkBorder pt-3">
          <div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white block">
              Activity Status
            </span>
            <span className="text-xs text-slate-500 max-w-md block mt-0.5">
              Allow accounts you follow and anyone you message to see when you are active.
            </span>
          </div>
          <input
            type="checkbox"
            checked={showActivity}
            onChange={(e) => setShowActivity(e.target.checked)}
            className="w-5 h-5 accent-alix-emerald rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-t border-alix-lightBorder dark:border-alix-darkBorder pt-3">
          <div>
            <span className="text-sm font-semibold text-slate-900 dark:text-white block">
              Direct Message Requests
            </span>
            <span className="text-xs text-slate-500 max-w-md block mt-0.5">
              Allow message requests from community members you don't follow.
            </span>
          </div>
          <input
            type="checkbox"
            checked={messageRequests}
            onChange={(e) => setMessageRequests(e.target.checked)}
            className="w-5 h-5 accent-alix-emerald rounded cursor-pointer"
          />
        </div>

        <div className="pt-2">
          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-xs font-bold shadow hover:opacity-95"
          >
            Save Privacy Settings
          </button>
        </div>
      </div>
    </div>
  );
};
