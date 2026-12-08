import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  MousePointer2,
  Frame,
  Square,
  Circle,
  Minus,
  PenTool,
  Pencil,
  Type,
  Hand,
  LayoutGrid,
  ZoomIn,
  Maximize2,
  Ruler,
  Group,
  Ungroup,
  Layout,
  Component,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  ClipboardCopy,
  ClipboardPaste,
  Play,
  MonitorPlay,
  Download,
  Command,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode } from '../../core/document/types';
import { TransformManager } from '../../core/canvas/TransformManager';

interface QuickActionsPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface QuickActionItem {
  id: string;
  label: string;
  category: 'Tools' | 'View' | 'Object' | 'Preview' | 'Export';
  shortcut?: string;
  keywords?: string;
  icon: React.ReactNode;
  run: () => void;
}

function fuzzyScore(query: string, text: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const t = text.toLowerCase();

  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  const idx = t.indexOf(q);
  if (idx !== -1) return 60 - Math.min(20, idx);

  // Sequential character fuzzy match
  let qi = 0;
  let score = 0;
  let consecutive = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      consecutive++;
      score += 2 + consecutive;
    } else {
      consecutive = 0;
    }
  }
  return qi === q.length ? score : 0;
}

function zoomToNodes(nodes: SceneNode[]): void {
  if (nodes.length === 0) return;
  const bounds = TransformManager.getCollectiveBounds(nodes);
  if (!bounds) return;
  const screenW = Math.max(200, window.innerWidth - 300);
  const screenH = Math.max(200, window.innerHeight - 100);
  const zoomX = screenW / Math.max(1, bounds.width);
  const zoomY = screenH / Math.max(1, bounds.height);
  const newZoom = Math.min(2, Math.max(0.1, Math.min(zoomX, zoomY) * 0.85));
  useDocumentStore.getState().setViewport({
    zoom: newZoom,
    panX: window.innerWidth / 2 - (bounds.x + bounds.width / 2) * newZoom,
    panY: window.innerHeight / 2 - (bounds.y + bounds.height / 2) * newZoom,
  });
}

