import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Settings,
  BadgeCheck,
  Grid,
  Film,
  Bookmark,
  Tag,
  MapPin,
  Globe,
  Share2,
  MoreHorizontal,
  ShieldAlert,
  UserX,
  VolumeX,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuthStore } from '../stores/authStore.js';
import type { UserProfile, Post, Reel } from '@alix/shared';

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'posts' | 'reels' | 'saved' | 'tagged'>('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const isOwner = currentUser?.username === username;

  useEffect(() => {
    if (!username) return;
    setIsLoading(true);

    api
      .getProfile(username)
      .then((data) => {
        setProfile(data);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));

    // Load initial feed to filter user posts
    api.getFeed().then((allPosts) => {
      setPosts(allPosts.filter((p) => p.user?.username === username));
    }).catch(() => {});

    api.getReels().then((allReels) => {
      setReels(allReels.filter((r) => r.user?.username === username));
    }).catch(() => {});

    if (isOwner) {
      api.getSavedPosts().then((saved) => setSavedPosts(saved)).catch(() => {});
    }
  }, [username, isOwner]);

  const handleFollowToggle = async () => {
    if (!profile) return;
    try {
      if (profile.is_following) {
        await api.unfollowUser(profile.id);
        setProfile({ ...profile, is_following: false, followers_count: Math.max(0, profile.followers_count - 1) });
      } else {
        const res = await api.followUser(profile.id);
        setProfile({
          ...profile,
          is_following: res.is_following,
          has_pending_follow_request: res.has_pending_follow_request,
          followers_count: res.is_following ? profile.followers_count + 1 : profile.followers_count,
        });
      }
    } catch {}
  };

  const handleStartMessage = async () => {
    if (!profile) return;
    try {
      const conv = await api.startConversation(profile.id);
      navigate(`/messages/${conv.id}`);
    } catch {}
  };

  const handleBlock = async () => {
    if (!profile || !confirm(`Block @${profile.username}?`)) return;
    try {
      await api.blockUser(profile.id);
      alert('User blocked');
      navigate('/');
    } catch {}
  };

  const handleMute = async () => {
    if (!profile) return;
    try {
      await api.muteUser(profile.id);
      alert('User muted');
    } catch {}
  };

  if (isLoading || !profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 flex justify-center">
        <div className="w-8 h-8 border-3 border-alix-emerald border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Profile Header Details */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-12">
        {/* Avatar */}
        <div className="relative">
          <div className="w-24 sm:w-36 h-24 sm:h-36 rounded-full p-1 bg-gradient-to-tr from-alix-blue via-alix-emerald to-alix-mint shadow-lg">
            <img
              src={profile.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop'}
              alt={profile.username}
              className="w-full h-full rounded-full object-cover border-4 border-white dark:border-alix-navy"
            />
          </div>
        </div>

        {/* Info & Stats */}
        <div className="flex-1 text-center sm:text-left space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {profile.username}
              </h1>
              {profile.is_verified && (
                <BadgeCheck className="w-5 h-5 text-alix-emerald fill-alix-emerald/20" />
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-center gap-2">
              {isOwner ? (
                <>
                  <Link
                    to="/settings/profile"
                    className="px-5 py-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder font-semibold text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
                  >
                    Edit Profile
                  </Link>
                  <Link
                    to="/settings/account"
                    className="p-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-alix-darkHover"
                  >
                    <Settings className="w-4 h-4" />
                  </Link>
                </>
              ) : (
                <>
                  <button
                    onClick={handleFollowToggle}
                    className={`px-6 py-2 rounded-xl font-bold text-xs shadow transition-all ${
                      profile.is_following
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        : profile.has_pending_follow_request
                        ? 'bg-amber-500/10 text-amber-500'
                        : 'bg-gradient-to-r from-alix-blue to-alix-emerald text-white shadow-alix-emerald/20'
                    }`}
                  >
                    {profile.is_following
                      ? 'Following'
                      : profile.has_pending_follow_request
                      ? 'Requested'
                      : 'Follow'}
                  </button>

                  <button
                    onClick={handleStartMessage}
                    className="px-5 py-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder font-semibold text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
                  >
                    Message
                  </button>

                  <div className="relative">
                    <button
                      onClick={() => setShowMoreMenu(!showMoreMenu)}
                      className="p-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {showMoreMenu && (
                      <div className="absolute right-0 top-10 w-44 bg-white dark:bg-alix-navy border border-alix-lightBorder dark:border-alix-darkBorder rounded-2xl shadow-xl py-1 z-30 text-xs">
                        <button
                          onClick={() => {
                            setShowMoreMenu(false);
                            navigator.clipboard.writeText(window.location.href);
                            alert('Profile link copied!');
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-100 dark:hover:bg-alix-darkHover text-slate-700 dark:text-slate-200"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Share Profile</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowMoreMenu(false);
                            handleMute();
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-100 dark:hover:bg-alix-darkHover text-slate-700 dark:text-slate-200"
                        >
                          <VolumeX className="w-4 h-4" />
                          <span>Mute Account</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowMoreMenu(false);
                            handleBlock();
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-100 dark:hover:bg-alix-darkHover text-rose-500"
                        >
                          <UserX className="w-4 h-4" />
                          <span>Block User</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Social Counts */}
          <div className="flex items-center justify-center sm:justify-start gap-8 text-sm">
            <div>
              <span className="font-extrabold text-slate-900 dark:text-white mr-1">
                {profile.posts_count || posts.length}
              </span>
              <span className="text-slate-500">posts</span>
            </div>

            <Link to={`/profile/${profile.username}/followers`} className="hover:underline">
              <span className="font-extrabold text-slate-900 dark:text-white mr-1">
                {profile.followers_count}
              </span>
              <span className="text-slate-500">followers</span>
            </Link>

            <Link to={`/profile/${profile.username}/following`} className="hover:underline">
              <span className="font-extrabold text-slate-900 dark:text-white mr-1">
                {profile.following_count}
              </span>
              <span className="text-slate-500">following</span>
            </Link>
          </div>

          {/* Bio & Links */}
          <div className="space-y-1.5 text-sm">
            <h2 className="font-bold text-slate-900 dark:text-white">{profile.full_name}</h2>
            {profile.bio && (
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed max-w-lg">
                {profile.bio}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1 text-xs text-slate-500">
              {profile.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-alix-emerald" />
                  <span>{profile.location}</span>
                </div>
              )}
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-alix-blue dark:text-alix-mint hover:underline font-medium"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{profile.website.replace(/^https?:\/\//, '')}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Tabs */}
      <div className="border-t border-alix-lightBorder dark:border-alix-darkBorder pt-2">
        <div className="flex items-center justify-center gap-8">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex items-center gap-2 py-3 text-xs font-bold uppercase tracking-wider border-t-2 -mt-[10px] transition-colors ${
              activeTab === 'posts'
                ? 'border-alix-emerald text-alix-emerald'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>Posts</span>
          </button>

          <button
            onClick={() => setActiveTab('reels')}
            className={`flex items-center gap-2 py-3 text-xs font-bold uppercase tracking-wider border-t-2 -mt-[10px] transition-colors ${
              activeTab === 'reels'
                ? 'border-alix-emerald text-alix-emerald'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>Reels</span>
          </button>

          {isOwner && (
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex items-center gap-2 py-3 text-xs font-bold uppercase tracking-wider border-t-2 -mt-[10px] transition-colors ${
                activeTab === 'saved'
                  ? 'border-alix-emerald text-alix-emerald'
                : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Saved</span>
            </button>
          )}

          <button
            onClick={() => setActiveTab('tagged')}
            className={`flex items-center gap-2 py-3 text-xs font-bold uppercase tracking-wider border-t-2 -mt-[10px] transition-colors ${
              activeTab === 'tagged'
                ? 'border-alix-emerald text-alix-emerald'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Tagged</span>
          </button>
        </div>
      </div>

      {/* Tab Content Display */}
      {activeTab === 'posts' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {posts.map((post) => (
            <div key={post.id} className="relative aspect-square rounded-2xl overflow-hidden bg-slate-900 group">
              {post.media && post.media[0] ? (
                <img
                  src={post.media[0].media_url}
                  alt="Post"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="p-4 text-xs text-white flex items-center justify-center text-center h-full">
                  {post.caption}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'reels' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {reels.map((reel) => (
            <Link key={reel.id} to="/reels" className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-black group">
              <img
                src={reel.thumbnail_url}
                alt="Reel"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs font-bold drop-shadow">
                <Film className="w-3.5 h-3.5" />
                <span>{reel.views_count}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {activeTab === 'saved' && isOwner && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {savedPosts.map((post) => (
            <div key={post.id} className="relative aspect-square rounded-2xl overflow-hidden bg-slate-900 group">
              {post.media && post.media[0] ? (
                <img src={post.media[0].media_url} alt="Saved" className="w-full h-full object-cover" />
              ) : (
                <div className="p-3 text-xs text-white">{post.caption}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'tagged' && (
        <div className="py-12 text-center text-slate-400 text-xs">
          Photos and moments you are tagged in will appear here.
        </div>
      )}
    </div>
  );
};
