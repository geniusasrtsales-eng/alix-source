import React, { useEffect, useRef, useState } from 'react';
import { X, Check, RotateCcw, RotateCw, FlipHorizontal, FlipVertical, Sun, Contrast, Droplets, Sliders, Download, Loader2 } from 'lucide-react';

interface ImageEditorProps {
  file: File;
  onSave: (file: File) => void;
  onClose: () => void;
}

const FILTERS = [
  { id: 'none', label: 'None', css: '' },
  { id: 'grayscale', label: 'B&W', css: 'grayscale(1)' },
  { id: 'sepia', label: 'Sepia', css: 'sepia(1)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.4) contrast(1.1) brightness(0.95)' },
  { id: 'cool', label: 'Cool', css: 'hue-rotate(180deg) saturate(1.2)' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.3) saturate(1.3) brightness(1.05)' },
];

const ASPECTS = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
];

export const ImageEditor: React.FC<ImageEditorProps> = ({ file, onSave, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [blur, setBlur] = useState(0);
  const [filter, setFilter] = useState('none');
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspect, setAspect] = useState('free');
  const [quality, setQuality] = useState(92);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setImg(image);
    image.onerror = () => setError('Could not load image');
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const render = () => {
    if (!img || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const filterObj = FILTERS.find((f) => f.id === filter);
    const cssFilter = [
      filterObj?.css || '',
      `brightness(${brightness}%)`,
      `contrast(${contrast}%)`,
      `saturate(${saturation}%)`,
      blur > 0 ? `blur(${blur}px)` : '',
    ]
      .filter(Boolean)
      .join(' ');

    // Determine output dimensions after rotation
    const rot = ((rotation % 360) + 360) % 360;
    const swap = rot === 90 || rot === 270;
    let w = swap ? img.naturalHeight : img.naturalWidth;
    let h = swap ? img.naturalWidth : img.naturalHeight;

    // Aspect crop (center crop) if not free
    const ar = ASPECTS.find((a) => a.id === aspect)?.ratio;
    if (ar) {
      if (w / h > ar) {
        w = Math.round(h * ar);
      } else {
        h = Math.round(w / ar);
      }
    }

    canvas.width = Math.max(2, w);
    canvas.height = Math.max(2, h);

    ctx.save();
    ctx.filter = cssFilter;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    // Source crop region for aspect
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ar) {
      const srcRatio = img.naturalWidth / img.naturalHeight;
      if (srcRatio > ar) {
        sw = Math.round(img.naturalHeight * ar);
        sx = Math.round((img.naturalWidth - sw) / 2);
      } else {
        sh = Math.round(img.naturalWidth / ar);
        sy = Math.round((img.naturalHeight - sh) / 2);
      }
    }

    // Draw with rotation handling: draw source into rotated space
    ctx.drawImage(img, sx, sy, sw, sh, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    ctx.restore();
  };

  useEffect(() => {
    render();
  }, [img, brightness, contrast, saturation, blur, filter, rotation, flipH, flipV, aspect]);

  const handleSave = async () => {
    if (!canvasRef.current) return;
    setIsSaving(true);
    setError(null);
    try {
      const canvas = canvasRef.current;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', quality / 100)
      );
      if (!blob) throw new Error('Could not export image');
      const ext = file.name.split('.').pop() || 'jpg';
      const base = file.name.replace(/\.[^.]+$/, '');
      const newFile = new File([blob], `${base}-edited.jpg`, { type: 'image/jpeg' });
      onSave(newFile);
    } catch (err: any) {
      setError(err?.message || 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const reset = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setBlur(0);
    setFilter('none');
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspect('free');
    setQuality(92);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-alix-navy w-full max-w-4xl rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-alix-lightBorder dark:border-alix-darkBorder">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-alix-emerald" /> Edit image
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-alix-darkHover text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
          <div className="flex items-center justify-center bg-slate-100 dark:bg-alix-darkHover rounded-2xl p-4 min-h-[300px]">
            {error ? (
              <p className="text-rose-500 text-sm">{error}</p>
            ) : (
              <canvas ref={canvasRef} className="max-w-full max-h-[420px] rounded-lg shadow" />
            )}
          </div>

          <div className="space-y-5">
            {/* Preset filters */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Filters</p>
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      filter === f.id
                        ? 'border-alix-emerald bg-alix-emerald/10 text-alix-emerald'
                        : 'border-alix-lightBorder dark:border-alix-darkBorder text-slate-600 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Adjustments */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Adjust</p>
              <Slider label="Brightness" icon={Sun} value={brightness} min={50} max={150} onChange={setBrightness} />
              <Slider label="Contrast" icon={Contrast} value={contrast} min={50} max={150} onChange={setContrast} />
              <Slider label="Saturation" icon={Droplets} value={saturation} min={0} max={200} onChange={setSaturation} />
              <Slider label="Blur" icon={Droplets} value={blur} min={0} max={8} onChange={setBlur} />
            </div>

            {/* Transform */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Transform</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setRotation((r) => (r - 90 + 360) % 360)} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-alix-lightBorder dark:border-alix-darkBorder hover:border-slate-400 inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" /> Left
                </button>
                <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-alix-lightBorder dark:border-alix-darkBorder hover:border-slate-400 inline-flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5" /> Right
                </button>
                <button type="button" onClick={() => setFlipH((v) => !v)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${flipH ? 'border-alix-emerald bg-alix-emerald/10 text-alix-emerald' : 'border-alix-lightBorder dark:border-alix-darkBorder hover:border-slate-400'}`}>
                  <FlipHorizontal className="w-3.5 h-3.5" /> Flip H
                </button>
                <button type="button" onClick={() => setFlipV((v) => !v)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${flipV ? 'border-alix-emerald bg-alix-emerald/10 text-alix-emerald' : 'border-alix-lightBorder dark:border-alix-darkBorder hover:border-slate-400'}`}>
                  <FlipVertical className="w-3.5 h-3.5" /> Flip V
                </button>
              </div>
            </div>

            {/* Aspect crop */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Crop (center)</p>
              <div className="flex flex-wrap gap-1.5">
                {ASPECTS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAspect(a.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      aspect === a.id
                        ? 'border-alix-emerald bg-alix-emerald/10 text-alix-emerald'
                        : 'border-alix-lightBorder dark:border-alix-darkBorder hover:border-slate-400'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Compression */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Compression</p>
              <Slider label="Quality" icon={Download} value={quality} min={40} max={100} onChange={setQuality} />
              <p className="text-[10px] text-slate-400 mt-1">Lower quality = smaller file size</p>
            </div>

            <button
              type="button"
              onClick={reset}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
            >
              Reset all
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-alix-lightBorder dark:border-alix-darkBorder">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-alix-darkHover transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-sm font-bold shadow-lg shadow-alix-blue/20 hover:opacity-95 disabled:opacity-50 transition-all"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Apply edits
          </button>
        </div>
      </div>
    </div>
  );
};

const Slider: React.FC<{
  label: string;
  icon: React.ElementType;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}> = ({ label, icon: Icon, value, min, max, onChange }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
        <Icon className="w-3.5 h-3.5 text-slate-400" /> {label}
      </span>
      <span className="text-[11px] font-semibold tabular-nums text-slate-500">{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-alix-emerald"
    />
  </div>
);