export const QuickActionsPalette: React.FC<QuickActionsPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const actions: QuickActionItem[] = useMemo(
    () => [
      // Tools
      {
        id: 'tool-select',
        label: 'Select Tool',
        category: 'Tools',
        shortcut: 'V',
        keywords: 'move cursor pointer arrow',
        icon: <MousePointer2 className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('select'),
      },
      {
        id: 'tool-frame',
        label: 'Frame Tool',
        category: 'Tools',
        shortcut: 'F',
        keywords: 'artboard container',
        icon: <Frame className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('frame'),
      },
      {
        id: 'tool-rectangle',
        label: 'Rectangle Tool',
        category: 'Tools',
        shortcut: 'R',
        keywords: 'box shape rect',
        icon: <Square className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('rectangle'),
      },
      {
        id: 'tool-ellipse',
        label: 'Ellipse Tool',
        category: 'Tools',
        shortcut: 'O',
        keywords: 'circle oval shape',
        icon: <Circle className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('ellipse'),
      },
      {
        id: 'tool-line',
        label: 'Line Tool',
        category: 'Tools',
        shortcut: 'L',
        keywords: 'stroke divider',
        icon: <Minus className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('line'),
      },
      {
        id: 'tool-pen',
        label: 'Pen Tool',
        category: 'Tools',
        shortcut: 'P',
        keywords: 'vector bezier path',
        icon: <PenTool className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('pen'),
      },
      {
        id: 'tool-pencil',
        label: 'Pencil Tool',
        category: 'Tools',
        shortcut: 'Shift+P',
        keywords: 'freehand draw sketch',
        icon: <Pencil className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('pencil'),
      },
      {
        id: 'tool-text',
        label: 'Text Tool',
        category: 'Tools',
        shortcut: 'T',
        keywords: 'typography font label',
        icon: <Type className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('text'),
      },
      {
        id: 'tool-hand',
        label: 'Hand Tool',
        category: 'Tools',
        shortcut: 'H',
        keywords: 'pan drag canvas',
        icon: <Hand className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('hand'),
      },
      {
        id: 'tool-section',
        label: 'Section Tool',
        category: 'Tools',
        shortcut: 'Shift+S',
        keywords: 'organize group area',
        icon: <LayoutGrid className="w-4 h-4" />,
        run: () => useDocumentStore.getState().setActiveTool('section'),
      },

      // View / Zoom
      {
        id: 'view-zoom-100',
        label: 'Zoom to 100%',
        category: 'View',
        shortcut: 'Shift+0',
        keywords: 'actual size reset viewport',
        icon: <ZoomIn className="w-4 h-4" />,
        run: () => useDocumentStore.getState().resetViewport(),
      },
      {
        id: 'view-zoom-fit',
        label: 'Zoom to Fit',
        category: 'View',
        shortcut: 'Shift+1',
        keywords: 'fit all canvas',
        icon: <Maximize2 className="w-4 h-4" />,
        run: () => {
          const store = useDocumentStore.getState();
          const page =
            store.document.pages.find((p) => p.id === store.document.activePageId) ||
            store.document.pages[0];
          zoomToNodes(page.nodes);
        },
      },
      {
        id: 'view-zoom-selection',
        label: 'Zoom to Selection',
        category: 'View',
        shortcut: 'Shift+2',
        keywords: 'focus selected layer',
        icon: <Maximize2 className="w-4 h-4" />,
        run: () => {
          const store = useDocumentStore.getState();
          const nodes = store.selectedIds
            .map((id) => store.findNode(id))
            .filter((n): n is SceneNode => n !== null);
          zoomToNodes(nodes);
        },
      },
      {
        id: 'view-toggle-rulers',
        label: 'Toggle Rulers',
        category: 'View',
        shortcut: 'Shift+R',
        keywords: 'guides measure',
        icon: <Ruler className="w-4 h-4" />,
        run: () => useDocumentStore.getState().toggleRulers(),
      },

      // Object / Arrange
      {
        id: 'obj-group',
        label: 'Group Selection',
        category: 'Object',
        shortcut: 'Ctrl+G',
        keywords: 'combine group layers',
        icon: <Group className="w-4 h-4" />,
        run: () => useDocumentStore.getState().groupSelected(),
      },
      {
        id: 'obj-ungroup',
        label: 'Ungroup Selection',
        category: 'Object',
        shortcut: 'Ctrl+Shift+G',
        keywords: 'break apart ungroup',
        icon: <Ungroup className="w-4 h-4" />,
        run: () => useDocumentStore.getState().ungroupSelected(),
      },
      {
        id: 'obj-add-autolayout',
        label: 'Add Auto Layout',
        category: 'Object',
        shortcut: 'Shift+A',
        keywords: 'flex stack container',
        icon: <Layout className="w-4 h-4" />,
        run: () => useDocumentStore.getState().addAutoLayoutToSelection(),
      },
      {
        id: 'obj-remove-autolayout',
        label: 'Remove Auto Layout',
        category: 'Object',
        shortcut: 'Alt+Shift+A',
        keywords: 'disable flex stack',
        icon: <Layout className="w-4 h-4" />,
        run: () => {
          const store = useDocumentStore.getState();
          for (const id of store.selectedIds) {
            store.updateAutoLayout(id, { layoutMode: 'none' });
          }
        },
      },
      {
        id: 'obj-create-component',
        label: 'Create Component',
        category: 'Object',
        shortcut: 'Ctrl+Alt+K',
        keywords: 'symbol reusable master',
        icon: <Component className="w-4 h-4" />,
        run: () => useDocumentStore.getState().createComponentFromSelection(),
      },
      {
        id: 'obj-detach-instance',
        label: 'Detach Instance',
        category: 'Object',
        shortcut: 'Ctrl+Alt+B',
        keywords: 'break component unlink',
        icon: <Component className="w-4 h-4" />,
        run: () => useDocumentStore.getState().detachSelectedInstance(),
      },
      {
        id: 'obj-duplicate',
        label: 'Duplicate Selection',
        category: 'Object',
        shortcut: 'Ctrl+D',
        keywords: 'clone copy',
        icon: <Copy className="w-4 h-4" />,
        run: () => useDocumentStore.getState().duplicateSelected(),
      },
      {
        id: 'obj-flip-h',
        label: 'Flip Horizontal',
        category: 'Object',
        shortcut: 'Shift+H',
        keywords: 'mirror x',
        icon: <FlipHorizontal2 className="w-4 h-4" />,
        run: () => useDocumentStore.getState().flipHorizontalSelected(),
      },
      {
        id: 'obj-flip-v',
        label: 'Flip Vertical',
        category: 'Object',
        shortcut: 'Shift+V',
        keywords: 'mirror y',
        icon: <FlipVertical2 className="w-4 h-4" />,
        run: () => useDocumentStore.getState().flipVerticalSelected(),
      },
      {
        id: 'obj-copy-props',
        label: 'Copy Properties',
        category: 'Object',
        shortcut: 'Ctrl+Alt+C',
        keywords: 'style fill stroke effects opacity',
        icon: <ClipboardCopy className="w-4 h-4" />,
        run: () => useDocumentStore.getState().copyProperties(),
      },
      {
        id: 'obj-paste-props',
        label: 'Paste Properties',
        category: 'Object',
        shortcut: 'Ctrl+Alt+V',
        keywords: 'apply style fill stroke effects opacity',
        icon: <ClipboardPaste className="w-4 h-4" />,
        run: () => useDocumentStore.getState().pasteProperties(),
      },

      // Preview & Export
      {
        id: 'preview-inline',
        label: 'In-Canvas Preview',
        category: 'Preview',
        shortcut: 'Shift+Space',
        keywords: 'floating prototype player',
        icon: <MonitorPlay className="w-4 h-4" />,
        run: () => useDocumentStore.getState().togglePreview(),
      },
      {
        id: 'preview-present',
        label: 'Present Mode',
        category: 'Preview',
        shortcut: 'Ctrl+Alt+Enter',
        keywords: 'fullscreen prototype play',
        icon: <Play className="w-4 h-4" />,
        run: () => useDocumentStore.getState().openPrototype(),
      },
      {
        id: 'export-open',
        label: 'Export Selection / Frame',
        category: 'Export',
        keywords: 'png svg pdf download',
        icon: <Download className="w-4 h-4" />,
        run: () => useDocumentStore.getState().openExport(),
      },
    ],
    []
  );

  const filteredActions = useMemo(() => {
    if (!query.trim()) return actions;
    return actions
      .map((action) => {
        const haystack = `${action.label} ${action.category} ${action.shortcut || ''} ${action.keywords || ''}`;
        const score = Math.max(
          fuzzyScore(query, action.label),
          fuzzyScore(query, haystack) * 0.7
        );
        return { action, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.action);
  }, [actions, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-idx="${selectedIndex}"]`) as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const executeAction = (action: QuickActionItem) => {
    onClose();
    action.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredActions.length === 0 ? 0 : (prev + 1) % filteredActions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredActions.length === 0 ? 0 : (prev - 1 + filteredActions.length) % filteredActions.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filteredActions[selectedIndex];
      if (chosen) executeAction(chosen);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] backdrop-blur-md bg-black/60 flex items-start justify-center pt-[14vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        onKeyDown={handleKeyDown}
        className="w-full max-w-lg glass-floating animate-vc-pop rounded-2xl overflow-hidden text-zinc-100 flex flex-col"
      >
        {/* Search Bar */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, zoom, arrange, prototype, export..."
            className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
          />
          <span className="text-[10px] font-mono text-zinc-500 bg-white/5 px-1.5 py-0.5 rounded border border-white/10 shrink-0">
            ESC
          </span>
        </div>

        {/* Results List */}
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto py-1.5 custom-scrollbar">
          {filteredActions.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-zinc-500 flex flex-col items-center gap-1.5">
              <Command className="w-5 h-5 text-zinc-600" />
              <span>No matching quick actions for "{query}"</span>
            </div>
          ) : (
            filteredActions.map((action, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={action.id}
                  data-idx={idx}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => executeAction(action)}
                  className={`w-full px-4 py-2 flex items-center justify-between text-left transition-colors ${
                    isSelected ? 'bg-[#0c8ce9]/25 text-white' : 'text-zinc-300 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={isSelected ? 'text-blue-400' : 'text-zinc-400'}>
                      {action.icon}
                    </span>
                    <span className="text-xs font-medium truncate">{action.label}</span>
                    <span className="text-[10px] text-zinc-500 bg-white/5 px-1.5 py-0.5 rounded">
                      {action.category}
                    </span>
                  </div>
                  {action.shortcut && (
                    <kbd className="text-[10px] font-mono text-zinc-400 bg-zinc-800/80 border border-white/10 px-1.5 py-0.5 rounded shrink-0">
                      {action.shortcut}
                    </kbd>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
