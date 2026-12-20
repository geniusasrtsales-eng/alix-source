import React, { useState } from 'react';
import { X, Image as ImageIcon, MapPin, Globe, Lock, Users, Sparkles } from 'lucide-react';
import { api } from '../services/api.js';

interface CreatePostModalProps {
  onClose: () => void;
  onPostCreated: () => void;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({ onClose, onPostCreated }) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'private'>('public');
  const [isUploading, setIsUploading] = useState(false);
  const [currentPreviewIdx, setCurrentPreviewIdx] = useState(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 10);
    if (!files.length) return;

    setSelectedFiles((prev) => [...prev, ...files].slice(0, 10));

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setPreviews((prev) => [...prev, reader.result as string].slice(0, 10));
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveMedia = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
    if (currentPreviewIdx >= previews.length - 1) {
      setCurrentPreviewIdx(Math.max(0, previews.length - 2));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFiles.length) {
      alert('Please select at least one photo or video.');
      return;
    }

    setIsUploading(true);
    try {
      // Upload media items
      const uploadedMediaItems: any[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const res = await api.uploadMedia(file);
        uploadedMediaItems.push({
          media_url: res.url,
          media_type: file.type.startsWith('video') ? 'video' : 'image',
          order_index: i,
        });
      }

      await api.createPost({
        caption: caption.trim() || null,
        location: location.trim() || null,
        visibility,
        media: uploadedMediaItems,
      });

      onPostCreated();
      onClose();
    } catch (err: any) {
      alert(err.message || 'Failed to create post');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-alix-navy w-full max-w-2xl rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-alix-lightBorder dark:border-alix-darkBorder">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-alix-emerald" />
            <span>Create New Post</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-alix-darkHover text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Media Selector & Previews */}
          {previews.length > 0 ? (
            <div className="space-y-3">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black flex items-center justify-center">
                {selectedFiles[currentPreviewIdx]?.type.startsWith('video') ? (
                  <video
                    src={previews[currentPreviewIdx]}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={previews[currentPreviewIdx]}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveMedia(currentPreviewIdx)}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Multi-image thumbnails list */}
              {previews.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto py-1">
                  {previews.map((prev, idx) => (
                    <div
                      key={idx}
                      onClick={() => setCurrentPreviewIdx(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden cursor-pointer flex-shrink-0 border-2 transition-all ${
                        idx === currentPreviewIdx ? 'border-alix-emerald scale-105' : 'border-transparent opacity-60'
                      }`}
                    >
                      <img src={prev} alt="Thumb" className="w-full h-full object-cover" />
                    </div>
                  ))}
                  {previews.length < 10 && (
                    <label className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center cursor-pointer hover:border-alix-emerald flex-shrink-0">
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                      <input
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center aspect-[16/9] border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-3xl cursor-pointer hover:border-alix-emerald transition-colors p-6">
              <div className="w-16 h-16 rounded-full bg-alix-emerald/10 text-alix-emerald flex items-center justify-center mb-3">
                <ImageIcon className="w-8 h-8" />
              </div>
              <span className="font-semibold text-slate-900 dark:text-white text-base">
                Drag photos and videos here
              </span>
              <span className="text-xs text-slate-400 mt-1">Select up to 10 photos or short clips</span>
              <span className="mt-4 px-4 py-2 rounded-xl bg-alix-blue text-white text-xs font-semibold shadow hover:bg-blue-600 transition-colors">
                Select from Computer
              </span>
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}

          {/* Caption */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Caption
            </label>
            <textarea
              rows={3}
              placeholder="Write a caption... (e.g. #ElectricNature #ALIX)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
            />
          </div>

          {/* Location & Visibility Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Location
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Add location (e.g. Shibuya, Tokyo)"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Audience Visibility
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as any)}
                className="w-full px-4 py-2.5 rounded-2xl border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-alix-emerald"
              >
                <option value="public">Public (Everyone on ALIX)</option>
                <option value="followers">Followers Only</option>
                <option value="private">Private (Only Me)</option>
              </select>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isUploading || !selectedFiles.length}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white font-bold text-sm shadow-xl shadow-alix-emerald/20 hover:opacity-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Publishing Post...</span>
                </>
              ) : (
                <span>Share Post</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
