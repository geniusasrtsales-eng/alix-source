import React, { useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Send, Phone, Video, Check, ChevronLeft, Mic, Square, Clock, Trash2, X, Search,
  MoreVertical, FileAudio, Palette, Image as ImageIcon2,
  Music, Download, Eye, EyeOff, SlidersHorizontal, Lock, UserCircle,
  Building2, LogOut, Flag, HardDrive, MessageCircle,
  Camera, Play, Pause,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuthStore } from '../stores/authStore.js';
import { useCallStore } from '../stores/callStore.js';
import { useRealtime } from '../realtime/RealtimeProvider.js';
import { formatTime } from '../utils/formatTime.js';
import { generateVideoThumbnail } from '../utils/media.js';
import MediaView from '../components/MediaView.js';
import { Bell, BellOff } from 'lucide-react';
import type { Conversation, Message, ConversationMember, User } from '@alix/shared';

// ---------- Reusable components ----------
interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  loading?: boolean;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open, title, message, confirmLabel, cancelLabel = 'Cancel', onConfirm, loading = false,
}) => {
  if (!open) return null;
  return (
    <div className="confirm-overlay" onClick={onConfirm}>
      <div className="confirm-card" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="confirm-cancel" onClick={onConfirm}>{cancelLabel}</button>
          <button className="confirm-apply" onClick={onConfirm} disabled={loading}>
            {loading ? <Square className="w-4 h-4 animate-spin" /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ---------- Theme picker (live preview) ----------
const PALETTES = [
  { id: 'classic', name: 'ALIX Classic' },
  { id: 'midnight', name: 'Midnight' },
  { id: 'ocean', name: 'Ocean' },
  { id: 'emerald', name: 'Emerald' },
  { id: 'lavender', name: 'Lavender' },
  { id: 'rose', name: 'Rose' },
  { id: 'sunset', name: 'Sunset' },
  { id: 'light', name: 'Light' },
];

interface ThemePickerProps {
  themeId: string;
  palette: string;
  paletteCustom: string | null;
  isEnabled: boolean;
  themeName: string;
  onSelect: (id: string) => void;
  onToggle: () => void;
  onCustom: (name: string) => void;
  onRemoveCustom: () => void;
}

const ThemePicker: React.FC<ThemePickerProps> = ({
  themeId, palette, paletteCustom, isEnabled, themeName,
  onSelect, onToggle, onCustom, onRemoveCustom,
}) => {
  const [customName, setCustomName] = useState(themeName);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold" style={{ color: 'rgba(255,255,255,.92)' }}>Color theme</h3>
        <div className="flex items-center gap-1">
          <button
            className="text-sm"
            style={{ color: '#94a3b8', background: 'rgba(255,255,255,.08)', borderRadius: '8px', padding: '6px 10px', border: '1px solid rgba(255,255,255,.1)' }}
            onClick={() => onCustom?.(customName.trim() || 'custom')}
            title="Save this palette as custom"
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            className="text-sm"
            style={{ color: '#94a3b8', background: 'rgba(255,255,255,.08)', borderRadius: '8px', padding: '6px 10px', border: '1px solid rgba(255,255,255,.1)' }}
            onClick={onToggle}
          >
            {isEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>
      </div>
      <div className="theme-grid">
        {PALETTES.map((p) => (
          <button
            key={p.id}
            className={`theme-swatch ${themeId === p.id ? 'active' : ''}`}
            style={{
              background: `linear-gradient(135deg, var(--color-1), var(--color-2), var(--color-3))`,
            }}
            onClick={() => onSelect(p.id)}
            title={p.name}
          >
            <span className="dot" style={{ background: `linear-gradient(135deg, var(--color-1), var(--color-2), var(--color-3))` }} />
            <span className="check"><Check className="w-5 h-5" /></span>
          </button>
        ))}
      </div>
      {paletteCustom && (
        <div className="theme-credit">
          <span>Custom theme — <em>{paletteCustom}</em></span>
          <button onClick={onRemoveCustom}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
    </div>
  );
};

// ---------- Wallpaper picker ----------
interface WallpaperPickerProps {
  enabled: boolean;
  type: string;
  url: string | null;
  blur: number;
  brightness: number;
  onEnabledChange: (v: boolean) => void;
  onSetType: (t: string) => void;
  onSetUrl: (u: string | null) => void;
  onSetBlur: (v: number) => void;
  onSetBrightness: (v: number) => void;
}

const WallpaperPicker: React.FC<WallpaperPickerProps> = ({
  enabled, type, url, blur, brightness,
  onEnabledChange, onSetType, onSetUrl, onSetBlur, onSetBrightness,
}) => {
  const [localUrl, setLocalUrl] = useState<string | null>(url);
  const [localBlur, setLocalBlur] = useState(blur);
  const [localBrightness, setLocalBrightness] = useState(brightness);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const apply = () => {
    onSetType(type);
    onSetUrl(localUrl);
    onSetBlur(localBlur);
    onSetBrightness(localBrightness);
  };

  const pickImage = () => fileInputRef.current?.click();
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setLocalUrl(reader.result as string);
      apply();
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold" style={{ color: 'rgba(255,255,255,.92)' }}>Wallpaper</h3>
        <label
          className={`text-sm cursor-pointer ${enabled ? 'text-sky-300' : 'text-slate-500'}`}
          style={{ background: enabled ? 'rgba(14,165,233,.12)' : 'rgba(255,255,255,.08)', borderRadius: '8px', padding: '6px 10px', border: '1px solid rgba(255,255,255,.1)' }}
          onClick={() => onEnabledChange(!enabled)}
        >
          <Eye className="w-4 h-4" />
          {enabled ? 'On' : 'Off'}
        </label>
      </div>
      {enabled && (
        <>
          <div className="flex flex-wrap gap-2 wallpapers-actions">
            <input ref={fileInputRef} type="file" accept="image/*" capture style={{ display: 'none' }} />
            <button
              className="wallpaper-btn"
              style={{ padding: '8px 12px', borderRadius: '10px', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.15)', color: '#fff', cursor: 'pointer', fontSize: '13px', flex: 1 }}
              onClick={pickImage}
            >
              <ImageIcon2 className="w-4 h-4" /> From device
            </button>
            <button
              className="wallpaper-btn"
              style={{ padding: '8px 12px', borderRadius: '10px', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.15)', color: '#fff', cursor: 'pointer', fontSize: '13px' }}
              onClick={() => { setLocalUrl(null); apply(); }}
            >
              <Trash2 className="w-4 h-4" /> Remove
            </button>
          </div>
          {localUrl && (
            <div className="wallpaper-preview" style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,.15)' }}>
              <img src={localUrl} alt="preview" style={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }} />
              <div className="wallpaper-overlay" />
              <div className="absolute bottom-2 right-2 flex gap-2 flex-wrap">
                <button
                  className="wallpaper-btn"
                  style={{ padding: '4px 8px', borderRadius: '8px', background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', cursor: 'pointer' }}
                  onClick={() => setLocalBrightness(1.0)}
                >
                  fit
                </button>
                <button
                  className="wallpaper-btn"
                  style={{ padding: '4px 8px', borderRadius: '8px', background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', cursor: 'pointer' }}
                  onClick={() => setLocalBlur(10)}
                >
                  blur
                </button>
                <button
                  className="wallpaper-btn"
                  style={{ padding: '4px 8px', borderRadius: '8px', background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', cursor: 'pointer' }}
                  onClick={() => setLocalBrightness(1.05)}
                >
                  zoom
                </button>
                <input
                  type="range" min={0} max={20} value={localBlur}
                  onChange={(e) => setLocalBlur(Number(e.target.value))}
                  style={{ width: 80, accentColor: '#38bdf8' }}
                  aria-label="Blur"
                />
                <input
                  type="range" min={0.3} max={1.6} step={0.01} value={localBrightness}
                  onChange={(e) => setLocalBrightness(Number(e.target.value))}
                  style={{ width: 80, accentColor: '#38bdf8' }}
                  aria-label="Brightness"
                />
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2 wallpapers-actions">
            <button
              className="wallpaper-btn"
              onClick={() => { (document.querySelector('input[type=file]') as HTMLElement | null)?.click(); }}
              style={{ padding: '8px 12px', borderRadius: '10px', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.15)', color: '#fff', cursor: 'pointer', fontSize: '13px', flex: 1 }}
            >
              <Camera className="w-4 h-4" /> From camera
            </button>
            <button
              className="wallpaper-btn"
              style={{ padding: '8px 12px', borderRadius: '10px', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.15)', color: '#fff', cursor: 'pointer', fontSize: '13px', flex: 1 }}
              onClick={() => { /* pattern/gradient palettes applied via CSS tokens */ }}
            >
              <Palette className="w-4 h-4" /> Patterns
            </button>
          </div>
        </>
      )}
    </div>
  );
};

// ---------- Audio recorder (hold to record, waveform, preview) ----------
interface AudioRecorderProps {
  onSend: (blob: Blob, durationMs: number) => void;
  disabled?: boolean;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onSend }) => {
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const [preview, setPreview] = useState<Blob | null>(null);
  const [levels, setLevels] = useState<number[]>([]);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const dataRef = useRef<Blob | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Level meter for the live waveform bars.
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(buffer);
        setLevels(Array.from(buffer.slice(0, 24), (v) => v / 255));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      mediaRecRef.current = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      mediaRecRef.current.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mediaRecRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        dataRef.current = blob;
        if (blob.size > 0) setPreview(blob);
      };
      mediaRecRef.current.start();
      setRecording(true);
      setRecordMs(0);
      timerRef.current = setInterval(() => setRecordMs((m) => m + 100), 100);
    } catch (e) {
      console.error('Mic unavailable', e);
      alert('Could not access microphone. Allow microphone permission.');
    }
  };

  const teardown = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    setLevels([]);
  };

  const stop = () => {
    if (!mediaRecRef.current || !recording) return;
    mediaRecRef.current.stop();
    setRecording(false);
    teardown();
  };

  const cancel = () => {
    if (mediaRecRef.current && recording) mediaRecRef.current.stop();
    setRecording(false);
    teardown();
    setPreview(null);
    setRecordMs(0);
    mediaRecRef.current = null;
    dataRef.current = null;
    chunksRef.current = [];
  };

  // Release the mic if the component unmounts while recording.
  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    void audioCtxRef.current?.close().catch(() => {});
  }, []);

  const playPreview = () => {
    if (!preview) return;
    try {
      const url = URL.createObjectURL(preview);
      const a = new Audio(url);
      a.play();
    } catch (e) { console.error('preview play failed', e); }
  };

  useEffect(() => {
    if (!recording) return;
    const i = setInterval(() => setRecordMs((m) => m + 100), 100);
    return () => clearInterval(i);
  }, [recording]);

  const duration = recordMs / 1000;

  return (
    <div
      className="audio-trap"
      onClick={recording ? undefined : start}
      style={{ minHeight: '56px', cursor: recording ? 'default' : 'pointer' }}
    >
      {recording ? (
        <>
          <span className="ring" />
          <span className="wave" />
          <button
            className="record-btn active"
            onClick={(e) => { e.stopPropagation(); stop(); }}
            aria-label="Stop recording"
            style={{ position: 'relative', zIndex: 1 }}
          >
            <Square className="w-6 h-6" />
          </button>
          <div className="timer">{Math.floor(duration).toString().padStart(4, '0')}s</div>
          <div className="waveform">
            {(levels.length ? levels : Array.from({ length: 24 }, () => 0)).map((v, i) => (
              <span
                key={i}
                className="bar playing"
                style={{ height: `${Math.max(4, v * 18)}px` }}
              />
            ))}
          </div>
          <div className="hint">Release to send</div>
        </>
      ) : preview ? (
        <>
          <button
            className="record-btn cancelled"
            onClick={(e) => { e.stopPropagation(); playPreview(); }}
            aria-label="Play preview"
            style={{ position: 'relative', zIndex: 1 }}
          >
            <Music className="w-6 h-6" />
          </button>
          <div className="waveform">
            {[...Array(40)].map((_, i) => <span key={i} className="bar" style={{ height: '30%', animationDelay: `${i * 0.03}s` }} />)}
          </div>
          <div className="flex gap-2 mt-2">
            <button
              className="text-sm"
              style={{ color: '#94a3b8', background: 'rgba(255,255,255,.1)', borderRadius: '8px', padding: '4px 8px', border: '1px solid rgba(255,255,255,.1)' }}
              onClick={() => { cancel(); }}
            >
              Cancel
            </button>
            <button
              className="text-sm"
              style={{ color: '#94a3b8', background: 'rgba(255,255,255,.1)', borderRadius: '8px', padding: '4px 8px', border: '1px solid rgba(255,255,255,.1)' }}
              onClick={() => {
                if (!preview) return;
                onSend(preview, Math.max(1000, recordMs));
                setPreview(null);
                setRecordMs(0);
              }}
            >
              Send
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="ring" />
          <span className="wave" />
          <button
            className="record-btn"
            onClick={(e) => { e.stopPropagation(); start(); }}
            aria-label="Record voice message"
            style={{ position: 'relative', zIndex: 1 }}
          >
            <Mic className="w-6 h-6" />
          </button>
          <div className="hint">Hold to record a voice message</div>
        </>
      )}
    </div>
  );
};

// ---------- Audio player (for incoming voice) ----------
const AudioPlayer: React.FC<{ url: string; filename?: string; duration?: number }> = ({ url, filename = 'voice', duration = 0 }) => {
  const [paused, setPaused] = useState(true);
  const [time, setTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const load = () => {
    if (!audioRef.current) return;
    if (paused) {
      audioRef.current.play().catch(() => {});
      setPaused(false);
    } else {
      audioRef.current.pause();
      setPaused(true);
    }
  };

  useEffect(() => {
    if (!audioRef.current) return;
    const a = audioRef.current;
    const onLoaded = () => { if (a.duration) setTime(a.currentTime); };
    const onTime = () => setTime(a.currentTime);
    const onEnd = () => { setPaused(true); };
    a.addEventListener('loadeddata', onLoaded);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('loadeddata', onLoaded);
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnd);
    };
  }, [url]);

  return (
    <div className="audio-file">
      <div className="icon"><Music className="w-4 h-4" /></div>
      <div className="meta">
        <div className="name" title={filename}>{filename}</div>
        <div className="dur">{duration > 0 ? `${Math.floor(duration / 60)}:${(duration % 60).toFixed(0).padStart(2, '0')}` : '--:--'}</div>
      </div>
      <div className="controls">
        <span className="time">{paused ? '--:--' : `${Math.floor(time / 60)}:${(time % 60).toFixed(0).padStart(2, '0')}`}</span>
        <button aria-label="Play/pause" onClick={load}>{paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}</button>
      </div>
    </div>
  );
};

// ---------- Main ChatPage ----------
export const MessagesPage: React.FC = () => {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { startCall } = useCallStore();
  const realtime = useRealtime();

  // State
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [menuContent, setMenuContent] = useState<React.ReactNode>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [query, setQuery] = useState('');

  // Chat personalization (persisted per-conversation)
  const [themeId, setThemeId] = useState('classic');
  const [paletteCustom, setPaletteCustom] = useState<any | null>(null);
  const [wallpaperEnabled, setWallpaperEnabled] = useState(false);
  const [wallpaperType, setWallpaperType] = useState('none');
  const [wallpaperUrl, setWallpaperUrl] = useState<string | null>(null);
  const [wallpaperBlur, setWallpaperBlur] = useState(0);
  const [wallpaperBrightness, setWallpaperBrightness] = useState(1);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefsReadyRef = useRef(false);

  // Load and persist the conversation list.
  const loadConversations = useCallback(async () => {
    try {
      const data = await api.getConversations();
      setConversations(data);
    } catch (err) {
      console.error('Failed to load conversations', err);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const nearBottomRef = useRef(true);
  const typingStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSentRef = useRef(false);
  const activeConvRef = useRef<Conversation | null>(null);
  activeConvRef.current = activeConv;

  const safeConvId = conversationId ?? null;

  // Load conversation + thread + this user's appearance for the thread.
  useEffect(() => {
    if (!safeConvId) return;
    // A new conversation is about to hydrate its own appearance; don't let the
    // previous conversation's values get saved onto it in the meantime.
    prefsReadyRef.current = false;
    let cancelled = false;
    const load = async () => {
      try {
        const [conv, thread, prefs] = await Promise.all([
          api.getConversation(safeConvId),
          api.getThread(safeConvId),
          api.getThreadPreferences(safeConvId).catch(() => null),
        ]);
        if (cancelled) return;
        setActiveConv(conv);
        setMessages(thread ?? []);
        if (prefs) {
          setThemeId(prefs.theme?.id ?? 'classic');
          setPaletteCustom(
            prefs.paletteCustom && typeof prefs.paletteCustom === 'object'
              ? (prefs.paletteCustom as any)
              : null,
          );
          setWallpaperEnabled(prefs.isEnabled === 1 && Boolean(prefs.wallpaperUrl));
          setWallpaperType(prefs.wallpaperType ?? 'none');
          setWallpaperUrl(prefs.wallpaperUrl ?? null);
          setWallpaperBlur(prefs.wallpaperBlur ?? 0);
          setWallpaperBrightness(prefs.wallpaperBrightness ?? 1);
        }
      } catch (e) {
        console.error('Failed to load conversation', e);
      }
      try {
        await loadConversations();
      } catch {}
    };
    void load();
    return () => { cancelled = true; };
  }, [safeConvId]);

  // Apply theme + wallpaper to document root
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove('chat-theme--classic', 'chat-theme--midnight', 'chat-theme--ocean', 'chat-theme--emerald', 'chat-theme--lavender', 'chat-theme--rose', 'chat-theme--sunset', 'chat-theme--light');
    if (themeId === 'custom') {
      root.style.setProperty('--theme-palette', paletteCustom ?? '');
    } else {
      root.style.setProperty('--theme-palette', '');
      root.classList.add(`chat-theme--${themeId}`);
    }
    root.classList.toggle('chat-theme', true);

    if (wallpaperEnabled && wallpaperUrl) {
      root.style.setProperty('--wall-url', wallpaperUrl);
      root.style.setProperty('--wall-brightness', wallpaperBrightness.toString());
      root.classList.add('chat-theme');
    } else {
      root.style.removeProperty('--wall-url');
      root.style.removeProperty('--wall-brightness');
      root.classList.remove('chat-theme');
    }
  }, [themeId, paletteCustom, wallpaperEnabled, wallpaperUrl, wallpaperBrightness]);

  // Scroll to bottom on new messages / when conversation changes
  useEffect(() => {
    requestAnimationFrame(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }));
  }, [messages, safeConvId]);

  // Persist appearance (theme + wallpaper) for this conversation, per user.
  useEffect(() => {
    if (!safeConvId) return;
    // Skip the first pass right after loading, so hydration doesn't re-save.
    if (!prefsReadyRef.current) {
      prefsReadyRef.current = true;
      return;
    }
    if (prefsTimer.current) clearTimeout(prefsTimer.current);
    prefsTimer.current = setTimeout(() => {
      void api
        .saveThreadPreferences(safeConvId, {
          themeId,
          paletteCustom: paletteCustom ? JSON.stringify(paletteCustom) : null,
          wallpaperId: wallpaperUrl ? 'custom' : null,
          wallpaperType,
          wallpaperUrl,
          wallpaperBlur,
          wallpaperBrightness,
          isEnabled: wallpaperEnabled ? 1 : 0,
        })
        .catch((e) => console.error('Failed to save chat appearance', e));
    }, 500);
  }, [safeConvId, themeId, paletteCustom, wallpaperType, wallpaperUrl, wallpaperBlur, wallpaperBrightness, wallpaperEnabled]);

  // ---------- Realtime subscriptions ----------
  useEffect(() => {
    const conversationIdValue = activeConv?.id;
    if (!conversationIdValue) return;

    const upsert = (incoming: Message) => {
      setMessages((prev) => {
        const byId = prev.findIndex((m) => m.id === incoming.id);
        if (byId >= 0) {
          const next = [...prev];
          next[byId] = { ...next[byId], ...incoming };
          return next;
        }
        const byClient = prev.findIndex(
          (m) => m.id.startsWith('tmp_') && incoming.client_id && m.client_id === incoming.client_id,
        );
        if (byClient >= 0) {
          const next = [...prev];
          next[byClient] = { ...incoming };
          return next;
        }
        return [...prev, incoming];
      });
    };

    const unsubMessage = realtime.subscribe('message', (event) => {
      if (event.conversationId !== conversationIdValue) { scheduleRefresh(); return; }
      const incoming = event.message as Message;
      upsert({ ...incoming, status: incoming.status ?? 'sent' });
      scheduleRefresh();
      if (incoming.sender_id !== user?.id) {
        realtime.send({ type: 'message:delivered', conversationId: conversationIdValue, messageId: incoming.id });
        if (nearBottomRef.current) { if (document.visibilityState === 'visible') scheduleMarkRead(); scrollToBottom(); }
      }
    });
    const unsubEdited = realtime.subscribe('message:edited', (event) => {
      if (event.conversationId !== conversationIdValue) return;
      upsert(event.message as Message);
    });
    const unsubDeleted = realtime.subscribe('message:deleted', (event) => {
      if (event.conversationId !== conversationIdValue) return;
      setMessages((prev) => prev.filter((m) => m.id !== event.messageId));
    });
    const unsubReaction = realtime.subscribe('message:reaction', (event) => {
      if (event.conversationId !== conversationIdValue) return;
      setMessages((prev) => prev.map((m) => {
        if (m.id !== event.messageId) return m;
        const reactions = (m.reactions ?? []).filter((r) => r.user_id !== event.userId);
        if (event.reaction) {
          reactions.push({ id: `${event.messageId}:${event.userId}`, message_id: event.messageId, user_id: event.userId, reaction: event.reaction, created_at: new Date().toISOString() });
        }
        return { ...m, reactions };
      }));
    });
    const unsubDelivered = realtime.subscribe('message:delivered', (event) => {
      if (event.conversationId !== conversationIdValue) return;
      setMessages((prev) => prev.map((m) => (m.id === event.messageId && m.status !== 'read' ? { ...m, status: 'delivered' } : m)));
    });
    const unsubRead = realtime.subscribe('conversation:read', (event) => {
      if (event.conversationId !== conversationIdValue || event.userId === user?.id) return;
      setMessages((prev) => prev.map((m) => (m.sender_id === user?.id ? { ...m, status: 'read' } : m)));
    });
    const unsubCreated = realtime.subscribe('conversation:created', () => scheduleRefresh());

    return () => {
      unsubMessage(); unsubEdited(); unsubDeleted(); unsubReaction();
      unsubDelivered(); unsubRead(); unsubCreated();
    };
  }, [activeConv?.id, realtime, user?.id]);

  // ---------- Helpers ----------
  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => void loadConversations(), 450);
  }, []);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }));
  }, []);

  const markRead = useCallback(() => {
    const conversation = activeConvRef.current;
    if (!conversation || !user) return;
    if (document.visibilityState !== 'visible') return;
    realtime.send({ type: 'conversation:read', conversationId: conversation.id });
    realtime.clearConversationUnread(conversation.id);
    void api.markConversationRead(conversation.id).then(() => {
      setMessages((prev) => prev.map((m) => (m.sender_id === user.id && (m.status === 'sent' || m.status === 'delivered') ? { ...m, status: 'read' } : m)));
    }).catch(() => {});
  }, [realtime, user]);

  const scheduleMarkRead = useCallback(() => {
    if (readTimerRef.current) clearTimeout(readTimerRef.current);
    readTimerRef.current = setTimeout(markRead, 350);
  }, [markRead]);

  const getRecipient = (conv: Conversation | null): User | null => {
    if (!conv) return null;
    // ConversationMember uses `user_id` (same as ConversationMember type).
    const me = user?.id;
    const members = conv.members ?? [];
    const other = members.find((m) => m.id !== me) ?? null;
    return other ?? (conv.members?.[0] as User) ?? null;
  };
  const other = getRecipient(activeConv);
  const isOwnProfile = other?.id === user?.id;

  const filteredConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const peer = getRecipient(conv) as any;
      const label = conv.is_group ? conv.title || '' : `${peer?.username ?? ''} ${peer?.full_name ?? ''}`;
      return label.toLowerCase().includes(q);
    });
  }, [conversations, query, user?.id]);

  const activeTypers = useMemo(() => {
    if (!activeConv?.id) return [];
    const typing = realtime.typing[activeConv.id] ?? {};
    return Object.keys(typing)
      .filter((uid) => uid !== user?.id)
      .map((uid) => {
        const members = (activeConv.members ?? []) as { id: string; username: string }[];
        const member = members.find((m) => m.id === uid);
        return member?.username ?? 'Someone';
      });
  }, [activeConv?.id, activeConv?.members, realtime.typing, user?.id]);

  // ---------- Send / editing ----------
  const sendPayload = async (payload: Record<string, any>) => {
    if (!user || !activeConv) return;
    try {
      const saved = await api.sendMessage(activeConv.id, payload);
      setMessages((prev) => [...prev, { ...saved, status: saved.status ?? 'sent' }]);
      scrollToBottom();
    } catch (e) {
      console.error('Message failed', e);
    }
  };

  // Upload a photo/video attachment, generating a poster frame for videos so the
  // bubble shows a real preview instead of an empty rectangle.
  const sendMediaFile = async (file: File) => {
    if (!user || !activeConv) return;
    const isVideo = file.type.startsWith('video/');
    try {
      const upload = await api.uploadMedia(file);
      let posterUrl: string | null = null;
      if (isVideo) {
        try {
          const poster = await generateVideoThumbnail(file);
          if (poster) {
            const posterUpload = await api.uploadMedia(poster);
            posterUrl = posterUpload.url;
          }
        } catch {
          // poster is best-effort; the bubble falls back to the video element
        }
      }
      await sendPayload({
        content: '',
        content_type: isVideo ? 'video' : 'image',
        media_url: upload.url,
        media_thumbnail_url: posterUrl,
      });
    } catch (e) {
      console.error('Media upload failed', e);
    }
  };

  // Upload an audio/voice file to R2 through the media endpoint, then send it.
  const sendAudioFile = async (file: File) => {
    if (!user || !activeConv) return;
    try {
      const upload = await api.uploadMedia(file);
      await sendPayload({
        content: '',
        content_type: 'audio',
        media_url: upload.url,
        media_mime_type: file.type,
        media_size_bytes: file.size,
      } as any);
      setAudioFile(null);
    } catch (e) {
      console.error('Audio upload failed', e);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = inputMessage.trim();
    if (!activeConv) return;
    if (!content && !audioFile) return;
    setInputMessage('');
    if (content) await sendPayload({ content, content_type: 'text' });
    if (audioFile) await sendAudioFile(audioFile);
  };

  // ---------- Menu ----------
  const openConfirm = (title: string, message: string, onConfirm: () => void) => {
    setShowConfirm({ open: true, title, message, onConfirm });
  };
  const [showConfirm, setShowConfirm] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const confirmClear = () => {
    openConfirm('Clear chat', 'Delete all messages in this conversation? This cannot be undone.', async () => {
      setShowConfirm({ open: false, title: '', message: '', onConfirm: () => {} });
      try { await api.clearConversation(activeConv!.id); } catch (e) { console.error('clear failed', e); }
      setShowConfirm({ open: false, title: '', message: '', onConfirm: () => {} });
    });
  };
  const confirmBlock = () => {
    openConfirm('Block ' + (other?.username ?? 'this person'), 'Block this person so they can no longer contact you.', async () => {
      setShowConfirm({ open: false, title: '', message: '', onConfirm: () => {} });
      try { if (!isOwnProfile) await api.blockUser(other!.id); } catch (e) { console.error('block failed', e); }
      setShowConfirm({ open: false, title: '', message: '', onConfirm: () => {} });
    });
  };
  const confirmReport = () => {
    openConfirm('Report ' + (other?.username ?? 'this account'), 'Tell us why you are reporting this conversation.', async () => {
      setShowConfirm({ open: false, title: '', message: '', onConfirm: () => {} });
      try { await api.submitReport({ target_id: activeConv!.id, reason: 'inappropriate_content' }); } catch (e) { console.error('report failed', e); }
      setShowConfirm({ open: false, title: '', message: '', onConfirm: () => {} });
    });
  };

  const renderMenu = () => (
    <div className="space-y-2 px-2">
      <div className="menu-section">
        <h3>Contact</h3>
        <button className="menu-item"><Phone className="w-5 h-5" /> Voice call</button>
        <button className="menu-item"><Video className="w-5 h-5" /> Video call</button>
        <div className="menu-divider" />
        <button className="menu-item"><Bell className="w-5 h-5" /> Mute notifications</button>
        <button className="menu-item"><BellOff className="w-5 h-5" /> End secret chat</button>
        <div className="menu-divider" />
        <button className="menu-item"><UserCircle className="w-5 h-5" /> View profile</button>
      </div>
      <div className="menu-section">
        <h3>Chat customization</h3>
        <ThemePicker
          themeId={themeId}
          palette={typeof paletteCustom === 'string' ? paletteCustom : '{}'}
          paletteCustom={paletteCustom ?? null}
          isEnabled={wallpaperEnabled}
          themeName={isOwnProfile ? 'Your theme' : other?.username ?? 'Theme'}
          onSelect={setThemeId}
          onToggle={() => setWallpaperEnabled((v) => !v)}
          onCustom={setPaletteCustom}
          onRemoveCustom={() => setPaletteCustom(null)}
        />
        <WallpaperPicker
          enabled={wallpaperEnabled}
          type={wallpaperType}
          url={wallpaperUrl}
          blur={wallpaperBlur}
          brightness={wallpaperBrightness}
          onEnabledChange={(v) => { setWallpaperEnabled(v); }}
          onSetType={setWallpaperType}
          onSetUrl={setWallpaperUrl}
          onSetBlur={setWallpaperBlur}
          onSetBrightness={setWallpaperBrightness}
        />
        <div className="menu-item"><SlidersHorizontal className="w-5 h-5" /> Wallpaper blur & zoom</div>
      </div>
      <div className="menu-section">
        <h3>Conversation</h3>
        <button className="menu-item"><Clock className="w-5 h-5" /> Mark as unread</button>
        <button className="menu-item" onClick={confirmClear}><Trash2 className="w-5 h-5" /> Clear chat</button>
        <div className="menu-divider" />
        <button className="menu-item"><Download className="w-5 h-5" /> Export chat</button>
      </div>
      {!isOwnProfile && other && (
        <div className="menu-section">
          <h3>Privacy & security</h3>
          <button className="menu-item" onClick={confirmBlock}><Lock className="w-5 h-5" /> Block</button>
          <button className="menu-item" onClick={confirmReport}><Flag className="w-5 h-5" /> Report</button>
          <div className="menu-item disabled"><Building2 className="w-5 h-5" /> Add to close friends</div>
        </div>
      )}
      <div className="menu-section">
        <h3>More</h3>
        <button className="menu-item"><HardDrive className="w-5 h-5" /> Save to library</button>
        <div className="menu-divider" />
        <button className="menu-item" onClick={() => { setShowMenu(false); navigate('/messages'); }}><LogOut className="w-5 h-5" /> Back to conversations</button>
      </div>
    </div>
  );

  // ---------- Render ----------
  return (
    <>
      <div
        className={`chat-page flex flex-col bg-slate-50 dark:bg-alix-navy ${
          safeConvId ? 'h-[100dvh] overflow-hidden' : 'h-[calc(100dvh-8rem)] md:h-[100dvh]'
        }`}
      >
        {safeConvId ? (
          <>
            {/* Fixed header */}
            <header className="chat-header flex items-center gap-3 px-4 py-3 glass-surface" style={{ borderBottom: '1px solid rgba(255,255,255,.12)' }}>
              <button
                className="p-2 rounded-full text-slate-400"
                style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.1)' }}
                onClick={() => { setShowMenu(false); navigate('/messages'); }}
                aria-label="Back to conversations"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              {other && (
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="message__avatar" style={{ background: `var(--color-1)`, flexShrink: 0 }}>
                    {other.username?.charAt(0)?.toUpperCase() ?? '?'}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm" style={{ color: '#fff' }}>{other.username}</div>
                    <div className="text-xs" style={{ color: '#94a3b8' }}>{isOwnProfile ? 'Your profile' : other.is_verified ? 'Verified' : ''}</div>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-1">
                {other && !isOwnProfile && (
                  <button
                    className="p-2 rounded-full text-slate-400"
                    style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.1)' }}
                    onClick={() => { if (other) startCall(other, 'voice'); }}
                    aria-label="Start voice call"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                )}
                <button
                  className="p-2 rounded-full text-slate-400"
                  style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.1)' }}
                  onClick={() => setShowMenu(true)}
                  aria-label="More options"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Wallpaper layer (behind messages) */}
            {wallpaperEnabled && wallpaperUrl && (
              <div
                className="wallpaper"
                style={{ backgroundImage: `url(${wallpaperUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundBlendMode: 'multiply' }}
              />
            )}
            {wallpaperEnabled && wallpaperUrl && <div className="wallpaper-overlay" />}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 pb-28 pt-4 gap-4 relative">
              {messages.map((msg) => {
                const isMine = msg.sender_id === user?.id;
                const reply = msg.reply_to_message_id
                  ? messages.find((m) => m.id === msg.reply_to_message_id)
                  : null;
                return (
                  <div key={msg.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
                    <div className="message__avatar" style={{ background: isMine ? 'rgba(37,99,235,.2)' : `var(--color-1)` }}>
                      {msg.sender?.username?.charAt(0)?.toUpperCase() ?? '?'}
                    </div>
                    <div className={`message message--${isMine ? 'my' : 'other'}`}>
                      {reply && (
                        <div className={`mb-1 px-2.5 py-1.5 rounded-lg text-[11px] border-l-2 ${isMine ? 'bg-white/10 text-white/80 border-white/40' : 'bg-slate-100 dark:bg-alix-darkHover text-slate-500 border-alix-emerald'}`}>
                          <span className="font-semibold block">{reply.sender?.username ?? 'Reply'}</span>
                          <span className="line-clamp-1">{reply.content || 'Original message'}</span>
                        </div>
                      )}
                      {msg.media_url && (
                        <div className="mb-1 rounded-xl overflow-hidden" style={{ maxHeight: 240 }}>
                          {msg.content_type === 'audio' ? (
                            <AudioPlayer url={msg.media_url} filename={'voice'} duration={msg.media_duration_ms ? Number(msg.media_duration_ms) / 1000 : 0} />
                          ) : (
                            <MediaView
                              src={msg.media_url}
                              type={msg.content_type}
                              poster={msg.media_thumbnail_url}
                              alt="Shared media"
                              className="max-h-60"
                            />
                          )}
                        </div>
                      )}
                      {msg.content && <p className="leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>}
                      <div className="message__time">{formatTime(msg.created_at)}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div
              ref={composerRef}
              className="fixed bottom-0 left-0 right-0 glass-surface px-4 pb-6 pt-2"
              style={{ borderTop: '1px solid rgba(255,255,255,.12)', paddingBottom: 'calc(42px + env(safe-area-inset-bottom))' }}
            >
              <form
                className="flex items-end gap-3 max-w-4xl mx-auto"
                onSubmit={handleSend}
              >
                <div className="flex-1 relative">
                  <textarea
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Type a message"
                    rows={1}
                    style={{
                      width: '100%', background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.18)',
                      color: '#fff', borderRadius: '14px', padding: '12px 14px', fontSize: '15px', resize: 'none',
                      outline: 'none', minHeight: '44px', maxHeight: '120px',
                    }}
                    onInput={(e) => { (e.target as HTMLTextAreaElement).style.height = 'auto'; (e.target as HTMLTextAreaElement).style.height = (e.target as HTMLTextAreaElement).scrollHeight + 'px'; }}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="p-2 rounded-full text-slate-400"
                    style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.15)' }}
                    onClick={() => mediaInputRef.current?.click()}
                    aria-label="Share photo or video"
                  >
                    <ImageIcon2 className="w-5 h-5" />
                  </button>
                  <input ref={mediaInputRef} type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    void sendMediaFile(f);
                    e.target.value = '';
                  }} />
                  <button
                    type="button"
                    className="p-2 rounded-full text-slate-400"
                    style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.15)' }}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Share audio file"
                  >
                    <FileAudio className="w-5 h-5" />
                  </button>
                  <input ref={fileInputRef} type="file" accept="audio/*" style={{ display: 'none' }} onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setAudioFile(f);
                    e.target.value = '';
                  }} />
                  <AudioRecorder
                    onSend={(blob, durationMs) => {
                      const ext = blob.type.includes('webm') ? 'webm' : blob.type.includes('mp4') ? 'm4a' : 'webm';
                      void sendAudioFile(new File([blob], `voice-${Date.now()}.${ext}`, { type: blob.type || 'audio/webm' }));
                    }}
                    disabled={!activeConv}
                  />
                  {audioFile && (
                    <button
                      type="button"
                      className="p-2 rounded-full text-sky-300"
                      style={{ background: 'rgba(14,165,233,.15)', border: '1px solid rgba(14,165,233,.3)' }}
                      onClick={() => setAudioFile(null)}
                      title={`${audioFile.name} — tap to remove`}
                    >
                      <Music className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="p-2 rounded-full bg-sky-500 text-white"
                    style={{ boxShadow: '0 2px 8px rgba(37,99,235,.4)' }}
                    aria-label="Send message"
                    disabled={!inputMessage.trim() && !audioFile}
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex flex-col h-full">
            <header className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,.12)' }}>
              <h2 className="font-bold text-lg text-white">Messages</h2>
              <span className="text-[11px] font-semibold px-2 py-1 rounded-full" style={{ background: 'rgba(22,199,132,.12)', color: '#16C784' }}>
                {realtime.status === 'connected' ? 'Live' : realtime.status}
              </span>
            </header>
            <div className="p-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search conversations…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none"
                  style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.12)' }}
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {filteredConversations.map((conv) => {
                const peer = getRecipient(conv);
                const label = conv.is_group ? conv.title || 'Group' : (peer as any)?.username || 'Conversation';
                const online = peer ? realtime.presence[peer.id]?.online : false;
                const unread = conv.unread_count ?? 0;
                return (
                  <button
                    key={conv.id}
                    onClick={() => navigate(`/messages/${conv.id}`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors"
                  >
                    <div className="relative shrink-0">
                      <div className="message__avatar" style={{ background: 'var(--color-1)', width: 44, height: 44, fontSize: 17 }}>
                        {label.charAt(0).toUpperCase()}
                      </div>
                      <span
                        className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2"
                        style={{ background: online ? '#16C784' : '#64748b', boxShadow: '0 0 0 2px #0f172a' }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-white truncate">{label}</span>
                        <span className="text-[11px] text-slate-400 shrink-0">{formatTime(conv.updated_at)}</span>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {conv.last_message?.content || (conv.last_message?.content_type === 'audio' ? '🎤 Voice message' : 'No messages yet')}
                      </p>
                    </div>
                    {unread > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-sky-500 text-white font-bold text-[10px] flex items-center justify-center">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </button>
                );
              })}
              {filteredConversations.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  <p>No conversations yet.</p>
                  <p className="mt-1">Start a private conversation from someone's profile.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showMenu && (
        <div className="overlay-menu" onClick={() => setShowMenu(false)}>
          <div className="menu-sheet" onClick={(e) => e.stopPropagation()}>
            {renderMenu()}
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={showConfirm.open}
        title={showConfirm.title}
        message={showConfirm.message}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={showConfirm.onConfirm}
        loading={false}
      />
    </>
  );
};

export default MessagesPage;
