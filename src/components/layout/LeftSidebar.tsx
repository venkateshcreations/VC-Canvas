import React, { useState } from 'react';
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
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode } from '../../core/document/types';

export const LeftSidebar: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'layers' | 'assets' | 'mcp'>('layers');
  const {
    document: doc,
    selectedIds,
    setSelectedIds,
    hoveredId,
    setHoveredId,
    updateNode,
  } = useDocumentStore();

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'frame':
        return <Layout className="w-3.5 h-3.5 text-ui-accent" />;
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

  const renderNodeItem = (node: SceneNode, depth: number = 0) => {
    const isSelected = selectedIds.includes(node.id);
    const isHovered = hoveredId === node.id;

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
          onMouseEnter={() => setHoveredId(node.id)}
          onMouseLeave={() => setHoveredId(null)}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          className={`h-7 flex items-center justify-between pr-2 text-xs cursor-pointer select-none rounded-sm transition-colors group ${
            isSelected
              ? 'bg-ui-accent text-white font-medium'
              : isHovered
              ? 'bg-ui-hover text-ui-text'
              : 'text-ui-text'
          }`}
        >
          <div className="flex items-center gap-1.5 truncate">
            {getNodeIcon(node.type)}
            <span className="truncate">{node.name}</span>
          </div>

          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {/* Visibility Toggle */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateNode(node.id, { visible: !node.visible });
              }}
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

        {/* Recursive children for frames / groups */}
        {node.children && node.children.length > 0 && (
          <div className="flex flex-col">
            {node.children.map((child) => renderNodeItem(child, depth + 1))}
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
              <div className="text-[11px] font-semibold text-ui-muted px-2 py-1">
                LAYERS ({activePage.nodes.length})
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
          <div className="py-4 text-center text-ui-muted text-xs">
            <Component className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="font-medium text-ui-text">Design Assets</p>
            <p className="mt-1">Components and color styles will appear here.</p>
          </div>
        )}

        {activeTab === 'mcp' && (
          <div className="flex flex-col gap-3">
            <div className="p-2.5 rounded bg-ui-bg border border-ui-border">
              <div className="flex items-center gap-2 font-semibold text-ui-accent">
                <Cpu className="w-4 h-4" />
                <span>MCP Command Center</span>
              </div>
              <p className="mt-1 text-[11px] text-ui-muted">
                Zero artificial call quotas. Add local STDIO or remote HTTP MCP servers.
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-ui-muted">Status:</span>
                <span className="text-emerald-400 font-medium">Ready</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
