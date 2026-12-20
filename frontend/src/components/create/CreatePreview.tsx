import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Globe,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Send,
  Users,
  X,
  MessageSquareOff,
} from 'lucide-react';
import type { CreateMode, StudioMedia, TaggedUser, Visibility } from './types.js';

interface PreviewUser {
  username: string;
  full_name: string;
  avatar_url?: string | null;
}

interface CreatePreviewProps {
  mode: CreateMode;
  user: PreviewUser | null;
  media: StudioMedia[];
  caption: string;
  location: string;
  visibility: Visibility;
  commentsEnabled: boolean;
  taggedUsers: TaggedUser[];
  storyKind: 'media' | 'text';
  storyText: string;
  storyBackground: string;
  onClose: () => void;
}

function renderRichText(text: string) {
  if (!text) return null;
  return text.split(/(\s+)/).map((chunk, index) => {
    if (chunk.startsWith('#') && chunk.length > 1) {
      return (
        <span key={index} className="text-alix-blue dark:text-alix-mint font-semibold">
          {chunk}
        </span>
      );
    }
    if (chunk.startsWith('@') && chunk.length > 1) {
      return (
        <span key={index} className="text-alix-emerald font-semibold">
          {chunk}
        </span>
      );
    }
    return <React.Fragment key={index}>{chunk}</React.Fragment>;
  });
}

const VisibilityIcon: React.FC<{ visibility: Visibility }> = ({ visibility }) => {
  if (visibility === 'private') return <Lock className="w-3 h-3" />;
  if (visibility === 'followers') return <Users className="w-3 h-3" />;
  return <Globe className="w-3 h-3" />;
};

