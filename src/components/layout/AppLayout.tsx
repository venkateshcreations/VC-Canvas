import React, { useState, useEffect } from 'react';
import { AppHeader } from './AppHeader';
import { FloatingToolbar } from './FloatingToolbar';
import { LeftSidebar } from './LeftSidebar';
import { RightInspector } from './RightInspector';
import { BottomStatusBar } from './BottomStatusBar';
import { InfiniteCanvas } from '../canvas/InfiniteCanvas';
import { ShortcutsDialog } from '../dialogs/ShortcutsDialog';
import { SettingsDialog } from '../dialogs/SettingsDialog';
import { ExportDialog } from '../dialogs/ExportDialog';
import { PrototypePlayer } from '../prototype/PrototypePlayer';
import { MCPCommandCenterDialog } from '../mcp/MCPCommandCenterDialog';
import { AIDesignAssistantDialog } from '../ai/AIDesignAssistantDialog';
import { PluginManagerDialog } from '../plugins/PluginManagerDialog';
import { PluginPanelModal } from '../plugins/PluginPanelModal';
import { useDocumentStore } from '../../core/document/DocumentStore';

export const AppLayout: React.FC = () => {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    document: doc,
    undo,
    redo,
    saveProjectLocally,
    deleteSelected,
    duplicateSelected,
    copySelected,
    cutSelected,
    paste,
    groupSelected,
    ungroupSelected,
    frameSelected,
    bringForward,
    sendBackward,
    bringToFront,
    sendToBack,
    toggleVisibilitySelected,
    toggleLockSelected,
    flipHorizontalSelected,
    flipVerticalSelected,
    nudgeSelected,
    toggleRulers,
    setActiveTool,
    resetViewport,
    setViewport,
    viewport,
    createComponentFromSelection,
    selectedIds,
    setSelectedIds,
    updateNode,
    findNode,
    isPrototypeOpen,
    closePrototype,
    isExportOpen,
    closeExport,
    isMcpOpen,
    closeMcp,
    isAiOpen,
    openAi,
    closeAi,
    isPluginsOpen,
    closePlugins,
  } = useDocumentStore();

  // Global Keyboard Shortcuts (Figma-standard)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveProjectLocally(e.shiftKey);
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        copySelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        cutSelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        paste();
      } else if (isCmdOrCtrl && e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        createComponentFromSelection();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.altKey) frameSelected();
        else if (e.shiftKey) ungroupSelected();
        else groupSelected();
      } else if (
        e.code === 'BracketRight' ||
        e.key === ']' ||
        e.key === '}'
      ) {
        // Figma layer reorder: ] alone or Ctrl+Shift+] brings to front, Ctrl+] brings forward
        e.preventDefault();
        if (e.shiftKey || !isCmdOrCtrl) {
          bringToFront();
        } else {
          bringForward();
        }
      } else if (
        e.code === 'BracketLeft' ||
        e.key === '[' ||
        e.key === '{'
      ) {
        // Figma layer reorder: [ alone or Ctrl+Shift+[ sends to back, Ctrl+[ sends backward
        e.preventDefault();
        if (e.shiftKey || !isCmdOrCtrl) {
          sendToBack();
        } else {
          sendBackward();
        }
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        toggleVisibilitySelected();
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLockSelected();
      } else if (!isCmdOrCtrl && e.shiftKey && e.key.toUpperCase() === 'H') {
        e.preventDefault();
        flipHorizontalSelected();
      } else if (!isCmdOrCtrl && e.shiftKey && e.key.toUpperCase() === 'V') {
        e.preventDefault();
        flipVerticalSelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        toggleRulers();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (isAiOpen) closeAi();
        else openAi();
      } else if (isCmdOrCtrl && e.key === '0') {
        e.preventDefault();
        resetViewport();
      } else if (isCmdOrCtrl && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setViewport({ zoom: viewport.zoom * 1.25 });
      } else if (isCmdOrCtrl && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        setViewport({ zoom: viewport.zoom * 0.8 });
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
        setSelectedIds(activePage.nodes.map((n) => n.id));
      } else if (e.key === 'Enter') {
        // Figma: Enter drills down into children, Shift+Enter selects parent container
        if (selectedIds.length === 1) {
          e.preventDefault();
          const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
          const currNode = findNode(selectedIds[0]);
          if (e.shiftKey) {
            // Select parent
            if (currNode && currNode.parentId) {
              setSelectedIds([currNode.parentId]);
            }
          } else {
            // Drill down into children
            if (currNode && currNode.children && currNode.children.length > 0) {
              // Select top-most child (last item in children array)
              setSelectedIds([currNode.children[currNode.children.length - 1].id]);
            }
          }
        }
      } else if (e.key === 'Tab') {
        // Figma: Tab selects next sibling, Shift+Tab selects previous sibling
        if (selectedIds.length === 1) {
          e.preventDefault();
          const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
          const currNode = findNode(selectedIds[0]);
          if (currNode) {
            let siblings = activePage.nodes;
            if (currNode.parentId) {
              const parent = findNode(currNode.parentId);
              if (parent && parent.children) siblings = parent.children;
            }
            if (siblings.length > 1) {
              const idx = siblings.findIndex((s) => s.id === currNode.id);
              if (idx !== -1) {
                const nextIdx = e.shiftKey
                  ? (idx - 1 + siblings.length) % siblings.length
                  : (idx + 1) % siblings.length;
                setSelectedIds([siblings[nextIdx].id]);
              }
            }
          }
        }
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
          const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
          nudgeSelected(dx, dy);
        }
      } else if (e.key === 'Escape') {
        setSelectedIds([]);
        setActiveTool('select');
      } else if (isCmdOrCtrl && e.key === 'Backspace') {
        e.preventDefault();
        ungroupSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (!isCmdOrCtrl && !e.altKey) {
        // Opacity shortcuts: 1=10%, 2=20%, ... 9=90%, 0=100% (Figma Standard)
        if (selectedIds.length > 0 && /^[0-9]$/.test(e.key)) {
          e.preventDefault();
          const opacityVal = e.key === '0' ? 1 : Number(e.key) / 10;
          for (const id of selectedIds) {
            updateNode(id, { opacity: opacityVal });
          }
        } else if (e.key.toLowerCase() === 'v') setActiveTool('select');
        else if (e.key.toLowerCase() === 'h') setActiveTool('hand');
        else if (e.key.toLowerCase() === 'r') setActiveTool('rectangle');
        else if (e.key.toLowerCase() === 'o') setActiveTool('ellipse');
        else if (e.key.toLowerCase() === 't') setActiveTool('text');
        else if (e.key.toLowerCase() === 'f') setActiveTool('frame');
        else if (e.key.toLowerCase() === 'l') setActiveTool('line');
        else if (e.key.toLowerCase() === 'p') setActiveTool('pen');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    undo,
    redo,
    saveProjectLocally,
    deleteSelected,
    duplicateSelected,
    copySelected,
    cutSelected,
    paste,
    groupSelected,
    ungroupSelected,
    frameSelected,
    bringForward,
    sendBackward,
    bringToFront,
    sendToBack,
    toggleVisibilitySelected,
    toggleLockSelected,
    flipHorizontalSelected,
    flipVerticalSelected,
    nudgeSelected,
    toggleRulers,
    setActiveTool,
    resetViewport,
    setViewport,
    viewport,
  ]);

  return (
    <div className="flex flex-col h-screen w-screen bg-canvas-bg text-ui-text overflow-hidden font-sans">
      <AppHeader
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <div className="flex-1 flex overflow-hidden relative">
        <LeftSidebar />
        <InfiniteCanvas />
        <FloatingToolbar />
        <RightInspector />
      </div>
      <BottomStatusBar />

      {/* Modals & Overlays */}
      <PrototypePlayer isOpen={isPrototypeOpen} onClose={closePrototype} />
      <ExportDialog isOpen={isExportOpen} onClose={closeExport} />
      <MCPCommandCenterDialog isOpen={isMcpOpen} onClose={closeMcp} />
      <AIDesignAssistantDialog isOpen={isAiOpen} onClose={closeAi} />
      <PluginManagerDialog isOpen={isPluginsOpen} onClose={closePlugins} />
      <PluginPanelModal />
      <ShortcutsDialog isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <SettingsDialog isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};
