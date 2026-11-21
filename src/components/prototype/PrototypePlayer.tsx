import React, { useState, useEffect } from 'react';
import {
  X,
  RotateCcw,
  ArrowLeft,
  Lightbulb,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import {
  FrameNode,
  SceneNode,
  TextNode,
  TransitionType,
} from '../../core/document/types';
import { PrototypeEngine, PrototypeState } from '../../core/prototype/PrototypeEngine';

interface PrototypePlayerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrototypePlayer: React.FC<PrototypePlayerProps> = ({ isOpen, onClose }) => {
  const { document: doc } = useDocumentStore();

  const [protoState, setProtoState] = useState<PrototypeState | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [hintFlash, setHintFlash] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionType, setTransitionType] = useState<TransitionType>('instant');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Initialize prototype state when player is opened
  useEffect(() => {
    if (isOpen) {
      const startFrame = PrototypeEngine.getStartingFrame(doc);
      if (startFrame) {
        setProtoState(PrototypeEngine.initPrototypeState(startFrame.id));
      }
    } else {
      setProtoState(null);
    }
  }, [isOpen, doc]);

  if (!isOpen || !protoState) {
    return null;
  }

  const allFrames = PrototypeEngine.getAllFrames(doc);
  const currentFrame = allFrames.find((f) => f.id === protoState.currentFrameId);

  if (!currentFrame) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center text-white">
        <div className="p-6 bg-ui-panel border border-ui-border rounded-lg max-w-sm text-center">
          <p className="font-semibold text-base mb-2">No Starting Frame</p>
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
    const startFrame = PrototypeEngine.getStartingFrame(doc);
    if (startFrame) {
      setProtoState(PrototypeEngine.initPrototypeState(startFrame.id));
    }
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

  const renderPlayerNode = (node: SceneNode): React.ReactNode => {
    if (!node.visible) return null;

    const hasInteraction = node.interactions && node.interactions.length > 0;
    const isInteractive = hasInteraction;

    const style: React.CSSProperties = {
      position: 'absolute',
      left: `${node.x - currentFrame.x}px`,
      top: `${node.y - currentFrame.y}px`,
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
    if ('cornerRadius' in node) {
      const r = (node as any).cornerRadius;
      if (typeof r === 'number') style.borderRadius = `${r}px`;
      else if (Array.isArray(r)) style.borderRadius = `${r[0]}px ${r[1]}px ${r[2]}px ${r[3]}px`;
    }

    // Typography
    if (node.type === 'text') {
      const tn = node as TextNode;
      style.fontSize = `${tn.fontSize}px`;
      style.fontFamily = tn.fontFamily || 'Inter, sans-serif';
      style.fontWeight = tn.fontWeight || 400;
      style.textAlign = tn.textAlign || 'left';
      style.lineHeight = `${tn.lineHeight || tn.fontSize * 1.2}px`;
      if (tn.fills?.[0]?.color) {
        style.color = tn.fills[0].color;
      }
    }

    const isHinted = isInteractive && (showHints || hintFlash);

    return (
      <div
        key={node.id}
        style={style}
        onClick={(e) => handleNodeClick(e, node)}
        className={`transition-shadow ${
          isHinted ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-transparent animate-pulse' : ''
        }`}
      >
        {node.type === 'text' && (node as TextNode).text}

        {node.children && node.children.map((child) => renderPlayerNode(child))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0f0f11] flex flex-col select-none text-white overflow-hidden">
      {/* Prototype Top Bar Controls */}
      <div className="h-11 bg-[#18181b] border-b border-[#27272a] px-4 flex items-center justify-between z-50">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-xs tracking-wide text-white">
            {doc.name} — <span className="text-ui-accent">{currentFrame.name}</span>
          </span>
          <span className="text-[10px] bg-[#27272a] text-ui-muted px-2 py-0.5 rounded font-mono">
            {currentFrame.width} x {currentFrame.height}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Back button */}
          <button
            onClick={handleBack}
            disabled={protoState.history.length <= 1}
            title="Previous Screen"
            className={`p-1.5 rounded hover:bg-[#27272a] transition-colors ${
              protoState.history.length <= 1 ? 'opacity-30 cursor-not-allowed' : 'text-white'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Restart button */}
          <button
            onClick={handleRestart}
            title="Restart Prototype (R)"
            className="p-1.5 rounded hover:bg-[#27272a] text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Toggle Hotspot hints */}
          <button
            onClick={() => setShowHints(!showHints)}
            title="Toggle Clickable Hotspot Hints"
            className={`p-1.5 rounded transition-colors ${
              showHints ? 'bg-blue-600 text-white' : 'hover:bg-[#27272a] text-ui-muted hover:text-white'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title="Toggle Fullscreen"
            className="p-1.5 rounded hover:bg-[#27272a] text-white transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <div className="h-4 w-px bg-[#27272a] mx-1" />

          {/* Close player */}
          <button
            onClick={onClose}
            title="Close Prototype (Esc)"
            className="p-1.5 rounded hover:bg-red-500 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Playback Area */}
      <div
        className="flex-1 overflow-auto flex items-center justify-center p-6 bg-[#09090b]"
        onClick={handleFrameClick}
      >
        <div
          style={{
            width: `${currentFrame.width}px`,
            height: `${currentFrame.height}px`,
            backgroundColor: currentFrame.backgroundColor || '#ffffff',
            position: 'relative',
            overflow: currentFrame.clipContent ? 'hidden' : 'visible',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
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
          {currentFrame.children && currentFrame.children.map((child) => renderPlayerNode(child))}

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
                    overlayFrame.children.map((child) => renderPlayerNode(child))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
