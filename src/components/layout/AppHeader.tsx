import React, { useState, useEffect } from 'react';
import {
  FolderOpen,
  Save,
  FilePlus,
  Moon,
  Sun,
  Minus,
  Square,
  X,
  Copy,
  Scissors,
  ClipboardPaste,
  Undo2,
  Redo2,
  HelpCircle,
  Cpu,
  Layers,
  ArrowUp,
  ArrowDown,
  Group,
  Ungroup,
  Check,
  Image as ImageIcon,
  Info,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { TEMPLATE_CATALOG } from '../../core/document/templateCatalog';
import { BrandLogo } from '../common/BrandLogo';

interface AppHeaderProps {
  onOpenShortcuts: () => void;
  onOpenSettings: () => void;
  onOpenAbout?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ onOpenShortcuts, onOpenSettings, onOpenAbout }) => {
  const {
    document: doc,
    isDirty,
    autosaveStatus,
    isDarkTheme,
    toggleTheme,
    newProject,
    loadProject,
    setActiveTool,
    saveProjectLocally,
    openProjectLocally,
    undo,
    redo,
    canUndo,
    canRedo,
    resetViewport,
    setViewport,
    viewport,
    selectedIds,
    deleteSelected,
    duplicateSelected,
    copySelected,
    cutSelected,
    paste,
    groupSelected,
    ungroupSelected,
    bringForward,
    sendBackward,
    bringToFront,
    sendToBack,
    showRulers,
    toggleRulers,
    snapToObjects,
    toggleSnapToObjects,
    setProjectName,
  } = useDocumentStore();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(doc.name);

  useEffect(() => {
    setTitleValue(doc.name);
  }, [doc.name]);

  const handleCommitTitle = () => {
    if (titleValue.trim() && titleValue.trim() !== doc.name) {
      setProjectName(titleValue.trim());
    } else {
      setTitleValue(doc.name);
    }
    setIsEditingTitle(false);
  };

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.isMaximized().then(setIsMaximized);
      const unsubscribe = window.electronAPI.onMaximizedChange(setIsMaximized);
      return unsubscribe;
    }
  }, []);

  const handleMinimize = () => window.electronAPI?.minimize();
  const handleMaximize = () => window.electronAPI?.maximize().then(setIsMaximized);
  const handleClose = () => window.electronAPI?.close();

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <header className="h-11 glass-panel border-b border-ui-border flex items-center justify-between select-none px-3 text-xs text-ui-text titlebar-drag relative z-50">
      {/* Left: Brand & Menus */}
      <div className="flex items-center gap-2 titlebar-no-drag">
        {/* App Logo */}
        <div className="pr-2 border-r border-ui-border">
          <BrandLogo size={22} showWordmark compact />
        </div>

        {/* Menu Bar */}
        <nav className="flex items-center gap-0.5">
          {/* File Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'file' ? null : 'file');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'file' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              File
            </button>
            {activeMenu === 'file' && (
              <div className="absolute left-0 top-full mt-1.5 w-72 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <button
                  onClick={() => { newProject(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><FilePlus className="w-3.5 h-3.5" /> New Project</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+N</span>
                </button>
                <button
                  onClick={() => { openProjectLocally(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><FolderOpen className="w-3.5 h-3.5" /> Open Project...</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+O</span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ui-muted">
                  Open Template
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {TEMPLATE_CATALOG.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => {
                        loadProject(tpl.getDocument());
                        setActiveTool('select');
                        setActiveMenu(null);
                      }}
                      title={tpl.description}
                      className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Layers className="w-3.5 h-3.5 text-ui-accent shrink-0" />
                        <span className="truncate">{tpl.name}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="px-1.5 py-0.5 rounded bg-ui-hover/80 border border-ui-border/60 text-[9px] font-medium text-ui-muted">
                          {tpl.category}
                        </span>
                        <span className="text-[10px] text-ui-muted">
                          {tpl.screenCount}s
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'image/*,.svg';
                    input.multiple = true;
                    input.onchange = (e) => {
                      const files = (e.target as HTMLInputElement).files;
                      if (!files) return;
                      Array.from(files).forEach((file, idx) => {
                        const reader = new FileReader();
                        reader.onload = () => {
                          const result = reader.result as string;
                          const img = new Image();
                          img.onload = () => {
                            const store = useDocumentStore.getState();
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
                            const newId = `img_${Date.now()}_${idx}`;
                            store.addNode({
                              id: newId,
                              name: file.name.replace(/\.[^/.]+$/, ''),
                              type: 'image',
                              x: Math.round(-store.viewport.panX / store.viewport.zoom + 150 + idx * 30),
                              y: Math.round(-store.viewport.panY / store.viewport.zoom + 150 + idx * 30),
                              width: w,
                              height: h,
                              rotation: 0,
                              opacity: 1,
                              visible: true,
                              locked: false,
                              src: result,
                              fills: [],
                              strokes: [],
                              effects: [],
                            });
                            store.setSelectedIds([newId]);
                          };
                          img.src = result;
                        };
                        reader.readAsDataURL(file);
                      });
                    };
                    input.click();
                    setActiveMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><ImageIcon className="w-3.5 h-3.5" /> Place Image...</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Shift+K</span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => { saveProjectLocally(false); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Save className="w-3.5 h-3.5" /> Save</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+S</span>
                </button>
                <button
                  onClick={() => { saveProjectLocally(true); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5" /> Save As...</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Shift+S</span>
                </button>
                {window.electronAPI && (
                  <>
                    <div className="h-px bg-ui-border my-1" />
                    <button
                      onClick={handleClose}
                      className="w-full px-3 py-1.5 text-left hover:bg-ui-hover text-ui-danger flex items-center gap-2"
                    >
                      <X className="w-3.5 h-3.5" /> Exit
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'edit' ? null : 'edit');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'edit' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              Edit
            </button>
            {activeMenu === 'edit' && (
              <div className="absolute left-0 top-full mt-1.5 w-56 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <button
                  onClick={() => { undo(); setActiveMenu(null); }}
                  disabled={!canUndo()}
                  className={`w-full px-3 py-1.5 text-left flex items-center justify-between ${
                    canUndo() ? 'hover:bg-ui-hover' : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2"><Undo2 className="w-3.5 h-3.5" /> Undo</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Z</span>
                </button>
                <button
                  onClick={() => { redo(); setActiveMenu(null); }}
                  disabled={!canRedo()}
                  className={`w-full px-3 py-1.5 text-left flex items-center justify-between ${
                    canRedo() ? 'hover:bg-ui-hover' : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2"><Redo2 className="w-3.5 h-3.5" /> Redo</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Y</span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => { cutSelected(); setActiveMenu(null); }}
                  disabled={selectedIds.length === 0}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><Scissors className="w-3.5 h-3.5" /> Cut</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+X</span>
                </button>
                <button
                  onClick={() => { copySelected(); setActiveMenu(null); }}
                  disabled={selectedIds.length === 0}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5" /> Copy</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+C</span>
                </button>
                <button
                  onClick={() => { paste(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2"><ClipboardPaste className="w-3.5 h-3.5" /> Paste</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+V</span>
                </button>
                <button
                  onClick={() => { duplicateSelected(); setActiveMenu(null); }}
                  disabled={selectedIds.length === 0}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5" /> Duplicate</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+D</span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => { deleteSelected(); setActiveMenu(null); }}
                  disabled={selectedIds.length === 0}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover text-ui-danger flex items-center justify-between disabled:opacity-40"
                >
                  <span>Delete</span>
                  <span className="text-[10px] text-ui-muted">Del</span>
                </button>
              </div>
            )}
          </div>

          {/* View Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'view' ? null : 'view');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'view' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              View
            </button>
            {activeMenu === 'view' && (
              <div className="absolute left-0 top-full mt-1.5 w-56 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <button
                  onClick={() => { setViewport({ zoom: viewport.zoom * 1.25 }); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span>Zoom In</span>
                  <span className="text-[10px] text-ui-muted">Ctrl++</span>
                </button>
                <button
                  onClick={() => { setViewport({ zoom: viewport.zoom * 0.8 }); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span>Zoom Out</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+-</span>
                </button>
                <button
                  onClick={() => { setViewport({ zoom: 1.0 }); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span>Zoom to 100%</span>
                  <span className="text-[10px] text-ui-muted">Shift+0</span>
                </button>
                <button
                  onClick={() => { resetViewport(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span>Reset Canvas View</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+0</span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => { toggleRulers(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    {showRulers && <Check className="w-3.5 h-3.5 text-ui-accent" />}
                    <span className={!showRulers ? 'ml-5' : ''}>Rulers</span>
                  </span>
                  <span className="text-[10px] text-ui-muted">Ctrl+R</span>
                </button>
                <button
                  onClick={() => { toggleSnapToObjects(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    {snapToObjects && <Check className="w-3.5 h-3.5 text-ui-accent" />}
                    <span className={!snapToObjects ? 'ml-5' : ''}>Snap to Objects</span>
                  </span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => { toggleTheme(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center gap-2"
                >
                  {isDarkTheme ? <Sun className="w-3.5 h-3.5 text-yellow-400" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Object Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'object' ? null : 'object');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'object' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              Object
            </button>
            {activeMenu === 'object' && (
              <div className="absolute left-0 top-full mt-1.5 w-56 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <button
                  onClick={() => { groupSelected(); setActiveMenu(null); }}
                  disabled={selectedIds.length < 2}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><Group className="w-3.5 h-3.5" /> Group Selection</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+G</span>
                </button>
                <button
                  onClick={() => { ungroupSelected(); setActiveMenu(null); }}
                  disabled={selectedIds.length === 0}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><Ungroup className="w-3.5 h-3.5" /> Ungroup</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Shift+G</span>
                </button>
              </div>
            )}
          </div>

          {/* Arrange Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'arrange' ? null : 'arrange');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'arrange' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              Arrange
            </button>
            {activeMenu === 'arrange' && (
              <div className="absolute left-0 top-full mt-1.5 w-56 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <button
                  onClick={() => { bringForward(); setActiveMenu(null); }}
                  disabled={selectedIds.length !== 1}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><ArrowUp className="w-3.5 h-3.5" /> Bring Forward</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+]</span>
                </button>
                <button
                  onClick={() => { sendBackward(); setActiveMenu(null); }}
                  disabled={selectedIds.length !== 1}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span className="flex items-center gap-2"><ArrowDown className="w-3.5 h-3.5" /> Send Backward</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+[</span>
                </button>
                <div className="h-px bg-ui-border my-1" />
                <button
                  onClick={() => { bringToFront(); setActiveMenu(null); }}
                  disabled={selectedIds.length !== 1}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span>Bring to Front</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Shift+]</span>
                </button>
                <button
                  onClick={() => { sendToBack(); setActiveMenu(null); }}
                  disabled={selectedIds.length !== 1}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center justify-between disabled:opacity-40"
                >
                  <span>Send to Back</span>
                  <span className="text-[10px] text-ui-muted">Ctrl+Shift+[</span>
                </button>
              </div>
            )}
          </div>

          {/* MCP Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'mcp' ? null : 'mcp');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'mcp' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              MCP
            </button>
            {activeMenu === 'mcp' && (
              <div className="absolute left-0 top-full mt-1.5 w-56 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <div className="px-3 py-1.5 text-[11px] text-ui-muted flex items-center gap-1.5 border-b border-ui-border">
                  <Cpu className="w-3.5 h-3.5 text-ui-accent" />
                  <span>Model Context Protocol</span>
                </div>
                <div className="px-3 py-2 text-[11px] text-ui-muted">
                  Support for local STDIO & remote HTTP MCP servers.
                </div>
                <button
                  onClick={() => { onOpenSettings(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover text-ui-accent"
                >
                  Configure MCP Servers...
                </button>
              </div>
            )}
          </div>

          {/* Help Menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === 'help' ? null : 'help');
              }}
              className={`px-2.5 py-1 rounded-lg hover:bg-ui-hover transition-colors font-medium ${
                activeMenu === 'help' ? 'bg-ui-active text-ui-text shadow-sm' : 'text-ui-muted hover:text-ui-text'
              }`}
            >
              Help
            </button>
            {activeMenu === 'help' && (
              <div className="absolute left-0 top-full mt-1.5 w-52 glass-floating animate-vc-pop rounded-xl py-1.5 z-50 text-ui-text">
                <button
                  onClick={() => { onOpenShortcuts(); setActiveMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center gap-2"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Keyboard Shortcuts
                </button>
                {onOpenAbout && (
                  <>
                    <div className="my-1 border-t border-ui-border" />
                    <button
                      onClick={() => { onOpenAbout(); setActiveMenu(null); }}
                      className="w-full px-3 py-1.5 text-left hover:bg-ui-hover flex items-center gap-2"
                    >
                      <Info className="w-3.5 h-3.5" /> About VC-Canvas Studio
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Center: Document Title & Save Indicator */}
      <div className="flex items-center gap-2 text-ui-text font-medium absolute left-1/2 -translate-x-1/2 titlebar-no-drag">
        {isEditingTitle ? (
          <input
            type="text"
            value={titleValue}
            autoFocus
            onChange={(e) => setTitleValue(e.target.value)}
            onBlur={handleCommitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCommitTitle();
              else if (e.key === 'Escape') {
                setTitleValue(doc.name);
                setIsEditingTitle(false);
              }
            }}
            className="bg-ui-panel border border-ui-accent rounded-lg px-2.5 py-0.5 text-xs text-ui-text outline-none font-medium text-center min-w-[140px] shadow-sm"
          />
        ) : (
          <button
            onClick={() => setIsEditingTitle(true)}
            className="px-3 py-1 rounded-full bg-ui-panel/70 border border-ui-border hover:bg-ui-hover transition-all flex items-center gap-1.5 cursor-pointer group"
            title="Click to rename project"
          >
            <span className="text-[11px] font-medium tracking-tight">{doc.name}</span>
            <span className="text-[10px] text-ui-muted opacity-0 group-hover:opacity-100 transition-opacity">✎</span>
          </button>
        )}
        {isDirty && <span className="w-2 h-2 rounded-full bg-ui-accent shadow-[0_0_8px_rgba(79,140,255,0.8)]" title="Unsaved changes" />}
        {autosaveStatus === 'saving' && (
          <span className="text-[10px] text-ui-muted animate-pulse">Saving...</span>
        )}
        {autosaveStatus === 'saved' && (
          <span className="text-[10px] text-emerald-400 font-medium">Autosaved</span>
        )}
      </div>

      {/* Right: Window Controls & Theme */}
      <div className="flex items-center gap-1 titlebar-no-drag">
        <button
          onClick={toggleTheme}
          title={isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
        >
          {isDarkTheme ? <Sun className="w-3.5 h-3.5 text-yellow-400" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {window.electronAPI && (
          <div className="flex items-center ml-2 border-l border-ui-border pl-1">
            <button
              onClick={handleMinimize}
              className="w-7 h-6 flex items-center justify-center hover:bg-ui-hover rounded text-ui-muted hover:text-ui-text"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleMaximize}
              className="w-7 h-6 flex items-center justify-center hover:bg-ui-hover rounded text-ui-muted hover:text-ui-text"
            >
              <Square className="w-3 h-3" />
            </button>
            <button
              onClick={handleClose}
              className="w-7 h-6 flex items-center justify-center hover:bg-ui-danger hover:text-white rounded text-ui-muted"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
