import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FlipHorizontal,
  ImagePlus,
  RotateCcw,
  RotateCw,
  Sliders,
} from 'lucide-react';

interface EditState {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  blur: number;
  hueRotate: number;
  rotation: number;
  flipX: boolean;
}

const DEFAULT_EDIT: EditState = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  grayscale: 0,
  blur: 0,
  hueRotate: 0,
  rotation: 0,
  flipX: false,
};

const PRESETS: Array<{ name: string; values: Partial<EditState> }> = [
  { name: 'Original', values: DEFAULT_EDIT },
  {
    name: 'Deep Navy',
    values: { contrast: 115, saturate: 112, hueRotate: 195, brightness: 95 },
  },
  {
    name: 'Neon Purple',
    values: { contrast: 122, saturate: 140, hueRotate: 265, brightness: 102 },
  },
  {
    name: 'Golden Hour',
    values: { sepia: 32, saturate: 125, brightness: 106, contrast: 108 },
  },
  {
    name: 'Noir B&W',
    values: { grayscale: 100, contrast: 130, brightness: 98 },
  },
];

export const PhotoEditorScreen: React.FC = () => {
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('edited-photo.png');
  const [edits, setEdits] = useState<EditState>(DEFAULT_EDIT);
  const [showOriginal, setShowOriginal] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name.replace(/\.[^.]+$/, '') + '-yesmin.png');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImageEl(img);
      setEdits(DEFAULT_EDIT);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const active = showOriginal ? DEFAULT_EDIT : edits;
    const isSwapped = active.rotation % 180 !== 0;
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(imageEl.width, imageEl.height));
    const drawW = Math.round(imageEl.width * scale);
    const drawH = Math.round(imageEl.height * scale);

    canvas.width = isSwapped ? drawH : drawW;
    canvas.height = isSwapped ? drawW : drawH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((active.rotation * Math.PI) / 180);
    if (active.flipX) ctx.scale(-1, 1);

    ctx.filter = [
      `brightness(${active.brightness}%)`,
      `contrast(${active.contrast}%)`,
      `saturate(${active.saturate}%)`,
      `sepia(${active.sepia}%)`,
      `grayscale(${active.grayscale}%)`,
      `blur(${active.blur}px)`,
      `hue-rotate(${active.hueRotate}deg)`,
    ].join(' ');

    ctx.drawImage(imageEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [imageEl, edits, showOriginal]);

  const handleExport = (format: 'image/png' | 'image/jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = format === 'image/png' ? 'png' : 'jpg';
    const dataUrl = canvas.toDataURL(format, 0.92);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName.replace(/\.[^.]+$/, `.${ext}`);
    a.click();
  };

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Photo Studio Editor</h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-time canvas color grading, presets, rotation, and instant PNG/JPEG export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <ImagePlus className="w-4 h-4 text-sky-400" />
            <span>{imageEl ? 'Change Photo' : 'Upload Photo'}</span>
          </button>
          <button
            type="button"
            disabled={!imageEl}
            onClick={() => handleExport('image/png')}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-gradient-to-r from-sky-400 to-purple-500 text-slate-950 hover:brightness-110 disabled:opacity-40 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export PNG</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Live Canvas Preview */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-4 flex flex-col items-center justify-center min-h-[380px]">
          {imageEl ? (
            <div className="w-full space-y-3 flex flex-col items-center">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[460px] rounded-xl border border-slate-800 bg-[#050917] object-contain"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onMouseDown={() => setShowOriginal(true)}
                  onMouseUp={() => setShowOriginal(false)}
                  onMouseLeave={() => setShowOriginal(false)}
                  onTouchStart={() => setShowOriginal(true)}
                  onTouchEnd={() => setShowOriginal(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-700 text-slate-300 hover:text-white min-h-[40px]"
                >
                  Hold to Compare Original
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('image/jpeg')}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 min-h-[40px]"
                >
                  Export JPEG
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center p-8">
              <Sliders className="w-10 h-10 text-purple-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-200">
                Upload a photo to start editing
              </p>
              <p className="text-xs text-slate-500 mt-1">
                All color adjustments and transforms render directly on your device.
              </p>
            </div>
          )}
        </div>

        {/* Adjustment Controls */}
        <div className="rounded-2xl border border-slate-800 bg-[#0A1124] p-5 space-y-5">
          {/* Quick Presets */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-400">Studio Presets</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  disabled={!imageEl}
                  onClick={() =>
                    setEdits({ ...DEFAULT_EDIT, ...preset.values })
                  }
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-700 bg-[#050917] text-slate-200 hover:border-sky-400/60 disabled:opacity-40 min-h-[36px]"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Transform Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!imageEl}
              onClick={() =>
                setEdits((e) => ({ ...e, rotation: (e.rotation + 90) % 360 }))
              }
              className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 text-xs rounded-xl border border-slate-700 bg-[#050917] text-slate-200 hover:border-sky-400/50 disabled:opacity-40"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate</span>
            </button>
            <button
              type="button"
              disabled={!imageEl}
              onClick={() => setEdits((e) => ({ ...e, flipX: !e.flipX }))}
              className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 text-xs rounded-xl border border-slate-700 bg-[#050917] text-slate-200 hover:border-sky-400/50 disabled:opacity-40"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>
            <button
              type="button"
              disabled={!imageEl}
              onClick={() => setEdits(DEFAULT_EDIT)}
              className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 text-xs rounded-xl border border-slate-700 bg-[#050917] text-slate-200 hover:border-rose-400/50 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Sliders */}
          <div className="space-y-3">
            {(
              [
                { key: 'brightness', label: 'Brightness', min: 40, max: 180, unit: '%' },
                { key: 'contrast', label: 'Contrast', min: 40, max: 180, unit: '%' },
                { key: 'saturate', label: 'Saturation', min: 0, max: 200, unit: '%' },
                { key: 'hueRotate', label: 'Color Shift', min: 0, max: 360, unit: '°' },
                { key: 'sepia', label: 'Warm Sepia', min: 0, max: 100, unit: '%' },
                { key: 'blur', label: 'Soft Blur', min: 0, max: 12, unit: 'px' },
              ] as const
            ).map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">{s.label}</span>
                  <span className="font-mono text-sky-400">
                    {edits[s.key]}
                    {s.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={edits[s.key]}
                  disabled={!imageEl}
                  onChange={(e) =>
                    setEdits((prev) => ({
                      ...prev,
                      [s.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
