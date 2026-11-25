import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  RotateCcw,
  Maximize2,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import {
  FrameNode,
  SceneNode,
  TransitionType,
  TriggerType,
} from '../../core/document/types';
import { PrototypeNodeRenderer } from './PrototypeNodeRenderer';
import { PrototypeEngine, PrototypeState } from '../../core/prototype/PrototypeEngine';

// Window Play Icon matching Figma's [▷] Preview icon
export const WindowPlayIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" className={className} strokeWidth="1.3">
    <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
    <polygon points="6.5,5.5 11,8 6.5,10.5" fill="currentColor" stroke="none" />
  </svg>
);

export const FloatingPreview: React.FC = () => {
  const {
    document: doc,
    selectedIds,
    isPreviewOpen,
    closePreview,
    openPrototype,
  } = useDocumentStore();

  const [protoState, setProtoState] = useState<PrototypeState | null>(null);
  const [outgoingFrameId, setOutgoingFrameId] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionType, setTransitionType] = useState<TransitionType>('instant');
  const [transitionDuration, setTransitionDuration] = useState<number>(300);
  const [pos, setPos] = useState({
    x: typeof window !== 'undefined' ? Math.max(80, window.innerWidth - 540) : 600,
    y: 65,
  });
  const [size, setSize] = useState({ width: 480, height: 360 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  const allFrames = useMemo(() => PrototypeEngine.getAllFrames(doc), [doc]);

  // Recursively check if a container has a specific child id
  const hasChildRecursive = (nodes: SceneNode[], targetId: string): boolean => {
    for (const n of nodes) {
      if (n.id === targetId) return true;
      if (n.children && hasChildRecursive(n.children, targetId)) return true;
    }
    return false;
  };

  // Synchronously compute active frame
  const currentFrame = useMemo((): FrameNode | null => {
    if (protoState?.currentFrameId) {
      const match = allFrames.find((f) => f.id === protoState.currentFrameId || f.name === protoState.currentFrameId);
      if (match) return match;

      for (const f of allFrames) {
        if (f.children && hasChildRecursive(f.children, protoState.currentFrameId)) {
          return f;
        }
      }
    }

    if (selectedIds.length > 0) {
      const selectedId = selectedIds[0];
      const direct = allFrames.find((f) => f.id === selectedId || f.name === selectedId);
      if (direct) return direct;

      for (const f of allFrames) {
        if (f.children && hasChildRecursive(f.children, selectedId)) {
          return f;
        }
      }
    }

    const starting = PrototypeEngine.getStartingFrame(doc);
    if (starting) return starting;
    if (allFrames.length > 0) return allFrames[0];

    // Canvas fallback: synthetic frame wrapping all active page nodes
    if (activePage && activePage.nodes.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const n of activePage.nodes) {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + n.width);
        maxY = Math.max(maxY, n.y + n.height);
      }
      const padding = 40;
      const fWidth = Math.max(800, Math.round(maxX - minX + padding * 2));
      const fHeight = Math.max(600, Math.round(maxY - minY + padding * 2));
      return {
        id: 'virtual_preview_frame',
        name: `${activePage.name || 'Canvas'} Preview`,
        type: 'frame',
        x: Math.round(minX - padding),
        y: Math.round(minY - padding),
        width: fWidth,
        height: fHeight,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#1e1e1e',
        clipContent: true,
        children: activePage.nodes,
        fills: [{ id: 'f_virt', type: 'solid', color: '#1e1e1e', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
    }

    return null;
  }, [allFrames, selectedIds, doc, protoState?.currentFrameId, activePage]);

  // Whenever preview opens, initialize to currentFrame or starting frame; reset when closing
  useEffect(() => {
    if (isPreviewOpen) {
      if (!protoState) {
        const startFrame = currentFrame || PrototypeEngine.getStartingFrame(doc) || allFrames[0];
        if (startFrame) {
          setProtoState(PrototypeEngine.initPrototypeState(startFrame.id));
        }
      }
    } else {
      setProtoState(null);
    }
  }, [isPreviewOpen]);

  // Handle header dragging
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      setPos({
        x: Math.max(10, Math.min(window.innerWidth - size.width - 10, e.clientX - dragOffsetRef.current.x)),
        y: Math.max(40, Math.min(window.innerHeight - 80, e.clientY - dragOffsetRef.current.y)),
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, size.width]);

  // Keyboard shortcut: Escape or Shift+Space closes floating preview
  useEffect(() => {
    if (!isPreviewOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePreview();
      } else if (!e.ctrlKey && !e.metaKey && e.shiftKey && e.code === 'Space') {
        e.preventDefault();
        closePreview();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPreviewOpen, closePreview]);

  if (!isPreviewOpen) return null;

  const handleRestart = () => {
    if (currentFrame) {
      setProtoState(PrototypeEngine.initPrototypeState(currentFrame.id));
    }
  };

  const handleExpandToPresent = () => {
    closePreview();
    openPrototype();
  };

  const hoveredVariantInitialMapRef = useRef<Map<string, string>>(new Map());
  const pressedVariantInitialMapRef = useRef<Map<string, string>>(new Map());

  const findInteractionForNodeOrAncestors = (
    targetNode: SceneNode,
    trigger: TriggerType = 'click'
  ): { node: SceneNode; result: ReturnType<typeof PrototypeEngine.handleTrigger> } | null => {
    if (!protoState) return null;

    // 1. Direct interaction on targetNode
    const directResult = PrototypeEngine.handleTrigger(protoState, targetNode, trigger, doc);
    if (directResult) return { node: targetNode, result: directResult };

    if (currentFrame) {
      // Find ancestor hierarchy from root to targetNode
      const findAncestors = (list: SceneNode[], childId: string, path: SceneNode[] = []): SceneNode[] | null => {
        for (const item of list) {
          if (item.id === childId) return path;
          if (item.children) {
            const res = findAncestors(item.children, childId, [...path, item]);
            if (res) return res;
          }
        }
        return null;
      };

      const ancestors = findAncestors(currentFrame.children || [], targetNode.id) || [];

      // 2. Check ancestors from immediate parent up to root
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const parent = ancestors[i];
        const parentResult = PrototypeEngine.handleTrigger(protoState, parent, trigger, doc);
        if (parentResult) return { node: parent, result: parentResult };

        // 3. Check siblings within this parent that visually overlap with targetNode (e.g. button shape behind text)
        if (parent.children) {
          for (const sibling of parent.children) {
            if (sibling.id === targetNode.id) continue;
            const overlaps =
              targetNode.x < sibling.x + sibling.width &&
              targetNode.x + targetNode.width > sibling.x &&
              targetNode.y < sibling.y + sibling.height &&
              targetNode.y + targetNode.height > sibling.y;
            if (overlaps) {
              const sibResult = PrototypeEngine.handleTrigger(protoState, sibling, trigger, doc);
              if (sibResult) return { node: sibling, result: sibResult };
            }
          }
        }
      }

      // 4. Check if currentFrame itself has an interaction
      const frameResult = PrototypeEngine.handleTrigger(protoState, currentFrame, trigger, doc);
      if (frameResult) return { node: currentFrame, result: frameResult };
    }

    return null;
  };

  const handleNodeClick = (node: SceneNode, e: React.MouseEvent) => {
    if (!protoState) return;

    const match = findInteractionForNodeOrAncestors(node, 'click');
    if (!match || !match.result) {
      return;
    }

    e.stopPropagation();
    const result = match.result;

    if (result.variantChange) {
      const { swapInstanceVariant } = useDocumentStore.getState();
      swapInstanceVariant(result.variantChange.instanceId, result.variantChange.targetVariantId);
    }

    if (
      result.transition &&
      result.transition !== 'instant' &&
      result.nextState.currentFrameId !== protoState.currentFrameId
    ) {
      setOutgoingFrameId(protoState.currentFrameId);
      setTransitionType(result.transition);
      setTransitionDuration(result.duration || 300);
      setTransitioning(true);
      setProtoState(result.nextState);
      setTimeout(() => {
        setTransitioning(false);
        setOutgoingFrameId(null);
      }, result.duration || 300);
    } else {
      setProtoState(result.nextState);
    }
  };

  const handleNodeMouseEnter = (node: SceneNode, e: React.MouseEvent) => {
    if (!protoState) return;
    const match =
      findInteractionForNodeOrAncestors(node, 'hover') ||
      findInteractionForNodeOrAncestors(node, 'mouse-enter');
    if (!match || !match.result) return;
    e.stopPropagation();
    const result = match.result;

    if (result.variantChange) {
      const { swapInstanceVariant } = useDocumentStore.getState();
      const currentInst = PrototypeEngine.findNodeById(currentFrame?.children || [], result.variantChange.instanceId);
      if (currentInst && 'componentId' in currentInst && (currentInst as any).componentId) {
        hoveredVariantInitialMapRef.current.set(result.variantChange.instanceId, (currentInst as any).componentId);
      }
      swapInstanceVariant(result.variantChange.instanceId, result.variantChange.targetVariantId);
    }

    if (result.nextState && result.nextState.currentFrameId !== protoState.currentFrameId) {
      if (result.transition && result.transition !== 'instant') {
        setOutgoingFrameId(protoState.currentFrameId);
        setTransitionType(result.transition);
        setTransitionDuration(result.duration || 300);
        setTransitioning(true);
        setTimeout(() => {
          setTransitioning(false);
          setOutgoingFrameId(null);
        }, result.duration || 300);
      }
      setProtoState(result.nextState);
    } else if (result.nextState && result.nextState !== protoState) {
      setProtoState(result.nextState);
    }
  };

  const handleNodeMouseLeave = (node: SceneNode, e: React.MouseEvent) => {
    // If this node or its parent had a hover variant change, revert back to default variant
    const origVariantId =
      hoveredVariantInitialMapRef.current.get(node.id) ||
      (node.parentId ? hoveredVariantInitialMapRef.current.get(node.parentId) : undefined);
    if (origVariantId) {
      const targetId = hoveredVariantInitialMapRef.current.has(node.id) ? node.id : node.parentId!;
      const { swapInstanceVariant } = useDocumentStore.getState();
      swapInstanceVariant(targetId, origVariantId);
      hoveredVariantInitialMapRef.current.delete(targetId);
    }

    const match = findInteractionForNodeOrAncestors(node, 'mouse-leave');
    if (match && match.result) {
      e.stopPropagation();
      setProtoState(match.result.nextState);
    }
  };

  const handleNodeMouseDown = (node: SceneNode, e: React.MouseEvent) => {
    if (!protoState) return;
    const match = findInteractionForNodeOrAncestors(node, 'while-pressing');
    if (!match || !match.result) return;
    e.stopPropagation();
    const result = match.result;

    if (result.variantChange) {
      const { swapInstanceVariant } = useDocumentStore.getState();
      const currentInst = PrototypeEngine.findNodeById(currentFrame?.children || [], result.variantChange.instanceId);
      if (currentInst && 'componentId' in currentInst && (currentInst as any).componentId) {
        pressedVariantInitialMapRef.current.set(result.variantChange.instanceId, (currentInst as any).componentId);
      }
      swapInstanceVariant(result.variantChange.instanceId, result.variantChange.targetVariantId);
    }
  };

  const handleNodeMouseUp = (node: SceneNode, e: React.MouseEvent) => {
    const origVariantId = pressedVariantInitialMapRef.current.get(node.id);
    if (origVariantId) {
      const { swapInstanceVariant } = useDocumentStore.getState();
      swapInstanceVariant(node.id, origVariantId);
      pressedVariantInitialMapRef.current.delete(node.id);
    }
  };

  // Calculate zoom scale to fit preview viewport
  const viewportWidth = size.width;
  const viewportHeight = size.height - 36; // minus header
  const frameWidth = currentFrame ? currentFrame.width : 800;
  const frameHeight = currentFrame ? currentFrame.height : 600;
  const fitScale = Math.min(
    1,
    Math.min(viewportWidth / Math.max(1, frameWidth), viewportHeight / Math.max(1, frameHeight))
  );

  const renderNode = (
    node: SceneNode,
    parentPos: { x: number; y: number } = { x: currentFrame ? currentFrame.x : 0, y: currentFrame ? currentFrame.y : 0 }
  ): React.ReactNode => {
    if (!node.visible) return null;
    const hasClick = !!findInteractionForNodeOrAncestors(node, 'click');
    return (
      <PrototypeNodeRenderer
        key={node.id}
        node={node}
        parentPos={parentPos}
        onClick={(n, e) => handleNodeClick(n, e)}
        onMouseEnter={(n, e) => handleNodeMouseEnter(n, e)}
        onMouseLeave={(n, e) => handleNodeMouseLeave(n, e)}
        onMouseDown={(n, e) => handleNodeMouseDown(n, e)}
        onMouseUp={(n, e) => handleNodeMouseUp(n, e)}
        isInteractive={hasClick}
        showHints={false}
      />
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${size.width}px`,
        height: `${size.height}px`,
        zIndex: 45,
      }}
      className="bg-[#18181b] border border-white/20 rounded-xl shadow-2xl flex flex-col overflow-hidden select-none backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Draggable Header */}
      <div
        onMouseDown={(e) => {
          setIsDragging(true);
          dragOffsetRef.current = {
            x: e.clientX - pos.x,
            y: e.clientY - pos.y,
          };
        }}
        className="h-9 px-3 bg-[#222225] border-b border-white/10 flex items-center justify-between cursor-grab active:cursor-grabbing shrink-0"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200 truncate">
          <WindowPlayIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="truncate">
            {currentFrame ? `Preview · ${currentFrame.name}` : 'Preview'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 text-zinc-400">
          {/* Frame dropdown selector if multiple frames */}
          {allFrames.length > 1 && (
            <select
              value={currentFrame?.id || ''}
              onChange={(e) => {
                const target = allFrames.find((f) => f.id === e.target.value);
                if (target) {
                  setProtoState(PrototypeEngine.initPrototypeState(target.id));
                }
              }}
              className="bg-zinc-800 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-zinc-300 outline-none max-w-[100px] truncate"
              title="Switch starting frame"
            >
              {allFrames.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}

          {/* Restart Button */}
          <button
            onClick={handleRestart}
            className="p-1 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Restart Prototype (R)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Expand to Full Present */}
          <button
            onClick={handleExpandToPresent}
            className="p-1 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Expand to Full Present (Ctrl+Alt+Enter)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {/* Close Button */}
          <button
            onClick={closePreview}
            className="p-1 hover:text-red-400 hover:bg-white/10 rounded transition-colors"
            title="Close Preview (Esc / Shift+Space)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Frame Viewport */}
      <div className="flex-1 bg-[#121214] overflow-hidden flex items-center justify-center relative">
        <style>{`
          @keyframes previewSlideInRight {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
        `}</style>
        {!currentFrame ? (
          <div className="text-center p-4 text-xs text-zinc-500">
            No frames available to preview.<br />Press <kbd className="px-1 bg-zinc-800 rounded">F</kbd> to draw a frame.
          </div>
        ) : (
          <div
            style={{
              width: `${currentFrame.width}px`,
              height: `${currentFrame.height}px`,
              transform: `scale(${fitScale})`,
              transformOrigin: 'center center',
            }}
            className="relative shadow-xl overflow-hidden shrink-0 select-none"
          >
            {/* Outgoing Frame during Animated Transition */}
            {outgoingFrameId && transitioning && (() => {
              const outFrame = allFrames.find((f) => f.id === outgoingFrameId);
              if (!outFrame) return null;
              return (
                <div
                  key={`preview_out_${outFrame.id}`}
                  style={{
                    width: `${outFrame.width}px`,
                    height: `${outFrame.height}px`,
                    backgroundColor: outFrame.fills?.find((f) => f.visible !== false)?.color || outFrame.backgroundColor || '#ffffff',
                    position: 'absolute',
                    inset: 0,
                    zIndex: transitionType === 'slide-out' ? 2 : 1,
                    overflow: outFrame.clipContent ? 'hidden' : 'visible',
                    transition: `opacity ${transitionDuration}ms ease-in-out, transform ${transitionDuration}ms ease-in-out`,
                    opacity: transitionType === 'dissolve' ? 0 : 1,
                    transform: transitionType === 'push' ? 'translateX(-100%)' : undefined,
                  }}
                >
                  {outFrame.children &&
                    outFrame.children.map((child) =>
                      renderNode(child, { x: outFrame.x, y: outFrame.y })
                    )}
                </div>
              );
            })()}

            {/* Current (Incoming) Frame */}
            <div
              key={`preview_cur_${currentFrame.id}`}
              onClick={(e) => handleNodeClick(currentFrame, e)}
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: currentFrame.fills?.find((f) => f.visible !== false)?.color || currentFrame.backgroundColor || '#ffffff',
                position: 'relative',
                zIndex: transitionType === 'slide-out' ? 1 : 2,
                overflow: currentFrame.clipContent ? 'hidden' : 'visible',
                cursor: currentFrame.interactions && currentFrame.interactions.length > 0 ? 'pointer' : 'default',
                transition: `opacity ${transitionDuration}ms ease-in-out, transform ${transitionDuration}ms cubic-bezier(0.16, 1, 0.3, 1)`,
                animation:
                  transitioning && (transitionType === 'slide-in' || transitionType === 'push')
                    ? `previewSlideInRight ${transitionDuration}ms cubic-bezier(0.16, 1, 0.3, 1)`
                    : undefined,
              }}
            >
              {currentFrame.children &&
                currentFrame.children.map((child) =>
                  renderNode(child, {
                    x: currentFrame.x,
                    y: currentFrame.y,
                  })
                )}
            </div>

            {/* Overlays */}
            {protoState?.activeOverlays.map(({ frameId, interaction }) => {
              const overlayFrame = allFrames.find((f) => f.id === frameId);
              if (!overlayFrame) return null;

              return (
                <div
                  key={frameId}
                  onClick={(e) => {
                    if (interaction.closeOnClickOutside) {
                      e.stopPropagation();
                      setProtoState({
                        ...protoState,
                        activeOverlays: protoState.activeOverlays.filter((o) => o.frameId !== frameId),
                      });
                    }
                  }}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center z-40"
                >
                  <div
                    style={{
                      width: `${overlayFrame.width}px`,
                      height: `${overlayFrame.height}px`,
                      backgroundColor: overlayFrame.backgroundColor || '#ffffff',
                      position: 'relative',
                      overflow: overlayFrame.clipContent ? 'hidden' : 'visible',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                      borderRadius: '8px',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {overlayFrame.children &&
                      overlayFrame.children.map((child) =>
                        renderNode(child, { x: overlayFrame.x, y: overlayFrame.y })
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
