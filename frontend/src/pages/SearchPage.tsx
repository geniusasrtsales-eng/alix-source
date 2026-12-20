import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Users, Image as ImageIcon, Hash, Film, BadgeCheck } from 'lucide-react';
import { api } from '../services/api.js';

export const SearchPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'users' | 'posts' | 'hashtags' | 'reels'>('all');
  const [results, setResults] = useState<{
    users: any[];
    posts: any[];
    hashtags: any[];
    reels: any[];
  }>({
    users: [],
    posts: [],
    hashtags: [],
    reels: [],
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ users: [], posts: [], hashtags: [], reels: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const data = await api.search(query.trim());
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Search Header */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search creators, hashtags, posts, or reels..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-12 pr-10 py-3.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-alix-emerald text-base shadow-sm"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 absolute right-4 top-1/2 -translate-y-1/2"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { key: 'all', label: 'All Results' },
          { key: 'users', label: 'Creators', icon: Users },
          { key: 'posts', label: 'Posts', icon: ImageIcon },
          { key: 'hashtags', label: 'Hashtags', icon: Hash },
          { key: 'reels', label: 'Reels', icon: Film },
        ].map((tab: any) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-alix-emerald text-alix-navy'
                : 'bg-white dark:bg-alix-darkSurface text-slate-600 dark:text-slate-300 border border-alix-lightBorder dark:border-alix-darkBorder hover:border-alix-emerald'
            }`}
          >
            {tab.icon && <tab.icon className="w-3.5 h-3.5" />}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Results Content */}
      {isLoading ? (
        <div className="py-16 text-center">
          <div className="w-8 h-8 border-3 border-alix-emerald border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : query && !results.users.length && !results.posts.length && !results.hashtags.length && !results.reels.length ? (
        <div className="py-16 text-center text-slate-500">
          No matches found for "{query}". Try a different username, tag, or keyword.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Users List */}
          {(activeTab === 'all' || activeTab === 'users') && results.users.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Creators</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.users.map((u) => (
                  <Link
                    key={u.id}
                    to={`/profile/${u.username}`}
                    className="p-3.5 rounded-2xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder flex items-center justify-between hover:border-alix-emerald transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop'}
                        alt={u.username}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-1 font-bold text-sm text-slate-900 dark:text-white">
                          <span>{u.username}</span>
                          {u.is_verified && <BadgeCheck className="w-4 h-4 text-alix-emerald fill-alix-emerald/20" />}
                        </div>
                        <span className="text-xs text-slate-500 block">{u.full_name}</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">
                      {u.followers_count || 0} followers
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Hashtags */}
          {(activeTab === 'all' || activeTab === 'hashtags') && results.hashtags.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Hashtags</h3>
              <div className="flex flex-wrap gap-2">
                {results.hashtags.map((h) => (
                  <div
                    key={h.id}
                    className="px-4 py-2.5 rounded-2xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-2"
                  >
                    <div className="w-6 h-6 rounded-lg bg-alix-blue/10 text-alix-blue flex items-center justify-center font-bold text-xs">
                      #
                    </div>
                    <div>
                      <span className="font-bold text-sm text-slate-900 dark:text-white">#{h.tag}</span>
                      <span className="text-[10px] text-slate-400 block">{h.posts_count || 0} posts</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Posts Grid */}
          {(activeTab === 'all' || activeTab === 'posts') && results.posts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Posts</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {results.posts.map((p) => (
                  <Link
                    key={p.id}
                    to={`/`}
                    className="group relative aspect-square rounded-2xl overflow-hidden bg-slate-900"
                  >
                    {p.first_media ? (
                      <img
                        src={p.first_media.media_url}
                        alt="Post thumbnail"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 p-2">
                        {p.caption}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white font-bold text-sm">
                      <span>❤️ {p.likes_count}</span>
                      <span>💬 {p.comments_count}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Reels Grid */}
          {(activeTab === 'all' || activeTab === 'reels') && results.reels.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Reels</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {results.reels.map((r) => (
                  <Link
                    key={r.id}
                    to="/reels"
                    className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-black"
                  >
                    <img
                      src={r.thumbnail_url}
                      alt="Reel thumbnail"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs font-bold drop-shadow">
                      <Film className="w-3.5 h-3.5" />
                      <span>{r.views_count}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
