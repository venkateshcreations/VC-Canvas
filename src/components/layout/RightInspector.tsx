import React, { useState, useRef, useEffect } from 'react';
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
  Crop,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Underline,
  Strikethrough,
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
import { TransformManager } from '../../core/canvas/TransformManager';
import { WindowPlayIcon } from '../prototype/FloatingPreview';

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
    isDragging.current = true;
    startX.current = e.clientX;
    startVal.current = typeof value === 'number' ? value : 0;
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
          type={isMixed && localVal === 'Mixed' ? 'text' : 'number'}
          min={min}
          max={max}
          step={step}
          value={localVal}
          onFocus={() => {
            if (localVal === 'Mixed') setLocalVal('');
          }}
          onChange={handleInputChange}
          onBlur={handleBlur}
          className="w-full bg-transparent text-right outline-none font-mono text-zinc-100 text-xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        {unit && !isMixed && <span className="text-zinc-400 text-xs ml-0.5 select-none">{unit}</span>}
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
    flattenSelected,
    maskSelected,
    activeTool,
    createFrameFromPreset,
    setCanvasBackgroundColor,
    activeInspectorTab,
    setActiveInspectorTab,
    activeInteractionModal,
    setActiveInteractionModal,
  } = useDocumentStore();

  const inspectorTab = activeInspectorTab;
  const setInspectorTab = setActiveInspectorTab;
  const [codeFormat, setCodeFormat] = useState<CodeExportFormat>('tailwind');
  const [copiedCode, setCopiedCode] = useState(false);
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
    for (const n of selectedNodes) {
      updateNode(n.id, { width: Math.max(1, newW) });
    }
  };

  const handleUpdateH = (newH: number) => {
    for (const n of selectedNodes) {
      updateNode(n.id, { height: Math.max(1, newH) });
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
  const isArrow = primaryNode?.type === 'arrow';
  const isText = primaryNode?.type === 'text';
  const isImage = primaryNode?.type === 'image';
  const isFrame = primaryNode?.type === 'frame';
  const isCompSet = primaryNode?.type === 'component-set';
  const isComp = primaryNode?.type === 'component';
  const isInst = primaryNode?.type === 'instance';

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
          {/* Play / Preview Split Button with Dropdown (Exact Figma Parity) */}
          <div className="relative" ref={playMenuRef}>
            <div className="flex items-center bg-zinc-800 border border-white/10 rounded-lg overflow-hidden hover:bg-zinc-700 transition-colors">
              <button
                onClick={() => {
                  if (presentationMode === 'present') {
                    openPrototype();
                  } else {
                    openPreview();
                  }
                }}
                className="p-1.5 px-2 text-zinc-200 hover:text-white flex items-center gap-1 transition-colors"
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
                className={`p-1.5 border-l border-white/10 text-zinc-400 hover:text-white transition-colors ${
                  isPlayMenuOpen ? 'bg-zinc-700 text-[#0c8ce9]' : ''
                }`}
                title="Presentation options"
              >
                <ChevronDown className={`w-2.5 h-2.5 transition-transform ${isPlayMenuOpen ? 'rotate-180 text-[#0c8ce9]' : ''}`} />
              </button>
            </div>

            {/* Dropdown Menu (Exact match to Figma snapshot) */}
            {isPlayMenuOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-56 bg-[#18181b] border border-white/15 rounded-xl shadow-2xl p-1 text-xs select-none z-50 backdrop-blur-md font-sans">
                {/* Present Option */}
                <button
                  onClick={() => {
                    setPresentationMode('present');
                    setIsPlayMenuOpen(false);
                    openPrototype();
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-between rounded-lg transition-colors text-left ${
                    presentationMode === 'present'
                      ? 'bg-[#0c8ce9] text-white font-medium'
                      : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 flex items-center justify-center">
                      {presentationMode === 'present' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <Play className="w-3.5 h-3.5 fill-transparent stroke-[1.8]" />
                    <span>Present</span>
                  </div>
                  <span className={`text-[11px] font-mono ${presentationMode === 'present' ? 'text-white/80' : 'text-zinc-400'}`}>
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
                      ? 'bg-[#0c8ce9] text-white font-medium'
                      : 'text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-3.5 flex items-center justify-center">
                      {presentationMode === 'preview' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <WindowPlayIcon className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </div>
                  <span className={`text-[11px] font-mono ${presentationMode === 'preview' ? 'text-white/80' : 'text-zinc-400'}`}>
                    ⇧Space
                  </span>
                </button>
              </div>
            )}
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
                  if (!primaryNode) return;
                  const newInteraction: PrototypeInteraction = {
                    id: `interaction_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                    trigger: 'click',
                    action: 'navigate',
                    targetFrameId: allFrames[0]?.id,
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
                }}
                className="p-1 text-zinc-400 hover:text-white rounded hover:bg-white/5 transition-colors"
                title="Add Interaction (+)"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {(!primaryNode || !primaryNode.interactions || primaryNode.interactions.length === 0) ? (
              <div className="p-4 rounded-lg bg-zinc-800/30 border border-white/5 text-center text-zinc-500 text-xs">
                {primaryNode ? 'Select layer and click "+" or drag wire on canvas to add interaction.' : 'Select a frame or layer to configure interactions.'}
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
          </div>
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
                      onClick={() => setInspectorTab(inspectorTab === 'code' ? 'design' : 'code')}
                      className={`p-1 rounded hover:bg-white/10 ${inspectorTab === 'code' ? 'text-blue-400' : ''}`}
                      title="Design-to-Code"
                    >
                      <CodeIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={createComponentFromSelection}
                      className="p-1 rounded hover:bg-white/10 hover:text-purple-400"
                      title="Create Component"
                    >
                      <Component className="w-3.5 h-3.5" />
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

                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      onClick={() => insertComponentInstance(inst.componentId)}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-medium transition-all shadow-sm"
                      title="Duplicate this component instance"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Duplicate +</span>
                    </button>
                    <button
                      onClick={() => {
                        if (masterComp) {
                          setSelectedIds([masterComp.id]);
                        }
                      }}
                      className="flex items-center justify-center gap-1 py-1.5 px-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-medium border border-white/10 transition-all truncate"
                    >
                      <span>Main Component</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* SECTION 1: POSITION (Alignment, X/Y, Rotation/Flip) */}
            <div className="p-3 flex flex-col gap-2.5">
              <span className="text-[11px] font-semibold text-zinc-300">Position</span>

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
            </div>

            {/* SECTION 2: LAYOUT (Resizing, Dimensions W/H, Spacing) */}
            <div className="p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Layout</span>
                <Layout className="w-3.5 h-3.5 text-zinc-400" />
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

              {/* Dimensions W & H with Scrubbable Dragging & Mixed Support */}
              <div className="grid grid-cols-2 gap-2">
                <ScrubbableNumberInput
                  label="W"
                  value={displayW}
                  onChange={handleUpdateW}
                  min={1}
                />
                <ScrubbableNumberInput
                  label="H"
                  value={displayH}
                  onChange={handleUpdateH}
                  min={1}
                />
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

              {/* Flow Buttons (None, Vertical, Horizontal, Grid) if Frame */}
              {isFrame && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 font-medium">
                    <span>Auto Layout Flow</span>
                    {((primaryNode as FrameNode).layoutMode || 'none') !== 'none' && (
                      <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/20">
                        Active
                      </span>
                    )}
                  </div>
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
                </div>
              )}

              {/* Checkbox: Clip Content if Frame */}
              {isFrame && (
                <label className="flex items-center gap-2 cursor-pointer mt-1 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={(primaryNode as FrameNode).clipContent ?? true}
                    onChange={(e) => updateNode(primaryNode.id, { clipContent: e.target.checked })}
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

            {/* SECTION: TYPOGRAPHY (When Text Nodes are selected - Single or Multiple!) */}
            {hasTextNodes && (
              <div className="p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-zinc-300">Typography</span>
                  <Type className="w-3.5 h-3.5 text-zinc-400" />
                </div>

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
                      value={displayFontFamily}
                      onChange={(e) => handleUpdateTextProps({ fontFamily: e.target.value })}
                      className="w-full bg-transparent text-zinc-100 text-xs outline-none cursor-pointer truncate"
                    >
                      <option value="Inter, sans-serif" className="bg-zinc-800">Inter (Default)</option>
                      <option value="Roboto, sans-serif" className="bg-zinc-800">Roboto</option>
                      <option value="'SF Pro Display', -apple-system, sans-serif" className="bg-zinc-800">SF Pro Display</option>
                      <option value="'Poppins', sans-serif" className="bg-zinc-800">Poppins</option>
                      <option value="'Montserrat', sans-serif" className="bg-zinc-800">Montserrat</option>
                      <option value="'Open Sans', sans-serif" className="bg-zinc-800">Open Sans</option>
                      <option value="'Lato', sans-serif" className="bg-zinc-800">Lato</option>
                      <option value="'Playfair Display', serif" className="bg-zinc-800">Playfair Display (Serif)</option>
                      <option value="'Fira Code', monospace" className="bg-zinc-800">Fira Code (Code)</option>
                      <option value="'JetBrains Mono', monospace" className="bg-zinc-800">JetBrains Mono</option>
                      <option value="monospace" className="bg-zinc-800">System Monospace</option>
                      <option value="serif" className="bg-zinc-800">System Serif</option>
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
              </div>
            )}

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
                        className="w-12 bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-xs text-right font-mono"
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
            </div>

            {/* SECTION 6: EFFECTS */}
            <div className="p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Effects</span>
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
              </div>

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
            </div>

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
      {/* Figma Color Picker Modal */}
      {activeColorPicker && (
        <FigmaColorPickerModal
          isOpen={!!activeColorPicker}
          onClose={() => setActiveColorPicker(null)}
          color={activeColorPicker.color}
          opacity={activeColorPicker.opacity}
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
