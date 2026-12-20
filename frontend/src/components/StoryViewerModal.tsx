import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Send, Music2, Eye, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuthStore } from '../stores/authStore.js';

interface StoryViewerModalProps {
  initialGroup: any;
  allGroups: any[];
  onClose: () => void;
}

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({ initialGroup, allGroups, onClose }) => {
  const { user } = useAuthStore();
  const [currentGroupIndex, setCurrentGroupIndex] = useState(() =>
    allGroups.findIndex((g) => g.user.id === initialGroup.user.id) !== -1
      ? allGroups.findIndex((g) => g.user.id === initialGroup.user.id)
      : 0
  );
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [reactionSent, setReactionSent] = useState<string | null>(null);

  const currentGroup = allGroups[currentGroupIndex] || initialGroup;
  const stories = currentGroup.stories || [];
  const currentStory = stories[currentStoryIndex];
  const isOwner = user?.id === currentGroup.user?.id;

  // Track view in backend
  useEffect(() => {
    if (currentStory && currentStory.id) {
      api.viewStory(currentStory.id).catch(() => {});
    }
    setProgress(0);
  }, [currentStory?.id]);

  // Story progress timer
  useEffect(() => {
    if (isPaused || !currentStory) return;

    const interval = 50; // update progress every 50ms
    const totalDuration = 5000; // 5 seconds per slide
    const increment = (interval / totalDuration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + increment;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isPaused, currentStoryIndex, currentGroupIndex]);

  const handleNext = () => {
    if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex((i) => i + 1);
      setProgress(0);
    } else if (currentGroupIndex < allGroups.length - 1) {
      setCurrentGroupIndex((gi) => gi + 1);
      setCurrentStoryIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex((i) => i - 1);
      setProgress(0);
    } else if (currentGroupIndex > 0) {
      setCurrentGroupIndex((gi) => gi - 1);
      const prevGroup = allGroups[currentGroupIndex - 1];
      setCurrentStoryIndex((prevGroup.stories?.length || 1) - 1);
      setProgress(0);
    }
  };

  const handleReaction = async (reaction: string) => {
    if (!currentStory) return;
    setReactionSent(reaction);
    setTimeout(() => setReactionSent(null), 1200);
    try {
      await api.reactToStory(currentStory.id, reaction);
    } catch {}
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !user || !currentGroup.user) return;

    try {
      const conv = await api.startConversation(currentGroup.user.id);
      await api.sendMessage(conv.id, {
        content: `Replied to your story: "${replyText.trim()}"`,
        content_type: 'text',
      });
      setReplyText('');
      alert('Reply sent via Direct Message!');
    } catch {}
  };

  const handleDeleteStory = async () => {
    if (!confirm('Delete this story?')) return;
    try {
      await api.deleteStory(currentStory.id);
      onClose();
    } catch {}
  };

  if (!currentStory) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-0 sm:p-4 select-none">
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 p-2 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Prev Group Arrow */}
      {currentGroupIndex > 0 && (
        <button
          onClick={handlePrev}
          className="hidden md:flex absolute left-8 p-3 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors z-40"
        >
          <ChevronLeft className="w-8 h-8" />
        </button>
      )}

      {/* Next Group Arrow */}
      {currentGroupIndex < allGroups.length - 1 && (
        <button
          onClick={handleNext}
          className="hidden md:flex absolute right-8 p-3 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors z-40"
        >
          <ChevronRight className="w-8 h-8" />
        </button>
      )}

      {/* Main Story Container */}
      <div
        className="relative w-full sm:max-w-md h-full sm:h-[85vh] sm:rounded-3xl overflow-hidden bg-alix-navy flex flex-col justify-between shadow-2xl"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Progress Bars */}
        <div className="absolute top-3 left-3 right-3 z-30 flex items-center gap-1.5">
          {stories.map((s: any, idx: number) => {
            let width = '0%';
            if (idx < currentStoryIndex) width = '100%';
            else if (idx === currentStoryIndex) width = `${progress}%`;
            return (
              <div key={s.id} className="h-1 flex-1 bg-white/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-alix-mint transition-all ease-linear"
                  style={{ width }}
                />
              </div>
            );
          })}
        </div>

        {/* User Header */}
        <div className="absolute top-7 left-3 right-3 z-30 flex items-center justify-between text-white drop-shadow">
          <div className="flex items-center gap-2.5">
            <img
              src={currentGroup.user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=60&h=60&fit=crop'}
              alt={currentGroup.user?.username}
              className="w-9 h-9 rounded-full object-cover ring-2 ring-alix-emerald"
            />
            <div>
              <span className="font-bold text-sm block leading-tight">{currentGroup.user?.username}</span>
              {currentStory.audio_track && (
                <div className="flex items-center gap-1 text-[11px] text-alix-mint">
                  <Music2 className="w-3 h-3 animate-spin-slow" />
                  <span>{currentStory.audio_track.title} • {currentStory.audio_track.artist}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwner && (
              <>
                <div className="flex items-center gap-1 text-xs bg-black/40 px-2 py-1 rounded-full">
                  <Eye className="w-3.5 h-3.5 text-alix-mint" />
                  <span>{currentStory.views_count || 0}</span>
                </div>
                <button
                  onClick={handleDeleteStory}
                  className="p-1.5 rounded-full bg-rose-600/80 text-white hover:bg-rose-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Story Media / Content */}
        <div className="relative w-full h-full flex items-center justify-center bg-black">
          {currentStory.media_type === 'video' ? (
            <video
              src={currentStory.media_url}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : currentStory.media_type === 'text' ? (
            <div
              className="w-full h-full flex items-center justify-center p-8 text-center text-white text-2xl font-bold"
              style={{ backgroundColor: currentStory.background_color || '#101B35' }}
            >
              {currentStory.text_content || currentStory.caption}
            </div>
          ) : (
            <img
              src={currentStory.media_url}
              alt="Story"
              className="w-full h-full object-cover"
            />
          )}

          {/* Caption overlay */}
          {currentStory.caption && currentStory.media_type !== 'text' && (
            <div className="absolute bottom-20 left-4 right-4 z-20 text-center bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-2xl text-white text-sm">
              {currentStory.caption}
            </div>
          )}

          {/* Left/Right click zones */}
          <div
            className="absolute top-0 left-0 w-1/3 h-full z-10 cursor-pointer"
            onClick={handlePrev}
          />
          <div
            className="absolute top-0 right-0 w-2/3 h-full z-10 cursor-pointer"
            onClick={handleNext}
          />

          {/* Reaction Animation */}
          {reactionSent && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40 text-7xl animate-bounce">
              {reactionSent}
            </div>
          )}
        </div>

        {/* Footer: Quick Reactions & DM Reply */}
        <div className="absolute bottom-4 left-3 right-3 z-30 space-y-2">
          {/* Reaction icons */}
          <div className="flex items-center justify-center gap-4 py-1">
            {['🔥', '❤️', '👏', '😂', '✨'].map((emoji) => (
              <button
                key={emoji}
                onClick={() => handleReaction(emoji)}
                className="text-2xl transform active:scale-150 transition-transform drop-shadow"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Reply form */}
          {!isOwner && user && (
            <form onSubmit={handleSendReply} className="flex items-center gap-2">
              <input
                type="text"
                placeholder={`Reply to ${currentGroup.user?.username}...`}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 bg-black/60 backdrop-blur-md border border-white/20 rounded-full px-4 py-2.5 text-sm text-white placeholder-white/70 focus:outline-none focus:border-alix-mint"
              />
              {replyText.trim() && (
                <button
                  type="submit"
                  className="p-2.5 rounded-full bg-gradient-to-r from-alix-blue to-alix-emerald text-white"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
