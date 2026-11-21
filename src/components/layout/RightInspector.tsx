import React from 'react';
import {
  Sliders,
  Type,
  Palette,
  Eye,
  CornerDownRight,
  Maximize,
  RotateCw,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { SceneNode, RectangleNode, TextNode } from '../../core/document/types';

export const RightInspector: React.FC = () => {
  const {
    document: doc,
    selectedIds,
    updateNode,
  } = useDocumentStore();

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  // Find all selected nodes in flat search (root + children)
  const findNode = (nodes: SceneNode[], id: string): SceneNode | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const found = findNode(n.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const selectedNode = selectedIds.length === 1 ? findNode(activePage.nodes, selectedIds[0]) : null;

  if (!selectedNode) {
    return (
      <aside className="w-64 bg-ui-panel border-l border-ui-border flex flex-col select-none text-xs text-ui-text z-30 p-3">
        <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">PAGE PROPERTIES</div>
        <div className="p-2.5 rounded bg-ui-bg border border-ui-border flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-ui-muted">Background</span>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded border border-ui-border bg-[#1e1e1e]" />
              <span className="font-mono text-[11px]">#1E1E1E</span>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-ui-muted text-xs">
          Select an object on the canvas to inspect and edit its properties.
        </div>
      </aside>
    );
  }

  const isRect = selectedNode.type === 'rectangle';
  const isText = selectedNode.type === 'text';
  const currentFill = selectedNode.fills?.[0]?.color || '#ffffff';

  return (
    <aside className="w-64 bg-ui-panel border-l border-ui-border flex flex-col select-none text-xs text-ui-text z-30 overflow-y-auto">
      {/* Header */}
      <div className="p-3 border-b border-ui-border font-semibold flex items-center justify-between">
        <span className="truncate">{selectedNode.name}</span>
        <span className="text-[10px] text-ui-accent uppercase font-mono px-1.5 py-0.5 rounded bg-ui-hover">
          {selectedNode.type}
        </span>
      </div>

      <div className="p-3 flex flex-col gap-4">
        {/* Transform / Geometry */}
        <div>
          <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">LAYOUT & POSITION</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">X</span>
              <input
                type="number"
                value={Math.round(selectedNode.x)}
                onChange={(e) => updateNode(selectedNode.id, { x: Number(e.target.value) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">Y</span>
              <input
                type="number"
                value={Math.round(selectedNode.y)}
                onChange={(e) => updateNode(selectedNode.id, { y: Number(e.target.value) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">W</span>
              <input
                type="number"
                value={Math.round(selectedNode.width)}
                onChange={(e) => updateNode(selectedNode.id, { width: Math.max(1, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
              <span className="text-ui-muted w-4 font-mono text-[10px]">H</span>
              <input
                type="number"
                value={Math.round(selectedNode.height)}
                onChange={(e) => updateNode(selectedNode.id, { height: Math.max(1, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
          </div>

          {/* Corner radius for rectangles */}
          {isRect && (
            <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1 mt-2">
              <span className="text-ui-muted text-[11px] w-20">Radius</span>
              <input
                type="number"
                value={Number((selectedNode as RectangleNode).cornerRadius || 0)}
                onChange={(e) => updateNode(selectedNode.id, { cornerRadius: Math.max(0, Number(e.target.value)) })}
                className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
              />
            </div>
          )}
        </div>

        {/* Typography properties */}
        {isText && (
          <div>
            <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">TYPOGRAPHY</div>
            <div className="flex flex-col gap-2">
              <textarea
                value={(selectedNode as TextNode).text}
                onChange={(e) => updateNode(selectedNode.id, { text: e.target.value })}
                rows={2}
                className="w-full bg-ui-bg border border-ui-border rounded p-1.5 text-xs text-ui-text outline-none resize-none"
              />
              <div className="flex items-center bg-ui-bg border border-ui-border rounded px-2 py-1">
                <span className="text-ui-muted text-[11px] w-20">Size</span>
                <input
                  type="number"
                  value={(selectedNode as TextNode).fontSize || 16}
                  onChange={(e) => updateNode(selectedNode.id, { fontSize: Math.max(8, Number(e.target.value)) })}
                  className="w-full bg-transparent text-right outline-none font-mono text-ui-text"
                />
              </div>
            </div>
          </div>
        )}

        {/* Fill Properties */}
        <div>
          <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">FILL</div>
          <div className="flex items-center justify-between bg-ui-bg border border-ui-border rounded p-2">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={currentFill.startsWith('#') ? currentFill : '#3b82f6'}
                onChange={(e) => {
                  const newFills = [{ id: 'f_1', type: 'solid' as const, color: e.target.value, opacity: 1, visible: true }];
                  updateNode(selectedNode.id, { fills: newFills });
                }}
                className="w-5 h-5 rounded border-0 cursor-pointer p-0 bg-transparent"
              />
              <span className="font-mono text-xs uppercase">{currentFill}</span>
            </div>
            <span className="text-ui-muted text-[11px] font-mono">100%</span>
          </div>
        </div>

        {/* Opacity */}
        <div>
          <div className="text-[11px] font-semibold text-ui-muted tracking-wider mb-2">LAYER OPACITY</div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selectedNode.opacity ?? 1}
              onChange={(e) => updateNode(selectedNode.id, { opacity: Number(e.target.value) })}
              className="flex-1 accent-ui-accent"
            />
            <span className="w-10 text-right font-mono text-[11px] text-ui-text">
              {Math.round((selectedNode.opacity ?? 1) * 100)}%
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
