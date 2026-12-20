import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Pause, Play, Scissors, X } from 'lucide-react';

interface TrimVideoProps {
  videoFile: File;
  onTrimmed: (trimmedFile: File) => void;
  onCancel: () => void;
  maxSizeBytes?: number;
}

const formatTime = (seconds: number): string => {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
};

/**
 * Cuts the selected range by playing it once and recording the canvas-free
 * stream. No network or ffmpeg download needed; takes as long as the clip.
 */
async function recordSelection(
  file: File,
  start: number,
  end: number,
  name: string,
  onStatus: (text: string) => void,
): Promise<File> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser cannot trim video. Try Chrome or the ALIX app.');
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not read this video.'));
    });

    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      video.currentTime = start;
    });

    const capture = (video as any).captureStream || (video as any).mozCaptureStream;
    if (!capture) throw new Error('This browser cannot trim video.');
    const stream: MediaStream = capture.call(video);

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size) chunks.push(event.data);
    };

    const finished = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    });

    const length = Math.max(0.2, end - start);
    recorder.start(200);
    await video.play();

    await new Promise<void>((resolve) => {
      const tick = () => {
        const done = Math.min(length, Math.max(0, video.currentTime - start));
        onStatus(`Rendering your clip… ${Math.round((done / length) * 100)}%`);
        if (video.currentTime >= end || video.ended) {
          resolve();
          return;
        }
        requestAnimationFrame(tick);
      };
      tick();
    });

    video.pause();
    recorder.stop();
    const blob = await finished;
    if (!blob.size) throw new Error('The trimmed clip came back empty.');

    return new File([blob], name, { type: blob.type || 'video/webm' });
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
  }
}

function outputName(name: string, type: string): string {
  const base = name.replace(/\.[^.]+$/, '') || 'video';
  if (/webm/i.test(type)) return `${base}.webm`;
  return `${base}.mp4`;
}

export const VideoTrimPage: React.FC<TrimVideoProps> = ({ videoFile, onTrimmed, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [current, setCurrent] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(videoFile);
    const video = videoRef.current;
    if (!video) return;
    video.src = url;
    const onMeta = () => {
      const total = isFinite(video.duration) ? video.duration : 0;
      setDuration(total);
      setEnd(total);
    };
    video.addEventListener('loadedmetadata', onMeta);
    video.addEventListener('error', () => setError('This video could not be loaded.'));
    return () => {
      video.removeEventListener('loadedmetadata', onMeta);
      URL.revokeObjectURL(url);
    };
  }, [videoFile]);

  const stopPreview = () => {
    const video = videoRef.current;
    if (video) video.pause();
    setPreviewing(false);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTime = () => {
      setCurrent(video.currentTime);
      if (previewing && video.currentTime >= end) {
        video.pause();
        video.currentTime = start;
        setPreviewing(false);
      }
    };
    video.addEventListener('timeupdate', onTime);
    return () => video.removeEventListener('timeupdate', onTime);
  }, [previewing, end, start]);

  const preview = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = start;
    video.play().catch(() => undefined);
    setPreviewing(true);
  };

  const trim = async () => {
    if (start >= end) {
      setError('Move the start point before the end point.');
      return;
    }
    setBusy(true);
    setError(null);
    stopPreview();

    try {
      const name = outputName(videoFile.name, videoFile.type).replace(/\.(mp4|mov)$/, '.webm');
      const trimmed = await recordSelection(videoFile, start, end, name, setStatus);
      setStatus('Done');
      onTrimmed(trimmed);
    } catch (err: any) {
      setError(err?.message || 'Trimming failed. Check your connection and try again.');
      setStatus('');
    } finally {
      setBusy(false);
    }
  };

  const clipLength = Math.max(0, end - start);

  return (
    <div className="alix-trim-overlay fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="relative bg-white dark:bg-alix-darkSurface rounded-2xl overflow-hidden w-full max-w-2xl shadow-2xl my-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-alix-lightBorder dark:border-alix-darkBorder">
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-alix-emerald" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">Trim video</p>
          </div>
          <button
            type="button"
            onClick={() => { stopPreview(); onCancel(); }}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-alix-darkHover"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="relative rounded-xl overflow-hidden bg-black">
            <video
              ref={videoRef}
              className="w-full max-h-[46vh] object-contain"
              playsInline
              muted
            />
            {!duration && !error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <Loader2 className="w-6 h-6 mb-2 animate-spin text-alix-emerald" />
                <p className="text-xs">Loading video…</p>
              </div>
            )}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              <span>Start {formatTime(start)}</span>
              <span className="text-alix-emerald">Clip {formatTime(clipLength)}</span>
              <span>End {formatTime(end)}</span>
            </div>

            <div className="relative h-9 rounded-lg bg-slate-100 dark:bg-alix-darkHover overflow-hidden mb-3">
              <div
                className="absolute top-0 bottom-0 bg-alix-emerald/25 border-x-2 border-alix-emerald"
                style={{
                  left: `${(start / (duration || 1)) * 100}%`,
                  width: `${((end - start) / (duration || 1)) * 100}%`,
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
                style={{ left: `${(current / (duration || 1)) * 100}%` }}
              />
            </div>

            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Start point
            </label>
            <input
              type="range"
              min={0}
              max={Math.max(0, duration)}
              step={0.1}
              value={start}
              onChange={(e) => {
                const value = Math.min(parseFloat(e.target.value), Math.max(0, end - 0.2));
                setStart(value);
                if (videoRef.current) videoRef.current.currentTime = value;
              }}
              className="w-full accent-emerald-500"
            />

            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1 mt-3">
              End point
            </label>
            <input
              type="range"
              min={0}
              max={Math.max(0, duration)}
              step={0.1}
              value={end}
              onChange={(e) => {
                const value = Math.max(parseFloat(e.target.value), start + 0.2);
                setEnd(Math.min(value, duration));
                if (videoRef.current) videoRef.current.currentTime = Math.min(value, duration);
              }}
              className="w-full accent-emerald-500"
            />
          </div>

          {error && (
            <p className="mt-4 text-xs font-medium text-rose-500 bg-rose-50 dark:bg-rose-500/10 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {status && !error && (
            <p className="mt-4 text-xs font-medium text-alix-emerald">{status}</p>
          )}

          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => (previewing ? stopPreview() : preview())}
              disabled={busy || !duration}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40"
            >
              {previewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              Preview clip
            </button>
            <button
              type="button"
              onClick={() => { stopPreview(); onCancel(); }}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={trim}
              disabled={busy || !duration || clipLength < 0.2}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-xs font-bold shadow-lg disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {busy ? 'Trimming…' : 'Use this clip'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoTrimPage;
