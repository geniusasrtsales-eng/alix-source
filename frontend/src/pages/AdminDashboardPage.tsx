import React, { useEffect, useState } from 'react';
import {
  Users,
  Film,
  Image as ImageIcon,
  MessageCircle,
  ShieldAlert,
  BadgeCheck,
  UserCheck,
  UserX,
  Search,
  Sparkles,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api.js';
import type { AdminStats } from '@alix/shared';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [searchUser, setSearchUser] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    try {
      const [s, u] = await Promise.all([api.getAdminStats(), api.getAdminUsers(searchUser)]);
      setStats(s);
      setUsers(u);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchUser]);

  const handleToggleVerify = async (userId: string) => {
    try {
      const res = await api.toggleUserVerify(userId);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_verified: res.is_verified } : u))
      );
    } catch {}
  };

  const handleToggleStatus = async (userId: string) => {
    try {
      const res = await api.toggleUserStatus(userId);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: res.is_active } : u))
      );
    } catch {}
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-alix-blue/10 text-alix-blue flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Platform Administration
            </h1>
            <p className="text-xs text-slate-500">Live operational metrics and community management</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>ALIX System Normal</span>
          </span>
        </div>
      </div>

      {/* Overview Metric Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-alix-darkSurface p-5 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">Total Users</span>
              <Users className="w-4 h-4 text-alix-blue" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.total_users.toLocaleString()}
            </div>
            <div className="text-[11px] text-alix-emerald font-semibold flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              <span>+{stats.new_registrations_today} today</span>
            </div>
          </div>

          <div className="bg-white dark:bg-alix-darkSurface p-5 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">Active Stories</span>
              <Sparkles className="w-4 h-4 text-alix-mint" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.total_stories}
            </div>
            <div className="text-[11px] text-slate-400">Expiring in &lt; 24h</div>
          </div>

          <div className="bg-white dark:bg-alix-darkSurface p-5 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">Reels & Clips</span>
              <Film className="w-4 h-4 text-alix-emerald" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.total_reels}
            </div>
            <div className="text-[11px] text-slate-400">Vertical video playback</div>
          </div>

          <div className="bg-white dark:bg-alix-darkSurface p-5 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder shadow-sm space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">Reports Queue</span>
              <ShieldAlert className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {stats.pending_reports}
            </div>
            <div className="text-[11px] text-slate-400">Pending review</div>
          </div>
        </div>
      )}

      {/* User Management Section */}
      <div className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">User Directory</h3>
            <p className="text-xs text-slate-500">Manage account verification and safety statuses</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search user..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-alix-navy text-xs text-slate-900 dark:text-white placeholder-slate-400 border border-alix-lightBorder dark:border-alix-darkBorder focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-alix-lightBorder dark:border-alix-darkBorder text-slate-400 uppercase tracking-wider">
                <th className="pb-3 font-semibold">User</th>
                <th className="pb-3 font-semibold">Role</th>
                <th className="pb-3 font-semibold">Followers</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alix-lightBorder dark:divide-alix-darkBorder">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-alix-darkHover/40 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&h=50&fit=crop'}
                        alt={u.username}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                          <span>{u.username}</span>
                          {u.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-alix-emerald fill-alix-emerald/20" />}
                        </div>
                        <span className="text-[10px] text-slate-400">{u.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                      u.role === 'admin'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 font-medium text-slate-700 dark:text-slate-300">
                    {u.followers_count || 0}
                  </td>
                  <td className="py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      u.is_active
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    }`}>
                      {u.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleToggleVerify(u.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          u.is_verified
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-alix-emerald text-alix-navy'
                        }`}
                      >
                        {u.is_verified ? 'Unverify' : 'Verify'}
                      </button>

                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleStatus(u.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                            u.is_active
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {u.is_active ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
