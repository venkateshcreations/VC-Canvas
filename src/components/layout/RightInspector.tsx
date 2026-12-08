import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
  Crop,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Underline,
  Strikethrough,
  Move,
  ExternalLink,
  X,
  ArrowUpRight,
  RotateCcw,
  Upload,
  Link2,
  Unlink2,
  ArrowLeftRight,
  LayoutGrid,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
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
  ComponentSetNode,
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
import { FigmaColorPickerModal } from '../inspector/FigmaColorPickerModal';
import { FigmaEffectsMenu } from '../inspector/FigmaEffectsMenu';
import { FigmaLayoutGuideModal } from '../inspector/FigmaLayoutGuideModal';
import { FRAME_PRESETS } from '../../core/layout/framePresets';
import { PrototypeEngine } from '../../core/prototype/PrototypeEngine';
import { ANIMATION_PRESETS } from '../../core/prototype/AnimationPresets';
import { TransformManager } from '../../core/canvas/TransformManager';
import { WindowPlayIcon } from '../prototype/FloatingPreview';
import { FONT_CATALOG, FONT_GROUPS, loadFont, preloadPopularFonts } from '../../core/fonts/FontLibrary';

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

const DistributeHorizontalIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="1" y="2" width="1.5" height="12" rx="0.5" />
    <rect x="13.5" y="2" width="1.5" height="12" rx="0.5" />
    <rect x="6" y="4" width="4" height="8" rx="0.5" />
  </svg>
);

const DistributeVerticalIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
    <rect x="2" y="1" width="12" height="1.5" rx="0.5" />
    <rect x="2" y="13.5" width="12" height="1.5" rx="0.5" />
    <rect x="4" y="6" width="8" height="4" rx="0.5" />
  </svg>
);

const normalizeHex = (color: string): string | null => {
  const trimmed = color.trim();
  const hex = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) return hex.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    const [, r, g, b] = hex;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
};

const collectSelectionColors = (nodes: SceneNode[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];

  const visit = (list: SceneNode[]) => {
    for (const node of list) {
      if (Array.isArray(node.fills)) {
        for (const fill of node.fills) {
          if (fill.visible !== false && fill.color) {
            const norm = normalizeHex(fill.color);
            if (norm && !seen.has(norm)) {
              seen.add(norm);
              result.push(norm);
            }
          }
        }
      }
      if (Array.isArray(node.strokes)) {
        for (const stroke of node.strokes) {
          if (stroke.visible !== false && stroke.color) {
            const norm = normalizeHex(stroke.color);
            if (norm && !seen.has(norm)) {
              seen.add(norm);
              result.push(norm);
            }
          }
        }
      }
      if ('children' in node && Array.isArray(node.children) && node.children.length > 0) {
        visit(node.children);
      }
    }
  };

  visit(nodes);
  return result;
};

interface SelectionColorRowProps {
  hex: string;
  onReplace: (oldHex: string, newHex: string) => void;
}

const SelectionColorRow: React.FC<SelectionColorRowProps> = ({ hex, onReplace }) => {
  const [draft, setDraft] = useState(hex.replace('#', ''));

  useEffect(() => {
    setDraft(hex.replace('#', ''));
  }, [hex]);

  const commitDraft = () => {
    const norm = normalizeHex(draft);
    if (norm && norm !== hex) {
      onReplace(hex, norm);
    } else {
      setDraft(hex.replace('#', ''));
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 bg-zinc-800/50 p-1.5 rounded-lg border border-white/5">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <label
          style={{ backgroundColor: hex }}
          className="relative w-6 h-6 rounded border border-white/20 hover:scale-105 hover:ring-2 hover:ring-blue-400 transition-all shrink-0 shadow-sm cursor-pointer"
          title={`Replace ${hex} across selection`}
        >
          <input
            type="color"
            value={hex}
            onChange={(e) => onReplace(hex, e.target.value.toUpperCase())}
            className="sr-only"
          />
        </label>
        <div className="flex items-center gap-0.5 flex-1 min-w-0">
          <span className="text-[11px] font-mono text-zinc-500">#</span>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value.toUpperCase())}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
                (e.target as HTMLInputElement).blur();
              } else if (e.key === 'Escape') {
                setDraft(hex.replace('#', ''));
                (e.target as HTMLInputElement).blur();
              }
            }}
            maxLength={6}
            className="w-20 bg-transparent font-mono text-xs text-zinc-200 outline-none uppercase"
          />
        </div>
      </div>
    </div>
  );
};

// Scrubbable Number Input with <---> Drag Scrubbing & Hidden Native Spinners
interface ScrubbableNumberInputProps {
  label: React.ReactNode;
  value: number | 'Mixed';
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
  const isMixed = value === 'Mixed';
  const [localVal, setLocalVal] = useState(isMixed ? 'Mixed' : String(Math.round(value)));
  const isDragging = React.useRef(false);
  const startX = React.useRef(0);
  const startVal = React.useRef<number>(isMixed ? 0 : value);

  React.useEffect(() => {
    setLocalVal(value === 'Mixed' ? 'Mixed' : String(Math.round(value)));
  }, [value]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    isDragging.current = true;
    startX.current = e.clientX;
    startVal.current = typeof value === 'number' ? value : 0;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';

    const onPointerMove = (ev: PointerEvent) => {
      if (!isDragging.current) return;
      const dx = ev.clientX - startX.current;
      const factor = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
      let next = startVal.current + Math.round((dx / 2) * factor * step);
      if (min !== undefined) next = Math.max(min, next);
      if (max !== undefined) next = Math.min(max, next);
      onChange(next);
    };

    const onPointerUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const current = typeof value === 'number' ? value : 0;
      const factor = e.shiftKey ? 10 : 1;
      const delta = (e.key === 'ArrowUp' ? 1 : -1) * step * factor;
      let next = current + delta;
      if (min !== undefined) next = Math.max(min, next);
      if (max !== undefined) next = Math.min(max, next);
      onChange(next);
      setLocalVal(String(Math.round(next)));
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
      setLocalVal(value === 'Mixed' ? 'Mixed' : String(Math.round(typeof value === 'number' ? value : 0)));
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
      <div className="flex items-center bg-canvas-bg/50 border border-ui-border rounded-lg px-2 py-1.5 focus-within:border-ui-accent/70 transition-colors group">
        {/* Scrubbable label with horizontal resize cursor & <--> indicator */}
        <div
          onPointerDown={handlePointerDown}
          className="text-ui-muted font-mono text-xs select-none cursor-ew-resize hover:text-ui-text flex items-center gap-1 pr-1.5 shrink-0"
          title="Drag horizontally <---> to increase/decrease (Shift for 10x, Alt for 0.1x)"
        >
          {label}
          <span className="text-[10px] text-ui-muted font-bold tracking-tighter opacity-70 group-hover:opacity-100 group-hover:text-ui-accent transition-opacity">
            &lt;-&gt;
          </span>
        </div>
        <input
          type={isMixed && localVal === 'Mixed' ? 'text' : 'number'}
          min={min}
          max={max}
          step={step}
          value={localVal}
          onFocus={() => {
            if (localVal === 'Mixed') setLocalVal('');
          }}
          onKeyDown={handleKeyDown}
          onChange={handleInputChange}
          onBlur={handleBlur}
          className="w-full bg-transparent text-right outline-none font-mono tabular-nums text-ui-text text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        {unit && !isMixed && <span className="text-ui-muted text-xs ml-0.5 select-none">{unit}</span>}
      </div>

      {/* Visual Slider Bar if slider is enabled */}
      {slider && (
        <div className="flex items-center gap-2 px-1 py-0.5">
          <input
            type="range"
            min={min ?? 0}
            max={max ?? 100}
            step={step}
            value={typeof value === 'number' ? value : 50}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-[#0c8ce9]"
          />
        </div>
      )}
    </div>
  );
};

interface TearOffSectionProps {
  id: string;
  title: string;
  detachedPos?: { x: number; y: number };
  onDetach: (id: string) => void;
  onDock: (id: string) => void;
  onStartDrag: (id: string, e: React.MouseEvent) => void;
  headerRight?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

const TearOffSection: React.FC<TearOffSectionProps> = ({
  id,
  title,
  detachedPos,
  onDetach,
  onDock,
  onStartDrag,
  headerRight,
  className = 'p-3 flex flex-col gap-2.5',
  children,
}) => {
  if (detachedPos) {
    return (
      <>
        <div className="px-3 py-2 border-b border-white/5 flex items-center justify-between gap-2 bg-zinc-900/40">
          <span className="text-[11px] text-zinc-400 italic truncate">
            {title} is floating on canvas
          </span>
          <button
            onClick={() => onDock(id)}
            className="px-2 py-0.5 text-[10px] font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded transition-colors shrink-0"
          >
            Dock Back
          </button>
        </div>
        {typeof document !== 'undefined' &&
          createPortal(
            <div
              style={{ left: detachedPos.x, top: detachedPos.y, width: 280, zIndex: 55 }}
              className="fixed glass-floating animate-vc-pop rounded-xl flex flex-col max-h-[80vh] text-xs text-ui-text"
            >
              <div
                onMouseDown={(e) => onStartDrag(id, e)}
                className="px-3 py-2 border-b border-ui-border flex items-center justify-between cursor-grab active:cursor-grabbing select-none bg-ui-bg/60 rounded-t-xl shrink-0"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Move className="w-3 h-3 text-zinc-400 shrink-0" />
                  <span className="text-[11px] font-semibold text-zinc-200 truncate">{title}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0" onMouseDown={(e) => e.stopPropagation()}>
                  {headerRight}
                  <button
                    onClick={() => onDock(id)}
                    className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                    title="Dock Back to Inspector"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="p-3 flex flex-col gap-2.5 overflow-y-auto custom-scrollbar">
                {children}
              </div>
            </div>,
            document.body
          )}
      </>
    );
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-zinc-300">{title}</span>
        <div className="flex items-center gap-1">
          {headerRight}
          <button
            onClick={() => onDetach(id)}
            className="p-1 text-zinc-500 hover:text-zinc-200 hover:bg-white/10 rounded transition-colors"
            title={`Tear off ${title} onto canvas`}
          >
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
};

export const RightInspector: React.FC = () => {
  const {
    document: doc,
    selectedIds,
    setSelectedIds,
    updateNode,
    updateAutoLayout,
    insertComponentInstance,
    detachSelectedInstance,
    updateComponentProperty,
    openPrototype,
    openPreview,
    presentationMode,
    setPresentationMode,
    openExport,
    addInteraction,
    removeInteraction,
    setStartingFrame,
    viewport,
    setViewport,
    isDarkTheme,
    toggleTheme,
    createComponentFromSelection,
    createComponentSetFromSelection,
    addVariantToSelected,
    updateVariantProperties,
    swapInstanceVariant,
    goToMainComponent,
    resetSelectedInstanceOverrides,
    pushSelectedOverridesToMain,
    swapSelectedInstanceComponent,
    flattenSelected,
    maskSelected,
    activeTool,
    createFrameFromPreset,
    setCanvasBackgroundColor,
    activeInspectorTab,
    setActiveInspectorTab,
    activeInteractionModal,
    setActiveInteractionModal,
    alignSelected,
    distributeSelected,
    tidyUpSelected,
    swapFrameOrientation,
    replaceSelectionColor,
    editingPathNodeId,
    setEditingPathNodeId,
    simplifySelectedPath,
    reverseSelectedPath,
    outlineStrokeSelected,
  } = useDocumentStore();

  const inspectorTab = activeInspectorTab;
  const setInspectorTab = setActiveInspectorTab;
  const [lockAspectRatio, setLockAspectRatio] = useState(false);
  const [simulateFocus, setSimulateFocus] = useState(false);
  const [expandedRadii, setExpandedRadii] = useState(false);
  const [expandedPadding, setExpandedPadding] = useState(false);
  const [isPlayMenuOpen, setIsPlayMenuOpen] = useState(false);
  const playMenuRef = useRef<HTMLDivElement>(null);

  // Figma Popover Modals
  const [activeColorPicker, setActiveColorPicker] = useState<{
    type: 'fill' | 'stroke';
    index: number;
    color: string;
    opacity: number;
  } | null>(null);
  const [isEffectsMenuOpen, setIsEffectsMenuOpen] = useState(false);
  const [effectsMenuIndex, setEffectsMenuIndex] = useState<number | null>(null);
  const [isLayoutGuideOpen, setIsLayoutGuideOpen] = useState(false);
  const [activeLayoutGuide, setActiveLayoutGuide] = useState<{
    type: 'grid' | 'columns' | 'rows';
    size: number;
    color: string;
    opacity: number;
  }>({
    type: 'grid',
    size: 10,
    color: '#FF0000',
    opacity: 10,
  });

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (playMenuRef.current && !playMenuRef.current.contains(e.target as Node)) {
        setIsPlayMenuOpen(false);
      }
    };
    if (isPlayMenuOpen) {
      window.addEventListener('mousedown', handleOutsideClick);
    }
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [isPlayMenuOpen]);

