import React from 'react';
import {
  Layers,
  Sparkles,
  Box,
  Sliders,
  Eye,
} from 'lucide-react';
import { EffectStyle } from '../../core/document/types';

export interface FigmaEffectOption {
  type: EffectStyle['type'] | 'noise' | 'texture' | 'glass' | 'shader' | '3d-transform' | 'perspective';
  label: string;
  isBeta?: boolean;
}

const EFFECT_OPTIONS: FigmaEffectOption[] = [
  { type: 'inner-shadow', label: 'Inner shadow' },
  { type: 'drop-shadow', label: 'Drop shadow' },
  { type: 'layer-blur', label: 'Layer blur' },
  { type: 'background-blur', label: 'Background blur' },
  { type: 'noise', label: 'Noise' },
  { type: 'texture', label: 'Texture' },
  { type: 'glass', label: 'Glass' },
  { type: 'shader', label: 'Shader' },
  { type: '3d-transform', label: '3D transform', isBeta: true },
  { type: 'perspective', label: 'Perspective', isBeta: true },
];

interface FigmaEffectsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (effectType: EffectStyle['type'] | string) => void;
  selectedEffectType?: string;
  position?: { top?: number; right?: number };
}

export const FigmaEffectsMenu: React.FC<FigmaEffectsMenuProps> = ({
  isOpen,
  onClose,
  onSelect,
  selectedEffectType,
  position = { right: 260, top: 400 },
}) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        right: position.right ?? 260,
        top: position.top ?? 400,
        zIndex: 110,
        width: 220,
      }}
      className="bg-[#18181b] border border-white/10 rounded-xl shadow-2xl p-1.5 flex flex-col gap-0.5 select-none animate-in fade-in zoom-in-95 duration-100 font-sans"
    >
      {EFFECT_OPTIONS.map((opt) => {
        const isSelected = selectedEffectType === opt.type;
        return (
          <button
            key={opt.type}
            onClick={() => {
              onSelect(opt.type);
              onClose();
            }}
            className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs transition-colors ${
              isSelected
                ? 'bg-blue-600 text-white font-medium'
                : 'text-zinc-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <div className="flex items-center gap-2">
              {/* Custom SVG Icon for each Figma effect */}
              {opt.type === 'inner-shadow' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                  <rect x="2" y="2" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M3 3h10v2H5v8H3V3z" opacity="0.6" />
                </svg>
              )}
              {opt.type === 'drop-shadow' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                  <rect x="1" y="1" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M4 12h8a2 2 0 0 0 2-2V4" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
                </svg>
              )}
              {opt.type === 'layer-blur' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="4" cy="4" r="1.5" />
                  <circle cx="8" cy="4" r="1.5" />
                  <circle cx="12" cy="4" r="1.5" />
                  <circle cx="4" cy="8" r="1.5" />
                  <circle cx="8" cy="8" r="1.5" />
                  <circle cx="12" cy="8" r="1.5" />
                  <circle cx="4" cy="12" r="1.5" />
                  <circle cx="8" cy="12" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                </svg>
              )}
              {opt.type === 'background-blur' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <rect x="2" y="2" width="12" height="12" rx="2" />
                  <line x1="2" y1="6" x2="14" y2="6" strokeDasharray="2,2" />
                  <line x1="2" y1="10" x2="14" y2="10" strokeDasharray="2,2" />
                  <line x1="6" y1="2" x2="6" y2="14" strokeDasharray="2,2" />
                  <line x1="10" y1="2" x2="10" y2="14" strokeDasharray="2,2" />
                </svg>
              )}
              {opt.type === 'noise' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                  <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1" />
                  <circle cx="5" cy="5" r="0.8" />
                  <circle cx="9" cy="6" r="0.8" />
                  <circle cx="11" cy="4" r="0.8" />
                  <circle cx="6" cy="10" r="0.8" />
                  <circle cx="10" cy="11" r="0.8" />
                </svg>
              )}
              {opt.type === 'texture' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <rect x="2" y="2" width="12" height="12" rx="1.5" />
                  <line x1="3" y1="13" x2="13" y2="3" />
                  <line x1="7" y1="13" x2="13" y2="7" />
                  <line x1="3" y1="9" x2="9" y2="3" />
                </svg>
              )}
              {opt.type === 'glass' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="8" cy="8" r="6" />
                  <path d="M5 6a3 3 0 0 1 3-3" strokeLinecap="round" />
                </svg>
              )}
              {opt.type === 'shader' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 6c2-2 4-2 6 0s4 2 6 0" />
                  <path d="M2 10c2-2 4-2 6 0s4 2 6 0" />
                </svg>
              )}
              {opt.type === '3d-transform' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <path d="M8 2l6 3.5v5L8 14 2 10.5v-5L8 2z" />
                  <line x1="8" y1="7.5" x2="8" y2="14" />
                  <line x1="8" y1="7.5" x2="14" y2="5.5" />
                  <line x1="8" y1="7.5" x2="2" y2="5.5" />
                </svg>
              )}
              {opt.type === 'perspective' && (
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                  <polygon points="4,3 12,3 14,13 2,13" />
                </svg>
              )}
              <span>{opt.label}</span>
            </div>
            {opt.isBeta && (
              <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-white/10 text-zinc-400">
                Beta
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
