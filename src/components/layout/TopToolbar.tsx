import React, { useRef } from 'react';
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
  ZoomIn,
  ZoomOut,
  Maximize2,
  Play,
  Download,
  Layout,
  Component,
  Undo2,
  Redo2,
  Cpu,
  Sparkles,
  Puzzle,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { ToolType, ImageNode } from '../../core/document/types';
import { CoordinateTransform } from '../../core/canvas/CoordinateTransform';
import { FRAME_PRESETS } from '../../core/layout/framePresets';
import { WindowPlayIcon } from '../prototype/FloatingPreview';

export const TopToolbar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    activeTool,
    setActiveTool,
    viewport,
    setViewport,
    undo,
    redo,
    canUndo,
    canRedo,
    addNode,
    createFrameFromPreset,
    createComponentFromSelection,
    booleanOperation,
    findNode,
    selectedIds,
    openPrototype,
    togglePreview,
    isPreviewOpen,
    openExport,
    openMcp,
    openAi,
    openPlugins,
    document: doc,
  } = useDocumentStore();

  const tools: { id: ToolType; label: string; shortcut?: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer },
    { id: 'hand', label: 'Hand / Pan', shortcut: 'H', icon: Hand },
    { id: 'frame', label: 'Frame', shortcut: 'F', icon: Layout },
    { id: 'rectangle', label: 'Rectangle', shortcut: 'R', icon: Square },
    { id: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
    { id: 'polygon', label: 'Polygon', icon: Triangle },
    { id: 'star', label: 'Star', icon: Star },
    { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
    { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
    { id: 'pen', label: 'Pen Tool', shortcut: 'P', icon: PenTool },
    { id: 'pencil', label: 'Pencil Tool', icon: Pencil },
    { id: 'text', label: 'Text', shortcut: 'T', icon: Type },
  ];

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
          src,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          x: Math.round(centerWorld.x - w / 2),
          y: Math.round(centerWorld.y - h / 2),
          width: Math.round(w),
          height: Math.round(h),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [],
          strokes: [],
          effects: [],
        };

        addNode(newImageNode);
        setActiveTool('select');
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const zoomPercent = Math.round(viewport.zoom * 100);
  const shapeTypes = new Set(['rectangle', 'ellipse', 'polygon', 'star', 'path']);
  const selectedShapeCount =
    selectedIds.length >= 2
      ? selectedIds.filter((id) => {
          const n = findNode(id);
          return n ? shapeTypes.has(n.type) : false;
        }).length
      : 0;
  const showBooleanGroup = selectedShapeCount >= 2;

  return (
    <div className="h-10 bg-ui-panel border-b border-ui-border flex items-center justify-between px-3 select-none text-xs text-ui-text z-40">
      {/* Left Tools */}
      <div className="flex items-center gap-1">
        {tools.map((t) => {
          const Icon = t.icon;
          const isActive = activeTool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTool(t.id)}
              title={`${t.label}${t.shortcut ? ` (${t.shortcut})` : ''}`}
              className={`p-1.5 rounded flex items-center gap-1 transition-colors ${
                isActive
                  ? 'bg-ui-accent text-white shadow-sm'
                  : 'text-ui-muted hover:text-ui-text hover:bg-ui-hover'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        {/* Image Import Button */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.svg"
          onChange={handleImageImport}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          title="Import Image (PNG, JPG, SVG)"
          className="p-1.5 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors"
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        {/* Frame Presets Quick Selector */}
        <select
          value=""
          onChange={(e) => {
            const preset = FRAME_PRESETS.find((p) => p.id === e.target.value);
            if (preset) {
              createFrameFromPreset(preset);
            }
            e.target.value = '';
          }}
          title="Insert Device Frame Preset"
          className="h-7 px-1.5 text-[11px] bg-ui-bg hover:bg-ui-hover text-ui-muted hover:text-ui-text border border-ui-border rounded cursor-pointer outline-none transition-colors"
        >
          <option value="" disabled>+ Frame Preset</option>
          <optgroup label="Desktop">
            {FRAME_PRESETS.filter((p) => p.category === 'Desktop').map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.width}x{p.height})</option>
            ))}
          </optgroup>
          <optgroup label="Tablet">
            {FRAME_PRESETS.filter((p) => p.category === 'Tablet').map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.width}x{p.height})</option>
            ))}
          </optgroup>
          <optgroup label="Mobile">
            {FRAME_PRESETS.filter((p) => p.category === 'Mobile').map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.width}x{p.height})</option>
            ))}
          </optgroup>
          <optgroup label="Social">
            {FRAME_PRESETS.filter((p) => p.category === 'Social').map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.width}x{p.height})</option>
            ))}
          </optgroup>
        </select>

        {/* Create Component Button */}
        <button
          onClick={createComponentFromSelection}
          disabled={selectedIds.length === 0}
          title={selectedIds.length === 0 ? 'Select layer to create component' : 'Create Component (Ctrl+Alt+K)'}
          className={`p-1.5 rounded flex items-center gap-1 transition-colors ${
            selectedIds.length > 0
              ? 'text-purple-400 hover:text-white hover:bg-purple-600 shadow-sm'
              : 'text-ui-muted opacity-30 cursor-not-allowed'
          }`}
        >
          <Component className="w-4 h-4" />
        </button>

        {/* Boolean Operations Button Group (2+ shapes selected) */}
        {showBooleanGroup && (
          <div
            className="flex items-center bg-ui-bg border border-ui-border rounded px-0.5 py-0.5 ml-1 gap-0.5"
            title="Boolean Operations"
          >
            <button
              onClick={() => booleanOperation('union')}
              title="Union Selection"
              className="p-1 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
                <path d="M2 2h7v3h5v9H5v-3H2V2z" />
              </svg>
            </button>
            <button
              onClick={() => booleanOperation('subtract')}
              title="Subtract Selection"
              className="p-1 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M2 2h8v3H5v5H2V2z" fill="currentColor" stroke="none" />
                <rect x="6" y="6" width="8" height="8" rx="0.5" strokeDasharray="2 1.5" />
              </svg>
            </button>
            <button
              onClick={() => booleanOperation('intersect')}
              title="Intersect Selection"
              className="p-1 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="2" y="2" width="8" height="8" strokeDasharray="2 1.5" />
                <rect x="6" y="6" width="8" height="8" strokeDasharray="2 1.5" />
                <rect x="6" y="6" width="4" height="4" fill="currentColor" stroke="none" />
              </svg>
            </button>
            <button
              onClick={() => booleanOperation('exclude')}
              title="Exclude Selection"
              className="p-1 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor" fillRule="evenodd">
                <path d="M2 2h8v8H2V2zm4 4h8v8H6V6z" />
              </svg>
            </button>
          </div>
        )}

        <div className="h-4 w-px bg-ui-border mx-1.5" />

        {/* Undo / Redo */}
        <button
          onClick={undo}
          disabled={!canUndo()}
          title="Undo (Ctrl+Z)"
          className={`p-1.5 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors ${
            !canUndo() && 'opacity-30 cursor-not-allowed'
          }`}
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo()}
          title="Redo (Ctrl+Y)"
          className={`p-1.5 rounded text-ui-muted hover:text-ui-text hover:bg-ui-hover transition-colors ${
            !canRedo() && 'opacity-30 cursor-not-allowed'
          }`}
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* Zoom Controls */}
        <div className="flex items-center bg-ui-bg border border-ui-border rounded px-1.5 py-0.5">
          <button
            onClick={() => setViewport({ zoom: viewport.zoom * 0.8 })}
            title="Zoom Out"
            className="p-1 text-ui-muted hover:text-ui-text"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="w-12 text-center text-[11px] font-mono text-ui-text">
            {zoomPercent}%
          </span>
          <button
            onClick={() => setViewport({ zoom: viewport.zoom * 1.25 })}
            title="Zoom In"
            className="p-1 text-ui-muted hover:text-ui-text"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewport({ zoom: 1.0 })}
            title="Reset to 100%"
            className="p-1 text-ui-muted hover:text-ui-text ml-1 border-l border-ui-border pl-1.5"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>

        {/* Preview in Window (Shift+Space) matching Figma's [▷] Preview */}
        <button
          onClick={togglePreview}
          title="Preview in Window (Shift+Space)"
          className={`px-2.5 py-1 rounded flex items-center gap-1.5 transition-colors font-medium text-[11px] ${
            isPreviewOpen
              ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40'
              : 'bg-ui-hover hover:bg-ui-active text-ui-text'
          }`}
        >
          <WindowPlayIcon className="w-3.5 h-3.5 text-blue-400" />
          <span>Preview</span>
        </button>

        {/* Present / Play Prototype Button */}
        <button
          onClick={openPrototype}
          title="Present Interactive Prototype (Ctrl+Alt+Enter)"
          className="px-2.5 py-1 bg-ui-hover hover:bg-ui-active text-ui-text rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
          <span>Present</span>
        </button>

        {/* MCP Command Center Button */}
        <button
          onClick={openMcp}
          title="MCP Command Center (Zero Quotas)"
          className="px-2.5 py-1 bg-ui-hover hover:bg-ui-active text-ui-text rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Cpu className="w-3.5 h-3.5 text-ui-accent" />
          <span>MCP</span>
        </button>

        {/* AI Design Assistant Button */}
        <button
          onClick={openAi}
          title="AI Design Assistant (Ctrl+J)"
          className="px-2.5 py-1 bg-purple-950/40 hover:bg-purple-900/60 text-purple-300 border border-purple-500/30 rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>AI</span>
        </button>

        {/* Plugins Manager Button */}
        <button
          onClick={openPlugins}
          title="Plugin Manager & Extensions"
          className="px-2.5 py-1 bg-ui-hover hover:bg-ui-active text-ui-text rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Puzzle className="w-3.5 h-3.5 text-amber-400" />
          <span>Plugins</span>
        </button>

        {/* Export Button */}
        <button
          onClick={openExport}
          title="Export Asset (PNG, SVG, JPG, PDF)"
          className="px-2.5 py-1 bg-ui-accent hover:bg-ui-accent-hover text-white rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </div>
  );
};
