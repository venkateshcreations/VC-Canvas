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
    <footer className="h-6 bg-ui-bg border-t border-ui-border flex items-center justify-between px-3 select-none text-[11px] text-ui-muted font-mono z-40">
      {/* Left: Active Tool & Coordinates */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-ui-accent" />
          <span className="text-ui-text capitalize font-sans">{activeTool} Tool</span>
        </div>

        <div className="flex items-center gap-2">
          <span>X: {Math.round(cursorWorldPos.x)}</span>
          <span>Y: {Math.round(cursorWorldPos.y)}</span>
        </div>
      </div>

      {/* Center: Selection Count */}
      <div className="text-ui-text font-sans">
        {selectedIds.length === 0 ? (
          <span>No selection</span>
        ) : (
          <span className="text-ui-accent font-medium">
            {selectedIds.length} {selectedIds.length === 1 ? 'layer' : 'layers'} selected
          </span>
        )}
      </div>

      {/* Right: Autosave status & Zoom */}
      <div className="flex items-center gap-4">
        {autosaveStatus === 'saving' && (
          <span className="text-ui-muted">Autosaving...</span>
        )}
        {autosaveStatus === 'saved' && (
          <span className="text-emerald-400">
            Autosaved {lastAutosaveTime ? `(${formatTime(lastAutosaveTime)})` : ''}
          </span>
        )}
        <span>{Math.round(viewport.zoom * 100)}%</span>
      </div>
    </footer>
  );
};
