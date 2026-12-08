import React, { useState, useRef, useEffect } from 'react';
import {
  MousePointer,
  Hand,
  Square,
  Circle,
  Triangle,
  Star,
  Type,
  PenTool,
  Pencil,
  Minus,
  ArrowUpRight,
  Image as ImageIcon,
  Layout,
  Component,
  Cpu,
  Sparkles,
  Puzzle,
  ChevronDown,
  GripVertical,
  Maximize2,
  LayoutGrid,
  Crop,
  ArrowLeftRight,
  AlignCenterHorizontal,
  AlignCenterVertical,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { ToolType, ImageNode, SceneNode } from '../../core/document/types';
import { CoordinateTransform } from '../../core/canvas/CoordinateTransform';
import { FRAME_PRESETS, FramePreset } from '../../core/layout/framePresets';

const findNodeById = (nodes: SceneNode[], id: string): SceneNode | null => {
  for (const n of nodes) {
    if (n.id === id) return n;
    if ('children' in n && Array.isArray(n.children)) {
      const found = findNodeById(n.children, id);
      if (found) return found;
    }
  }
  return null;
};

export const FloatingToolbar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const {
    activeTool,
    setActiveTool,
    viewport,
    createFrameFromPreset,
    createComponentFromSelection,
    selectedIds,
    openMcp,
    openAi,
    openPlugins,
    openIconsLibrary,
    document: doc,
    addNode,
    alignSelected,
    tidyUpSelected,
    swapFrameOrientation,
  } = useDocumentStore();

  const [activeShapeTool, setActiveShapeTool] = useState<ToolType>('rectangle');
  const [activePenTool, setActivePenTool] = useState<ToolType>('pen');

  // Sync split-button icons when activeTool changes via keyboard shortcuts
  useEffect(() => {
    if (['rectangle', 'ellipse', 'polygon', 'star', 'line', 'arrow'].includes(activeTool)) {
      setActiveShapeTool(activeTool);
    } else if (activeTool === 'pen' || activeTool === 'pencil') {
      setActivePenTool(activeTool);
    }
  }, [activeTool]);

  // Popover menus
  const [openMenu, setOpenMenu] = useState<'shape' | 'frame' | 'pen' | 'select' | null>(null);

  // Dragging toolbar position state
  const [toolbarPos, setToolbarPos] = useState<{ x: number; y: number } | null>(null);
  const isDraggingToolbarRef = useRef(false);
  const dragStartOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handlePointerDownGrip = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingToolbarRef.current = true;
    const rect = toolbarRef.current?.getBoundingClientRect();
    if (rect) {
      dragStartOffsetRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingToolbarRef.current) return;
      const nextX = Math.max(10, Math.min(window.innerWidth - 300, e.clientX - dragStartOffsetRef.current.x));
      const nextY = Math.max(10, Math.min(window.innerHeight - 80, e.clientY - dragStartOffsetRef.current.y));
      setToolbarPos({ x: nextX, y: nextY });
    };

    const handlePointerUp = () => {
      isDraggingToolbarRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleImageImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const centerWorld = CoordinateTransform.screenToWorld(600, 400, viewport);
        const maxDim = 400;
        let w = img.naturalWidth || 300;
        let h = img.naturalHeight || 300;

        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = (h / w) * maxDim;
            w = maxDim;
          } else {
            w = (w / h) * maxDim;
            h = maxDim;
          }
        }

        const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
        const newImageNode: ImageNode = {
          id: `img_${Date.now()}`,
          name: file.name.replace(/\.[^/.]+$/, '') || `Image ${activePage.nodes.length + 1}`,
          type: 'image',
          x: Math.round(centerWorld.x - w / 2),
          y: Math.round(centerWorld.y - h / 2),
          width: Math.round(w),
          height: Math.round(h),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          src,
          fills: [],
          strokes: [],
          effects: [],
        };
        let parentFrameId: string | undefined = undefined;
        if (selectedIds.length === 1) {
          const sel = findNodeById(activePage.nodes, selectedIds[0]);
          if (sel && sel.type === 'frame') parentFrameId = sel.id;
        }

        addNode(newImageNode, parentFrameId);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setOpenMenu(null);
  };

  const getShapeIcon = () => {
    switch (activeShapeTool) {
      case 'ellipse':
        return <Circle className="w-4 h-4" />;
      case 'polygon':
        return <Triangle className="w-4 h-4" />;
      case 'star':
        return <Star className="w-4 h-4" />;
      case 'line':
        return <Minus className="w-4 h-4" />;
      case 'arrow':
        return <ArrowUpRight className="w-4 h-4" />;
      default:
        return <Square className="w-4 h-4" />;
    }
  };

  const isShapeActive = ['rectangle', 'ellipse', 'polygon', 'star', 'line', 'arrow'].includes(activeTool);
  const isPenActive = ['pen', 'pencil'].includes(activeTool);

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  const selectedNodes = activePage
    ? selectedIds.map((id) => findNodeById(activePage.nodes, id)).filter((n): n is SceneNode => Boolean(n))
    : [];
  const hasFrameSelected = selectedNodes.some((n) => n.type === 'frame');
  const showContextualActions = selectedIds.length >= 1 && (selectedIds.length >= 2 || hasFrameSelected);

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageImport}
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
      />

      <div
        ref={toolbarRef}
        style={
          toolbarPos
            ? { left: `${toolbarPos.x}px`, top: `${toolbarPos.y}px`, transform: 'none' }
            : { left: '50%', bottom: '24px', transform: 'translateX(-50%)' }
        }
        className="fixed z-40 glass-floating rounded-2xl px-2 py-1.5 flex items-center gap-1 select-none text-ui-text text-xs transition-all duration-150"
      >
        {/* Drag Grip Handle */}
        <div
          onPointerDown={handlePointerDownGrip}
          onDoubleClick={() => setToolbarPos(null)}
          className="cursor-grab active:cursor-grabbing p-1 text-ui-muted hover:text-ui-text transition-colors duration-150 flex items-center justify-center rounded-lg"
          title="Drag to reposition • Double-click to reset"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </div>

        {/* 1. Select / Move / Scale Tool */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={() => {
                setActiveTool(activeTool === 'scale' ? 'scale' : 'select');
                setOpenMenu(null);
              }}
              className={`p-2 rounded-l-xl flex items-center justify-center transition-all duration-150 ${
                activeTool === 'select' || activeTool === 'scale'
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
              title={activeTool === 'scale' ? 'Scale (K)' : 'Move (V)'}
            >
              {activeTool === 'scale' ? (
                <Maximize2 className="w-4 h-4" />
              ) : (
                <MousePointer className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === 'select' ? null : 'select');
              }}
              className={`px-1 py-2 rounded-r-xl transition-all duration-150 ${
                activeTool === 'select' || activeTool === 'scale'
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {openMenu === 'select' && (
            <div className="absolute bottom-full mb-2 left-0 w-44 glass-floating animate-vc-pop rounded-xl p-1.5 z-50 flex flex-col gap-0.5">
              <button
                onClick={() => {
                  setActiveTool('select');
                  setOpenMenu(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between text-xs transition-colors duration-150 ${
                  activeTool === 'select' ? 'bg-ui-accent text-white' : 'text-ui-text hover:bg-ui-hover'
                }`}
              >
                <span className="flex items-center gap-2">
                  <MousePointer className="w-3.5 h-3.5" /> Move
                </span>
                <span className={`text-[10px] font-mono ${activeTool === 'select' ? 'text-white/80' : 'text-ui-muted'}`}>V</span>
              </button>
              <button
                onClick={() => {
                  setActiveTool('scale');
                  setOpenMenu(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between text-xs transition-colors duration-150 ${
                  activeTool === 'scale' ? 'bg-ui-accent text-white' : 'text-ui-text hover:bg-ui-hover'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Maximize2 className="w-3.5 h-3.5" /> Scale
                </span>
                <span className={`text-[10px] font-mono ${activeTool === 'scale' ? 'text-white/80' : 'text-ui-muted'}`}>K</span>
              </button>
            </div>
          )}
        </div>

        {/* 2. Region Tools (Frame, Section, Slice) with Presets */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={() => {
                setActiveTool(activeTool === 'section' ? 'section' : activeTool === 'slice' ? 'slice' : 'frame');
                setOpenMenu(null);
              }}
              className={`p-2 rounded-l-xl flex items-center justify-center transition-all duration-150 ${
                activeTool === 'frame' || activeTool === 'section' || activeTool === 'slice'
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
              title={activeTool === 'section' ? 'Section (Shift+S)' : activeTool === 'slice' ? 'Slice (S)' : 'Frame (F)'}
            >
              {activeTool === 'section' ? (
                <LayoutGrid className="w-4 h-4" />
              ) : activeTool === 'slice' ? (
                <Crop className="w-4 h-4" />
              ) : (
                <Layout className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === 'frame' ? null : 'frame');
              }}
              className={`px-1 py-2 rounded-r-xl transition-all duration-150 ${
                activeTool === 'frame' || activeTool === 'section' || activeTool === 'slice'
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {openMenu === 'frame' && (
            <div className="absolute bottom-full mb-2 left-0 w-64 glass-floating animate-vc-pop rounded-xl p-1.5 z-50 flex flex-col gap-1">
              <div className="px-2 py-1 text-[10px] font-semibold text-ui-muted uppercase tracking-wider">
                Region Tools
              </div>
              <button
                onClick={() => {
                  setActiveTool('frame');
                  setOpenMenu(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between text-xs transition-colors duration-150 ${
                  activeTool === 'frame' ? 'bg-ui-accent text-white' : 'text-ui-text hover:bg-ui-hover'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Layout className="w-3.5 h-3.5" /> Frame
                </span>
                <span className={`text-[10px] font-mono ${activeTool === 'frame' ? 'text-white/80' : 'text-ui-muted'}`}>F</span>
              </button>
              <button
                onClick={() => {
                  setActiveTool('section');
                  setOpenMenu(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between text-xs transition-colors duration-150 ${
                  activeTool === 'section' ? 'bg-ui-accent text-white' : 'text-ui-text hover:bg-ui-hover'
                }`}
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid className="w-3.5 h-3.5" /> Section
                </span>
                <span className={`text-[10px] font-mono ${activeTool === 'section' ? 'text-white/80' : 'text-ui-muted'}`}>Shift+S</span>
              </button>
              <button
                onClick={() => {
                  setActiveTool('slice');
                  setOpenMenu(null);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between text-xs transition-colors duration-150 ${
                  activeTool === 'slice' ? 'bg-ui-accent text-white' : 'text-ui-text hover:bg-ui-hover'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Crop className="w-3.5 h-3.5" /> Slice
                </span>
                <span className={`text-[10px] font-mono ${activeTool === 'slice' ? 'text-white/80' : 'text-ui-muted'}`}>S</span>
              </button>

              <div className="h-px bg-ui-border my-1" />
              <div className="px-2 py-1 text-[10px] font-semibold text-ui-muted uppercase tracking-wider">
                Device Presets
              </div>
              {FRAME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    createFrameFromPreset(preset);
                    setOpenMenu(null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-left hover:bg-ui-hover flex items-center justify-between text-xs transition-colors duration-150"
                >
                  <span className="font-medium text-ui-text">{preset.name}</span>
                  <span className="text-[11px] text-ui-muted tabular-nums">
                    {preset.width} × {preset.height}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3. Shape Tools Dropdown */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={() => {
                setActiveTool(activeShapeTool);
                setOpenMenu(null);
              }}
              className={`p-2 rounded-l-xl flex items-center justify-center transition-all duration-150 ${
                isShapeActive
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
              title={`${activeShapeTool.toUpperCase()}`}
            >
              {getShapeIcon()}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === 'shape' ? null : 'shape');
              }}
              className={`px-1 py-2 rounded-r-xl transition-all duration-150 ${
                isShapeActive
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {openMenu === 'shape' && (
            <div className="absolute bottom-full mb-2 left-0 w-52 glass-floating animate-vc-pop rounded-xl p-1.5 z-50 flex flex-col gap-0.5">
              <button
                onClick={() => {
                  setActiveShapeTool('rectangle');
                  setActiveTool('rectangle');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <Square className="w-3.5 h-3.5 text-ui-muted" /> Rectangle
                </span>
                <span className="text-[10px] text-ui-muted font-mono">R</span>
              </button>
              <button
                onClick={() => {
                  setActiveShapeTool('ellipse');
                  setActiveTool('ellipse');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <Circle className="w-3.5 h-3.5 text-ui-muted" /> Ellipse
                </span>
                <span className="text-[10px] text-ui-muted font-mono">O</span>
              </button>
              <button
                onClick={() => {
                  setActiveShapeTool('polygon');
                  setActiveTool('polygon');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <Triangle className="w-3.5 h-3.5 text-ui-muted" /> Polygon
                </span>
              </button>
              <button
                onClick={() => {
                  setActiveShapeTool('star');
                  setActiveTool('star');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <Star className="w-3.5 h-3.5 text-ui-muted" /> Star
                </span>
              </button>
              <button
                onClick={() => {
                  setActiveShapeTool('line');
                  setActiveTool('line');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <Minus className="w-3.5 h-3.5 text-ui-muted" /> Line
                </span>
                <span className="text-[10px] text-ui-muted font-mono">L</span>
              </button>
              <button
                onClick={() => {
                  setActiveShapeTool('arrow');
                  setActiveTool('arrow');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <ArrowUpRight className="w-3.5 h-3.5 text-ui-muted" /> Arrow
                </span>
                <span className="text-[10px] text-ui-muted font-mono">Shift+L</span>
              </button>
              <div className="h-px bg-ui-border my-1" />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center gap-2 transition-colors duration-150"
              >
                <ImageIcon className="w-3.5 h-3.5 text-ui-muted" /> Place Image...
              </button>
            </div>
          )}
        </div>

        {/* 4. Pen / Pencil Tool */}
        <div className="relative">
          <div className="flex items-center">
            <button
              onClick={() => {
                setActiveTool(activePenTool);
                setOpenMenu(null);
              }}
              className={`p-2 rounded-l-xl flex items-center justify-center transition-all duration-150 ${
                isPenActive
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
              title="Vector Tools (P)"
            >
              {activePenTool === 'pencil' ? (
                <Pencil className="w-4 h-4" />
              ) : (
                <PenTool className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === 'pen' ? null : 'pen');
              }}
              className={`px-1 py-2 rounded-r-xl transition-all duration-150 ${
                isPenActive
                  ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                  : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
              }`}
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {openMenu === 'pen' && (
            <div className="absolute bottom-full mb-2 left-0 w-48 glass-floating animate-vc-pop rounded-xl p-1.5 z-50 flex flex-col gap-0.5">
              <button
                onClick={() => {
                  setActivePenTool('pen');
                  setActiveTool('pen');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <PenTool className="w-3.5 h-3.5 text-ui-muted" /> Pen Tool
                </span>
                <span className="text-[10px] text-ui-muted font-mono">P</span>
              </button>
              <button
                onClick={() => {
                  setActivePenTool('pencil');
                  setActiveTool('pencil');
                  setOpenMenu(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-left text-ui-text hover:bg-ui-hover flex items-center justify-between transition-colors duration-150"
              >
                <span className="flex items-center gap-2">
                  <Pencil className="w-3.5 h-3.5 text-ui-muted" /> Pencil Tool
                </span>
                <span className="text-[10px] text-ui-muted font-mono">Shift+P</span>
              </button>
            </div>
          )}
        </div>

        {/* 5. Text Tool */}
        <button
          onClick={() => {
            setActiveTool('text');
            setOpenMenu(null);
          }}
          className={`p-2 rounded-xl flex items-center justify-center transition-all duration-150 ${
            activeTool === 'text'
              ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
              : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
          }`}
          title="Text (T)"
        >
          <Type className="w-4 h-4" />
        </button>

        {/* 6. Component Creation */}
        <button
          onClick={createComponentFromSelection}
          disabled={selectedIds.length === 0}
          className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-ui-hover hover:text-ui-text disabled:opacity-30 disabled:pointer-events-none"
          title="Create Component (Ctrl+Alt+K)"
        >
          <Component className="w-4 h-4 text-purple-400" />
        </button>

        {/* 7. Hand / Pan Tool */}
        <button
          onClick={() => {
            setActiveTool('hand');
            setOpenMenu(null);
          }}
          className={`p-2 rounded-xl flex items-center justify-center transition-all duration-150 ${
            activeTool === 'hand'
              ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
              : 'text-ui-muted hover:bg-ui-hover hover:text-ui-text'
          }`}
          title="Hand / Pan (H or Space+Drag)"
        >
          <Hand className="w-4 h-4" />
        </button>

        {/* Contextual Selection Quick Actions */}
        {showContextualActions && (
          <>
            <div className="w-px h-5 bg-ui-border mx-1" />
            <div className="flex items-center gap-0.5">
              {selectedIds.length >= 2 && (
                <>
                  <button
                    onClick={tidyUpSelected}
                    className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-ui-hover hover:text-ui-text"
                    title="Tidy Up (Ctrl+Alt+Shift+T)"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => alignSelected('hcenter')}
                    className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-ui-hover hover:text-ui-text"
                    title="Align Horizontal Center (Alt+H)"
                  >
                    <AlignCenterHorizontal className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => alignSelected('vcenter')}
                    className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-ui-hover hover:text-ui-text"
                    title="Align Vertical Center (Alt+V)"
                  >
                    <AlignCenterVertical className="w-4 h-4" />
                  </button>
                </>
              )}
              {hasFrameSelected && (
                <button
                  onClick={swapFrameOrientation}
                  className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-ui-hover hover:text-ui-text"
                  title="Swap Frame Orientation (Portrait ↔ Landscape)"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        )}

        {/* Divider */}
        <div className="w-px h-5 bg-ui-border mx-1" />

        {/* 8. AI Assistant */}
        <button
          onClick={openAi}
          className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-gradient-to-r hover:from-indigo-600/25 hover:to-purple-600/25 hover:text-purple-400"
          title="AI Design Assistant (Ctrl+J)"
        >
          <Sparkles className="w-4 h-4 text-indigo-400" />
        </button>

        {/* 9. MCP Command Center */}
        <button
          onClick={openMcp}
          className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-cyan-600/15 hover:text-cyan-400"
          title="MCP Command Center (Ctrl+M)"
        >
          <Cpu className="w-4 h-4 text-cyan-400" />
        </button>

        {/* 10. Plugins */}
        <button
          onClick={openPlugins}
          className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-amber-600/15 hover:text-amber-400"
          title="Plugins Manager"
        >
          <Puzzle className="w-4 h-4 text-amber-400" />
        </button>

        {/* 11. Free Icons Library */}
        <button
          onClick={openIconsLibrary}
          className="p-2 rounded-xl flex items-center justify-center transition-all duration-150 text-ui-muted hover:bg-emerald-600/15 hover:text-emerald-400"
          title="Free Icons Library (300+ Vector Icons)"
        >
          <LayoutGrid className="w-4 h-4 text-emerald-400" />
        </button>
      </div>
    </>
  );
};