export const CreatePreview: React.FC<CreatePreviewProps> = ({
  mode,
  user,
  media,
  caption,
  location,
  visibility,
  commentsEnabled,
  taggedUsers,
  storyKind,
  storyText,
  storyBackground,
  onClose,
}) => {
  const [index, setIndex] = useState(0);
  const active = media[Math.min(index, Math.max(0, media.length - 1))];
  const displayName = user?.username || 'you';

  const avatar = user?.avatar_url ? (
    <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
  ) : (
    <span className="text-sm font-bold text-white">{displayName.charAt(0).toUpperCase()}</span>
  );

  const mediaBlock = active ? (
    <div className="relative bg-slate-950 aspect-[4/3]">
      {active.kind === 'video' ? (
        <video src={active.preview} className="w-full h-full object-contain" controls playsInline />
      ) : (
        <img
          src={active.preview}
          alt={active.altText || 'Post media'}
          className="w-full h-full object-contain"
        />
      )}
      {media.length > 1 && (
        <>
          <button
            onClick={() => setIndex((current) => (current - 1 + media.length) % media.length)}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIndex((current) => (current + 1) % media.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1">
            {media.map((item, dotIndex) => (
              <span
                key={item.id}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  dotIndex === index ? 'bg-white' : 'bg-white/40'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  ) : null;

  const textBlock = caption ? (
    <div
      className="flex items-center justify-center p-10 min-h-[260px] text-center"
      style={{ background: 'linear-gradient(135deg, #101B35 0%, #1d3a6e 55%, #16C784 140%)' }}
    >
      <p className="text-white text-xl font-semibold leading-snug whitespace-pre-wrap break-words">
        {renderRichText(caption)}
      </p>
    </div>
  ) : null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-alix-darkSurface border border-alix-lightBorder dark:border-alix-darkBorder shadow-2xl overflow-hidden max-h-[94vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {mode === 'story' ? 'Story preview' : mode === 'reel' ? 'Reel preview' : 'Post preview'}
            </p>
            <p className="text-[11px] text-slate-400">This is what your audience will see.</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-alix-darkHover transition-colors"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto">
          {mode === 'story' ? (
            <div className="p-4">
              <div
                className="relative mx-auto w-full max-w-[280px] aspect-[9/16] rounded-2xl overflow-hidden bg-slate-950"
                style={storyKind === 'text' ? { backgroundColor: storyBackground } : undefined}
              >
                {storyKind === 'media' && active ? (
                  active.kind === 'video' ? (
                    <video src={active.preview} className="w-full h-full object-cover" autoPlay muted loop playsInline />
                  ) : (
                    <img
                      src={active.preview}
                      alt={active.altText || 'Story media'}
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center">
                    <p className="text-white text-lg font-bold leading-snug whitespace-pre-wrap break-words">
                      {storyText || 'Your text story'}
                    </p>
                  </div>
                )}

                <div className="absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/55 to-transparent">
                  <div className="flex gap-1 mb-2">
                    <span className="h-[2.5px] flex-1 rounded-full bg-white" />
                    <span className="h-[2.5px] flex-1 rounded-full bg-white/35" />
                    <span className="h-[2.5px] flex-1 rounded-full bg-white/35" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-br from-alix-blue to-alix-emerald flex items-center justify-center ring-2 ring-white/70">
                      {avatar}
                    </div>
                    <span className="text-xs font-semibold text-white">{displayName}</span>
                    <span className="text-[10px] text-white/60">Just now</span>
                  </div>
                </div>

                {storyKind === 'media' && caption && (
                  <div className="absolute bottom-0 left-0 right-0 p-3 pt-8 bg-gradient-to-t from-black/70 to-transparent">
                    <p className="text-xs text-white/90 leading-relaxed">{renderRichText(caption)}</p>
                  </div>
                )}
              </div>
              <p className="mt-3 text-center text-[11px] text-slate-400">Disappears after 24 hours</p>
            </div>
          ) : mode === 'reel' ? (
            <div className="p-4">
              <div className="relative mx-auto w-full max-w-[280px] aspect-[9/16] rounded-2xl overflow-hidden bg-black">
                {active ? (
                  <video
                    src={active.preview}
                    className="w-full h-full object-cover"
                    autoPlay
                    muted
                    loop
                    playsInline
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-white/50">
                    Add a video to preview your reel
                  </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-br from-alix-blue to-alix-emerald flex items-center justify-center">
                      {avatar}
                    </div>
                    <span className="text-xs font-semibold text-white">{displayName}</span>
                    {user && <BadgeCheck className="w-3.5 h-3.5 text-alix-mint" />}
                  </div>
                  {caption && (
                    <p className="text-[11px] text-white/90 leading-relaxed line-clamp-3">
                      {renderRichText(caption)}
                    </p>
                  )}
                </div>
                <div className="absolute bottom-5 right-2.5 flex flex-col items-center gap-4 text-white">
                  <div className="flex flex-col items-center gap-0.5">
                    <Heart className="w-6 h-6" />
                    <span className="text-[9px] font-bold">0</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <MessageCircle className="w-6 h-6" />
                    <span className="text-[9px] font-bold">0</span>
                  </div>
                  <Send className="w-5 h-5" />
                  <Bookmark className="w-5 h-5" />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-alix-blue to-alix-emerald ring-2 ring-alix-emerald/25 flex items-center justify-center flex-shrink-0">
                  {avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{displayName}</span>
                    {user && <BadgeCheck className="w-3.5 h-3.5 text-alix-emerald" />}
                  </div>
                  {location ? (
                    <span className="text-[11px] text-slate-500 flex items-center gap-0.5">
                      <MapPin className="w-3 h-3" /> {location}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <VisibilityIcon visibility={visibility} />
                      {visibility === 'public' ? 'Everyone' : visibility === 'followers' ? 'Followers' : 'Only me'}
                    </span>
                  )}
                </div>
                <MoreHorizontal className="w-4 h-4 text-slate-400" />
              </div>

              {mode === 'text' ? textBlock : mediaBlock || textBlock}

              <div className="px-4 py-3">
                <div className="flex items-center gap-4 text-slate-700 dark:text-slate-200">
                  <Heart className="w-5 h-5" />
                  <MessageCircle className={`w-5 h-5 ${commentsEnabled ? '' : 'opacity-35'}`} />
                  <Send className="w-5 h-5" />
                  <Bookmark className="w-5 h-5 ml-auto" />
                </div>
                <p className="mt-2.5 text-xs font-semibold text-slate-900 dark:text-white">
                  0 likes
                </p>
                {caption && mode !== 'text' && (
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                    <span className="font-bold text-slate-900 dark:text-white mr-1.5">{displayName}</span>
                    {renderRichText(caption)}
                  </p>
                )}
                {taggedUsers.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    With{' '}
                    {taggedUsers.map((tagged, taggedIndex) => (
                      <React.Fragment key={tagged.id}>
                        <span className="text-alix-blue dark:text-alix-mint font-medium">@{tagged.username}</span>
                        {taggedIndex < taggedUsers.length - 1 ? ', ' : ''}
                      </React.Fragment>
                    ))}
                  </p>
                )}
                {!commentsEnabled && (
                  <p className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                    <MessageSquareOff className="w-3 h-3" /> Comments are turned off
                  </p>
                )}
                <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-400">Just now</p>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50/60 dark:bg-alix-navy/30">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-alix-darkHover transition-colors"
          >
            Keep editing
          </button>
        </div>
      </div>
    </div>
  );
};
