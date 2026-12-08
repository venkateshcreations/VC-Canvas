import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  RotateCcw,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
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
  TransitionEasing,
  TriggerType,
  PrototypeInteraction,
} from '../../core/document/types';
import { PrototypeEngine, PrototypeState } from '../../core/prototype/PrototypeEngine';
import {
  PrototypeNodeRenderer,
  getFrameOverflowStyle,
  getOverlayLayoutProps,
  getFrameTransitionProps,
  getNodeBackgroundStyle,
  renderNodeListWithMasks,
} from './PrototypeNodeRenderer';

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
  const [transitionType, setTransitionType] = useState<TransitionType>('smart-animate');
  const [transitionDuration, setTransitionDuration] = useState<number>(300);
  const [transitionEasing, setTransitionEasing] = useState<TransitionEasing | string>('ease-out');
  const [transitionDirection, setTransitionDirection] = useState<'right' | 'left' | 'up' | 'down'>('right');
  const [outgoingFrameId, setOutgoingFrameId] = useState<string | null>(null);
  const [previewVariantOverrides, setPreviewVariantOverrides] = useState<Record<string, string>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scaleMode, setScaleMode] = useState<'fit' | '100%'>('fit');
  const [containerSize, setContainerSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? Math.max(400, window.innerHeight - 48) : 800,
  }));
  const playAreaRef = useRef<HTMLDivElement>(null);
  const dragJustTriggeredRef = useRef(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredVariantInitialMapRef = useRef<Map<string, string>>(new Map());
  const pressedVariantInitialMapRef = useRef<Map<string, string>>(new Map());
  const hoveredOverlayMapRef = useRef<Map<string, string>>(new Map());

  const clearTransitionTimer = () => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  };

  const applyTriggerResult = (
    result: NonNullable<ReturnType<typeof PrototypeEngine.handleTrigger>>,
    currentProtoState: PrototypeState
  ) => {
    if (result.variantChange) {
      if (result.transition) setTransitionType(result.transition);
      if (result.duration !== undefined) setTransitionDuration(result.duration);
      if (result.easing) setTransitionEasing(result.easing);
      setPreviewVariantOverrides((prev) => ({
        ...prev,
        [result.variantChange!.instanceId]: result.variantChange!.targetVariantId,
      }));
    }

    if (result.scrollToTargetId && typeof document !== 'undefined') {
      const targetEl = document.getElementById(`proto-node-${result.scrollToTargetId}`);
      targetEl?.scrollIntoView({
        behavior: result.transition === 'instant' ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }

    if (result.nextState) {
      const frameChanged = result.nextState.currentFrameId !== currentProtoState.currentFrameId;
      if (frameChanged) {
        setPreviewVariantOverrides({});
        hoveredVariantInitialMapRef.current.clear();
        pressedVariantInitialMapRef.current.clear();
        hoveredOverlayMapRef.current.clear();
      }

      if (result.transition && result.transition !== 'instant' && frameChanged) {
        const dur = result.duration ?? 300;
        clearTransitionTimer();
        setOutgoingFrameId(currentProtoState.currentFrameId);
        setTransitionType(result.transition);
        setTransitionDuration(dur);
        setTransitionEasing(result.easing || 'ease-out');
        setTransitionDirection(result.direction || 'right');
        setTransitioning(true);
        setProtoState(result.nextState);
        transitionTimerRef.current = setTimeout(() => {
          setTransitioning(false);
          setOutgoingFrameId(null);
          transitionTimerRef.current = null;
        }, dur);
      } else {
        setProtoState(result.nextState);
      }
    }
  };

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  const allFrames = useMemo(() => PrototypeEngine.getAllFrames(doc), [doc]);
  const topLevelFrames = useMemo(
    () => (activePage ? activePage.nodes.filter((n): n is FrameNode => n.type === 'frame') : []),
    [activePage]
  );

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
    // 1. If protoState points to a valid frame, prioritize it (enables dropdown, prev/next, and navigate)
    if (protoState?.currentFrameId) {
      const match = allFrames.find((f) => f.id === protoState.currentFrameId || f.name === protoState.currentFrameId);
      if (match) return match;

      for (const f of allFrames) {
        if (f.children && hasChildRecursive(f.children, protoState.currentFrameId)) {
          return f;
        }
      }
    }

    // 2. Fallback to selected frame or containing frame on canvas when protoState is not yet set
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

    // 3. Explicit starting frame on the document if configured
    if (doc.startingFrameId) {
      const explicitStart = allFrames.find((f) => f.id === doc.startingFrameId || f.name === doc.startingFrameId);
      if (explicitStart) return explicitStart;
    }

    // 4. First top-level FrameNode on the active page (never a nested frame), then any frame
    if (topLevelFrames.length > 0) {
      return topLevelFrames[0];
    }
    const starting = PrototypeEngine.getStartingFrame(doc);
    if (starting) return starting;
    if (allFrames.length > 0) return allFrames[0];

    // 5. Fallback when user designed directly on canvas without an explicit frame:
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
  }, [allFrames, topLevelFrames, protoState?.currentFrameId, selectedIds, doc, activePage]);

  // Synchronize protoState whenever player opens or closes
  useEffect(() => {
    if (isOpen) {
      if (!protoState) {
        const start = currentFrame || topLevelFrames[0] || PrototypeEngine.getStartingFrame(doc) || allFrames[0];
        if (start) {
          setProtoState(PrototypeEngine.initPrototypeState(start.id));
        }
      }
    } else {
      clearTransitionTimer();
      setProtoState(null);
      setOutgoingFrameId(null);
      setTransitioning(false);
      setPreviewVariantOverrides({});
      hoveredVariantInitialMapRef.current.clear();
      pressedVariantInitialMapRef.current.clear();
      hoveredOverlayMapRef.current.clear();
    }
  }, [isOpen, currentFrame?.id]);

  // Dynamically sync active frame when user selects a frame on canvas
  useEffect(() => {
    if (isOpen && selectedIds.length > 0) {
      const selectedId = selectedIds[0];
      const targetFrame =
        allFrames.find((f) => f.id === selectedId || f.name === selectedId) ||
        allFrames.find((f) => f.children && hasChildRecursive(f.children, selectedId));
      if (targetFrame && targetFrame.id !== protoState?.currentFrameId) {
        setPreviewVariantOverrides({});
        setProtoState(PrototypeEngine.initPrototypeState(targetFrame.id));
      }
    }
  }, [isOpen, selectedIds, allFrames]);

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

  // Handle escape key to close player, R to restart, and key-press interactions
  useEffect(() => {
    if (!isOpen || !protoState || !currentFrame) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      // Check key-press triggers on currentFrame or its nodes
      const allInteractions: { node: SceneNode; inter: PrototypeInteraction }[] = [];
      const collect = (list: SceneNode[]) => {
        for (const n of list) {
          if (n.interactions) {
            for (const i of n.interactions) {
              if (i.trigger === 'key-press') allInteractions.push({ node: n, inter: i });
            }
          }
          if (n.children) collect(n.children);
        }
      };
      if (currentFrame.interactions) {
        for (const i of currentFrame.interactions) {
          if (i.trigger === 'key-press') allInteractions.push({ node: currentFrame, inter: i });
        }
      }
      if (currentFrame.children) collect(currentFrame.children);

      let handledKeyTrigger = false;
      for (const item of allInteractions) {
        const result = PrototypeEngine.handleTrigger(protoState, item.node, 'key-press', doc, e.key);
        if (result) {
          e.preventDefault();
          applyTriggerResult(result, protoState);
          handledKeyTrigger = true;
          break;
        }
      }

      if (!handledKeyTrigger) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrevFrame();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleNextFrame();
        } else if (e.key.toLowerCase() === 'r') {
          handleRestart();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentFrame, protoState, doc, allFrames]);

  // After-delay automatic trigger
  useEffect(() => {
    if (!isOpen || !protoState || !currentFrame) return;

    let delayInteraction: PrototypeInteraction | null = null;
    let delayNode: SceneNode | null = null;

    const findAfterDelay = (list: SceneNode[]) => {
      for (const n of list) {
        if (n.interactions) {
          const match = n.interactions.find((i) => i.trigger === 'after-delay');
          if (match) {
            delayInteraction = match;
            delayNode = n;
            return;
          }
        }
        if (n.children) findAfterDelay(n.children);
      }
    };

    if (currentFrame.interactions) {
      const match = currentFrame.interactions.find((i) => i.trigger === 'after-delay');
      if (match) {
        delayInteraction = match;
        delayNode = currentFrame;
      }
    }
    if (!delayInteraction && currentFrame.children) {
      findAfterDelay(currentFrame.children);
    }

    if (delayInteraction && delayNode) {
      const delayMs = delayInteraction.delay ?? 800;
      const timer = setTimeout(() => {
        const result = PrototypeEngine.handleTrigger(protoState, delayNode!, 'after-delay', doc);
        if (result) {
          applyTriggerResult(result, protoState);
        }
      }, delayMs);

      return () => clearTimeout(timer);
    }
  }, [isOpen, protoState?.currentFrameId, currentFrame, doc]);

  if (!isOpen) {
    return null;
  }

  const getActiveContainerFrames = (): FrameNode[] => {
    const containers: FrameNode[] = [];
    if (protoState?.activeOverlays) {
      for (const ov of protoState.activeOverlays) {
        const ovFrame = allFrames.find((f) => f.id === ov.frameId || f.name === ov.frameId);
        if (ovFrame) containers.push(ovFrame);
      }
    }
    if (currentFrame) containers.push(currentFrame);
    return containers;
  };

  const findAncestorsInActiveFrames = (targetId: string): { ancestors: SceneNode[]; ownerFrame: FrameNode } | null => {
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

    for (const container of getActiveContainerFrames()) {
      if (container.id === targetId) {
        return { ancestors: [], ownerFrame: container };
      }
      const res = findAncestors(container.children || [], targetId);
      if (res) {
        return { ancestors: res, ownerFrame: container };
      }
    }
    return null;
  };

  const findInteractionForNodeOrAncestors = (
    targetNode: SceneNode,
    trigger: TriggerType | string = 'click'
  ): { node: SceneNode; result: ReturnType<typeof PrototypeEngine.handleTrigger> } | null => {
    if (!protoState) return null;

    // 1. Direct interaction on targetNode
    const directResult = PrototypeEngine.handleTrigger(protoState, targetNode, trigger, doc);
    if (directResult) return { node: targetNode, result: directResult };

    // 1b. Check if targetNode is a child generated from an active variant override (ID contains '__')
    if (targetNode.id.includes('__')) {
      const rootInstanceId = targetNode.id.split('__')[0];
      for (const container of getActiveContainerFrames()) {
        const rootInstance =
          (container.children || []).find((c) => c.id === rootInstanceId) ||
          PrototypeEngine.findNodeById(container.children || [], rootInstanceId);
        if (rootInstance) {
          const rootResult = PrototypeEngine.handleTrigger(protoState, rootInstance, trigger, doc);
          if (rootResult) return { node: rootInstance, result: rootResult };
        }
      }
    }

    const found = findAncestorsInActiveFrames(targetNode.id);
    if (found) {
      const { ancestors, ownerFrame } = found;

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

      // 4. Check if ownerFrame (overlay or currentFrame) itself has an interaction
      const frameResult = PrototypeEngine.handleTrigger(protoState, ownerFrame, trigger, doc);
      if (frameResult) return { node: ownerFrame, result: frameResult };
    }

    return null;
  };

  const handleNodeClick = (node: SceneNode, e: React.MouseEvent) => {
    if (!protoState) return;
    if (dragJustTriggeredRef.current) {
      dragJustTriggeredRef.current = false;
      return;
    }
    const match = findInteractionForNodeOrAncestors(node, 'click');
    if (!match || !match.result) {
      return;
    }
    e.stopPropagation();
    applyTriggerResult(match.result, protoState);
  };

  const handleNodeMouseEnter = (node: SceneNode, e: React.MouseEvent) => {
    if (!protoState) return;
    const match =
      findInteractionForNodeOrAncestors(node, 'hover') ||
      findInteractionForNodeOrAncestors(node, 'while-hover') ||
      findInteractionForNodeOrAncestors(node, 'mouse-enter');
    if (!match || !match.result) return;
    e.stopPropagation();

    if (match.result.variantChange) {
      const instId = match.result.variantChange.instanceId;
      if (!hoveredVariantInitialMapRef.current.has(instId)) {
        hoveredVariantInitialMapRef.current.set(instId, previewVariantOverrides[instId] || '');
      }
    }

    // Track overlays opened by while-hover so mouseLeave can close them cleanly
    const prevCount = protoState.activeOverlays.length;
    const nextOverlays = match.result.nextState.activeOverlays;
    if (nextOverlays.length > prevCount) {
      const added = nextOverlays[nextOverlays.length - 1];
      if (added && (added.interaction.trigger === 'while-hover' || added.interaction.trigger === 'hover')) {
        hoveredOverlayMapRef.current.set(match.node.id, added.frameId);
      }
    }

    applyTriggerResult(match.result, protoState);
  };

  const resolveOverrideTargetId = (node: SceneNode): string | null => {
    if (previewVariantOverrides[node.id]) {
      return node.id;
    }
    if (node.id.includes('__')) {
      const rootInstanceId = node.id.split('__')[0];
      if (previewVariantOverrides[rootInstanceId]) {
        return rootInstanceId;
      }
    }
    const found = findAncestorsInActiveFrames(node.id);
    if (found) {
      for (let i = found.ancestors.length - 1; i >= 0; i--) {
        if (previewVariantOverrides[found.ancestors[i].id]) {
          return found.ancestors[i].id;
        }
      }
    }
    return null;
  };

  const isPointerInsideElement = (elId: string, clientX: number, clientY: number): boolean => {
    if (typeof document === 'undefined') return false;
    const rootEl = document.getElementById(elId);
    if (!rootEl || !rootEl.isConnected) return false;
    const rect = rootEl.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  };

  const handleNodeMouseLeave = (node: SceneNode, e: React.MouseEvent) => {
    // Avoid false revert when pointer is moving between children inside this node
    if (e.relatedTarget && (e.currentTarget as HTMLElement)?.contains(e.relatedTarget as Node)) {
      return;
    }

    // Ignore synthetic unmount events when variant children are replaced
    const targetEl = e.currentTarget as HTMLElement;
    if (targetEl && (!targetEl.isConnected || (typeof document !== 'undefined' && !document.body.contains(targetEl)))) {
      return;
    }

    const targetId = resolveOverrideTargetId(node);
    if (targetId) {
      if (isPointerInsideElement(`proto-node-${targetId}`, e.clientX, e.clientY)) {
        return;
      }
      hoveredVariantInitialMapRef.current.delete(targetId);
      pressedVariantInitialMapRef.current.delete(targetId);
      setPreviewVariantOverrides((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
    }

    // Close any overlay that was opened by while-hover on this node (or an ancestor)
    if (protoState && hoveredOverlayMapRef.current.size > 0) {
      let hoveredOwnerId: string | null = hoveredOverlayMapRef.current.has(node.id) ? node.id : null;
      if (!hoveredOwnerId) {
        const found = findAncestorsInActiveFrames(node.id);
        if (found) {
          for (let i = found.ancestors.length - 1; i >= 0; i--) {
            if (hoveredOverlayMapRef.current.has(found.ancestors[i].id)) {
              hoveredOwnerId = found.ancestors[i].id;
              break;
            }
          }
        }
      }
      if (hoveredOwnerId && !isPointerInsideElement(`proto-node-${hoveredOwnerId}`, e.clientX, e.clientY)) {
        const overlayFrameId = hoveredOverlayMapRef.current.get(hoveredOwnerId);
        hoveredOverlayMapRef.current.delete(hoveredOwnerId);
        if (overlayFrameId) {
          setProtoState((prev) =>
            prev
              ? { ...prev, activeOverlays: prev.activeOverlays.filter((o) => o.frameId !== overlayFrameId) }
              : prev
          );
        }
      }
    }

    const match = findInteractionForNodeOrAncestors(node, 'mouse-leave');
    if (match && match.result && protoState) {
      e.stopPropagation();
      applyTriggerResult(match.result, protoState);
    }
  };

  const handleNodeMouseDown = (node: SceneNode, e: React.MouseEvent) => {
    if (!protoState) return;

    // Track pointer drag on nodes with a 'drag' interaction
    const dragMatch = findInteractionForNodeOrAncestors(node, 'drag');
    if (dragMatch) {
      const startX = e.clientX;
      const startY = e.clientY;
      let triggered = false;
      const capturedState = protoState;

      const onWindowMouseMove = (moveEvent: MouseEvent) => {
        if (triggered) return;
        const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
        if (dist >= 20) {
          triggered = true;
          dragJustTriggeredRef.current = true;
          const result = PrototypeEngine.handleTrigger(capturedState, dragMatch.node, 'drag', doc);
          if (result) {
            applyTriggerResult(result, capturedState);
          }
          cleanup();
        }
      };

      const onWindowMouseUp = () => {
        cleanup();
      };

      const cleanup = () => {
        window.removeEventListener('mousemove', onWindowMouseMove);
        window.removeEventListener('mouseup', onWindowMouseUp);
      };

      window.addEventListener('mousemove', onWindowMouseMove);
      window.addEventListener('mouseup', onWindowMouseUp);
    }

    const match =
      findInteractionForNodeOrAncestors(node, 'while-pressing') ||
      findInteractionForNodeOrAncestors(node, 'mouse-down');
    if (!match || !match.result) return;
    e.stopPropagation();
    const result = match.result;

    if (result.variantChange) {
      const instId = result.variantChange.instanceId;
      pressedVariantInitialMapRef.current.set(instId, previewVariantOverrides[instId] || '');
      setPreviewVariantOverrides((prev) => ({
        ...prev,
        [instId]: result.variantChange!.targetVariantId,
      }));
    }
  };

  const handleNodeMouseUp = (node: SceneNode, _e: React.MouseEvent) => {
    const targetId = resolveOverrideTargetId(node);
    if (targetId && pressedVariantInitialMapRef.current.has(targetId)) {
      const prevHoverVariant = pressedVariantInitialMapRef.current.get(targetId);
      pressedVariantInitialMapRef.current.delete(targetId);
      setPreviewVariantOverrides((prev) => {
        const next = { ...prev };
        if (prevHoverVariant) {
          next[targetId] = prevHoverVariant;
        } else {
          delete next[targetId];
        }
        return next;
      });
    }
  };

  const handleFrameClick = (e: React.MouseEvent) => {
    if (currentFrame) {
      const match = findInteractionForNodeOrAncestors(currentFrame);
      if (match && match.result) {
        handleNodeClick(currentFrame, e);
        return;
      }
    }
    setHintFlash(true);
    setTimeout(() => setHintFlash(false), 800);
  };

  const handleRestart = () => {
    clearTransitionTimer();
    setTransitioning(false);
    setOutgoingFrameId(null);
    setPreviewVariantOverrides({});
    hoveredVariantInitialMapRef.current.clear();
    pressedVariantInitialMapRef.current.clear();
    hoveredOverlayMapRef.current.clear();
    if (currentFrame) {
      setProtoState(PrototypeEngine.initPrototypeState(currentFrame.id));
    }
  };

  const switchToFrame = (
    frameId: string,
    direction: 'left' | 'right' = 'right',
    type: TransitionType = 'smart-animate'
  ) => {
    if (!frameId) return;
    setPreviewVariantOverrides({});
    hoveredVariantInitialMapRef.current.clear();
    pressedVariantInitialMapRef.current.clear();
    hoveredOverlayMapRef.current.clear();
    if (currentFrame && currentFrame.id !== frameId) {
      const dur = 260;
      clearTransitionTimer();
      setOutgoingFrameId(currentFrame.id);
      setTransitionType(type);
      setTransitionDuration(dur);
      setTransitionEasing('ease-out');
      setTransitionDirection(direction);
      setTransitioning(true);
      setProtoState(PrototypeEngine.initPrototypeState(frameId));
      transitionTimerRef.current = setTimeout(() => {
        setTransitioning(false);
        setOutgoingFrameId(null);
        transitionTimerRef.current = null;
      }, dur);
    } else {
      setProtoState(PrototypeEngine.initPrototypeState(frameId));
    }
  };

  const handleSwitchFrame = (frameId: string) => {
    switchToFrame(frameId, 'right', 'smart-animate');
  };

  const handlePrevFrame = () => {
    if (allFrames.length <= 1) return;
    const idx = currentFrame ? allFrames.findIndex((f) => f.id === currentFrame.id) : 0;
    const safeIdx = idx >= 0 ? idx : 0;
    const prevIdx = (safeIdx - 1 + allFrames.length) % allFrames.length;
    const target = allFrames[prevIdx];
    if (target) {
      switchToFrame(target.id, 'left', 'slide-in');
    }
  };

  const handleNextFrame = () => {
    if (allFrames.length <= 1) return;
    const idx = currentFrame ? allFrames.findIndex((f) => f.id === currentFrame.id) : 0;
    const safeIdx = idx >= 0 ? idx : 0;
    const nextIdx = (safeIdx + 1) % allFrames.length;
    const target = allFrames[nextIdx];
    if (target) {
      switchToFrame(target.id, 'right', 'slide-in');
    }
  };

  const currentFrameIndex = currentFrame
    ? Math.max(0, allFrames.findIndex((f) => f.id === currentFrame.id))
    : 0;

  const handleBack = () => {
    if (protoState && protoState.history.length > 1) {
      const prevFrameId = protoState.history[protoState.history.length - 2];
      const nextState: PrototypeState = {
        ...protoState,
        currentFrameId: prevFrameId,
        history: protoState.history.slice(0, -1),
        activeOverlays: [],
      };
      setPreviewVariantOverrides({});
      hoveredVariantInitialMapRef.current.clear();
      pressedVariantInitialMapRef.current.clear();
      hoveredOverlayMapRef.current.clear();
      if (currentFrame && currentFrame.id !== prevFrameId) {
        const dur = 260;
        clearTransitionTimer();
        setOutgoingFrameId(currentFrame.id);
        setTransitionType('slide-in');
        setTransitionDuration(dur);
        setTransitionEasing('ease-out');
        setTransitionDirection('left');
        setTransitioning(true);
        setProtoState(nextState);
        transitionTimerRef.current = setTimeout(() => {
          setTransitioning(false);
          setOutgoingFrameId(null);
          transitionTimerRef.current = null;
        }, dur);
      } else {
        setProtoState(nextState);
      }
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

  // Recursively map any InstanceNode (or pasted Component variant) in node tree to its active preview variant override
  const applyPreviewOverrides = (rawNode: SceneNode): SceneNode => {
    let current = rawNode;
    if ((current.type === 'instance' || current.type === 'component') && previewVariantOverrides[current.id]) {
      current = PrototypeEngine.resolvePreviewInstance(
        current as any,
        previewVariantOverrides[current.id],
        doc
      );
    }
    if (current.children && current.children.length > 0) {
      return {
        ...current,
        children: current.children.map((c) => applyPreviewOverrides(c)),
      };
    }
    return current;
  };

  const renderPlayerNode = (
    rawNode: SceneNode,
    parentPos: { x: number; y: number } = { x: currentFrame ? currentFrame.x : 0, y: currentFrame ? currentFrame.y : 0 }
  ): React.ReactNode => {
    const node = applyPreviewOverrides(rawNode);
    if (!node.visible) return null;
    const isInteractive = Boolean(
      findInteractionForNodeOrAncestors(node, 'click') ||
      findInteractionForNodeOrAncestors(node, 'hover') ||
      findInteractionForNodeOrAncestors(node, 'while-hover') ||
      findInteractionForNodeOrAncestors(node, 'while-pressing') ||
      findInteractionForNodeOrAncestors(node, 'mouse-enter') ||
      findInteractionForNodeOrAncestors(node, 'drag')
    );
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
        isInteractive={isInteractive}
        showHints={showHints || hintFlash}
        transitionType={transitionType === 'instant' ? 'smart-animate' : transitionType}
        transitionDuration={transitionDuration || 300}
        transitionEasing={transitionEasing || 'ease-out'}
        variables={protoState?.variables}
      />
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#09090b] flex flex-col select-none ${
        isFullscreen ? 'w-screen h-screen' : ''
      }`}
    >
      {/* Player Top Navigation Bar (Presentation Header) */}
      <div className="h-12 glass-panel border-b border-ui-border px-4 flex items-center justify-between text-xs text-ui-text z-50 shrink-0">
        <div className="flex items-center gap-3">
          {/* Back button */}
          <button
            onClick={handleBack}
            disabled={!protoState || protoState.history.length <= 1}
            title="Go Back"
            className="p-1.5 rounded-lg hover:bg-ui-hover text-ui-muted hover:text-ui-text disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Frame Switcher Dropdown + Prev/Next Screen Controls */}
          {allFrames.length > 0 ? (
            <div className="flex items-center gap-1.5">
              <div className="relative flex items-center gap-1.5 bg-ui-panel/90 border border-ui-border rounded-lg px-2.5 py-1">
                <span className="text-ui-muted text-[11px] font-medium">Frame:</span>
                <select
                  value={currentFrame ? currentFrame.id : allFrames[0].id}
                  onChange={(e) => {
                    handleSwitchFrame(e.target.value);
                    e.currentTarget.blur();
                  }}
                  className="bg-transparent text-ui-text font-semibold outline-none cursor-pointer pr-1 text-xs"
                >
                  {allFrames.map((f) => (
                    <option key={f.id} value={f.id} className="bg-ui-panel text-ui-text">
                      {f.name} ({f.width}×{f.height})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-0.5 bg-ui-panel/90 border border-ui-border rounded-lg p-0.5">
                <button
                  onClick={handlePrevFrame}
                  disabled={allFrames.length <= 1}
                  title="Previous Screen (←)"
                  className="p-1 rounded-md hover:bg-ui-hover text-ui-muted hover:text-ui-text disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-[11px] font-medium text-ui-muted tabular-nums">
                  {currentFrameIndex + 1} / {allFrames.length}
                </span>
                <button
                  onClick={handleNextFrame}
                  disabled={allFrames.length <= 1}
                  title="Next Screen (→)"
                  className="p-1 rounded-md hover:bg-ui-hover text-ui-muted hover:text-ui-text disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <span className="text-ui-text font-medium text-xs">
              {currentFrame ? currentFrame.name : 'VC-Canvas Studio Preview'}
            </span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Scale Mode Switcher */}
          <button
            onClick={() => setScaleMode(scaleMode === 'fit' ? '100%' : 'fit')}
            title="Switch Scale (Fit / 100%)"
            className="px-2.5 py-1 rounded-lg bg-ui-panel/90 border border-ui-border hover:bg-ui-hover text-[11px] font-medium text-ui-text tabular-nums transition-colors"
          >
            {scaleMode === 'fit' ? `Fit (${Math.round(currentScale * 100)}%)` : '100%'}
          </button>

          {/* Restart */}
          <button
            onClick={handleRestart}
            title="Restart Prototype (R)"
            className="p-1.5 rounded-lg hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Hotspot hints */}
          <button
            onClick={() => setShowHints(!showHints)}
            title="Highlight Clickable Areas"
            className={`p-1.5 rounded-lg transition-all duration-150 ${
              showHints
                ? 'bg-ui-accent text-white shadow-[0_2px_10px_rgba(79,140,255,0.4)]'
                : 'hover:bg-ui-hover text-ui-muted hover:text-ui-text'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title="Toggle Fullscreen"
            className="p-1.5 rounded-lg hover:bg-ui-hover text-ui-muted hover:text-ui-text transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <div className="h-4 w-px bg-ui-border mx-1" />

          {/* Close player */}
          <button
            onClick={onClose}
            title="Close Prototype (Esc)"
            className="p-1.5 rounded-lg hover:bg-ui-danger text-ui-muted hover:text-white transition-colors"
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
              {(() => {
                const { keyframesCss, incomingStyle, outgoingStyle } = getFrameTransitionProps(
                  transitioning,
                  transitionType,
                  transitionDuration,
                  transitionEasing,
                  transitionDirection
                );
                return (
                  <>
                    <style>{keyframesCss}</style>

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
                            ...getNodeBackgroundStyle(outFrame, '#ffffff'),
                            position: 'absolute',
                            inset: 0,
                            ...getFrameOverflowStyle(outFrame),
                            ...outgoingStyle,
                          }}
                        >
                          {outFrame.children &&
                            renderNodeListWithMasks(
                              outFrame.children,
                              { x: outFrame.x, y: outFrame.y },
                              (child, childParentPos) => renderPlayerNode(child, childParentPos)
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
                        ...getNodeBackgroundStyle(currentFrame, '#ffffff'),
                        position: 'relative',
                        ...getFrameOverflowStyle(currentFrame),
                        ...incomingStyle,
                      }}
                    >
                      {currentFrame.children &&
                        renderNodeListWithMasks(
                          currentFrame.children,
                          { x: currentFrame.x, y: currentFrame.y },
                          (child, childParentPos) => renderPlayerNode(child, childParentPos)
                        )}
                    </div>

                    {/* Overlays */}
                    {protoState?.activeOverlays.map(({ frameId, interaction }) => {
                      const overlayFrame = allFrames.find((f) => f.id === frameId || f.name === frameId);
                      if (!overlayFrame) return null;
                      const { backdropStyle, containerClass, contentPositionStyle } = getOverlayLayoutProps(interaction);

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
                          style={backdropStyle}
                          className={containerClass}
                        >
                          <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              width: `${overlayFrame.width}px`,
                              height: `${overlayFrame.height}px`,
                              ...getNodeBackgroundStyle(overlayFrame, '#ffffff'),
                              ...getFrameOverflowStyle(overlayFrame),
                              ...contentPositionStyle,
                            }}
                            className="rounded shadow-2xl"
                          >
                            {overlayFrame.children &&
                              renderNodeListWithMasks(
                                overlayFrame.children,
                                { x: overlayFrame.x, y: overlayFrame.y },
                                (child, childParentPos) => renderPlayerNode(child, childParentPos)
                              )}
                          </div>
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>
        ) : (
          /* Zero blank state: helpful presentation card */
          <div className="p-8 glass-floating animate-vc-pop rounded-2xl max-w-md text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-ui-accent/15 border border-ui-accent/25 flex items-center justify-center mb-4 text-ui-accent">
              <Plus className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-base text-ui-text mb-2">No Frames on this Page</h3>
            <p className="text-xs text-ui-muted mb-6 leading-relaxed">
              Create a Frame on the canvas or click below to generate a standard desktop artboard to preview your prototype.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={handleCreateInitialFrame}
                className="px-4 py-2 studio-btn-primary font-medium rounded-lg text-xs flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Desktop Frame (1440×900)
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-ui-panel hover:bg-ui-hover border border-ui-border text-ui-text rounded-lg text-xs transition-colors"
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
