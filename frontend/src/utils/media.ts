/** Media validation and client-side helpers for the Create Studio. */

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const MAX_CAROUSEL_ITEMS = 10;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

export type MediaKind = 'image' | 'video';

export function mediaKind(file: File): MediaKind | null {
  if (IMAGE_TYPES.includes(file.type) || file.type.startsWith('image/')) return 'image';
  if (VIDEO_TYPES.includes(file.type) || file.type.startsWith('video/')) return 'video';
  return null;
}

export function validateMediaFile(file: File): string | null {
  const kind = mediaKind(file);
  if (!kind) return `${file.name} is not a supported photo or video format.`;
  const limit = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > limit) {
    return `${file.name} is larger than ${formatBytes(limit)}.`;
  }
  if (file.size === 0) return `${file.name} is empty.`;
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Reads natural dimensions for an image or video file. */
export function readMediaDimensions(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const cleanup = (value: { width: number; height: number } | null) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };

    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () =>
        cleanup({ width: video.videoWidth, height: video.videoHeight });
      video.onerror = () => cleanup(null);
      video.src = url;
      return;
    }

    const image = new Image();
    image.onload = () => cleanup({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => cleanup(null);
    image.src = url;
  });
}

/**
 * Grabs a poster frame from a reel video so the published reel has a real
 * thumbnail instead of reusing the video URL.
 */
export async function generateVideoThumbnail(file: File): Promise<File | null> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not read video'));
      setTimeout(() => reject(new Error('Video metadata timed out')), 8000);
    });

    const targetTime = Math.min(Math.max(video.duration * 0.1, 0.05), 1.5);
    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error('Could not seek video'));
      video.currentTime = targetTime;
      setTimeout(() => reject(new Error('Video seek timed out')), 8000);
    });

    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1080 / Math.max(video.videoWidth || 720, 1));
    canvas.width = Math.max(2, Math.round((video.videoWidth || 720) * scale));
    canvas.height = Math.max(2, Math.round((video.videoHeight || 1280) * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.86)
    );
    if (!blob) return null;
    return new File([blob], 'reel-cover.jpg', { type: 'image/jpeg' });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
    video.load();
  }
}
