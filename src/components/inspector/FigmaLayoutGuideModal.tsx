import React, { useState } from 'react';
import { X, ChevronDown, Grid } from 'lucide-react';

interface FigmaLayoutGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  type?: 'grid' | 'columns' | 'rows';
  size?: number;
  color?: string;
  opacity?: number;
  onChange: (guide: { type: 'grid' | 'columns' | 'rows'; size: number; color: string; opacity: number }) => void;
  position?: { top?: number; right?: number };
}

export const FigmaLayoutGuideModal: React.FC<FigmaLayoutGuideModalProps> = ({
  isOpen,
  onClose,
  type = 'grid',
  size = 10,
  color = '#FF0000',
  opacity = 10,
  onChange,
  position = { right: 260, top: 500 },
}) => {
  const [guideType, setGuideType] = useState<'grid' | 'columns' | 'rows'>(type);
  const [guideSize, setGuideSize] = useState<number>(size);
  const [guideColor, setGuideColor] = useState<string>(color);
  const [guideOpacity, setGuideOpacity] = useState<number>(opacity);

  if (!isOpen) return null;

  const notifyChange = (
    newType = guideType,
    newSize = guideSize,
    newColor = guideColor,
    newOpacity = guideOpacity
  ) => {
    onChange({ type: newType, size: newSize, color: newColor, opacity: newOpacity });
  };

  return (
    <div
      style={{
        position: 'fixed',
        right: position.right ?? 260,
        top: position.top ?? 500,
        zIndex: 110,
        width: 200,
      }}
      className="bg-white text-zinc-800 rounded-xl shadow-2xl border border-zinc-200 p-3 flex flex-col gap-2.5 select-none animate-in fade-in zoom-in-95 duration-100 font-sans"
    >
      {/* Top Row: Type Selector & Close */}
      <div className="flex items-center justify-between pb-1 border-b border-zinc-100">
        <div className="relative">
          <select
            value={guideType}
            onChange={(e) => {
              const val = e.target.value as 'grid' | 'columns' | 'rows';
              setGuideType(val);
              notifyChange(val, guideSize, guideColor, guideOpacity);
            }}
            className="bg-transparent font-medium text-xs text-zinc-900 outline-none pr-5 appearance-none cursor-pointer"
          >
            <option value="grid">Grid</option>
            <option value="columns">Columns</option>
            <option value="rows">Rows</option>
          </select>
          <ChevronDown className="w-3 h-3 text-zinc-400 absolute right-1 top-1 pointer-events-none" />
        </div>
        <button
          onClick={onClose}
          className="p-1 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded transition-colors"
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 2: Size */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-500 font-medium">Size</span>
        <div className="flex items-center gap-1 border border-blue-400 rounded px-2 py-0.5 bg-blue-50/50">
          <input
            type="number"
            min="1"
            max="200"
            value={guideSize}
            onChange={(e) => {
              const s = Math.max(1, Number(e.target.value) || 10);
              setGuideSize(s);
              notifyChange(guideType, s, guideColor, guideOpacity);
            }}
            className="w-10 bg-transparent text-xs text-zinc-900 outline-none font-medium"
          />
          <div className="w-3.5 h-3.5 rounded-full border border-zinc-400 flex items-center justify-center">
            <div className="w-1 h-1 rounded-full bg-zinc-600" />
          </div>
        </div>
      </div>

      {/* Row 3: Color & Opacity */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-500 font-medium">Color</span>
        <div className="flex items-center gap-1.5 border border-zinc-200 rounded px-1.5 py-0.5 bg-zinc-50">
          {/* Color preview box with checkerboard background */}
          <div
            style={{
              backgroundColor: guideColor,
              opacity: guideOpacity / 100,
            }}
            className="w-4 h-4 rounded border border-zinc-300 shrink-0"
          />
          <input
            type="text"
            value={guideColor.replace('#', '')}
            onChange={(e) => {
              const col = `#${e.target.value}`;
              setGuideColor(col);
              notifyChange(guideType, guideSize, col, guideOpacity);
            }}
            className="w-12 bg-transparent text-[11px] font-mono text-zinc-800 outline-none uppercase"
          />
          <input
            type="number"
            min="1"
            max="100"
            value={guideOpacity}
            onChange={(e) => {
              const op = Math.max(1, Math.min(100, Number(e.target.value) || 10));
              setGuideOpacity(op);
              notifyChange(guideType, guideSize, guideColor, op);
            }}
            className="w-6 bg-transparent text-[11px] font-mono text-zinc-800 text-right outline-none"
          />
          <span className="text-[10px] text-zinc-400">%</span>
        </div>
      </div>
    </div>
  );
};
