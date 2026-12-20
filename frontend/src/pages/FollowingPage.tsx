import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, BadgeCheck } from 'lucide-react';
import { api } from '../services/api.js';

export const FollowingPage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const [following, setFollowing] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (username) {
      api.getFollowing(username).then((data) => setFollowing(data)).catch(console.error).finally(() => setIsLoading(false));
    }
  }, [username]);

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center gap-3 pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <Link to={`/profile/${username}`} className="p-1 rounded-full text-slate-500 hover:text-slate-800">
          <ChevronLeft className="w-6 h-6" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Following</h1>
          <p className="text-xs text-slate-500">@{username}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 bg-white dark:bg-alix-darkSurface rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : following.length > 0 ? (
        <div className="space-y-2">
          {following.map((f) => (
            <div
              key={f.id}
              className="p-3 bg-white dark:bg-alix-darkSurface rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center justify-between"
            >
              <Link to={`/profile/${f.username}`} className="flex items-center gap-3">
                <img
                  src={f.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=60&h=60&fit=crop'}
                  alt={f.username}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <div className="flex items-center gap-1 font-bold text-xs text-slate-900 dark:text-white">
                    <span>{f.username}</span>
                    {f.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-alix-emerald fill-alix-emerald/20" />}
                  </div>
                  <span className="text-[11px] text-slate-400 block">{f.full_name}</span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-slate-400 text-xs">Not following any creators yet.</div>
      )}
    </div>
  );
};
