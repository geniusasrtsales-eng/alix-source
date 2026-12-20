import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  MapPin,
  Trash2,
  Flag,
} from 'lucide-react';
import type { Post } from '@alix/shared';
import MediaView from './MediaView.js';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';

interface PostCardProps {
  post: Post;
  onPostDeleted?: (postId: string) => void;
  onOpenReport?: (targetType: string, targetId: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onPostDeleted, onOpenReport }) => {
  const { user } = useAuthStore();
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [isLiked, setIsLiked] = useState(Boolean(post.is_liked));
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [isSaved, setIsSaved] = useState(Boolean(post.is_saved));
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const mediaList = post.media || [];
  const currentMedia = mediaList[currentMediaIndex];
  const isOwner = user?.id === post.user_id;

  const handleLike = async () => {
    if (!user) return;
    const newLiked = !isLiked;
    setIsLiked(newLiked);
    setLikesCount((prev) => (newLiked ? prev + 1 : Math.max(0, prev - 1)));

    try {
      if (newLiked) {
        await api.likePost(post.id);
      } else {
        await api.unlikePost(post.id);
      }
    } catch {
      // rollback
      setIsLiked(!newLiked);
      setLikesCount((prev) => (!newLiked ? prev + 1 : Math.max(0, prev - 1)));
    }
  };

  const handleDoubleTap = () => {
    if (!isLiked) {
      handleLike();
    }
    setShowHeartAnim(true);
    setTimeout(() => setShowHeartAnim(false), 900);
  };

  const handleSave = async () => {
    if (!user) return;
    const newSaved = !isSaved;
    setIsSaved(newSaved);
    try {
      await api.savePost(post.id);
    } catch {
      setIsSaved(!newSaved);
    }
  };

  const handleLoadComments = async () => {
    if (!showComments) {
      try {
        const list = await api.getComments(post.id);
        setComments(list);
      } catch {}
    }
    setShowComments(!showComments);
  };

  const handleDeletePost = async () => {
    if (!confirm('Are you sure you want to delete this post?')) return;
    try {
      await api.deletePost(post.id);
      onPostDeleted?.(post.id);
    } catch {}
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return `${Math.floor(diff / 86400)}d`;
  };

  return (
    <article className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder overflow-hidden shadow-sm hover:shadow-md transition-shadow mb-6">
      {/* Post Header */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <Link to={`/profile/${post.user?.username}`} className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-alix-blue to-alix-emerald">
            <img
              src={post.user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'}
              alt={post.user?.username}
              className="w-full h-full rounded-full object-cover border-2 border-white dark:border-alix-navy"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-alix-emerald transition-colors">
                {post.user?.username}
              </span>
              {post.user?.is_verified && (
                <BadgeCheck className="w-4 h-4 text-alix-emerald fill-alix-emerald/20" />
              )}
            </div>
            {post.location && (
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <MapPin className="w-3 h-3 text-alix-emerald" />
                <span>{post.location}</span>
              </div>
            )}
          </div>
        </Link>

        {/* More Options Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-10 w-44 bg-white dark:bg-alix-navy border border-alix-lightBorder dark:border-alix-darkBorder rounded-2xl shadow-xl py-1.5 z-20">
              {isOwner || (user && user.role === 'admin') ? (
                <button
                  onClick={handleDeletePost}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Post</span>
                </button>
              ) : null}

              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenReport?.('post', post.id);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
              >
                <Flag className="w-4 h-4" />
                <span>Report Content</span>
              </button>

              <button
                onClick={() => {
                  setShowMenu(false);
                  navigator.clipboard.writeText(window.location.origin + `/post/${post.id}`);
                  alert('Post link copied to clipboard!');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Copy Post Link</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Media Carousel / Single Display */}
      <div className="relative aspect-square sm:aspect-[4/3] bg-black select-none overflow-hidden" onDoubleClick={handleDoubleTap}>
        {currentMedia ? (
          <MediaView
            src={currentMedia.media_url}
            type={currentMedia.media_type}
            poster={currentMedia.thumbnail_url}
            alt="Post media"
            fit="contain"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            No media preview
          </div>
        )}

        {/* Carousel arrows */}
        {mediaList.length > 1 && (
          <>
            {currentMediaIndex > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentMediaIndex((i) => i - 1);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {currentMediaIndex < mediaList.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentMediaIndex((i) => i + 1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}

            {/* Pagination dots */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              {mediaList.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === currentMediaIndex ? 'w-5 bg-alix-emerald' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Double-tap heart splash animation */}
        {showHeartAnim && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-ping">
            <Heart className="w-24 h-24 text-alix-emerald fill-alix-emerald opacity-90 drop-shadow-lg" />
          </div>
        )}
      </div>

      {/* Action Buttons Bar */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={handleLike}
              className={`p-1 -ml-1 transition-transform active:scale-125 ${
                isLiked ? 'text-rose-500' : 'text-slate-700 dark:text-slate-200 hover:text-alix-emerald'
              }`}
            >
              <Heart className={`w-6 h-6 ${isLiked ? 'fill-rose-500' : ''}`} />
            </button>

            <button
              onClick={handleLoadComments}
              className="p-1 text-slate-700 dark:text-slate-200 hover:text-alix-blue transition-colors"
            >
              <MessageCircle className="w-6 h-6" />
            </button>

            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.origin + `/post/${post.id}`);
                alert('Post link copied! You can share it in messages.');
              }}
              className="p-1 text-slate-700 dark:text-slate-200 hover:text-alix-mint transition-colors"
            >
              <Send className="w-6 h-6" />
            </button>
          </div>

          <button
            onClick={handleSave}
            className={`p-1 transition-transform active:scale-125 ${
              isSaved ? 'text-alix-emerald' : 'text-slate-700 dark:text-slate-200 hover:text-alix-emerald'
            }`}
          >
            <Bookmark className={`w-6 h-6 ${isSaved ? 'fill-alix-emerald' : ''}`} />
          </button>
        </div>

        {/* Likes Count */}
        <div className="font-semibold text-sm text-slate-900 dark:text-white">
          {likesCount.toLocaleString()} {likesCount === 1 ? 'like' : 'likes'}
        </div>

        {/* Caption */}
        {post.caption && (
          <div className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            <Link to={`/profile/${post.user?.username}`} className="font-semibold text-slate-900 dark:text-white mr-2 hover:underline">
              {post.user?.username}
            </Link>
            <span>{post.caption}</span>
          </div>
        )}

        {/* Comments Section */}
        {showComments && (
          <div className="pt-2 border-t border-alix-lightBorder dark:border-alix-darkBorder space-y-2 max-h-48 overflow-y-auto no-scrollbar">
            {comments.map((c) => (
              <div key={c.id} className="flex items-start justify-between text-xs py-1">
                <div className="flex items-start gap-2">
                  <img
                    src={c.user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&h=50&fit=crop'}
                    alt={c.user?.username}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                  <div>
                    <span className="font-semibold mr-1.5 text-slate-900 dark:text-white">
                      {c.user?.username}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">{c.content}</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400">{formatTime(c.created_at)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Post Timestamp */}
        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
          {formatTime(post.created_at)} ago
        </div>
      </div>
    </article>
  );
};
