import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  RotateCcw,
  Maximize2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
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
import {
  PrototypeNodeRenderer,
  getFrameOverflowStyle,
  getOverlayLayoutProps,
  getFrameTransitionProps,
  getNodeBackgroundStyle,
  renderNodeListWithMasks,
} from './PrototypeNodeRenderer';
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
  const [transitionType, setTransitionType] = useState<TransitionType>('smart-animate');
  const [transitionDuration, setTransitionDuration] = useState<number>(300);
  const [transitionEasing, setTransitionEasing] = useState<TransitionEasing | string>('ease-out');
  const [transitionDirection, setTransitionDirection] = useState<'right' | 'left' | 'up' | 'down'>('right');
  const [previewVariantOverrides, setPreviewVariantOverrides] = useState<Record<string, string>>({});
  const [pos, setPos] = useState({
    x: typeof window !== 'undefined' ? Math.max(80, window.innerWidth - 540) : 600,
    y: 65,
  });
  const [size, setSize] = useState({ width: 480, height: 360 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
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

  // Synchronously compute active frame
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

    // 5. Canvas fallback: synthetic frame wrapping all active page nodes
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
  }, [allFrames, topLevelFrames, selectedIds, doc, protoState?.currentFrameId, activePage]);

  // Whenever preview opens, initialize to currentFrame or starting frame; reset when closing
  useEffect(() => {
    if (isPreviewOpen) {
      if (!protoState) {
        const startFrame = currentFrame || topLevelFrames[0] || PrototypeEngine.getStartingFrame(doc) || allFrames[0];
        if (startFrame) {
          setProtoState(PrototypeEngine.initPrototypeState(startFrame.id));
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
  }, [isPreviewOpen, currentFrame?.id]);

  // Dynamically sync active frame when user selects a frame on canvas
  useEffect(() => {
    if (isPreviewOpen && selectedIds.length > 0) {
      const selectedId = selectedIds[0];
      const targetFrame =
        allFrames.find((f) => f.id === selectedId || f.name === selectedId) ||
        allFrames.find((f) => f.children && hasChildRecursive(f.children, selectedId));
      if (targetFrame && targetFrame.id !== protoState?.currentFrameId) {
        setPreviewVariantOverrides({});
        setProtoState(PrototypeEngine.initPrototypeState(targetFrame.id));
      }
    }
  }, [isPreviewOpen, selectedIds, allFrames]);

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

  // Keyboard shortcuts: Escape or Shift+Space closes preview, key-press interactions executed
  useEffect(() => {
    if (!isPreviewOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePreview();
        return;
      } else if (!e.ctrlKey && !e.metaKey && e.shiftKey && e.code === 'Space') {
        e.preventDefault();
        closePreview();
        return;
      }

      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (!protoState || !currentFrame) return;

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
  }, [isPreviewOpen, closePreview, protoState, currentFrame, doc, allFrames]);

  // After-delay automatic trigger
  useEffect(() => {
    if (!isPreviewOpen || !protoState || !currentFrame) return;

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
  }, [isPreviewOpen, protoState?.currentFrameId, currentFrame, doc]);

  if (!isPreviewOpen) return null;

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

  const handleExpandToPresent = () => {
    closePreview();
    openPrototype();
  };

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

  // Calculate zoom scale to fit preview viewport
  const viewportWidth = size.width;
  const viewportHeight = size.height - 36; // minus header
  const frameWidth = currentFrame ? currentFrame.width : 800;
  const frameHeight = currentFrame ? currentFrame.height : 600;
  const fitScale = Math.min(
    1,
    Math.min(viewportWidth / Math.max(1, frameWidth), viewportHeight / Math.max(1, frameHeight))
  );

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

  const renderNode = (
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
        showHints={false}
        transitionType={transitionType === 'instant' ? 'smart-animate' : transitionType}
        transitionDuration={transitionDuration || 300}
        transitionEasing={transitionEasing || 'ease-out'}
        variables={protoState?.variables}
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
      className="glass-floating animate-vc-pop rounded-2xl flex flex-col overflow-hidden select-none"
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
        className="h-9 px-3 bg-ui-bg/75 border-b border-ui-border flex items-center justify-between cursor-grab active:cursor-grabbing shrink-0"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <WindowPlayIcon className="w-3.5 h-3.5 text-ui-accent shrink-0" />
          {allFrames.length >= 1 ? (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="flex items-center gap-1 min-w-0"
            >
              <select
                value={currentFrame?.id || allFrames[0].id}
                onMouseDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  handleSwitchFrame(e.target.value);
                  e.currentTarget.blur();
                }}
                className="bg-ui-panel/80 hover:bg-ui-hover border border-ui-border rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-ui-text outline-none cursor-pointer max-w-[140px] truncate transition-colors"
                title="Switch screen"
              >
                {allFrames.map((f) => (
                  <option key={f.id} value={f.id} className="bg-ui-panel text-ui-text">
                    {f.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-0.5 bg-ui-panel/80 border border-ui-border rounded-lg p-0.5 shrink-0">
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={handlePrevFrame}
                  disabled={allFrames.length <= 1}
                  title="Previous Screen (←)"
                  className="p-0.5 rounded-md hover:bg-ui-hover text-ui-muted hover:text-ui-text disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <span className="px-1 text-[10px] font-medium text-ui-muted tabular-nums">
                  {currentFrameIndex + 1} / {allFrames.length}
                </span>
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={handleNextFrame}
                  disabled={allFrames.length <= 1}
                  title="Next Screen (→)"
                  className="p-0.5 rounded-md hover:bg-ui-hover text-ui-muted hover:text-ui-text disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <span className="text-xs font-semibold text-ui-text truncate">
              {currentFrame ? `Preview · ${currentFrame.name}` : 'Preview'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-ui-muted">
          {/* Restart Button */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleRestart}
            className="p-1 hover:text-ui-text hover:bg-ui-hover rounded-md transition-colors"
            title="Restart Prototype (R)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Expand to Full Present */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleExpandToPresent}
            className="p-1 hover:text-ui-text hover:bg-ui-hover rounded-md transition-colors"
            title="Expand to Full Present (Ctrl+Alt+Enter)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {/* Close Button */}
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={closePreview}
            className="p-1 hover:text-ui-danger hover:bg-ui-hover rounded-md transition-colors"
            title="Close Preview (Esc / Shift+Space)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Frame Viewport */}
      <div className="flex-1 bg-[#121214] overflow-hidden flex items-center justify-center relative">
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
                            (child, childParentPos) => renderNode(child, childParentPos)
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
                      ...getNodeBackgroundStyle(currentFrame, '#ffffff'),
                      position: 'relative',
                      ...getFrameOverflowStyle(currentFrame),
                      cursor: currentFrame.interactions && currentFrame.interactions.length > 0 ? 'pointer' : 'default',
                      ...incomingStyle,
                    }}
                  >
                    {currentFrame.children &&
                      renderNodeListWithMasks(
                        currentFrame.children,
                        { x: currentFrame.x, y: currentFrame.y },
                        (child, childParentPos) => renderNode(child, childParentPos)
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
                          style={{
                            width: `${overlayFrame.width}px`,
                            height: `${overlayFrame.height}px`,
                            ...getNodeBackgroundStyle(overlayFrame, '#ffffff'),
                            ...getFrameOverflowStyle(overlayFrame),
                            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                            borderRadius: '8px',
                            ...contentPositionStyle,
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {overlayFrame.children &&
                            renderNodeListWithMasks(
                              overlayFrame.children,
                              { x: overlayFrame.x, y: overlayFrame.y },
                              (child, childParentPos) => renderNode(child, childParentPos)
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
};
