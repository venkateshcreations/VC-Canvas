import React from 'react';
import { useDocumentStore } from '../../core/document/DocumentStore';

export const BottomStatusBar: React.FC = () => {
  const {
    activeTool,
    viewport,
    cursorWorldPos,
    selectedIds,
    autosaveStatus,
    lastAutosaveTime,
  } = useDocumentStore();

  const formatTime = (ts: number | null) => {
    if (!ts) return '';
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <footer className="h-7 glass-panel border-t border-ui-border flex items-center justify-between px-3.5 select-none text-[11px] text-ui-muted font-mono z-40">
      {/* Left: Active Tool & Coordinates */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-ui-panel/80 border border-ui-border">
          <span className="w-1.5 h-1.5 rounded-full bg-ui-accent shadow-[0_0_6px_rgba(79,140,255,0.7)]" />
          <span className="text-ui-text capitalize font-sans font-medium">{activeTool} Tool</span>
        </div>

        <div className="flex items-center gap-2.5 tabular-nums text-[10px]">
          <span>X: <strong className="text-ui-text font-medium">{Math.round(cursorWorldPos.x)}</strong></span>
          <span>Y: <strong className="text-ui-text font-medium">{Math.round(cursorWorldPos.y)}</strong></span>
        </div>
      </div>

      {/* Center: Selection Count */}
      <div className="text-ui-text font-sans">
        {selectedIds.length === 0 ? (
          <span className="text-ui-muted text-[11px]">VC-Canvas Studio Ready</span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-ui-accent/15 text-ui-accent border border-ui-accent/25 font-medium text-[10px]">
            {selectedIds.length} {selectedIds.length === 1 ? 'layer' : 'layers'} selected
          </span>
        )}
      </div>

      {/* Right: Autosave status & Zoom */}
      <div className="flex items-center gap-3">
        {autosaveStatus === 'saving' && (
          <span className="text-ui-muted font-sans animate-pulse">Autosaving...</span>
        )}
        {autosaveStatus === 'saved' && (
          <span className="text-emerald-400 font-sans text-[10px]">
            Saved {lastAutosaveTime ? `· ${formatTime(lastAutosaveTime)}` : ''}
          </span>
        )}
        <span className="px-2 py-0.5 rounded-md bg-ui-panel/80 border border-ui-border text-ui-text tabular-nums font-medium">
          {Math.round(viewport.zoom * 100)}%
        </span>
      </div>
    </footer>
  );
};
