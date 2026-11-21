import React from 'react';
import {
  MousePointer,
  Hand,
  Square,
  Circle,
  Type,
  PenTool,
  Minus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Play,
  Download,
  Layout,
  Undo2,
  Redo2,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { ToolType } from '../../core/document/types';

export const TopToolbar: React.FC = () => {
  const {
    activeTool,
    setActiveTool,
    viewport,
    setViewport,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useDocumentStore();

  const tools: { id: ToolType; label: string; shortcut: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer },
    { id: 'hand', label: 'Hand / Pan', shortcut: 'H', icon: Hand },
    { id: 'frame', label: 'Frame', shortcut: 'F', icon: Layout },
    { id: 'rectangle', label: 'Rectangle', shortcut: 'R', icon: Square },
    { id: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
    { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
    { id: 'pen', label: 'Pen Tool', shortcut: 'P', icon: PenTool },
    { id: 'text', label: 'Text', shortcut: 'T', icon: Type },
  ];

  const zoomPercent = Math.round(viewport.zoom * 100);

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
              title={`${t.label} (${t.shortcut})`}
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

        {/* Present / Play Prototype Button */}
        <button
          onClick={() => alert('Prototype presentation mode will open the interactive player.')}
          className="px-2.5 py-1 bg-ui-hover hover:bg-ui-active text-ui-text rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
          <span>Present</span>
        </button>

        {/* Export Button */}
        <button
          onClick={() => alert('Export dialog: Assets can be exported in PNG, SVG, JPG, PDF.')}
          className="px-2.5 py-1 bg-ui-accent hover:bg-ui-accent-hover text-white rounded flex items-center gap-1.5 transition-colors font-medium text-[11px]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </div>
  );
};
