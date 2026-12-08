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
  ChevronsDownUp,
  Crosshair,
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
  Sparkles,
  MousePointerClick,
  PanelTop,
  PanelLeft,
  Bell,
  FormInput,
  CreditCard,
  AppWindow,
  Table2,
  Tag,
  Columns3,
  X,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, ComponentNode, ComponentSetNode, DesignTokenLibrary } from '../../core/document/types';
import { TokenManager, DEFAULT_DESIGN_TOKENS, VariableModeLibrary } from '../../core/tokens/TokenManager';
import { MCPManager } from '../../core/mcp/MCPManager';
import { MCPTool } from '../../core/mcp/types';
import { MCPToolExecutionModal } from '../mcp/MCPToolExecutionModal';
import { ContextMenu } from '../canvas/ContextMenu';
import { ReadyComponentsCatalog, ReadyComponentCategoryId } from '../../core/components/ReadyComponentsCatalog';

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
  const [assetsSearchQuery, setAssetsSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<'all' | ReadyComponentCategoryId>('all');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    buttons: true,
  });

  const toggleCategory = (categoryId: ReadyComponentCategoryId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const getCategoryIcon = (categoryId: ReadyComponentCategoryId) => {
    switch (categoryId) {
      case 'buttons':
        return <MousePointerClick className="w-3.5 h-3.5 text-indigo-400" />;
      case 'headers':
        return <PanelTop className="w-3.5 h-3.5 text-blue-400" />;
      case 'sidebars':
        return <PanelLeft className="w-3.5 h-3.5 text-violet-400" />;
      case 'toasters':
        return <Bell className="w-3.5 h-3.5 text-emerald-400" />;
      case 'inputs':
        return <FormInput className="w-3.5 h-3.5 text-cyan-400" />;
      case 'cards':
        return <CreditCard className="w-3.5 h-3.5 text-pink-400" />;
      case 'modals':
        return <AppWindow className="w-3.5 h-3.5 text-amber-400" />;
      case 'tables':
        return <Table2 className="w-3.5 h-3.5 text-teal-400" />;
      case 'badges':
        return <Tag className="w-3.5 h-3.5 text-orange-400" />;
      case 'navigation':
        return <Columns3 className="w-3.5 h-3.5 text-purple-400" />;
    }
  };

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
    createMultipleComponentsFromSelection,
    createComponentSetFromSelection,
    insertComponentInstance,
    wrapSelectedInSection,
    goToMainComponent,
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
          className={`h-7 flex items-center justify-between pr-2 text-xs cursor-pointer select-none rounded-lg transition-all duration-150 active:scale-[0.99] group relative ${
            isDragSource
              ? 'opacity-40 bg-ui-hover'
              : dragPos === 'inside'
              ? 'bg-ui-accent/25 outline outline-1 outline-ui-accent'
              : isSelected
              ? 'bg-ui-accent/15 text-ui-accent font-medium ring-1 ring-ui-accent/30'
              : isHovered
              ? 'bg-ui-hover text-ui-text'
              : 'text-ui-text/80'
          } ${dragPos === 'before' ? 'border-t-2 border-ui-accent' : ''} ${
            dragPos === 'after' ? 'border-b-2 border-ui-accent' : ''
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
              <span className="shrink-0" title={node.isMask ? `Mask (${node.maskType || 'vector'})` : undefined}>
                {node.isMask ? (
                  <Crop className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  getNodeIcon(node.type)
                )}
              </span>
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

          <div
            className={`flex items-center gap-0.5 transition-opacity shrink-0 ${
              !node.visible || node.locked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {/* Move Up */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIds([node.id]);
                bringForward();
              }}
              title="Bring Forward (])"
              className="p-0.5 hover:text-white text-zinc-400 hover:bg-zinc-700/50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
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
              className="p-0.5 hover:text-white text-zinc-400 hover:bg-zinc-700/50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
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
              className={`p-0.5 hover:text-white ${!node.visible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}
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
              className={`p-0.5 hover:text-white ${node.locked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}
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
    <aside className="w-60 glass-panel border-r border-ui-border flex flex-col select-none text-xs text-ui-text z-30 overflow-hidden">
      {/* Segmented Pill Tabs Header */}
      <div className="p-2 border-b border-ui-border bg-ui-bg/60">
        <div className="flex items-center gap-1 bg-canvas-bg/70 p-1 rounded-xl border border-ui-border">
          <button
            onClick={() => setActiveTab('layers')}
            className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 font-medium transition-all duration-150 ${
              activeTab === 'layers'
                ? 'bg-ui-panel text-ui-text shadow-sm'
                : 'text-ui-muted hover:text-ui-text'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Layers</span>
          </button>
          <button
            onClick={() => setActiveTab('assets')}
            className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 font-medium transition-all duration-150 ${
              activeTab === 'assets'
                ? 'bg-ui-panel text-ui-text shadow-sm'
                : 'text-ui-muted hover:text-ui-text'
            }`}
          >
            <Component className="w-3.5 h-3.5" />
            <span>Assets</span>
          </button>
          <button
            onClick={() => setActiveTab('mcp')}
            className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 font-medium transition-all duration-150 ${
              activeTab === 'mcp'
                ? 'bg-ui-panel text-ui-text shadow-sm'
                : 'text-ui-muted hover:text-ui-text'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>MCP</span>
          </button>
        </div>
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
                    className={`px-2.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-2 transition-colors duration-150 ${
                      page.id === doc.activePageId
                        ? 'bg-ui-active font-medium text-ui-text'
                        : 'hover:bg-ui-hover text-ui-muted hover:text-ui-text'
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
                <div className="flex items-center gap-1">
                  {selectedIds.length > 0 && (
                    <button
                      onClick={wrapSelectedInSection}
                      title="Wrap Selected in Section"
                      className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
                    >
                      <Hash className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      const nextCollapsed: Record<string, boolean> = {};
                      const collectContainers = (nodes: SceneNode[]) => {
                        for (const n of nodes) {
                          if (n.children && n.children.length > 0) {
                            nextCollapsed[n.id] = true;
                            collectContainers(n.children);
                          }
                        }
                      };
                      collectContainers(activePage.nodes);
                      setCollapsedIds(nextCollapsed);
                    }}
                    title="Collapse All Layers"
                    className="p-1 rounded hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
                  >
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {selectedIds.length > 0 && (() => {
                const findSelectedNodes = (nodes: SceneNode[]): SceneNode[] => {
                  const res: SceneNode[] = [];
                  for (const n of nodes) {
                    if (selectedIds.includes(n.id)) res.push(n);
                    if (n.children && n.children.length > 0) res.push(...findSelectedNodes(n.children));
                  }
                  return res;
                };
                const selectedNodes = findSelectedNodes(activePage.nodes);
                const hasInstance = selectedNodes.some((n) => n.type === 'instance');
                const canCreateMultiple = selectedIds.length >= 2;
                if (!hasInstance && !canCreateMultiple) return null;

                return (
                  <div className="flex flex-wrap items-center gap-1 px-2 pb-1">
                    {hasInstance && (
                      <button
                        onClick={goToMainComponent}
                        title="Go to Main Component"
                        className="text-[10px] px-2 py-0.5 rounded flex items-center gap-1 font-medium bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600/30 border border-cyan-500/30 transition-colors"
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>Go to Main Component</span>
                      </button>
                    )}
                    {canCreateMultiple && (
                      <button
                        onClick={createMultipleComponentsFromSelection}
                        title="Create Multiple Components from Selection"
                        className="text-[10px] px-2 py-0.5 rounded flex items-center gap-1 font-medium bg-purple-600/20 text-purple-300 hover:bg-purple-600/30 border border-purple-500/30 transition-colors"
                      >
                        <Component className="w-3 h-3" />
                        <span>Create Multiple Components</span>
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Layer Search Bar */}
              <div className="px-2 py-1">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-canvas-bg/50 border border-ui-border text-ui-text focus-within:border-ui-accent/70 transition-colors">
                  <Search className="w-3 h-3 text-ui-muted shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search layers..."
                    className="bg-transparent text-[11px] outline-none text-ui-text w-full placeholder:text-ui-muted"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-ui-muted hover:text-ui-text text-[10px]"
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

        {activeTab === 'assets' && (() => {
          const designTokens = (doc.designTokens as VariableModeLibrary) || DEFAULT_DESIGN_TOKENS;
          const activeTokenMode = designTokens.activeMode || designTokens.modes?.[0] || 'Light';

          const findNodesByIds = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
            const res: SceneNode[] = [];
            for (const n of nodes) {
              if (ids.includes(n.id)) res.push(n);
              if (n.children && n.children.length > 0) res.push(...findNodesByIds(n.children, ids));
            }
            return res;
          };

          const selectedNodes = activePage ? findNodesByIds(activePage.nodes, selectedIds) : [];
          const selectedComponents = selectedNodes.filter((n) => n.type === 'component');

          const handleQuickApplyColor = (colorHex: string) => {
            selectedNodes.forEach((node) => {
              updateNode(node.id, TokenManager.applyColorToNodeUpdates(node, colorHex));
            });
          };

          const handleQuickApplyRadius = (radiusVal: number) => {
            selectedNodes
              .filter((n) => n.type === 'rectangle' || n.type === 'frame')
              .forEach((node) => {
                updateNode(node.id, { cornerRadius: radiusVal } as Partial<SceneNode>);
              });
          };

          return (
          <div className="flex flex-col gap-4 text-xs pb-4">
            {/* Header: Title + Component / Combine as Variants + Book icon */}
            <div className="flex items-center justify-between px-1 pt-1 gap-1">
              <span className="text-sm font-bold text-ui-text tracking-tight">Assets</span>
              <div className="flex items-center gap-1">
                {selectedComponents.length >= 2 && (
                  <button
                    onClick={createComponentSetFromSelection}
                    title="Combine selected components into a Component Set with Variants"
                    className="text-[10px] px-2 py-0.5 rounded flex items-center gap-1 font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Combine as Variants</span>
                  </button>
                )}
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

            {/* Search Bar for Components & Assets */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ui-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search 82+ components..."
                value={assetsSearchQuery}
                onChange={(e) => setAssetsSearchQuery(e.target.value)}
                className="w-full bg-canvas-bg/50 text-xs text-ui-text placeholder:text-ui-muted pl-8 pr-8 py-1.5 rounded-lg border border-ui-border focus:border-ui-accent/70 focus:outline-none transition-colors"
              />
              {assetsSearchQuery.trim().length > 0 && (
                <button
                  onClick={() => setAssetsSearchQuery('')}
                  title="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ui-muted hover:text-ui-text transition-colors p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Local Design Tokens Quick-Apply Strip */}
            <div className="rounded-xl border border-ui-border bg-ui-bg/70 p-2.5 flex flex-col gap-2 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-[11px] font-semibold text-zinc-200">Local Design Tokens</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    {activeTokenMode}
                  </span>
                  <button
                    onClick={openDesignSystem}
                    title="Manage Tokens & Modes"
                    className="text-[10px] text-zinc-400 hover:text-white transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </div>

              {/* Color Dots */}
              <div className="flex flex-wrap items-center gap-1.5">
                {designTokens.colors.map((c) => {
                  const resolved = String(
                    TokenManager.getTokenValueForMode(c.id, c.value, activeTokenMode, designTokens.modeValues)
                  );
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleQuickApplyColor(resolved)}
                      disabled={selectedIds.length === 0}
                      title={
                        selectedIds.length > 0
                          ? `Apply ${c.name} (${resolved}) to selection`
                          : `${c.name} (${resolved}) — Select a layer to apply`
                      }
                      className={`w-5 h-5 rounded-full border border-white/25 transition-transform ${
                        selectedIds.length > 0
                          ? 'hover:scale-110 cursor-pointer shadow-xs'
                          : 'opacity-60 cursor-not-allowed'
                      }`}
                      style={{ backgroundColor: resolved }}
                    />
                  );
                })}
              </div>

              {/* Radius Chips */}
              {designTokens.radii.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {designTokens.radii.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleQuickApplyRadius(r.value)}
                      disabled={selectedIds.length === 0}
                      title={
                        selectedIds.length > 0
                          ? `Apply ${r.name} (${r.value}px) corner radius to selection`
                          : `${r.name} (${r.value}px) — Select a shape/frame to apply`
                      }
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                        selectedIds.length > 0
                          ? 'bg-zinc-800 hover:bg-purple-600/30 border-zinc-700 hover:border-purple-500/60 text-zinc-200 cursor-pointer'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      {r.value >= 9999 ? 'Full' : `${r.value}px`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION 1: All libraries -> Created in this file */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-1">
                All libraries
              </span>

              {(() => {
                const findAllAssets = (nodes: SceneNode[]): { comps: ComponentNode[]; sets: ComponentSetNode[] } => {
                  const comps: ComponentNode[] = [];
                  const sets: ComponentSetNode[] = [];
                  for (const n of nodes) {
                    if (n.type === 'component-set') {
                      sets.push(n as ComponentSetNode);
                    } else if (n.type === 'component') {
                      comps.push(n as ComponentNode);
                    }
                    if (n.children && n.type !== 'component-set') {
                      const nested = findAllAssets(n.children);
                      comps.push(...nested.comps);
                      sets.push(...nested.sets);
                    }
                  }
                  return { comps, sets };
                };
                const { comps, sets } = doc.pages.reduce(
                  (acc, p) => {
                    const found = findAllAssets(p.nodes);
                    acc.comps.push(...found.comps);
                    acc.sets.push(...found.sets);
                    return acc;
                  },
                  { comps: [] as ComponentNode[], sets: [] as ComponentSetNode[] }
                );
                const totalCount = comps.length + sets.length;
                const isSearching = assetsSearchQuery.trim().length > 0;
                const filteredComps = isSearching
                  ? comps.filter((c) => c.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()))
                  : comps;
                const filteredSets = isSearching
                  ? sets.filter((s) => s.name.toLowerCase().includes(assetsSearchQuery.toLowerCase()))
                  : sets;
                const isExpanded = expandedKitId === 'created' || isSearching;

                return (
                  <div className="flex flex-col gap-2">
                    {/* "Created in this file" Card matching Figma */}
                    <div
                      onClick={() => setExpandedKitId(expandedKitId === 'created' ? null : 'created')}
                      className="group cursor-pointer rounded-xl border border-ui-border bg-ui-bg/70 hover:border-ui-accent/50 transition-all duration-150 p-2 flex flex-col gap-2 shadow-sm"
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
                          {totalCount} ❖
                        </div>
                      </div>

                      {/* Card meta label */}
                      <div className="flex items-center justify-between px-1">
                        <div>
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors">
                            Created in this file
                          </div>
                          <div className="text-[11px] text-zinc-400">
                            {totalCount} component{totalCount === 1 ? '' : 's'}
                            {sets.length > 0 ? ` (${sets.length} set${sets.length === 1 ? '' : 's'})` : ''}
                          </div>
                        </div>
                        <div className="text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Components & Component Sets List */}
                    {isExpanded && (
                      <div className="pl-1 pr-1 flex flex-col gap-1.5 animate-in fade-in duration-100">
                        {filteredComps.length === 0 && filteredSets.length === 0 ? (
                          <div className="py-3 px-2 text-center text-zinc-400 text-[11px] bg-zinc-900/60 border border-zinc-800 rounded-lg">
                            <Component className="w-5 h-5 mx-auto mb-1 text-purple-400 opacity-60" />
                            <p className="font-medium text-zinc-300">
                              {totalCount === 0 ? 'No components yet' : 'No matches found'}
                            </p>
                            <p className="mt-0.5 text-[10px] text-zinc-500">
                              {totalCount === 0
                                ? 'Select a layer and press Ctrl+Alt+K to create a component.'
                                : 'Try searching with a different keyword.'}
                            </p>
                          </div>
                        ) : (
                          <>
                            {filteredSets.map((cs) => {
                              const firstVariant = cs.children.find((ch) => ch.type === 'component') as
                                | ComponentNode
                                | undefined;
                              return (
                                <div
                                  key={cs.id}
                                  draggable={!!firstVariant}
                                  onDragStart={(e) => {
                                    if (!firstVariant) return;
                                    e.dataTransfer.setData('application/canvasforge-component', firstVariant.componentId);
                                    e.dataTransfer.effectAllowed = 'copy';
                                  }}
                                  className="flex items-center justify-between bg-[#1a1a1e] border border-indigo-500/30 hover:border-indigo-400/70 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all shadow-xs"
                                  title="Component Set — Drag or click Insert Instance"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Component className="w-3.5 h-3.5 text-indigo-400 shrink-0 stroke-[2.5]" />
                                    <span className="truncate text-zinc-200 text-[11px] font-medium">
                                      {cs.name.replace(/^❖\s*/, '')}
                                    </span>
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                                      Component Set · {cs.children.length}
                                    </span>
                                  </div>
                                  {firstVariant && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        insertComponentInstance(firstVariant.componentId);
                                      }}
                                      title="Insert default variant instance on canvas"
                                      className="text-[10px] bg-zinc-800 hover:bg-indigo-600 hover:text-white px-2 py-0.5 rounded text-zinc-300 transition-colors shrink-0 font-medium"
                                    >
                                      + Insert Instance
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                            {filteredComps.map((c) => (
                              <div
                                key={c.id}
                                draggable={true}
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('application/canvasforge-component', c.componentId);
                                  e.dataTransfer.effectAllowed = 'copy';
                                }}
                                className="flex items-center justify-between bg-[#1a1a1e] border border-zinc-800 hover:border-purple-500/70 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all shadow-xs"
                                title="Drag to canvas or click Insert Instance"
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
                                  + Insert Instance
                                </button>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* SECTION 2: Ready-to-Use Auto-Layout Components Catalog */}
            {(() => {
              const allCategories = ReadyComponentsCatalog.getCategories();
              const totalCatalogCount = ReadyComponentsCatalog.getAllComponents().length;
              const q = assetsSearchQuery.trim().toLowerCase();
              const isSearching = q.length > 0;

              const visibleCategories = allCategories
                .filter((cat) => selectedCategoryId === 'all' || cat.id === selectedCategoryId)
                .map((cat) => {
                  const catMatches =
                    isSearching &&
                    (cat.name.toLowerCase().includes(q) ||
                      cat.shortName.toLowerCase().includes(q) ||
                      cat.description.toLowerCase().includes(q));
                  const filteredItems = isSearching
                    ? catMatches
                      ? cat.components
                      : cat.components.filter(
                          (c) =>
                            c.name.toLowerCase().includes(q) ||
                            c.description.toLowerCase().includes(q) ||
                            c.tags.some((t) => t.toLowerCase().includes(q))
                        )
                    : cat.components;
                  return { cat, filteredItems, catMatches };
                })
                .filter(({ filteredItems }) => filteredItems.length > 0);

              return (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                      Components
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400 bg-zinc-800/80 border border-zinc-700/60 px-1.5 py-0.5 rounded">
                      {totalCatalogCount} AL
                    </span>
                  </div>

                  {/* Horizontal Scrollable Category Filter Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      onClick={() => setSelectedCategoryId('all')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors shrink-0 ${
                        selectedCategoryId === 'all'
                          ? 'bg-purple-600 text-white border-purple-500 shadow-xs'
                          : 'bg-[#1a1a1e] text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                      }`}
                    >
                      All
                    </button>
                    {allCategories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategoryId(cat.id);
                          setExpandedCategories((prev) => ({ ...prev, [cat.id]: true }));
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors shrink-0 ${
                          selectedCategoryId === cat.id
                            ? 'bg-purple-600 text-white border-purple-500 shadow-xs'
                            : 'bg-[#1a1a1e] text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
                        }`}
                      >
                        {cat.shortName}
                      </button>
                    ))}
                  </div>

                  {/* Expandable Category Accordions */}
                  {visibleCategories.length === 0 ? (
                    <div className="py-5 px-3 text-center text-zinc-400 text-[11px] bg-zinc-900/60 border border-zinc-800 rounded-xl">
                      <Search className="w-5 h-5 mx-auto mb-1.5 text-zinc-500" />
                      <p className="font-medium text-zinc-300">No matching components</p>
                      <p className="mt-0.5 text-[10px] text-zinc-500">
                        Try another keyword or switch category filter to All.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {visibleCategories.map(({ cat, filteredItems }) => {
                        const isExpanded =
                          Boolean(expandedCategories[cat.id]) ||
                          selectedCategoryId === cat.id ||
                          isSearching;

                        return (
                          <div
                            key={cat.id}
                            className="rounded-xl border border-ui-border bg-ui-bg/70 overflow-hidden transition-colors shadow-sm"
                          >
                            <button
                              type="button"
                              onClick={() => toggleCategory(cat.id)}
                              className="w-full px-2.5 py-2 flex items-center justify-between hover:bg-ui-hover/60 transition-colors text-left"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-ui-panel border border-ui-border flex items-center justify-center shrink-0">
                                  {getCategoryIcon(cat.id)}
                                </span>
                                <span className="text-xs font-semibold text-ui-text truncate">
                                  {cat.name}
                                </span>
                                <span className="text-[10px] font-mono tabular-nums text-ui-muted shrink-0">
                                  ({filteredItems.length})
                                </span>
                              </div>
                              <span className="text-ui-muted shrink-0">
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="px-2 pb-2 pt-0.5 flex flex-col gap-1.5">
                                {filteredItems.map((comp) => (
                                  <div
                                    key={comp.id}
                                    draggable={true}
                                    onDragStart={(e) => {
                                      e.dataTransfer.setData(
                                        'application/canvasforge-ready-component',
                                        comp.id
                                      );
                                      e.dataTransfer.effectAllowed = 'copy';
                                    }}
                                    className="flex items-center justify-between gap-2 bg-ui-panel/80 border border-ui-border hover:border-ui-accent/60 rounded-lg px-2.5 py-1.5 group cursor-grab active:cursor-grabbing transition-all duration-150 shadow-xs"
                                    title={`${comp.description} — Drag to canvas or click + Add`}
                                  >
                                    <div className="flex flex-col min-w-0">
                                      <span className="truncate text-ui-text text-[11px] font-medium transition-colors">
                                        {comp.name}
                                      </span>
                                      <span className="text-[9px] font-mono tabular-nums text-ui-muted flex items-center gap-1">
                                        <span className="text-purple-400/90 font-semibold">
                                          AL · {comp.width}×{comp.height}
                                        </span>
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const centerX = -viewport.panX / viewport.zoom + 300;
                                        const centerY = -viewport.panY / viewport.zoom + 200;
                                        const node = comp.createNode(
                                          Math.round(centerX),
                                          Math.round(centerY)
                                        );
                                        addNode(node);
                                        setSelectedIds([node.id]);
                                      }}
                                      title="Add to canvas"
                                      className="text-[10px] bg-ui-bg hover:bg-ui-accent hover:text-white border border-ui-border hover:border-transparent px-2 py-0.5 rounded-md text-ui-muted transition-colors shrink-0 font-medium"
                                    >
                                      + Add
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="pt-2 flex flex-col gap-2">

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
          );
        })()}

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
                className="mt-1 w-full py-1.5 studio-btn-primary rounded-lg font-medium flex items-center justify-center gap-1.5 text-xs"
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

    </aside>
  );
};
