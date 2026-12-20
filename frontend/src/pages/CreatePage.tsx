import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clapperboard,
  CloudUpload,
  Eye,
  Globe,
  Hash,
  ImagePlus,
  Images,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  MessageSquareOff,
  Palette,
  RotateCcw,
  Send,
  Type,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { VideoTrimPage } from '../components/create/VideoTrimPage';
import { ImageEditor } from '../components/create/ImageEditor';
import { api } from '../services/api.js';
import { useAuthStore } from '../stores/authStore.js';
import { MediaWorkspace } from '../components/create/MediaWorkspace.js';
import { TagPeoplePicker } from '../components/create/TagPeoplePicker.js';
import { CreatePreview } from '../components/create/CreatePreview.js';
import type { CreateMode, StudioMedia, TaggedUser, Visibility } from '../components/create/types.js';
import {
  generateVideoThumbnail,
  mediaKind,
  readMediaDimensions,
  validateMediaFile,
  MAX_CAROUSEL_ITEMS,
  MAX_VIDEO_BYTES,
} from '../utils/media.js';
import {
  clearDraft,
  loadDraft,
  saveDraft,
  timeAgo,
  type CreateDraft,
} from '../utils/draftStore.js';

const MODES: Array<{
  id: CreateMode;
  label: string;
  description: string;
  icon: React.ElementType;
  accent: string;
}> = [
  {
    id: 'post',
    label: 'Standard post',
    description: 'Photos, videos & carousels',
    icon: Images,
    accent: 'text-alix-blue',
  },
  {
    id: 'reel',
    label: 'Reel',
    description: 'Vertical short video',
    icon: Clapperboard,
    accent: 'text-alix-emerald',
  },
  {
    id: 'story',
    label: 'Story',
    description: '24-hour photo, video or text',
    icon: Images,
    accent: 'text-alix-mint',
  },
  {
    id: 'text',
    label: 'Text update',
    description: 'Words only, no media',
    icon: Type,
    accent: 'text-indigo-400',
  },
];

const STORY_BACKGROUNDS = [
  { color: '#101B35', label: 'Deep navy' },
  { color: '#2563EB', label: 'Electric blue' },
  { color: '#16C784', label: 'Emerald' },
  { color: '#48E0B0', label: 'Mint' },
  { color: '#7C3AED', label: 'Violet' },
  { color: '#DB2777', label: 'Rose' },
];

const SUGGESTED_HASHTAGS = ['#alix', '#electricnature', '#photography', '#reels', '#story'];

const VISIBILITY_OPTIONS: Array<{
  value: Visibility;
  label: string;
  hint: string;
  icon: React.ElementType;
}> = [
  { value: 'public', label: 'Everyone', hint: 'Public on ALIX', icon: Globe },
  { value: 'followers', label: 'Followers', hint: 'People who follow you', icon: Users },
  { value: 'private', label: 'Only me', hint: 'Private archive', icon: Lock },
];

let localId = 0;
function nextId() {
  localId += 1;
  return `studio-${Date.now()}-${localId}`;
}

function captionLimit(mode: CreateMode) {
  return mode === 'story' ? 500 : 18000;
}

