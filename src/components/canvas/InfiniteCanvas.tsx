import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { CanvasEngine, MarqueeSelection } from '../../core/canvas/CanvasEngine';
import { CoordinateTransform } from '../../core/canvas/CoordinateTransform';
import { TransformManager, HandleType, BoundingBox } from '../../core/canvas/TransformManager';
import { SnappingEngine } from '../../core/canvas/SnappingEngine';
import { VectorShapeRenderer } from '../../core/canvas/VectorShapeRenderer';
import { ContextMenu } from './ContextMenu';
import {
  SceneNode,
  VectorPoint,
  PolygonNode,
  StarNode,
  ArrowNode,
  LineNode,
  PathNode,
  TextNode,
  FrameNode,
  SectionNode,
  SliceNode,
} from '../../core/document/types';

export const InfiniteCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CanvasEngine | null>(null);

  const {
    document: doc,
    viewport,
    setViewport,
    activeTool,
    setActiveTool,
    selectedIds,
    setSelectedIds,
    hoveredId,
    setHoveredId,
    cursorWorldPos,
    setCursorPos,
    activeGuides,
    setActiveGuides,
    showRulers,
    snapToObjects,
    isDarkTheme,
    addNode,
    addSection,
    addSlice,
    updateNode,
    duplicateSelected,
    moveNodeToParent,
    commitHistory,
  } = useDocumentStore();

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  // Right-click Context Menu State (Figma Style)
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    worldX: number;
    worldY: number;
    targetNode: SceneNode | null;
  } | null>(null);

  const [editingTextNodeId, setEditingTextNodeId] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState<string>('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // In-canvas frame / section title rename on double-click
  const [editingTitleNodeId, setEditingTitleNodeId] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState<string>('');
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // Clear text editing when selection changes
  useEffect(() => {
    if (editingTextNodeId && !selectedIds.includes(editingTextNodeId)) {
      setEditingTextNodeId(null);
    }
    if (editingTitleNodeId && !selectedIds.includes(editingTitleNodeId)) {
      setEditingTitleNodeId(null);
    }
  }, [selectedIds, editingTextNodeId, editingTitleNodeId]);

  // Dragging and interaction state
  const isDraggingRef = useRef(false);
  const hasActuallyMovedRef = useRef(false);
  const isSpacePressedRef = useRef(false);
  const dragModeRef = useRef<
    | 'pan'
    | 'drag-nodes'
    | 'resize-nodes'
    | 'scale-nodes'
    | 'rotate-nodes'
    | 'create-shape'
    | 'pencil-draw'
    | 'marquee'
    | null
  >(null);
  const activeHandleRef = useRef<HandleType | null>(null);
  const dragStartScreenRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartWorldRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialBoundsRef = useRef<BoundingBox | null>(null);
  const initialNodesStateRef = useRef<
    Record<string, { x: number; y: number; width: number; height: number; rotation: number }>
  >({});
  const initialNodesFullSnapshotRef = useRef<SceneNode[]>([]);
  const [marquee, setMarquee] = useState<MarqueeSelection | null>(null);

  // Pen tool anchor points
  const [penPoints, setPenPoints] = useState<VectorPoint[]>([]);
  // Pencil tool freehand points
  const pencilPointsRef = useRef<{ x: number; y: number }[]>([]);
  const [activeDrawing, setActiveDrawing] = useState<{
    points: { x: number; y: number }[];
    isPencil?: boolean;
  } | null>(null);

  // Track Alt key for Figma distance measurements and duplication
  const [isAltPressed, setIsAltPressed] = useState(false);

  // Track spacebar for panning & keyboard shortcuts for Pen tool
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'Alt') {
        setIsAltPressed(true);
      }
      if (e.code === 'Space') {
        isSpacePressedRef.current = true;
        if (canvasRef.current) canvasRef.current.style.cursor = 'grab';
      } else if (e.key === 'Enter' || e.key === 'Escape') {
        // Finish Pen tool path
        if (activeTool === 'pen' && penPoints.length > 1) {
          finishPenPath(false);
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        setIsAltPressed(false);
      }
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        if (canvasRef.current) canvasRef.current.style.cursor = 'default';
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeTool, penPoints]);

  // Finish Pen Path
  const finishPenPath = (isClosed: boolean) => {
    if (penPoints.length < 2) {
      setPenPoints([]);
      setActiveDrawing(null);
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const pt of penPoints) {
      minX = Math.min(minX, pt.x);
      minY = Math.min(minY, pt.y);
      maxX = Math.max(maxX, pt.x);
      maxY = Math.max(maxY, pt.y);
    }

    // Normalize pen points to local coordinates so path moves 100% in sync with node.x and node.y
    const localPts = penPoints.map((pt) => ({
      ...pt,
      x: pt.x - minX,
      y: pt.y - minY,
      handleIn: pt.handleIn ? { x: pt.handleIn.x - minX, y: pt.handleIn.y - minY } : undefined,
      handleOut: pt.handleOut ? { x: pt.handleOut.x - minX, y: pt.handleOut.y - minY } : undefined,
    }));

    const svgPath = VectorShapeRenderer.pointsToSvgPath(localPts, isClosed);
    const newPathNode: PathNode = {
      id: `path_${Date.now()}`,
      name: `Vector ${activePage.nodes.length + 1}`,
      type: 'path',
      x: minX,
      y: minY,
      width: Math.max(10, maxX - minX),
      height: Math.max(10, maxY - minY),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      pathData: svgPath,
      points: localPts,
      isClosed,
      fills: isClosed
        ? [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 0.3, visible: true }]
        : [],
      strokes: [
        { id: 's1', color: '#0d99ff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true },
      ],
      effects: [],
    };

    addNode(newPathNode);
    setPenPoints([]);
    setActiveDrawing(null);
    setActiveTool('select');
  };

  // Initialize CanvasEngine
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new CanvasEngine(canvasRef.current);
    engineRef.current = engine;

    const resize = () => {
      if (!containerRef.current || !engineRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      engineRef.current.resize(clientWidth, clientHeight);
      engineRef.current.render(
        viewport,
        activePage.nodes,
        selectedIds,
        hoveredId,
        marquee,
        activeGuides,
        showRulers,
        cursorWorldPos,
        activeDrawing,
        isDarkTheme,
        isAltPressed
      );
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (containerRef.current) observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  // Re-render canvas whenever relevant store state changes
  useEffect(() => {
    if (!engineRef.current) return;
    engineRef.current.render(
      viewport,
      activePage.nodes,
      selectedIds,
      hoveredId,
      marquee,
      activeGuides,
      showRulers,
      cursorWorldPos,
      activeDrawing,
      isDarkTheme,
      isAltPressed
    );
  }, [
    viewport,
    activePage.nodes,
    selectedIds,
    hoveredId,
    marquee,
    activeGuides,
    showRulers,
    cursorWorldPos,
    activeDrawing,
    isDarkTheme,
    isAltPressed,
  ]);

  const findNodeRecursive = useCallback((nodes: SceneNode[], id: string): SceneNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNodeRecursive(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }, []);

  // Find deepest containing frame (supports nested frames, e.g. Sidebar inside Laptop · 1280)
  const findContainingFrame = useCallback(
    (x: number, y: number, width: number, height: number, excludeId?: string): SceneNode | null => {
      const cx = x + width / 2;
      const cy = y + height / 2;

      const searchInList = (nodes: SceneNode[]): SceneNode | null => {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node.visible || node.locked || node.id === excludeId) continue;

          if (node.type === 'frame') {
            const isInside =
              (cx >= node.x && cx <= node.x + node.width && cy >= node.y && cy <= node.y + node.height) ||
              (x >= node.x && x <= node.x + node.width && y >= node.y && y <= node.y + node.height);

            if (isInside) {
              if (node.children && node.children.length > 0) {
                const deeper = searchInList(node.children);
                if (deeper) return deeper;
              }
              return node;
            }
          } else if (node.children) {
            const deeper = searchInList(node.children);
            if (deeper) return deeper;
          }
        }
        return null;
      };

      return searchInList(activePage.nodes);
    },
    [activePage.nodes]
  );

  // Hit test nodes in world space with 100% Figma priority:
  // 1. Frame Title Header (highest priority: clicking title always selects the frame)
  // 2. Direct recursive hit test: checks child elements before parent containers!
  //    Allows instant direct selection of any layer (button, text, card, shape) inside any frame.
  // 3. Frame Borders check (fallback when clicking frame edge)
  const hitTest = useCallback(
    (worldX: number, worldY: number, _isDeepClick: boolean = false): SceneNode | null => {
      // 1. Frame / Section Title check across all frames (recursive) - Figma Parity
      const checkFrameTitles = (nodes: SceneNode[]): SceneNode | null => {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node.visible || node.locked) continue;
          if (
            node.type === 'frame' ||
            node.type === 'section' ||
            node.type === 'component' ||
            node.type === 'instance'
          ) {
            const fontWorldSize = 11 / Math.max(0.01, viewport.zoom);
            const titleWidth = Math.max(
              60 / Math.max(0.01, viewport.zoom),
              (node.name || (node.type === 'section' ? 'Section' : 'Frame')).length * fontWorldSize * 0.75 +
                20 / Math.max(0.01, viewport.zoom)
            );
            const titleHeight = 22 / Math.max(0.01, viewport.zoom);
            if (
              worldX >= node.x - 4 / Math.max(0.01, viewport.zoom) &&
              worldX <= node.x + titleWidth &&
              worldY >= node.y - titleHeight &&
              worldY <= node.y + 4 / Math.max(0.01, viewport.zoom)
            ) {
              return node;
            }
          }
          if (node.children) {
            const hit = checkFrameTitles(node.children);
            if (hit) return hit;
          }
        }
        return null;
      };

      const titleHit = checkFrameTitles(activePage.nodes);
      if (titleHit) return titleHit;

      // 2. Direct recursive hit test helper: child elements are checked before their parent containers!
      const hitTestList = (nodes: SceneNode[]): SceneNode | null => {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node.visible || node.locked) continue;

          // Inverse rotation coordinate mapping for rotated objects - 100% precision
          let testX = worldX;
          let testY = worldY;
          if (node.rotation) {
            const cx = node.x + node.width / 2;
            const cy = node.y + node.height / 2;
            const rad = (-node.rotation * Math.PI) / 180;
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            const dx = worldX - cx;
            const dy = worldY - cy;
            testX = cx + (dx * cos - dy * sin);
            testY = cy + (dx * sin + dy * cos);
          }

          const insideBounds =
            testX >= node.x &&
            testX <= node.x + node.width &&
            testY >= node.y &&
            testY <= node.y + node.height;

          // In Figma: A Group is a cohesive unit on canvas.
          // Single-click or drag on any element inside the group selects and moves the GROUP itself in lockstep.
          // Only if _isDeepClick (double tap / Ctrl+click) do we drill down into individual child layers!
          if (node.type === 'group') {
            if (node.children && node.children.length > 0) {
              const childHit = hitTestList(node.children);
              if (childHit) {
                return _isDeepClick ? childHit : node;
              }
            }
            if (insideBounds) return node;
            continue;
          }

          // If node has children (e.g. frame, section), check if a child was hit first
          if (node.children && node.children.length > 0) {
            const childHit = hitTestList(node.children);
            if (childHit) return childHit;
          }

          // Check if cursor is within node bounds
          if (insideBounds) {
            return node;
          }
        }
        return null;
      };

      const directHit = hitTestList(activePage.nodes);
      if (directHit) return directHit;

      // 3. Frame / Section Borders check (Figma standard: 4 edges pick the frame when clicking edge)
      const borderTolerance = Math.max(6, 8 / viewport.zoom);
      const checkFrameBorders = (nodes: SceneNode[]): SceneNode | null => {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const node = nodes[i];
          if (!node.visible || node.locked) continue;
          if (node.type === 'frame' || node.type === 'section' || node.type === 'component') {
            const onLeft =
              Math.abs(worldX - node.x) <= borderTolerance &&
              worldY >= node.y - borderTolerance &&
              worldY <= node.y + node.height + borderTolerance;
            const onRight =
              Math.abs(worldX - (node.x + node.width)) <= borderTolerance &&
              worldY >= node.y - borderTolerance &&
              worldY <= node.y + node.height + borderTolerance;
            const onTop =
              Math.abs(worldY - node.y) <= borderTolerance &&
              worldX >= node.x - borderTolerance &&
              worldX <= node.x + node.width + borderTolerance;
            const onBottom =
              Math.abs(worldY - (node.y + node.height)) <= borderTolerance &&
              worldX >= node.x - borderTolerance &&
              worldX <= node.x + node.width + borderTolerance;

            if (onLeft || onRight || onTop || onBottom) {
              return node;
            }
          }
          if (node.children) {
            const hit = checkFrameBorders(node.children);
            if (hit) return hit;
          }
        }
        return null;
      };

      return checkFrameBorders(activePage.nodes);
    },
    [activePage.nodes, viewport.zoom, selectedIds]
  );

  // Wheel event for smooth panning & zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (e.ctrlKey || e.metaKey) {
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      const nextVp = CoordinateTransform.zoomAtPoint(screenX, screenY, viewport, zoomFactor);
      setViewport(nextVp);
    } else {
      setViewport({
        panX: viewport.panX - e.deltaX,
        panY: viewport.panY - e.deltaY,
      });
    }
  };

  // Pointer Down
  const handlePointerDown = (e: React.PointerEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    dragStartScreenRef.current = { x: screenX, y: screenY };
    dragStartWorldRef.current = worldPoint;
    isDraggingRef.current = true;
    hasActuallyMovedRef.current = false;

    // Pan with Middle Click or Space bar or Hand tool
    if (e.button === 1 || e.buttons === 4 || activeTool === 'hand' || isSpacePressedRef.current) {
      dragModeRef.current = 'pan';
      return;
    }

    if (e.button !== 0) return;

    // Pencil Tool
    if (activeTool === 'pencil') {
      dragModeRef.current = 'pencil-draw';
      pencilPointsRef.current = [worldPoint];
      setActiveDrawing({ points: [worldPoint], isPencil: true });
      return;
    }

    // Pen Tool
    if (activeTool === 'pen') {
      // Check if clicking near the first point to close
      if (penPoints.length > 2) {
        const firstPt = penPoints[0];
        const distToStart = Math.hypot(worldPoint.x - firstPt.x, worldPoint.y - firstPt.y);
        if (distToStart < 12 / viewport.zoom) {
          finishPenPath(true);
          return;
        }
      }

      const nextPoints = [...penPoints, { x: Math.round(worldPoint.x), y: Math.round(worldPoint.y) }];
      setPenPoints(nextPoints);
      setActiveDrawing({ points: nextPoints, isPencil: false });
      return;
    }

    // Shape creation tools
    if (['rectangle', 'ellipse', 'polygon', 'star', 'line', 'arrow', 'frame', 'section', 'slice', 'text'].includes(activeTool)) {
      dragModeRef.current = 'create-shape';
      return;
    }

    // Select Tool: Transform Handles
    if (selectedIds.length > 0) {
      const selectedNodes = selectedIds
        .map((id) => findNodeRecursive(activePage.nodes, id))
        .filter((n): n is SceneNode => n !== null);
      const collectiveBounds = TransformManager.getCollectiveBounds(selectedNodes);

      if (collectiveBounds) {
        const rotation = selectedNodes.length === 1 ? selectedNodes[0].rotation || 0 : 0;
        const handleHit = TransformManager.hitTestHandle(
          worldPoint.x,
          worldPoint.y,
          collectiveBounds,
          viewport.zoom,
          8,
          rotation
        );

        if (handleHit) {
          activeHandleRef.current = handleHit;
          initialBoundsRef.current = collectiveBounds;

          const nodeMap: Record<string, { x: number; y: number; width: number; height: number; rotation: number }> = {};
          const collectPositions = (n: SceneNode) => {
            nodeMap[n.id] = { x: n.x, y: n.y, width: n.width, height: n.height, rotation: n.rotation || 0 };
            if (n.children) {
              for (const c of n.children) collectPositions(c);
            }
          };
          for (const n of selectedNodes) {
            collectPositions(n);
          }
          initialNodesStateRef.current = nodeMap;
          initialNodesFullSnapshotRef.current = JSON.parse(JSON.stringify(selectedNodes));

          if (handleHit === 'rot') {
            dragModeRef.current = 'rotate-nodes';
          } else if (activeTool === 'scale') {
            dragModeRef.current = 'scale-nodes';
          } else {
            dragModeRef.current = 'resize-nodes';
          }
          return;
        }
      }
    }

    // Commit any active inline text editing if clicking elsewhere
    if (editingTextNodeId) {
      const editingNode = findNodeRecursive(activePage.nodes, editingTextNodeId) as TextNode | null;
      if (editingNode) {
        updateNode(editingNode.id, { text: editingTextValue });
        commitHistory();
      }
      setEditingTextNodeId(null);
    }

    // Commit any active inline title editing if clicking elsewhere
    if (editingTitleNodeId) {
      const editingNode = findNodeRecursive(activePage.nodes, editingTitleNodeId);
      if (editingNode && editingTitleValue.trim()) {
        updateNode(editingNode.id, { name: editingTitleValue.trim() });
        commitHistory();
      }
      setEditingTitleNodeId(null);
    }

    // Select Tool: Hit test nodes
    const isDoubleClick = e.detail >= 2;
    const isDeepClick = e.ctrlKey || e.metaKey || isDoubleClick;
    const hit = hitTest(worldPoint.x, worldPoint.y, isDeepClick);
    if (hit) {
      if (hit.type === 'text' && isDoubleClick) {
        setEditingTextNodeId(hit.id);
        setEditingTextValue((hit as TextNode).text || '');
      } else if ((hit.type === 'frame' || hit.type === 'section') && isDoubleClick) {
        // Double-clicking frame/section title triggers inline title rename
        setEditingTitleNodeId(hit.id);
        setEditingTitleValue(hit.name || '');
      }
      dragModeRef.current = 'drag-nodes';
      const isAlreadySelected = selectedIds.includes(hit.id);

      let effectiveSelectedIds: string[];
      if (e.shiftKey) {
        effectiveSelectedIds = isAlreadySelected
          ? selectedIds.filter((id) => id !== hit.id)
          : [...selectedIds, hit.id];
        setSelectedIds(effectiveSelectedIds);
      } else if (!isAlreadySelected) {
        effectiveSelectedIds = [hit.id];
        setSelectedIds(effectiveSelectedIds);
      } else {
        effectiveSelectedIds = selectedIds;
      }

      // Figma Alt+Drag Duplication: holding Alt duplicates selected node(s) instantly and drags the copies
      if (e.altKey && effectiveSelectedIds.length > 0) {
        const clonedIds = duplicateSelected(0);
        if (clonedIds && clonedIds.length > 0) {
          effectiveSelectedIds = clonedIds;
        }
      }

      // Record initial positions of ONLY directly selected nodes
      // (DocumentStore.updateNode will automatically shift their children)
      const currentDocNodes =
        useDocumentStore.getState().document.pages.find((p) => p.id === activePage.id)?.nodes ||
        activePage.nodes;
      const nodeMap: Record<string, { x: number; y: number; width: number; height: number; rotation: number }> = {};
      for (const id of effectiveSelectedIds) {
        const n = findNodeRecursive(currentDocNodes, id);
        if (n) {
          nodeMap[n.id] = { x: n.x, y: n.y, width: n.width, height: n.height, rotation: n.rotation || 0 };
        }
      }
      initialNodesStateRef.current = nodeMap;

      const selectedNodeObjects = effectiveSelectedIds
        .map((id) => findNodeRecursive(currentDocNodes, id))
        .filter((n): n is SceneNode => n !== null);
      initialBoundsRef.current = TransformManager.getCollectiveBounds(selectedNodeObjects);
    } else {
      if (!e.shiftKey) setSelectedIds([]);
      dragModeRef.current = 'marquee';
      setMarquee({
        startX: screenX,
        startY: screenY,
        currentX: screenX,
        currentY: screenY,
      });
    }
  };

  // Pointer Move
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    setCursorPos(worldPoint);
    setIsAltPressed(e.altKey);

    if (!isDraggingRef.current) {
      if (canvasRef.current) {
        if (activeTool === 'hand' || isSpacePressedRef.current) {
          canvasRef.current.style.cursor = 'grab';
        } else if (activeTool === 'pen' || activeTool === 'pencil') {
          canvasRef.current.style.cursor = 'crosshair';
        } else if (['rectangle', 'ellipse', 'polygon', 'star', 'line', 'arrow', 'frame', 'section', 'slice', 'text'].includes(activeTool)) {
          canvasRef.current.style.cursor = 'crosshair';
        } else if (selectedIds.length > 0) {
          const selectedNodes = selectedIds
            .map((id) => findNodeRecursive(activePage.nodes, id))
            .filter((n): n is SceneNode => n !== null);
          const bounds = TransformManager.getCollectiveBounds(selectedNodes);
          const rotation = selectedNodes.length === 1 ? selectedNodes[0].rotation || 0 : 0;
          const handle = bounds
            ? TransformManager.hitTestHandle(worldPoint.x, worldPoint.y, bounds, viewport.zoom, 8, rotation)
            : null;

          if (handle) {
            canvasRef.current.style.cursor = TransformManager.getCursorForHandle(handle);
          } else {
            const hit = hitTest(worldPoint.x, worldPoint.y);
            canvasRef.current.style.cursor = hit ? 'move' : 'default';
          }
        } else {
          const hit = hitTest(worldPoint.x, worldPoint.y);
          canvasRef.current.style.cursor = hit ? 'move' : 'default';
        }
      }

      const hit = hitTest(worldPoint.x, worldPoint.y);
      setHoveredId(hit ? hit.id : null);
      return;
    }

    const deltaX = screenX - dragStartScreenRef.current.x;
    const deltaY = screenY - dragStartScreenRef.current.y;

    if (Math.hypot(deltaX, deltaY) > 3) {
      hasActuallyMovedRef.current = true;
    }

    if (dragModeRef.current === 'pan') {
      setViewport({
        panX: viewport.panX + deltaX,
        panY: viewport.panY + deltaY,
      });
      dragStartScreenRef.current = { x: screenX, y: screenY };
    } else if (dragModeRef.current === 'pencil-draw') {
      pencilPointsRef.current.push(worldPoint);
      setActiveDrawing({ points: [...pencilPointsRef.current], isPencil: true });
    } else if (dragModeRef.current === 'drag-nodes') {
      let worldDeltaX = deltaX / viewport.zoom;
      let worldDeltaY = deltaY / viewport.zoom;

      if (snapToObjects && initialBoundsRef.current) {
        const candidateBox = {
          x: initialBoundsRef.current.x + worldDeltaX,
          y: initialBoundsRef.current.y + worldDeltaY,
          width: initialBoundsRef.current.width,
          height: initialBoundsRef.current.height,
        };

        const snapResult = SnappingEngine.snap(
          candidateBox,
          activePage.nodes,
          selectedIds,
          viewport.zoom
        );

        worldDeltaX = snapResult.x - initialBoundsRef.current.x;
        worldDeltaY = snapResult.y - initialBoundsRef.current.y;
        setActiveGuides(snapResult.guides);
      } else {
        setActiveGuides([]);
      }

      for (const [id, initialPos] of Object.entries(initialNodesStateRef.current)) {
        updateNode(
          id,
          {
            x: Math.round(initialPos.x + worldDeltaX),
            y: Math.round(initialPos.y + worldDeltaY),
          },
          true
        );
      }
    } else if (dragModeRef.current === 'resize-nodes' && initialBoundsRef.current && activeHandleRef.current) {
      const worldDeltaX = deltaX / viewport.zoom;
      const worldDeltaY = deltaY / viewport.zoom;

      const newBounds = TransformManager.calculateResize(
        initialBoundsRef.current,
        activeHandleRef.current,
        worldDeltaX,
        worldDeltaY,
        e.shiftKey,
        e.altKey
      );

      const scaleX = newBounds.width / Math.max(1, initialBoundsRef.current.width);
      const scaleY = newBounds.height / Math.max(1, initialBoundsRef.current.height);

      for (const [id, initialPos] of Object.entries(initialNodesStateRef.current)) {
        const relOffsetX = initialPos.x - initialBoundsRef.current.x;
        const relOffsetY = initialPos.y - initialBoundsRef.current.y;

        updateNode(
          id,
          {
            x: Math.round(newBounds.x + relOffsetX * scaleX),
            y: Math.round(newBounds.y + relOffsetY * scaleY),
            width: Math.max(1, Math.round(initialPos.width * scaleX)),
            height: Math.max(1, Math.round(initialPos.height * scaleY)),
          },
          true
        );
      }
    } else if (dragModeRef.current === 'scale-nodes' && initialBoundsRef.current && activeHandleRef.current) {
      // Figma Scale Tool (K): Proportional scaling of dimensions, strokes, typography, and corner radius
      const worldDeltaX = deltaX / viewport.zoom;
      const worldDeltaY = deltaY / viewport.zoom;

      const newBounds = TransformManager.calculateResize(
        initialBoundsRef.current,
        activeHandleRef.current,
        worldDeltaX,
        worldDeltaY,
        true, // Always proportional in Scale tool
        e.altKey
      );

      const scale = newBounds.width / Math.max(1, initialBoundsRef.current.width);

      const scaleNodeRecursive = (initialNode: SceneNode, parentOrigX: number, parentOrigY: number) => {
        const relX = initialNode.x - parentOrigX;
        const relY = initialNode.y - parentOrigY;
        const updates: Partial<SceneNode> = {
          x: Math.round(newBounds.x + relX * scale),
          y: Math.round(newBounds.y + relY * scale),
          width: Math.max(1, Math.round(initialNode.width * scale)),
          height: Math.max(1, Math.round(initialNode.height * scale)),
        };

        // Proportional Stroke Scaling
        if (initialNode.strokes && initialNode.strokes.length > 0) {
          updates.strokes = initialNode.strokes.map((s) => ({
            ...s,
            width: Math.max(0.5, Math.round(s.width * scale * 10) / 10),
          }));
        }

        // Proportional Typography Scaling
        if (initialNode.type === 'text') {
          const tn = initialNode as TextNode;
          (updates as Partial<TextNode>).fontSize = Math.max(1, Math.round(tn.fontSize * scale));
          (updates as Partial<TextNode>).lineHeight = Math.max(1, Math.round(tn.lineHeight * scale));
        }

        // Proportional Corner Radius Scaling
        if ('cornerRadius' in initialNode && initialNode.cornerRadius !== undefined) {
          const cr = (initialNode as any).cornerRadius;
          if (typeof cr === 'number') {
            (updates as any).cornerRadius = Math.max(0, Math.round(cr * scale));
          } else if (Array.isArray(cr)) {
            (updates as any).cornerRadius = cr.map((r: number) => Math.max(0, Math.round(r * scale)));
          }
        }

        // Proportional Auto-Layout Padding and Spacing
        if (initialNode.type === 'frame') {
          const fn = initialNode as FrameNode;
          if (fn.itemSpacing !== undefined) {
            (updates as Partial<FrameNode>).itemSpacing = Math.round(fn.itemSpacing * scale);
          }
          if (typeof fn.padding === 'number') {
            (updates as Partial<FrameNode>).padding = Math.round(fn.padding * scale);
          } else if (Array.isArray(fn.padding)) {
            (updates as Partial<FrameNode>).padding = fn.padding.map((p) => Math.round(p * scale)) as [number, number, number, number];
          }
        }

        updateNode(initialNode.id, updates, true);

        if (initialNode.children) {
          for (const child of initialNode.children) {
            scaleNodeRecursive(child, parentOrigX, parentOrigY);
          }
        }
      };

      for (const rootNode of initialNodesFullSnapshotRef.current) {
        scaleNodeRecursive(rootNode, initialBoundsRef.current.x, initialBoundsRef.current.y);
      }
    } else if (dragModeRef.current === 'rotate-nodes' && initialBoundsRef.current) {
      const centerX = initialBoundsRef.current.x + initialBoundsRef.current.width / 2;
      const centerY = initialBoundsRef.current.y + initialBoundsRef.current.height / 2;
      const angle = TransformManager.calculateRotationAngle(
        centerX,
        centerY,
        worldPoint.x,
        worldPoint.y,
        e.shiftKey
      );

      for (const id of Object.keys(initialNodesStateRef.current)) {
        updateNode(id, { rotation: angle }, true);
      }
    } else if (dragModeRef.current === 'marquee') {
      setMarquee({
        startX: dragStartScreenRef.current.x,
        startY: dragStartScreenRef.current.y,
        currentX: screenX,
        currentY: screenY,
      });
    }
  };

  // Pointer Up
  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setActiveGuides([]);

    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    if (dragModeRef.current === 'pencil-draw') {
      const pts = pencilPointsRef.current;
      if (pts.length > 1) {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const pt of pts) {
          minX = Math.min(minX, pt.x);
          minY = Math.min(minY, pt.y);
          maxX = Math.max(maxX, pt.x);
          maxY = Math.max(maxY, pt.y);
        }

        const localPts = pts.map((pt) => ({ x: pt.x - minX, y: pt.y - minY }));
        const svgPath = VectorShapeRenderer.smoothPointsToSvgPath(localPts);
        const newPathNode: PathNode = {
          id: `pencil_${Date.now()}`,
          name: `Drawing ${activePage.nodes.length + 1}`,
          type: 'path',
          x: minX,
          y: minY,
          width: Math.max(10, maxX - minX),
          height: Math.max(10, maxY - minY),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          pathData: svgPath,
          points: localPts,
          fills: [],
          strokes: [
            { id: 's1', color: '#0d99ff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true },
          ],
          effects: [],
        };

        addNode(newPathNode);
      }
      pencilPointsRef.current = [];
      setActiveDrawing(null);
      setActiveTool('select');
    } else if (dragModeRef.current === 'create-shape') {
      const startW = dragStartWorldRef.current;
      const x = Math.min(startW.x, worldPoint.x);
      const y = Math.min(startW.y, worldPoint.y);
      const width = Math.max(20, Math.abs(worldPoint.x - startW.x));
      const height = Math.max(20, Math.abs(worldPoint.y - startW.y));

      const newId = `node_${Date.now()}`;
      // In Figma: newly drawn shapes inside a frame belong to that frame's children!
      const targetParent = findContainingFrame(x, y, width, height);
      const parentFrameId = targetParent ? targetParent.id : undefined;

      switch (activeTool) {
        case 'rectangle':
          addNode({
            id: newId,
            name: `Rectangle ${activePage.nodes.length + 1}`,
            type: 'rectangle',
            x,
            y,
            width,
            height,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            cornerRadius: 0,
            fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          }, parentFrameId);
          break;

        case 'ellipse':
          addNode({
            id: newId,
            name: `Ellipse ${activePage.nodes.length + 1}`,
            type: 'ellipse',
            x,
            y,
            width,
            height,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [{ id: 'f1', type: 'solid', color: '#10b981', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          }, parentFrameId);
          break;

        case 'polygon':
          addNode({
            id: newId,
            name: `Polygon ${activePage.nodes.length + 1}`,
            type: 'polygon',
            x,
            y,
            width,
            height,
            sides: 3,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [{ id: 'f1', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          }, parentFrameId);
          break;

        case 'star':
          addNode({
            id: newId,
            name: `Star ${activePage.nodes.length + 1}`,
            type: 'star',
            x,
            y,
            width,
            height,
            points: 5,
            innerRadiusRatio: 0.38,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [{ id: 'f1', type: 'solid', color: '#f59e0b', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          }, parentFrameId);
          break;

        case 'line':
          addNode({
            id: newId,
            name: `Line ${activePage.nodes.length + 1}`,
            type: 'line',
            x: startW.x,
            y: startW.y,
            width: worldPoint.x - startW.x,
            height: worldPoint.y - startW.y,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [],
            strokes: [{ id: 's1', color: '#ffffff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
            effects: [],
          }, parentFrameId);
          break;

        case 'arrow':
          addNode({
            id: newId,
            name: `Arrow ${activePage.nodes.length + 1}`,
            type: 'arrow',
            x: startW.x,
            y: startW.y,
            width: worldPoint.x - startW.x,
            height: worldPoint.y - startW.y,
            arrowSize: 14,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [],
            strokes: [{ id: 's1', color: '#0d99ff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
            effects: [],
          }, parentFrameId);
          break;

        case 'frame':
          addNode({
            id: newId,
            name: `Frame ${activePage.nodes.length + 1}`,
            type: 'frame',
            x,
            y,
            width,
            height,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            backgroundColor: '#ffffff',
            clipContent: true,
            isArtboard: true,
            children: [],
            fills: [],
            strokes: [],
            effects: [],
          }, parentFrameId);
          break;

        case 'section':
          addSection({ x, y, width, height });
          break;

        case 'slice':
          addSlice({ x, y, width, height });
          break;

        case 'text':
          addNode({
            id: newId,
            name: `Text ${activePage.nodes.length + 1}`,
            type: 'text',
            x,
            y,
            width: Math.max(120, width),
            height: Math.max(30, height),
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            text: 'Type something...',
            fontSize: 20,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            textAlign: 'left',
            letterSpacing: 0,
            lineHeight: 28,
            fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          }, parentFrameId);
          break;
      }
      setActiveTool('select');
    } else if (dragModeRef.current === 'drag-nodes') {
      if (hasActuallyMovedRef.current) {
        commitHistory();
        // Automatic reparenting ONLY when actually dragged across frame boundaries (matching Figma)
        for (const id of selectedIds) {
          const node = findNodeRecursive(activePage.nodes, id);
          if (node) {
            // Never reparent top-level artboards / device frames!
            if (node.type === 'frame' && (node as FrameNode).isArtboard) {
              continue;
            }
            // If the node's parent container is also selected, parent already manages hierarchy
            if (node.parentId && selectedIds.includes(node.parentId)) {
              continue;
            }
            // Children inside groups must NEVER be reparented by dragging!
            if (node.parentId) {
              const currentParent = findNodeRecursive(activePage.nodes, node.parentId);
              if (currentParent && currentParent.type === 'group') {
                continue;
              }
            }
            const containingFrame = findContainingFrame(node.x, node.y, node.width, node.height, node.id);
            // If already in this parent frame, maintain existing z-index! Never move to front on drag inside same frame
            if (node.parentId && containingFrame && node.parentId === containingFrame.id) {
              continue;
            }
            if (containingFrame && node.parentId !== containingFrame.id) {
              moveNodeToParent(node.id, containingFrame.id);
            } else if (!containingFrame && node.parentId) {
              moveNodeToParent(node.id, null);
            }
          }
        }
      }
    } else if (
      dragModeRef.current === 'resize-nodes' ||
      dragModeRef.current === 'scale-nodes' ||
      dragModeRef.current === 'rotate-nodes'
    ) {
      commitHistory();
    } else if (dragModeRef.current === 'marquee' && marquee) {
      const marqueeWorldStart = CoordinateTransform.screenToWorld(marquee.startX, marquee.startY, viewport);
      const marqueeWorldEnd = CoordinateTransform.screenToWorld(marquee.currentX, marquee.currentY, viewport);
      const marqueeBox = {
        x: Math.min(marqueeWorldStart.x, marqueeWorldEnd.x),
        y: Math.min(marqueeWorldStart.y, marqueeWorldEnd.y),
        width: Math.abs(marqueeWorldEnd.x - marqueeWorldStart.x),
        height: Math.abs(marqueeWorldEnd.y - marqueeWorldStart.y),
      };

      if (marqueeBox.width > 2 || marqueeBox.height > 2) {
        const selected = activePage.nodes.filter(
          (n) => n.visible && CoordinateTransform.intersects(marqueeBox, n)
        );
        setSelectedIds(selected.map((n) => n.id));
      }
      setMarquee(null);
    }

    dragModeRef.current = null;
    activeHandleRef.current = null;
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    const hit = hitTest(worldPoint.x, worldPoint.y, false);
    if (hit) {
      if (!selectedIds.includes(hit.id)) {
        setSelectedIds([hit.id]);
      }
    }

    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      worldX: Math.round(worldPoint.x),
      worldY: Math.round(worldPoint.y),
      targetNode: hit,
    });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    if (editingTextNodeId) return;

    // 1. If a container (frame/group) is already selected, drill down into its children!
    if (selectedIds.length === 1) {
      const selectedNode = findNodeRecursive(activePage.nodes, selectedIds[0]);
      if (selectedNode) {
        if (selectedNode.children && selectedNode.children.length > 0) {
          const findDeepestChildHit = (children: SceneNode[]): SceneNode | null => {
            for (let i = children.length - 1; i >= 0; i--) {
              const child = children[i];
              if (!child.visible || child.locked) continue;
              if (
                worldPoint.x >= child.x &&
                worldPoint.x <= child.x + child.width &&
                worldPoint.y >= child.y &&
                worldPoint.y <= child.y + child.height
              ) {
                if (child.children && child.children.length > 0) {
                  const deeper = findDeepestChildHit(child.children);
                  if (deeper) return deeper;
                }
                return child;
              }
            }
            return null;
          };

          const hitChild = findDeepestChildHit(selectedNode.children);
          if (hitChild) {
            setSelectedIds([hitChild.id]);
            if (hitChild.type === 'text') {
              setEditingTextNodeId(hitChild.id);
              setEditingTextValue((hitChild as TextNode).text || '');
            }
            return;
          }
        }

        // If selected node is a TextNode, double-click activates inline editing
        if (selectedNode.type === 'text') {
          if (
            worldPoint.x >= selectedNode.x &&
            worldPoint.x <= selectedNode.x + selectedNode.width &&
            worldPoint.y >= selectedNode.y &&
            worldPoint.y <= selectedNode.y + selectedNode.height
          ) {
            setEditingTextNodeId(selectedNode.id);
            setEditingTextValue((selectedNode as TextNode).text || '');
            return;
          }
        }
      }
    }

    // 2. If nothing selected or double-clicked outside current selection, deep hit test
    const deepHit = hitTest(worldPoint.x, worldPoint.y, true);
    if (deepHit) {
      setSelectedIds([deepHit.id]);
      if (deepHit.type === 'text') {
        setEditingTextNodeId(deepHit.id);
        setEditingTextValue((deepHit as TextNode).text || '');
      } else if (deepHit.type === 'frame' || deepHit.type === 'section') {
        setEditingTitleNodeId(deepHit.id);
        setEditingTitleValue(deepHit.name || '');
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      className="flex-1 relative overflow-hidden outline-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      {editingTextNodeId && (() => {
        const editingNode = findNodeRecursive(activePage.nodes, editingTextNodeId) as TextNode | null;
        if (!editingNode) return null;
        const screenPos = CoordinateTransform.worldToScreen(editingNode.x, editingNode.y, viewport);
        const screenWidth = Math.max(120, editingNode.width * viewport.zoom);
        const screenHeight = Math.max(30, editingNode.height * viewport.zoom);
        return (
          <textarea
            ref={textareaRef}
            autoFocus
            value={editingTextValue}
            style={{
              position: 'absolute',
              left: `${screenPos.x}px`,
              top: `${screenPos.y}px`,
              width: `${screenWidth}px`,
              height: `${screenHeight}px`,
              fontSize: `${Math.max(12, (editingNode.fontSize || 16) * viewport.zoom)}px`,
              fontFamily: editingNode.fontFamily || 'Inter, sans-serif',
              fontWeight: editingNode.fontWeight || 400,
              lineHeight: 1.2,
              color: editingNode.fills?.[0]?.color || '#ffffff',
              background: 'rgba(24, 24, 27, 0.95)',
              border: '2px solid #0c8ce9',
              borderRadius: '4px',
              outline: 'none',
              resize: 'none',
              padding: '2px 4px',
              zIndex: 40,
            }}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setEditingTextValue(e.target.value);
              updateNode(editingNode.id, { text: e.target.value }, true);
            }}
            onBlur={(e) => {
              updateNode(editingNode.id, { text: e.target.value });
              commitHistory();
              setEditingTextNodeId(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                e.preventDefault();
                (e.target as HTMLTextAreaElement).blur();
              }
            }}
          />
        );
      })()}
      {editingTitleNodeId && (() => {
        const editingNode = findNodeRecursive(activePage.nodes, editingTitleNodeId);
        if (!editingNode) return null;
        const fontWorldSize = 11 / Math.max(0.01, viewport.zoom);
        const titleHeightWorld = 22 / Math.max(0.01, viewport.zoom);
        const screenPos = CoordinateTransform.worldToScreen(editingNode.x, editingNode.y - titleHeightWorld, viewport);
        const screenWidth = Math.max(120, Math.min(320, (editingNode.name || '').length * 10 + 40));
        return (
          <input
            ref={titleInputRef}
            type="text"
            autoFocus
            value={editingTitleValue}
            style={{
              position: 'absolute',
              left: `${screenPos.x}px`,
              top: `${screenPos.y}px`,
              width: `${screenWidth}px`,
              height: '24px',
              fontSize: '11px',
              fontWeight: 600,
              fontFamily: 'Inter, -apple-system, sans-serif',
              color: '#ffffff',
              background: '#0c8ce9',
              border: '1px solid #ffffff',
              borderRadius: '4px',
              outline: 'none',
              padding: '2px 6px',
              zIndex: 45,
            }}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setEditingTitleValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (editingTitleValue.trim()) {
                  updateNode(editingNode.id, { name: editingTitleValue.trim() });
                  commitHistory();
                }
                setEditingTitleNodeId(null);
              } else if (e.key === 'Escape') {
                setEditingTitleNodeId(null);
              }
            }}
            onBlur={() => {
              if (editingTitleValue.trim()) {
                updateNode(editingNode.id, { name: editingTitleValue.trim() });
                commitHistory();
              }
              setEditingTitleNodeId(null);
            }}
          />
        );
      })()}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          worldX={contextMenu.worldX}
          worldY={contextMenu.worldY}
          targetNode={contextMenu.targetNode}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
};
