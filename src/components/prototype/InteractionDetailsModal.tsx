import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  MousePointer,
  Hand,
  Eye,
  Sliders,
  ExternalLink,
  Layers,
  Component,
  Square,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import {
  TriggerType,
  ActionType,
  TransitionType,
  TransitionEasing,
  PrototypeInteraction,
  SceneNode,
  FrameNode,
  ComponentSetNode,
} from '../../core/document/types';
import { PrototypeEngine } from '../../core/prototype/PrototypeEngine';

export interface InteractionDetailsModalProps {
  sourceNodeId: string;
  interactionId: string;
  screenX: number;
  screenY: number;
  onClose: () => void;
}

export const InteractionDetailsModal: React.FC<InteractionDetailsModalProps> = ({
  sourceNodeId,
  interactionId,
  screenX,
  screenY,
  onClose,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  const {
    document: doc,
    updateInteraction,
    removeInteraction,
    addInteraction,
  } = useDocumentStore();

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  const sourceNode = PrototypeEngine.findNodeById(activePage.nodes, sourceNodeId);
  const interaction = (sourceNode?.interactions || []).find((i) => i.id === interactionId);

  // All candidate frames and layers on active page
  const allFrames = PrototypeEngine.getAllFrames(doc);
  const allNodes: SceneNode[] = [];
  const gatherNodes = (list: SceneNode[]) => {
    for (const n of list) {
      allNodes.push(n);
      if (n.children) gatherNodes(n.children);
    }
  };
  gatherNodes(activePage.nodes);

  // Find parent ComponentSet if sourceNode is a variant component
  const findParentComponentSet = (nodes: SceneNode[], targetId: string): ComponentSetNode | null => {
    for (const n of nodes) {
      if (n.type === 'component-set' && n.children?.some((c) => c.id === targetId)) {
        return n as ComponentSetNode;
      }
      if (n.children) {
        const found = findParentComponentSet(n.children, targetId);
        if (found) return found;
      }
    }
    return null;
  };
  const parentComponentSet = findParentComponentSet(activePage.nodes, sourceNodeId);
  const propertyName = parentComponentSet?.properties?.[0]?.name || 'Property 1';
  const siblingVariants = (parentComponentSet?.children || [])
    .filter((c) => c.type === 'component')
    .map((c) => ({
      id: c.id,
      name: c.name,
      label: c.name.replace(/^Property\s*\d+=/i, '') || c.name,
    }));

  const [isStateOpen, setIsStateOpen] = useState(false);

  // Close on outside click or Escape
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [onClose]);

  if (!sourceNode || !interaction) return null;

  // Clamped position so modal stays comfortably in viewport
  const modalWidth = 300;
  const modalHeight = 380;
  const adjustedX = Math.max(16, Math.min(window.innerWidth - modalWidth - 16, screenX - modalWidth / 2));
  const adjustedY = Math.max(50, Math.min(window.innerHeight - modalHeight - 16, screenY + 12));

  const handleUpdate = (updates: Partial<PrototypeInteraction>) => {
    updateInteraction(sourceNodeId, interactionId, updates);
  };

  const handleAddAnother = () => {
    const newInter: PrototypeInteraction = {
      id: `inter_${Date.now()}`,
      trigger: 'hover',
      action: 'navigate',
      targetFrameId: allFrames[0]?.id,
      transition: 'dissolve',
      duration: 300,
      easing: 'ease-out',
    };
    addInteraction(sourceNodeId, newInter);
  };

  const handleDelete = () => {
    removeInteraction(sourceNodeId, interactionId);
    onClose();
  };

  return (
    <div
      ref={modalRef}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        left: `${adjustedX}px`,
        top: `${adjustedY}px`,
        zIndex: 60,
      }}
      className="w-[300px] bg-[#1e1e22] text-zinc-100 border border-white/15 rounded-2xl shadow-2xl p-3 flex flex-col gap-3 select-none backdrop-blur-md animate-in fade-in zoom-in-95 duration-100 font-sans text-xs"
    >
      {/* Notch indicator pointing to connection */}
      <div
        style={{ left: Math.max(20, Math.min(modalWidth - 20, screenX - adjustedX)) }}
        className="absolute -top-1.5 w-3 h-3 bg-[#1e1e22] border-l border-t border-white/15 rotate-45"
      />

      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/10 shrink-0">
        <span className="font-semibold text-zinc-100 text-[13px]">Interaction</span>
        <div className="flex items-center gap-1 text-zinc-400">
          <button
            onClick={handleAddAnother}
            className="p-1 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Add another interaction (+)"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-1 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Close (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Trigger Row */}
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-medium text-zinc-400">Trigger</span>
        <div className="flex items-center bg-zinc-800/80 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0c8ce9]">
          <select
            value={interaction.trigger}
            onChange={(e) => handleUpdate({ trigger: e.target.value as TriggerType })}
            className="w-full bg-transparent text-zinc-100 outline-none cursor-pointer"
          >
            <option value="hover" className="bg-zinc-800">👤 While hovering</option>
            <option value="click" className="bg-zinc-800">👆 On click</option>
            <option value="while-pressing" className="bg-zinc-800">🖱 While pressing</option>
            <option value="key-press" className="bg-zinc-800">⌨️ Key / gamepad</option>
            <option value="mouse-enter" className="bg-zinc-800">➡️ Mouse enter</option>
            <option value="mouse-leave" className="bg-zinc-800">⬅️ Mouse leave</option>
            <option value="drag" className="bg-zinc-800">🖐 On drag</option>
            <option value="after-delay" className="bg-zinc-800">⏱ After delay</option>
          </select>
        </div>
      </div>

      {/* Action Row */}
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-medium text-zinc-400">Action</span>
        <div className="flex items-center bg-zinc-800/80 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0c8ce9]">
          <select
            value={interaction.action}
            onChange={(e) => {
              const newAction = e.target.value as ActionType;
              if (newAction === 'change-to' && siblingVariants.length > 0) {
                const otherVariant = siblingVariants.find((v) => v.id !== sourceNodeId) || siblingVariants[0];
                handleUpdate({
                  action: newAction,
                  targetNodeId: otherVariant?.id,
                  targetVariantId: otherVariant?.id,
                  transition: 'instant',
                });
              } else {
                handleUpdate({ action: newAction });
              }
            }}
            className="w-full bg-transparent text-zinc-100 outline-none cursor-pointer"
          >
            <option value="change-to" className="bg-zinc-800">🔄 Change to</option>
            <option value="navigate" className="bg-zinc-800">➡️ Navigate to</option>
            <option value="open-overlay" className="bg-zinc-800">📑 Open overlay</option>
            <option value="swap-overlay" className="bg-zinc-800">🔄 Swap overlay</option>
            <option value="close-overlay" className="bg-zinc-800">✕ Close overlay</option>
            <option value="back" className="bg-zinc-800">↩ Back</option>
            <option value="scroll-to" className="bg-zinc-800">📜 Scroll to</option>
            <option value="open-link" className="bg-zinc-800">🔗 Open link</option>
          </select>
        </div>
      </div>

      {/* Destination / Variant Property Row */}
      {interaction.action === 'change-to' ? (
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-zinc-400">{propertyName}</span>
          <div className="flex items-center bg-zinc-800/80 border border-purple-500/50 rounded-lg px-2.5 py-1.5 focus-within:border-purple-400">
            <select
              value={interaction.targetVariantId || interaction.targetNodeId || ''}
              onChange={(e) => {
                const varId = e.target.value;
                handleUpdate({ targetVariantId: varId, targetNodeId: varId });
              }}
              className="w-full bg-transparent text-zinc-100 outline-none cursor-pointer text-xs"
            >
              {siblingVariants.length > 0 ? (
                siblingVariants.map((v) => (
                  <option key={v.id} value={v.id} className="bg-zinc-800 text-zinc-100">
                    {v.label}
                  </option>
                ))
              ) : (
                allNodes
                  .filter((n) => n.type === 'component' && n.id !== sourceNodeId)
                  .map((n) => (
                    <option key={n.id} value={n.id} className="bg-zinc-800 text-zinc-100">
                      {n.name}
                    </option>
                  ))
              )}
            </select>
          </div>
        </div>
      ) : interaction.action !== 'close-overlay' && interaction.action !== 'back' ? (
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-zinc-400">Destination</span>
          {interaction.action === 'open-link' ? (
            <input
              type="text"
              placeholder="https://..."
              value={interaction.url || ''}
              onChange={(e) => handleUpdate({ url: e.target.value })}
              className="w-full bg-zinc-800/80 border border-white/10 rounded-lg px-2.5 py-1.5 text-zinc-100 outline-none focus:border-[#0c8ce9]"
            />
          ) : (
            <div className="flex items-center bg-zinc-800/80 border border-white/10 rounded-lg px-2.5 py-1.5 focus-within:border-[#0c8ce9]">
              <select
                value={interaction.targetNodeId || interaction.targetFrameId || ''}
                onChange={(e) => {
                  const targetId = e.target.value;
                  const targetNode = allNodes.find((n) => n.id === targetId);
                  handleUpdate({
                    targetNodeId: targetId,
                    targetFrameId: targetNode?.type === 'frame' ? targetId : targetNode?.parentId || undefined,
                  });
                }}
                className="w-full bg-transparent text-zinc-100 outline-none cursor-pointer truncate"
              >
                <option value="" disabled className="bg-zinc-800">Select target...</option>
                {/* Frames */}
                <optgroup label="Frames & Screens" className="bg-zinc-900 font-semibold text-zinc-400">
                  {allFrames.map((f) => (
                    <option key={f.id} value={f.id} className="bg-zinc-800 text-zinc-100 font-normal">
                      # {f.name}
                    </option>
                  ))}
                </optgroup>
                {/* Other layers / elements */}
                <optgroup label="Layers & Elements" className="bg-zinc-900 font-semibold text-zinc-400">
                  {allNodes
                    .filter((n) => n.type !== 'frame' && n.id !== sourceNodeId)
                    .slice(0, 30)
                    .map((n) => (
                      <option key={n.id} value={n.id} className="bg-zinc-800 text-zinc-100 font-normal">
                        {n.name || n.type}
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>
          )}
        </div>
      ) : null}

      {/* Animation & Transition Row */}
      <div className="flex flex-col gap-1.5 pt-1 border-t border-white/10">
        <span className="text-[11px] font-medium text-zinc-400">Animation</span>

        <div className="grid grid-cols-2 gap-2">
          {/* Transition Style */}
          <div className="flex items-center bg-zinc-800/80 border border-white/10 rounded-lg px-2 py-1 focus-within:border-[#0c8ce9]">
            <select
              value={interaction.transition}
              onChange={(e) => handleUpdate({ transition: e.target.value as TransitionType })}
              className="w-full bg-transparent text-zinc-100 text-xs outline-none cursor-pointer"
            >
              <option value="instant" className="bg-zinc-800">Instant</option>
              <option value="dissolve" className="bg-zinc-800">Dissolve</option>
              <option value="smart-animate" className="bg-zinc-800">Smart animate</option>
              <option value="slide-in" className="bg-zinc-800">Slide in</option>
              <option value="slide-out" className="bg-zinc-800">Slide out</option>
              <option value="push" className="bg-zinc-800">Push</option>
            </select>
          </div>

          {/* Duration in ms */}
          <div className="flex items-center bg-zinc-800/80 border border-white/10 rounded-lg px-2 py-1 focus-within:border-[#0c8ce9]">
            <input
              type="number"
              min="0"
              max="5000"
              step="50"
              value={interaction.duration || 300}
              onChange={(e) => handleUpdate({ duration: Math.max(0, Number(e.target.value)) })}
              className="w-full bg-transparent text-right text-zinc-100 font-mono text-xs outline-none"
            />
            <span className="text-zinc-400 text-xs ml-1">ms</span>
          </div>
        </div>

        {/* Direction buttons if slide or push */}
        {['slide-in', 'slide-out', 'push'].includes(interaction.transition) && (
          <div className="flex items-center justify-between bg-zinc-800/40 p-1 rounded-lg border border-white/5">
            <span className="text-[10px] text-zinc-400 pl-1">Direction</span>
            <div className="flex items-center gap-1 text-zinc-400">
              {(
                [
                  { dir: 'right', icon: ArrowRight },
                  { dir: 'left', icon: ArrowLeft },
                  { dir: 'up', icon: ArrowUp },
                  { dir: 'down', icon: ArrowDown },
                ] as const
              ).map(({ dir, icon: Icon }) => (
                <button
                  key={dir}
                  onClick={() => handleUpdate({ direction: dir })}
                  className={`p-1 rounded ${
                    (interaction.direction || 'right') === dir
                      ? 'bg-[#0c8ce9] text-white shadow-xs'
                      : 'hover:bg-white/10 hover:text-white'
                  }`}
                  title={`Slide from ${dir}`}
                >
                  <Icon className="w-3 h-3" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Easing Picker */}
        <div className="flex items-center bg-zinc-800/80 border border-white/10 rounded-lg px-2.5 py-1 focus-within:border-[#0c8ce9]">
          <select
            value={interaction.easing}
            onChange={(e) => handleUpdate({ easing: e.target.value as TransitionEasing })}
            className="w-full bg-transparent text-zinc-200 text-xs outline-none cursor-pointer"
          >
            <option value="ease-out" className="bg-zinc-800">Ease out</option>
            <option value="ease-in" className="bg-zinc-800">Ease in</option>
            <option value="ease-in-out" className="bg-zinc-800">Ease in and out</option>
            <option value="linear" className="bg-zinc-800">Linear</option>
            <option value="bouncy" className="bg-zinc-800">Bouncy</option>
          </select>
        </div>
      </div>

      {/* State / Component Set Management Section (matching Figma reference) */}
      <div className="pt-1 border-t border-white/10">
        <button
          onClick={() => setIsStateOpen(!isStateOpen)}
          className="flex items-center justify-between w-full py-1 text-[11px] font-medium text-zinc-400 hover:text-white transition-colors"
        >
          <div className="flex items-center gap-1.5">
            {isStateOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            <span>State</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">
            {interaction.action === 'change-to' ? 'Interactive Component' : 'Screen Flow'}
          </span>
        </button>

        {isStateOpen && (
          <div className="pt-2 pb-1 space-y-2 text-xs text-zinc-300 animate-in fade-in">
            <div className="flex items-center justify-between bg-zinc-800/40 px-2 py-1.5 rounded-lg border border-white/5">
              <span className="text-[11px] text-zinc-400">Trigger Type</span>
              <span className="font-mono text-[10px] text-purple-400 font-semibold uppercase">{interaction.trigger}</span>
            </div>
            <div className="flex items-center justify-between bg-zinc-800/40 px-2 py-1.5 rounded-lg border border-white/5">
              <span className="text-[11px] text-zinc-400">Source</span>
              <span className="text-[11px] text-zinc-200 truncate max-w-[150px]">{sourceNode.name}</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer / Delete Interaction */}
      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
        <span className="text-[10px] text-zinc-500 font-mono">
          ID: {interaction.id.slice(-6)}
        </span>
        <button
          onClick={handleDelete}
          className="flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 hover:bg-red-950/30 px-2 py-1 rounded transition-colors"
          title="Delete this interaction"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
};
