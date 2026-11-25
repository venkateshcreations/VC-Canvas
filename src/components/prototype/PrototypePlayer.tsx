import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  RotateCcw,
  ArrowLeft,
  Lightbulb,
  Maximize2,
  Minimize2,
  Plus,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import {
  FrameNode,
  SceneNode,
  TransitionType,
  TriggerType,
} from '../../core/document/types';
import { PrototypeEngine, PrototypeState } from '../../core/prototype/PrototypeEngine';
import { PrototypeNodeRenderer } from './PrototypeNodeRenderer';

interface PrototypePlayerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrototypePlayer: React.FC<PrototypePlayerProps> = ({ isOpen, onClose }) => {
  const { document: doc, selectedIds, addNode } = useDocumentStore();

  const [protoState, setProtoState] = useState<PrototypeState | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [hintFlash, setHintFlash] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionType, setTransitionType] = useState<TransitionType>('instant');
  const [transitionDuration, setTransitionDuration] = useState<number>(300);
  const [outgoingFrameId, setOutgoingFrameId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scaleMode, setScaleMode] = useState<'fit' | '100%'>('fit');
  const [containerSize, setContainerSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? Math.max(400, window.innerHeight - 48) : 800,
  }));
  const playAreaRef = useRef<HTMLDivElement>(null);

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

  // Synchronously compute active frame with zero blank screen flicker
  const currentFrame = useMemo((): FrameNode | null => {
    // 1. If protoState points to a valid frame, use it
    if (protoState?.currentFrameId) {
      const match = allFrames.find((f) => f.id === protoState.currentFrameId || f.name === protoState.currentFrameId);
      if (match) return match;

      for (const f of allFrames) {
        if (f.children && hasChildRecursive(f.children, protoState.currentFrameId)) {
          return f;
        }
      }
    }

    // 2. If node is selected, prioritize selected frame or its containing frame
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

    // 3. Fallback to starting frame or first frame
    const starting = PrototypeEngine.getStartingFrame(doc);
    if (starting) return starting;
    if (allFrames.length > 0) return allFrames[0];

    // 4. Fallback when user designed directly on canvas without an explicit frame:
    // Synthesize a virtual frame wrapping all active page nodes so preview ALWAYS works!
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
      const fWidth = Math.max(1200, Math.round(maxX - minX + padding * 2));
      const fHeight = Math.max(800, Math.round(maxY - minY + padding * 2));
      const virtualFrame: FrameNode = {
        id: 'virtual_canvas_frame',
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
        backgroundColor: '#ffffff',
        clipContent: false,
        isArtboard: true,
        children: activePage.nodes,
        fills: [{ id: 'vf_fill', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
      return virtualFrame;
    }

    return null;
  }, [allFrames, protoState?.currentFrameId, selectedIds, doc, activePage]);

  // Synchronize protoState whenever player opens or closes
  useEffect(() => {
    if (isOpen) {
      if (!protoState) {
        const start = currentFrame || PrototypeEngine.getStartingFrame(doc) || allFrames[0];
        if (start) {
          setProtoState(PrototypeEngine.initPrototypeState(start.id));
        }
      }
    } else {
      setProtoState(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const updateSize = () => {
      if (playAreaRef.current) {
        setContainerSize({
          width: playAreaRef.current.clientWidth,
          height: playAreaRef.current.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [isOpen]);

  // Handle escape key to close player
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key.toLowerCase() === 'r') handleRestart();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentFrame]);

  if (!isOpen) {
    return null;
  }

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

  const handleNodeClick = (e: React.MouseEvent, node: SceneNode) => {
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

  const handleNodeMouseEnter = (e: React.MouseEvent, node: SceneNode) => {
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

  const handleNodeMouseLeave = (e: React.MouseEvent, node: SceneNode) => {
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

  const handleNodeMouseDown = (e: React.MouseEvent, node: SceneNode) => {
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

  const handleNodeMouseUp = (e: React.MouseEvent, node: SceneNode) => {
    const origVariantId = pressedVariantInitialMapRef.current.get(node.id);
    if (origVariantId) {
      const { swapInstanceVariant } = useDocumentStore.getState();
      swapInstanceVariant(node.id, origVariantId);
      pressedVariantInitialMapRef.current.delete(node.id);
    }
  };

  const handleFrameClick = (e: React.MouseEvent) => {
    if (currentFrame) {
      const match = findInteractionForNodeOrAncestors(currentFrame);
      if (match && match.result) {
        handleNodeClick(e, currentFrame);
        return;
      }
    }
    setHintFlash(true);
    setTimeout(() => setHintFlash(false), 800);
  };

  const handleRestart = () => {
    if (currentFrame) {
      setProtoState(PrototypeEngine.initPrototypeState(currentFrame.id));
    }
  };

  const handleSwitchFrame = (frameId: string) => {
    setProtoState(PrototypeEngine.initPrototypeState(frameId));
  };

  const handleBack = () => {
    if (protoState && protoState.history.length > 1) {
      const prevFrameId = protoState.history[protoState.history.length - 2];
      setProtoState({
        ...protoState,
        currentFrameId: prevFrameId,
        history: protoState.history.slice(0, -1),
        activeOverlays: [],
      });
    }
  };

  const handleCreateInitialFrame = () => {
    const newFrameId = `frame_${Date.now()}`;
    const initialFrame: FrameNode = {
      id: newFrameId,
      name: 'Desktop 1440',
      type: 'frame',
      x: 100,
      y: 100,
      width: 1440,
      height: 900,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      isArtboard: true,
      children: [],
      fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
    addNode(initialFrame);
    setProtoState(PrototypeEngine.initPrototypeState(newFrameId));
  };

  // Calculate zoom scale to fit the viewport perfectly
  const frameWidth = currentFrame ? currentFrame.width : 1440;
  const frameHeight = currentFrame ? currentFrame.height : 900;
  const fitScale = Math.min(
    1,
    Math.min(
      (containerSize.width - 64) / Math.max(1, frameWidth),
      (containerSize.height - 64) / Math.max(1, frameHeight)
    )
  );
  const currentScale = scaleMode === 'fit' ? Math.max(0.1, fitScale) : 1;

  const renderPlayerNode = (
    node: SceneNode,
    parentPos: { x: number; y: number } = { x: currentFrame ? currentFrame.x : 0, y: currentFrame ? currentFrame.y : 0 }
  ): React.ReactNode => {
    if (!node.visible) return null;
    const interactionMatch = findInteractionForNodeOrAncestors(node);
    const isInteractive = !!interactionMatch;
    return (
      <PrototypeNodeRenderer
        key={node.id}
        node={node}
        parentPos={parentPos}
        onClick={(n, e) => handleNodeClick(e, n)}
        onMouseEnter={(n, e) => handleNodeMouseEnter(e, n)}
        onMouseLeave={(n, e) => handleNodeMouseLeave(e, n)}
        onMouseDown={(n, e) => handleNodeMouseDown(e, n)}
        onMouseUp={(n, e) => handleNodeMouseUp(e, n)}
        isInteractive={isInteractive}
        showHints={showHints || hintFlash}
      />
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#09090b] flex flex-col select-none ${
        isFullscreen ? 'w-screen h-screen' : ''
      }`}
    >
      {/* Player Top Navigation Bar (Figma Presentation Header) */}
      <div className="h-12 bg-[#18181b] border-b border-[#27272a] px-4 flex items-center justify-between text-xs text-white z-50 shrink-0">
        <div className="flex items-center gap-3">
          {/* Back button */}
          <button
            onClick={handleBack}
            disabled={!protoState || protoState.history.length <= 1}
            title="Go Back"
            className="p-1.5 rounded hover:bg-[#27272a] text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Frame Switcher Dropdown */}
          {allFrames.length > 0 ? (
            <div className="relative flex items-center gap-1.5 bg-[#27272a] border border-white/10 rounded-lg px-2.5 py-1">
              <span className="text-zinc-400 text-[11px] font-medium">Frame:</span>
              <select
                value={currentFrame ? currentFrame.id : allFrames[0].id}
                onChange={(e) => handleSwitchFrame(e.target.value)}
                className="bg-transparent text-white font-semibold outline-none cursor-pointer pr-1 text-xs"
              >
                {allFrames.map((f) => (
                  <option key={f.id} value={f.id} className="bg-[#18181b] text-white">
                    {f.name} ({f.width}×{f.height})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="text-zinc-300 font-medium text-xs">
              {currentFrame ? currentFrame.name : 'Canvas Preview'}
            </span>
          )}

          <span className="text-zinc-500 text-[11px]">
            {allFrames.length} {allFrames.length === 1 ? 'frame' : 'frames'} available
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Scale Mode Switcher */}
          <button
            onClick={() => setScaleMode(scaleMode === 'fit' ? '100%' : 'fit')}
            title="Switch Scale (Fit / 100%)"
            className="px-2.5 py-1 rounded bg-[#27272a] hover:bg-[#3f3f46] text-[11px] font-medium text-zinc-200 transition-colors"
          >
            {scaleMode === 'fit' ? `Fit (${Math.round(currentScale * 100)}%)` : '100%'}
          </button>

          {/* Restart */}
          <button
            onClick={handleRestart}
            title="Restart Prototype (R)"
            className="p-1.5 rounded hover:bg-[#27272a] text-zinc-300 hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Hotspot hints */}
          <button
            onClick={() => setShowHints(!showHints)}
            title="Highlight Clickable Areas"
            className={`p-1.5 rounded transition-colors ${
              showHints ? 'bg-blue-600 text-white' : 'hover:bg-[#27272a] text-zinc-300'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title="Toggle Fullscreen"
            className="p-1.5 rounded hover:bg-[#27272a] text-zinc-300 hover:text-white transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <div className="h-4 w-px bg-[#27272a] mx-1" />

          {/* Close player */}
          <button
            onClick={onClose}
            title="Close Prototype (Esc)"
            className="p-1.5 rounded hover:bg-red-500 text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Playback Area */}
      <div
        ref={playAreaRef}
        className="flex-1 overflow-auto flex items-center justify-center p-6 bg-[#09090b]"
        onClick={handleFrameClick}
      >
        {currentFrame ? (
          <div
            style={{
              transform: `scale(${currentScale})`,
              transformOrigin: 'center center',
              transition: 'transform 150ms ease-out',
            }}
          >
            <div
              style={{
                width: `${currentFrame.width}px`,
                height: `${currentFrame.height}px`,
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '8px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
              }}
              className="rounded-lg shadow-2xl relative select-none"
            >
              <style>{`
                @keyframes slideInRight {
                  from { transform: translateX(100%); }
                  to { transform: translateX(0); }
                }
              `}</style>

              {/* Outgoing Frame during Animated Transition */}
              {outgoingFrameId && transitioning && (() => {
                const outFrame = allFrames.find((f) => f.id === outgoingFrameId);
                if (!outFrame) return null;
                return (
                  <div
                    key={`out_${outFrame.id}`}
                    style={{
                      width: `${outFrame.width}px`,
                      height: `${outFrame.height}px`,
                      backgroundColor: outFrame.backgroundColor || '#ffffff',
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
                        renderPlayerNode(child, { x: outFrame.x, y: outFrame.y })
                      )}
                  </div>
                );
              })()}

              {/* Current (Incoming) Frame */}
              <div
                key={`cur_${currentFrame.id}`}
                style={{
                  width: `${currentFrame.width}px`,
                  height: `${currentFrame.height}px`,
                  backgroundColor: currentFrame.backgroundColor || '#ffffff',
                  position: 'relative',
                  zIndex: transitionType === 'slide-out' ? 1 : 2,
                  overflow: currentFrame.clipContent ? 'hidden' : 'visible',
                  transition: `opacity ${transitionDuration}ms ease-in-out, transform ${transitionDuration}ms cubic-bezier(0.16, 1, 0.3, 1)`,
                  animation:
                    transitioning && (transitionType === 'slide-in' || transitionType === 'push')
                      ? `slideInRight ${transitionDuration}ms cubic-bezier(0.16, 1, 0.3, 1)`
                      : undefined,
                  opacity: 1,
                }}
              >
                {currentFrame.children &&
                  currentFrame.children.map((child) =>
                    renderPlayerNode(child, { x: currentFrame.x, y: currentFrame.y })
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
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        width: `${overlayFrame.width}px`,
                        height: `${overlayFrame.height}px`,
                        backgroundColor: overlayFrame.backgroundColor || '#ffffff',
                        position: 'relative',
                        overflow: overlayFrame.clipContent ? 'hidden' : 'visible',
                      }}
                      className="rounded shadow-2xl"
                    >
                      {overlayFrame.children &&
                        overlayFrame.children.map((child) =>
                          renderPlayerNode(child, { x: overlayFrame.x, y: overlayFrame.y })
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Zero blank state: helpful presentation card */
          <div className="p-8 bg-[#18181b] border border-[#27272a] rounded-2xl max-w-md text-center flex flex-col items-center shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4 text-[#0c8ce9]">
              <Plus className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-base text-white mb-2">No Frames on this Page</h3>
            <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
              Create a Frame on the canvas or click below to generate a standard desktop artboard to preview your prototype.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={handleCreateInitialFrame}
                className="px-4 py-2 bg-[#0c8ce9] hover:bg-[#007be5] text-white font-medium rounded-lg text-xs transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Desktop Frame (1440×900)
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-[#27272a] hover:bg-[#3f3f46] text-zinc-300 rounded-lg text-xs transition-colors"
              >
                Back to Canvas
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
