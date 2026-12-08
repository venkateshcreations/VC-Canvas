import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode } from '../../core/document/types';
import { VectorShapeRenderer } from '../../core/canvas/VectorShapeRenderer';
import {
  Copy,
  Clipboard,
  Layers,
  ArrowUp,
  ArrowDown,
  Group,
  FolderPlus,
  Component,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  ChevronRight,
  Maximize2,
  Grid,
  Bot,
  Cpu,
  Puzzle,
} from 'lucide-react';

export interface ContextMenuProps {
  x: number;
  y: number;
  worldX: number;
  worldY: number;
  targetNode: SceneNode | null;
  onClose: () => void;
  onRename?: () => void;
}

const ALIGN_MENU_ITEMS: ReadonlyArray<{
  label: string;
  alignment: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom';
  shortcut: string;
}> = [
  { label: 'Align left', alignment: 'left', shortcut: 'Alt+A' },
  { label: 'Align center', alignment: 'hcenter', shortcut: 'Alt+H' },
  { label: 'Align right', alignment: 'right', shortcut: 'Alt+D' },
  { label: 'Align top', alignment: 'top', shortcut: 'Alt+W' },
  { label: 'Align middle', alignment: 'vcenter', shortcut: 'Alt+V' },
  { label: 'Align bottom', alignment: 'bottom', shortcut: 'Alt+S' },
];

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  worldX,
  worldY,
  targetNode,
  onClose,
  onRename,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const submenuTimerRef = useRef<number | null>(null);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);
  const [submenuCoords, setSubmenuCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [measuredHeight, setMeasuredHeight] = useState<number>(0);

  const {
    selectedIds,
    clipboard,
    copySelected,
    pasteAt,
    pasteToReplace,
    pasteOverSelection,
    deleteSelected,
    groupSelected,
    ungroupSelected,
    flattenSelected,
    frameSelected,
    addAutoLayoutToSelection,
    bringForward,
    sendBackward,
    bringToFront,
    sendToBack,
    flipHorizontalSelected,
    flipVerticalSelected,
    toggleLockSelected,
    toggleVisibilitySelected,
    toggleRulers,
    createComponentFromSelection,
    createComponentSetFromSelection,
    addVariantToSelected,
    detachSelectedInstance,
    goToMainComponent,
    resetSelectedInstanceOverrides,
    pushSelectedOverridesToMain,
    booleanOperation,
    tidyUpSelection,
    alignSelected,
    tidyUpSelected,
    roundToPixelsSelected,
    swapFrameOrientation,
    selectSameFill,
    selectSameType,
    selectSameFont,
    openMcp,
    openAi,
    openPlugins,
    setActiveTool,
    updateAutoLayout,
    copyProperties,
    pasteProperties,
    maskSelected,
    addInteraction,
    editingPathNodeId,
    setEditingPathNodeId,
    simplifySelectedPath,
    reverseSelectedPath,
    outlineStrokeSelected,
    showOutlines,
    toggleOutlines,
    showPixelGrid,
    togglePixelGrid,
  } = useDocumentStore();

  const hasSelection = selectedIds.length > 0 || !!targetNode;
  const isFrame = targetNode?.type === 'frame';
  const isInstance = targetNode?.type === 'instance';
  const isPath = targetNode?.type === 'path';

  // Reposition if offscreen using measured menu height
  const menuWidth = 240;
  const maxMenuHeight = Math.min(measuredHeight || (hasSelection ? 680 : 380), window.innerHeight - 16);
  const adjustedX = Math.max(8, Math.min(x, window.innerWidth - menuWidth - 16));
  const adjustedY = Math.max(8, Math.min(y, window.innerHeight - maxMenuHeight - 8));
  const isSubmenuLeft = adjustedX > window.innerWidth - 440;

  useLayoutEffect(() => {
    if (menuRef.current) {
      setMeasuredHeight(menuRef.current.scrollHeight);
    }
  }, [hasSelection, selectedIds.length, targetNode?.id]);

  const openSubmenu = (id: string, triggerEl: HTMLElement, submenuWidth = 184) => {
    if (submenuTimerRef.current) {
      window.clearTimeout(submenuTimerRef.current);
      submenuTimerRef.current = null;
    }
    const rect = triggerEl.getBoundingClientRect();
    const left = isSubmenuLeft
      ? Math.max(8, rect.left - submenuWidth - 4)
      : Math.min(window.innerWidth - submenuWidth - 8, rect.right + 4);
    const top = Math.max(8, Math.min(rect.top - 4, window.innerHeight - 280));
    setSubmenuCoords({ top, left });
    setActiveSubmenu(id);
  };

  const scheduleCloseSubmenu = () => {
    if (submenuTimerRef.current) window.clearTimeout(submenuTimerRef.current);
    submenuTimerRef.current = window.setTimeout(() => {
      setActiveSubmenu(null);
    }, 140);
  };

  const cancelCloseSubmenu = () => {
    if (submenuTimerRef.current) {
      window.clearTimeout(submenuTimerRef.current);
      submenuTimerRef.current = null;
    }
  };

  // Close on outside click or escape
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inMenu = menuRef.current?.contains(target);
      const inSubmenu = submenuRef.current?.contains(target);
      if (!inMenu && !inSubmenu) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      if (submenuTimerRef.current) window.clearTimeout(submenuTimerRef.current);
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const handlePasteHereWithSystem = async (pasteX?: number, pasteY?: number, parentId?: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.read) {
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const reader = new FileReader();
            reader.onload = () => {
              const base64 = reader.result as string;
              const img = new Image();
              img.onload = () => {
                const maxDim = 800;
                let w = img.width || 400;
                let h = img.height || 300;
                if (w > maxDim || h > maxDim) {
                  if (w > h) {
                    h = Math.round((h * maxDim) / w);
                    w = maxDim;
                  } else {
                    w = Math.round((w * maxDim) / h);
                    h = maxDim;
                  }
                }
                const newId = `img_${Date.now()}`;
                const store = useDocumentStore.getState();
                store.addNode({
                  id: newId,
                  name: 'Pasted Image',
                  type: 'image',
                  parentId,
                  x: pasteX !== undefined ? pasteX : 100,
                  y: pasteY !== undefined ? pasteY : 100,
                  width: w,
                  height: h,
                  rotation: 0,
                  opacity: 1,
                  visible: true,
                  locked: false,
                  src: base64,
                  fills: [],
                  strokes: [],
                  effects: [],
                });
                store.setSelectedIds([newId]);
              };
              img.src = base64;
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      } catch (err) {
        // Fallback to internal clipboard
      }
    }
    pasteAt(pasteX, pasteY, parentId);
  };

  const handlePasteImageIntoShape = async () => {
    const applySrc = (src: string) => {
      const store = useDocumentStore.getState();
      const ids = store.selectedIds.length > 0 ? store.selectedIds : targetNode ? [targetNode.id] : [];
      const targetTypes = new Set([
        'rectangle',
        'ellipse',
        'polygon',
        'star',
        'path',
        'frame',
        'component',
        'instance',
        'image',
      ]);
      const nodes = ids
        .map((id) => store.findNode(id))
        .filter((n): n is SceneNode => n !== null && targetTypes.has(n.type));

      if (nodes.length === 0) return;

      VectorShapeRenderer.preloadImage(src);
      for (const node of nodes) {
        if (node.type === 'image') {
          store.updateNode(node.id, { src } as any);
        } else {
          const imageFill = {
            id: `f_img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            type: 'image' as const,
            imageUrl: src,
            opacity: 1,
            visible: true,
          };
          const otherFills = (node.fills || []).filter((f) => f.type !== 'image');
          store.updateNode(node.id, { fills: [...otherFills, imageFill] });
        }
      }
      store.commitHistory();
    };

    try {
      // 1. Electron native clipboard (works reliably in packaged .exe for screenshots, browser Copy Image, and copied files)
      const electronAPI = (window as any).electronAPI;
      if (electronAPI?.readClipboardImage) {
        const res = await electronAPI.readClipboardImage();
        if (res?.success && res.dataUrl) {
          applySrc(res.dataUrl);
          return;
        }
      }

      // 2. Internal canvas clipboard (if user copied an ImageNode or image-filled shape on canvas)
      const curStore = useDocumentStore.getState();
      if (curStore.clipboard && curStore.clipboard.length > 0) {
        const clipImg = curStore.clipboard.find((n) => n.type === 'image' && (n as any).src);
        if (clipImg) {
          applySrc((clipImg as any).src);
          return;
        }
        const clipFillImg = curStore.clipboard
          .flatMap((n) => n.fills || [])
          .find((f) => f.type === 'image' && f.imageUrl);
        if (clipFillImg?.imageUrl) {
          applySrc(clipFillImg.imageUrl);
          return;
        }
      }

      // 3. Browser Web Clipboard API fallback
      if (navigator.clipboard && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                applySrc(reader.result);
              }
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = (await navigator.clipboard.readText()).trim();
        if (text.startsWith('data:image/')) {
          applySrc(text);
          return;
        } else if (text.startsWith('<svg') && text.includes('</svg>')) {
          applySrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
          return;
        } else if (/^https?:\/\/.+\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(text)) {
          applySrc(text);
          return;
        }
      }

      // 4. Native file picker fallback when clipboard has no image
      if (electronAPI?.pickImageFile) {
        const picked = await electronAPI.pickImageFile();
        if (picked?.success && picked.dataUrl) {
          applySrc(picked.dataUrl);
          return;
        }
      }
    } catch {
      // Clipboard read not available or denied; try native file picker
      const electronAPI = (window as any).electronAPI;
      if (electronAPI?.pickImageFile) {
        const picked = await electronAPI.pickImageFile();
        if (picked?.success && picked.dataUrl) {
          applySrc(picked.dataUrl);
        }
      }
    }
  };

  const copyAs = async (format: 'svg' | 'css' | 'png') => {
    if (!targetNode) return;
    try {
      if (format === 'css') {
        const css = `/* ${targetNode.name} */\nwidth: ${targetNode.width}px;\nheight: ${targetNode.height}px;\nopacity: ${targetNode.opacity};`;
        await navigator.clipboard.writeText(css);
      } else if (format === 'svg') {
        const svg = `<svg width="${targetNode.width}" height="${targetNode.height}" viewBox="0 0 ${targetNode.width} ${targetNode.height}" xmlns="http://www.w3.org/2000/svg">\n  <!-- ${targetNode.name} -->\n</svg>`;
        await navigator.clipboard.writeText(svg);
      }
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
    onClose();
  };

  const menuContent = (
    <>
    <div
      ref={menuRef}
      style={{ left: adjustedX, top: adjustedY }}
      className="fixed z-[9999] w-60 max-h-[calc(100vh-16px)] overflow-y-auto glass-floating animate-vc-pop rounded-xl py-1.5 text-[12px] text-ui-text select-none"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {hasSelection ? (
        // Selected Object / Frame Context Menu (matches Figma snapshot 2)
        <div className="flex flex-col">
          <button
            onClick={() => {
              copySelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Copy</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+C</span>
          </button>

          <button
            onClick={() => {
              handlePasteHereWithSystem(worldX, worldY, isFrame ? targetNode.id : targetNode?.parentId);
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Paste here</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+V</span>
          </button>

          <button
            onClick={() => {
              handlePasteImageIntoShape();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Paste image into shape</span>
            <span className="text-[10px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+Shift+V</span>
          </button>

          <button
            onClick={() => {
              pasteToReplace();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Paste to replace</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Shift+R</span>
          </button>

          {clipboard.length > 0 && (
            <button
              onClick={() => {
                pasteOverSelection();
                onClose();
              }}
              className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
            >
              <span>Paste over selection</span>
              <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Shift+V</span>
            </button>
          )}

          {/* Copy/Paste as submenu */}
          <div
            onMouseEnter={(e) => openSubmenu('copy-as', e.currentTarget)}
            onMouseLeave={scheduleCloseSubmenu}
            onClick={(e) => openSubmenu('copy-as', e.currentTarget)}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
          >
            <span>Copy/Paste as</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </div>

          {/* Add motion submenu (Figma Exact Parity) */}
          <div
            onMouseEnter={(e) => openSubmenu('add-motion', e.currentTarget)}
            onMouseLeave={scheduleCloseSubmenu}
            onClick={(e) => openSubmenu('add-motion', e.currentTarget)}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
          >
            <span>Add motion</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </div>

          <div className="h-px bg-ui-border my-1 mx-2" />

          {/* Layer Ordering */}
          <button
            onClick={() => {
              bringToFront();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Bring to front</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">]</span>
          </button>

          <button
            onClick={() => {
              sendToBack();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Send to back</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">[</span>
          </button>

          <button
            onClick={() => {
              bringForward();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Bring forward</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+]</span>
          </button>

          <button
            onClick={() => {
              sendBackward();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Send backward</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+[</span>
          </button>

          <div className="h-px bg-ui-border my-1 mx-2" />

          {/* Grouping & Framing */}
          <button
            onClick={() => {
              groupSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Group selection</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+G</span>
          </button>

          <button
            onClick={() => {
              frameSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Frame selection</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+G</span>
          </button>

          <button
            onClick={() => {
              ungroupSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Ungroup</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+⌫</span>
          </button>

          <button
            onClick={() => {
              if (onRename) onRename();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Rename</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+R</span>
          </button>

          <button
            onClick={() => {
              // Set selected frame as file thumbnail
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Set as thumbnail</span>
          </button>

          <button
            onClick={() => {
              maskSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Use as mask</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+M</span>
          </button>

          <button
            onClick={() => {
              flattenSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Flatten selection</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+E</span>
          </button>

          {selectedIds.length >= 2 && (
            <>
              <div
                onMouseEnter={(e) => openSubmenu('boolean-ops', e.currentTarget)}
                onMouseLeave={scheduleCloseSubmenu}
                onClick={(e) => openSubmenu('boolean-ops', e.currentTarget)}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
              >
                <span>Boolean operations</span>
                <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
              </div>

              <div
                onMouseEnter={(e) => openSubmenu('align-arrange', e.currentTarget, 212)}
                onMouseLeave={scheduleCloseSubmenu}
                onClick={(e) => openSubmenu('align-arrange', e.currentTarget, 212)}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
              >
                <span>Align &amp; arrange</span>
                <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
              </div>

              <button
                onClick={() => {
                  tidyUpSelection();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Tidy up</span>
                <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+T</span>
              </button>
            </>
          )}

          {/* Select Same submenu */}
          <div
            onMouseEnter={(e) => openSubmenu('select-same', e.currentTarget)}
            onMouseLeave={scheduleCloseSubmenu}
            onClick={(e) => openSubmenu('select-same', e.currentTarget)}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
          >
            <span>Select same</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </div>

          <div className="h-px bg-ui-border my-1 mx-2" />

          {/* Auto layout & Components */}
          <button
            onClick={() => {
              addAutoLayoutToSelection();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>
              {(targetNode as any)?.layoutMode && (targetNode as any)?.layoutMode !== 'none'
                ? 'Toggle auto layout'
                : 'Add auto layout'}
            </span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Shift+A</span>
          </button>

          <button
            onClick={() => {
              createComponentFromSelection();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Create component</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+K</span>
          </button>

          {selectedIds.length > 1 && (
            <button
              onClick={() => {
                createComponentSetFromSelection();
                onClose();
              }}
              className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-purple-600 hover:text-white text-purple-400 transition-colors duration-100 text-left font-medium"
            >
              <span>Combine as variants</span>
              <span className="text-[11px] text-purple-400">❖</span>
            </button>
          )}

          {(targetNode?.type === 'component' || targetNode?.type === 'component-set') && (
            <button
              onClick={() => {
                addVariantToSelected();
                onClose();
              }}
              className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-purple-600 hover:text-white text-purple-400 transition-colors duration-100 text-left font-medium"
            >
              <span>Add variant</span>
              <span className="text-[11px] text-purple-400">+</span>
            </button>
          )}

          {isInstance && (
            <>
              <button
                onClick={() => {
                  goToMainComponent();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-purple-600 hover:text-white text-purple-400 transition-colors duration-100 text-left"
              >
                <span>Go to main component</span>
              </button>
              <button
                onClick={() => {
                  resetSelectedInstanceOverrides();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Reset all overrides</span>
              </button>
              <button
                onClick={() => {
                  pushSelectedOverridesToMain();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Push overrides to main component</span>
              </button>
              <button
                onClick={() => {
                  detachSelectedInstance();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Detach instance</span>
                <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+B</span>
              </button>
            </>
          )}

          <button
            onClick={() => {
              copyProperties();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Copy properties</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+C</span>
          </button>

          <button
            onClick={() => {
              pasteProperties();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Paste properties</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+V</span>
          </button>

          <button
            onClick={() => {
              openPlugins();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Plugins</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </button>

          {/* Widgets submenu (Figma Exact Parity) */}
          <div
            onMouseEnter={(e) => openSubmenu('widgets', e.currentTarget)}
            onMouseLeave={scheduleCloseSubmenu}
            onClick={(e) => openSubmenu('widgets', e.currentTarget)}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
          >
            <span>Widgets</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </div>

          <div className="h-px bg-ui-border my-1 mx-2" />

          {/* Visibility & Locking */}
          <button
            onClick={() => {
              toggleVisibilitySelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Show/Hide</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Shift+H</span>
          </button>

          <button
            onClick={() => {
              toggleLockSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Lock/Unlock</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Shift+L</span>
          </button>

          <div className="h-px bg-ui-border my-1 mx-2" />

          {/* Flip Transform */}
          <button
            onClick={() => {
              flipHorizontalSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Flip horizontal</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Shift+H</span>
          </button>

          <button
            onClick={() => {
              flipVerticalSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Flip vertical</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Shift+V</span>
          </button>

          {isFrame && (
            <button
              onClick={() => {
                swapFrameOrientation();
                onClose();
              }}
              className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
            >
              <span>Swap orientation</span>
            </button>
          )}

          <button
            onClick={() => {
              roundToPixelsSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Round to pixels</span>
          </button>

          {isPath && targetNode && (
            <>
              <div className="h-px bg-ui-border my-1 mx-2" />
              <button
                onClick={() => {
                  setEditingPathNodeId(editingPathNodeId === targetNode.id ? null : targetNode.id);
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>{editingPathNodeId === targetNode.id ? 'Done Editing Vector Points' : 'Edit Vector Points'}</span>
              </button>
              <button
                onClick={() => {
                  simplifySelectedPath();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Simplify Path</span>
              </button>
              <button
                onClick={() => {
                  reverseSelectedPath();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Reverse Path Direction</span>
              </button>
              <button
                onClick={() => {
                  outlineStrokeSelected();
                  onClose();
                }}
                className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>Outline Stroke</span>
                <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+O</span>
              </button>
            </>
          )}

          <div className="h-px bg-ui-border my-1 mx-2" />

          <button
            onClick={() => {
              deleteSelected();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between text-red-400 hover:bg-red-600 hover:text-white transition-colors duration-100 text-left"
          >
            <span>Delete</span>
            <span className="text-[11px] opacity-75">Del</span>
          </button>
        </div>
      ) : (
        // Blank Canvas Context Menu (matches Figma snapshot 3)
        <div className="flex flex-col">
          <button
            onClick={() => {
              handlePasteHereWithSystem(worldX, worldY);
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Paste here</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+V</span>
          </button>

          <div className="h-px bg-ui-border my-1 mx-2" />

          <button
            onClick={() => {
              toggleRulers();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Show/Hide rulers</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Shift+R</span>
          </button>

          <div className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-ui-muted">
            View
          </div>
          <button
            onClick={() => {
              toggleOutlines();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>{showOutlines ? '✓ ' : ''}Outlines View</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+Shift+O</span>
          </button>
          <button
            onClick={() => {
              togglePixelGrid();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>{showPixelGrid ? '✓ ' : ''}Pixel Grid</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Shift+&apos;</span>
          </button>

          <div className="h-px bg-ui-border my-1 mx-2" />

          <button
            onClick={() => {
              setActiveTool('frame');
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>New Frame</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">F</span>
          </button>

          <button
            onClick={() => {
              setActiveTool('rectangle');
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>New Rectangle</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">R</span>
          </button>

          <button
            onClick={() => {
              setActiveTool('text');
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>New Text</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">T</span>
          </button>

          <div className="h-px bg-ui-border my-1 mx-2" />

          <button
            onClick={() => {
              openMcp();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>MCP Command Center</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+M</span>
          </button>

          <button
            onClick={() => {
              openAi();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>AI Design Assistant</span>
            <span className="text-[11px] text-ui-muted group-hover:text-white/80">Ctrl+J</span>
          </button>

          <button
            onClick={() => {
              openPlugins();
              onClose();
            }}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
          >
            <span>Plugins</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </button>

          {/* Widgets submenu (Figma Exact Parity) */}
          <div
            onMouseEnter={(e) => openSubmenu('widgets', e.currentTarget)}
            onMouseLeave={scheduleCloseSubmenu}
            onClick={(e) => openSubmenu('widgets', e.currentTarget)}
            className="mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 cursor-pointer group"
          >
            <span>Widgets</span>
            <ChevronRight className="w-3.5 h-3.5 text-ui-muted group-hover:text-white/80" />
          </div>
        </div>
      )}
    </div>

    {/* Floating Submenu Portal (outside overflow-y-auto so submenus are never clipped) */}
    {activeSubmenu && (
      <div
        ref={submenuRef}
        style={{ top: submenuCoords.top, left: submenuCoords.left }}
        onMouseEnter={cancelCloseSubmenu}
        onMouseLeave={scheduleCloseSubmenu}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        className={`fixed z-[10000] ${activeSubmenu === 'align-arrange' ? 'w-52' : 'w-44'} glass-floating animate-vc-pop rounded-xl py-1.5 text-[12px] text-ui-text select-none`}
      >
        {activeSubmenu === 'copy-as' && (
          <>
            <button onClick={() => copyAs('svg')} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Copy as SVG</button>
            <button onClick={() => copyAs('png')} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Copy as PNG</button>
            <button onClick={() => copyAs('css')} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Copy as CSS</button>
          </>
        )}
        {activeSubmenu === 'add-motion' && (
          <>
            <button
              onClick={() => {
                if (targetNode) {
                  addInteraction(targetNode.id, { id: `motion_${Date.now()}`, trigger: 'click', action: 'navigate', transition: 'dissolve', duration: 300, easing: 'ease-out' });
                }
                onClose();
              }}
              className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block"
            >
              Dissolve (300ms)
            </button>
            <button
              onClick={() => {
                if (targetNode) {
                  addInteraction(targetNode.id, { id: `motion_${Date.now()}`, trigger: 'hover', action: 'navigate', transition: 'smart-animate', duration: 400, easing: 'ease-in-out' });
                }
                onClose();
              }}
              className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block"
            >
              Smart Animate
            </button>
            <button
              onClick={() => {
                if (targetNode) {
                  addInteraction(targetNode.id, { id: `motion_${Date.now()}`, trigger: 'click', action: 'navigate', transition: 'slide-in', duration: 300, easing: 'ease-out' });
                }
                onClose();
              }}
              className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block"
            >
              Slide in Right
            </button>
          </>
        )}
        {activeSubmenu === 'boolean-ops' && (
          <>
            <button onClick={() => { booleanOperation('union'); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Union selection</button>
            <button onClick={() => { booleanOperation('subtract'); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Subtract selection</button>
            <button onClick={() => { booleanOperation('intersect'); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Intersect selection</button>
            <button onClick={() => { booleanOperation('exclude'); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Exclude selection</button>
          </>
        )}
        {activeSubmenu === 'align-arrange' && (
          <>
            {ALIGN_MENU_ITEMS.map((item) => (
              <button
                key={item.alignment}
                onClick={() => { alignSelected(item.alignment); onClose(); }}
                className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group"
              >
                <span>{item.label}</span>
                <span className="text-[11px] text-ui-muted group-hover:text-white/80">{item.shortcut}</span>
              </button>
            ))}
            <div className="h-px bg-ui-border my-1 mx-2" />
            <button onClick={() => { tidyUpSelected(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group">
              <span>Tidy up</span>
              <span className="text-[10px] text-ui-muted group-hover:text-white/80">Ctrl+Alt+Shift+T</span>
            </button>
            <button onClick={() => { roundToPixelsSelected(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md flex items-center justify-between hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left group">
              <span>Round to pixels</span>
            </button>
          </>
        )}
        {activeSubmenu === 'select-same' && (
          <>
            <button onClick={() => { selectSameFill(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Select same fill</button>
            <button onClick={() => { selectSameType(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Select same type</button>
            <button onClick={() => { selectSameFont(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Select same font</button>
          </>
        )}
        {activeSubmenu === 'widgets' && (
          <>
            <button onClick={() => { openPlugins(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Sticky Note</button>
            <button onClick={() => { openPlugins(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Feedback Counter</button>
            <button onClick={() => { openPlugins(); onClose(); }} className="w-[calc(100%-8px)] mx-1 px-2.5 py-1.5 rounded-md hover:bg-ui-accent hover:text-white transition-colors duration-100 text-left block">Jira Component Sync</button>
          </>
        )}
      </div>
    )}
    </>
  );

  return typeof document !== 'undefined' ? createPortal(menuContent, document.body) : menuContent;
};
