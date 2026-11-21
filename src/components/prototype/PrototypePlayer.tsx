import React, { useState, useEffect } from 'react';
import {
  X,
  RotateCcw,
  ArrowLeft,
  Lightbulb,
  Maximize2,
  Minimize2,
  ChevronDown,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import {
  FrameNode,
  SceneNode,
  TextNode,
  ImageNode,
  PathNode,
  RectangleNode,
  EllipseNode,
  PolygonNode,
  StarNode,
  ArrowNode,
  LineNode,
  TransitionType,
} from '../../core/document/types';
import { PrototypeEngine, PrototypeState } from '../../core/prototype/PrototypeEngine';

interface PrototypePlayerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrototypePlayer: React.FC<PrototypePlayerProps> = ({ isOpen, onClose }) => {
  const { document: doc, selectedIds } = useDocumentStore();

  const [protoState, setProtoState] = useState<PrototypeState | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [hintFlash, setHintFlash] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionType, setTransitionType] = useState<TransitionType>('instant');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scaleMode, setScaleMode] = useState<'fit' | '100%'>('fit');
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const playAreaRef = React.useRef<HTMLDivElement>(null);

  const allFrames = PrototypeEngine.getAllFrames(doc);

  // Initialize prototype state when player is opened: prioritize selected frame!
  useEffect(() => {
    if (isOpen) {
      let targetFrame: FrameNode | null = null;

      // 1. Check if the currently selected node is a Frame
      if (selectedIds.length > 0) {
        const selectedId = selectedIds[0];
        targetFrame = allFrames.find((f) => f.id === selectedId) || null;

        // If not a frame, check if it's a child of a frame
        if (!targetFrame) {
          for (const f of allFrames) {
            const hasChild = (nodes: SceneNode[]): boolean => {
              for (const n of nodes) {
                if (n.id === selectedId) return true;
                if (n.children && hasChild(n.children)) return true;
              }
              return false;
            };
            if (f.children && hasChild(f.children)) {
              targetFrame = f;
              break;
            }
          }
        }
      }

      // 2. If no valid frame selected, fallback to starting frame or first frame
      if (!targetFrame) {
        targetFrame = PrototypeEngine.getStartingFrame(doc) || allFrames[0] || null;
      }

      if (targetFrame) {
        setProtoState(PrototypeEngine.initPrototypeState(targetFrame.id));
      }
    } else {
      setProtoState(null);
    }
  }, [isOpen, doc, selectedIds]);

  if (!isOpen || !protoState) {
    return null;
  }

  const currentFrame = allFrames.find((f) => f.id === protoState.currentFrameId);

  if (!currentFrame) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center text-white">
        <div className="p-6 bg-ui-panel border border-ui-border rounded-lg max-w-sm text-center">
          <p className="font-semibold text-base mb-2">No Frames Found</p>
          <p className="text-xs text-ui-muted mb-4">
            Please add at least one Artboard or Frame to preview your interactive prototype.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-ui-accent hover:bg-ui-accent-hover text-white rounded text-xs"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const handleNodeClick = (e: React.MouseEvent, node: SceneNode) => {
    e.stopPropagation();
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
    // Flash interactive hotspots when user clicks non-interactive area
    setHintFlash(true);
    setTimeout(() => setHintFlash(false), 800);
  };

  const handleRestart = () => {
    setProtoState(PrototypeEngine.initPrototypeState(currentFrame.id));
  };

  const handleSwitchFrame = (frameId: string) => {
    setProtoState(PrototypeEngine.initPrototypeState(frameId));
  };

  const handleBack = () => {
    if (protoState.history.length > 1) {
      const prevFrameId = protoState.history[protoState.history.length - 2];
      setProtoState({
        ...protoState,
        currentFrameId: prevFrameId,
        history: protoState.history.slice(0, -1),
        activeOverlays: [],
      });
    }
  };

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

  const fitScale = Math.min(
    1,
    Math.min(
      (containerSize.width - 48) / Math.max(1, currentFrame ? currentFrame.width : 800),
      (containerSize.height - 48) / Math.max(1, currentFrame ? currentFrame.height : 600)
    )
  );
  const currentScale = scaleMode === 'fit' ? Math.max(0.1, fitScale) : 1;

  const renderPlayerNode = (
    node: SceneNode,
    parentPos: { x: number; y: number } = { x: currentFrame.x, y: currentFrame.y }
  ): React.ReactNode => {
    if (!node.visible) return null;

    const hasInteraction = node.interactions && node.interactions.length > 0;
    const isInteractive = hasInteraction;

    // Direct relative positioning from immediate parent container:
    // Guarantees zero double-offsetting regardless of nesting level!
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

    // Node background fill
    if (node.fills && node.fills.length > 0) {
      const primaryFill = node.fills.find((f) => f.visible);
      if (primaryFill && primaryFill.color) {
        style.backgroundColor = primaryFill.color;
      }
    }

    // Node stroke
    if (node.strokes && node.strokes.length > 0) {
      const primaryStroke = node.strokes.find((s) => s.visible);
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

    // Interactive hotspot border highlight
    const showBorder = (showHints || hintFlash) && isInteractive;

    return (
      <div
        key={node.id}
        onClick={(e) => handleNodeClick(e, node)}
        style={style}
        className={`transition-all select-none ${
          showBorder ? 'ring-2 ring-blue-500/80 ring-offset-1 ring-offset-black/20' : ''
        }`}
      >
        {node.type === 'text' && (
          <div
            style={{
              fontSize: `${(node as TextNode).fontSize || 14}px`,
              fontFamily: (node as TextNode).fontFamily || 'Inter, sans-serif',
              fontWeight: (node as TextNode).fontWeight || 400,
              color: node.fills?.[0]?.color || '#ffffff',
              textAlign: ((node as TextNode).textAlign as any) || 'left',
              lineHeight: (node as TextNode).lineHeight ? `${(node as TextNode).lineHeight}px` : 'normal',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {(node as TextNode).text}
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
      <div className="h-12 bg-[#18181b] border-b border-[#27272a] px-4 flex items-center justify-between text-xs text-white z-50">
        <div className="flex items-center gap-3">
          {/* Back button */}
          <button
            onClick={handleBack}
            disabled={protoState.history.length <= 1}
            title="Go Back"
            className="p-1.5 rounded hover:bg-[#27272a] text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Frame Switcher Dropdown */}
          <div className="relative flex items-center gap-1.5 bg-[#27272a] border border-white/10 rounded-lg px-2.5 py-1">
            <span className="text-zinc-400 text-[11px] font-medium">Frame:</span>
            <select
              value={currentFrame.id}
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
            className="rounded shadow-2xl relative select-none"
          >
            {currentFrame.children &&
              currentFrame.children.map((child) =>
                renderPlayerNode(child, { x: currentFrame.x, y: currentFrame.y })
              )}

            {/* Overlays */}
            {protoState.activeOverlays.map(({ frameId, interaction }) => {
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
      </div>
    </div>
  );
};
