import React, { useEffect, useRef, useState } from 'react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode } from '../../core/document/types';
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
  Code2,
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
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);

  const {
    selectedIds,
    copySelected,
    pasteAt,
    pasteToReplace,
    deleteSelected,
    groupSelected,
    ungroupSelected,
    flattenSelected,
    frameSelected,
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
    openMcp,
    openAi,
    openPlugins,
    setActiveTool,
    updateAutoLayout,
    copyProperties,
    pasteProperties,
    maskSelected,
    addInteraction,
  } = useDocumentStore();

  const hasSelection = selectedIds.length > 0 || !!targetNode;
  const isFrame = targetNode?.type === 'frame';

  // Reposition if offscreen
  const menuWidth = 240;
  const menuHeight = hasSelection ? 520 : 260;
  const adjustedX = Math.min(x, window.innerWidth - menuWidth - 16);
  const adjustedY = Math.min(y, window.innerHeight - menuHeight - 16);
  const isSubmenuLeft = adjustedX > window.innerWidth - 440;

  // Close on outside click or escape
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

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

  return (
    <div
      ref={menuRef}
      style={{ left: adjustedX, top: adjustedY }}
      className="fixed z-50 w-60 bg-[#222222] border border-[#333333] rounded-lg shadow-2xl py-1 text-[12px] text-zinc-200 select-none backdrop-blur-md"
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
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Copy</span>
            <span className="text-[11px] text-zinc-400">Ctrl+C</span>
          </button>

          <button
            onClick={() => {
              pasteAt(worldX, worldY, isFrame ? targetNode.id : targetNode?.parentId);
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Paste here</span>
            <span className="text-[11px] text-zinc-400">Ctrl+V</span>
          </button>

          <button
            onClick={() => {
              pasteToReplace();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Paste to replace</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Shift+R</span>
          </button>

          {/* Copy/Paste as submenu */}
          <div
            className="relative"
            onMouseEnter={() => setActiveSubmenu('copy-as')}
            onMouseLeave={() => setActiveSubmenu(null)}
          >
            <div className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors cursor-pointer">
              <span>Copy/Paste as</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            </div>
            {activeSubmenu === 'copy-as' && (
              <div className={`absolute ${isSubmenuLeft ? 'right-full mr-0.5' : 'left-full ml-0.5'} -top-1 w-44 bg-[#222222] border border-[#333333] rounded-lg shadow-2xl py-1 text-[12px]`}>
                <button
                  onClick={() => copyAs('svg')}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Copy as SVG
                </button>
                <button
                  onClick={() => copyAs('png')}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Copy as PNG
                </button>
                <button
                  onClick={() => copyAs('css')}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Copy as CSS
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              openAi();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Build this with code</span>
            <Code2 className="w-3.5 h-3.5 text-zinc-400" />
          </button>

          {/* Add motion submenu (Figma Exact Parity) */}
          <div
            className="relative"
            onMouseEnter={() => setActiveSubmenu('add-motion')}
            onMouseLeave={() => setActiveSubmenu(null)}
          >
            <div className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors cursor-pointer">
              <span>Add motion</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            </div>
            {activeSubmenu === 'add-motion' && (
              <div className={`absolute ${isSubmenuLeft ? 'right-full mr-0.5' : 'left-full ml-0.5'} -top-1 w-44 bg-[#222222] border border-[#333333] rounded-lg shadow-2xl py-1 text-[12px]`}>
                <button
                  onClick={() => {
                    if (targetNode) {
                      addInteraction(targetNode.id, {
                        id: `motion_${Date.now()}`,
                        trigger: 'click',
                        action: 'navigate',
                        transition: 'dissolve',
                        duration: 300,
                        easing: 'ease-out',
                      });
                    }
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Dissolve (300ms)
                </button>
                <button
                  onClick={() => {
                    if (targetNode) {
                      addInteraction(targetNode.id, {
                        id: `motion_${Date.now()}`,
                        trigger: 'hover',
                        action: 'navigate',
                        transition: 'smart-animate',
                        duration: 400,
                        easing: 'ease-in-out',
                      });
                    }
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Smart Animate
                </button>
                <button
                  onClick={() => {
                    if (targetNode) {
                      addInteraction(targetNode.id, {
                        id: `motion_${Date.now()}`,
                        trigger: 'click',
                        action: 'navigate',
                        transition: 'slide-in',
                        duration: 300,
                        easing: 'ease-out',
                      });
                    }
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Slide in Right
                </button>
              </div>
            )}
          </div>

          <div className="h-px bg-zinc-700/60 my-1" />

          {/* Layer Ordering */}
          <button
            onClick={() => {
              bringToFront();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Bring to front</span>
            <span className="text-[11px] text-zinc-400">]</span>
          </button>

          <button
            onClick={() => {
              sendToBack();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Send to back</span>
            <span className="text-[11px] text-zinc-400">[</span>
          </button>

          <button
            onClick={() => {
              bringForward();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Bring forward</span>
            <span className="text-[11px] text-zinc-400">Ctrl+]</span>
          </button>

          <button
            onClick={() => {
              sendBackward();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Send backward</span>
            <span className="text-[11px] text-zinc-400">Ctrl+[</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          {/* Grouping & Framing */}
          <button
            onClick={() => {
              groupSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Group selection</span>
            <span className="text-[11px] text-zinc-400">Ctrl+G</span>
          </button>

          <button
            onClick={() => {
              frameSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Frame selection</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Alt+G</span>
          </button>

          <button
            onClick={() => {
              ungroupSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Ungroup</span>
            <span className="text-[11px] text-zinc-400">Ctrl+⌫</span>
          </button>

          <button
            onClick={() => {
              if (onRename) onRename();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Rename</span>
            <span className="text-[11px] text-zinc-400">Ctrl+R</span>
          </button>

          <button
            onClick={() => {
              // Set selected frame as file thumbnail
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Set as thumbnail</span>
          </button>

          <button
            onClick={() => {
              maskSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Use as mask</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Alt+M</span>
          </button>

          <button
            onClick={() => {
              flattenSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Flatten selection</span>
            <span className="text-[11px] text-zinc-400">Ctrl+E</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          {/* Auto layout & Components */}
          <button
            onClick={() => {
              if (targetNode && (targetNode as any).layoutMode) {
                const currentMode = (targetNode as any).layoutMode;
                updateAutoLayout(targetNode.id, {
                  layoutMode: currentMode && currentMode !== 'none' ? 'none' : 'vertical',
                });
              } else {
                frameSelected();
              }
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>
              {(targetNode as any)?.layoutMode && (targetNode as any)?.layoutMode !== 'none'
                ? 'Remove auto layout'
                : 'Add auto layout'}
            </span>
            <span className="text-[11px] text-zinc-400">Shift+A</span>
          </button>

          <button
            onClick={() => {
              createComponentFromSelection();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Create component</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Alt+K</span>
          </button>

          {selectedIds.length > 1 && (
            <button
              onClick={() => {
                createComponentSetFromSelection();
                onClose();
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-purple-600 hover:text-white text-purple-300 transition-colors text-left font-medium"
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
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-purple-600 hover:text-white text-purple-300 transition-colors text-left font-medium"
            >
              <span>Add variant</span>
              <span className="text-[11px] text-purple-400">+</span>
            </button>
          )}

          <button
            onClick={() => {
              copyProperties();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Copy properties</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Alt+C</span>
          </button>

          <button
            onClick={() => {
              pasteProperties();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Paste properties</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Alt+V</span>
          </button>

          <button
            onClick={() => {
              openPlugins();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Plugins</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
          </button>

          {/* Widgets submenu (Figma Exact Parity) */}
          <div
            className="relative"
            onMouseEnter={() => setActiveSubmenu('widgets')}
            onMouseLeave={() => setActiveSubmenu(null)}
          >
            <div className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors cursor-pointer">
              <span>Widgets</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            </div>
            {activeSubmenu === 'widgets' && (
              <div className={`absolute ${isSubmenuLeft ? 'right-full mr-0.5' : 'left-full ml-0.5'} -top-1 w-44 bg-[#222222] border border-[#333333] rounded-lg shadow-2xl py-1 text-[12px]`}>
                <button
                  onClick={() => {
                    openPlugins();
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Sticky Note
                </button>
                <button
                  onClick={() => {
                    openPlugins();
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Feedback Counter
                </button>
                <button
                  onClick={() => {
                    openPlugins();
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Jira Component Sync
                </button>
              </div>
            )}
          </div>

          <div className="h-px bg-zinc-700/60 my-1" />

          {/* Visibility & Locking */}
          <button
            onClick={() => {
              toggleVisibilitySelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Show/Hide</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Shift+H</span>
          </button>

          <button
            onClick={() => {
              toggleLockSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Lock/Unlock</span>
            <span className="text-[11px] text-zinc-400">Ctrl+Shift+L</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          {/* Flip Transform */}
          <button
            onClick={() => {
              flipHorizontalSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Flip horizontal</span>
            <span className="text-[11px] text-zinc-400">Shift+H</span>
          </button>

          <button
            onClick={() => {
              flipVerticalSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Flip vertical</span>
            <span className="text-[11px] text-zinc-400">Shift+V</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          <button
            onClick={() => {
              deleteSelected();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between text-red-400 hover:bg-red-600 hover:text-white transition-colors text-left"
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
              pasteAt(worldX, worldY);
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Paste here</span>
            <span className="text-[11px] text-zinc-400">Ctrl+V</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          <button
            onClick={() => {
              toggleRulers();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Show/Hide rulers</span>
            <span className="text-[11px] text-zinc-400">Shift+R</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          <button
            onClick={() => {
              setActiveTool('frame');
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>New Frame</span>
            <span className="text-[11px] text-zinc-400">F</span>
          </button>

          <button
            onClick={() => {
              setActiveTool('rectangle');
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>New Rectangle</span>
            <span className="text-[11px] text-zinc-400">R</span>
          </button>

          <button
            onClick={() => {
              setActiveTool('text');
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>New Text</span>
            <span className="text-[11px] text-zinc-400">T</span>
          </button>

          <div className="h-px bg-zinc-700/60 my-1" />

          <button
            onClick={() => {
              openMcp();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>MCP Command Center</span>
            <span className="text-[11px] text-zinc-400">Ctrl+M</span>
          </button>

          <button
            onClick={() => {
              openAi();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>AI Design Assistant</span>
            <span className="text-[11px] text-zinc-400">Ctrl+J</span>
          </button>

          <button
            onClick={() => {
              openPlugins();
              onClose();
            }}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors text-left"
          >
            <span>Plugins</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
          </button>

          {/* Widgets submenu (Figma Exact Parity) */}
          <div
            className="relative"
            onMouseEnter={() => setActiveSubmenu('widgets')}
            onMouseLeave={() => setActiveSubmenu(null)}
          >
            <div className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0c8ce9] hover:text-white transition-colors cursor-pointer">
              <span>Widgets</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
            </div>
            {activeSubmenu === 'widgets' && (
              <div className={`absolute ${isSubmenuLeft ? 'right-full mr-0.5' : 'left-full ml-0.5'} -top-1 w-44 bg-[#222222] border border-[#333333] rounded-lg shadow-2xl py-1 text-[12px]`}>
                <button
                  onClick={() => {
                    openPlugins();
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Sticky Note
                </button>
                <button
                  onClick={() => {
                    openPlugins();
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Feedback Counter
                </button>
                <button
                  onClick={() => {
                    openPlugins();
                    onClose();
                  }}
                  className="w-full px-3 py-1.5 hover:bg-[#0c8ce9] hover:text-white text-left"
                >
                  Jira Component Sync
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
