import React, { useEffect, useState } from 'react';
import { ShieldAlert, CheckCircle, Trash2, UserX, AlertTriangle, FileText } from 'lucide-react';
import { api } from '../services/api.js';
import type { Report } from '@alix/shared';

export const ModerationDashboardPage: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'action_taken'>('pending');
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = async () => {
    setIsLoading(true);
    try {
      const data = await api.getReports(activeTab);
      setReports(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [activeTab]);

  const handleResolve = async (reportId: string, action: string) => {
    if (!confirm(`Are you sure you want to take action: "${action}" on this report?`)) return;

    try {
      await api.resolveReport(reportId, action, `Moderator executed: ${action}`);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      alert(`Report resolved with action: ${action}`);
    } catch (err: any) {
      alert(err.message || 'Failed to resolve report');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Moderation Safety Queue</h1>
            <p className="text-xs text-slate-500">Review reported posts, comments, stories, and community accounts</p>
          </div>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'pending'
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-alix-darkSurface text-slate-600 dark:text-slate-300 border border-alix-lightBorder dark:border-alix-darkBorder'
            }`}
          >
            Pending Review
          </button>
          <button
            onClick={() => setActiveTab('action_taken')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'action_taken'
                ? 'bg-alix-emerald text-alix-navy'
                : 'bg-white dark:bg-alix-darkSurface text-slate-600 dark:text-slate-300 border border-alix-lightBorder dark:border-alix-darkBorder'
            }`}
          >
            Resolved Actions
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white dark:bg-alix-darkSurface rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : reports.length > 0 ? (
        <div className="space-y-3">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-alix-darkHover text-slate-700 dark:text-slate-300 font-mono text-[10px] uppercase font-bold">
                    Target: {rep.target_type}
                  </span>
                  <span className="text-xs font-semibold text-rose-500 font-sans">
                    {rep.reason}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {new Date(rep.created_at).toLocaleString()}
                </span>
              </div>

              {rep.details && (
                <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-alix-navy p-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder">
                  "{rep.details}"
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-alix-lightBorder dark:border-alix-darkBorder text-xs text-slate-400">
                <span>Reporter: @{(rep as any).reporter_username || rep.reporter?.username || rep.reporter_id}</span>

                {activeTab === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleResolve(rep.id, 'remove_content')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-semibold text-xs hover:bg-rose-700 flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Content</span>
                    </button>

                    <button
                      onClick={() => handleResolve(rep.id, 'suspend_user')}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-semibold text-xs hover:bg-amber-700 flex items-center gap-1.5"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Suspend Account</span>
                    </button>

                    <button
                      onClick={() => handleResolve(rep.id, 'dismiss')}
                      className="px-3 py-1.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-alix-darkHover"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center space-y-2 text-slate-400">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Moderation Queue Clear</h3>
          <p className="text-xs text-slate-500">There are no pending reports requiring action right now.</p>
        </div>
      )}
    </div>
  );
};
