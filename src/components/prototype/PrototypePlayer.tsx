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
  TextNode,
  ImageNode,
  PathNode,
  TransitionType,
} from '../../core/document/types';
import { PrototypeEngine, PrototypeState } from '../../core/prototype/PrototypeEngine';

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
      const match = allFrames.find((f) => f.id === protoState.currentFrameId);
      if (match) return match;
    }

    // 2. If node is selected, prioritize selected frame or its containing frame
    if (selectedIds.length > 0) {
      const selectedId = selectedIds[0];
      const direct = allFrames.find((f) => f.id === selectedId);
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

  // Synchronize protoState whenever currentFrame changes or player opens
  useEffect(() => {
    if (isOpen && currentFrame) {
      if (!protoState || protoState.currentFrameId !== currentFrame.id) {
        setProtoState(PrototypeEngine.initPrototypeState(currentFrame.id));
      }
    }
  }, [isOpen, currentFrame?.id]);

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

  const handleNodeClick = (e: React.MouseEvent, node: SceneNode) => {
    e.stopPropagation();
    if (!protoState) return;
    const result = PrototypeEngine.handleTrigger(protoState, node, 'click');
    if (result) {
      if (result.transition && result.transition !== 'instant') {
        setTransitionType(result.transition);
        setTransitioning(true);
        setTimeout(() => {
          setProtoState(result.nextState);
          setTransitioning(false);
        }, result.duration || 300);
      } else {
        setProtoState(result.nextState);
      }
    }
  };

  const handleFrameClick = () => {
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

    const hasInteraction = node.interactions && node.interactions.length > 0;
    const isInteractive = !!hasInteraction;

    const relX = node.x - parentPos.x;
    const relY = node.y - parentPos.y;

    const style: React.CSSProperties = {
      position: 'absolute',
      left: `${relX}px`,
      top: `${relY}px`,
      width: `${node.width}px`,
      height: `${node.height}px`,
      opacity: node.opacity ?? 1,
      transform: node.rotation ? `rotate(${node.rotation}deg)` : undefined,
      cursor: isInteractive ? 'pointer' : 'default',
    };

    // Node background fill (only for shapes, frames, and components - never for text, group, or vector paths!)
    if (node.type !== 'text' && node.type !== 'group' && node.type !== 'path') {
      if (node.fills && node.fills.length > 0) {
        const primaryFill = node.fills.find((f) => f.visible !== false);
        if (primaryFill && primaryFill.color) {
          style.backgroundColor = primaryFill.color;
        }
      } else if (node.type === 'frame' && (node as FrameNode).backgroundColor) {
        style.backgroundColor = (node as FrameNode).backgroundColor;
      } else if (node.type === 'rectangle') {
        style.backgroundColor = '#0d99ff';
      }
    }

    // Node stroke
    if (node.strokes && node.strokes.length > 0) {
      const primaryStroke = node.strokes.find((s) => s.visible !== false);
      if (primaryStroke) {
        style.border = `${primaryStroke.width}px ${primaryStroke.style || 'solid'} ${primaryStroke.color}`;
      }
    }

    // Corner radius
    if (node.type === 'ellipse') {
      style.borderRadius = '50%';
    } else if ('cornerRadius' in node) {
      const r = (node as any).cornerRadius;
      if (typeof r === 'number') style.borderRadius = `${r}px`;
    }

    if (node.type === 'frame' && (node as FrameNode).clipContent) {
      style.overflow = 'hidden';
    }

    const showBorder = (showHints || hintFlash) && isInteractive;

    return (
      <div
        key={node.id}
        onClick={(e) => handleNodeClick(e, node)}
        style={style}
        className={`select-none ${
          showBorder ? 'ring-2 ring-blue-500/80 ring-offset-1 ring-offset-black/20' : ''
        }`}
      >
        {node.type === 'text' && (
          <div
            style={{
              fontSize: `${(node as TextNode).fontSize || 14}px`,
              fontFamily: (node as TextNode).fontFamily || 'Inter, sans-serif',
              fontWeight: (node as TextNode).fontWeight || 400,
              color: node.fills?.find((f) => f.visible !== false)?.color || '#ffffff',
              textAlign: ((node as TextNode).textAlign as any) || 'left',
              lineHeight: (node as TextNode).lineHeight ? `${(node as TextNode).lineHeight}px` : 'normal',
              letterSpacing: (node as TextNode).letterSpacing ? `${(node as TextNode).letterSpacing}px` : undefined,
              width: '100%',
              minHeight: '100%',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent:
                (node as TextNode).textAlign === 'center'
                  ? 'center'
                  : (node as TextNode).textAlign === 'right'
                  ? 'flex-end'
                  : 'flex-start',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              overflow: 'visible',
            }}
          >
            {(node as TextNode).text ?? ''}
          </div>
        )}

        {node.type === 'image' && (node as ImageNode).src && (
          <img
            src={(node as ImageNode).src}
            alt={node.name}
            className="w-full h-full object-cover pointer-events-none"
          />
        )}

        {node.type === 'path' && (node as PathNode).pathData && (
          <svg
            className="w-full h-full pointer-events-none absolute inset-0"
            viewBox={`0 0 ${node.width} ${node.height}`}
          >
            <path
              d={(node as PathNode).pathData}
              fill={node.fills?.[0]?.color || 'currentColor'}
              stroke={node.strokes?.[0]?.color || 'none'}
              strokeWidth={node.strokes?.[0]?.width || 0}
            />
          </svg>
        )}

        {node.children &&
          node.children.map((child) => renderPlayerNode(child, { x: node.x, y: node.y }))}
      </div>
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
                backgroundColor: currentFrame.backgroundColor || '#ffffff',
                position: 'relative',
                overflow: currentFrame.clipContent ? 'hidden' : 'visible',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
                transition:
                  transitioning && transitionType === 'dissolve'
                    ? 'opacity 300ms ease-in-out'
                    : transitioning && transitionType === 'slide-in'
                    ? 'transform 300ms ease-out'
                    : undefined,
                opacity: transitioning && transitionType === 'dissolve' ? 0.2 : 1,
                transform:
                  transitioning && transitionType === 'slide-in' ? 'translateX(50px)' : undefined,
              }}
              className="rounded-lg shadow-2xl relative select-none"
            >
              {currentFrame.children &&
                currentFrame.children.map((child) =>
                  renderPlayerNode(child, { x: currentFrame.x, y: currentFrame.y })
                )}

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
