import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Music2,
  Volume2,
  VolumeX,
  Play,
  BadgeCheck,
  Plus,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuthStore } from '../stores/authStore.js';
import type { Reel } from '@alix/shared';

export const ReelsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [reels, setReels] = useState<Reel[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeCommentsReel, setActiveCommentsReel] = useState<Reel | null>(null);
  const [reelComments, setReelComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showCreateReel, setShowCreateReel] = useState(false);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    api.getReels().then((data) => setReels(data)).catch(console.error);
  }, []);

  // Control playback when active index changes
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx === activeIndex) {
        video.currentTime = 0;
        video.play().catch(() => {});
        setIsPlaying(true);
      } else {
        video.pause();
      }
    });
  }, [activeIndex, reels]);

  const handleTogglePlay = (idx: number) => {
    const video = videoRefs.current[idx];
    if (!video) return;
    if (video.paused) {
      video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleLike = async (reel: Reel) => {
    if (!user) return;
    const isCurrentlyLiked = reel.is_liked;
    setReels((prev) =>
      prev.map((r) =>
        r.id === reel.id
          ? {
              ...r,
              is_liked: !isCurrentlyLiked,
              likes_count: isCurrentlyLiked ? r.likes_count - 1 : r.likes_count + 1,
            }
          : r
      )
    );

    try {
      await api.likeReel(reel.id);
    } catch {
      // rollback
    }
  };

  const handleSave = async (reel: Reel) => {
    if (!user) return;
    const isCurrentlySaved = reel.is_saved;
    setReels((prev) =>
      prev.map((r) =>
        r.id === reel.id
          ? {
              ...r,
              is_saved: !isCurrentlySaved,
              saves_count: isCurrentlySaved ? r.saves_count - 1 : r.saves_count + 1,
            }
          : r
      )
    );
    try {
      await api.saveReel(reel.id);
    } catch {}
  };

  const handleOpenComments = async (reel: Reel) => {
    setActiveCommentsReel(reel);
    try {
      const cmts = await api.getReelComments(reel.id);
      setReelComments(cmts);
    } catch {}
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !activeCommentsReel || !user) return;

    try {
      const cmt = await api.addReelComment(activeCommentsReel.id, newComment.trim());
      setReelComments((prev) => [...prev, cmt]);
      setNewComment('');
      setReels((prev) =>
        prev.map((r) => (r.id === activeCommentsReel.id ? { ...r, comments_count: r.comments_count + 1 } : r))
      );
    } catch {}
  };

  return (
    <div className="relative h-[calc(100vh-4rem)] md:h-screen w-full flex items-center justify-center bg-black overflow-hidden select-none">
      {/* Vertical Snap Scroll Reels Container */}
      <div
        className="w-full max-w-sm sm:max-w-md h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        onScroll={(e) => {
          const container = e.currentTarget;
          const idx = Math.round(container.scrollTop / container.clientHeight);
          if (idx !== activeIndex) {
            setActiveIndex(idx);
          }
        }}
      >
        {reels.map((reel, index) => (
          <div
            key={reel.id}
            className="relative w-full h-full snap-start snap-always flex items-center justify-center bg-black overflow-hidden"
          >
            {/* Reel Video Player */}
            <video
              ref={(el) => (videoRefs.current[index] = el)}
              src={reel.video_url}
              poster={reel.thumbnail_url}
              loop
              playsInline
              muted={isMuted}
              onClick={() => handleTogglePlay(index)}
              className="w-full h-full object-cover cursor-pointer"
            />

            {/* Mute/Play overlay indicator on tap */}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="absolute top-6 right-6 p-2 rounded-full bg-black/50 text-white backdrop-blur z-20"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            {/* Bottom Left Creator & Caption Info */}
            <div className="absolute bottom-6 left-4 right-16 z-20 text-white space-y-2.5 drop-shadow-md">
              {/* Creator details */}
              <div className="flex items-center gap-2.5">
                <Link to={`/profile/${reel.user?.username}`} className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-r from-alix-blue to-alix-emerald">
                  <img
                    src={reel.user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop'}
                    alt={reel.user?.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                </Link>
                <Link to={`/profile/${reel.user?.username}`} className="font-bold text-sm hover:underline flex items-center gap-1">
                  <span>{reel.user?.username}</span>
                  {reel.user?.is_verified && <BadgeCheck className="w-4 h-4 text-alix-emerald fill-alix-emerald/20" />}
                </Link>
              </div>

              {/* Caption */}
              {reel.caption && (
                <p className="text-xs text-slate-100 line-clamp-2 leading-relaxed">
                  {reel.caption}
                </p>
              )}

              {/* Audio tag */}
              {reel.audio_track && (
                <div className="flex items-center gap-2 text-xs font-semibold text-alix-mint bg-black/40 backdrop-blur px-3 py-1.5 rounded-full w-max">
                  <Music2 className="w-3.5 h-3.5 animate-spin-slow" />
                  <span className="truncate max-w-[200px]">
                    {reel.audio_track.title} • {reel.audio_track.artist}
                  </span>
                </div>
              )}
            </div>

            {/* Right Action Icons Column */}
            <div className="absolute bottom-8 right-3 z-20 flex flex-col items-center gap-5 text-white drop-shadow">
              {/* Like */}
              <button
                onClick={() => handleLike(reel)}
                className="flex flex-col items-center gap-1 group active:scale-125 transition-transform"
              >
                <div className={`p-2.5 rounded-full bg-black/40 backdrop-blur ${reel.is_liked ? 'text-rose-500' : 'text-white'}`}>
                  <Heart className={`w-7 h-7 ${reel.is_liked ? 'fill-rose-500' : ''}`} />
                </div>
                <span className="text-xs font-bold font-mono">{reel.likes_count}</span>
              </button>

              {/* Comment */}
              <button
                onClick={() => handleOpenComments(reel)}
                className="flex flex-col items-center gap-1 group active:scale-125 transition-transform"
              >
                <div className="p-2.5 rounded-full bg-black/40 backdrop-blur text-white">
                  <MessageCircle className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold font-mono">{reel.comments_count}</span>
              </button>

              {/* Save */}
              <button
                onClick={() => handleSave(reel)}
                className="flex flex-col items-center gap-1 group active:scale-125 transition-transform"
              >
                <div className={`p-2.5 rounded-full bg-black/40 backdrop-blur ${reel.is_saved ? 'text-alix-emerald' : 'text-white'}`}>
                  <Bookmark className={`w-7 h-7 ${reel.is_saved ? 'fill-alix-emerald' : ''}`} />
                </div>
                <span className="text-xs font-bold font-mono">{reel.saves_count}</span>
              </button>

              {/* Share */}
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.origin + `/reels`);
                  alert('Reel link copied!');
                }}
                className="flex flex-col items-center gap-1 group active:scale-125 transition-transform"
              >
                <div className="p-2.5 rounded-full bg-black/40 backdrop-blur text-white">
                  <Send className="w-6 h-6" />
                </div>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Reel Comments Sheet / Drawer */}
      {activeCommentsReel && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md h-[60vh] bg-white dark:bg-alix-navy rounded-t-3xl sm:rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-alix-lightBorder dark:border-alix-darkBorder">
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                Comments ({activeCommentsReel.comments_count})
              </span>
              <button
                onClick={() => setActiveCommentsReel(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-alix-darkHover text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {reelComments.map((c) => (
                <div key={c.id} className="flex items-start gap-3 text-xs">
                  <img
                    src={c.user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&h=50&fit=crop'}
                    alt={c.user?.username}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white mr-1.5">
                      {c.user?.username}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">{c.content}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Comment Input */}
            {user && (
              <form onSubmit={handleAddComment} className="p-3 border-t border-alix-lightBorder dark:border-alix-darkBorder flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Add a comment to this reel..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 bg-slate-50 dark:bg-alix-darkHover border border-alix-lightBorder dark:border-alix-darkBorder rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
                />
                <button
                  type="submit"
                  disabled={!newComment.trim()}
                  className="px-4 py-2 rounded-xl bg-alix-emerald text-alix-navy text-xs font-bold hover:opacity-95 disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
