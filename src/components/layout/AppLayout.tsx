import React, { useState, useEffect } from 'react';
import { AppHeader } from './AppHeader';
import { TopToolbar } from './TopToolbar';
import { LeftSidebar } from './LeftSidebar';
import { RightInspector } from './RightInspector';
import { BottomStatusBar } from './BottomStatusBar';
import { InfiniteCanvas } from '../canvas/InfiniteCanvas';
import { ShortcutsDialog } from '../dialogs/ShortcutsDialog';
import { SettingsDialog } from '../dialogs/SettingsDialog';
import { useDocumentStore } from '../../core/document/DocumentStore';

export const AppLayout: React.FC = () => {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    undo,
    redo,
    saveProjectLocally,
    deleteSelected,
    setActiveTool,
    resetViewport,
    setViewport,
    viewport,
  } = useDocumentStore();

  // Global Keyboard Shortcuts (Figma-standard)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveProjectLocally(e.shiftKey);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        resetViewport();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setViewport({ zoom: viewport.zoom * 1.25 });
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        setViewport({ zoom: viewport.zoom * 0.8 });
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (e.key.toLowerCase() === 'v') {
        setActiveTool('select');
      } else if (e.key.toLowerCase() === 'h') {
        setActiveTool('hand');
      } else if (e.key.toLowerCase() === 'r') {
        setActiveTool('rectangle');
      } else if (e.key.toLowerCase() === 'o') {
        setActiveTool('ellipse');
      } else if (e.key.toLowerCase() === 't') {
        setActiveTool('text');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, saveProjectLocally, deleteSelected, setActiveTool, resetViewport, setViewport, viewport]);

  return (
    <div className="flex flex-col h-screen w-screen bg-canvas-bg text-ui-text overflow-hidden font-sans">
      <AppHeader
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <TopToolbar />
      <div className="flex-1 flex overflow-hidden relative">
        <LeftSidebar />
        <InfiniteCanvas />
        <RightInspector />
      </div>
      <BottomStatusBar />

      {/* Modals */}
      <ShortcutsDialog isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <SettingsDialog isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};
