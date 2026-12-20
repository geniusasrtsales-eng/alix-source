import React, { useState } from 'react';
import { X, Upload, Type, Sparkles, Music2 } from 'lucide-react';
import { api } from '../services/api.js';

interface StoryCreatorModalProps {
  onClose: () => void;
  onStoryCreated: () => void;
}

const BG_COLORS = [
  '#101B35', // Deep Navy
  '#16C784', // Emerald
  '#2563EB', // Electric Blue
  '#48E0B0', // Mint
  '#8B5CF6', // Purple
  '#EC4899', // Pink
];

export const StoryCreatorModal: React.FC<StoryCreatorModalProps> = ({ onClose, onStoryCreated }) => {
  const [mode, setMode] = useState<'media' | 'text'>('media');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [textContent, setTextContent] = useState('');
  const [bgColor, setBgColor] = useState(BG_COLORS[0]);
  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMediaFile(file);
    const isVideo = file.type.startsWith('video');
    setMediaType(isVideo ? 'video' : 'image');

    const reader = new FileReader();
    reader.onload = () => {
      setMediaPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async () => {
    setIsUploading(true);
    try {
      let finalMediaUrl = '';

      if (mode === 'media' && mediaFile) {
        const uploadRes = await api.uploadMedia(mediaFile);
        finalMediaUrl = uploadRes.url;
      }

      await api.createStory({
        media_url: finalMediaUrl || 'text_mode',
        media_type: mode === 'text' ? 'text' : mediaType,
        text_content: mode === 'text' ? textContent : null,
        background_color: mode === 'text' ? bgColor : null,
        caption: caption.trim() || null,
      });

      onStoryCreated();
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to publish story');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-alix-navy w-full max-w-md rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-alix-lightBorder dark:border-alix-darkBorder">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-alix-emerald" />
            <span>Create Story</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-alix-darkHover text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="flex border-b border-alix-lightBorder dark:border-alix-darkBorder">
          <button
            onClick={() => setMode('media')}
            className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
              mode === 'media'
                ? 'border-alix-emerald text-alix-emerald'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Photo / Video</span>
          </button>
          <button
            onClick={() => setMode('text')}
            className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
              mode === 'text'
                ? 'border-alix-emerald text-alix-emerald'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Type className="w-4 h-4" />
            <span>Text Story</span>
          </button>
        </div>

        {/* Story Body */}
        <div className="p-5 space-y-4">
          {mode === 'media' ? (
            <div>
              {mediaPreview ? (
                <div className="relative aspect-[9/16] max-h-80 w-full rounded-2xl overflow-hidden bg-black mx-auto">
                  {mediaType === 'video' ? (
                    <video src={mediaPreview} controls className="w-full h-full object-cover" />
                  ) : (
                    <img src={mediaPreview} alt="Preview" className="w-full h-full object-cover" />
                  )}
                  <button
                    onClick={() => {
                      setMediaFile(null);
                      setMediaPreview(null);
                    }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center aspect-[9/16] max-h-80 w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl cursor-pointer hover:border-alix-emerald transition-colors">
                  <Upload className="w-10 h-10 text-slate-400 mb-2" />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Choose photo or video
                  </span>
                  <span className="text-xs text-slate-400 mt-1">MP4, JPG, PNG up to 100MB</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              )}

              <div className="mt-3">
                <input
                  type="text"
                  placeholder="Add a caption..."
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
                />
              </div>
            </div>
          ) : (
            /* Text Story Mode */
            <div className="space-y-3">
              <div
                className="aspect-[9/16] max-h-80 w-full rounded-2xl p-6 flex items-center justify-center text-center transition-colors shadow-inner"
                style={{ backgroundColor: bgColor }}
              >
                <textarea
                  rows={4}
                  placeholder="Type your story..."
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  className="w-full bg-transparent text-white text-xl font-bold placeholder-white/60 text-center resize-none focus:outline-none"
                />
              </div>

              {/* Background Color Picker */}
              <div className="flex items-center justify-center gap-2 pt-2">
                {BG_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBgColor(c)}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      bgColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-80'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Submit Action */}
          <button
            onClick={handlePublish}
            disabled={isUploading || (mode === 'media' && !mediaFile) || (mode === 'text' && !textContent.trim())}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-semibold text-sm shadow-lg shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all"
          >
            {isUploading ? 'Publishing Story...' : 'Share to Story (24h)'}
          </button>
        </div>
      </div>
    </div>
  );
};