export const CreatePage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState<CreateMode>('post');
  const [media, setMedia] = useState<StudioMedia[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [taggedUsers, setTaggedUsers] = useState<TaggedUser[]>([]);
  const [storyKind, setStoryKind] = useState<'media' | 'text'>('media');
  const [storyText, setStoryText] = useState('');
  const [storyBackground, setStoryBackground] = useState(STORY_BACKGROUNDS[0].color);

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishProgress, setPublishProgress] = useState(0);
  const [publishStage, setPublishStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ mode: CreateMode } | null>(null);

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [showTrimPage, setShowTrimPage] = useState(false);
  const [trimSourceId, setTrimSourceId] = useState<string | null>(null);
  const [trimVideoFile, setTrimVideoFile] = useState<File | null>(null);
  const [editingImage, setEditingImage] = useState<StudioMedia | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftRestoredAt, setDraftRestoredAt] = useState<string | null>(null);

  const previewUrls = useRef<Set<string>>(new Set());
  const restoredRef = useRef(false);
  const bannerTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
    };
  }, []);

  const flashNotice = (message: string) => {
    setNotice(message);
    if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
    bannerTimer.current = window.setTimeout(() => setNotice(null), 4200);
  };

  const makePreviewUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    previewUrls.current.add(url);
    return url;
  };

  const revokePreviewUrl = (url: string) => {
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
  };
  const updateMedia = (id: string, patch: Partial<StudioMedia>) => {
    setMedia((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const buildMediaItem = (file: File, altText = ''): StudioMedia => ({
    id: nextId(),
    file,
    preview: makePreviewUrl(file),
    kind: mediaKind(file) || 'image',
    altText,
    status: 'ready',
    progress: 0,
  });

  // Restore the last saved draft once the account is known.
  useEffect(() => {
    if (!user || restoredRef.current) return;
    restoredRef.current = true;

    loadDraft(user.id).then((draft) => {
      if (!draft) return;
      const hasContent =
        draft.caption.trim() ||
        draft.storyText.trim() ||
        draft.media.length > 0 ||
        draft.location.trim();
      if (!hasContent) return;

      setMode(draft.mode);
      setCaption(draft.caption);
      setLocation(draft.location);
      setVisibility(draft.visibility);
      setCommentsEnabled(draft.commentsEnabled);
      setTaggedUsers(draft.taggedUsers || []);
      setStoryKind(draft.storyKind || 'media');
      setStoryText(draft.storyText || '');
      setStoryBackground(draft.storyBackground || STORY_BACKGROUNDS[0].color);

      const restored = draft.media
        .map((entry) => {
          const file = entry.blob instanceof File
            ? entry.blob
            : new File([entry.blob], entry.name, {
                type: entry.type,
                lastModified: entry.lastModified,
              });
          if (!mediaKind(file)) return null;
          return { ...buildMediaItem(file, entry.altText), id: entry.id };
        })
        .filter(Boolean) as StudioMedia[];

      setMedia(restored);
      setActiveIndex(0);
      restored.forEach((item) => {
        readMediaDimensions(item.file).then((dimensions) => {
          if (dimensions) updateMedia(item.id, dimensions);
        });
      });
      setDraftSavedAt(draft.updatedAt);
      setDraftRestoredAt(draft.updatedAt);
    });
  }, [user]);

  const clearAllMedia = () => {
    media.forEach((item) => revokePreviewUrl(item.preview));
    setMedia([]);
    setActiveIndex(0);
  };

  const handleModeChange = (nextMode: CreateMode) => {
    if (nextMode === mode) return;
    setError(null);
    setSuccess(null);

    if (nextMode === 'reel') {
      const video = media.find((item) => item.kind === 'video');
      if (!video) {
        if (media.length) {
          clearAllMedia();
          flashNotice('Reels use a single video. Your photos were removed.');
        }
      } else if (media.length > 1 || media[0]?.id !== video.id) {
        media.forEach((item) => {
          if (item.id !== video.id) revokePreviewUrl(item.preview);
        });
        setMedia([video]);
        setActiveIndex(0);
        flashNotice('Reels use one video, so we kept your first clip.');
      }
    }

    if (nextMode === 'story' && media.length > 1) {
      media.slice(1).forEach((item) => revokePreviewUrl(item.preview));
      setMedia(media.slice(0, 1));
      setActiveIndex(0);
      flashNotice('Stories use one item, so we kept the first one.');
    }

    setMode(nextMode);
    setActiveIndex(0);
  };

  const handleAddFiles = (files: File[]) => {
    if (!files.length || mode === 'text') return;
    setError(null);
    setSuccess(null);

    const errors: string[] = [];
    const accepted: StudioMedia[] = [];

    for (const file of files) {
      const problem = validateMediaFile(file);
      if (problem) {
        errors.push(problem);
        continue;
      }
      const kind = mediaKind(file)!;
      // If video exceeds size limit, show trim page
      if (kind === 'video' && file.size > MAX_VIDEO_BYTES) {
        setShowTrimPage(true);
        setTrimVideoFile(file);
        // Don't add to accepted yet - wait for trim result
        continue;
      }
      if (mode === 'reel' && kind !== 'video') {
        errors.push(`${file.name} is not a video. Reels need a video clip.`);
        continue;
      }
      accepted.push(buildMediaItem(file));
    }

    if (!accepted.length && !showTrimPage) {
      if (errors.length) setError(errors[0]);
      return;
    }

    if (mode === 'post') {
      const room = MAX_CAROUSEL_ITEMS - media.length;
      if (room <= 0) {
      errors.push(`A post can hold up to ${MAX_CAROUSEL_ITEMS} media items.`);
      } else {
        if (accepted.length > room) {
          errors.push(`Only ${room} more item${room === 1 ? "" : "s"} could be added.`);
        }
        setMedia((prev) => [...prev, ...accepted.slice(0, room)].slice(0, MAX_CAROUSEL_ITEMS));
        setActiveIndex(media.length);
      }
    } else {
      const next = accepted[0];
      const previous = media[0];
      media.forEach((item) => revokePreviewUrl(item.preview));
      setMedia([next]);
      setActiveIndex(0);
      if (previous) flashNotice('Replaced the previous selection.');
    }

    accepted.forEach((item) => {
      readMediaDimensions(item.file).then((dimensions) => {
        if (dimensions) updateMedia(item.id, dimensions);
      });
    });

    if (errors.length) setError(errors[0]);
  };

  const handleRemoveMedia = (id: string) => {
    const removedIndex = media.findIndex((item) => item.id === id);
    if (removedIndex === -1) return;
    const removed = media[removedIndex];
    revokePreviewUrl(removed.preview);
    const next = media.filter((item) => item.id !== id);
    setMedia(next);
    setActiveIndex((current) =>
      next.length === 0 ? 0 : Math.min(current > removedIndex ? current - 1 : current, next.length - 1)
    );
  };

  const handleMoveMedia = (id: string, direction: -1 | 1) => {
    const index = media.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= media.length) return;
    const next = [...media];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setMedia(next);
    setActiveIndex(target);
  };

  const handleReorder = (from: number, to: number) => {
    if (from === to) return;
    const next = [...media];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setMedia(next);
    setActiveIndex(to);
  };

  const handleAltTextChange = (id: string, value: string) => {
    updateMedia(id, { altText: value });
  };

  const hasContent =
    mode === 'text'
      ? caption.trim().length > 0
      : mode === 'story'
        ? storyKind === 'text'
          ? storyText.trim().length > 0
          : media.length > 0
        : media.length > 0;

  const canPublish = hasContent && !isPublishing && !success;
  const publishHint =
    mode === 'story'
      ? storyKind === 'text'
        ? 'Write your story text to continue'
        : 'Add a photo or video to continue'
      : mode === 'reel'
        ? 'Add a video clip to continue'
        : mode === 'text'
          ? 'Write something to continue'
          : 'Add at least one photo or video to continue';

  const hashtags = Array.from(new Set(caption.match(/#[\w]+/g) || []));
  const charLimit = captionLimit(mode);
  const publishLabel =
    mode === 'post'
      ? 'Publish post'
      : mode === 'reel'
        ? 'Share reel'
        : mode === 'story'
          ? 'Share story'
          : 'Post update';

  const addHashtag = (tag: string) => {
    setCaption((prev) => {
      if (prev.includes(tag)) return prev;
      const separator = prev.length && !/\s$/.test(prev) ? ' ' : '';
      const next = `${prev}${separator}${tag} `;
      return next.length > charLimit ? prev : next;
    });
  };

  const uploadItem = async (item: StudioMedia): Promise<{ id: string; url: string }> => {
    if (item.uploadedUrl) return { id: item.uploadedMediaId ?? '', url: item.uploadedUrl };
    updateMedia(item.id, { status: 'uploading', progress: 0, error: undefined });
    try {
      const result = await api.uploadMediaWithProgress(item.file, (percent) => {
        updateMedia(item.id, { progress: percent });
      });
      const record = (result as any)?.media ?? result;
      updateMedia(item.id, {
        status: 'done',
        progress: 100,
        uploadedUrl: record.url,
        uploadedMediaId: record.id,
      });
      return { id: record.id, url: record.url };
    } catch (err: any) {
      const message = err?.message || 'Upload failed';
      updateMedia(item.id, { status: 'error', error: message });
      throw new Error(message);
    }
  };

  const handlePublish = async () => {
    if (!canPublish) return;
    setError(null);
    setNotice(null);
    setIsPublishing(true);
    setPublishProgress(2);
    setPublishStage(
      mode === 'reel'
        ? 'Uploading your reel…'
        : mode === 'story'
          ? 'Preparing your story…'
          : mode === 'text'
            ? 'Posting your update…'
            : 'Uploading media…'
    );

    try {
      const trimmedCaption = caption.trim();

      if (mode === 'post' || mode === 'text') {
        const uploadedMedia: any[] = [];

        for (let index = 0; index < media.length; index++) {
          const item = media[index];
          setPublishStage(`Uploading ${index + 1} of ${media.length}…`);
          setPublishProgress(Math.round(4 + (index / media.length) * 78));
          const uploaded = await uploadItem(item);
          uploadedMedia.push({
            mediaId: uploaded.id,
            media_url: uploaded.url,
            media_type: item.kind,
            alt_text: item.altText.trim() || null,
            width: item.width ?? null,
            height: item.height ?? null,
            aspect_ratio: item.width && item.height ? `${item.width}:${item.height}` : null,
            order_index: index,
          });
        }

        setPublishStage('Publishing…');
        setPublishProgress(90);
        await api.createPost({
          caption: trimmedCaption || null,
          location: location.trim() || undefined,
          visibility,
          mediaIds: uploadedMedia.map((entry) => entry.mediaId).filter(Boolean),
          media: uploadedMedia,
          tagged_user_ids: taggedUsers.map((entry) => entry.id),
          comments_disabled: !commentsEnabled,
          hashtags: hashtags.map((tag) => tag.slice(1)),
        });
      } else if (mode === 'reel') {
        const video = media[0];
        const uploadedVideo = await uploadItem(video);
        const videoUrl = uploadedVideo.url;
        setPublishProgress(72);
        setPublishStage('Creating your cover frame…');

        let thumbnailUrl = videoUrl;
        try {
          const thumbnail = await generateVideoThumbnail(video.file);
          if (thumbnail) {
            const thumbResult = await api.uploadMedia(thumbnail);
            thumbnailUrl = thumbResult.url;
          }
        } catch {
          // A missing cover frame should not prevent the reel from publishing.
        }

        setPublishProgress(92);
        setPublishStage('Publishing your reel…');
        await api.createReel({
          mediaId: uploadedVideo.id,
          video_url: videoUrl,
          thumbnail_url: thumbnailUrl,
          caption: trimmedCaption || '',
          hashtags: hashtags.map((tag) => tag.slice(1)),
        });
      } else {
        if (storyKind === 'text') {
          setPublishProgress(70);
          setPublishStage('Publishing your story…');
          await api.createStory({
            media_url: 'text_mode',
            media_type: 'text',
            text_content: storyText.trim(),
            background_color: storyBackground,
            caption: trimmedCaption || '',
          });
        } else {
          const storyMedia = media[0];
          const uploaded = await uploadItem(storyMedia);
          setPublishProgress(85);
          setPublishStage('Publishing your story…');
          await api.createStory({
            mediaId: uploaded.id,
            media_url: uploaded.url,
            media_type: storyMedia.kind,
            caption: trimmedCaption || '',
          });
        }
      }

      setPublishProgress(100);
      setPublishStage('Done');
      if (user) await clearDraft(user.id);
      setDraftSavedAt(null);
      setDraftRestoredAt(null);
      setSuccess({ mode });
    } catch (err: any) {
      setError(err?.message || 'Something went wrong while publishing. Please try again.');
      setPublishProgress(0);
      setPublishStage('');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!user || isSavingDraft) return;
    setIsSavingDraft(true);
    try {
      const now = new Date().toISOString();
      const draft: CreateDraft = {
        mode,
        caption,
        location,
        visibility,
        commentsEnabled,
        taggedUsers,
        media: media.map((item) => ({
          id: item.id,
          name: item.file.name,
          type: item.file.type,
          size: item.file.size,
          lastModified: item.file.lastModified,
          blob: item.file,
          altText: item.altText,
        })),
        storyKind,
        storyText,
        storyBackground,
        updatedAt: now,
      };
      await saveDraft(user.id, draft);
      setDraftSavedAt(now);
      setDraftRestoredAt(null);
      flashNotice('Draft saved to this device.');
    } catch {
      setError('Your draft could not be saved. Local storage may be full.');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const openTrim = (file: File) => {
    const source = media.find((item) => item.file === file);
    setTrimSourceId(source ? source.id : null);
    setTrimVideoFile(file);
    setShowTrimPage(true);
  };

  const handleTrimPageClose = () => {
    setShowTrimPage(false);
    setTrimVideoFile(null);
    setTrimSourceId(null);
  };

  const handleTrimPageSubmit = async (trimmedFile: File) => {
    setShowTrimPage(false);
    setTrimVideoFile(null);
    const sourceId = trimSourceId;
    setTrimSourceId(null);

    if (sourceId) {
      // Replace the original clip with its trimmed version.
      setMedia((prev) =>
        prev.map((item) => {
          if (item.id !== sourceId) return item;
          revokePreviewUrl(item.preview);
          const next = buildMediaItem(trimmedFile);
          return {
            ...next,
            id: item.id,
            altText: item.altText,
            status: 'ready',
            progress: 0,
            uploadedUrl: undefined,
            uploadedMediaId: undefined,
          };
        }),
      );
      return;
    }

    const buildItem = buildMediaItem(trimmedFile);
    setMedia((prev) => [...prev, buildItem]);
  };

  const handleImageEdited = (item: StudioMedia, newFile: File) => {
    revokePreviewUrl(item.preview);
    const url = makePreviewUrl(newFile);
    updateMedia(item.id, { file: newFile, preview: url, kind: 'image', status: 'ready', progress: 0, uploadedUrl: undefined, uploadedMediaId: undefined, error: undefined });
    readMediaDimensions(newFile).then((dimensions) => {
      if (dimensions) updateMedia(item.id, dimensions);
    });
    setEditingImage(null);
  };

  const resetStudio = () => {
    clearAllMedia();
    setMode('post');
    setCaption('');
    setLocation('');
    setVisibility('public');
    setCommentsEnabled(true);
    setTaggedUsers([]);
    setStoryKind('media');
    setStoryText('');
    setStoryBackground(STORY_BACKGROUNDS[0].color);
    setSuccess(null);
    setError(null);
    setNotice(null);
    setPublishProgress(0);
    setPublishStage('');
    setDraftSavedAt(null);
    setDraftRestoredAt(null);
    if (user) clearDraft(user.id);
  };

  const discardDraft = () => {
    resetStudio();
    flashNotice('Draft discarded.');
  };

  const activeMode = MODES.find((entry) => entry.id === mode) || MODES[0];

  if (success) {
    const copy = {
      post: {
        title: 'Your post is live',
        message: 'Your media and caption are now on your profile and in the feed.',
      },
      reel: {
        title: 'Your reel is live',
        message: 'Your clip is now playing in Reels. A cover frame was created from the video.',
      },
      story: {
        title: 'Your story is live',
        message: 'Your story will be visible to your audience for the next 24 hours.',
      },
      text: {
        title: 'Your update is live',
        message: 'Your text update is now on your profile and in the feed.',
      },
    }[success.mode];

    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <div className="relative overflow-hidden rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface shadow-xl shadow-slate-900/5 p-8 sm:p-10 text-center">
            <div className="pointer-events-none absolute -top-20 -right-16 w-56 h-56 rounded-full bg-alix-emerald/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-alix-blue/10 blur-2xl" />

            <div className="relative mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-alix-blue to-alix-emerald text-white flex items-center justify-center shadow-lg shadow-alix-emerald/20 mb-6">
              <Check className="w-8 h-8" strokeWidth={3} />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-alix-emerald mb-2">
              Published
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {copy.title}
            </h1>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
              {copy.message}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => navigate('/')}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-sm font-semibold shadow-lg shadow-alix-blue/15 hover:opacity-95 transition-all"
              >
                View feed <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={resetStudio}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-alix-darkHover transition-colors"
              >
                <RotateCcw className="w-4 h-4" /> Create another
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6 lg:mb-7">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-alix-emerald mb-2">
            <Palette className="w-3.5 h-3.5" />
            Create studio
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Make something worth stopping for.
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Share a moment, cut a reel, drop a story, or say it in words.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {draftSavedAt && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/[0.08] text-[11px] font-semibold text-emerald-600 dark:text-alix-mint border border-emerald-500/15">
              <CloudUpload className="w-3.5 h-3.5" />
              Draft saved {timeAgo(draftSavedAt)}
            </span>
          )}
          <button
            onClick={handleSaveDraft}
            disabled={isSavingDraft || isPublishing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-alix-emerald/50 transition-colors disabled:opacity-50"
          >
            {isSavingDraft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
            Save draft
          </button>
        </div>
      </header>

      {/* Draft restored banner */}
      {draftRestoredAt && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-alix-blue/20 bg-alix-blue/[0.05] dark:bg-alix-blue/[0.08]">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-2">
            <RotateCcw className="w-3.5 h-3.5 text-alix-blue dark:text-alix-mint" />
            Draft restored from {timeAgo(draftRestoredAt)}.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDraftRestoredAt(null)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
            >
              Keep editing
            </button>
            <button
              onClick={discardDraft}
              className="text-[11px] font-semibold text-rose-500 hover:text-rose-600 transition-colors"
            >
              Discard draft
            </button>
          </div>
        </div>
      )}

      {/* Creation modes */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-6">
        {MODES.map((entry) => {
          const Icon = entry.icon;
          const isActive = entry.id === mode;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => handleModeChange(entry.id)}
              disabled={isPublishing}
              className={`group relative text-left px-3.5 py-3 rounded-xl border transition-all duration-200 ${
                isActive
                  ? 'border-alix-blue/50 dark:border-alix-mint/40 bg-alix-blue/[0.05] dark:bg-alix-mint/[0.06] shadow-sm'
                  : 'border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface hover:border-slate-300 dark:hover:border-slate-600'
              } disabled:opacity-60`}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-alix-blue text-white dark:bg-alix-mint dark:text-alix-navy'
                      : 'bg-slate-100 dark:bg-alix-darkHover text-slate-500 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {isActive && (
                  <span className="w-4 h-4 rounded-full bg-alix-emerald text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                )}
              </div>
              <span className="block mt-2.5 text-[13px] font-bold text-slate-900 dark:text-white">
                {entry.label}
              </span>
              <span className="block mt-0.5 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                {entry.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-5 lg:gap-6 items-start">
        {/* Left: media workspace */}
        <section className="min-w-0">
          {mode === 'text' ? (
            <div className="rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface overflow-hidden">
              <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-alix-lightBorder dark:border-alix-darkBorder">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Write your update</p>
                  <p className="text-[11px] text-slate-500">Text-only posts appear in the feed with your words front and centre.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-indigo-400">
                  <Type className="w-3.5 h-3.5" /> Text
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <div
                  className="relative rounded-xl overflow-hidden p-6 sm:p-10 min-h-[300px] flex items-center justify-center"
                  style={{
                    background:
                      'radial-gradient(circle at 15% 15%, rgba(37,99,235,0.35), transparent 45%), radial-gradient(circle at 85% 85%, rgba(22,199,132,0.3), transparent 45%), linear-gradient(135deg, #101B35 0%, #162344 60%, #101B35 100%)',
                  }}
                >
                  <div className="absolute top-4 left-5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                    <Wand2 className="w-3.5 h-3.5" /> Live canvas
                  </div>
                  <textarea
                    value={caption}
                    onChange={(event) => setCaption(event.target.value)}
                    maxLength={18000}
                    placeholder="What's on your mind?"
                    className="relative w-full max-w-xl min-h-[220px] bg-transparent resize-none text-center text-xl sm:text-2xl font-semibold leading-snug text-white placeholder:text-white/35 focus:outline-none"
                  />
                  <span className="absolute bottom-4 right-5 text-[10px] font-medium text-white/45 tabular-nums">
                    {caption.length} / 18000
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <ImagePlus className="w-3.5 h-3.5" />
                    No media needed
                  </span>
                  <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                  <span>Hashtags and mentions stay clickable</span>
                </div>
              </div>
            </div>
          ) : mode === 'story' ? (
            <div className="space-y-3">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-alix-darkHover border border-alix-lightBorder dark:border-alix-darkBorder">
                <button
                  type="button"
                  onClick={() => setStoryKind('media')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    storyKind === 'media'
                      ? 'bg-white dark:bg-alix-darkSurface text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Photo / video
                </button>
                <button
                  type="button"
                  onClick={() => setStoryKind('text')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    storyKind === 'text'
                      ? 'bg-white dark:bg-alix-darkSurface text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Text story
                </button>
              </div>

              {storyKind === 'media' ? (
                <MediaWorkspace
                  mode="story"
                  media={media}
                  activeIndex={activeIndex}
                  onActiveIndexChange={setActiveIndex}
                  onAddFiles={handleAddFiles}
                  onRemove={handleRemoveMedia}
                  onMove={handleMoveMedia}
                  onReorder={handleReorder}
                  onAltTextChange={handleAltTextChange}
                  onEditImage={(item) => setEditingImage(item)}
                  onTrimVideo={openTrim}
                  disabled={isPublishing}
                />
              ) : (
                <div className="rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Text story</p>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-alix-emerald">24 hours</span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <div
                      className="relative mx-auto w-full max-w-[300px] aspect-[9/16] max-h-[480px] rounded-2xl overflow-hidden p-6 flex items-center justify-center shadow-inner transition-colors"
                      style={{ backgroundColor: storyBackground }}
                    >
                      <textarea
                        value={storyText}
                        onChange={(event) => setStoryText(event.target.value)}
                        maxLength={1000}
                        placeholder="Type your story…"
                        className="w-full bg-transparent resize-none text-center text-xl font-bold leading-snug text-white placeholder:text-white/50 focus:outline-none"
                        rows={6}
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-center gap-2">
                      {STORY_BACKGROUNDS.map((entry) => (
                        <button
                          key={entry.color}
                          type="button"
                          onClick={() => setStoryBackground(entry.color)}
                          title={entry.label}
                          className={`w-7 h-7 rounded-full transition-all ${
                            storyBackground === entry.color
                              ? 'scale-110 ring-2 ring-white dark:ring-alix-darkBorder ring-offset-2 ring-offset-white dark:ring-offset-alix-darkSurface'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: entry.color }}
                        />
                      ))}
                      <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                        <Palette className="w-3 h-3" /> Background
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <MediaWorkspace
              mode={mode}
              media={media}
              activeIndex={activeIndex}
              onActiveIndexChange={setActiveIndex}
              onAddFiles={handleAddFiles}
              onRemove={handleRemoveMedia}
              onMove={handleMoveMedia}
              onReorder={handleReorder}
              onAltTextChange={handleAltTextChange}
              onEditImage={(item) => setEditingImage(item)}
              onTrimVideo={(file) => { setShowTrimPage(true); setTrimVideoFile(file); }}
              disabled={isPublishing}
            />
          )}

          {/* Contextual guidance */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {mode === 'post' && (
              <>
                <Tip icon={Images} title="Carousel-ready" text="Add up to 10 photos or videos. Drag the filmstrip to set the order." />
                <Tip icon={Images} title="First frame wins" text="Item one is the cover people see before they swipe." />
              </>
            )}
            {mode === 'reel' && (
              <>
                <Tip icon={Clapperboard} title="Vertical works best" text="9:16 clips fill the Reels player without cropping." />
                <Tip icon={Clapperboard} title="Cover from your clip" text="We grab a frame automatically when you publish." />
              </>
            )}
            {mode === 'story' && (
              <>
                <Tip icon={Images} title="Keep it fleeting" text="Stories disappear from your profile after 24 hours." />
                <Tip icon={MessageSquare} title="Made for quick reads" text="Short captions and bold text work best in the story viewer." />
              </>
            )}
            {mode === 'text' && (
              <>
                <Tip icon={Hash} title="Let tags be found" text="Add hashtags so people can discover your update." />
                <Tip icon={Send} title="Say it cleanly" text="Short, specific updates land better than long posts." />
              </>
            )}
          </div>
        </section>

        {/* Video trim page overlay for oversized videos */}
        {showTrimPage && trimVideoFile && (
          <VideoTrimPage
            videoFile={trimVideoFile}
            onTrimmed={handleTrimPageSubmit}
            onCancel={handleTrimPageClose}
          />
        )}

        {editingImage && (
          <ImageEditor
            file={editingImage.file}
            onSave={(file) => handleImageEdited(editingImage, file)}
            onClose={() => setEditingImage(null)}
          />
        )}

        {/* Right: composer */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-alix-lightBorder dark:border-alix-darkBorder">
              <div className="flex items-center gap-2.5">
                <span className={`w-8 h-8 rounded-lg bg-slate-100 dark:bg-alix-darkHover flex items-center justify-center ${activeMode.accent}`}>
                  <activeMode.icon className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {mode === 'post' ? 'Post details' : mode === 'reel' ? 'Reel details' : mode === 'story' ? 'Story details' : 'Update details'}
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    {mode === 'post' ? 'Caption, tags and audience' : mode === 'reel' ? 'Caption and discovery' : mode === 'story' ? 'Caption and visibility' : 'Words and audience'}
                  </p>
                </div>
              </div>
              {mode === 'story' && (
                <span className="px-2 py-1 rounded-md bg-alix-emerald/10 text-[9px] font-bold uppercase tracking-wide text-alix-emerald">
                  24h
                </span>
              )}
            </div>

            <div className="p-4 space-y-5">
              {/* Caption */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="studio-caption" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {mode === 'story' ? 'Story caption' : mode === 'reel' ? 'Reel caption' : 'Caption'}
                  </label>
                  <span
                    className={`text-[10px] font-medium tabular-nums ${
                      caption.length > charLimit * 0.92 ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  >
                    {caption.length} / {charLimit}
                  </span>
                </div>
                <textarea
                  id="studio-caption"
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  maxLength={charLimit}
                  rows={4}
                  placeholder={
                    mode === 'reel'
                      ? 'Give your reel a hook…'
                      : mode === 'story'
                        ? 'Add a short caption…'
                        : 'Write a caption… use #hashtags and @mentions'
                  }
                  disabled={isPublishing}
                  className="w-full px-3 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-[13px] leading-relaxed text-slate-900 dark:text-white placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-alix-emerald/60 focus:border-transparent transition-shadow disabled:opacity-60"
                />

                {/* Hashtags */}
                <div className="mt-2 space-y-2">
                  {hashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {hashtags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-alix-blue/[0.07] dark:bg-alix-mint/[0.08] text-[10.5px] font-semibold text-alix-blue dark:text-alix-mint"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {hashtags.length < 4 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-medium text-slate-400">Suggestions</span>
                      {SUGGESTED_HASHTAGS.filter((tag) => !hashtags.includes(tag))
                        .slice(0, 3)
                        .map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => addHashtag(tag)}
                            disabled={isPublishing}
                            className="px-2 py-0.5 rounded-md border border-alix-lightBorder dark:border-alix-darkBorder text-[10.5px] font-medium text-slate-500 dark:text-slate-400 hover:border-alix-emerald/50 hover:text-alix-emerald transition-colors disabled:opacity-50"
                          >
                            {tag}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Tag people (posts only) */}
              {mode === 'post' && (
                <TagPeoplePicker selected={taggedUsers} onChange={setTaggedUsers} disabled={isPublishing} />
              )}

              {/* Location */}
              {(mode === 'post' || mode === 'text') && (
                <div>
                  <label htmlFor="studio-location" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="studio-location"
                      type="text"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      maxLength={100}
                      placeholder="Add a location"
                      disabled={isPublishing}
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-alix-emerald/60 focus:border-transparent transition-shadow disabled:opacity-60"
                    />
                  </div>
                </div>
              )}

              {/* Audience */}
              {(mode === 'post' || mode === 'text') && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Audience
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VISIBILITY_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isSelected = visibility === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setVisibility(option.value)}
                          disabled={isPublishing}
                          className={`px-2 py-2 rounded-lg border text-center transition-colors ${
                            isSelected
                              ? 'border-alix-blue/50 dark:border-alix-mint/40 bg-alix-blue/[0.06] dark:bg-alix-mint/[0.07]'
                              : 'border-alix-lightBorder dark:border-alix-darkBorder hover:border-slate-300 dark:hover:border-slate-600'
                          } disabled:opacity-60`}
                        >
                          <Icon
                            className={`w-3.5 h-3.5 mx-auto mb-1 ${
                              isSelected ? 'text-alix-blue dark:text-alix-mint' : 'text-slate-400'
                            }`}
                          />
                          <span
                            className={`block text-[10.5px] font-semibold ${
                              isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {option.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    {VISIBILITY_OPTIONS.find((option) => option.value === visibility)?.hint}
                  </p>
                </div>
              )}

              {/* Comments */}
              {(mode === 'post' || mode === 'text') && (
                <div className="flex items-center justify-between gap-3 py-1">
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-alix-darkHover text-slate-500 dark:text-slate-300 flex items-center justify-center flex-shrink-0 mt-0.5">
                      {commentsEnabled ? <MessageSquare className="w-3.5 h-3.5" /> : <MessageSquareOff className="w-3.5 h-3.5" />}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Allow comments</p>
                      <p className="text-[10px] text-slate-400 leading-snug">
                        {commentsEnabled ? 'Anyone who can see this can reply.' : 'Replies are turned off.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={commentsEnabled}
                    aria-label="Allow comments"
                    onClick={() => setCommentsEnabled((value) => !value)}
                    disabled={isPublishing}
                    className={`relative w-10 h-[22px] rounded-full transition-colors flex-shrink-0 disabled:opacity-60 ${
                      commentsEnabled ? 'bg-alix-emerald' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`absolute top-[3px] w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        commentsEnabled ? 'translate-x-[21px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>
              )}

              {mode === 'reel' && (
                <div className="rounded-lg bg-slate-50 dark:bg-alix-darkHover border border-alix-lightBorder dark:border-alix-darkBorder px-3 py-2.5">
                  <p className="text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Reels publish to the Reels feed. A cover frame is generated from your clip automatically.
                  </p>
                </div>
              )}

              {mode === 'story' && (
                <div className="rounded-lg bg-slate-50 dark:bg-alix-darkHover border border-alix-lightBorder dark:border-alix-darkBorder px-3 py-2.5">
                  <p className="text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Stories are visible for 24 hours and appear in the story tray on Home.
                  </p>
                </div>
              )}

              {/* Errors + notices */}
              {error && (
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200/70 dark:border-rose-500/20">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-500 flex-shrink-0 mt-0.5" />
                  <p className="flex-1 text-[11px] leading-relaxed text-rose-600 dark:text-rose-300">{error}</p>
                  <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-600">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {notice && !error && (
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                  <p className="flex-1 text-[11px] leading-relaxed text-emerald-700 dark:text-emerald-300">{notice}</p>
                </div>
              )}

              {/* Actions */}
              <div className="pt-1 space-y-2.5">
                {isPublishing ? (
                  <div className="rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-navy/40 p-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 text-alix-emerald animate-spin" />
                        {publishStage || 'Publishing…'}
                      </span>
                      <span className="tabular-nums">{publishProgress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-alix-blue to-alix-emerald transition-all duration-300"
                        style={{ width: `${publishProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={!canPublish}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-sm font-bold shadow-lg shadow-alix-blue/20 hover:opacity-95 active:scale-[0.99] disabled:opacity-45 disabled:shadow-none disabled:cursor-not-allowed transition-all"
                  >
                    <Send className="w-4 h-4" />
                    {publishLabel}
                  </button>
                )}

                {!canPublish && !isPublishing && (
                  <p className="text-center text-[10.5px] text-slate-400">{publishHint}</p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={isSavingDraft || isPublishing}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-alix-darkHover disabled:opacity-50 transition-colors"
                  >
                    {isSavingDraft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
                    Save draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    disabled={isPublishing}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-alix-darkHover disabled:opacity-50 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                </div>

                <p className="text-center text-[10px] text-slate-400 leading-relaxed">
                  Publishing to <span className="font-semibold">@{user?.username || 'your profile'}</span>
                  {mode === 'story' ? ' · visible for 24 hours' : ' · you can delete it later'}
                </p>
              </div>
            </div>
          </div>

          {/* Small reassurance card */}
          <div className="hidden lg:flex items-start gap-2.5 px-4 py-3 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white/60 dark:bg-alix-darkSurface/60">
            <span className="w-7 h-7 rounded-lg bg-alix-emerald/10 text-alix-emerald flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <p className="text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              Drafts stay on this device. Your uploads are private until you publish, and only you can delete your post.
            </p>
          </div>
        </aside>
      </div>

      {isPreviewOpen && (
        <CreatePreview
          mode={mode}
          user={user}
          media={media}
          caption={caption}
          location={location}
          visibility={visibility}
          commentsEnabled={commentsEnabled}
          taggedUsers={taggedUsers}
          storyKind={storyKind}
          storyText={storyText}
          storyBackground={storyBackground}
          onClose={() => setIsPreviewOpen(false)}
        />
      )}
    </div>
  );
};

const Tip: React.FC<{
  icon: React.ElementType;
  title: string;
  text: string;
}> = ({ icon: Icon, title, text }) => (
  <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface">
    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-alix-darkHover text-slate-500 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
      <Icon className="w-3.5 h-3.5" />
    </span>
    <div className="min-w-0">
      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">{title}</p>
      <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">{text}</p>
    </div>
  </div>
);
