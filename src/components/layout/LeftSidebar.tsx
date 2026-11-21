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
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, ComponentNode, DesignTokenLibrary } from '../../core/document/types';
import { TokenManager, DEFAULT_DESIGN_TOKENS } from '../../core/tokens/TokenManager';
import { MCPManager } from '../../core/mcp/MCPManager';
import { MCPTool } from '../../core/mcp/types';
import { MCPToolExecutionModal } from '../mcp/MCPToolExecutionModal';
import { ContextMenu } from '../canvas/ContextMenu';

export const LeftSidebar: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'layers' | 'assets' | 'mcp'>('layers');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [layerContextMenu, setLayerContextMenu] = useState<{
    x: number;
    y: number;
    targetNode: SceneNode;
  } | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const tokenFileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    document: doc,
    selectedIds,
    setSelectedIds,
    hoveredId,
    setHoveredId,
    updateNode,
    bringForward,
    sendBackward,
    createComponentFromSelection,
    insertComponentInstance,
    updateDesignTokens,
    openMcp,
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
            setSelectedIds([node.id]);
            setLayerContextMenu({
              x: e.clientX,
              y: e.clientY,
              targetNode: node,
            });
          }}
          onMouseEnter={() => setHoveredId(node.id)}
          onMouseLeave={() => setHoveredId(null)}
          style={{ paddingLeft: `${depth * 14 + 6}px` }}
          className={`h-7 flex items-center justify-between pr-2 text-xs cursor-pointer select-none rounded-md transition-colors group ${
            isSelected
              ? 'bg-[#0c8ce9]/20 text-[#38bdf8] font-medium border-l-2 border-[#0c8ce9]'
              : isHovered
              ? 'bg-ui-hover text-ui-text'
              : 'text-zinc-300'
          }`}
        >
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
              <div className="flex flex-col gap-0.5 mt-1">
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

              <div className="flex flex-col gap-0.5 mt-1">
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
          <div className="flex flex-col gap-4 text-xs">
            {/* Components Section */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted px-1 py-1 mb-1">
                <span>COMPONENTS</span>
                <button
                  onClick={createComponentFromSelection}
                  disabled={selectedIds.length === 0}
                  title={selectedIds.length === 0 ? 'Select an object first' : 'Create Component from selection'}
                  className={`text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 ${
                    selectedIds.length > 0
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'bg-ui-bg text-ui-muted opacity-40 cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Create</span>
                </button>
              </div>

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

                if (comps.length === 0) {
                  return (
                    <div className="py-4 text-center text-ui-muted text-[11px] bg-ui-bg/50 border border-ui-border rounded p-3">
                      <Component className="w-6 h-6 mx-auto mb-1 text-purple-400 opacity-60" />
                      <p className="font-medium text-ui-text">No Components</p>
                      <p className="mt-0.5 text-[10px]">Select any layer and click "Create" or press Ctrl+Alt+K.</p>
                    </div>
                  );
                }

                return (
                  <div className="flex flex-col gap-1">
                    {comps.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between bg-ui-bg border border-ui-border rounded px-2 py-1.5 group hover:border-purple-500/50 transition-colors"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Component className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                          <span className="truncate text-ui-text text-[11px]">{c.name.replace(/^❖\s*/, '')}</span>
                        </div>
                        <button
                          onClick={() => insertComponentInstance(c.componentId)}
                          title="Insert instance on canvas"
                          className="text-[10px] bg-ui-hover hover:bg-purple-600 hover:text-white px-2 py-0.5 rounded text-ui-text transition-colors shrink-0"
                        >
                          + Insert
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="h-px bg-ui-border" />

            {/* Design Tokens Section */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-ui-muted px-1 py-1 mb-2">
                <span>DESIGN TOKENS</span>
                <div className="flex items-center gap-1">
                  <input
                    ref={tokenFileInputRef}
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const content = ev.target?.result as string;
                        const res = TokenManager.importTokensFromJSON(content);
                        if (res.success && res.tokens) {
                          updateDesignTokens(res.tokens);
                        } else {
                          alert(`Invalid tokens: ${res.error}`);
                        }
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    onClick={() => tokenFileInputRef.current?.click()}
                    title="Import Tokens JSON"
                    className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text"
                  >
                    <Upload className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => {
                      const json = TokenManager.exportTokensToJSON(doc.designTokens || DEFAULT_DESIGN_TOKENS);
                      const blob = new Blob([json], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${doc.name.toLowerCase().replace(/\s+/g, '_')}_tokens.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    title="Export Tokens JSON"
                    className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Color Tokens */}
              <div className="flex flex-col gap-1.5 mb-3">
                <span className="text-[10px] text-ui-muted uppercase tracking-wider">Colors</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(doc.designTokens?.colors || DEFAULT_DESIGN_TOKENS.colors).slice(0, 6).map((color) => (
                    <div
                      key={color.id}
                      title={`${color.name}: ${color.value}`}
                      className="flex items-center gap-1.5 bg-ui-bg border border-ui-border rounded px-1.5 py-1"
                    >
                      <div
                        className="w-3.5 h-3.5 rounded-sm border border-ui-border shrink-0"
                        style={{ backgroundColor: color.value }}
                      />
                      <span className="truncate text-[10px] font-mono text-ui-text">{color.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Spacing Tokens */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] text-ui-muted uppercase tracking-wider">Spacing Scale</span>
                <div className="flex flex-wrap gap-1">
                  {(doc.designTokens?.spacing || DEFAULT_DESIGN_TOKENS.spacing).map((sp) => (
                    <span
                      key={sp.id}
                      title={sp.name}
                      className="px-1.5 py-0.5 rounded bg-ui-bg border border-ui-border text-[10px] font-mono text-ui-text"
                    >
                      {sp.value}px
                    </span>
                  ))}
                </div>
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
          worldX={layerContextMenu.targetNode.x}
          worldY={layerContextMenu.targetNode.y}
          targetNode={layerContextMenu.targetNode}
          onClose={() => setLayerContextMenu(null)}
          onRename={() => {
            setRenamingId(layerContextMenu.targetNode.id);
            setRenameValue(layerContextMenu.targetNode.name);
            setLayerContextMenu(null);
          }}
        />
      )}
    </aside>
  );
};
