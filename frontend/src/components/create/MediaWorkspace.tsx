import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  ImagePlus,
  Film,
  GripVertical,
  Layers,
  Plus,
  Trash2,
  UploadCloud,
  Video,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Pencil,
  Scissors,
} from 'lucide-react';
import type { StudioMedia } from './types.js';
import { formatBytes, MAX_CAROUSEL_ITEMS } from '../../utils/media.js';

interface MediaWorkspaceProps {
  mode: 'post' | 'reel' | 'story';
  media: StudioMedia[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onAddFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onReorder: (from: number, to: number) => void;
  onAltTextChange: (id: string, value: string) => void;
  onEditImage?: (item: StudioMedia) => void;
  onTrimVideo?: (file: File) => void;
  disabled?: boolean;
}

const ACCEPTED = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime';

export const MediaWorkspace: React.FC<MediaWorkspaceProps> = ({
  mode,
  media,
  activeIndex,
  onActiveIndexChange,
  onAddFiles,
  onRemove,
  onMove,
  onReorder,
  onAltTextChange,
  onEditImage,
  onTrimVideo,
  disabled,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const active = media[activeIndex] ?? media[0];
  const isVertical = mode === 'reel' || mode === 'story';
  const maxItems = mode === 'post' ? MAX_CAROUSEL_ITEMS : 1;
  const canAddMore = media.length < maxItems;

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length) onAddFiles(files);
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files || []);
    if (files.length) onAddFiles(files);
  };

  const acceptLabel =
    mode === 'reel'
      ? 'Video only · MP4, WebM or MOV'
      : mode === 'story'
        ? 'Photo or video · 9:16 looks best'
        : 'Photos and videos · mix up to 10 for a carousel';

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        multiple={mode === 'post'}
        onChange={handleInput}
        className="hidden"
      />

      {media.length === 0 ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
            isDragging
              ? 'border-alix-emerald bg-alix-emerald/[0.07] scale-[1.005]'
              : 'border-slate-300 dark:border-alix-darkBorder bg-gradient-to-b from-slate-50/80 to-white dark:from-alix-darkSurface dark:to-alix-navy/40'
          } ${isVertical ? 'min-h-[460px]' : 'min-h-[420px]'} flex flex-col items-center justify-center p-6 sm:p-10 text-center`}
        >
          {/* Restrained illustrated backdrop */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 -right-16 w-64 h-64 rounded-full bg-alix-blue/[0.07] blur-2xl" />
            <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-alix-emerald/[0.08] blur-2xl" />
          </div>

          <div className="relative mb-6">
            <div className="absolute -left-10 top-3 w-16 h-20 rounded-xl bg-white dark:bg-alix-darkHover border border-slate-200 dark:border-alix-darkBorder rotate-[-10deg] shadow-sm flex items-center justify-center">
              <Film className="w-6 h-6 text-alix-blue/70" />
            </div>
            <div className="absolute -right-10 top-1 w-16 h-20 rounded-xl bg-white dark:bg-alix-darkHover border border-slate-200 dark:border-alix-darkBorder rotate-[9deg] shadow-sm flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-alix-emerald/80" />
            </div>
            <div
              className={`relative w-24 h-24 rounded-2xl flex items-center justify-center shadow-lg shadow-slate-900/5 ${
                isDragging
                  ? 'bg-alix-emerald text-alix-navy'
                  : 'bg-gradient-to-br from-alix-blue to-alix-emerald text-white'
              } transition-colors`}
            >
              <UploadCloud className="w-10 h-10" />
            </div>
          </div>

          <div className="relative space-y-2 max-w-md">
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {isDragging ? 'Drop your media here' : mode === 'reel' ? 'Start with a video' : 'Drop photos or videos here'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {mode === 'reel'
                ? 'Add a vertical video up to 100 MB. We use a frame from your clip as the reel cover.'
                : mode === 'story'
                  ? 'Add one photo or video for your 24-hour story, or switch to a text story.'
                  : 'Drag files from your device, or browse to choose them. Your first photo becomes the cover.'}
            </p>
          </div>

          <div className="relative mt-6 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={openPicker}
              disabled={disabled}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-sm font-semibold shadow-lg shadow-alix-blue/20 hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4" />
              Browse device
            </button>
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500">or drag and drop</span>
          </div>

          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" /> JPG, PNG, WebP, GIF
            </span>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
            <span className="inline-flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5" /> MP4, WebM, MOV
            </span>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
            <span>{mode === 'post' ? 'Up to 10 items' : '1 item'}</span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface overflow-hidden">
          {/* Workspace header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-alix-lightBorder dark:border-alix-darkBorder">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-alix-blue/10 text-alix-blue dark:text-alix-mint flex items-center justify-center flex-shrink-0">
                {mode === 'post' && media.length > 1 ? <Layers className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {mode === 'post' && media.length > 1
                    ? `Carousel · ${media.length} items`
                    : media[0]?.kind === 'video'
                      ? 'Video selected'
                      : 'Photo selected'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{acceptLabel}</p>
              </div>
            </div>
            {canAddMore && (
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-alix-blue dark:text-alix-mint bg-alix-blue/[0.07] dark:bg-alix-mint/[0.08] hover:bg-alix-blue/[0.12] dark:hover:bg-alix-mint/[0.14] transition-colors disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" /> Add media
              </button>
            )}
          </div>

          {/* Main preview */}
          <div className="p-4 sm:p-5">
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              className={`relative mx-auto overflow-hidden rounded-xl bg-slate-950 ${
                isVertical ? 'aspect-[9/16] max-h-[500px] w-full max-w-[290px]' : 'aspect-[4/3] max-h-[430px] w-full'
              }`}
            >
              {active &&
                (active.kind === 'video' ? (
                  <video
                    key={active.id}
                    src={active.preview}
                    controls
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    key={active.id}
                    src={active.preview}
                    alt={active.altText || 'Selected media preview'}
                    className="w-full h-full object-contain"
                  />
                ))}

              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="px-2 py-1 rounded-md bg-black/55 backdrop-blur text-[10px] font-bold uppercase tracking-wide text-white">
                  {active?.kind === 'video' ? 'Video' : 'Photo'}
                </span>
                {media.length > 1 && (
                  <span className="px-2 py-1 rounded-md bg-black/55 backdrop-blur text-[10px] font-bold text-white">
                    {activeIndex + 1} / {media.length}
                  </span>
                )}
                {activeIndex === 0 && mode === 'post' && media.length > 1 && (
                  <span className="px-2 py-1 rounded-md bg-alix-emerald/90 text-[10px] font-bold text-alix-navy">
                    Cover
                  </span>
                )}
              </div>

              {active?.status === 'uploading' && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-10">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin" /> Uploading
                    </span>
                    <span>{active.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-alix-emerald transition-all duration-300"
                      style={{ width: `${active.progress}%` }}
                    />
                  </div>
                </div>
              )}
              {active?.status === 'done' && (
                <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/90 text-[10px] font-bold text-white">
                  <CheckCircle2 className="w-3 h-3" /> Uploaded
                </div>
              )}
              {active?.status === 'error' && (
                <div className="absolute bottom-3 left-3 right-3 inline-flex items-start gap-1.5 px-2.5 py-2 rounded-lg bg-rose-500/95 text-[11px] font-medium text-white">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-px" />
                  <span className="line-clamp-2">{active.error || 'Upload failed'}</span>
                </div>
              )}

              {media.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onActiveIndexChange((activeIndex - 1 + media.length) % media.length)}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur text-white flex items-center justify-center transition-colors"
                    aria-label="Previous media"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onActiveIndexChange((activeIndex + 1) % media.length)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur text-white flex items-center justify-center transition-colors"
                    aria-label="Next media"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Selected item toolbar */}
            {active && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[260px]">
                    {active.file.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatBytes(active.file.size)}
                    {active.width && active.height ? ` · ${active.width} × ${active.height}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {active.kind === 'image' && onEditImage && (
                    <button
                      type="button"
                      onClick={() => onEditImage(active)}
                      disabled={disabled}
                      className="p-2 rounded-lg text-alix-blue hover:bg-alix-blue/10 disabled:opacity-30 transition-colors"
                      title="Edit image"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  {active.kind === 'video' && onTrimVideo && (
                    <button
                      type="button"
                      onClick={() => onTrimVideo(active.file)}
                      disabled={disabled}
                      className="p-2 rounded-lg text-alix-emerald hover:bg-alix-emerald/10 disabled:opacity-30 transition-colors"
                      title="Trim video"
                    >
                      <Scissors className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onMove(active.id, -1)}
                    disabled={disabled || activeIndex === 0}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-alix-darkHover disabled:opacity-30 transition-colors"
                    title="Move earlier"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMove(active.id, 1)}
                    disabled={disabled || activeIndex === media.length - 1}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-alix-darkHover disabled:opacity-30 transition-colors"
                    title="Move later"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(active.id)}
                    disabled={disabled}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 disabled:opacity-30 transition-colors"
                    title="Remove media"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Thumbnail rail */}
            {media.length > 1 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Order
                  </span>
                  <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                    <GripVertical className="w-3 h-3" /> Drag to reorder
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {media.map((item, index) => (
                    <div
                      key={item.id}
                      draggable={!disabled}
                      onDragStart={() => setDraggedIndex(index)}
                      onDragEnd={() => setDraggedIndex(null)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        if (draggedIndex !== null && draggedIndex !== index) {
                          onReorder(draggedIndex, index);
                        }
                        setDraggedIndex(null);
                      }}
                      onClick={() => onActiveIndexChange(index)}
                      className={`group relative flex-shrink-0 w-[68px] h-[68px] rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${
                        index === activeIndex
                          ? 'border-alix-emerald ring-2 ring-alix-emerald/20'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      } ${draggedIndex === index ? 'opacity-40' : ''}`}
                    >
                      {item.kind === 'video' ? (
                        <video src={item.preview} className="w-full h-full object-cover" muted />
                      ) : (
                        <img src={item.preview} alt="" className="w-full h-full object-cover" />
                      )}
                      <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-black/65 text-[9px] font-bold text-white flex items-center justify-center">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onRemove(item.id);
                        }}
                        disabled={disabled}
                        className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/65 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                        aria-label={`Remove item ${index + 1}`}
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                  {canAddMore && (
                    <button
                      type="button"
                      onClick={openPicker}
                      disabled={disabled}
                      className="flex-shrink-0 w-[68px] h-[68px] rounded-xl border-2 border-dashed border-slate-300 dark:border-alix-darkBorder text-slate-400 hover:border-alix-emerald hover:text-alix-emerald transition-colors flex flex-col items-center justify-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-[9px] font-semibold">Add</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Alt text */}
      {media.length > 0 && (
        <details className="group rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface">
          <summary className="flex items-center justify-between gap-2 px-4 py-3 cursor-pointer list-none text-sm font-semibold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-slate-400" />
              Alt text
              <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Accessibility</span>
            </span>
            <span className="text-[11px] font-medium text-slate-400 group-open:hidden">Add descriptions</span>
          </summary>
          <div className="px-4 pb-4 space-y-3 border-t border-alix-lightBorder dark:border-alix-darkBorder pt-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Describe what is happening in each item for people using screen readers.
            </p>
            {media.map((item, index) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-alix-darkHover flex-shrink-0">
                  {item.kind === 'video' ? (
                    <video src={item.preview} className="w-full h-full object-cover" muted />
                  ) : (
                    <img src={item.preview} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <input
                  type="text"
                  value={item.altText}
                  onChange={(event) => onAltTextChange(item.id, event.target.value)}
                  placeholder={`Describe item ${index + 1}`}
                  maxLength={1000}
                  disabled={disabled}
                  className="flex-1 px-3 py-2 rounded-lg border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-alix-emerald/60 focus:border-transparent transition-shadow disabled:opacity-60"
                />
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};
