import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings, Shield, Moon, Bell, UserX, AlertTriangle, Key } from 'lucide-react';
import { useAuthStore } from '../stores/authStore.js';

export const AccountSettingsPage: React.FC = () => {
  const { user, logout } = useAuthStore();
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [pushNotifs, setPushNotifs] = useState(true);
  const [messageRequests, setMessageRequests] = useState(true);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3 pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <div className="w-10 h-10 rounded-2xl bg-alix-blue/10 text-alix-blue flex items-center justify-center">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Account Settings</h1>
          <p className="text-xs text-slate-500">Manage your preferences, security, and notifications</p>
        </div>
      </div>

      {/* Settings Navigation links */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <Link
          to="/settings/account"
          className="px-4 py-2 rounded-xl bg-alix-emerald text-alix-navy text-xs font-bold whitespace-nowrap"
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
          className="px-4 py-2 rounded-xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 text-xs font-semibold hover:border-alix-emerald whitespace-nowrap"
        >
          Theme Appearance
        </Link>
      </div>

      {/* Account Info */}
      <div className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-6 space-y-4">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider text-xs">
          Account Credentials
        </h3>
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-alix-lightBorder dark:border-alix-darkBorder">
            <span className="text-slate-500">Registered Email</span>
            <span className="font-mono text-slate-800 dark:text-slate-200">{user?.email}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-alix-lightBorder dark:border-alix-darkBorder">
            <span className="text-slate-500">Username</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">@{user?.username}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-slate-500">Password</span>
            <Link to="/forgot-password" className="text-alix-blue dark:text-alix-mint font-semibold hover:underline">
              Change Password
            </Link>
          </div>
        </div>
      </div>

      {/* Notifications Preferences */}
      <div className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-6 space-y-4">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider text-xs flex items-center gap-2">
          <Bell className="w-4 h-4 text-alix-emerald" />
          <span>Notification Preferences</span>
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer py-1">
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                Email Notifications
              </span>
              <span className="text-xs text-slate-400">Receive activity and security digests</span>
            </div>
            <input
              type="checkbox"
              checked={emailNotifs}
              onChange={(e) => setEmailNotifs(e.target.checked)}
              className="w-5 h-5 accent-alix-emerald rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer py-1 border-t border-alix-lightBorder dark:border-alix-darkBorder pt-3">
            <div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
                Push Notifications
              </span>
              <span className="text-xs text-slate-400">Get notified about likes, comments, and calls</span>
            </div>
            <input
              type="checkbox"
              checked={pushNotifs}
              onChange={(e) => setPushNotifs(e.target.checked)}
              className="w-5 h-5 accent-alix-emerald rounded cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-50/50 dark:bg-rose-950/20 rounded-3xl border border-rose-200 dark:border-rose-900/50 p-6 space-y-3">
        <h3 className="font-bold text-xs uppercase tracking-wider text-rose-500 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>Danger Zone</span>
        </h3>
        <div className="flex items-center justify-between pt-1">
          <div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
              Deactivate or Delete Account
            </span>
            <span className="text-xs text-slate-500">
              Temporarily deactivate or permanently delete your account and data.
            </span>
          </div>
          <button
            onClick={() => {
              if (confirm('Are you sure you want to log out and deactivate this session?')) {
                logout();
              }
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
          >
            Deactivate
          </button>
        </div>
      </div>
    </div>
  );
};
