import React, { useState, useRef, useEffect } from 'react';
import {
  Layers,
  Component,
  Cpu,
  Plus,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  Square,
  Circle,
  Type,
  Minus,
  Layout,
  Hash,
  Download,
  Upload,
  Palette,
  Server,
  Terminal,
  Play,
  Power,
  PowerOff,
  ExternalLink,
  Search,
  ArrowUp,
  ArrowDown,
  Folder,
  LayoutGrid,
  Crop,
  BookOpen,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, ComponentNode, DesignTokenLibrary } from '../../core/document/types';
import { TokenManager, DEFAULT_DESIGN_TOKENS } from '../../core/tokens/TokenManager';
import { MCPManager } from '../../core/mcp/MCPManager';
import { MCPTool } from '../../core/mcp/types';
import { MCPToolExecutionModal } from '../mcp/MCPToolExecutionModal';
import { ContextMenu } from '../canvas/ContextMenu';
import { UIKitsLibrary, UIKitDefinition, UIKitComponentItem } from '../../core/uikits/UIKitsLibrary';
import { UIKitsBrowserDialog } from '../dialogs/UIKitsBrowserDialog';

export const LeftSidebar: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'layers' | 'assets' | 'mcp'>('layers');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [layerContextMenu, setLayerContextMenu] = useState<{
    x: number;
    y: number;
    targetNode: SceneNode | null;
  } | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const tokenFileInputRef = useRef<HTMLInputElement | null>(null);

  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<{ id: string; position: 'before' | 'after' | 'inside' } | null>(null);
  const [isAltPressed, setIsAltPressed] = useState<boolean>(false);
  const [expandedKitId, setExpandedKitId] = useState<string | null>('created');
  const [isUIKitsOpen, setIsUIKitsOpen] = useState(false);
  const [assetsSearchQuery, setAssetsSearchQuery] = useState('');

  const {
    document: doc,
    selectedIds,
    setSelectedIds,
    hoveredId,
    setHoveredId,
    updateNode,
    reorderNode,
    bringForward,
    sendBackward,
    createComponentFromSelection,
    insertComponentInstance,
    updateDesignTokens,
    openMcp,
    openDesignSystem,
    addNode,
    viewport,
  } = useDocumentStore();

  const mcpManager = MCPManager.getInstance();
  const [mcpServers, setMcpServers] = useState(mcpManager.getServers());
  const [mcpTools, setMcpTools] = useState<MCPTool[]>(mcpManager.getAllTools());
  const [activeExecTool, setActiveExecTool] = useState<MCPTool | null>(null);

  // Sync MCP Manager updates
  useEffect(() => {
    // Initial auto-connect
    mcpManager.init();

    const unsubscribe = mcpManager.subscribe(() => {
      setMcpServers(mcpManager.getServers());
      setMcpTools(mcpManager.getAllTools());
    });
    return unsubscribe;
  }, []);

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'frame':
        return <Hash className="w-3.5 h-3.5 text-ui-accent" />;
      case 'section':
        return <LayoutGrid className="w-3.5 h-3.5 text-blue-400" />;
      case 'slice':
        return <Crop className="w-3.5 h-3.5 text-cyan-400" />;
      case 'group':
        return <Folder className="w-3.5 h-3.5 text-zinc-400" />;
      case 'component':
        return <Component className="w-3.5 h-3.5 text-purple-400 font-bold" />;
      case 'component-set':
        return <Component className="w-3.5 h-3.5 text-purple-400 stroke-[2.5]" />;
      case 'instance':
        return <Component className="w-3.5 h-3.5 text-cyan-400" />;
      case 'rectangle':
        return <Square className="w-3.5 h-3.5 text-amber-400" />;
      case 'ellipse':
        return <Circle className="w-3.5 h-3.5 text-emerald-400" />;
      case 'text':
        return <Type className="w-3.5 h-3.5 text-purple-400" />;
      case 'line':
      case 'arrow':
        return <Minus className="w-3.5 h-3.5 text-blue-400" />;
      default:
        return <Square className="w-3.5 h-3.5 text-ui-muted" />;
    }
  };

  const handleCommitRename = () => {
    if (renamingId && renameValue.trim()) {
      updateNode(renamingId, { name: renameValue.trim() });
    }
    setRenamingId(null);
  };

  const renderNodeItem = (node: SceneNode, depth: number = 0) => {
    const isSelected = selectedIds.includes(node.id);
    const isHovered = hoveredId === node.id;
    const hasChildren = !!(node.children && node.children.length > 0);
    const isCollapsed = !!collapsedIds[node.id];
    const isRenaming = renamingId === node.id;

    const isDragSource = draggedNodeId === node.id;
    const isDragTarget = dragOverTarget?.id === node.id;
    const dragPos = isDragTarget ? dragOverTarget.position : null;

    // Filter check
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nodeMatches = node.name.toLowerCase().includes(q);
      const hasMatchingChild = (children?: SceneNode[]): boolean => {
        if (!children) return false;
        return children.some((c) => c.name.toLowerCase().includes(q) || hasMatchingChild(c.children));
      };
      if (!nodeMatches && !hasMatchingChild(node.children)) {
        return null;
      }
    }

    return (
      <div key={node.id} className="flex flex-col">
        <div
          draggable={!isRenaming}
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', node.id);
            e.dataTransfer.effectAllowed = 'copyMove';
            setDraggedNodeId(node.id);
          }}
          onDragEnd={() => {
            setDraggedNodeId(null);
            setDragOverTarget(null);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!draggedNodeId || draggedNodeId === node.id) return;
            setIsAltPressed(e.altKey);
            const rect = e.currentTarget.getBoundingClientRect();
            const relY = e.clientY - rect.top;
            const h = rect.height;
            const isContainer = ['frame', 'group', 'component', 'component-set', 'section'].includes(node.type);
            let pos: 'before' | 'after' | 'inside' = 'after';
            if (relY < h * 0.28) {
              pos = 'before';
            } else if (isContainer && relY < h * 0.72) {
              pos = 'inside';
            } else {
              pos = 'after';
            }
            setDragOverTarget({ id: node.id, position: pos });
          }}
          onDragLeave={(e) => {
            if (dragOverTarget?.id === node.id) {
              setDragOverTarget(null);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const droppedId = draggedNodeId || e.dataTransfer.getData('text/plain');
            if (!droppedId || droppedId === node.id || !dragOverTarget) return;
            const isDuplicate = e.altKey;
            reorderNode(droppedId, node.id, dragOverTarget.position, isDuplicate);
            setDraggedNodeId(null);
            setDragOverTarget(null);
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (e.shiftKey) {
              setSelectedIds(
                isSelected
                  ? selectedIds.filter((id) => id !== node.id)
                  : [...selectedIds, node.id]
              );
            } else {
              setSelectedIds([node.id]);
            }
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setRenamingId(node.id);
            setRenameValue(node.name);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!selectedIds.includes(node.id)) {
              setSelectedIds([node.id]);
            }
            setLayerContextMenu({
              x: e.clientX,
              y: e.clientY,
              targetNode: node,
            });
          }}
          onMouseEnter={() => setHoveredId(node.id)}
          onMouseLeave={() => setHoveredId(null)}
          style={{ paddingLeft: `${depth * 14 + 6}px` }}
          className={`h-7 flex items-center justify-between pr-2 text-xs cursor-pointer select-none rounded-md transition-colors group relative ${
            isDragSource
              ? 'opacity-40 bg-zinc-800'
              : dragPos === 'inside'
              ? 'bg-[#0c8ce9]/25 outline outline-1 outline-[#0c8ce9]'
              : isSelected
              ? 'bg-[#0c8ce9]/20 text-[#38bdf8] font-medium border-l-2 border-[#0c8ce9]'
              : isHovered
              ? 'bg-ui-hover text-ui-text'
              : 'text-zinc-300'
          } ${dragPos === 'before' ? 'border-t-2 border-[#0c8ce9]' : ''} ${
            dragPos === 'after' ? 'border-b-2 border-[#0c8ce9]' : ''
          }`}
        >
          {isDragTarget && isAltPressed && (
            <span className="absolute right-2 top-1 text-[9px] px-1 bg-purple-600 text-white rounded font-mono font-bold z-20 animate-pulse">
              + Copy
            </span>
          )}
          <div className="flex items-center gap-1 truncate flex-1 min-w-0 mr-1">
            {/* Expand / Collapse Chevron (matching user screenshot 4) */}
            {hasChildren ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCollapsedIds((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
                }}
                className="w-4 h-4 flex items-center justify-center text-zinc-400 hover:text-white shrink-0"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            ) : (
              <div className="w-4 h-4 shrink-0" />
            )}

            <div className="flex items-center gap-1.5 truncate flex-1 min-w-0">
              <span className="shrink-0">{getNodeIcon(node.type)}</span>
              {isRenaming ? (
                <input
                  ref={renameInputRef}
                  type="text"
                  value={renameValue}
                  autoFocus
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={handleCommitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCommitRename();
                    else if (e.key === 'Escape') setRenamingId(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-black/60 border border-[#0c8ce9] rounded px-1 py-0 text-xs text-white outline-none w-full"
                />
              ) : (
                <span className="truncate" title="Double click to rename">{node.name}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            {/* Move Up */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIds([node.id]);
                bringForward();
              }}
              title="Bring Forward (])"
              className="p-0.5 hover:text-white text-zinc-400 hover:bg-zinc-700/50 rounded"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            {/* Move Down */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIds([node.id]);
                sendBackward();
              }}
              title="Send Backward ([)"
              className="p-0.5 hover:text-white text-zinc-400 hover:bg-zinc-700/50 rounded"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            {/* Visibility Toggle */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateNode(node.id, { visible: !node.visible });
              }}
              title={node.visible ? 'Hide' : 'Show'}
              className="p-0.5 hover:text-white"
            >
              {node.visible ? (
                <Eye className="w-3 h-3 text-ui-muted" />
              ) : (
                <EyeOff className="w-3 h-3 text-ui-danger" />
              )}
            </button>
            {/* Lock Toggle */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateNode(node.id, { locked: !node.locked });
              }}
              title={node.locked ? 'Unlock' : 'Lock'}
              className="p-0.5 hover:text-white"
            >
              {node.locked ? (
                <Lock className="w-3 h-3 text-amber-400" />
              ) : (
                <Unlock className="w-3 h-3 text-ui-muted" />
              )}
            </button>
          </div>
        </div>

        {/* Recursive children for frames / groups rendered in reversed order matching Figma */}
        {hasChildren && !isCollapsed && (
          <div className="flex flex-col">
            {[...node.children!].reverse().map((child) => renderNodeItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-60 bg-ui-panel border-r border-ui-border flex flex-col select-none text-xs text-ui-text z-30 overflow-hidden">
      {/* Tabs Header */}
      <div className="flex items-center border-b border-ui-border bg-ui-bg">
        <button
          onClick={() => setActiveTab('layers')}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 font-medium transition-colors border-b-2 ${
            activeTab === 'layers'
              ? 'border-ui-accent text-ui-accent bg-ui-panel'
              : 'border-transparent text-ui-muted hover:text-ui-text'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Layers</span>
        </button>
        <button
          onClick={() => setActiveTab('assets')}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 font-medium transition-colors border-b-2 ${
            activeTab === 'assets'
              ? 'border-ui-accent text-ui-accent bg-ui-panel'
              : 'border-transparent text-ui-muted hover:text-ui-text'
          }`}
        >
          <Component className="w-3.5 h-3.5" />
          <span>Assets</span>
        </button>
        <button
          onClick={() => setActiveTab('mcp')}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 font-medium transition-colors border-b-2 ${
            activeTab === 'mcp'
              ? 'border-ui-accent text-ui-accent bg-ui-panel'
              : 'border-transparent text-ui-muted hover:text-ui-text'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>MCP</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-2">
        {activeTab === 'layers' && (
          <div className="flex flex-col gap-3">
            {/* Pages Section */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted px-2 py-1">
                <span>PAGES</span>
                <button
                  title="Add Page"
                  className="p-0.5 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div
                className="flex flex-col gap-0.5 mt-1 min-h-[120px]"
                onContextMenu={(e) => {
                  e.preventDefault();
                  setLayerContextMenu({
                    x: e.clientX,
                    y: e.clientY,
                    targetNode: null,
                  });
                }}
              >
                {doc.pages.map((page) => (
                  <div
                    key={page.id}
                    className={`px-2 py-1.5 rounded cursor-pointer flex items-center gap-2 ${
                      page.id === doc.activePageId
                        ? 'bg-ui-active font-medium text-white'
                        : 'hover:bg-ui-hover text-ui-text'
                    }`}
                  >
                    <ChevronDown className="w-3 h-3 text-ui-muted" />
                    <span>{page.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="h-px bg-ui-border" />

            {/* Layer Tree */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted px-2 py-1">
                <span>LAYERS ({activePage.nodes.length})</span>
              </div>

              {/* Layer Search Bar (Figma Style) */}
              <div className="px-2 py-1">
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#222225] border border-white/10 text-zinc-300 focus-within:border-[#0c8ce9]">
                  <Search className="w-3 h-3 text-zinc-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search layers..."
                    className="bg-transparent text-[11px] outline-none text-white w-full placeholder:text-zinc-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-zinc-400 hover:text-white text-[10px]"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              <div
                className="flex flex-col gap-0.5 mt-1 min-h-[120px]"
                onContextMenu={(e) => {
                  e.preventDefault();
                  setLayerContextMenu({
                    x: e.clientX,
                    y: e.clientY,
                    targetNode: null,
                  });
                }}
              >
                {activePage.nodes.length === 0 ? (
                  <div className="text-center py-8 text-ui-muted text-xs">
                    No layers yet.<br />Use R, O, or T to draw shapes.
                  </div>
                ) : (
                  [...activePage.nodes].reverse().map((node) => renderNodeItem(node))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'assets' && (
          <div className="flex flex-col gap-4 text-xs pb-4">
            {/* Header: Title + Book icon to open Design System engine */}
            <div className="flex items-center justify-between px-1 pt-1">
              <span className="text-sm font-bold text-ui-text tracking-tight">Assets</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={createComponentFromSelection}
                  disabled={selectedIds.length === 0}
                  title={selectedIds.length === 0 ? 'Select a layer to create component (Ctrl+Alt+K)' : 'Create Component from selection'}
                  className={`text-[10px] px-2 py-0.5 rounded flex items-center gap-1 font-medium transition-colors ${
                    selectedIds.length > 0
                      ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-sm'
                      : 'bg-ui-bg text-ui-muted opacity-40 cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Component</span>
                </button>
                <button
                  onClick={openDesignSystem}
                  title="Open Core Design System & Tokens Control Panel"
                  className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-purple-400" />
                </button>
              </div>
            </div>

            {/* Search Bar matching Figma: "Search all libraries" + Filter icon */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search all libraries"
                value={assetsSearchQuery}
                onChange={(e) => setAssetsSearchQuery(e.target.value)}
                className="w-full bg-[#1e1e22] text-xs text-ui-text placeholder-zinc-500 pl-8 pr-8 py-1.5 rounded-lg border border-zinc-700/60 focus:border-purple-500/80 focus:outline-none transition-colors"
              />
              <button
                onClick={() => setIsUIKitsOpen(true)}
                title="Filter & Browse Libraries"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors p-0.5"
              >
                <Sliders className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* SECTION 1: All libraries -> Created in this file */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1">
                All libraries
              </span>

              {(() => {
                const findAllComps = (nodes: SceneNode[]): ComponentNode[] => {
                  const res: ComponentNode[] = [];
                  for (const n of nodes) {
                    if (n.type === 'component') res.push(n as ComponentNode);
                    if (n.children) res.push(...findAllComps(n.children));
                  }
                  return res;
                };
                const comps = doc.pages.flatMap((p) => findAllComps(p.nodes));
                const isSearching = assetsSearchQuery.trim().length > 0;
                const filteredComps = isSearching
                  ? comps.filter((c) => c.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()))
                  : comps;
                const isExpanded = expandedKitId === 'created' || isSearching;

                return (
                  <div className="flex flex-col gap-2">
                    {/* "Created in this file" Card matching Figma */}
                    <div
                      onClick={() => setExpandedKitId(expandedKitId === 'created' ? null : 'created')}
                      className="group cursor-pointer rounded-xl border border-zinc-800 bg-[#161619] hover:border-zinc-600 transition-all p-2 flex flex-col gap-2"
                    >
                      {/* Miniature Canvas Preview Thumbnail */}
                      <div className="h-28 w-full rounded-lg bg-[#222226] border border-white/5 relative overflow-hidden flex items-center justify-center p-2 group-hover:scale-[1.01] transition-transform">
                        {/* Styled mini canvas preview artboards */}
                        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:12px_12px]" />
                        <div className="relative flex items-center justify-center gap-2">
                          <div className="w-16 h-20 bg-zinc-700/60 rounded border border-zinc-500/40 p-1 flex flex-col gap-1 shadow-md">
                            <div className="w-8 h-1.5 bg-blue-400/80 rounded-sm" />
                            <div className="w-12 h-1 bg-zinc-400/60 rounded-sm" />
                            <div className="mt-auto w-full h-4 bg-zinc-600/70 rounded flex items-center justify-center">
                              <div className="w-6 h-1 bg-white/70 rounded-sm" />
                            </div>
                          </div>
                          <div className="w-14 h-16 bg-zinc-800/90 rounded border border-purple-500/40 p-1 flex flex-col gap-1 shadow-md">
                            <div className="w-6 h-1.5 bg-purple-400/80 rounded-sm" />
                            <div className="w-8 h-1 bg-zinc-400/60 rounded-sm" />
                            <div className="mt-auto flex gap-1">
                              <div className="w-2.5 h-2.5 rounded-full bg-pink-500/80" />
                              <div className="w-2.5 h-2.5 rounded-full bg-indigo-500/80" />
                            </div>
                          </div>
                        </div>
                        <div className="absolute bottom-1 right-1.5 text-[9px] font-mono text-zinc-400 bg-black/60 px-1 rounded backdrop-blur-xs">
                          {comps.length} ❖
                        </div>
                      </div>

                      {/* Card meta label */}
                      <div className="flex items-center justify-between px-1">
                        <div>
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors">
                            Created in this file
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {comps.length} component{comps.length === 1 ? '' : 's'}
                          </div>
                        </div>
                        <div className="text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Components List */}
                    {isExpanded && (
                      <div className="pl-1 pr-1 flex flex-col gap-1.5 animate-in fade-in duration-100">
                        {filteredComps.length === 0 ? (
                          <div className="py-3 px-2 text-center text-zinc-400 text-[11px] bg-zinc-900/60 border border-zinc-800 rounded-lg">
                            <Component className="w-5 h-5 mx-auto mb-1 text-purple-400 opacity-60" />
                            <p className="font-medium text-zinc-300">
                              {comps.length === 0 ? 'No components yet' : 'No matches found'}
                            </p>
                            <p className="mt-0.5 text-[10px] text-zinc-500">
                              {comps.length === 0
                                ? 'Select a layer and press Ctrl+Alt+K to create a component.'
                                : 'Try searching with a different keyword.'}
                            </p>
                          </div>
                        ) : (
                          filteredComps.map((c) => (
                            <div
                              key={c.id}
                              draggable={true}
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/canvasforge-component', c.componentId);
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              className="flex items-center justify-between bg-[#1a1a1e] border border-zinc-800 hover:border-purple-500/70 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all shadow-xs"
                              title="Drag to canvas or click + to insert"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Component className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                <span className="truncate text-zinc-200 text-[11px] font-medium">
                                  {c.name.replace(/^❖\s*/, '')}
                                </span>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  insertComponentInstance(c.componentId);
                                }}
                                title="Insert instance on canvas"
                                className="text-[10px] bg-zinc-800 hover:bg-purple-600 hover:text-white px-2 py-0.5 rounded text-zinc-300 transition-colors shrink-0 font-medium"
                              >
                                + Insert
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* SECTION 2: UI kits matching Figma Reference */}
            <div className="flex flex-col gap-2.5">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1">
                UI kits
              </span>

              {/* Kit Card 1: iOS and iPadOS 27 UI Kit */}
              {(() => {
                const iosKit = UIKitsLibrary.getIOSKit();
                const isSearching = assetsSearchQuery.trim().length > 0;
                const isExpanded = expandedKitId === 'uikit_ios' || (isSearching && iosKit.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()));
                const filteredItems = isSearching
                  ? iosKit.components.filter((c) => c.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()) || c.tags.some((t) => t.includes(assetsSearchQuery.toLowerCase())))
                  : iosKit.components;

                return (
                  <div className="flex flex-col gap-1.5">
                    <div
                      onClick={() => setExpandedKitId(expandedKitId === 'uikit_ios' ? null : 'uikit_ios')}
                      className="group cursor-pointer rounded-xl border border-zinc-800 bg-[#161619] hover:border-amber-600/60 transition-all p-2 flex flex-col gap-2"
                    >
                      {/* Banner Image matching Figma iOS 27 Kit */}
                      <div className="h-28 w-full rounded-lg relative overflow-hidden bg-gradient-to-br from-[#ebd3be] via-[#a3795b] to-[#2c221e] p-3 flex flex-col justify-between shadow-inner group-hover:scale-[1.01] transition-transform">
                        <svg className="absolute inset-0 w-full h-full opacity-35 mix-blend-overlay pointer-events-none" viewBox="0 0 200 120" preserveAspectRatio="none">
                          <path d="M0,40 C50,90 120,0 200,60 L200,120 L0,120 Z" fill="#ffffff" />
                        </svg>
                        <div className="relative z-10">
                          <div className="text-white font-black text-sm drop-shadow-md leading-tight tracking-tight">
                            iOS and iPadOS 27<br />UI Kit
                          </div>
                        </div>
                        <div className="relative z-10 flex items-center gap-1 text-[9px] text-white/90 font-medium drop-shadow-sm">
                          <span> Apple Design Resources</span>
                        </div>
                      </div>

                      {/* Kit Meta Info */}
                      <div className="flex items-center justify-between px-1">
                        <div>
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-amber-300 transition-colors flex items-center gap-1.5">
                            <span>iOS and iPadOS 27</span>
                            <span className="text-[10px] text-zinc-400">⬡</span>
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {iosKit.componentsCount} components
                          </div>
                        </div>
                        <div className="text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Kit Items */}
                    {isExpanded && (
                      <div className="pl-1 pr-1 flex flex-col gap-1.5 animate-in fade-in duration-100">
                        {filteredItems.slice(0, 8).map((comp) => (
                          <div
                            key={comp.id}
                            draggable={true}
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/canvasforge-ui-kit',
                                JSON.stringify({ kitId: iosKit.id, componentId: comp.id })
                              );
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            className="flex items-center justify-between bg-[#1a1a1e] border border-zinc-800 hover:border-amber-500/70 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all shadow-xs"
                            title="Drag to canvas or click + to add"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[11px] text-amber-400 shrink-0"></span>
                              <span className="truncate text-zinc-200 text-[11px] font-medium">
                                {comp.name}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const centerX = -viewport.panX / viewport.zoom + 300;
                                const centerY = -viewport.panY / viewport.zoom + 200;
                                const node = comp.createNode(Math.round(centerX), Math.round(centerY));
                                addNode(node);
                                setSelectedIds([node.id]);
                              }}
                              title="Add to canvas"
                              className="text-[10px] bg-zinc-800 hover:bg-amber-600 hover:text-white px-2 py-0.5 rounded text-zinc-300 transition-colors shrink-0 font-medium"
                            >
                              + Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Kit Card 2: Material 3 Design Kit */}
              {(() => {
                const m3Kit = UIKitsLibrary.getMaterial3Kit();
                const isSearching = assetsSearchQuery.trim().length > 0;
                const isExpanded = expandedKitId === 'uikit_m3' || (isSearching && m3Kit.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()));
                const filteredItems = isSearching
                  ? m3Kit.components.filter((c) => c.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()) || c.tags.some((t) => t.includes(assetsSearchQuery.toLowerCase())))
                  : m3Kit.components;

                return (
                  <div className="flex flex-col gap-1.5">
                    <div
                      onClick={() => setExpandedKitId(expandedKitId === 'uikit_m3' ? null : 'uikit_m3')}
                      className="group cursor-pointer rounded-xl border border-zinc-800 bg-[#161619] hover:border-purple-500/60 transition-all p-2 flex flex-col gap-2"
                    >
                      {/* Banner Image matching Figma M3 Scalloped Kit */}
                      <div className="h-28 w-full rounded-lg relative overflow-hidden bg-gradient-to-r from-[#d8b4fe] via-[#c084fc] to-[#a855f7] p-3 flex flex-col justify-center items-center shadow-inner group-hover:scale-[1.01] transition-transform">
                        {/* Playful scalloped cloud overlay */}
                        <div className="absolute inset-0 flex items-center justify-around opacity-30 pointer-events-none">
                          <div className="w-16 h-28 bg-purple-900 rounded-full blur-[1px]" />
                          <div className="w-20 h-32 bg-purple-800 rounded-full blur-[1px]" />
                          <div className="w-14 h-24 bg-purple-950 rounded-full blur-[1px]" />
                        </div>
                        <div className="relative z-10 text-center">
                          <div className="text-zinc-950 font-black text-sm tracking-tight drop-shadow-xs">
                            Material 3<br />Design Kit
                          </div>
                        </div>
                      </div>

                      {/* Kit Meta Info */}
                      <div className="flex items-center justify-between px-1">
                        <div>
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-purple-300 transition-colors flex items-center gap-1.5">
                            <span>Material 3 Design Kit</span>
                            <span className="text-[10px] text-zinc-400">⬡</span>
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {m3Kit.componentsCount} components
                          </div>
                        </div>
                        <div className="text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Kit Items */}
                    {isExpanded && (
                      <div className="pl-1 pr-1 flex flex-col gap-1.5 animate-in fade-in duration-100">
                        {filteredItems.slice(0, 8).map((comp) => (
                          <div
                            key={comp.id}
                            draggable={true}
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/canvasforge-ui-kit',
                                JSON.stringify({ kitId: m3Kit.id, componentId: comp.id })
                              );
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            className="flex items-center justify-between bg-[#1a1a1e] border border-zinc-800 hover:border-purple-500/70 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all shadow-xs"
                            title="Drag to canvas or click + to add"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-2 h-2 rounded-full bg-purple-400 shrink-0" />
                              <span className="truncate text-zinc-200 text-[11px] font-medium">
                                {comp.name}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const centerX = -viewport.panX / viewport.zoom + 300;
                                const centerY = -viewport.panY / viewport.zoom + 200;
                                const node = comp.createNode(Math.round(centerX), Math.round(centerY));
                                addNode(node);
                                setSelectedIds([node.id]);
                              }}
                              title="Add to canvas"
                              className="text-[10px] bg-zinc-800 hover:bg-purple-600 hover:text-white px-2 py-0.5 rounded text-zinc-300 transition-colors shrink-0 font-medium"
                            >
                              + Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Kit Card 3: Simple Design System */}
              {(() => {
                const sdsKit = UIKitsLibrary.getSimpleDesignSystemKit();
                const isSearching = assetsSearchQuery.trim().length > 0;
                const isExpanded = expandedKitId === 'uikit_sds' || (isSearching && sdsKit.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()));
                const filteredItems = isSearching
                  ? sdsKit.components.filter((c) => c.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()) || c.tags.some((t) => t.includes(assetsSearchQuery.toLowerCase())))
                  : sdsKit.components;

                return (
                  <div className="flex flex-col gap-1.5">
                    <div
                      onClick={() => setExpandedKitId(expandedKitId === 'uikit_sds' ? null : 'uikit_sds')}
                      className="group cursor-pointer rounded-xl border border-zinc-800 bg-[#161619] hover:border-blue-500/60 transition-all p-2 flex flex-col gap-2"
                    >
                      {/* Banner Image matching Figma Simple Design System Banner */}
                      <div className="h-28 w-full rounded-lg relative overflow-hidden bg-black border border-white/10 p-3 flex flex-col justify-center items-center shadow-inner group-hover:scale-[1.01] transition-transform">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex gap-0.5">
                              <span className="w-2.5 h-2.5 rounded-l-full bg-red-500" />
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                            </div>
                            <div className="flex gap-0.5">
                              <span className="w-2.5 h-2.5 rounded-l-full bg-purple-500" />
                              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
                            </div>
                          </div>
                          <span className="border border-sky-400 text-sky-300 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                            Simple
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="bg-blue-600 text-white px-2.5 py-0.5 rounded-full text-xs font-semibold">
                            Design
                          </span>
                          <span className="bg-white text-zinc-950 px-2.5 py-0.5 rounded-sm text-xs font-bold">
                            System
                          </span>
                        </div>
                      </div>

                      {/* Kit Meta Info */}
                      <div className="flex items-center justify-between px-1">
                        <div>
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-blue-300 transition-colors flex items-center gap-1.5">
                            <span>Simple Design System</span>
                            <span className="text-[10px] text-zinc-400">⬡</span>
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {sdsKit.componentsCount} components
                          </div>
                        </div>
                        <div className="text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Kit Items */}
                    {isExpanded && (
                      <div className="pl-1 pr-1 flex flex-col gap-1.5 animate-in fade-in duration-100">
                        {filteredItems.slice(0, 8).map((comp) => (
                          <div
                            key={comp.id}
                            draggable={true}
                            onDragStart={(e) => {
                              e.dataTransfer.setData(
                                'application/canvasforge-ui-kit',
                                JSON.stringify({ kitId: sdsKit.id, componentId: comp.id })
                              );
                              e.dataTransfer.effectAllowed = 'copy';
                            }}
                            className="flex items-center justify-between bg-[#1a1a1e] border border-zinc-800 hover:border-blue-500/70 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all shadow-xs"
                            title="Drag to canvas or click + to add"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-2 h-2 rounded-sm bg-blue-400 shrink-0" />
                              <span className="truncate text-zinc-200 text-[11px] font-medium">
                                {comp.name}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const centerX = -viewport.panX / viewport.zoom + 300;
                                const centerY = -viewport.panY / viewport.zoom + 200;
                                const node = comp.createNode(Math.round(centerX), Math.round(centerY));
                                addNode(node);
                                setSelectedIds([node.id]);
                              }}
                              title="Add to canvas"
                              className="text-[10px] bg-zinc-800 hover:bg-blue-600 hover:text-white px-2 py-0.5 rounded text-zinc-300 transition-colors shrink-0 font-medium"
                            >
                              + Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Bottom Button matching Figma Reference: "Add more libraries" */}
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => setIsUIKitsOpen(true)}
                className="w-full py-2 px-3 rounded-lg border border-zinc-700/80 bg-zinc-800/40 hover:bg-zinc-700/60 text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 text-zinc-400" />
                <span>Add more libraries</span>
              </button>

              {/* Design System Engine Quick Entry */}
              <div
                onClick={openDesignSystem}
                className="p-2.5 rounded-lg border border-purple-500/30 bg-purple-950/20 hover:bg-purple-950/40 cursor-pointer flex items-center justify-between transition-colors group"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform">
                    <BookOpen className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-zinc-200 group-hover:text-purple-300">
                      Core Design System Engine
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      Tokens, typography, guidelines & handoff
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-purple-400 transition-colors" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mcp' && (
          <div className="flex flex-col gap-3">
            {/* Header Status Card */}
            <div className="p-3 rounded bg-ui-bg border border-ui-border flex flex-col gap-2 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-xs text-ui-accent">
                  <Cpu className="w-4 h-4" />
                  <span>MCP Engine</span>
                </div>
                <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/40 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                  Zero Quotas
                </span>
              </div>
              <p className="text-[11px] text-ui-muted leading-relaxed">
                Extensible Model Context Protocol runtime with local STDIO and streaming HTTP support.
              </p>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-ui-border">
                <span className="text-ui-muted">Active Servers:</span>
                <span className="text-ui-text font-mono font-medium">
                  {mcpServers.filter((s) => s.status === 'connected').length} / {mcpServers.length}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-ui-muted">Discovered Tools:</span>
                <span className="text-emerald-400 font-mono font-medium">{mcpTools.length}</span>
              </div>

              <button
                onClick={openMcp}
                className="mt-1 w-full py-1.5 bg-ui-accent hover:bg-ui-accent-hover text-white rounded font-medium flex items-center justify-center gap-1.5 text-xs transition-colors shadow-sm"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Command Center</span>
              </button>
            </div>

            {/* Configured Servers Quick View */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] text-ui-muted uppercase tracking-wider font-semibold">
                Configured Servers
              </span>
              <div className="flex flex-col gap-1.5">
                {mcpServers.map((srv) => (
                  <div
                    key={srv.config.id}
                    className="p-2 rounded bg-ui-bg border border-ui-border flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 truncate pr-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          srv.status === 'connected'
                            ? 'bg-emerald-400'
                            : srv.status === 'connecting'
                            ? 'bg-amber-400 animate-pulse'
                            : srv.status === 'error'
                            ? 'bg-red-400'
                            : 'bg-zinc-600'
                        }`}
                      />
                      <span className="truncate text-[11px] text-ui-text">{srv.config.name}</span>
                    </div>

                    {srv.status === 'connected' ? (
                      <button
                        onClick={() => mcpManager.disconnectServer(srv.config.id)}
                        className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-red-400"
                        title="Disconnect"
                      >
                        <PowerOff className="w-3 h-3" />
                      </button>
                    ) : (
                      <button
                        onClick={() => mcpManager.connectServer(srv.config.id)}
                        className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-emerald-400"
                        title="Connect"
                      >
                        <Power className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Tools List */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-ui-muted uppercase tracking-wider font-semibold">
                  Available Tools ({mcpTools.length})
                </span>
              </div>
              <div className="flex flex-col gap-1 max-h-56 overflow-y-auto">
                {mcpTools.map((tool) => (
                  <div
                    key={`${tool.serverId}:${tool.name}`}
                    className="p-1.5 rounded bg-ui-bg border border-ui-border flex items-center justify-between group hover:border-ui-muted"
                  >
                    <div className="flex flex-col truncate pr-2">
                      <span className="text-[11px] font-mono text-ui-text truncate">{tool.name}</span>
                      <span className="text-[9px] text-ui-muted truncate">[{tool.serverName}]</span>
                    </div>
                    <button
                      onClick={() => setActiveExecTool(tool)}
                      className="p-1 rounded bg-ui-accent/20 hover:bg-ui-accent text-ui-accent hover:text-white transition-colors"
                      title="Execute Tool"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {activeExecTool && (
        <MCPToolExecutionModal
          tool={activeExecTool}
          isOpen={true}
          onClose={() => setActiveExecTool(null)}
        />
      )}

      {/* Layers Panel Right-Click Context Menu (Figma Parity) */}
      {layerContextMenu && (
        <ContextMenu
          x={layerContextMenu.x}
          y={layerContextMenu.y}
          worldX={layerContextMenu.targetNode?.x ?? 0}
          worldY={layerContextMenu.targetNode?.y ?? 0}
          targetNode={layerContextMenu.targetNode}
          onClose={() => setLayerContextMenu(null)}
          onRename={() => {
            if (layerContextMenu.targetNode) {
              setRenamingId(layerContextMenu.targetNode.id);
              setRenameValue(layerContextMenu.targetNode.name);
            }
            setLayerContextMenu(null);
          }}
        />
      )}

      {/* Free UI Kits & Online Libraries Browser Dialog */}
      <UIKitsBrowserDialog
        isOpen={isUIKitsOpen}
        onClose={() => setIsUIKitsOpen(false)}
      />
    </aside>
  );
};