  // Preload popular Google Fonts on mount
  useEffect(() => {
    preloadPopularFonts();
  }, []);

  // Tear-Off Draggable Canvas Panels state & global drag handlers
  const [detachedPanels, setDetachedPanels] = useState<Record<string, { x: number; y: number }>>({});
  const draggingPanelRef = useRef<{
    id: string;
    startMouseX: number;
    startMouseY: number;
    startPanelX: number;
    startPanelY: number;
  } | null>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const drag = draggingPanelRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startMouseX;
      const dy = e.clientY - drag.startMouseY;
      const nextX = Math.max(8, Math.min(window.innerWidth - 288, drag.startPanelX + dx));
      const nextY = Math.max(8, Math.min(window.innerHeight - 60, drag.startPanelY + dy));
      setDetachedPanels((prev) => {
        if (!prev[drag.id]) return prev;
        return { ...prev, [drag.id]: { x: nextX, y: nextY } };
      });
    };
    const handleMouseUp = () => {
      draggingPanelRef.current = null;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleDetachPanel = (id: string) => {
    setDetachedPanels((prev) => {
      if (prev[id]) return prev;
      const count = Object.keys(prev).length;
      return {
        ...prev,
        [id]: {
          x: Math.max(24, window.innerWidth - 560 - (count % 3) * 24),
          y: Math.min(window.innerHeight - 240, 100 + (count % 5) * 36),
        },
      };
    });
  };

  const handleDockPanel = (id: string) => {
    setDetachedPanels((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleStartPanelDrag = (id: string, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const pos = detachedPanels[id];
    if (!pos) return;
    draggingPanelRef.current = {
      id,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPanelX: pos.x,
      startPanelY: pos.y,
    };
  };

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

  const selectedNodes = selectedIds
    .map((id) => findNode(activePage.nodes, id))
    .filter((n): n is SceneNode => n !== null);

  const isMulti = selectedNodes.length > 1;
  const isSingle = selectedNodes.length === 1;
  const hasSelection = selectedNodes.length > 0;
  const primaryNode = selectedNodes[0] || null;

  const handleAddDefaultClickInteraction = () => {
    if (!primaryNode) return;
    const defaultTargetFrameId =
      allFrames.find((f) => f.id !== primaryNode.id && f.id !== primaryNode.parentId)?.id ||
      allFrames[0]?.id;
    const newInteraction: PrototypeInteraction = {
      id: `interaction_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      trigger: 'click',
      action: 'navigate',
      targetFrameId: defaultTargetFrameId,
      transition: 'smart-animate',
      duration: 300,
      easing: 'ease-out',
    };
    addInteraction(primaryNode.id, newInteraction);
    setActiveInteractionModal({
      sourceNodeId: primaryNode.id,
      interactionId: newInteraction.id,
      screenX: window.innerWidth - 320,
      screenY: 120,
    });
  };
  const selectedNode = isSingle ? primaryNode : null;

  const textNodes = selectedNodes.filter((n) => n.type === 'text') as TextNode[];
  const hasTextNodes = textNodes.length > 0;

  const getCollectiveBounds = (): { x: number; y: number; width: number; height: number } | null => {
    if (selectedNodes.length === 0) return null;
    return TransformManager.getCollectiveBounds(selectedNodes);
  };

  // Alignment Handlers (Supports both Single and Multiple Selected Layers)
  const alignLeft = () => {
    if (isSingle && primaryNode) {
      const parent = primaryNode.parentId ? findNode(activePage.nodes, primaryNode.parentId) : null;
      updateNode(primaryNode.id, { x: parent ? parent.x : 0 });
    } else if (isMulti) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      for (const n of selectedNodes) {
        updateNode(n.id, { x: bounds.x });
      }
    }
  };

  const alignHorizontalCenters = () => {
    if (isSingle && primaryNode) {
      const parent = primaryNode.parentId ? findNode(activePage.nodes, primaryNode.parentId) : null;
      if (parent) {
        updateNode(primaryNode.id, { x: Math.round(parent.x + (parent.width - primaryNode.width) / 2) });
      }
    } else if (isMulti) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      const centerX = bounds.x + bounds.width / 2;
      for (const n of selectedNodes) {
        updateNode(n.id, { x: Math.round(centerX - n.width / 2) });
      }
    }
  };

  const alignRight = () => {
    if (isSingle && primaryNode) {
      const parent = primaryNode.parentId ? findNode(activePage.nodes, primaryNode.parentId) : null;
      if (parent) {
        updateNode(primaryNode.id, { x: Math.round(parent.x + parent.width - primaryNode.width) });
      }
    } else if (isMulti) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      const rightEdge = bounds.x + bounds.width;
      for (const n of selectedNodes) {
        updateNode(n.id, { x: Math.round(rightEdge - n.width) });
      }
    }
  };

  const alignTop = () => {
    if (isSingle && primaryNode) {
      const parent = primaryNode.parentId ? findNode(activePage.nodes, primaryNode.parentId) : null;
      updateNode(primaryNode.id, { y: parent ? parent.y : 0 });
    } else if (isMulti) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      for (const n of selectedNodes) {
        updateNode(n.id, { y: bounds.y });
      }
    }
  };

  const alignVerticalCenters = () => {
    if (isSingle && primaryNode) {
      const parent = primaryNode.parentId ? findNode(activePage.nodes, primaryNode.parentId) : null;
      if (parent) {
        updateNode(primaryNode.id, { y: Math.round(parent.y + (parent.height - primaryNode.height) / 2) });
      }
    } else if (isMulti) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      const centerY = bounds.y + bounds.height / 2;
      for (const n of selectedNodes) {
        updateNode(n.id, { y: Math.round(centerY - n.height / 2) });
      }
    }
  };

  const alignBottom = () => {
    if (isSingle && primaryNode) {
      const parent = primaryNode.parentId ? findNode(activePage.nodes, primaryNode.parentId) : null;
      if (parent) {
        updateNode(primaryNode.id, { y: Math.round(parent.y + parent.height - primaryNode.height) });
      }
    } else if (isMulti) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      const bottomEdge = bounds.y + bounds.height;
      for (const n of selectedNodes) {
        updateNode(n.id, { y: Math.round(bottomEdge - n.height) });
      }
    }
  };

  const distributeHorizontalSpacing = () => {
    if (selectedNodes.length < 3) return;
    const sorted = [...selectedNodes].sort((a, b) => a.x - b.x);
    const minX = sorted[0].x;
    const maxX = sorted[sorted.length - 1].x + sorted[sorted.length - 1].width;
    const totalNodeWidth = sorted.reduce((sum, n) => sum + n.width, 0);
    const availableSpace = (maxX - minX) - totalNodeWidth;
    const gap = availableSpace / (sorted.length - 1);
    let curX = minX;
    for (const n of sorted) {
      updateNode(n.id, { x: Math.round(curX) });
      curX += n.width + gap;
    }
  };

  const distributeVerticalSpacing = () => {
    if (selectedNodes.length < 3) return;
    const sorted = [...selectedNodes].sort((a, b) => a.y - b.y);
    const minY = sorted[0].y;
    const maxY = sorted[sorted.length - 1].y + sorted[sorted.length - 1].height;
    const totalNodeHeight = sorted.reduce((sum, n) => sum + n.height, 0);
    const availableSpace = (maxY - minY) - totalNodeHeight;
    const gap = availableSpace / (sorted.length - 1);
    let curY = minY;
    for (const n of sorted) {
      updateNode(n.id, { y: Math.round(curY) });
      curY += n.height + gap;
    }
  };

  const flipHorizontal = () => {
    for (const n of selectedNodes) {
      const curRot = n.rotation || 0;
      updateNode(n.id, { rotation: (180 - curRot) % 360 });
    }
  };

  const flipVertical = () => {
    for (const n of selectedNodes) {
      const curRot = n.rotation || 0;
      updateNode(n.id, { rotation: (360 - curRot) % 360 });
    }
  };

  // Mixed vs Unified Values Computation
  const allSameX = selectedNodes.length > 0 && selectedNodes.every((n) => Math.round(n.x) === Math.round(selectedNodes[0].x));
  const displayX = allSameX ? Math.round(selectedNodes[0].x) : 'Mixed';

  const allSameY = selectedNodes.length > 0 && selectedNodes.every((n) => Math.round(n.y) === Math.round(selectedNodes[0].y));
  const displayY = allSameY ? Math.round(selectedNodes[0].y) : 'Mixed';

  const allSameW = selectedNodes.length > 0 && selectedNodes.every((n) => Math.round(n.width) === Math.round(selectedNodes[0].width));
  const displayW = allSameW ? Math.round(selectedNodes[0].width) : 'Mixed';

  const allSameH = selectedNodes.length > 0 && selectedNodes.every((n) => Math.round(n.height) === Math.round(selectedNodes[0].height));
  const displayH = allSameH ? Math.round(selectedNodes[0].height) : 'Mixed';

  const allSameRot = selectedNodes.length > 0 && selectedNodes.every((n) => Math.round(n.rotation || 0) === Math.round(selectedNodes[0].rotation || 0));
  const displayRot = allSameRot ? Math.round(selectedNodes[0].rotation || 0) : 'Mixed';

  const allSameOpacity = selectedNodes.length > 0 && selectedNodes.every((n) => Math.round((n.opacity ?? 1) * 100) === Math.round((selectedNodes[0].opacity ?? 1) * 100));
  const displayOpacity = allSameOpacity ? Math.round((selectedNodes[0].opacity ?? 1) * 100) : 'Mixed';

  const getRadiusOfNode = (n: SceneNode): number => {
    const r = (n as any).cornerRadius;
    if (Array.isArray(r)) return r[0] || 0;
    return typeof r === 'number' ? r : 0;
  };
  const allSameRadius = selectedNodes.length > 0 && selectedNodes.every((n) => getRadiusOfNode(n) === getRadiusOfNode(selectedNodes[0]));
  const displayRadius = allSameRadius ? getRadiusOfNode(selectedNodes[0]) : 'Mixed';

  const handleUpdateX = (newX: number) => {
    if (selectedNodes.length === 1) {
      updateNode(selectedNodes[0].id, { x: newX });
    } else if (selectedNodes.length > 1) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      const deltaX = newX - bounds.x;
      for (const n of selectedNodes) {
        updateNode(n.id, { x: Math.round(n.x + deltaX) });
      }
    }
  };

  const handleUpdateY = (newY: number) => {
    if (selectedNodes.length === 1) {
      updateNode(selectedNodes[0].id, { y: newY });
    } else if (selectedNodes.length > 1) {
      const bounds = getCollectiveBounds();
      if (!bounds) return;
      const deltaY = newY - bounds.y;
      for (const n of selectedNodes) {
        updateNode(n.id, { y: Math.round(n.y + deltaY) });
      }
    }
  };

  const handleUpdateW = (newW: number) => {
    const clampedW = Math.max(1, newW);
    for (const n of selectedNodes) {
      if (lockAspectRatio && n.width > 0) {
        const nextH = Math.max(1, Math.round(clampedW * (n.height / n.width)));
        updateNode(n.id, { width: clampedW, height: nextH });
      } else {
        updateNode(n.id, { width: clampedW });
      }
    }
  };

  const handleUpdateH = (newH: number) => {
    const clampedH = Math.max(1, newH);
    for (const n of selectedNodes) {
      if (lockAspectRatio && n.height > 0) {
        const nextW = Math.max(1, Math.round(clampedH * (n.width / n.height)));
        updateNode(n.id, { width: nextW, height: clampedH });
      } else {
        updateNode(n.id, { height: clampedH });
      }
    }
  };

  const handleUpdateRot = (newRot: number) => {
    for (const n of selectedNodes) {
      updateNode(n.id, { rotation: newRot });
    }
  };

  const handleUpdateOpacity = (val: number) => {
    const norm = Math.max(0, Math.min(100, val)) / 100;
    for (const n of selectedNodes) {
      updateNode(n.id, { opacity: norm });
    }
  };

  const handleUpdateRadius = (val: number) => {
    const clamped = Math.max(0, val);
    for (const n of selectedNodes) {
      updateNode(n.id, { cornerRadius: clamped } as any);
    }
  };

  // Typography helpers
  const primaryText = textNodes[0] || null;
  const allSameFontSize = textNodes.length > 0 && textNodes.every((t) => t.fontSize === primaryText.fontSize);
  const displayFontSize = allSameFontSize && primaryText ? primaryText.fontSize : 'Mixed';
  const displayFontFamily = primaryText?.fontFamily || 'Inter, sans-serif';
  const matchedFont = FONT_CATALOG.find(
    (f) =>
      f.family === displayFontFamily ||
      f.name.toLowerCase() === displayFontFamily.split(',')[0].replace(/['"]/g, '').trim().toLowerCase()
  );
  const selectFontValue = matchedFont ? matchedFont.family : displayFontFamily;

  useEffect(() => {
    if (primaryText?.fontFamily) {
      loadFont(primaryText.fontFamily);
    }
  }, [primaryText?.fontFamily]);
  const displayFontWeight = primaryText?.fontWeight || 400;
  const displayTextAlign = primaryText?.textAlign || 'left';
  const displayLineHeight = primaryText?.lineHeight ?? 0;
  const displayLetterSpacing = primaryText?.letterSpacing ?? 0;
  const displayParagraphSpacing = primaryText?.paragraphSpacing ?? 0;
  const displayTextDecoration = primaryText?.textDecoration || 'none';
  const displayTextCase = primaryText?.textCase || 'none';
  const displayVerticalAlign = primaryText?.verticalAlign || 'top';
  const displayAutoResize = primaryText?.autoResize || 'auto-width';

  const handleUpdateTextProps = (updates: Partial<TextNode>) => {
    for (const tn of textNodes) {
      updateNode(tn.id, updates);
    }
  };

  // Fills Analysis across selection
  const allFillsMatch = selectedNodes.length > 0 && (() => {
    const firstFills = selectedNodes[0].fills || [];
    if (firstFills.length === 0) {
      return selectedNodes.every((n) => !n.fills || n.fills.length === 0);
    }
    return selectedNodes.every((n) => {
      const f = n.fills || [];
      return f.length === firstFills.length && f.every((fill, i) => fill.color === firstFills[i]?.color);
    });
  })();

  // Helper for Fills
  const addFill = () => {
    if (selectedNodes.length === 0) return;
    const newFill: PaintStyle = {
      id: `f_${Date.now()}`,
      type: 'solid',
      color: '#0d99ff',
      opacity: 1,
      visible: true,
    };
    for (const n of selectedNodes) {
      updateNode(n.id, { fills: [...(n.fills || []), newFill] });
    }
  };

  const updateFill = (index: number, updates: Partial<PaintStyle>) => {
    for (const n of selectedNodes) {
      const fills = [...(n.fills || [])];
      if (fills[index]) {
        fills[index] = { ...fills[index], ...updates };
        updateNode(n.id, { fills });
      }
    }
  };

  const removeFill = (index: number) => {
    for (const n of selectedNodes) {
      const fills = (n.fills || []).filter((_, i) => i !== index);
      updateNode(n.id, { fills });
    }
  };

  // Helper for Strokes
  const addStroke = () => {
    if (selectedNodes.length === 0) return;
    const newStroke: StrokeStyle = {
      id: `s_${Date.now()}`,
      color: '#000000',
      width: 1,
      align: 'inside',
      style: 'solid',
      opacity: 1,
      visible: true,
    };
    for (const n of selectedNodes) {
      updateNode(n.id, { strokes: [...(n.strokes || []), newStroke] });
    }
  };

  const updateStroke = (index: number, updates: Partial<StrokeStyle>) => {
    for (const n of selectedNodes) {
      const strokes = [...(n.strokes || [])];
      if (strokes[index]) {
        strokes[index] = { ...strokes[index], ...updates };
        updateNode(n.id, { strokes });
      }
    }
  };

  const removeStroke = (index: number) => {
    for (const n of selectedNodes) {
      const strokes = (n.strokes || []).filter((_, i) => i !== index);
      updateNode(n.id, { strokes });
    }
  };

  // Helper for Effects
  const addEffect = (type: any = 'drop-shadow') => {
    if (selectedNodes.length === 0) return;
    const newEffect: EffectStyle = {
      id: `eff_${Date.now()}`,
      type: type as any,
      color: type === 'inner-shadow' ? 'rgba(0, 0, 0, 0.35)' : 'rgba(0, 0, 0, 0.4)',
      x: 0,
      y: 4,
      blur: 12,
      spread: 0,
      visible: true,
    };
    for (const n of selectedNodes) {
      updateNode(n.id, { effects: [...(n.effects || []), newEffect] });
    }
  };

  const updateEffect = (index: number, updates: Partial<EffectStyle>) => {
    for (const n of selectedNodes) {
      const effects = [...(n.effects || [])];
      if (effects[index]) {
        effects[index] = { ...effects[index], ...updates };
        updateNode(n.id, { effects });
      }
    }
  };

  const removeEffect = (index: number) => {
    for (const n of selectedNodes) {
      const effects = (n.effects || []).filter((_, i) => i !== index);
      updateNode(n.id, { effects });
    }
  };

  // Corner radii
  const getCornerRadii = (): [number, number, number, number] => {
    if (!primaryNode) return [0, 0, 0, 0];
    const r = (primaryNode as any).cornerRadius;
    if (Array.isArray(r) && r.length === 4) {
      return [Number(r[0]) || 0, Number(r[1]) || 0, Number(r[2]) || 0, Number(r[3]) || 0];
    }
    const n = Number(r || 0);
    return [n, n, n, n];
  };

  const setUnifiedRadius = (val: number) => {
    handleUpdateRadius(val);
  };

  const isRect = primaryNode?.type === 'rectangle';
  const isPoly = primaryNode?.type === 'polygon';
  const isStar = primaryNode?.type === 'star';
  const isPath = primaryNode?.type === 'path';
  const isArrow = primaryNode?.type === 'arrow';
  const isText = primaryNode?.type === 'text';
  const isImage = primaryNode?.type === 'image';
  const isFrame = primaryNode?.type === 'frame';
  const isCompSet = primaryNode?.type === 'component-set';
  const isComp = primaryNode?.type === 'component';
  const isInst = primaryNode?.type === 'instance';

  return (
    <aside className="w-72 glass-panel border-l border-ui-border flex flex-col select-none text-xs text-ui-text z-30 h-full relative font-sans">
      {/* 1. TOP HEADER (Avatar, Play, Share) */}
      <div className="h-11 px-3 border-b border-ui-border flex items-center justify-between shrink-0 bg-ui-bg/60">
        {/* User avatar badge */}
        <div className="flex items-center gap-1.5 cursor-pointer">
          <div className="w-6 h-6 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-[11px] shadow-sm">
            V
          </div>
          <ChevronDown className="w-3 h-3 text-ui-muted" />
        </div>

        {/* Action buttons (Play & Share) */}
        <div className="flex items-center gap-2">
          {/* Play / Preview Split Button with Dropdown */}
          <div className="relative" ref={playMenuRef}>
            <div className="flex items-center bg-ui-panel/80 border border-ui-border rounded-lg overflow-hidden hover:bg-ui-hover transition-colors">
              <button
                onClick={() => {
                  if (presentationMode === 'present') {
                    openPrototype();
                  } else {
                    openPreview();
                  }
                }}
                className="p-1.5 px-2 text-ui-text flex items-center gap-1 transition-colors"
                title={
                  presentationMode === 'present'
                    ? 'Present Prototype (Ctrl+Alt+Enter)'
                    : 'Preview Prototype (Shift+Space)'
                }
              >
                {presentationMode === 'present' ? (
                  <Play className="w-3.5 h-3.5 fill-transparent stroke-[1.8]" />
                ) : (
                  <WindowPlayIcon className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => setIsPlayMenuOpen((prev) => !prev)}
                className={`p-1.5 border-l border-ui-border text-ui-muted hover:text-ui-text transition-colors ${
                  isPlayMenuOpen ? 'bg-ui-hover text-ui-accent' : ''
                }`}
                title="Presentation options"
              >
                <ChevronDown className={`w-2.5 h-2.5 transition-transform ${isPlayMenuOpen ? 'rotate-180 text-ui-accent' : ''}`} />
              </button>
            </div>

            {/* Dropdown Menu */}
            {isPlayMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-56 glass-floating animate-vc-pop rounded-xl p-1.5 text-xs select-none z-50 font-sans">
                {/* Present Option */}
                <button
                  onClick={() => {
                    setPresentationMode('present');
                    setIsPlayMenuOpen(false);
                    openPrototype();
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-between rounded-lg transition-colors text-left ${
                    presentationMode === 'present'
                      ? 'bg-ui-accent text-white font-medium'
                      : 'text-ui-text hover:bg-ui-hover'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 flex items-center justify-center">
                      {presentationMode === 'present' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <Play className="w-3.5 h-3.5 fill-transparent stroke-[1.8]" />
                    <span>Present</span>
                  </div>
                  <span className={`text-[11px] font-mono ${presentationMode === 'present' ? 'text-white/80' : 'text-ui-muted'}`}>
                    Ctrl+Alt+⏎
                  </span>
                </button>

                {/* Preview Option */}
                <button
                  onClick={() => {
                    setPresentationMode('preview');
                    setIsPlayMenuOpen(false);
                    openPreview();
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-between rounded-lg transition-colors text-left mt-0.5 ${
                    presentationMode === 'preview'
                      ? 'bg-ui-accent text-white font-medium'
                      : 'text-ui-text hover:bg-ui-hover'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 flex items-center justify-center">
                      {presentationMode === 'preview' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <WindowPlayIcon className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </div>
                  <span className={`text-[11px] font-mono ${presentationMode === 'preview' ? 'text-white/80' : 'text-ui-muted'}`}>
                    ⇧Space
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Primary Share button */}
          <button
            onClick={openExport}
            className="px-3 py-1 studio-btn-primary font-semibold rounded-lg text-xs"
          >
            Share
          </button>
        </div>
      </div>

      {/* 2. TABS ROW: Segmented Pill Control (Design | Prototype) & Zoom dropdown */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 border-b border-ui-border bg-ui-bg/60 text-xs shrink-0">
        <div className="flex-1 flex items-center gap-1 bg-canvas-bg/70 p-1 rounded-xl border border-ui-border">
          <button
            onClick={() => setInspectorTab('design')}
            className={`flex-1 py-1 rounded-lg font-medium transition-all duration-150 ${
              inspectorTab === 'design'
                ? 'bg-ui-panel text-ui-text shadow-sm'
                : 'text-ui-muted hover:text-ui-text'
            }`}
          >
            Design
          </button>
          <button
            onClick={() => setInspectorTab('prototype')}
            className={`flex-1 py-1 rounded-lg font-medium transition-all duration-150 ${
              inspectorTab === 'prototype'
                ? 'bg-ui-panel text-ui-text shadow-sm'
                : 'text-ui-muted hover:text-ui-text'
            }`}
          >
            Prototype
          </button>
        </div>

        {/* Zoom selector e.g. 38% ⌵ */}
        <div className="flex items-center gap-1 bg-canvas-bg/50 border border-ui-border rounded-lg px-2 py-1 text-ui-muted hover:text-ui-text cursor-pointer text-[11px] shrink-0">
          <select
            value={Math.round(viewport.zoom * 100)}
            onChange={(e) => setViewport({ zoom: Number(e.target.value) / 100 })}
            className="bg-transparent outline-none cursor-pointer text-ui-text font-mono tabular-nums text-[11px]"
          >
            <option value="25" className="bg-ui-panel text-ui-text">25%</option>
            <option value="38" className="bg-ui-panel text-ui-text">38%</option>
            <option value="50" className="bg-ui-panel text-ui-text">50%</option>
            <option value="75" className="bg-ui-panel text-ui-text">75%</option>
            <option value="100" className="bg-ui-panel text-ui-text">100%</option>
            <option value="150" className="bg-ui-panel text-ui-text">150%</option>
            <option value="200" className="bg-ui-panel text-ui-text">200%</option>
          </select>
        </div>
      </div>

      {/* 3. INSPECTOR BODY */}
      <div className="flex-1 overflow-y-auto divide-y divide-ui-border">
        {!hasSelection ? (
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
                            className="flex items-center justify-between p-2 rounded-xl bg-ui-bg/70 hover:bg-ui-hover border border-ui-border transition-colors text-left"
                          >
                            <span className="text-xs text-ui-text font-medium">{preset.name}</span>
                            <span className="text-[10px] font-mono tabular-nums text-ui-muted">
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
                <div className="p-3 rounded-xl bg-ui-bg/70 border border-ui-border flex flex-col gap-2.5 shadow-sm">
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
          <TearOffSection
            id="prototype"
            title="Prototype"
            detachedPos={detachedPanels['prototype']}
            onDetach={handleDetachPanel}
            onDock={handleDockPanel}
            onStartDrag={handleStartPanelDrag}
            className="p-3.5 flex flex-col gap-3"
            headerRight={
              <button
                onClick={handleAddDefaultClickInteraction}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-white/5 transition-colors"
                title="Add Interaction (+)"
              >
                <Plus className="w-4 h-4" />
              </button>
            }
          >
            {/* Prominent Quick Action Bar: Present & Preview */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => openPrototype()}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#0c8ce9] hover:bg-[#0d99ff] text-white font-medium text-[11px] shadow-sm transition-colors"
                title="Present Prototype (Ctrl+Alt+Enter)"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="truncate">Present</span>
              </button>
              <button
                onClick={() => openPreview()}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-200 hover:text-white font-medium text-[11px] transition-colors"
                title="Preview (Shift+Space)"
              >
                <WindowPlayIcon className="w-3.5 h-3.5" />
                <span className="truncate">Preview</span>
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-zinc-500 px-0.5 -mt-1.5">
              <span>Present: <kbd className="font-mono text-zinc-400">Ctrl+Alt+Enter</kbd></span>
              <span>Preview: <kbd className="font-mono text-zinc-400">Shift+Space</kbd></span>
            </div>

            <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
              Interactions
            </div>

            {primaryNode && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-zinc-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#0c8ce9]" />
                    One-Click Animation Presets
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ANIMATION_PRESETS.filter((p) =>
                    ['hover-lift', 'spring-pop', 'gentle-fade', 'slide-reveal'].includes(p.id)
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        const newInteraction: PrototypeInteraction = {
                          id: `interaction_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                          trigger: preset.trigger,
                          action: 'navigate',
                          targetFrameId: allFrames[0]?.id,
                          transition: preset.transition,
                          duration: preset.duration,
                          easing: preset.easing,
                          ...(preset.direction ? { direction: preset.direction } : {}),
                          ...(preset.delay !== undefined ? { delay: preset.delay } : {}),
                        };
                        addInteraction(primaryNode.id, newInteraction);
                      }}
                      title={`${preset.description} (${preset.trigger} · ${preset.duration}ms)`}
                      className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-zinc-800/70 hover:bg-zinc-700/90 border border-white/10 hover:border-[#0c8ce9]/60 text-[11px] text-zinc-200 hover:text-white transition-all text-left"
                    >
                      <span className="truncate font-medium">{preset.name}</span>
                      <span className="text-[9px] font-mono text-zinc-400 ml-1 shrink-0">{preset.duration}ms</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(!primaryNode || !primaryNode.interactions || primaryNode.interactions.length === 0) ? (
              <div className="p-3.5 rounded-lg bg-zinc-800/40 border border-white/10 flex flex-col gap-2.5 text-center">
                {primaryNode ? (
                  <>
                    <div className="text-[11px] text-zinc-300 font-medium">
                      Wire this layer to another screen
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Add a click trigger below, pick an animation preset, or drag the blue prototype handle on the canvas to link to a target frame.
                    </p>
                    <button
                      onClick={handleAddDefaultClickInteraction}
                      className="w-full py-1.5 px-3 rounded-lg bg-[#0c8ce9]/20 hover:bg-[#0c8ce9]/30 border border-[#0c8ce9]/50 text-[#38bdf8] hover:text-white font-medium text-xs flex items-center justify-center transition-colors"
                    >
                      <span>+ Add Click Interaction</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Select any frame, button, or layer on the canvas to add click interactions, or press <kbd className="px-1 py-0.5 bg-zinc-800 rounded text-zinc-300 font-mono text-[10px]">Ctrl+Alt+Enter</kbd> to present your prototype.
                  </p>
                )}
              </div>
            ) : (
              primaryNode.interactions.map((interaction, idx) => (
                <div
                  key={interaction.id}
                  onClick={() => {
                    setActiveInteractionModal({
                      sourceNodeId: primaryNode.id,
                      interactionId: interaction.id,
                      screenX: window.innerWidth - 320,
                      screenY: 120,
                    });
                  }}
                  className="p-2.5 rounded-lg bg-zinc-800/60 hover:bg-zinc-800/90 border border-white/10 hover:border-blue-500/50 flex flex-col gap-2 cursor-pointer transition-all shadow-sm group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      <span className="font-semibold text-blue-400 text-[11px]">
                        {interaction.trigger === 'click'
                          ? 'On click'
                          : interaction.trigger === 'hover'
                          ? 'While hovering'
                          : interaction.trigger === 'drag'
                          ? 'On drag'
                          : interaction.trigger === 'while-pressing'
                          ? 'While pressing'
                          : interaction.trigger === 'after-delay'
                          ? 'After delay'
                          : interaction.trigger}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeInteraction(primaryNode.id, interaction.id);
                        }}
                        className="text-zinc-500 hover:text-red-400 p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete Interaction"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-300">
                    <span className="text-zinc-400 capitalize">
                      {interaction.action === 'change-to'
                        ? 'Change to'
                        : interaction.action === 'scroll-to'
                        ? 'Scroll to'
                        : interaction.action === 'open-overlay'
                        ? 'Open overlay'
                        : interaction.action === 'back'
                        ? 'Back'
                        : 'Navigate to'}:
                    </span>
                    <span className="font-medium text-white max-w-[150px] truncate">
                      {interaction.action === 'back'
                        ? 'Previous screen'
                        : allFrames.find((f) => f.id === (interaction.targetFrameId || interaction.targetNodeId))?.name ||
                          interaction.targetVariantId ||
                          interaction.targetNodeId ||
                          'None'}
                    </span>
                  </div>
                </div>
              ))
            )}

            {/* Scroll Behavior (Figma Prototyping) */}
            {primaryNode && (isFrame || primaryNode.parentId) && (
              <div className="pt-2 border-t border-white/10 flex flex-col gap-2.5">
                <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Scroll Behavior
                </div>

                {isFrame && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-zinc-400 font-medium">Overflow scrolling</span>
                    <select
                      value={(primaryNode as FrameNode).overflowScrolling || 'none'}
                      onChange={(e) =>
                        updateNode(primaryNode.id, {
                          overflowScrolling: e.target.value as 'none' | 'vertical' | 'horizontal' | 'both',
                        } as any)
                      }
                      className="w-full bg-zinc-800/70 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#0c8ce9] cursor-pointer"
                    >
                      <option value="none" className="bg-zinc-800">No scrolling</option>
                      <option value="vertical" className="bg-zinc-800">Vertical</option>
                      <option value="horizontal" className="bg-zinc-800">Horizontal</option>
                      <option value="both" className="bg-zinc-800">Both directions</option>
                    </select>
                  </div>
                )}

                {primaryNode.parentId && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-zinc-400 font-medium">Position</span>
                    <select
                      value={primaryNode.scrollBehavior || 'scrolls'}
                      onChange={(e) =>
                        updateNode(primaryNode.id, {
                          scrollBehavior: e.target.value as 'scrolls' | 'fixed' | 'sticky',
                        } as any)
                      }
                      className="w-full bg-zinc-800/70 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#0c8ce9] cursor-pointer"
                    >
                      <option value="scrolls" className="bg-zinc-800">Scrolls with parent</option>
                      <option value="fixed" className="bg-zinc-800">Fixed (stay in place)</option>
                      <option value="sticky" className="bg-zinc-800">Sticky (stop at top edge)</option>
                    </select>
                  </div>
                )}
              </div>
            )}
          </TearOffSection>
        ) : (
          /* Design Tab (Exact Match to Figma Snapshot - Both Single and Multi Selection Active) */
          <>
            {/* Header: Layer Type or Multi-Selection Count & Tools */}
            <div className="h-10 px-3 flex items-center justify-between bg-[#212124] border-b border-white/5">
              <div className="flex items-center gap-1.5 font-semibold text-zinc-100">
                {isMulti ? (
                  <span className="text-xs font-semibold">{selectedNodes.length} selected</span>
                ) : (
                  <>
                    <span className="capitalize">{primaryNode?.type || 'Layer'}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 text-zinc-400">
                {isMulti ? (
                  <>
                    <button
                      onClick={flattenSelected}
                      className="p-1 rounded hover:bg-white/10 hover:text-white"
                      title="Boolean Union / Flatten (Ctrl+E)"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={createComponentSetFromSelection}
                      className="p-1 rounded hover:bg-white/10 hover:text-purple-400"
                      title="Combine as Variants"
                    >
                      <Component className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={maskSelected}
                      className="p-1 rounded hover:bg-white/10 hover:text-white"
                      title="Use as Mask (Ctrl+Alt+M)"
                    >
                      <Crop className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={createComponentFromSelection}
                      className="p-1 rounded hover:bg-white/10 hover:text-purple-400"
                      title="Create Component"
                    >
                      <Component className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={maskSelected}
                      className={`p-1 rounded hover:bg-white/10 ${primaryNode?.isMask ? 'text-emerald-400 bg-emerald-500/15' : 'hover:text-white'}`}
                      title={primaryNode?.isMask ? 'Remove Mask (Ctrl+Alt+M)' : 'Use as Mask (Ctrl+Alt+M)'}
                    >
                      <Crop className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  onClick={toggleTheme}
                  className="p-1 rounded hover:bg-white/10 hover:text-amber-400"
                  title="Toggle Theme"
                >
                  {isDarkTheme ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Align & Arrange Quick Bar */}
            {hasSelection && (
              <div className="px-3 py-2 border-b border-white/5 flex items-center justify-between gap-1 bg-[#1e1e21]">
                <div className="flex items-center gap-0.5 text-zinc-400">
                  <button
                    onClick={() => alignSelected('left')}
                    className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                    title="Align Left"
                  >
                    <AlignLeftIcon />
                  </button>
                  <button
                    onClick={() => alignSelected('hcenter')}
                    className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                    title="Align Horizontal Center (Alt+H)"
                  >
                    <AlignCenterHorizontalIcon />
                  </button>
                  <button
                    onClick={() => alignSelected('right')}
                    className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                    title="Align Right"
                  >
                    <AlignRightIcon />
                  </button>
                  <button
                    onClick={() => alignSelected('top')}
                    className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                    title="Align Top"
                  >
                    <AlignTopIcon />
                  </button>
                  <button
                    onClick={() => alignSelected('vcenter')}
                    className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                    title="Align Vertical Center (Alt+V)"
                  >
                    <AlignCenterVerticalIcon />
                  </button>
                  <button
                    onClick={() => alignSelected('bottom')}
                    className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                    title="Align Bottom"
                  >
                    <AlignBottomIcon />
                  </button>
                </div>
                {isMulti && (
                  <div className="flex items-center gap-0.5 text-zinc-400 pl-1 border-l border-white/10">
                    <button
                      onClick={() => distributeSelected('horizontal')}
                      className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                      title="Distribute Horizontal"
                    >
                      <DistributeHorizontalIcon />
                    </button>
                    <button
                      onClick={() => distributeSelected('vertical')}
                      className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                      title="Distribute Vertical"
                    >
                      <DistributeVerticalIcon />
                    </button>
                    <button
                      onClick={tidyUpSelected}
                      className="p-1.5 rounded hover:bg-white/10 hover:text-white transition-colors"
                      title="Tidy Up (Ctrl+Alt+Shift+T)"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Quick Multi-Selection Action: Combine as variants */}
            {isMulti && (
              <div className="p-2.5 bg-purple-950/20 border-b border-purple-500/20 flex items-center justify-between">
                <span className="text-[11px] text-purple-300 font-medium">Component Variants</span>
                <button
                  onClick={createComponentSetFromSelection}
                  className="flex items-center gap-1.5 py-1 px-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-xs font-semibold shadow-xs transition-all active:scale-95"
                >
                  <Component className="w-3.5 h-3.5" />
                  <span>Combine as variants</span>
                </button>
              </div>
            )}

            {/* SECTION: COMPONENT SET */}
            {isCompSet && primaryNode && (() => {
              const compSet = primaryNode as ComponentSetNode;
              const variants = (compSet.children || []).filter((c) => c.type === 'component') as ComponentNode[];
              return (
                <div className="p-3 bg-purple-950/20 border-b border-purple-500/20 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-purple-400 font-semibold text-xs">
                      <Component className="w-4 h-4" />
                      <span>Component Set</span>
                    </div>
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded font-mono">
                      {variants.length} {variants.length === 1 ? 'Variant' : 'Variants'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={compSet.name}
                      onChange={(e) => updateNode(compSet.id, { name: e.target.value })}
                      className="w-full bg-zinc-800 border border-white/10 rounded px-2 py-1 text-xs text-zinc-100 focus:border-purple-400 outline-none"
                      placeholder="Component Set Name"
                    />
                  </div>
                  {/* Variants list */}
                  <div className="flex flex-col gap-1 max-h-36 overflow-y-auto pr-1">
                    {variants.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => setSelectedIds([v.id])}
                        className="flex items-center justify-between p-1.5 rounded bg-zinc-800/40 hover:bg-purple-900/30 text-left text-xs transition-colors border border-white/5 hover:border-purple-500/30"
                      >
                        <span className="truncate text-zinc-300 font-medium">❖ {v.name}</span>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {Math.round(v.width)} × {Math.round(v.height)}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={addVariantToSelected}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-medium shadow-sm transition-all"
                    title="Add new variant to this Component Set"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Variant</span>
                  </button>
                </div>
              );
            })()}

            {/* SECTION: COMPONENT / VARIANT */}
            {isComp && primaryNode && (() => {
              const comp = primaryNode as ComponentNode;
              const isVariant = !!comp.componentSetId;
              const variantEntries = Object.entries(comp.variantProperties || {});
              return (
                <div className="p-3 bg-purple-950/20 border-b border-purple-500/20 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-purple-400 font-semibold text-xs">
                      <Component className="w-4 h-4" />
                      <span>{isVariant ? 'Variant' : 'Component'}</span>
                    </div>
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded">
                      {isVariant ? 'Variant' : 'Master'}
                    </span>
                  </div>
                  <span className="text-zinc-200 font-medium text-xs truncate">{comp.name}</span>

                  {/* Editable Variant Properties */}
                  {isVariant && (
                    <div className="flex flex-col gap-1.5 pt-1 border-t border-purple-500/20">
                      <span className="text-[10px] font-semibold text-purple-300 uppercase tracking-wider">Properties</span>
                      {variantEntries.length === 0 ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-zinc-400">Property 1</span>
                          <input
                            type="text"
                            defaultValue="Default"
                            onBlur={(e) => updateVariantProperties(comp.id, { 'Property 1': e.target.value })}
                            className="w-28 bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-xs text-zinc-100 focus:border-purple-400 outline-none text-right font-medium"
                          />
                        </div>
                      ) : (
                        variantEntries.map(([propKey, propVal]) => (
                          <div key={propKey} className="flex items-center justify-between gap-2">
                            <span className="text-xs text-zinc-400 truncate max-w-[90px]">{propKey}</span>
                            <input
                              type="text"
                              value={propVal}
                              onChange={(e) => {
                                const updated = { ...(comp.variantProperties || {}), [propKey]: e.target.value };
                                updateVariantProperties(comp.id, updated);
                              }}
                              className="w-28 bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-xs text-zinc-100 focus:border-purple-400 outline-none text-right font-medium"
                            />
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      onClick={() => insertComponentInstance(comp.componentId)}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-medium transition-all shadow-sm"
                      title="Create an instance of this component"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Instance</span>
                    </button>
                    <button
                      onClick={addVariantToSelected}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-purple-300 rounded-lg text-xs font-medium border border-purple-500/30 transition-all"
                      title="Add new component variant"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Variant</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* SECTION: INSTANCE */}
            {isInst && primaryNode && (() => {
              const inst = primaryNode as InstanceNode;
              let masterComp: ComponentNode | null = null;
              let compSet: ComponentSetNode | null = null;
              for (const p of doc.pages) {
                const findComp = (list: SceneNode[]): ComponentNode | null => {
                  for (const item of list) {
                    if (item.type === 'component' && (item as ComponentNode).componentId === inst.componentId) {
                      return item as ComponentNode;
                    }
                    if (item.children) {
                      const f = findComp(item.children);
                      if (f) return f;
                    }
                  }
                  return null;
                };
                masterComp = findComp(p.nodes);
                if (masterComp) {
                  if (masterComp.componentSetId) {
                    const findSet = (list: SceneNode[]): ComponentSetNode | null => {
                      for (const item of list) {
                        if (item.id === masterComp!.componentSetId && item.type === 'component-set') {
                          return item as ComponentSetNode;
                        }
                        if (item.children) {
                          const f = findSet(item.children);
                          if (f) return f;
                        }
                      }
                      return null;
                    };
                    compSet = findSet(p.nodes);
                  }
                  break;
                }
              }

              const siblingVariants = compSet ? (compSet.children.filter((c) => c.type === 'component') as ComponentNode[]) : [];
              const allComponents: ComponentNode[] = [];
              const collectAllComponents = (list: SceneNode[]) => {
                for (const item of list) {
                  if (item.type === 'component') {
                    allComponents.push(item as ComponentNode);
                  }
                  if (item.children) {
                    collectAllComponents(item.children);
                  }
                }
              };
              for (const p of doc.pages) {
                collectAllComponents(p.nodes);
              }

              return (
                <div className="p-3 bg-purple-950/20 border-b border-purple-500/20 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-purple-400 font-semibold text-xs">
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
                  <span className="text-zinc-200 font-medium text-xs truncate">{inst.name}</span>

                  {/* Swap Component Dropdown */}
                  {allComponents.length > 0 && (
                    <div className="flex flex-col gap-1 pt-1 border-t border-purple-500/20">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="text-purple-300 font-medium shrink-0">Swap Component</span>
                        <select
                          value={inst.componentId}
                          onChange={(e) => swapSelectedInstanceComponent(e.target.value)}
                          className="bg-zinc-800 border border-purple-500/30 rounded px-2 py-1 text-zinc-200 text-xs focus:border-purple-400 outline-none max-w-[140px] truncate"
                          title="Swap this instance to another component"
                        >
                          {allComponents.map((comp) => (
                            <option key={comp.id} value={comp.componentId || comp.id} className="bg-zinc-800">
                              {comp.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Variant Selector Dropdown if part of a Component Set */}
                  {compSet && siblingVariants.length > 0 && (
                    <div className="flex flex-col gap-1.5 pt-1 border-t border-purple-500/20">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-purple-300 font-medium">Variant</span>
                        <select
                          value={inst.componentId}
                          onChange={(e) => swapInstanceVariant(inst.id, e.target.value)}
                          className="bg-zinc-800 border border-purple-500/30 rounded px-2 py-1 text-zinc-200 text-xs focus:border-purple-400 outline-none max-w-[140px] truncate"
                        >
                          {siblingVariants.map((v) => (
                            <option key={v.id} value={v.componentId || v.id}>
                              {v.name.replace(/^Property 1=/, '')}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    <button
                      onClick={() => goToMainComponent()}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-[11px] font-medium border border-white/10 transition-all truncate"
                      title="Go to Main Component"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span className="truncate">Go to Main</span>
                    </button>
                    <button
                      onClick={() => insertComponentInstance(inst.componentId)}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-medium transition-all shadow-sm"
                      title="Duplicate this component instance"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Duplicate</span>
                    </button>
                    <button
                      onClick={() => resetSelectedInstanceOverrides()}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg text-[11px] font-medium border border-white/10 transition-all truncate"
                      title="Reset all instance overrides"
                    >
                      <RotateCcw className="w-3 h-3 shrink-0" />
                      <span className="truncate">Reset Overrides</span>
                    </button>
                    <button
                      onClick={() => pushSelectedOverridesToMain()}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-lg text-[11px] font-medium border border-white/10 transition-all truncate"
                      title="Push instance overrides to Main Component"
                    >
                      <Upload className="w-3 h-3 shrink-0" />
                      <span className="truncate">Push to Main</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* SECTION 1 & 2: TRANSFORM (Position, Alignment, Dimensions W/H) */}
            <TearOffSection
              id="transform"
              title="Transform"
              detachedPos={detachedPanels['transform']}
              onDetach={handleDetachPanel}
              onDock={handleDockPanel}
              onStartDrag={handleStartPanelDrag}
            >
              {/* Alignment & Distribute Spacing Icons (Exact Figma 8-icon Grid) */}
              <div className="grid grid-cols-8 gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-zinc-400">
                <button onClick={alignLeft} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Left">
                  <AlignLeftIcon />
                </button>
                <button onClick={alignHorizontalCenters} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Horizontal Centers">
                  <AlignCenterHorizontalIcon />
                </button>
                <button onClick={alignRight} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Right">
                  <AlignRightIcon />
                </button>
                <button onClick={alignTop} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Top">
                  <AlignTopIcon />
                </button>
                <button onClick={alignVerticalCenters} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Vertical Centers">
                  <AlignCenterVerticalIcon />
                </button>
                <button onClick={alignBottom} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Align Bottom">
                  <AlignBottomIcon />
                </button>
                <button onClick={distributeHorizontalSpacing} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Distribute Horizontal Spacing">
                  <DistributeHorizontalIcon />
                </button>
                <button onClick={distributeVerticalSpacing} className="p-1 flex items-center justify-center hover:bg-white/10 hover:text-white rounded" title="Distribute Vertical Spacing">
                  <DistributeVerticalIcon />
                </button>
              </div>

              {/* Position Inputs: X & Y with Scrubbable Dragging & Mixed Support */}
              <div className="grid grid-cols-2 gap-2">
                <ScrubbableNumberInput
                  label="X"
                  value={displayX}
                  onChange={handleUpdateX}
                />
                <ScrubbableNumberInput
                  label="Y"
                  value={displayY}
                  onChange={handleUpdateY}
                />
              </div>

              {/* Rotation & Flip Controls */}
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <ScrubbableNumberInput
                    label="∠"
                    value={displayRot}
                    onChange={handleUpdateRot}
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

              {/* Resizing segment toggle: Fixed | Hug | Fill matching Figma */}
              <div className="grid grid-cols-3 gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-[10px] text-zinc-400 text-center font-medium">
                <button className="py-1 rounded bg-zinc-700 text-white shadow-xs" title="Fixed Width/Height">
                  Fixed
                </button>
                <button className="py-1 rounded hover:bg-white/10 hover:text-white" title="Hug Contents">
                  Hug
                </button>
                <button className="py-1 rounded hover:bg-white/10 hover:text-white" title="Fill Container">
                  Fill
                </button>
              </div>

              {/* Dimensions W & H with Lock Aspect Ratio Toggle */}
              <div className="flex items-center gap-1.5">
                <div className="flex-1 min-w-0">
                  <ScrubbableNumberInput
                    label="W"
                    value={displayW}
                    onChange={handleUpdateW}
                    min={1}
                  />
                </div>
                <button
                  onClick={() => setLockAspectRatio((prev) => !prev)}
                  className={`p-1.5 rounded-lg border transition-colors shrink-0 ${
                    lockAspectRatio
                      ? 'bg-[#0c8ce9]/20 border-[#0c8ce9]/60 text-[#0c8ce9]'
                      : 'bg-zinc-800/40 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                  }`}
                  title={lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                >
                  {lockAspectRatio ? (
                    <Link2 className="w-3.5 h-3.5" />
                  ) : (
                    <Unlink2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <ScrubbableNumberInput
                    label="H"
                    value={displayH}
                    onChange={handleUpdateH}
                    min={1}
                  />
                </div>
                {isFrame && (
                  <button
                    onClick={swapFrameOrientation}
                    className="p-1.5 rounded-lg border bg-zinc-800/40 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                    title="Swap Orientation (Portrait ↔ Landscape)"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Spacing (Horizontal & Vertical) if Multi-selection */}
              {isMulti && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2 py-1.5 text-zinc-400">
                    <span className="text-[10px] w-8">H Space</span>
                    <span className="w-full text-right font-mono text-zinc-200">Mixed</span>
                  </div>
                  <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2 py-1.5 text-zinc-400">
                    <span className="text-[10px] w-8">V Space</span>
                    <span className="w-full text-right font-mono text-zinc-200">Mixed</span>
                  </div>
                </div>
              )}
            </TearOffSection>

            {/* SECTION: AUTO LAYOUT (If Frame) */}
            {isFrame && (
              <TearOffSection
                id="autolayout"
                title="Auto Layout"
                detachedPos={detachedPanels['autolayout']}
                onDetach={handleDetachPanel}
                onDock={handleDockPanel}
                onStartDrag={handleStartPanelDrag}
                headerRight={
                  ((primaryNode as FrameNode).layoutMode || 'none') !== 'none' ? (
                    <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/20">
                      Active
                    </span>
                  ) : (
                    <Layout className="w-3.5 h-3.5 text-zinc-400" />
                  )
                }
              >
                  <div className="grid grid-cols-4 gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-xs text-zinc-400">
                    {(
                      [
                        { mode: 'none', label: 'None' },
                        { mode: 'vertical', label: '↓ Col' },
                        { mode: 'horizontal', label: '→ Row' },
                        { mode: 'horizontal-wrap', label: '⊞ Grid' },
                      ] as const
                    ).map(({ mode, label }) => {
                      const isActive = ((primaryNode as FrameNode).layoutMode || 'none') === mode;
                      return (
                        <button
                          key={mode}
                          onClick={() => updateAutoLayout(primaryNode.id, { layoutMode: mode as any })}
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

                  {/* Auto Layout Parameters when active */}
                  {((primaryNode as FrameNode).layoutMode || 'none') !== 'none' && (
                    <div className="flex flex-col gap-2 pt-1 border-t border-white/5">
                      <div className="grid grid-cols-2 gap-2">
                        <ScrubbableNumberInput
                          label={<span className="flex items-center gap-1 font-mono"><span>Gap</span><span className="text-[9px] text-zinc-500">↔</span></span>}
                          value={(primaryNode as FrameNode).itemSpacing ?? 8}
                          onChange={(v) => updateAutoLayout(primaryNode.id, { itemSpacing: Math.max(0, v) })}
                          min={0}
                          max={200}
                          unit="px"
                        />
                        <ScrubbableNumberInput
                          label={<span className="flex items-center gap-1 font-mono"><span>Pad</span><span className="text-[9px] text-zinc-500">↔</span></span>}
                          value={typeof (primaryNode as FrameNode).padding === 'number' ? ((primaryNode as FrameNode).padding as number) : 16}
                          onChange={(v) => updateAutoLayout(primaryNode.id, { padding: Math.max(0, v) })}
                          min={0}
                          max={200}
                          unit="px"
                        />
                      </div>

                      {/* Alignment Options */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-zinc-400">Alignment</span>
                        <div className="grid grid-cols-4 gap-1 bg-zinc-800/40 p-1 rounded-lg border border-white/5 text-[10px] text-zinc-400">
                          {(['start', 'center', 'end', 'space-between'] as const).map((align) => {
                            const isCur = ((primaryNode as FrameNode).primaryAxisAlign || 'start') === align;
                            const label = align === 'space-between' ? 'Between' : align[0].toUpperCase() + align.slice(1);
                            return (
                              <button
                                key={align}
                                onClick={() => updateAutoLayout(primaryNode.id, { primaryAxisAlign: align })}
                                className={`py-1 rounded text-center font-medium transition-colors ${
                                  isCur ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Resizing Mode */}
                      <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] text-zinc-400">W Sizing</span>
                          <div className="grid grid-cols-2 gap-1 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-[10px]">
                            {(['fixed', 'hug'] as const).map((s) => {
                              const isCur = ((primaryNode as FrameNode).layoutSizingHorizontal || 'fixed') === s;
                              return (
                                <button
                                  key={s}
                                  onClick={() => updateAutoLayout(primaryNode.id, { layoutSizingHorizontal: s })}
                                  className={`py-1 rounded text-center font-medium capitalize ${
                                    isCur ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
                                  }`}
                                >
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] text-zinc-400">H Sizing</span>
                          <div className="grid grid-cols-2 gap-1 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-[10px]">
                            {(['fixed', 'hug'] as const).map((s) => {
                              const isCur = ((primaryNode as FrameNode).layoutSizingVertical || 'fixed') === s;
                              return (
                                <button
                                  key={s}
                                  onClick={() => updateAutoLayout(primaryNode.id, { layoutSizingVertical: s })}
                                  className={`py-1 rounded text-center font-medium capitalize ${
                                    isCur ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
                                  }`}
                                >
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

              {/* Checkbox: Clip Content & Show Label if Frame */}
              <div className="flex items-center justify-between gap-2 mt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={(primaryNode as FrameNode).clipContent ?? true}
                    onChange={(e) => updateNode(primaryNode.id, { clipContent: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-[#0c8ce9]"
                  />
                  <span>Clip content</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={(primaryNode as FrameNode).showLabel ?? true}
                    onChange={(e) => updateNode(primaryNode.id, { showLabel: e.target.checked })}
                    className="w-3.5 h-3.5 rounded accent-[#0c8ce9]"
                  />
                  <span>Show label</span>
                </label>
              </div>
            </TearOffSection>
            )}

            {/* Mask Controls when selected node is a Mask */}
            {!isMulti && primaryNode?.isMask && (
              <div className="px-3 py-2 border-b border-white/10 bg-emerald-950/20 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                  <Crop className="w-3 h-3" />
                  Mask Type
                </span>
                <select
                  value={primaryNode.maskType || 'vector'}
                  onChange={(e) =>
                    useDocumentStore.getState().setMaskType(primaryNode.id, e.target.value as 'vector' | 'alpha' | 'luminance')
                  }
                  className="bg-zinc-800 border border-white/15 rounded px-2 py-0.5 text-[11px] text-zinc-100 outline-none cursor-pointer"
                >
                  <option value="vector">Vector</option>
                  <option value="alpha">Alpha</option>
                  <option value="luminance">Luminance</option>
                </select>
              </div>
            )}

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
                  value={displayOpacity}
                  onChange={handleUpdateOpacity}
                  min={0}
                  max={100}
                  unit="%"
                  slider={true}
                />

                {/* Corner radius with Slider */}
                <ScrubbableNumberInput
                  label="Radius"
                  value={displayRadius}
                  onChange={setUnifiedRadius}
                  min={0}
                  max={200}
                  unit="px"
                  slider={true}
                />
              </div>
            </div>

            {/* SECTION: POLYGON (Single Polygon selected) */}
            {isSingle && isPoly && (
              <TearOffSection
                id="polygon"
                title="Polygon"
                detachedPos={detachedPanels['polygon']}
                onDetach={handleDetachPanel}
                onDock={handleDockPanel}
                onStartDrag={handleStartPanelDrag}
                className="p-3 flex flex-col gap-3"
              >
                <ScrubbableNumberInput
                  label="Sides"
                  value={(primaryNode as PolygonNode).sides ?? 3}
                  onChange={(val) =>
                    updateNode(primaryNode.id, {
                      sides: Math.max(3, Math.min(24, Math.round(val))),
                    })
                  }
                  min={3}
                  max={24}
                  step={1}
                  slider={true}
                />
              </TearOffSection>
            )}

            {/* SECTION: STAR (Single Star selected) */}
            {isSingle && isStar && (
              <TearOffSection
                id="star"
                title="Star"
                detachedPos={detachedPanels['star']}
                onDetach={handleDetachPanel}
                onDock={handleDockPanel}
                onStartDrag={handleStartPanelDrag}
                className="p-3 flex flex-col gap-3"
              >
                <ScrubbableNumberInput
                  label="Points"
                  value={(primaryNode as StarNode).points ?? 5}
                  onChange={(val) =>
                    updateNode(primaryNode.id, {
                      points: Math.max(3, Math.min(24, Math.round(val))),
                    })
                  }
                  min={3}
                  max={24}
                  step={1}
                  slider={true}
                />
                <ScrubbableNumberInput
                  label="Inner Radius"
                  value={Math.round(((primaryNode as StarNode).innerRadiusRatio ?? 0.38) * 100)}
                  onChange={(val) =>
                    updateNode(primaryNode.id, {
                      innerRadiusRatio: Math.max(10, Math.min(90, Math.round(val))) / 100,
                    })
                  }
                  min={10}
                  max={90}
                  step={1}
                  unit="%"
                  slider={true}
                />
              </TearOffSection>
            )}

            {/* SECTION: VECTOR PATH (Single Path selected) */}
            {isSingle && isPath && (
              <TearOffSection
                id="vector-path"
                title="Vector Path"
                detachedPos={detachedPanels['vector-path']}
                onDetach={handleDetachPanel}
                onDock={handleDockPanel}
                onStartDrag={handleStartPanelDrag}
                className="p-3 flex flex-col gap-2"
              >
                <button
                  onClick={() =>
                    setEditingPathNodeId(
                      editingPathNodeId === primaryNode.id ? null : primaryNode.id
                    )
                  }
                  className={`w-full py-1.5 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                    editingPathNodeId === primaryNode.id
                      ? 'bg-ui-accent/20 border-ui-accent text-ui-accent'
                      : 'bg-zinc-800/60 border-white/10 text-zinc-200 hover:bg-zinc-700/60'
                  }`}
                >
                  {editingPathNodeId === primaryNode.id ? 'Done Editing Points' : 'Edit Points'}
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={simplifySelectedPath}
                    className="py-1.5 px-2 rounded-lg border bg-zinc-800/60 border-white/10 text-zinc-200 hover:bg-zinc-700/60 text-xs transition-colors"
                  >
                    Simplify
                  </button>
                  <button
                    onClick={reverseSelectedPath}
                    className="py-1.5 px-2 rounded-lg border bg-zinc-800/60 border-white/10 text-zinc-200 hover:bg-zinc-700/60 text-xs transition-colors"
                  >
                    Reverse
                  </button>
                </div>
                <button
                  onClick={outlineStrokeSelected}
                  className="w-full py-1.5 px-2.5 rounded-lg border bg-zinc-800/60 border-white/10 text-zinc-200 hover:bg-zinc-700/60 text-xs transition-colors flex items-center justify-between"
                >
                  <span>Outline Stroke</span>
                  <span className="text-[10px] text-zinc-400">Ctrl+Alt+O</span>
                </button>
              </TearOffSection>
            )}

            {/* SECTION: TYPOGRAPHY (When Text Nodes are selected - Single or Multiple!) */}
            {hasTextNodes && (
              <TearOffSection
                id="typography"
                title="Typography"
                detachedPos={detachedPanels['typography']}
                onDetach={handleDetachPanel}
                onDock={handleDockPanel}
                onStartDrag={handleStartPanelDrag}
                className="p-3 flex flex-col gap-3"
                headerRight={<Type className="w-3.5 h-3.5 text-zinc-400" />}
              >

                {/* Single text layer content editor */}
                {isSingle && isText && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-zinc-400 font-medium">Text Content</span>
                    <textarea
                      value={(primaryNode as TextNode).text || ''}
                      onChange={(e) => updateNode(primaryNode.id, { text: e.target.value })}
                      rows={2}
                      className="w-full bg-zinc-800/70 border border-white/10 rounded-lg p-2 text-xs text-zinc-100 outline-none focus:border-[#0c8ce9] resize-none"
                      placeholder="Type text..."
                    />
                  </div>
                )}

                {/* Font Family Selector */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-zinc-400 font-medium">Font Family</span>
                  <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0c8ce9]">
                    <select
                      value={selectFontValue}
                      onChange={(e) => {
                        loadFont(e.target.value);
                        handleUpdateTextProps({ fontFamily: e.target.value });
                      }}
                      className="w-full bg-transparent text-zinc-100 text-xs outline-none cursor-pointer truncate"
                    >
                      {FONT_GROUPS.map((group) => (
                        <optgroup key={group.category} label={group.label} className="bg-zinc-900 text-zinc-400">
                          {group.fonts.map((font) => (
                            <option key={font.name} value={font.family} className="bg-zinc-800 text-zinc-100">
                              {font.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Font Size & Weight */}
                <div className="grid grid-cols-2 gap-2">
                  <ScrubbableNumberInput
                    label={
                      <span className="flex items-center gap-1 font-mono">
                        <span>Size</span>
                        <span className="text-[9px] text-zinc-500 font-bold">↔</span>
                      </span>
                    }
                    value={displayFontSize}
                    onChange={(v) => handleUpdateTextProps({ fontSize: Math.max(6, v) })}
                    min={6}
                    max={250}
                    unit="px"
                  />

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center bg-zinc-800/70 border border-white/10 rounded-lg px-2 py-1.5 focus-within:border-[#0c8ce9] h-full">
                      <select
                        value={displayFontWeight}
                        onChange={(e) => handleUpdateTextProps({ fontWeight: Number(e.target.value) })}
                        className="w-full bg-transparent text-zinc-100 text-xs outline-none cursor-pointer"
                      >
                        <option value={100} className="bg-zinc-800">Thin (100)</option>
                        <option value={200} className="bg-zinc-800">Extra Light (200)</option>
                        <option value={300} className="bg-zinc-800">Light (300)</option>
                        <option value={400} className="bg-zinc-800">Regular (400)</option>
                        <option value={500} className="bg-zinc-800">Medium (500)</option>
                        <option value={600} className="bg-zinc-800">Semi-Bold (600)</option>
                        <option value={700} className="bg-zinc-800">Bold (700)</option>
                        <option value={800} className="bg-zinc-800">Extra Bold (800)</option>
                        <option value={900} className="bg-zinc-800">Black (900)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Quick Font Size Preset Pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  <span className="text-[9px] text-zinc-500 uppercase shrink-0 pr-0.5">Preset:</span>
                  {[12, 14, 16, 20, 24, 32, 48, 64].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => handleUpdateTextProps({ fontSize: sz })}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded transition-colors shrink-0 ${
                        displayFontSize === sz
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>

                {/* Line Height & Letter Spacing (Scrubbable Inputs with <---> Drag) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <ScrubbableNumberInput
                      label={
                        <span className="flex items-center gap-1 font-mono">
                          <span>Line H</span>
                          <span className="text-[9px] text-zinc-500 font-bold">↔</span>
                        </span>
                      }
                      value={displayLineHeight > 0 ? displayLineHeight : 'Mixed'}
                      onChange={(v) => handleUpdateTextProps({ lineHeight: Math.max(0, v) })}
                      min={0}
                      max={200}
                      unit={displayLineHeight > 0 ? 'px' : undefined}
                    />
                    <button
                      onClick={() => handleUpdateTextProps({ lineHeight: displayLineHeight === 0 ? 24 : 0 })}
                      className={`absolute right-1.5 top-1.5 px-1 py-0.5 text-[9px] rounded font-mono transition-colors ${
                        displayLineHeight === 0
                          ? 'bg-blue-600/30 text-blue-300 border border-blue-500/30'
                          : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                      title={displayLineHeight === 0 ? 'Line height is Auto (135%)' : 'Set to Auto line height'}
                    >
                      {displayLineHeight === 0 ? 'Auto' : 'px'}
                    </button>
                  </div>

                  <ScrubbableNumberInput
                    label={
                      <span className="flex items-center gap-1 font-mono">
                        <span>Spacing</span>
                        <span className="text-[9px] text-zinc-500 font-bold">↔</span>
                      </span>
                    }
                    value={displayLetterSpacing}
                    onChange={(v) => handleUpdateTextProps({ letterSpacing: v })}
                    min={-20}
                    max={100}
                    unit="px"
                  />
                </div>

                {/* Paragraph Spacing & Vertical Align */}
                <div className="grid grid-cols-2 gap-2">
                  <ScrubbableNumberInput
                    label={
                      <span className="flex items-center gap-1 font-mono">
                        <span>¶ Gap</span>
                        <span className="text-[9px] text-zinc-500 font-bold">↔</span>
                      </span>
                    }
                    value={displayParagraphSpacing}
                    onChange={(v) => handleUpdateTextProps({ paragraphSpacing: Math.max(0, v) })}
                    min={0}
                    max={100}
                    unit="px"
                  />

                  {/* Vertical Alignment (Top, Middle, Bottom) */}
                  <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-3 gap-0.5 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-[10px] text-zinc-400 h-full items-center">
                      {(['top', 'middle', 'bottom'] as const).map((va) => {
                        const isCur = displayVerticalAlign === va;
                        return (
                          <button
                            key={va}
                            onClick={() => handleUpdateTextProps({ verticalAlign: va })}
                            className={`py-1 rounded text-center capitalize font-medium transition-colors ${
                              isCur ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                            }`}
                            title={`Vertical align: ${va}`}
                          >
                            {va === 'top' ? 'Top' : va === 'middle' ? 'Mid' : 'Bot'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Horizontal Alignment & Text Decoration */}
                <div className="grid grid-cols-2 gap-2">
                  {/* Horizontal Alignment */}
                  <div className="grid grid-cols-4 gap-0.5 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-zinc-400">
                    {(
                      [
                        { align: 'left', icon: <AlignLeft className="w-3.5 h-3.5 mx-auto" /> },
                        { align: 'center', icon: <AlignCenter className="w-3.5 h-3.5 mx-auto" /> },
                        { align: 'right', icon: <AlignRight className="w-3.5 h-3.5 mx-auto" /> },
                        { align: 'justify', icon: <AlignJustify className="w-3.5 h-3.5 mx-auto" /> },
                      ] as const
                    ).map(({ align, icon }) => {
                      const isActive = displayTextAlign === align;
                      return (
                        <button
                          key={align}
                          onClick={() => handleUpdateTextProps({ textAlign: align })}
                          className={`py-1 rounded transition-colors ${
                            isActive ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                          }`}
                          title={`Align ${align}`}
                        >
                          {icon}
                        </button>
                      );
                    })}
                  </div>

                  {/* Text Decoration (None, Underline, Strikethrough) */}
                  <div className="grid grid-cols-3 gap-0.5 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-zinc-400">
                    {(
                      [
                        { dec: 'none', label: '—' },
                        { dec: 'underline', label: <Underline className="w-3 h-3 mx-auto" /> },
                        { dec: 'line-through', label: <Strikethrough className="w-3 h-3 mx-auto" /> },
                      ] as const
                    ).map(({ dec, label }) => {
                      const isCur = displayTextDecoration === dec;
                      return (
                        <button
                          key={dec}
                          onClick={() => handleUpdateTextProps({ textDecoration: dec })}
                          className={`py-1 rounded text-center text-[10px] font-medium transition-colors ${
                            isCur ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                          }`}
                          title={`Decoration: ${dec}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Text Case & Auto-Resize */}
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  {/* Letter Case */}
                  <div className="grid grid-cols-4 gap-0.5 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-zinc-400">
                    {(
                      [
                        { tc: 'none', label: '—' },
                        { tc: 'uppercase', label: 'AA' },
                        { tc: 'lowercase', label: 'aa' },
                        { tc: 'titlecase', label: 'Aa' },
                      ] as const
                    ).map(({ tc, label }) => {
                      const isCur = displayTextCase === tc;
                      return (
                        <button
                          key={tc}
                          onClick={() => handleUpdateTextProps({ textCase: tc })}
                          className={`py-1 rounded text-center font-mono font-medium transition-colors ${
                            isCur ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                          }`}
                          title={`Case: ${tc}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Auto Resize */}
                  <div className="grid grid-cols-3 gap-0.5 bg-zinc-800/40 p-0.5 rounded-lg border border-white/5 text-zinc-400">
                    {(
                      [
                        { ar: 'auto-width', label: '↔ Auto' },
                        { ar: 'auto-height', label: '↕ Auto' },
                        { ar: 'fixed', label: 'Fixed' },
                      ] as const
                    ).map(({ ar, label }) => {
                      const isCur = displayAutoResize === ar;
                      return (
                        <button
                          key={ar}
                          onClick={() => handleUpdateTextProps({ autoResize: ar })}
                          className={`py-1 rounded text-center text-[9px] font-medium transition-colors ${
                            isCur ? 'bg-zinc-700 text-white shadow-xs' : 'hover:bg-white/5 hover:text-zinc-200'
                          }`}
                          title={`Sizing: ${ar}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </TearOffSection>
            )}

            {/* SECTION 4: FILL */}
            <TearOffSection
              id="fills"
              title="Fill"
              detachedPos={detachedPanels['fills']}
              onDetach={handleDetachPanel}
              onDock={handleDockPanel}
              onStartDrag={handleStartPanelDrag}
              className="p-3 flex flex-col gap-2"
              headerRight={
                <button
                  onClick={addFill}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Fill"
                >
                  <Plus className="w-4 h-4" />
                </button>
              }
            >

              {isMulti && !allFillsMatch ? (
                <div className="text-[11px] text-zinc-400 py-1 flex items-center justify-between">
                  <span>Click + to replace mixed content</span>
                </div>
              ) : (!primaryNode?.fills || primaryNode.fills.length === 0) ? (
                <div className="text-[11px] text-zinc-500 py-1">No fills applied</div>
              ) : (
                primaryNode.fills.map((fill, idx) => (
                  <div key={fill.id || idx} className="flex items-center justify-between gap-2 bg-zinc-800/50 p-1.5 rounded-lg border border-white/5">
                    <div className="flex items-center gap-2 flex-1">
                      {/* Clickable Color Swatch opening Figma Color Picker */}
                      <button
                        onClick={() =>
                          setActiveColorPicker({
                            type: 'fill',
                            index: idx,
                            color: fill.color || '#FFFFFF',
                            opacity: Math.round((fill.opacity ?? 1) * 100),
                          })
                        }
                        style={{ backgroundColor: fill.color || '#ffffff' }}
                        className="w-6 h-6 rounded border border-white/20 hover:scale-105 hover:ring-2 hover:ring-blue-400 transition-all shrink-0 shadow-sm"
                        title="Open Figma Color Picker"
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
                        title={fill.visible ? 'Hide Fill' : 'Show Fill'}
                      >
                        {fill.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-red-400" />}
                      </button>
                      <button
                        onClick={() => removeFill(idx)}
                        className="p-1 hover:text-red-400"
                        title="Remove Fill"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </TearOffSection>

            {/* SECTION 5: STROKE */}
            <TearOffSection
              id="strokes"
              title="Stroke"
              detachedPos={detachedPanels['strokes']}
              onDetach={handleDetachPanel}
              onDock={handleDockPanel}
              onStartDrag={handleStartPanelDrag}
              className="p-3 flex flex-col gap-2"
              headerRight={
                <button
                  onClick={addStroke}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Stroke"
                >
                  <Plus className="w-4 h-4" />
                </button>
              }
            >

              {(!primaryNode?.strokes || primaryNode.strokes.length === 0) ? (
                <div className="text-[11px] text-zinc-500 py-1">No strokes applied</div>
              ) : (
                primaryNode.strokes.map((stroke, idx) => (
                  <div key={stroke.id || idx} className="flex items-center justify-between gap-2 bg-zinc-800/50 p-1.5 rounded-lg border border-white/5">
                    <div className="flex items-center gap-2 flex-1">
                      {/* Clickable Stroke Swatch opening Figma Color Picker */}
                      <button
                        onClick={() =>
                          setActiveColorPicker({
                            type: 'stroke',
                            index: idx,
                            color: stroke.color || '#000000',
                            opacity: 100,
                          })
                        }
                        style={{ backgroundColor: stroke.color || '#000000' }}
                        className="w-6 h-6 rounded border border-white/20 hover:scale-105 hover:ring-2 hover:ring-blue-400 transition-all shrink-0 shadow-sm"
                        title="Open Figma Color Picker"
                      />
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={stroke.width || 1}
                        onChange={(e) => updateStroke(idx, { width: Math.max(1, Number(e.target.value)) })}
                        className="w-12 bg-canvas-bg/50 border border-ui-border focus:border-ui-accent/70 rounded-lg px-1.5 py-0.5 text-xs text-right font-mono tabular-nums text-ui-text outline-none transition-colors"
                      />
                    </div>
                    <button
                      onClick={() => removeStroke(idx)}
                      className="p-1 text-zinc-400 hover:text-red-400"
                      title="Remove Stroke"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </TearOffSection>

            {/* SECTION: SELECTION COLORS */}
            {(() => {
              const hasContainerChildren = selectedNodes.some(
                (n) => 'children' in n && Array.isArray(n.children) && n.children.length > 0
              );
              if (!isMulti && !hasContainerChildren) return null;
              const selectionColors = collectSelectionColors(selectedNodes);
              if (selectionColors.length === 0) return null;
              return (
                <TearOffSection
                  id="selection-colors"
                  title="Selection colors"
                  detachedPos={detachedPanels['selection-colors']}
                  onDetach={handleDetachPanel}
                  onDock={handleDockPanel}
                  onStartDrag={handleStartPanelDrag}
                  className="p-3 flex flex-col gap-2"
                >
                  <div className="flex flex-col gap-1.5">
                    {selectionColors.map((hex) => (
                      <SelectionColorRow
                        key={hex}
                        hex={hex}
                        onReplace={replaceSelectionColor}
                      />
                    ))}
                  </div>
                </TearOffSection>
              );
            })()}

            {/* SECTION 6: EFFECTS */}
            <TearOffSection
              id="effects"
              title="Effects"
              detachedPos={detachedPanels['effects']}
              onDetach={handleDetachPanel}
              onDock={handleDockPanel}
              onStartDrag={handleStartPanelDrag}
              className="p-3 flex flex-col gap-2"
              headerRight={
                <button
                  onClick={() => {
                    setIsEffectsMenuOpen(true);
                    setEffectsMenuIndex(null);
                  }}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Effect"
                >
                  <Plus className="w-4 h-4" />
                </button>
              }
            >

              {(!primaryNode?.effects || primaryNode.effects.length === 0) ? (
                <div className="text-[11px] text-zinc-500 py-1">No effects applied</div>
              ) : (
                primaryNode.effects.map((eff, idx) => (
                  <div key={eff.id || idx} className="flex items-center justify-between bg-zinc-800/50 p-2 rounded-lg border border-white/5 text-xs">
                    <button
                      onClick={() => {
                        setIsEffectsMenuOpen(true);
                        setEffectsMenuIndex(idx);
                      }}
                      className="capitalize text-zinc-200 hover:text-blue-400 transition-colors flex items-center gap-1.5"
                      title="Change Effect Type"
                    >
                      <span>{eff.type.replace('-', ' ')}</span>
                      <ChevronDown className="w-3 h-3 text-zinc-500" />
                    </button>
                    <button onClick={() => removeEffect(idx)} className="text-zinc-400 hover:text-red-400" title="Remove Effect">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </TearOffSection>

            {/* SECTION 7: LAYOUT GUIDE */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Layout guide</span>
                <button
                  onClick={() => setIsLayoutGuideOpen(true)}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Add Layout Guide"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Active Layout Guide Pill matching Figma reference */}
              <div
                onClick={() => setIsLayoutGuideOpen(true)}
                className="flex items-center justify-between bg-zinc-800/50 hover:bg-zinc-800 p-2 rounded-lg border border-white/5 text-xs cursor-pointer transition-colors"
                title="Configure Layout Guide"
              >
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center font-mono text-[10px]">
                    #
                  </div>
                  <span className="text-zinc-200 capitalize">
                    {activeLayoutGuide.type} {activeLayoutGuide.size}px
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div
                    style={{
                      backgroundColor: activeLayoutGuide.color,
                      opacity: activeLayoutGuide.opacity / 100,
                    }}
                    className="w-3.5 h-3.5 rounded border border-white/20"
                  />
                  <ChevronDown className="w-3 h-3 text-zinc-500" />
                </div>
              </div>
            </div>

            {/* SECTION 8: EXPORT */}
            <TearOffSection
              id="export"
              title="Export"
              detachedPos={detachedPanels['export']}
              onDetach={handleDetachPanel}
              onDock={handleDockPanel}
              onStartDrag={handleStartPanelDrag}
              className="p-3 flex flex-col gap-2"
              headerRight={
                <button
                  onClick={openExport}
                  className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="Export Selection"
                >
                  <Plus className="w-4 h-4" />
                </button>
              }
            >
              <button
                onClick={openExport}
                className="w-full py-1.5 px-2.5 rounded-lg bg-zinc-800/70 hover:bg-zinc-800 border border-white/10 text-[11px] text-zinc-200 flex items-center justify-between transition-colors"
              >
                <span>Export {isMulti ? `${selectedNodes.length} layers` : primaryNode?.name || 'selection'}</span>
                <span className="text-[10px] text-zinc-400 font-mono">PNG / SVG / PDF</span>
              </button>
            </TearOffSection>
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
      {/* Figma Color Picker Modal */}
      {activeColorPicker && (
        <FigmaColorPickerModal
          isOpen={!!activeColorPicker}
          onClose={() => setActiveColorPicker(null)}
          color={activeColorPicker.color}
          opacity={activeColorPicker.opacity}
          fill={activeColorPicker.type === 'fill' ? primaryNode?.fills?.[activeColorPicker.index] : undefined}
          onPaintChange={
            activeColorPicker.type === 'fill'
              ? (updates) => updateFill(activeColorPicker.index, updates)
              : undefined
          }
          onChange={(newHex, newAlpha) => {
            if (activeColorPicker.type === 'fill') {
              updateFill(activeColorPicker.index, { color: newHex, opacity: newAlpha / 100 });
            } else if (activeColorPicker.type === 'stroke') {
              updateStroke(activeColorPicker.index, { color: newHex });
            }
          }}
          position={{ right: 260, top: 200 }}
        />
      )}

      {/* Figma Effects Menu Modal */}
      <FigmaEffectsMenu
        isOpen={isEffectsMenuOpen}
        onClose={() => setIsEffectsMenuOpen(false)}
        selectedEffectType={
          effectsMenuIndex !== null && primaryNode?.effects?.[effectsMenuIndex]
            ? primaryNode.effects[effectsMenuIndex].type
            : undefined
        }
        onSelect={(effType) => {
          if (effectsMenuIndex !== null) {
            updateEffect(effectsMenuIndex, { type: effType as any });
          } else {
            addEffect(effType as any);
          }
        }}
        position={{ right: 260, top: 380 }}
      />

      {/* Figma Layout Guide Modal */}
      <FigmaLayoutGuideModal
        isOpen={isLayoutGuideOpen}
        onClose={() => setIsLayoutGuideOpen(false)}
        type={activeLayoutGuide.type}
        size={activeLayoutGuide.size}
        color={activeLayoutGuide.color}
        opacity={activeLayoutGuide.opacity}
        onChange={(guide) => setActiveLayoutGuide(guide)}
        position={{ right: 260, top: 480 }}
      />
    </aside>
  );
};
