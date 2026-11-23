import React, { useState } from 'react';
import {
  Type,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Trash2,
  RotateCw,
  Play,
  Share2,
  Code as CodeIcon,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
  PlayCircle,
  HelpCircle,
  Sun,
  Moon,
  ChevronDown,
  Layout,
  Component,
  Sliders,
  Sparkles,
  Maximize2,
  Layers,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { CodeGenerator, CodeExportFormat } from '../../core/code/CodeGenerator';
import { AccessibilityEngine } from '../../core/a11y/AccessibilityEngine';
import {
  SceneNode,
  RectangleNode,
  PolygonNode,
  StarNode,
  ArrowNode,
  TextNode,
  ImageNode,
  FrameNode,
  ComponentNode,
  InstanceNode,
  ComponentProperty,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
  BlendMode,
  LayoutMode,
  PrimaryAxisAlign,
  CounterAxisAlign,
  SizingMode,
  Constraints,
  PrototypeInteraction,
  TriggerType,
  ActionType,
  TransitionType,
  TransitionEasing,
} from '../../core/document/types';
import { FRAME_PRESETS } from '../../core/layout/framePresets';
import { PrototypeEngine } from '../../core/prototype/PrototypeEngine';

// Figma-identical Alignment & Flip SVG Icons
const AlignLeftIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="2" y="1" width="1.5" height="14" rx="0.5" />
    <rect x="5" y="3.5" width="8" height="3" rx="0.75" />
    <rect x="5" y="9.5" width="5" height="3" rx="0.75" />
  </svg>
);

const AlignCenterHorizontalIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="7.25" y="1" width="1.5" height="14" rx="0.5" />
    <rect x="3" y="3.5" width="10" height="3" rx="0.75" />
    <rect x="5" y="9.5" width="6" height="3" rx="0.75" />
  </svg>
);

const AlignRightIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="12.5" y="1" width="1.5" height="14" rx="0.5" />
    <rect x="3" y="3.5" width="8" height="3" rx="0.75" />
    <rect x="6" y="9.5" width="5" height="3" rx="0.75" />
  </svg>
);

const AlignTopIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="1" y="2" width="14" height="1.5" rx="0.5" />
    <rect x="3.5" y="5" width="3" height="8" rx="0.75" />
    <rect x="9.5" y="5" width="3" height="5" rx="0.75" />
  </svg>
);

const AlignCenterVerticalIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="1" y="7.25" width="14" height="1.5" rx="0.5" />
    <rect x="3.5" y="3" width="3" height="10" rx="0.75" />
    <rect x="9.5" y="5" width="3" height="6" rx="0.75" />
  </svg>
);

const AlignBottomIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="1" y="12.5" width="14" height="1.5" rx="0.5" />
    <rect x="3.5" y="3" width="3" height="8" rx="0.75" />
    <rect x="9.5" y="6" width="3" height="5" rx="0.75" />
  </svg>
);

const FlipHorizontalIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <polygon points="5,3 1,8 5,13" opacity="0.9" />
    <polygon points="11,3 15,8 11,13" opacity="0.9" />
    <rect x="7.5" y="1" width="1" height="14" opacity="0.4" />
  </svg>
);

const FlipVerticalIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <polygon points="3,5 8,1 13,5" opacity="0.9" />
    <polygon points="3,11 8,15 13,11" opacity="0.9" />
    <rect x="1" y="7.5" width="14" height="1" opacity="0.4" />
  </svg>
);

// Scrubbable Number Input with <---> Drag Scrubbing & Hidden Native Spinners
interface ScrubbableNumberInputProps {
  label: React.ReactNode;
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  slider?: boolean;
  className?: string;
}

