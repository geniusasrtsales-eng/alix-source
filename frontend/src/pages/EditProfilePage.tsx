import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';
import { Camera, Check, ArrowLeft, Shield } from 'lucide-react';

export const EditProfilePage: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [location, setLocation] = useState(user?.location || '');
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.is_private));
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await api.uploadMedia(file);
      setAvatarUrl(res.url);
    } catch (err: any) {
      alert(err.message || 'Failed to upload avatar');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage('');

    try {
      const updated = await api.updateProfile({
        full_name: fullName,
        username,
        bio,
        website,
        location,
        is_private: isPrivate,
        avatar_url: avatarUrl,
      });

      updateUser(updated);
      setMessage('Profile updated successfully!');
      setTimeout(() => {
        navigate(`/profile/${updated.username}`);
      }, 1000);
    } catch (err: any) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3 pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <button onClick={() => navigate(-1)} className="p-1 rounded-full text-slate-500 hover:text-slate-800">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Edit Profile</h1>
      </div>

      {message && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Avatar Upload */}
        <div className="flex items-center gap-6 p-4 rounded-3xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder">
          <div className="relative">
            <img
              src={avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop'}
              alt="Avatar"
              className="w-20 h-20 rounded-full object-cover ring-2 ring-alix-emerald"
            />
            <label className="absolute bottom-0 right-0 p-1.5 rounded-full bg-alix-emerald text-alix-navy cursor-pointer shadow-md hover:scale-110 transition-transform">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Profile Photo</h3>
            <span className="text-xs text-slate-400">Click camera icon to change photo</span>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-4 bg-white dark:bg-alix-darkSurface p-6 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
              className="w-full px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the community about yourself..."
              className="w-full px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Website
            </label>
            <input
              type="url"
              placeholder="https://example.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Location
            </label>
            <input
              type="text"
              placeholder="City, Country"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>

          {/* Private Account Switch */}
          <div className="pt-2 flex items-center justify-between border-t border-alix-lightBorder dark:border-alix-darkBorder">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-alix-emerald" />
              <div>
                <span className="font-bold text-sm text-slate-900 dark:text-white block">
                  Private Account
                </span>
                <span className="text-xs text-slate-400">
                  When private, only approved followers can see your posts.
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="w-5 h-5 accent-alix-emerald rounded cursor-pointer"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-sm shadow-xl shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all"
        >
          {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
        </button>
      </form>
    </div>
  );
};
