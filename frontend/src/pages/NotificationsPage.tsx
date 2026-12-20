import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, UserPlus, PhoneMissed, Sparkles, CheckCheck } from 'lucide-react';
import { api } from '../services/api.js';
import type { Notification } from '@alix/shared';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotifs = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {}
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'post_like':
        return <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />;
      case 'post_comment':
      case 'comment_reply':
        return <MessageCircle className="w-4 h-4 text-alix-blue" />;
      case 'follow':
      case 'follow_request':
        return <UserPlus className="w-4 h-4 text-alix-emerald" />;
      case 'call_missed':
        return <PhoneMissed className="w-4 h-4 text-amber-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-alix-mint" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Notifications</h1>
        {notifications.some((n) => !n.is_read) && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 text-xs font-semibold text-alix-emerald hover:underline"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-white dark:bg-alix-darkSurface rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : notifications.length > 0 ? (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                !n.is_read
                  ? 'bg-alix-emerald/5 border-alix-emerald/30'
                  : 'bg-white dark:bg-alix-darkSurface border-alix-lightBorder dark:border-alix-darkBorder'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={n.actor?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=60&h=60&fit=crop'}
                    alt={n.actor?.username}
                    className="w-11 h-11 rounded-full object-cover"
                  />
                  <div className="absolute -bottom-1 -right-1 p-1 bg-white dark:bg-alix-navy rounded-full shadow">
                    {getIcon(n.notification_type)}
                  </div>
                </div>

                <div className="text-xs">
                  <Link to={`/profile/${n.actor?.username}`} className="font-bold text-slate-900 dark:text-white hover:underline mr-1">
                    {n.actor?.username}
                  </Link>
                  <span className="text-slate-600 dark:text-slate-300">{n.content}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {new Date(n.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>

              {!n.is_read && (
                <div className="w-2.5 h-2.5 rounded-full bg-alix-emerald flex-shrink-0" />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center text-slate-400 space-y-2">
          <Heart className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-semibold">No notifications yet</p>
          <p className="text-xs text-slate-500">When people interact with your moments, they will appear here.</p>
        </div>
      )}
    </div>
  );
};