const ScrubbableNumberInput: React.FC<ScrubbableNumberInputProps> = ({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  slider = false,
  className = '',
}) => {
  const [localVal, setLocalVal] = useState(String(Math.round(value)));
  const isDragging = React.useRef(false);
  const startX = React.useRef(0);
  const startVal = React.useRef(value);

  React.useEffect(() => {
    setLocalVal(String(Math.round(value)));
  }, [value]);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true;
    startX.current = e.clientX;
    startVal.current = value;
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - startX.current;
    const factor = e.shiftKey ? 10 : 1;
    let next = startVal.current + Math.round(dx / 2) * step * factor;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    onChange(next);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging.current) {
      isDragging.current = false;
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalVal(e.target.value);
    const n = Number(e.target.value);
    if (!isNaN(n)) {
      let clamped = n;
      if (min !== undefined) clamped = Math.max(min, clamped);
      if (max !== undefined) clamped = Math.min(max, clamped);
      onChange(clamped);
    }
  };

  const handleBlur = () => {
    const n = Number(localVal);
    if (isNaN(n)) {
      setLocalVal(String(Math.round(value)));
    } else {
      let clamped = n;
      if (min !== undefined) clamped = Math.max(min, clamped);
      if (max !== undefined) clamped = Math.min(max, clamped);
      onChange(clamped);
      setLocalVal(String(Math.round(clamped)));
    }
  };

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2 py-1.5 focus-within:border-[#0c8ce9] transition-colors">
        {/* Scrubbable label with horizontal resize cursor */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="text-zinc-400 font-mono text-xs select-none cursor-ew-resize hover:text-white flex items-center gap-0.5 pr-1.5 shrink-0"
          title="Drag horizontally <---> to adjust value"
        >
          {label}
        </div>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={localVal}
          onChange={handleInputChange}
          onBlur={handleBlur}
          className="w-full bg-transparent text-right outline-none font-mono text-zinc-100 text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        {unit && <span className="text-zinc-400 text-xs ml-0.5 select-none">{unit}</span>}
      </div>

      {/* Visual Slider Bar if slider is enabled */}
      {slider && (
        <div className="flex items-center gap-2 px-1 py-0.5">
          <input
            type="range"
            min={min ?? 0}
            max={max ?? 100}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-[#0c8ce9]"
          />
        </div>
      )}
    </div>
  );
};

export const RightInspector: React.FC = () => {
  const {
    document: doc,
    selectedIds,
    setSelectedIds,
    updateNode,
    insertComponentInstance,
    detachSelectedInstance,
    updateComponentProperty,
    openPrototype,
    openExport,
    addInteraction,
    removeInteraction,
    setStartingFrame,
    viewport,
    setViewport,
    isDarkTheme,
    toggleTheme,
    createComponentFromSelection,
    activeTool,
    createFrameFromPreset,
    setCanvasBackgroundColor,
  } = useDocumentStore();

  const [inspectorTab, setInspectorTab] = useState<'design' | 'prototype' | 'code' | 'a11y'>('design');
  const [codeFormat, setCodeFormat] = useState<CodeExportFormat>('tailwind');
  const [copiedCode, setCopiedCode] = useState(false);
  const [simulateFocus, setSimulateFocus] = useState(false);
  const [expandedRadii, setExpandedRadii] = useState(false);
  const [expandedPadding, setExpandedPadding] = useState(false);

  const allFrames = PrototypeEngine.getAllFrames(doc);
  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  const findNode = (nodes: SceneNode[], id: string): SceneNode | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const found = findNode(n.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const selectedNode = selectedIds.length === 1 ? findNode(activePage.nodes, selectedIds[0]) : null;

  // Alignment Handlers
  const alignLeft = () => {
    if (!selectedNode) return;
    const parent = selectedNode.parentId ? findNode(activePage.nodes, selectedNode.parentId) : null;
    updateNode(selectedNode.id, { x: parent ? parent.x : 0 });
  };

  const alignHorizontalCenters = () => {
    if (!selectedNode) return;
    const parent = selectedNode.parentId ? findNode(activePage.nodes, selectedNode.parentId) : null;
    if (parent) {
      updateNode(selectedNode.id, { x: Math.round(parent.x + (parent.width - selectedNode.width) / 2) });
    }
  };

  const alignRight = () => {
    if (!selectedNode) return;
    const parent = selectedNode.parentId ? findNode(activePage.nodes, selectedNode.parentId) : null;
    if (parent) {
      updateNode(selectedNode.id, { x: Math.round(parent.x + parent.width - selectedNode.width) });
    }
  };

  const alignTop = () => {
    if (!selectedNode) return;
    const parent = selectedNode.parentId ? findNode(activePage.nodes, selectedNode.parentId) : null;
    updateNode(selectedNode.id, { y: parent ? parent.y : 0 });
  };

  const alignVerticalCenters = () => {
    if (!selectedNode) return;
    const parent = selectedNode.parentId ? findNode(activePage.nodes, selectedNode.parentId) : null;
    if (parent) {
      updateNode(selectedNode.id, { y: Math.round(parent.y + (parent.height - selectedNode.height) / 2) });
    }
  };

  const alignBottom = () => {
    if (!selectedNode) return;
    const parent = selectedNode.parentId ? findNode(activePage.nodes, selectedNode.parentId) : null;
    if (parent) {
      updateNode(selectedNode.id, { y: Math.round(parent.y + parent.height - selectedNode.height) });
    }
  };

  const flipHorizontal = () => {
    if (!selectedNode) return;
    const curRot = selectedNode.rotation || 0;
    updateNode(selectedNode.id, { rotation: (180 - curRot) % 360 });
  };

  const flipVertical = () => {
    if (!selectedNode) return;
    const curRot = selectedNode.rotation || 0;
    updateNode(selectedNode.id, { rotation: (360 - curRot) % 360 });
  };

  // Helper for Fills
  const addFill = () => {
    if (!selectedNode) return;
    const newFill: PaintStyle = {
      id: `f_${Date.now()}`,
      type: 'solid',
      color: '#0d99ff',
      opacity: 1,
      visible: true,
    };
    updateNode(selectedNode.id, { fills: [...(selectedNode.fills || []), newFill] });
  };

  const updateFill = (index: number, updates: Partial<PaintStyle>) => {
    if (!selectedNode) return;
    const fills = [...(selectedNode.fills || [])];
    fills[index] = { ...fills[index], ...updates };
    updateNode(selectedNode.id, { fills });
  };

  const removeFill = (index: number) => {
    if (!selectedNode) return;
    const fills = (selectedNode.fills || []).filter((_, i) => i !== index);
    updateNode(selectedNode.id, { fills });
  };

  // Helper for Strokes
  const addStroke = () => {
    if (!selectedNode) return;
    const newStroke: StrokeStyle = {
      id: `s_${Date.now()}`,
      color: '#000000',
      width: 1,
      align: 'inside',
      style: 'solid',
      opacity: 1,
      visible: true,
    };
    updateNode(selectedNode.id, { strokes: [...(selectedNode.strokes || []), newStroke] });
  };

  const updateStroke = (index: number, updates: Partial<StrokeStyle>) => {
    if (!selectedNode) return;
    const strokes = [...(selectedNode.strokes || [])];
    strokes[index] = { ...strokes[index], ...updates };
    updateNode(selectedNode.id, { strokes });
  };

  const removeStroke = (index: number) => {
    if (!selectedNode) return;
    const strokes = (selectedNode.strokes || []).filter((_, i) => i !== index);
    updateNode(selectedNode.id, { strokes });
  };

  // Helper for Effects
  const addEffect = (type: 'drop-shadow' | 'layer-blur' = 'drop-shadow') => {
    if (!selectedNode) return;
    const newEffect: EffectStyle = {
      id: `eff_${Date.now()}`,
      type,
      color: 'rgba(0, 0, 0, 0.4)',
      x: 0,
      y: 4,
      blur: 12,
      spread: 0,
      visible: true,
    };
    updateNode(selectedNode.id, { effects: [...(selectedNode.effects || []), newEffect] });
  };

  const updateEffect = (index: number, updates: Partial<EffectStyle>) => {
    if (!selectedNode) return;
    const effects = [...(selectedNode.effects || [])];
    effects[index] = { ...effects[index], ...updates };
    updateNode(selectedNode.id, { effects });
  };

  const removeEffect = (index: number) => {
    if (!selectedNode) return;
    const effects = (selectedNode.effects || []).filter((_, i) => i !== index);
    updateNode(selectedNode.id, { effects });
  };

  // Corner radii
  const getCornerRadii = (): [number, number, number, number] => {
    if (!selectedNode) return [0, 0, 0, 0];
    const r = (selectedNode as any).cornerRadius;
    if (Array.isArray(r) && r.length === 4) {
      return [Number(r[0]) || 0, Number(r[1]) || 0, Number(r[2]) || 0, Number(r[3]) || 0];
    }
    const n = Number(r || 0);
    return [n, n, n, n];
  };

  const setUnifiedRadius = (val: number) => {
    if (!selectedNode) return;
    updateNode(selectedNode.id, { cornerRadius: Math.max(0, val) });
  };

  const isRect = selectedNode?.type === 'rectangle';
  const isPoly = selectedNode?.type === 'polygon';
  const isStar = selectedNode?.type === 'star';
  const isArrow = selectedNode?.type === 'arrow';
  const isText = selectedNode?.type === 'text';
  const isImage = selectedNode?.type === 'image';
  const isFrame = selectedNode?.type === 'frame';
  const isComp = selectedNode?.type === 'component';
  const isInst = selectedNode?.type === 'instance';

  return (
    <aside className="w-72 bg-[#1e1e20] border-l border-white/10 flex flex-col select-none text-xs text-zinc-200 z-30 h-full relative font-sans">
      {/* 1. TOP HEADER (Avatar, Play, Share) - Exact Figma UI */}
      <div className="h-11 px-3 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#252528]">
        {/* User avatar badge */}
        <div className="flex items-center gap-1.5 cursor-pointer">
          <div className="w-6 h-6 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-[11px] shadow-sm">
            V
          </div>
          <ChevronDown className="w-3 h-3 text-zinc-400" />
        </div>

        {/* Action buttons (Play & Share) */}
        <div className="flex items-center gap-2">
          {/* Play / Preview button */}
          <div className="flex items-center bg-zinc-800 border border-white/10 rounded-lg overflow-hidden hover:bg-zinc-700 transition-colors">
            <button
              onClick={openPrototype}
              className="p-1.5 px-2 text-zinc-200 hover:text-white flex items-center gap-1"
              title="Present Interactive Prototype (starts from selected frame)"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              onClick={openPrototype}
              className="p-1.5 border-l border-white/10 text-zinc-400 hover:text-white"
            >
              <ChevronDown className="w-2.5 h-2.5" />
            </button>
          </div>

          {/* Blue Share button */}
          <button
            onClick={openExport}
            className="px-3 py-1 bg-[#0c8ce9] hover:bg-[#007be5] text-white font-semibold rounded-lg text-xs shadow-md transition-all active:scale-95"
          >
            Share
          </button>
        </div>
      </div>

      {/* 2. TABS ROW: Design | Prototype & Zoom dropdown */}
      <div className="flex items-center justify-between px-3 border-b border-white/10 bg-[#1e1e20] text-xs shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setInspectorTab('design')}
            className={`py-2.5 font-medium transition-colors border-b-2 ${
              inspectorTab === 'design'
                ? 'border-white text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Design
          </button>
          <button
            onClick={() => setInspectorTab('prototype')}
            className={`py-2.5 font-medium transition-colors border-b-2 ${
              inspectorTab === 'prototype'
                ? 'border-white text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Prototype
          </button>
        </div>

        {/* Zoom selector e.g. 38% ⌵ */}
        <div className="flex items-center gap-1 text-zinc-400 hover:text-zinc-200 cursor-pointer text-[11px]">
          <select
            value={Math.round(viewport.zoom * 100)}
            onChange={(e) => setViewport({ zoom: Number(e.target.value) / 100 })}
            className="bg-transparent outline-none cursor-pointer text-zinc-300 font-mono text-[11px]"
          >
            <option value="25" className="bg-[#1e1e20]">25%</option>
            <option value="38" className="bg-[#1e1e20]">38%</option>
            <option value="50" className="bg-[#1e1e20]">50%</option>
            <option value="75" className="bg-[#1e1e20]">75%</option>
            <option value="100" className="bg-[#1e1e20]">100%</option>
            <option value="150" className="bg-[#1e1e20]">150%</option>
            <option value="200" className="bg-[#1e1e20]">200%</option>
          </select>
        </div>
      </div>

      {/* 3. INSPECTOR BODY */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/10">
        {!selectedNode ? (
          /* When creating a frame or no selection: Show Device Presets and Page Settings */
          <div className="p-3.5 flex flex-col gap-4">
            {activeTool === 'frame' ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider">
                    Frame Presets
                  </span>
                  <span className="text-[10px] text-zinc-500">Click to place</span>
                </div>
                <div className="flex flex-col gap-3">
                  {(['Desktop', 'Tablet', 'Mobile', 'Social'] as const).map((cat) => (
                    <div key={cat} className="flex flex-col gap-1">
                      <span className="text-[10px] font-semibold text-zinc-400">{cat}</span>
                      <div className="flex flex-col gap-1">
                        {FRAME_PRESETS.filter((p) => p.category === cat).map((preset) => (
                          <button
                            key={preset.id}
                            onClick={() => createFrameFromPreset(preset)}
                            className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/40 hover:bg-zinc-700/60 border border-white/5 transition-colors text-left"
                          >
                            <span className="text-xs text-zinc-200 font-medium">{preset.name}</span>
                            <span className="text-[10px] font-mono text-zinc-400">
                              {preset.width} × {preset.height}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider">
                  Page Properties
                </div>

                {/* Canvas Background Color Picker */}
                <div className="p-3 rounded-lg bg-zinc-800/50 border border-white/5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400 text-xs">Canvas Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={activePage.backgroundColor || '#1e1e1e'}
                        onChange={(e) => setCanvasBackgroundColor(e.target.value)}
                        className="w-5 h-5 rounded cursor-pointer border border-white/20 bg-transparent p-0"
                      />
                      <span className="font-mono text-xs text-zinc-200 uppercase">
                        {activePage.backgroundColor || '#1E1E1E'}
                      </span>
                    </div>
                  </div>

                  {/* Swatches */}
                  <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                    <span className="text-[10px] text-zinc-500">Presets:</span>
                    {[
                      { color: '#1e1e1e', label: 'Dark' },
                      { color: '#2c2c2e', label: 'Slate' },
                      { color: '#f5f5f7', label: 'Light' },
                      { color: '#ffffff', label: 'White' },
                    ].map((swatch) => (
                      <button
                        key={swatch.color}
                        onClick={() => setCanvasBackgroundColor(swatch.color)}
                        className="w-4 h-4 rounded-full border border-white/20 transition-transform hover:scale-110"
                        style={{ backgroundColor: swatch.color }}
                        title={swatch.label}
                      />
                    ))}
                  </div>
                </div>

                {/* Quick Add Common Frame */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                    Quick Frame Presets
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {[
                      { name: 'Desktop 1440', width: 1440, height: 1024 },
                      { name: 'MacBook Air', width: 1280, height: 832 },
                      { name: 'iPhone 16 Pro', width: 402, height: 874 },
                    ].map((p) => (
                      <button
                        key={p.name}
                        onClick={() => createFrameFromPreset(p as any)}
                        className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/40 hover:bg-[#0c8ce9]/20 hover:border-[#0c8ce9]/50 border border-white/5 transition-all text-left"
                      >
                        <span className="text-xs text-zinc-200">{p.name}</span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {p.width} × {p.height}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-zinc-800/30 border border-white/5 text-center text-zinc-500 text-xs">
                  Tip: Press <kbd className="px-1 py-0.5 bg-zinc-800 rounded text-zinc-300">F</kbd> for Frame,{' '}
                  <kbd className="px-1 py-0.5 bg-zinc-800 rounded text-zinc-300">R</kbd> for Rectangle,{' '}
                  <kbd className="px-1 py-0.5 bg-zinc-800 rounded text-zinc-300">T</kbd> for Text.
                </div>
              </div>
            )}
          </div>
        ) : inspectorTab === 'prototype' ? (
          /* Prototype tab */
          <div className="p-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
              <span>Interactions</span>
              <button
                onClick={() => {
                  const newInteraction: PrototypeInteraction = {
                    id: `inter_${Date.now()}`,
                    trigger: 'click',
                    action: 'navigate',
                    targetFrameId: allFrames[0]?.id,
                    transition: 'dissolve',
                    duration: 300,
                    easing: 'ease-out',
                  };
                  addInteraction(selectedNode.id, newInteraction);
                }}
                className="p-1 text-zinc-400 hover:text-white"
                title="Add Interaction"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {(!selectedNode.interactions || selectedNode.interactions.length === 0) ? (
              <div className="p-4 rounded-lg bg-zinc-800/30 border border-white/5 text-center text-zinc-500 text-xs">
                Click "+" to create click/hover transitions to another frame.
              </div>
            ) : (
              selectedNode.interactions.map((interaction, idx) => (
                <div key={interaction.id} className="p-2.5 rounded-lg bg-zinc-800/50 border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-blue-400 text-[11px]">Interaction {idx + 1}</span>
                    <button
                      onClick={() => removeInteraction(selectedNode.id, interaction.id)}
                      className="text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Trigger:</span>
                    <select
                      value={interaction.trigger}
                      onChange={(e) => {
                        const updated = { ...interaction, trigger: e.target.value as TriggerType };
                        const cur = [...(selectedNode.interactions || [])];
                        cur[idx] = updated;
                        updateNode(selectedNode.id, { interactions: cur });
                      }}
                      className="bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-zinc-200 text-xs"
                    >
                      <option value="click">On Click</option>
                      <option value="hover">On Hover</option>
                      <option value="drag">On Drag</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Navigate to:</span>
                    <select
                      value={interaction.targetFrameId || ''}
                      onChange={(e) => {
                        const updated = { ...interaction, targetFrameId: e.target.value };
                        const cur = [...(selectedNode.interactions || [])];
                        cur[idx] = updated;
                        updateNode(selectedNode.id, { interactions: cur });
                      }}
                      className="bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-zinc-200 text-xs max-w-[140px] truncate"
                    >
                      {allFrames.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Design Tab (Exact Match to Figma Snapshot 2) */
          <>
            {/* Selected Node Header: Frame ⌵ | </> | ❖ | ☀️ */}
            <div className="p-3 flex items-center justify-between bg-[#212124]">
              <div className="flex items-center gap-1 font-semibold text-zinc-100">
                <span className="capitalize">{selectedNode.type}</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </div>

              <div className="flex items-center gap-2 text-zinc-400">
                {/* Code view tab toggle */}
                <button
                  onClick={() => setInspectorTab(inspectorTab === 'code' ? 'design' : 'code')}
                  className={`p-1 rounded hover:bg-white/10 ${inspectorTab === 'code' ? 'text-blue-400' : ''}`}
                  title="Design-to-Code"
                >
                  <CodeIcon className="w-3.5 h-3.5" />
                </button>
                {/* Component action */}
                <button
                  onClick={createComponentFromSelection}
                  className="p-1 rounded hover:bg-white/10 hover:text-purple-400"
                  title="Create Component"
                >
                  <Component className="w-3.5 h-3.5" />
                </button>
                {/* Theme toggle */}
                <button
                  onClick={toggleTheme}
                  className="p-1 rounded hover:bg-white/10 hover:text-amber-400"
                  title="Toggle Theme"
                >
                  {isDarkTheme ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* SECTION: COMPONENT (Master) */}
            {isComp && (
              <div className="p-3 bg-purple-950/20 border-b border-purple-500/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-purple-400 font-semibold text-xs">
                    <Component className="w-4 h-4" />
                    <span>Component</span>
                  </div>
                  <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded">Master</span>
                </div>
                <span className="text-zinc-200 font-medium text-xs truncate">{selectedNode.name}</span>

                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    onClick={() => insertComponentInstance((selectedNode as ComponentNode).componentId)}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-medium transition-all shadow-sm"
                    title="Create another instance of this component on the canvas"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Instance</span>
                  </button>
                  <button
                    onClick={() => {
                      const master = selectedNode as ComponentNode;
                      insertComponentInstance(master.componentId);
                    }}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-purple-300 rounded-lg text-xs font-medium border border-purple-500/30 transition-all"
                    title="Add new component variant"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Variant</span>
                  </button>
                </div>
              </div>
            )}

            {/* SECTION: INSTANCE */}
            {isInst && (
              <div className="p-3 bg-cyan-950/20 border-b border-cyan-500/20 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-cyan-400 font-semibold text-xs">
                    <Component className="w-4 h-4" />
                    <span>Instance</span>
                  </div>
                  <button
                    onClick={detachSelectedInstance}
                    className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white px-2 py-0.5 rounded border border-white/10"
                    title="Detach instance into normal frame"
                  >
                    Detach Instance
                  </button>
                </div>
                <span className="text-zinc-200 font-medium text-xs truncate">{selectedNode.name}</span>

                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    onClick={() => insertComponentInstance((selectedNode as InstanceNode).componentId)}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#0c8ce9] hover:bg-[#007be5] text-white rounded-lg text-xs font-medium transition-all shadow-sm"
                    title="Duplicate this component instance"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Duplicate +</span>
                  </button>
                  <button
                    onClick={() => {
                      for (const page of doc.pages) {
                        const findComp = (list: SceneNode[]): SceneNode | null => {
                          for (const item of list) {
                            if (item.type === 'component' && (item as ComponentNode).componentId === (selectedNode as InstanceNode).componentId) return item;
                            if (item.children) {
                              const found = findComp(item.children);
                              if (found) return found;
                            }
                          }
                          return null;
                        };
                        const master = findComp(page.nodes);
                        if (master) {
                          setSelectedIds([master.id]);
                          break;
                        }
                      }
                    }}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-medium border border-white/10 transition-all truncate"
                  >
                    <span>Main Component</span>
                  </button>
                </div>
              </div>
            )}

            {/* SECTION 1: POSITION (Alignment, X/Y, Rotation/Flip) */}
            <div className="p-3 flex flex-col gap-2.5">
              <span className="text-[11px] font-semibold text-zinc-300">Position</span>

              {/* 6 Alignment Icons in a sleek row */}
              <div className="grid grid-cols-6 gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-zinc-400">
                <button onClick={alignLeft} className="p-1.5 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Left">
                  <AlignLeftIcon />
                </button>
                <button onClick={alignHorizontalCenters} className="p-1.5 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Horizontal Centers">
                  <AlignCenterHorizontalIcon />
                </button>
                <button onClick={alignRight} className="p-1.5 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Right">
                  <AlignRightIcon />
                </button>
                <button onClick={alignTop} className="p-1.5 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Top">
                  <AlignTopIcon />
                </button>
                <button onClick={alignVerticalCenters} className="p-1.5 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Vertical Centers">
                  <AlignCenterVerticalIcon />
                </button>
                <button onClick={alignBottom} className="p-1.5 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Bottom">
                  <AlignBottomIcon />
                </button>
              </div>

              {/* Position Inputs: X & Y with Scrubbable Dragging */}
              <div className="grid grid-cols-2 gap-2">
                <ScrubbableNumberInput
                  label="X"
                  value={Math.round(selectedNode.x)}
                  onChange={(val) => updateNode(selectedNode.id, { x: val })}
                />
                <ScrubbableNumberInput
                  label="Y"
                  value={Math.round(selectedNode.y)}
                  onChange={(val) => updateNode(selectedNode.id, { y: val })}
                />
              </div>

              {/* Rotation & Flip Controls */}
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <ScrubbableNumberInput
                    label="∠"
                    value={Math.round(selectedNode.rotation || 0)}
                    onChange={(val) => updateNode(selectedNode.id, { rotation: val })}
                    unit="°"
                  />
                </div>

                <div className="flex items-center gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-zinc-400">
                  <button onClick={flipHorizontal} className="p-1 hover:bg-white/10 hover:text-white rounded" title="Flip Horizontal">
                    <FlipHorizontalIcon />
                  </button>
                  <button onClick={flipVertical} className="p-1 hover:bg-white/10 hover:text-white rounded" title="Flip Vertical">
                    <FlipVerticalIcon />
                  </button>
                </div>
              </div>
            </div>

            {/* SECTION: TYPOGRAPHY (When TextNode is selected) */}
            {selectedNode.type === 'text' && (
              <div className="p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-300">Typography</span>
                  <Type className="w-3.5 h-3.5 text-zinc-400" />
                </div>

                {/* Text Content Editor */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-400">Text</span>
                  <textarea
                    value={(selectedNode as TextNode).text || ''}
                    onChange={(e) => updateNode(selectedNode.id, { text: e.target.value })}
                    rows={2}
                    className="w-full bg-zinc-800/70 border border-white/10 rounded-lg p-2 text-xs text-zinc-100 outline-none focus:border-[#0c8ce9] resize-none"
                    placeholder="Type text..."
                  />
                </div>

                {/* Font Size & Weight */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0c8ce9]">
                    <span className="text-zinc-400 text-[10px] w-8">Size</span>
                    <input
                      type="number"
                      min="6"
                      max="200"
                      value={(selectedNode as TextNode).fontSize || 16}
                      onChange={(e) => updateNode(selectedNode.id, { fontSize: Math.max(6, Number(e.target.value)) })}
                      className="w-full bg-transparent text-right outline-none font-mono text-zinc-100 text-xs"
                    />
                    <span className="text-zinc-400 text-xs ml-0.5">px</span>
                  </div>

                  <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2 py-1.5 focus-within:border-[#0c8ce9]">
                    <select
                      value={(selectedNode as TextNode).fontWeight || 400}
                      onChange={(e) => updateNode(selectedNode.id, { fontWeight: Number(e.target.value) })}
                      className="w-full bg-transparent text-zinc-100 text-xs outline-none cursor-pointer"
                    >
                      <option value={400} className="bg-zinc-800">Regular (400)</option>
                      <option value={500} className="bg-zinc-800">Medium (500)</option>
                      <option value={600} className="bg-zinc-800">Semi-Bold (600)</option>
                      <option value={700} className="bg-zinc-800">Bold (700)</option>
                    </select>
                  </div>
                </div>

                {/* Font Family & Text Alignment */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2 py-1.5 focus-within:border-[#0c8ce9]">
                    <select
                      value={(selectedNode as TextNode).fontFamily || 'Inter, sans-serif'}
                      onChange={(e) => updateNode(selectedNode.id, { fontFamily: e.target.value })}
                      className="w-full bg-transparent text-zinc-100 text-xs outline-none cursor-pointer truncate"
                    >
                      <option value="Inter, sans-serif" className="bg-zinc-800">Inter</option>
                      <option value="Roboto, sans-serif" className="bg-zinc-800">Roboto</option>
                      <option value="'SF Pro Display', sans-serif" className="bg-zinc-800">SF Pro</option>
                      <option value="monospace" className="bg-zinc-800">Monospace</option>
                      <option value="serif" className="bg-zinc-800">Serif</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-0.5 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-xs text-zinc-400">
                    {(['left', 'center', 'right'] as const).map((align) => {
                      const isActive = ((selectedNode as TextNode).textAlign || 'left') === align;
                      return (
                        <button
                          key={align}
                          onClick={() => updateNode(selectedNode.id, { textAlign: align })}
                          className={`py-1 text-[10px] font-medium capitalize rounded transition-colors ${
                            isActive ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                          }`}
                        >
                          {align[0].toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 2: LAYOUT (Auto layout flow, Dimensions W/H, Clip content) */}
            <div className="p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Layout</span>
                <Layout className="w-3.5 h-3.5 text-zinc-400" />
              </div>

              {/* Flow Buttons (None, Vertical, Horizontal, Grid) */}
              {isFrame && (
                <div className="grid grid-cols-4 gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-xs text-zinc-400">
                  {(
                    [
                      { mode: 'none', label: 'None' },
                      { mode: 'vertical', label: '↓ Col' },
                      { mode: 'horizontal', label: '→ Row' },
                      { mode: 'horizontal-wrap', label: '⊞ Grid' },
                    ] as const
                  ).map(({ mode, label }) => {
                    const isActive = ((selectedNode as FrameNode).layoutMode || 'none') === mode;
                    return (
                      <button
                        key={mode}
                        onClick={() => updateNode(selectedNode.id, { layoutMode: mode as any })}
                        className={`py-1 rounded text-center text-[10px] font-medium transition-colors ${
                          isActive
                            ? 'bg-zinc-700 text-white shadow-sm'
                            : 'hover:bg-white/5 hover:text-zinc-200'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Dimensions W & H with Scrubbable Dragging */}
              <div className="grid grid-cols-2 gap-2">
                <ScrubbableNumberInput
                  label="W"
                  value={Math.round(selectedNode.width)}
                  onChange={(val) => updateNode(selectedNode.id, { width: Math.max(1, val) })}
                  min={1}
                />
                <ScrubbableNumberInput
                  label="H"
                  value={Math.round(selectedNode.height)}
                  onChange={(val) => updateNode(selectedNode.id, { height: Math.max(1, val) })}
                  min={1}
                />
              </div>

              {/* Checkbox: Clip Content */}
              {isFrame && (
                <label className="flex items-center gap-2 cursor-pointer mt-1 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={(selectedNode as FrameNode).clipContent ?? true}
                    onChange={(e) => updateNode(selectedNode.id, { clipContent: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-[#0c8ce9]"
                  />
                  <span>Clip content</span>
                </label>
              )}
            </div>

            {/* SECTION 3: APPEARANCE (Opacity & Corner Radius with Horizontal Sliders <--->) */}
            <div className="p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Appearance</span>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Eye className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Opacity with Slider */}
                <ScrubbableNumberInput
                  label="Opacity"
                  value={Math.round((selectedNode.opacity ?? 1) * 100)}
                  onChange={(val) => updateNode(selectedNode.id, { opacity: Math.max(0, Math.min(100, val)) / 100 })}
                  min={0}
                  max={100}
                  unit="%"
                  slider={true}
                />

                {/* Corner radius with Slider */}
                <ScrubbableNumberInput
                  label="Radius"
                  value={getCornerRadii()[0]}
                  onChange={(val) => setUnifiedRadius(val)}
                  min={0}
                  max={200}
                  unit="px"
                  slider={true}
                />
              </div>
            </div>

            {/* SECTION 4: FILL */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Fill</span>
                <button
                  onClick={addFill}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Fill"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {(!selectedNode.fills || selectedNode.fills.length === 0) ? (
                <div className="text-[11px] text-zinc-500 py-1">No fills applied</div>
              ) : (
                selectedNode.fills.map((fill, idx) => (
                  <div key={fill.id || idx} className="flex items-center justify-between gap-2 bg-zinc-800/50 p-1.5 rounded-lg border border-white/5">
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="color"
                        value={fill.color || '#ffffff'}
                        onChange={(e) => updateFill(idx, { color: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer border border-white/20 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={(fill.color || '#FFFFFF').replace('#', '').toUpperCase()}
                        onChange={(e) => updateFill(idx, { color: `#${e.target.value}` })}
                        className="w-20 bg-transparent font-mono text-xs text-zinc-200 outline-none uppercase"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <span className="text-[11px] font-mono">{Math.round((fill.opacity ?? 1) * 100)}%</span>
                      <button
                        onClick={() => updateFill(idx, { visible: !fill.visible })}
                        className="p-1 hover:text-white"
                      >
                        {fill.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-red-400" />}
                      </button>
                      <button
                        onClick={() => removeFill(idx)}
                        className="p-1 hover:text-red-400"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* SECTION 5: STROKE */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Stroke</span>
                <button
                  onClick={addStroke}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Stroke"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {(!selectedNode.strokes || selectedNode.strokes.length === 0) ? (
                <div className="text-[11px] text-zinc-500 py-1">No strokes applied</div>
              ) : (
                selectedNode.strokes.map((stroke, idx) => (
                  <div key={stroke.id || idx} className="flex items-center justify-between gap-2 bg-zinc-800/50 p-1.5 rounded-lg border border-white/5">
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="color"
                        value={stroke.color || '#000000'}
                        onChange={(e) => updateStroke(idx, { color: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer border border-white/20 bg-transparent p-0"
                      />
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={stroke.width || 1}
                        onChange={(e) => updateStroke(idx, { width: Math.max(1, Number(e.target.value)) })}
                        className="w-12 bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-xs text-right font-mono"
                      />
                    </div>
                    <button
                      onClick={() => removeStroke(idx)}
                      className="p-1 text-zinc-400 hover:text-red-400"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* SECTION 6: EFFECTS */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Effects</span>
                <button
                  onClick={() => addEffect('drop-shadow')}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Effect"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {(!selectedNode.effects || selectedNode.effects.length === 0) ? (
                <div className="text-[11px] text-zinc-500 py-1">No effects applied</div>
              ) : (
                selectedNode.effects.map((eff, idx) => (
                  <div key={eff.id || idx} className="flex items-center justify-between bg-zinc-800/50 p-2 rounded-lg border border-white/5 text-xs">
                    <span className="capitalize text-zinc-300">{eff.type.replace('-', ' ')}</span>
                    <button onClick={() => removeEffect(idx)} className="text-zinc-400 hover:text-red-400">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* SECTION 7: LAYOUT GUIDE */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Layout guide</span>
                <button className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* SECTION 8: EXPORT */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Export</span>
                <button
                  onClick={openExport}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Export Selection"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Floating Help Question Mark Pill at Bottom Right */}
      <div className="p-3 flex justify-end shrink-0">
        <button
          onClick={openExport}
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 flex items-center justify-center shadow-lg transition-all"
          title="Help & Shortcuts"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
