import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Pipette,
  Square,
  Sparkles,
  ChevronDown,
} from 'lucide-react';

interface FigmaColorPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  color: string; // e.g. "#3B82F6" or "#FFFFFF"
  opacity?: number; // 0 to 100
  onChange: (hex: string, opacity: number) => void;
  position?: { top?: number; bottom?: number; left?: number; right?: number };
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const f = (n: number, k = (n + h / 60) % 6) =>
    v - v * s * Math.max(Math.min(k, 4 - k, 1), 0);
  return [
    Math.round(f(5) * 255),
    Math.round(f(3) * 255),
    Math.round(f(1) * 255),
  ];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s, v];
}

function hexToRgb(hex: string): [number, number, number] {
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

const PAGE_SWATCHES = [
  // Row 1: Grayscale & Neutrals
  '#FFFFFF', '#F4F4F5', '#E4E4E7', '#A1A1AA', '#52525B', '#27272A', '#18181B', '#000000',
  // Row 2: Primaries & Accents
  '#EF4444', '#F97316', '#F59E0B', '#10B981', '#06B6D4', '#0D99FF', '#6366F1', '#8B5CF6',
  // Row 3: Extended Vibrants
  '#EC4899', '#F43F5E', '#14B8A6', '#84CC16', '#EAB308', '#A855F7', '#D946EF', '#64748B',
];

export const FigmaColorPickerModal: React.FC<FigmaColorPickerModalProps> = ({
  isOpen,
  onClose,
  color,
  opacity = 100,
  onChange,
  position = { right: 260, top: 120 },
}) => {
  const [activeTab, setActiveTab] = useState<'custom' | 'libraries'>('custom');
  const [fillType, setFillType] = useState<'solid' | 'linear' | 'radial' | 'image'>('solid');

  const [hsv, setHsv] = useState<[number, number, number]>(() => {
    const [r, g, b] = hexToRgb(color || '#0D99FF');
    return rgbToHsv(r, g, b);
  });
  const [alpha, setAlpha] = useState(opacity ?? 100);
  const [format, setFormat] = useState<'hex' | 'rgb' | 'hsl'>('hex');
  const [hexInput, setHexInput] = useState(() => (color || '#0D99FF').replace('#', '').toUpperCase());

  const spectrumRef = useRef<HTMLDivElement>(null);
  const isDraggingSpectrum = useRef(false);
  const isDraggingHue = useRef(false);
  const isDraggingAlpha = useRef(false);

  // Synchronize when incoming color changes
  useEffect(() => {
    if (color) {
      const [r, g, b] = hexToRgb(color);
      setHsv(rgbToHsv(r, g, b));
      setHexInput(color.replace('#', '').toUpperCase());
    }
    if (typeof opacity === 'number') {
      setAlpha(opacity);
    }
  }, [color, opacity]);

  if (!isOpen) return null;

  const currentRgb = hsvToRgb(hsv[0], hsv[1], hsv[2]);
  const currentHex = rgbToHex(currentRgb[0], currentRgb[1], currentRgb[2]);
  const pureHueRgb = hsvToRgb(hsv[0], 1, 1);
  const pureHueHex = rgbToHex(pureHueRgb[0], pureHueRgb[1], pureHueRgb[2]);

  const updateFromHsv = (newHsv: [number, number, number], newAlpha: number = alpha) => {
    setHsv(newHsv);
    const rgb = hsvToRgb(newHsv[0], newHsv[1], newHsv[2]);
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    setHexInput(hex.replace('#', ''));
    onChange(hex, newAlpha);
  };

  const handleSpectrumMove = (e: React.MouseEvent | MouseEvent) => {
    if (!spectrumRef.current) return;
    const rect = spectrumRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    const s = x / rect.width;
    const v = 1 - y / rect.height;
    updateFromHsv([hsv[0], s, v]);
  };

  const handleHueMove = (e: React.MouseEvent | MouseEvent, targetEl: HTMLDivElement) => {
    const rect = targetEl.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const h = (x / rect.width) * 360;
    updateFromHsv([h, hsv[1], hsv[2]]);
  };

  const handleAlphaMove = (e: React.MouseEvent | MouseEvent, targetEl: HTMLDivElement) => {
    const rect = targetEl.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const a = Math.round((x / rect.width) * 100);
    setAlpha(a);
    onChange(currentHex, a);
  };

  const handleEyeDropper = async () => {
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      try {
        const eyeDropper = new (window as any).EyeDropper();
        const res = await eyeDropper.open();
        if (res && res.sRGBHex) {
          const [r, g, b] = hexToRgb(res.sRGBHex);
          updateFromHsv(rgbToHsv(r, g, b));
        }
      } catch (e) {
        // user canceled eyedropper
      }
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        right: position.right ?? 260,
        top: position.top ?? 120,
        zIndex: 100,
        width: 256,
      }}
      className="bg-[#2c2c2e] text-white rounded-xl shadow-2xl border border-white/10 flex flex-col overflow-hidden select-none animate-in fade-in zoom-in-95 duration-100 font-sans"
    >
      {/* 1. Header: Custom / Libraries tabs + Add & Close buttons */}
      <div className="h-10 px-3 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 text-xs">
          <button
            onClick={() => setActiveTab('custom')}
            className={`font-medium transition-colors ${
              activeTab === 'custom' ? 'text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Custom
          </button>
          <button
            onClick={() => setActiveTab('libraries')}
            className={`font-medium transition-colors ${
              activeTab === 'libraries' ? 'text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Libraries
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onChange(currentHex, alpha)}
            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Add color preset"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Sub-Header: Fill Type Switcher (Solid, Linear, Radial, Image) */}
      <div className="h-8 px-3 border-b border-white/5 flex items-center gap-3 text-zinc-400 text-xs shrink-0">
        <button
          onClick={() => setFillType('solid')}
          className={`p-1 rounded transition-colors ${
            fillType === 'solid' ? 'text-white bg-white/15' : 'hover:text-white'
          }`}
          title="Solid Fill"
        >
          <Square className="w-3.5 h-3.5 fill-current" />
        </button>
        <button
          onClick={() => setFillType('linear')}
          className={`p-1 rounded transition-colors ${
            fillType === 'linear' ? 'text-white bg-white/15' : 'hover:text-white'
          }`}
          title="Linear Gradient"
        >
          <div className="w-3.5 h-3.5 rounded-sm bg-gradient-to-r from-zinc-500 to-white" />
        </button>
        <button
          onClick={() => setFillType('radial')}
          className={`p-1 rounded transition-colors ${
            fillType === 'radial' ? 'text-white bg-white/15' : 'hover:text-white'
          }`}
          title="Radial Gradient"
        >
          <div className="w-3.5 h-3.5 rounded-full bg-radial from-white to-zinc-600 border border-white/20" />
        </button>
      </div>

      {/* 3. 2D Saturation-Value Spectrum Square */}
      <div className="p-3 pb-2 flex flex-col gap-3">
        <div
          ref={spectrumRef}
          onMouseDown={(e) => {
            isDraggingSpectrum.current = true;
            handleSpectrumMove(e);
            const onMove = (ev: MouseEvent) => {
              if (isDraggingSpectrum.current) handleSpectrumMove(ev);
            };
            const onUp = () => {
              isDraggingSpectrum.current = false;
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }}
          style={{
            backgroundColor: pureHueHex,
            height: 140,
            borderRadius: 6,
            position: 'relative',
            cursor: 'crosshair',
          }}
          className="relative w-full overflow-hidden shadow-inner"
        >
          {/* White to transparent horizontal gradient */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, #ffffff, rgba(255,255,255,0))',
            }}
          />
          {/* Transparent to black vertical gradient */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to bottom, rgba(0,0,0,0), #000000)',
            }}
          />
          {/* Circular spectrum handle */}
          <div
            style={{
              position: 'absolute',
              left: `${hsv[1] * 100}%`,
              top: `${(1 - hsv[2]) * 100}%`,
              transform: 'translate(-50%, -50%)',
              width: 12,
              height: 12,
              borderRadius: '50%',
              border: '2px solid white',
              boxShadow: '0 0 2px rgba(0,0,0,0.8)',
              pointerEvents: 'none',
              backgroundColor: currentHex,
            }}
          />
        </div>

        {/* 4. Controls: Eyedropper + Hue Slider + Alpha Slider */}
        <div className="flex items-center gap-2">
          {/* Eyedropper */}
          <button
            onClick={handleEyeDropper}
            className="w-7 h-7 rounded hover:bg-white/10 flex items-center justify-center text-zinc-300 hover:text-white shrink-0 transition-colors"
            title="Pick color from screen"
          >
            <Pipette className="w-4 h-4" />
          </button>

          <div className="flex-1 flex flex-col gap-2">
            {/* Rainbow Hue Slider */}
            <div
              onMouseDown={(e) => {
                isDraggingHue.current = true;
                const el = e.currentTarget;
                handleHueMove(e, el);
                const onMove = (ev: MouseEvent) => {
                  if (isDraggingHue.current) handleHueMove(ev, el);
                };
                const onUp = () => {
                  isDraggingHue.current = false;
                  window.removeEventListener('mousemove', onMove);
                  window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
              }}
              style={{
                height: 10,
                borderRadius: 5,
                background:
                  'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                position: 'relative',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: `${(hsv[0] / 360) * 100}%`,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: pureHueHex,
                  border: '2px solid white',
                  boxShadow: '0 0 2px rgba(0,0,0,0.6)',
                  pointerEvents: 'none',
                }}
              />
            </div>

            {/* Checkerboard Alpha Slider */}
            <div
              onMouseDown={(e) => {
                isDraggingAlpha.current = true;
                const el = e.currentTarget;
                handleAlphaMove(e, el);
                const onMove = (ev: MouseEvent) => {
                  if (isDraggingAlpha.current) handleAlphaMove(ev, el);
                };
                const onUp = () => {
                  isDraggingAlpha.current = false;
                  window.removeEventListener('mousemove', onMove);
                  window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
              }}
              style={{
                height: 10,
                borderRadius: 5,
                backgroundImage:
                  `linear-gradient(to right, transparent, ${currentHex}), ` +
                  `repeating-conic-gradient(#3f3f46 0% 25%, #27272a 0% 50%)`,
                backgroundSize: '100% 100%, 8px 8px',
                position: 'relative',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: `${alpha}%`,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  backgroundColor: currentHex,
                  border: '2px solid white',
                  boxShadow: '0 0 2px rgba(0,0,0,0.6)',
                  pointerEvents: 'none',
                }}
              />
            </div>
          </div>
        </div>

        {/* 5. Inputs row: Hex / Opacity */}
        <div className="flex items-center gap-1.5 pt-1">
          <div className="relative">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as any)}
              className="bg-black/30 border border-white/10 rounded px-1.5 py-1 text-[11px] text-zinc-300 outline-none appearance-none pr-4 cursor-pointer"
            >
              <option value="hex">Hex</option>
              <option value="rgb">RGB</option>
              <option value="hsl">HSL</option>
            </select>
            <ChevronDown className="w-2.5 h-2.5 text-zinc-400 absolute right-1 top-2 pointer-events-none" />
          </div>

          <div className="flex-1 flex items-center bg-black/30 border border-white/10 rounded px-2 py-1">
            <input
              type="text"
              value={hexInput}
              onChange={(e) => {
                const val = e.target.value.toUpperCase();
                setHexInput(val);
                if (/^[0-9A-F]{6}$/i.test(val)) {
                  const [r, g, b] = hexToRgb(val);
                  setHsv(rgbToHsv(r, g, b));
                  onChange(`#${val}`, alpha);
                }
              }}
              className="w-full bg-transparent text-xs font-mono text-zinc-200 outline-none uppercase"
            />
          </div>

          <div className="w-14 flex items-center bg-black/30 border border-white/10 rounded px-1.5 py-1">
            <input
              type="number"
              min="0"
              max="100"
              value={alpha}
              onChange={(e) => {
                const a = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                setAlpha(a);
                onChange(currentHex, a);
              }}
              className="w-full bg-transparent text-xs text-right font-mono text-zinc-200 outline-none pr-0.5"
            />
            <span className="text-[10px] text-zinc-500">%</span>
          </div>
        </div>
      </div>

      {/* 6. Document Palette / On this page swatches */}
      <div className="border-t border-white/10 p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>On this page</span>
          <ChevronDown className="w-3 h-3 text-zinc-400" />
        </div>

        {/* 3 rows × 8 swatches */}
        <div className="grid grid-cols-8 gap-1.5">
          {PAGE_SWATCHES.map((swatchHex, i) => (
            <button
              key={i}
              onClick={() => {
                const [r, g, b] = hexToRgb(swatchHex);
                updateFromHsv(rgbToHsv(r, g, b));
              }}
              style={{ backgroundColor: swatchHex }}
              className="w-5 h-5 rounded border border-white/15 hover:scale-110 hover:ring-2 hover:ring-blue-400 transition-all shrink-0"
              title={swatchHex}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
