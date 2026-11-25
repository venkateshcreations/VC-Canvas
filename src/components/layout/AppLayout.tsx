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
import { FloatingPreview } from '../prototype/FloatingPreview';
import { MCPCommandCenterDialog } from '../mcp/MCPCommandCenterDialog';
import { AIDesignAssistantDialog } from '../ai/AIDesignAssistantDialog';
import { IconsLibraryDialog } from '../dialogs/IconsLibraryDialog';
import { DesignSystemDialog } from '../dialogs/DesignSystemDialog';
import { PluginManagerDialog } from '../plugins/PluginManagerDialog';
import { PluginPanelModal } from '../plugins/PluginPanelModal';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, FrameNode } from '../../core/document/types';
import { TransformManager } from '../../core/canvas/TransformManager';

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
    isIconsLibraryOpen,
    closeIconsLibrary,
    isDesignSystemOpen,
    closeDesignSystem,
    isPluginsOpen,
    closePlugins,
  } = useDocumentStore();

  // Global Keyboard Shortcuts (Figma-standard)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.getAttribute('contenteditable') === 'true'
      ) {
        return;
      }

      // Always retrieve the latest state directly from Zustand to avoid any stale closure bugs!
      const store = useDocumentStore.getState();
      const currentSelectedIds = store.selectedIds;
      const activeDoc = store.document;
      const activePage = activeDoc.pages.find((p) => p.id === activeDoc.activePageId) || activeDoc.pages[0];
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        store.saveProjectLocally(e.shiftKey);
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        store.duplicateSelected();
      } else if (isCmdOrCtrl && e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        store.copyProperties();
      } else if (isCmdOrCtrl && e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        store.pasteProperties();
      } else if (isCmdOrCtrl && e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        store.maskSelected();
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
        input.onchange = (ev: Event) => {
          const file = (ev.target as HTMLInputElement).files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              if (reader.result) {
                const img = new Image();
                img.onload = () => {
                  const newId = `img_${Date.now()}`;
                  store.addNode({
                    id: newId,
                    name: file.name.replace(/\.[^/.]+$/, ''),
                    type: 'image',
                    x: Math.round(-store.viewport.panX / store.viewport.zoom + 100),
                    y: Math.round(-store.viewport.panY / store.viewport.zoom + 100),
                    width: Math.min(600, img.width || 400),
                    height: Math.min(600, (img.width ? (600 / img.width) * img.height : 400)),
                    rotation: 0,
                    opacity: 1,
                    visible: true,
                    locked: false,
                    src: reader.result as string,
                    fills: [],
                    strokes: [],
                    effects: [],
                  });
                  store.setSelectedIds([newId]);
                };
                img.src = reader.result as string;
              }
            };
            reader.readAsDataURL(file);
          }
        };
        input.click();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        store.copySelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        store.cutSelected();
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        store.pasteToReplace();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        store.paste();
      } else if (isCmdOrCtrl && e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        store.createComponentFromSelection();
      } else if ((isCmdOrCtrl && e.key.toLowerCase() === 'e') || (e.altKey && e.shiftKey && e.key.toUpperCase() === 'F')) {
        e.preventDefault();
        store.flattenSelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.altKey) store.frameSelected();
        else if (e.shiftKey) store.ungroupSelected();
        else store.groupSelected();
      } else if (
        e.code === 'BracketRight' ||
        e.key === ']' ||
        e.key === '}'
      ) {
        // Figma layer reorder: ] alone or Ctrl+Shift+] brings to front, Ctrl+] brings forward
        e.preventDefault();
        if (e.shiftKey || !isCmdOrCtrl) {
          store.bringToFront();
        } else {
          store.bringForward();
        }
      } else if (
        e.code === 'BracketLeft' ||
        e.key === '[' ||
        e.key === '{'
      ) {
        // Figma layer reorder: [ alone or Ctrl+Shift+[ sends to back, Ctrl+[ sends backward
        e.preventDefault();
        if (e.shiftKey || !isCmdOrCtrl) {
          store.sendToBack();
        } else {
          store.sendBackward();
        }
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        store.toggleVisibilitySelected();
      } else if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        store.toggleLockSelected();
      } else if (!isCmdOrCtrl && e.shiftKey && e.key.toUpperCase() === 'H') {
        e.preventDefault();
        store.flipHorizontalSelected();
      } else if (!isCmdOrCtrl && e.shiftKey && e.key.toUpperCase() === 'V') {
        e.preventDefault();
        store.flipVerticalSelected();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        store.toggleRulers();
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (store.isAiOpen) store.closeAi();
        else store.openAi();
      } else if (isCmdOrCtrl && e.key === '0') {
        e.preventDefault();
        store.resetViewport();
      } else if (isCmdOrCtrl && e.key === '1') {
        // Zoom to fit selection or canvas (Figma standard)
        e.preventDefault();
        const nodesToFit = currentSelectedIds.length > 0
          ? currentSelectedIds.map((id) => store.findNode(id)).filter((n): n is SceneNode => n !== null)
          : activePage.nodes;
        if (nodesToFit.length > 0) {
          const bounds = TransformManager.getCollectiveBounds(nodesToFit);
          if (bounds) {
            const screenW = window.innerWidth - 300;
            const screenH = window.innerHeight - 100;
            const zoomX = screenW / Math.max(1, bounds.width);
            const zoomY = screenH / Math.max(1, bounds.height);
            const newZoom = Math.min(2, Math.max(0.1, Math.min(zoomX, zoomY) * 0.85));
            store.setViewport({
              zoom: newZoom,
              panX: (window.innerWidth / 2) - (bounds.x + bounds.width / 2) * newZoom,
              panY: (window.innerHeight / 2) - (bounds.y + bounds.height / 2) * newZoom,
            });
          }
        }
      } else if (isCmdOrCtrl && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        store.setViewport({ zoom: store.viewport.zoom * 1.25 });
      } else if (isCmdOrCtrl && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        store.setViewport({ zoom: store.viewport.zoom * 0.8 });
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        store.setSelectedIds(activePage.nodes.map((n) => n.id));
      } else if (!isCmdOrCtrl && e.shiftKey && e.key.toUpperCase() === 'A') {
        // Figma Shift+A: Add Auto Layout
        e.preventDefault();
        if (currentSelectedIds.length === 1) {
          const target = store.findNode(currentSelectedIds[0]);
          if (target && target.type === 'frame') {
            const cur = (target as FrameNode).layoutMode;
            store.updateAutoLayout(target.id, { layoutMode: cur && cur !== 'none' ? 'none' : 'vertical' });
          } else {
            store.frameSelected();
          }
        } else if (currentSelectedIds.length > 1) {
          store.frameSelected();
        }
      } else if (e.altKey && e.shiftKey && e.key.toUpperCase() === 'A') {
        // Figma Alt+Shift+A: Remove Auto Layout
        e.preventDefault();
        for (const id of currentSelectedIds) {
          store.updateAutoLayout(id, { layoutMode: 'none' });
        }
      } else if (e.key === 'Enter') {
        // Figma: Enter drills down into children, Shift+Enter selects parent container
        if (currentSelectedIds.length === 1) {
          e.preventDefault();
          const currNode = store.findNode(currentSelectedIds[0]);
          if (e.shiftKey) {
            // Select parent
            if (currNode && currNode.parentId) {
              store.setSelectedIds([currNode.parentId]);
            }
          } else {
            // Drill down into children
            if (currNode && currNode.children && currNode.children.length > 0) {
              // Select top-most child (last item in children array)
              store.setSelectedIds([currNode.children[currNode.children.length - 1].id]);
            }
          }
        }
      } else if (e.key === 'Tab') {
        // Figma: Tab selects next sibling, Shift+Tab selects previous sibling
        if (currentSelectedIds.length === 1) {
          e.preventDefault();
          const currNode = store.findNode(currentSelectedIds[0]);
          if (currNode) {
            let siblings = activePage.nodes;
            if (currNode.parentId) {
              const parent = store.findNode(currNode.parentId);
              if (parent && parent.children) siblings = parent.children;
            }
            if (siblings.length > 1) {
              const idx = siblings.findIndex((s) => s.id === currNode.id);
              if (idx !== -1) {
                const nextIdx = e.shiftKey
                  ? (idx - 1 + siblings.length) % siblings.length
                  : (idx + 1) % siblings.length;
                store.setSelectedIds([siblings[nextIdx].id]);
              }
            }
          }
        }
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Up', 'Down', 'Left', 'Right'].includes(e.key)) {
        // Figma Arrow Keys: Nudge 1px, Shift + Arrow: Nudge 10px (Big Nudge)
        if (currentSelectedIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = (e.key === 'ArrowRight' || e.key === 'Right') ? step : (e.key === 'ArrowLeft' || e.key === 'Left') ? -step : 0;
          const dy = (e.key === 'ArrowDown' || e.key === 'Down') ? step : (e.key === 'ArrowUp' || e.key === 'Up') ? -step : 0;
          store.nudgeSelected(dx, dy);
        }
      } else if (isCmdOrCtrl && e.altKey && e.key === 'Enter') {
        // Figma Ctrl+Alt+Enter: Present Interactive Prototype
        e.preventDefault();
        store.openPrototype();
      } else if (!isCmdOrCtrl && e.shiftKey && (e.code === 'Space' || e.key === ' ')) {
        // Figma Shift+Space: In-Canvas Preview Window
        e.preventDefault();
        store.togglePreview();
      } else if (e.key === 'Escape') {
        if (store.activeInteractionModal) {
          store.setActiveInteractionModal(null);
          return;
        }
        if (store.isPreviewOpen) {
          store.closePreview();
          return;
        }
        if (store.isPrototypeOpen) {
          store.closePrototype();
          return;
        }
        if (store.activeTool !== 'select') {
          store.setActiveTool('select');
          return;
        }
        if (currentSelectedIds.length > 0) {
          store.setSelectedIds([]);
          return;
        }
      } else if (isCmdOrCtrl && e.key === 'Backspace') {
        e.preventDefault();
        store.ungroupSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        store.deleteSelected();
      } else if (!isCmdOrCtrl && !e.altKey) {
        // Opacity shortcuts: 1=10%, 2=20%, ... 9=90%, 0=100% (Figma Standard)
        if (currentSelectedIds.length > 0 && /^[0-9]$/.test(e.key)) {
          e.preventDefault();
          const opacityVal = e.key === '0' ? 1 : Number(e.key) / 10;
          for (const id of currentSelectedIds) {
            store.updateNode(id, { opacity: opacityVal });
          }
        } else if (e.shiftKey && e.key.toUpperCase() === 'P') store.setActiveTool('pencil');
        else if (e.shiftKey && e.key.toUpperCase() === 'S') store.setActiveTool('section');
        else if (e.key.toLowerCase() === 'v') store.setActiveTool('select');
        else if (e.key.toLowerCase() === 'k') store.setActiveTool('scale');
        else if (e.key.toLowerCase() === 's') store.setActiveTool('slice');
        else if (e.key.toLowerCase() === 'h') store.setActiveTool('hand');
        else if (e.key.toLowerCase() === 'r') store.setActiveTool('rectangle');
        else if (e.key.toLowerCase() === 'o') store.setActiveTool('ellipse');
        else if (e.key.toLowerCase() === 't') store.setActiveTool('text');
        else if (e.key.toLowerCase() === 'f') store.setActiveTool('frame');
        else if (e.key.toLowerCase() === 'l') store.setActiveTool('line');
        else if (e.key.toLowerCase() === 'p') store.setActiveTool('pen');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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
      <FloatingPreview />
      <ExportDialog isOpen={isExportOpen} onClose={closeExport} />
      <MCPCommandCenterDialog isOpen={isMcpOpen} onClose={closeMcp} />
      <AIDesignAssistantDialog isOpen={isAiOpen} onClose={closeAi} />
      <IconsLibraryDialog isOpen={isIconsLibraryOpen} onClose={closeIconsLibrary} />
      <DesignSystemDialog isOpen={isDesignSystemOpen} onClose={closeDesignSystem} />
      <PluginManagerDialog isOpen={isPluginsOpen} onClose={closePlugins} />
      <PluginPanelModal />
      <ShortcutsDialog isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <SettingsDialog isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};
