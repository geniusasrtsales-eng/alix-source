import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PostCard } from '../components/PostCard.js';
import { StoryTray } from '../components/StoryTray.js';
import { StoryViewerModal } from '../components/StoryViewerModal.js';
import { StoryCreatorModal } from '../components/StoryCreatorModal.js';
import { CreatePostModal } from '../components/CreatePostModal.js';
import { ReportModal } from '../components/ReportModal.js';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';
import type { Post } from '@alix/shared';
import { BadgeCheck, UserPlus, Sparkles, RefreshCw } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { user } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [activeStoryGroup, setActiveStoryGroup] = useState<any | null>(null);
  const [allStoryGroups, setAllStoryGroups] = useState<any[]>([]);
  const [isStoryCreatorOpen, setIsStoryCreatorOpen] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: string; id: string } | null>(null);

  const fetchFeed = async (cursor?: string) => {
    try {
      const res: any = await api.getFeed(cursor);
      if (cursor) {
        setPosts((prev) => [...prev, ...res]);
      } else {
        setPosts(res);
      }
      setNextCursor(res.next_cursor || null);
      setHasMore(Boolean(res.has_more));
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
    api.getSuggestedUsers().then((res) => setSuggestedUsers(res)).catch(() => {});
  }, []);

  const handleFollowSuggestion = async (targetId: string) => {
    try {
      await api.followUser(targetId);
      setSuggestedUsers((prev) =>
        prev.map((u) => (u.id === targetId ? { ...u, is_following: true } : u))
      );
    } catch {}
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 md:py-6 flex gap-8">
      {/* Central Social Content Feed */}
      <div className="flex-1 max-w-2xl mx-auto w-full">
        {/* Horizontal Stories Tray */}
        <StoryTray
          onOpenStoryViewer={(group, all) => {
            setActiveStoryGroup(group);
            setAllStoryGroups(all);
          }}
          onOpenStoryCreator={() => setIsStoryCreatorOpen(true)}
        />

        {/* Loading state skeleton */}
        {isLoading && posts.length === 0 ? (
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-alix-darkSurface rounded-3xl p-5 border border-alix-lightBorder dark:border-alix-darkBorder animate-pulse space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700" />
                  <div className="space-y-1.5 flex-1">
                    <div className="w-28 h-3.5 bg-slate-200 dark:bg-slate-700 rounded" />
                    <div className="w-16 h-2.5 bg-slate-200 dark:bg-slate-700 rounded" />
                  </div>
                </div>
                <div className="aspect-[4/3] rounded-2xl bg-slate-200 dark:bg-slate-700 w-full" />
                <div className="w-3/4 h-3 bg-slate-200 dark:bg-slate-700 rounded" />
              </div>
            ))}
          </div>
        ) : posts.length > 0 ? (
          /* Render Post Cards */
          <div>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onPostDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
                onOpenReport={(type, id) => setReportTarget({ type, id })}
              />
            ))}

            {/* Load More Button */}
            {hasMore && (
              <div className="py-6 text-center">
                <button
                  onClick={() => fetchFeed(nextCursor || undefined)}
                  className="px-6 py-2.5 rounded-full border border-alix-lightBorder dark:border-alix-darkBorder text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-alix-emerald transition-colors"
                >
                  Load More Moments
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Empty feed state */
          <div className="bg-white dark:bg-alix-darkSurface rounded-3xl p-10 border border-alix-lightBorder dark:border-alix-darkBorder text-center space-y-4 my-8">
            <div className="w-16 h-16 rounded-full bg-alix-emerald/10 text-alix-emerald mx-auto flex items-center justify-center">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Your Feed is Ready</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              Follow creators to see their photography and stories, or share your very first moment on ALIX!
            </p>
            <button
              onClick={() => setIsCreatePostOpen(true)}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-sm font-semibold shadow hover:opacity-95"
            >
              Create First Post
            </button>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* DESKTOP RIGHT DISCOVERY & SUGGESTIONS SIDEBAR             */}
      {/* ======================================================== */}
      <aside className="hidden lg:block w-80 space-y-6">
        {/* Current User Profile Card */}
        {user && (
          <div className="bg-white dark:bg-alix-darkSurface p-4 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder flex items-center justify-between">
            <Link to={`/profile/${user.username}`} className="flex items-center gap-3 group">
              <img
                src={user.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'}
                alt={user.username}
                className="w-12 h-12 rounded-full object-cover ring-2 ring-alix-emerald/30 group-hover:ring-alix-emerald transition-all"
              />
              <div>
                <span className="font-bold text-sm text-slate-900 dark:text-white block group-hover:text-alix-emerald transition-colors">
                  {user.username}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block truncate max-w-[130px]">
                  {user.full_name}
                </span>
              </div>
            </Link>

            <Link
              to="/settings/profile"
              className="text-xs font-bold text-alix-blue dark:text-alix-mint hover:underline"
            >
              Edit
            </Link>
          </div>
        )}

        {/* Suggested Accounts to Follow */}
        <div className="bg-white dark:bg-alix-darkSurface p-5 rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Suggested for You
            </span>
            <Link to="/explore" className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:underline">
              See All
            </Link>
          </div>

          <div className="space-y-3.5">
            {suggestedUsers.slice(0, 5).map((sUser) => (
              <div key={sUser.id} className="flex items-center justify-between">
                <Link to={`/profile/${sUser.username}`} className="flex items-center gap-3 group">
                  <img
                    src={sUser.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop'}
                    alt={sUser.username}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-alix-emerald transition-colors">
                        {sUser.username}
                      </span>
                      {sUser.is_verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-alix-emerald fill-alix-emerald/20" />
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 block">
                      {sUser.followers_count || 0} followers
                    </span>
                  </div>
                </Link>

                <button
                  onClick={() => handleFollowSuggestion(sUser.id)}
                  disabled={sUser.is_following}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    sUser.is_following
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      : 'bg-alix-blue/10 dark:bg-alix-mint/10 text-alix-blue dark:text-alix-mint hover:bg-alix-blue hover:text-white'
                  }`}
                >
                  {sUser.is_following ? 'Following' : 'Follow'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Legal Links */}
        <div className="px-2 text-[11px] text-slate-400 space-y-2">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <Link to="/legal/privacy" className="hover:underline">Privacy</Link>
            <Link to="/legal/terms" className="hover:underline">Terms</Link>
            <Link to="/legal/guidelines" className="hover:underline">Community Guidelines</Link>
            <Link to="/explore" className="hover:underline">Explore</Link>
          </div>
          <div>© 2026 ALIX Platform. Electric Nature Design.</div>
        </div>
      </aside>

      {/* Story Viewer Modal */}
      {activeStoryGroup && (
        <StoryViewerModal
          initialGroup={activeStoryGroup}
          allGroups={allStoryGroups}
          onClose={() => setActiveStoryGroup(null)}
        />
      )}

      {/* Story Creator Modal */}
      {isStoryCreatorOpen && (
        <StoryCreatorModal
          onClose={() => setIsStoryCreatorOpen(false)}
          onStoryCreated={() => fetchFeed()}
        />
      )}

      {/* Create Post Modal */}
      {isCreatePostOpen && (
        <CreatePostModal
          onClose={() => setIsCreatePostOpen(false)}
          onPostCreated={() => fetchFeed()}
        />
      )}

      {/* Report Modal */}
      {reportTarget && (
        <ReportModal
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
};
