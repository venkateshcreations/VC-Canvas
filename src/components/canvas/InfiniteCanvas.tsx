import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { CanvasEngine, MarqueeSelection, CornerRadiusHandle, DraftShapePreview } from '../../core/canvas/CanvasEngine';
import { CoordinateTransform } from '../../core/canvas/CoordinateTransform';
import { TransformManager, HandleType, BoundingBox } from '../../core/canvas/TransformManager';
import { SnappingEngine } from '../../core/canvas/SnappingEngine';
import { VectorShapeRenderer } from '../../core/canvas/VectorShapeRenderer';
import { ContextMenu } from './ContextMenu';
import { InteractionDetailsModal } from '../prototype/InteractionDetailsModal';
import { PrototypeEngine } from '../../core/prototype/PrototypeEngine';
import { UIKitsLibrary } from '../../core/uikits/UIKitsLibrary';
import { ReadyComponentsCatalog } from '../../core/components/ReadyComponentsCatalog';
import {
  SceneNode,
  RectangleNode,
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
  PrototypeInteraction,
  ComponentNode,
  ComponentSetNode,
  ImageNode,
} from '../../core/document/types';

const CREATION_TOOLS = new Set<string>([
  'rectangle',
  'ellipse',
  'polygon',
  'star',
  'line',
  'arrow',
  'frame',
  'section',
  'slice',
  'text',
]);

// High-contrast crosshair SVG cursor (white stroke with dark outline) so it stays visible on dark & light canvases
const FIGMA_CROSSHAIR_CURSOR =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath d='M12 3v18M3 12h18' stroke='%23000000' stroke-width='3' stroke-linecap='round'/%3E%3Cpath d='M12 3v18M3 12h18' stroke='%23ffffff' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E") 12 12, crosshair`;

function computeDraftGeometry(
  tool: DraftShapePreview['tool'],
  startW: { x: number; y: number },
  worldPoint: { x: number; y: number },
  shiftKey: boolean,
  altKey: boolean
): { x: number; y: number; width: number; height: number } {
  const rawDx = worldPoint.x - startW.x;
  const rawDy = worldPoint.y - startW.y;

  if (tool === 'line' || tool === 'arrow') {
    let dx = rawDx;
    let dy = rawDy;
    if (shiftKey) {
      const dist = Math.hypot(rawDx, rawDy);
      const snappedAngle = Math.round(Math.atan2(rawDy, rawDx) / (Math.PI / 4)) * (Math.PI / 4);
      dx = Math.round(Math.cos(snappedAngle) * dist);
      dy = Math.round(Math.sin(snappedAngle) * dist);
    }
    return { x: startW.x, y: startW.y, width: dx, height: dy };
  }

  let dx = rawDx;
  let dy = rawDy;
  if (shiftKey) {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    dx = (dx >= 0 ? 1 : -1) * side;
    dy = (dy >= 0 ? 1 : -1) * side;
  }

  if (altKey) {
    const halfW = Math.abs(dx);
    const halfH = Math.abs(dy);
    return {
      x: startW.x - halfW,
      y: startW.y - halfH,
      width: halfW * 2,
      height: halfH * 2,
    };
  }

  const endX = startW.x + dx;
  const endY = startW.y + dy;
  return {
    x: Math.min(startW.x, endX),
    y: Math.min(startW.y, endY),
    width: Math.abs(dx),
    height: Math.abs(dy),
  };
}

function getPathNodeOffset(node: PathNode): { offsetX: number; offsetY: number } {
  let offsetX = node.x;
  let offsetY = node.y;
  if (node.points && node.points.length > 0) {
    let minPtX = Infinity;
    let minPtY = Infinity;
    for (const p of node.points) {
      if (p.x < minPtX) minPtX = p.x;
      if (p.y < minPtY) minPtY = p.y;
    }
    if (minPtX > 5 || minPtY > 5) {
      offsetX = node.x - minPtX;
      offsetY = node.y - minPtY;
    }
  }
  return { offsetX, offsetY };
}

function buildPathDataFromPoints(points: VectorPoint[], isClosed?: boolean): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (prev.handleOut && curr.handleIn) {
      d += ` C ${prev.handleOut.x} ${prev.handleOut.y} ${curr.handleIn.x} ${curr.handleIn.y} ${curr.x} ${curr.y}`;
    } else if (prev.handleOut) {
      d += ` Q ${prev.handleOut.x} ${prev.handleOut.y} ${curr.x} ${curr.y}`;
    } else if (curr.handleIn) {
      d += ` Q ${curr.handleIn.x} ${curr.handleIn.y} ${curr.x} ${curr.y}`;
    } else {
      d += ` L ${curr.x} ${curr.y}`;
    }
  }
  if (isClosed) {
    const last = points[points.length - 1];
    const first = points[0];
    if (last.handleOut && first.handleIn) {
      d += ` C ${last.handleOut.x} ${last.handleOut.y} ${first.handleIn.x} ${first.handleIn.y} ${first.x} ${first.y}`;
    }
    d += ' Z';
  }
  return d;
}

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
    addVariantToSelected,
    activeInspectorTab,
    addInteraction,
    updateInteraction,
    removeInteraction,
    selectedInteraction,
    setSelectedInteraction,
    activeInteractionModal,
    setActiveInteractionModal,
    showOutlines,
    showPixelGrid,
    snapToPixelGrid,
    editingPathNodeId,
    setEditingPathNodeId,
  } = useDocumentStore();

  const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];

  // Prototyping Interactive Wire Dragging
  const [isDraggingWire, setIsDraggingWire] = useState(false);
  const [wireSource, setWireSource] = useState<{ node: SceneNode; x: number; y: number } | null>(null);
  const [wireCurrent, setWireCurrent] = useState<{ x: number; y: number } | null>(null);
  const [wireHoveredTarget, setWireHoveredTarget] = useState<SceneNode | null>(null);

  const inProgressWire = isDraggingWire && wireSource && wireCurrent
    ? { from: { x: wireSource.x, y: wireSource.y }, to: wireCurrent }
    : null;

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

  const [eyedropperActive, setEyedropperActive] = useState(false);
  const [eyedropperSample, setEyedropperSample] = useState<{
    hex: string;
    screenX: number;
    screenY: number;
  } | null>(null);

  const [pasteToast, setPasteToast] = useState<string | null>(null);
  const [draftShape, setDraftShape] = useState<DraftShapePreview | null>(null);

  // Track Alt key, Spacebar pan, Zoom tool (Z), and Alt-duplication state
  const [isAltPressed, setIsAltPressed] = useState(false);
  const isSpacePressedRef = useRef(false);
  const isZoomPressedRef = useRef(false);
  const isAltDuplicatingRef = useRef(false);

  const getIdleCursor = useCallback(
    (altKey = false) => {
      if (eyedropperActive || CREATION_TOOLS.has(activeTool) || activeTool === 'pen' || activeTool === 'pencil') {
        return FIGMA_CROSSHAIR_CURSOR;
      }
      if (activeTool === 'hand' || isSpacePressedRef.current) {
        return 'grab';
      }
      if ((activeTool as string) === 'zoom' || isZoomPressedRef.current) {
        return altKey ? 'zoom-out' : 'zoom-in';
      }
      return 'default';
    },
    [activeTool, eyedropperActive]
  );

  // Sync canvas & container cursor immediately whenever activeTool or eyedropperActive changes
  useEffect(() => {
    const nextCursor = getIdleCursor(isAltPressed);
    if (canvasRef.current) canvasRef.current.style.cursor = nextCursor;
    if (containerRef.current) containerRef.current.style.cursor = nextCursor;
  }, [getIdleCursor, isAltPressed]);
  const pasteToastTimerRef = useRef<number | null>(null);
  const forcePasteIntoShapeRef = useRef(false);

  const showPasteToast = useCallback((message: string) => {
    setPasteToast(message);
    if (pasteToastTimerRef.current) {
      window.clearTimeout(pasteToastTimerRef.current);
    }
    pasteToastTimerRef.current = window.setTimeout(() => {
      setPasteToast(null);
      pasteToastTimerRef.current = null;
    }, 1800);
  }, []);

  const pasteImageIntoSelectedNodes = useCallback(
    (src: string): boolean => {
      const curStore = useDocumentStore.getState();
      const targetTypes = new Set([
        'rectangle',
        'ellipse',
        'polygon',
        'star',
        'path',
        'frame',
        'component',
        'instance',
        'image',
      ]);
      const selectedNodes = curStore.selectedIds
        .map((id) => curStore.findNode(id))
        .filter((n): n is SceneNode => n !== null && targetTypes.has(n.type));

      if (selectedNodes.length === 0) return false;

      VectorShapeRenderer.preloadImage(src);
      for (const node of selectedNodes) {
        if (node.type === 'image') {
          curStore.updateNode(node.id, { src } as Partial<ImageNode>);
        } else {
          const imageFill = {
            id: `f_img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            type: 'image' as const,
            imageUrl: src,
            opacity: 1,
            visible: true,
          };
          const otherFills = (node.fills || []).filter((f) => f.type !== 'image');
          curStore.updateNode(node.id, { fills: [...otherFills, imageFill] });
        }
      }
      curStore.commitHistory();
      showPasteToast('Image pasted into selected layer');
      return true;
    },
    [showPasteToast]
  );

  // Escape key handler: cancels active wire dragging, eyedropper, or closes interaction modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (eyedropperActive) {
          e.stopPropagation();
          e.preventDefault();
          setEyedropperActive(false);
          setEyedropperSample(null);
          if (canvasRef.current) canvasRef.current.style.cursor = 'default';
          return;
        }
        if (isDraggingWire) {
          e.stopPropagation();
          e.preventDefault();
          setIsDraggingWire(false);
          setWireSource(null);
          setWireCurrent(null);
          setWireHoveredTarget(null);
          return;
        }
        if (activeInteractionModal) {
          e.stopPropagation();
          e.preventDefault();
          setActiveInteractionModal(null);
          return;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [eyedropperActive, isDraggingWire, activeInteractionModal, setActiveInteractionModal]);

  // Automatically close interaction modal if selected element changes
  useEffect(() => {
    if (activeInteractionModal && !selectedIds.includes(activeInteractionModal.sourceNodeId)) {
      setActiveInteractionModal(null);
    }
  }, [selectedIds, activeInteractionModal, setActiveInteractionModal]);

  // Dragging and interaction state
  const isDraggingRef = useRef(false);
  const hasActuallyMovedRef = useRef(false);
  const dragModeRef = useRef<
    | 'pan'
    | 'drag-nodes'
    | 'resize-nodes'
    | 'scale-nodes'
    | 'rotate-nodes'
    | 'corner-radius'
    | 'create-shape'
    | 'pencil-draw'
    | 'marquee'
    | 'zoom-marquee'
    | 'edit-vertex'
    | null
  >(null);
  const editingVertexRef = useRef<{
    nodeId: string;
    pointIndex: number;
    initialPoints: VectorPoint[];
    isClosed?: boolean;
  } | null>(null);
  const activeHandleRef = useRef<HandleType | null>(null);
  const dragStartScreenRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartWorldRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prevPointerScreenRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prevPointerWorldRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cornerRadiusDragRef = useRef<{
    nodeId: string;
    cornerIndex: 0 | 1 | 2 | 3;
    initialRadii: [number, number, number, number];
    maxRadius: number;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
  } | null>(null);
  const [cornerRadiusTooltip, setCornerRadiusTooltip] = useState<{
    x: number;
    y: number;
    radius: number;
  } | null>(null);
  const initialBoundsRef = useRef<BoundingBox | null>(null);
  const initialRotationPointerAngleRef = useRef<number>(0);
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

  // Track spacebar for panning & keyboard shortcuts for Pen tool, Zoom (Z), and Eyedropper
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (['INPUT', 'TEXTAREA'].includes(target?.tagName || '') || target?.isContentEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.altKey && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        e.stopPropagation();
        forcePasteIntoShapeRef.current = true;
        window.setTimeout(() => {
          forcePasteIntoShapeRef.current = false;
        }, 400);

        (async () => {
          try {
            // 1. Electron native clipboard (works reliably in packaged .exe)
            const electronAPI = (window as any).electronAPI;
            if (electronAPI?.readClipboardImage) {
              const res = await electronAPI.readClipboardImage();
              if (res?.success && res.dataUrl) {
                pasteImageIntoSelectedNodes(res.dataUrl);
                return;
              }
            }

            // 2. Internal canvas clipboard (if user copied an ImageNode or image-filled shape on canvas)
            const curStore = useDocumentStore.getState();
            if (curStore.clipboard && curStore.clipboard.length > 0) {
              const clipImg = curStore.clipboard.find((n) => n.type === 'image' && (n as any).src);
              if (clipImg) {
                pasteImageIntoSelectedNodes((clipImg as any).src);
                return;
              }
              const clipFillImg = curStore.clipboard
                .flatMap((n) => n.fills || [])
                .find((f) => f.type === 'image' && f.imageUrl);
              if (clipFillImg?.imageUrl) {
                pasteImageIntoSelectedNodes(clipFillImg.imageUrl);
                return;
              }
            }

            // 3. Browser Web Clipboard API fallback
            if (navigator.clipboard && navigator.clipboard.read) {
              const items = await navigator.clipboard.read();
              for (const item of items) {
                const imageType = item.types.find((t) => t.startsWith('image/'));
                if (imageType) {
                  const blob = await item.getType(imageType);
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      pasteImageIntoSelectedNodes(reader.result);
                    }
                  };
                  reader.readAsDataURL(blob);
                  return;
                }
              }
            }
            if (navigator.clipboard && navigator.clipboard.readText) {
              const text = (await navigator.clipboard.readText()).trim();
              if (text.startsWith('data:image/')) {
                pasteImageIntoSelectedNodes(text);
                return;
              } else if (text.startsWith('<svg') && text.includes('</svg>')) {
                pasteImageIntoSelectedNodes(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
                return;
              } else if (/^https?:\/\/.+\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(text)) {
                pasteImageIntoSelectedNodes(text);
                return;
              }
            }
            // 4. Fallback to native image picker if clipboard has no image
            if (electronAPI?.pickImageFile) {
              const picked = await electronAPI.pickImageFile();
              if (picked?.success && picked.dataUrl) {
                pasteImageIntoSelectedNodes(picked.dataUrl);
                return;
              }
            }
            showPasteToast('No image found in clipboard');
          } catch {
            const fallbackApi = (window as any).electronAPI;
            if (fallbackApi?.pickImageFile) {
              const picked = await fallbackApi.pickImageFile();
              if (picked?.success && picked.dataUrl) {
                pasteImageIntoSelectedNodes(picked.dataUrl);
                return;
              }
            }
            showPasteToast('No image found in clipboard');
          }
        })();
        return;
      }

      if (e.key === 'Alt') {
        setIsAltPressed(true);
        if (canvasRef.current && !eyedropperActive && (isZoomPressedRef.current || (activeTool as string) === 'zoom')) {
          canvasRef.current.style.cursor = 'zoom-out';
        }
      }
      if (e.code === 'KeyZ' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        isZoomPressedRef.current = true;
        if (canvasRef.current && !eyedropperActive && !isSpacePressedRef.current) {
          canvasRef.current.style.cursor = e.altKey ? 'zoom-out' : 'zoom-in';
        }
      }
      if ((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setEyedropperActive((prev) => {
          if (prev) {
            setEyedropperSample(null);
            if (canvasRef.current) canvasRef.current.style.cursor = 'default';
          } else {
            if (canvasRef.current) canvasRef.current.style.cursor = 'crosshair';
          }
          return !prev;
        });
        return;
      }
      if (e.code === 'Space') {
        isSpacePressedRef.current = true;
        if (canvasRef.current && !eyedropperActive) canvasRef.current.style.cursor = 'grab';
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
        if (canvasRef.current && !eyedropperActive && (isZoomPressedRef.current || (activeTool as string) === 'zoom')) {
          canvasRef.current.style.cursor = 'zoom-in';
        }
      }
      if (e.code === 'KeyZ') {
        isZoomPressedRef.current = false;
        if (canvasRef.current && !eyedropperActive) {
          canvasRef.current.style.cursor = getIdleCursor(e.altKey);
        }
      }
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        if (canvasRef.current && !eyedropperActive) {
          canvasRef.current.style.cursor = getIdleCursor(e.altKey);
        }
      }
    };
    const handleWindowBlur = () => {
      isZoomPressedRef.current = false;
      isSpacePressedRef.current = false;
      setIsAltPressed(false);
      if (canvasRef.current && !eyedropperActive) {
        canvasRef.current.style.cursor = getIdleCursor(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [activeTool, penPoints, eyedropperActive, pasteImageIntoSelectedNodes, getIdleCursor]);

  // Unified helper to place an image on the canvas at world coordinates
  const addImageToCanvas = useCallback(
    (
      src: string,
      naturalW: number,
      naturalH: number,
      name = 'Image',
      worldX?: number,
      worldY?: number,
      targetParentId?: string,
      offsetIdx = 0
    ) => {
      const store = useDocumentStore.getState();
      const zoom = store.viewport.zoom || 1;
      const maxDim = 800;
      let w = naturalW || 400;
      let h = naturalH || 300;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }

      // Default to center of screen in world coordinates if not provided
      const finalWorldX =
        worldX !== undefined
          ? Math.round(worldX - w / 2 + offsetIdx * 24)
          : Math.round(-store.viewport.panX / zoom + (window.innerWidth / 2) / zoom - w / 2);
      const finalWorldY =
        worldY !== undefined
          ? Math.round(worldY - h / 2 + offsetIdx * 24)
          : Math.round(-store.viewport.panY / zoom + (window.innerHeight / 2) / zoom - h / 2);

      const newId = `img_${Date.now()}_${offsetIdx}_${Math.random().toString(36).substring(2, 6)}`;
      const imageNode: ImageNode = {
        id: newId,
        name,
        type: 'image',
        parentId: targetParentId,
        x: finalWorldX,
        y: finalWorldY,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        src,
        fills: [],
        strokes: [],
        effects: [],
      };
      store.addNode(imageNode, targetParentId);
      store.setSelectedIds([newId]);
    },
    []
  );

  // Global Clipboard Paste & Window Drag/Drop Protection
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return;
      }

      const store = useDocumentStore.getState();
      const zoom = store.viewport.zoom || 1;

      let targetX = Math.round(-store.viewport.panX / zoom + (window.innerWidth / 2) / zoom);
      let targetY = Math.round(-store.viewport.panY / zoom + (window.innerHeight / 2) / zoom);
      let targetParentId: string | undefined = undefined;

      if (store.selectedIds.length === 1) {
        const sel = store.findNode(store.selectedIds[0]);
        if (sel && sel.type === 'frame') {
          targetParentId = sel.id;
          targetX = Math.round(sel.x + sel.width / 2);
          targetY = Math.round(sel.y + sel.height / 2);
        } else if (sel && sel.parentId) {
          const parent = store.findNode(sel.parentId);
          if (parent && parent.type === 'frame') {
            targetParentId = parent.id;
            targetX = Math.round(sel.x + 24);
            targetY = Math.round(sel.y + 24);
          }
        }
      }

      const applyOrInsertPastedImage = (
        src: string,
        naturalW: number,
        naturalH: number,
        label: string
      ) => {
        if (forcePasteIntoShapeRef.current) {
          forcePasteIntoShapeRef.current = false;
          if (pasteImageIntoSelectedNodes(src)) {
            return;
          }
        }

        const curStore = useDocumentStore.getState();
        const fillableTypes = ['rectangle', 'ellipse', 'polygon', 'star', 'path'];
        const selectedNodes = curStore.selectedIds
          .map((id) => curStore.findNode(id))
          .filter((n): n is SceneNode => n !== null);

        const targetShapes = selectedNodes.filter(
          (n) =>
            fillableTypes.includes(n.type) ||
            n.type === 'image' ||
            (n.type === 'frame' && !(n as FrameNode).isArtboard && Boolean(n.parentId))
        );

        if (targetShapes.length > 0) {
          VectorShapeRenderer.preloadImage(src);
          for (const shape of targetShapes) {
            if (shape.type === 'image') {
              curStore.updateNode(shape.id, { src } as any);
            } else {
              const imageFill = {
                id: `f_img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                type: 'image' as const,
                imageUrl: src,
                opacity: 1,
                visible: true,
              };
              const otherFills = (shape.fills || []).filter((f) => f.type !== 'image');
              curStore.updateNode(shape.id, { fills: [...otherFills, imageFill] });
            }
          }
          curStore.commitHistory();
          showPasteToast('Image pasted into selected layer');
          return;
        }

        addImageToCanvas(src, naturalW, naturalH, label, targetX, targetY, targetParentId);
      };

      if (e.clipboardData) {
        // 1. Image items (Copy Image from Browser, Win+Shift+S, Photoshop, etc.)
        const items = e.clipboardData.items;
        if (items && items.length > 0) {
          for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.type.startsWith('image/')) {
              e.preventDefault();
              const file = item.getAsFile();
              if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  const base64 = event.target?.result as string;
                  const img = new Image();
                  img.onload = () =>
                    applyOrInsertPastedImage(base64, img.naturalWidth || img.width, img.naturalHeight || img.height, file.name || 'Pasted Image');
                  img.onerror = () =>
                    applyOrInsertPastedImage(base64, 400, 300, file.name || 'Pasted Image');
                  img.src = base64;
                };
                reader.readAsDataURL(file);
              }
              return;
            }
          }
        }

        // 2. Files list in clipboard
        if (e.clipboardData.files && e.clipboardData.files.length > 0) {
          const file = e.clipboardData.files[0];
          if (file.type.startsWith('image/') || /\.(png|jpe?g|svg|webp|gif|bmp|avif|ico|tiff)$/i.test(file.name)) {
            e.preventDefault();
            const reader = new FileReader();
            reader.onload = (event) => {
              const base64 = event.target?.result as string;
              const img = new Image();
              img.onload = () =>
                applyOrInsertPastedImage(base64, img.naturalWidth || img.width, img.naturalHeight || img.height, file.name || 'Pasted Image');
              img.onerror = () =>
                applyOrInsertPastedImage(base64, 400, 300, file.name || 'Pasted Image');
              img.src = base64;
            };
            reader.readAsDataURL(file);
            return;
          }
        }

        // 3. SVG markup in text
        const text = e.clipboardData.getData('text/plain');
        if (text && text.trim().startsWith('<svg') && text.trim().includes('</svg>')) {
          e.preventDefault();
          applyOrInsertPastedImage(
            `data:image/svg+xml;utf8,${encodeURIComponent(text.trim())}`,
            120,
            120,
            'Pasted SVG'
          );
          return;
        }

        // 4. HTML containing <img src="..."> or <svg>...</svg> (browser / Figma copy)
        const html = e.clipboardData.getData('text/html');
        if (html) {
          const svgMatch = html.match(/<svg[\s\S]*?<\/svg>/i);
          if (svgMatch && svgMatch[0]) {
            e.preventDefault();
            applyOrInsertPastedImage(
              `data:image/svg+xml;utf8,${encodeURIComponent(svgMatch[0])}`,
              120,
              120,
              'Pasted Figma Vector'
            );
            return;
          }
          const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
          if (match && match[1]) {
            e.preventDefault();
            const imgSrc = match[1];
            const img = new Image();
            img.onload = () =>
              applyOrInsertPastedImage(imgSrc, img.naturalWidth || img.width, img.naturalHeight || img.height, 'Pasted Image');
            img.onerror = () =>
              applyOrInsertPastedImage(imgSrc, 400, 300, 'Pasted Image');
            img.src = imgSrc;
            return;
          }
        }

        // 5. Plain text image URL or Data URI (Copy Image Address / Link)
        if (
          text &&
          (/^https?:\/\/.*\.(png|jpe?g|webp|gif|svg|avif|ico)(\?.*)?$/i.test(text.trim()) ||
            text.trim().startsWith('data:image/') ||
            /^https?:\/\/(images\.unsplash\.com|cdn\.|i\.imgur\.com|media\.|images\.).+/i.test(text.trim()))
        ) {
          e.preventDefault();
          const imgSrc = text.trim();
          const img = new Image();
          img.onload = () =>
            applyOrInsertPastedImage(imgSrc, img.naturalWidth || img.width, img.naturalHeight || img.height, 'Pasted Image');
          img.onerror = () =>
            applyOrInsertPastedImage(imgSrc, 400, 300, 'Pasted Image');
          img.src = imgSrc;
          return;
        }
      }

      // 6. Internal canvas nodes
      if (store.clipboard && store.clipboard.length > 0) {
        e.preventDefault();
        store.pasteAt(targetX, targetY, targetParentId);
        return;
      }
    };

    // Global dragenter & dragover handler to prevent browser's forbidden 🚫 cursor
    const handleGlobalDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    // Unified drop handler for OS files, images from other browser tabs, and library components
    const handleGlobalDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = containerRef.current?.getBoundingClientRect();
      const screenX = rect ? e.clientX - rect.left : e.clientX;
      const screenY = rect ? e.clientY - rect.top : e.clientY;
      const store = useDocumentStore.getState();
      const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, store.viewport);
      const activePage = store.document.pages.find((p) => p.id === store.document.activePageId) || store.document.pages[0];

      // Check if dropped inside a frame
      const targetFrame = (activePage.nodes || []).find(
        (n) =>
          n.type === 'frame' &&
          worldPoint.x >= n.x &&
          worldPoint.x <= n.x + n.width &&
          worldPoint.y >= n.y &&
          worldPoint.y <= n.y + n.height
      ) as FrameNode | undefined;

      // 1. Files dropped from Windows Explorer, Desktop, or Chrome Downloads shelf
      const files: File[] = [];
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        files.push(...Array.from(e.dataTransfer.files));
      } else if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
        for (let i = 0; i < e.dataTransfer.items.length; i++) {
          const item = e.dataTransfer.items[i];
          if (item.kind === 'file') {
            const f = item.getAsFile();
            if (f) files.push(f);
          }
        }
      }

      if (files.length > 0) {
        files.forEach((file, index) => {
          const isProjectFile = /\.(vccanvas|canvasforge|cf|json)$/i.test(file.name);
          if (isProjectFile) {
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const parsed = JSON.parse(String(reader.result || ''));
                if (parsed && Array.isArray(parsed.pages)) {
                  store.loadProject(parsed);
                  showPasteToast(`Opened project: ${file.name}`);
                }
              } catch (err) {
                console.warn('Failed to open dropped project file:', err);
              }
            };
            reader.readAsText(file);
            return;
          }

          const isImg =
            file.type.startsWith('image/') ||
            /\.(png|jpe?g|svg|webp|gif|bmp|avif|ico|tiff)(\?.*)?$/i.test(file.name) ||
            (!file.type && file.size > 0);

          if (isImg) {
            const reader = new FileReader();
            reader.onload = () => {
              const result = reader.result as string;
              const img = new Image();
              const fileName = file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Dropped Image';
              img.onload = () =>
                addImageToCanvas(
                  result,
                  img.naturalWidth || img.width,
                  img.naturalHeight || img.height,
                  fileName,
                  worldPoint.x,
                  worldPoint.y,
                  targetFrame?.id,
                  index
                );
              img.onerror = () =>
                addImageToCanvas(result, 400, 300, fileName, worldPoint.x, worldPoint.y, targetFrame?.id, index);
              img.src = result;
            };
            reader.readAsDataURL(file);
          }
        });
        return;
      }

      // 2. Dragged image from another browser window / web page
      const uriList = e.dataTransfer?.getData('text/uri-list');
      const html = e.dataTransfer?.getData('text/html');
      const text = e.dataTransfer?.getData('text/plain');
      let draggedImgUrl: string | null = null;

      if (uriList) {
        const firstLine = uriList.split('\n')[0].trim();
        if (firstLine.startsWith('http') || firstLine.startsWith('data:image/') || firstLine.startsWith('blob:')) {
          draggedImgUrl = firstLine;
        }
      }
      if (!draggedImgUrl && html) {
        const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (match && match[1]) {
          draggedImgUrl = match[1];
        }
      }
      if (!draggedImgUrl && text && (text.trim().startsWith('http') || text.trim().startsWith('data:image/'))) {
        draggedImgUrl = text.trim();
      }

      if (draggedImgUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          let finalSrc = draggedImgUrl!;
          try {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth || img.width;
            c.height = img.naturalHeight || img.height;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              finalSrc = c.toDataURL('image/png');
            }
          } catch {
            finalSrc = draggedImgUrl!;
          }
          addImageToCanvas(
            finalSrc,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            'Web Image',
            worldPoint.x,
            worldPoint.y,
            targetFrame?.id
          );
        };
        img.onerror = () =>
          addImageToCanvas(draggedImgUrl!, 400, 300, 'Web Image', worldPoint.x, worldPoint.y, targetFrame?.id);
        img.src = draggedImgUrl;
        return;
      }

      // 3. UI kit component drop
      const uiKitData = e.dataTransfer?.getData('application/canvasforge-ui-kit');
      if (uiKitData) {
        try {
          const parsed = JSON.parse(uiKitData);
          const kit = UIKitsLibrary.getKitById(parsed.kitId);
          const comp = kit?.components.find((c) => c.id === parsed.componentId);
          if (comp) {
            const node = comp.createNode(Math.round(worldPoint.x), Math.round(worldPoint.y));
            store.addNode(node, targetFrame?.id);
            store.setSelectedIds([node.id]);
            return;
          }
        } catch (err) {
          console.error('Failed to parse dropped UI kit component:', err);
        }
      }

      // 3b. Ready-to-use Auto-Layout component drop
      const readyCompId = e.dataTransfer?.getData('application/canvasforge-ready-component');
      if (readyCompId) {
        const comp = ReadyComponentsCatalog.getComponentById(readyCompId);
        if (comp) {
          const node = comp.createNode(Math.round(worldPoint.x), Math.round(worldPoint.y));
          store.addNode(node, targetFrame?.id);
          store.setSelectedIds([node.id]);
          store.commitHistory();
          return;
        }
      }

      // 4. Component from local library drop
      const componentId = e.dataTransfer?.getData('application/canvasforge-component');
      if (componentId) {
        store.insertComponentInstance(componentId, {
          x: Math.round(worldPoint.x),
          y: Math.round(worldPoint.y),
        });
        return;
      }
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('dragenter', handleGlobalDragOver);
    window.addEventListener('dragover', handleGlobalDragOver);
    window.addEventListener('drop', handleGlobalDrop);

    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('dragenter', handleGlobalDragOver);
      window.removeEventListener('dragover', handleGlobalDragOver);
      window.removeEventListener('drop', handleGlobalDrop);
    };
  }, [addImageToCanvas]);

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
        isAltPressed,
        inProgressWire,
        activeInspectorTab === 'prototype',
        selectedInteraction,
        draftShape,
        showOutlines,
        showPixelGrid,
        editingPathNodeId,
        activeTool
      );
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (containerRef.current) observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [activeInspectorTab, selectedInteraction, showOutlines, showPixelGrid, editingPathNodeId, activeTool]);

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
      isAltPressed,
      inProgressWire,
      activeInspectorTab === 'prototype',
      selectedInteraction,
      draftShape,
      showOutlines,
      showPixelGrid,
      editingPathNodeId,
      activeTool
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
    inProgressWire,
    activeInspectorTab,
    selectedInteraction,
    draftShape,
    showOutlines,
    showPixelGrid,
    editingPathNodeId,
    activeTool,
  ]);

  // Immediately repaint canvas whenever any asynchronous image/SVG finishes loading
  useEffect(() => {
    VectorShapeRenderer.onImageLoaded = () => {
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
        isAltPressed,
        inProgressWire,
        activeInspectorTab === 'prototype',
        selectedInteraction,
        draftShape,
        showOutlines,
        showPixelGrid,
        editingPathNodeId,
        activeTool
      );
    };
    return () => {
      VectorShapeRenderer.onImageLoaded = undefined;
    };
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
    inProgressWire,
    activeInspectorTab,
    selectedInteraction,
    draftShape,
    showOutlines,
    showPixelGrid,
    editingPathNodeId,
    activeTool,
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

  const findContainingFrameOfNode = useCallback((nodes: SceneNode[], targetId: string): FrameNode | null => {
    for (const node of nodes) {
      if (node.type === 'frame') {
        const contains = (n: SceneNode): boolean => {
          if (n.id === targetId) return true;
          return (n.children || []).some(contains);
        };
        if (contains(node)) return node as FrameNode;
      } else if (node.children) {
        const found = findContainingFrameOfNode(node.children, targetId);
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
            node.type === 'component-set' ||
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

      const titleHit = _isDeepClick ? null : checkFrameTitles(activePage.nodes);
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
          if (node.type === 'frame' || node.type === 'section' || node.type === 'component' || node.type === 'component-set') {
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
  const hitTestCornerRadiusHandle = useCallback(
    (worldX: number, worldY: number, node: SceneNode): CornerRadiusHandle | null => {
      const handles = CanvasEngine.getCornerRadiusHandles(node, viewport.zoom);
      if (handles.length === 0) return null;
      const hitRadius = 8 / Math.max(0.01, viewport.zoom);
      for (const h of handles) {
        if (Math.hypot(worldX - h.x, worldY - h.y) <= hitRadius) {
          return h;
        }
      }
      return null;
    },
    [viewport.zoom]
  );

  const sampleCanvasHex = useCallback((screenX: number, screenY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const dpr = window.devicePixelRatio || 1;
    const px = Math.max(0, Math.min(canvas.width - 1, Math.round(screenX * dpr)));
    const py = Math.max(0, Math.min(canvas.height - 1, Math.round(screenY * dpr)));
    const pixel = ctx.getImageData(px, py, 1, 1).data;
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(pixel[0])}${toHex(pixel[1])}${toHex(pixel[2])}`.toUpperCase();
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    dragStartScreenRef.current = { x: screenX, y: screenY };
    dragStartWorldRef.current = worldPoint;
    prevPointerScreenRef.current = { x: screenX, y: screenY };
    prevPointerWorldRef.current = worldPoint;

    if (eyedropperActive) {
      isDraggingRef.current = false;
      if (e.button === 0) {
        const hex = sampleCanvasHex(screenX, screenY) || eyedropperSample?.hex;
        if (hex && selectedIds.length > 0) {
          for (const id of selectedIds) {
            const targetNode = findNodeRecursive(activePage.nodes, id);
            if (!targetNode) continue;
            const existingFills = targetNode.fills || [];
            const updatedFills =
              existingFills.length > 0
                ? [{ ...existingFills[0], type: 'solid' as const, color: hex, visible: true }, ...existingFills.slice(1)]
                : [{ id: `fill_${Date.now()}`, type: 'solid' as const, color: hex, opacity: 1, visible: true }];
            updateNode(id, { fills: updatedFills });
          }
          commitHistory();
        }
      }
      setEyedropperActive(false);
      setEyedropperSample(null);
      if (canvasRef.current) canvasRef.current.style.cursor = 'default';
      return;
    }

    isDraggingRef.current = true;
    hasActuallyMovedRef.current = false;

    // Pan with Middle Click or Space bar or Hand tool
    if (e.button === 1 || e.buttons === 4 || activeTool === 'hand' || isSpacePressedRef.current) {
      dragModeRef.current = 'pan';
      return;
    }

    if (e.button !== 0) return;

    // Zoom Tool (holding Z or active 'zoom' tool)
    if (isZoomPressedRef.current || (activeTool as string) === 'zoom') {
      dragModeRef.current = 'zoom-marquee';
      if (canvasRef.current) {
        canvasRef.current.style.cursor = e.altKey ? 'zoom-out' : 'zoom-in';
      }
      setMarquee({
        startX: screenX,
        startY: screenY,
        currentX: screenX,
        currentY: screenY,
      });
      return;
    }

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
    if (CREATION_TOOLS.has(activeTool)) {
      let startWorld = worldPoint;
      if (snapToObjects && !e.ctrlKey && !e.metaKey) {
        const snapped = SnappingEngine.snapPoint(worldPoint, activePage.nodes, [], viewport.zoom);
        startWorld = { x: snapped.x, y: snapped.y };
        setActiveGuides(snapped.guides);
      } else {
        setActiveGuides([]);
      }
      dragStartWorldRef.current = startWorld;
      dragModeRef.current = 'create-shape';
      if (canvasRef.current) {
        canvasRef.current.style.cursor = FIGMA_CROSSHAIR_CURSOR;
      }
      setDraftShape({
        tool: activeTool as DraftShapePreview['tool'],
        x: startWorld.x,
        y: startWorld.y,
        width: 0,
        height: 0,
      });
      return;
    }

    // Check if clicking in-canvas [+] Add Variant button on any Component Set (matches user reference)
    if (selectedIds.length > 0) {
      for (const selId of selectedIds) {
        const selNode = findNodeRecursive(activePage.nodes, selId);
        if (!selNode) continue;
        let compSet: ComponentSetNode | null = null;
        let activeVariant: SceneNode | null = null;

        if (selNode.type === 'component-set') {
          compSet = selNode as ComponentSetNode;
          activeVariant = (compSet.children || [])[0] || null;
        } else if (selNode.type === 'component') {
          const comp = selNode as ComponentNode;
          if (comp.componentSetId || comp.parentId) {
            const parent = findNodeRecursive(activePage.nodes, comp.componentSetId || comp.parentId || '');
            if (parent && parent.type === 'component-set') {
              compSet = parent as ComponentSetNode;
              activeVariant = comp;
            }
          }
        }

        if (compSet && activeVariant) {
          const btnSize = Math.max(18, Math.round(22 / viewport.zoom));
          const btnX = Math.round(activeVariant.x + activeVariant.width / 2 - btnSize / 2);
          const btnY = Math.round(activeVariant.y + activeVariant.height + Math.max(12, 18 / viewport.zoom));

          if (
            worldPoint.x >= btnX - 6 / viewport.zoom &&
            worldPoint.x <= btnX + btnSize + 6 / viewport.zoom &&
            worldPoint.y >= btnY - 6 / viewport.zoom &&
            worldPoint.y <= btnY + btnSize + 6 / viewport.zoom
          ) {
            useDocumentStore.getState().addVariantToSelected();
            return;
          }
        }
      }
    }

    // In Prototype Mode: NEVER resize or rotate nodes! Handle prototype wire hit-testing and wire dragging instead.
    if (activeInspectorTab === 'prototype') {
      // 1. Check if clicking directly on an existing prototype wire noodle
      const allInteractions = PrototypeEngine.getAllInteractions(activePage.nodes);
      const activeConnections: { source: SceneNode; target: SceneNode; interaction: PrototypeInteraction }[] = [];
      for (const { sourceNode, interaction } of allInteractions) {
        const targetId = interaction.targetNodeId || interaction.targetFrameId;
        if (targetId) {
          const targetNode = findNodeRecursive(activePage.nodes, targetId);
          if (targetNode) {
            activeConnections.push({ source: sourceNode, target: targetNode, interaction });
          }
        }
      }

      const wireHit = PrototypeEngine.hitTestWire(worldPoint.x, worldPoint.y, activeConnections, viewport.zoom);
      if (wireHit) {
        setSelectedIds([wireHit.source.id]);
        setSelectedInteraction({ sourceNodeId: wireHit.source.id, interactionId: wireHit.interaction.id });
        setActiveInteractionModal({
          sourceNodeId: wireHit.source.id,
          interactionId: wireHit.interaction.id,
          screenX: e.clientX,
          screenY: e.clientY,
        });
        return;
      }

      // 2. Dragging wire from any of the 4 edge connector anchors on selected node
      if (selectedIds.length === 1) {
        const selectedNode = findNodeRecursive(activePage.nodes, selectedIds[0]);
        if (selectedNode) {
          const anchors = [
            { x: selectedNode.x + selectedNode.width, y: selectedNode.y + selectedNode.height / 2 },
            { x: selectedNode.x + selectedNode.width / 2, y: selectedNode.y + selectedNode.height },
            { x: selectedNode.x, y: selectedNode.y + selectedNode.height / 2 },
            { x: selectedNode.x + selectedNode.width / 2, y: selectedNode.y },
          ];

          for (const anchor of anchors) {
            const dist = Math.hypot(worldPoint.x - anchor.x, worldPoint.y - anchor.y);
            if (dist <= 24 / viewport.zoom) {
              setIsDraggingWire(true);
              setWireSource({ node: selectedNode, x: anchor.x, y: anchor.y });
              setWireCurrent({ x: anchor.x, y: anchor.y });
              setWireHoveredTarget(null);
              return;
            }
          }
        }
      }

      if (activeInteractionModal || selectedInteraction) {
        setActiveInteractionModal(null);
        setSelectedInteraction(null);
      }
    } else {
      // Close active interaction modal and deselect wire in Design mode
      if (activeInteractionModal) {
        setActiveInteractionModal(null);
      }
      if (selectedInteraction) {
        setSelectedInteraction(null);
      }
    }
    if (activeInspectorTab !== 'prototype' && selectedIds.length > 0) {
      // Select Tool: Transform Handles (Design Mode Only)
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
            const cx = collectiveBounds.x + collectiveBounds.width / 2;
            const cy = collectiveBounds.y + collectiveBounds.height / 2;
            initialRotationPointerAngleRef.current = TransformManager.calculateRotationAngle(
              cx,
              cy,
              worldPoint.x,
              worldPoint.y,
              false
            );
            dragModeRef.current = 'rotate-nodes';
          } else if (activeTool === 'scale') {
            dragModeRef.current = 'scale-nodes';
          } else {
            dragModeRef.current = 'resize-nodes';
          }
          return;
        }

        // Check Figma-style on-canvas corner radius handles when a single rectangle/frame is selected
        if (selectedNodes.length === 1) {
          const targetNode = selectedNodes[0];
          const cornerHit = hitTestCornerRadiusHandle(worldPoint.x, worldPoint.y, targetNode);
          if (cornerHit) {
            const cr = (targetNode as RectangleNode | FrameNode).cornerRadius;
            const initialRadii: [number, number, number, number] = Array.isArray(cr)
              ? [cr[0] ?? 0, cr[1] ?? 0, cr[2] ?? 0, cr[3] ?? 0]
              : typeof cr === 'number'
                ? [cr, cr, cr, cr]
                : [0, 0, 0, 0];

            cornerRadiusDragRef.current = {
              nodeId: targetNode.id,
              cornerIndex: cornerHit.index,
              initialRadii,
              maxRadius: Math.min(targetNode.width, targetNode.height) / 2,
              x: targetNode.x,
              y: targetNode.y,
              width: targetNode.width,
              height: targetNode.height,
              rotation: targetNode.rotation || 0,
            };
            dragModeRef.current = 'corner-radius';
            setCornerRadiusTooltip({
              x: screenX,
              y: screenY,
              radius: Math.round(initialRadii[cornerHit.index]),
            });
            return;
          }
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

    // Vector Point Edit Mode: hit-test anchor points of the edited PathNode
    if (editingPathNodeId) {
      const editingNode = findNodeRecursive(activePage.nodes, editingPathNodeId);
      if (editingNode && editingNode.type === 'path') {
        const pathNode = editingNode as PathNode;
        const pts = pathNode.points || [];
        const { offsetX, offsetY } = getPathNodeOffset(pathNode);
        const hitRadius = 8 / Math.max(0.01, viewport.zoom);
        let hitIndex = -1;
        for (let i = 0; i < pts.length; i++) {
          const ax = offsetX + pts[i].x;
          const ay = offsetY + pts[i].y;
          if (Math.hypot(worldPoint.x - ax, worldPoint.y - ay) <= hitRadius) {
            hitIndex = i;
            break;
          }
        }
        if (hitIndex !== -1) {
          editingVertexRef.current = {
            nodeId: pathNode.id,
            pointIndex: hitIndex,
            initialPoints: pts.map((p) => ({
              x: p.x,
              y: p.y,
              handleIn: p.handleIn ? { ...p.handleIn } : undefined,
              handleOut: p.handleOut ? { ...p.handleOut } : undefined,
            })),
            isClosed: pathNode.isClosed,
          };
          dragModeRef.current = 'edit-vertex';
          return;
        }
      }
      setEditingPathNodeId(null);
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
      } else if ((hit.type === 'frame' || hit.type === 'section' || hit.type === 'component-set') && isDoubleClick) {
        // Double-clicking frame/section title triggers inline title rename
        setEditingTitleNodeId(hit.id);
        setEditingTitleValue(hit.name || '');
      } else if (hit.type === 'path' && isDoubleClick) {
        setEditingPathNodeId(hit.id);
      }
      dragModeRef.current = 'drag-nodes';
      isAltDuplicatingRef.current = e.altKey;
      if (e.altKey && canvasRef.current) {
        canvasRef.current.style.cursor = 'copy';
      }
      const isAlreadySelected = selectedIds.includes(hit.id);

      let effectiveSelectedIds: string[];
      // Figma Alt+Drag / Shift+Alt+Drag Duplication:
      // When Alt is held, the user wants to duplicate the node(s) and drag the copies.
      if (e.altKey) {
        if (isAlreadySelected) {
          effectiveSelectedIds = selectedIds;
        } else {
          effectiveSelectedIds = [hit.id];
          setSelectedIds([hit.id]);
        }
        const clonedIds = duplicateSelected(0);
        if (clonedIds && clonedIds.length > 0) {
          effectiveSelectedIds = clonedIds;
        }
      } else if (e.shiftKey) {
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
    if (contextMenu) return;
    const rect = containerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);

    setCursorPos(worldPoint);
    setIsAltPressed(e.altKey);

    // Interactive Eyedropper Mode (I key)
    if (eyedropperActive) {
      if (canvasRef.current) {
        canvasRef.current.style.cursor = 'crosshair';
      }
      const hex = sampleCanvasHex(screenX, screenY);
      if (hex) {
        setEyedropperSample({ hex, screenX, screenY });
      }
      prevPointerScreenRef.current = { x: screenX, y: screenY };
      prevPointerWorldRef.current = worldPoint;
      return;
    }

    // Interactive Prototyping Wire Dragging
    if (isDraggingWire && wireSource) {
      setWireCurrent(worldPoint);
      const hit = hitTest(worldPoint.x, worldPoint.y);
      if (hit && hit.id !== wireSource.node.id) {
        setWireHoveredTarget(hit);
      } else {
        setWireHoveredTarget(null);
      }
      if (canvasRef.current) {
        canvasRef.current.style.cursor = 'crosshair';
      }
      return;
    }

    if (!isDraggingRef.current) {
      const isDeepHover = e.ctrlKey || e.metaKey;

      if (isZoomPressedRef.current || (activeTool as string) === 'zoom') {
        if (canvasRef.current) {
          canvasRef.current.style.cursor = e.altKey ? 'zoom-out' : 'zoom-in';
        }
        setHoveredId(null);
        return;
      }

      if (canvasRef.current) {
        if (activeTool === 'hand' || isSpacePressedRef.current) {
          canvasRef.current.style.cursor = 'grab';
        } else if (activeTool === 'pen' || activeTool === 'pencil') {
          canvasRef.current.style.cursor = FIGMA_CROSSHAIR_CURSOR;
        } else if (CREATION_TOOLS.has(activeTool)) {
          canvasRef.current.style.cursor = FIGMA_CROSSHAIR_CURSOR;
        } else if (selectedIds.length > 0) {
          const selectedNodes = selectedIds
            .map((id) => findNodeRecursive(activePage.nodes, id))
            .filter((n): n is SceneNode => n !== null);
          const bounds = TransformManager.getCollectiveBounds(selectedNodes);
          const rotation = selectedNodes.length === 1 ? selectedNodes[0].rotation || 0 : 0;
          const handle = bounds && activeInspectorTab !== 'prototype'
            ? TransformManager.hitTestHandle(worldPoint.x, worldPoint.y, bounds, viewport.zoom, 8, rotation)
            : null;

          if (handle) {
            canvasRef.current.style.cursor = TransformManager.getCursorForHandle(handle);
          } else if (
            selectedNodes.length === 1 &&
            activeInspectorTab !== 'prototype' &&
            hitTestCornerRadiusHandle(worldPoint.x, worldPoint.y, selectedNodes[0])
          ) {
            canvasRef.current.style.cursor = 'pointer';
          } else if (activeInspectorTab === 'prototype') {
            const allInteractions = PrototypeEngine.getAllInteractions(activePage.nodes);
            const activeConnections: { source: SceneNode; target: SceneNode; interaction: PrototypeInteraction }[] = [];
            for (const { sourceNode, interaction } of allInteractions) {
              const targetId = interaction.targetNodeId || interaction.targetFrameId;
              if (targetId) {
                const targetNode = findNodeRecursive(activePage.nodes, targetId);
                if (targetNode) {
                  activeConnections.push({ source: sourceNode, target: targetNode, interaction });
                }
              }
            }
            const wireHit = PrototypeEngine.hitTestWire(worldPoint.x, worldPoint.y, activeConnections, viewport.zoom);
            if (wireHit) {
              canvasRef.current.style.cursor = 'pointer';
            } else {
              const hit = hitTest(worldPoint.x, worldPoint.y, isDeepHover);
              canvasRef.current.style.cursor = hit ? 'move' : 'default';
            }
          } else {
            const hit = hitTest(worldPoint.x, worldPoint.y, isDeepHover);
            canvasRef.current.style.cursor = hit ? 'move' : 'default';
          }
        } else {
          if (activeInspectorTab === 'prototype') {
            const allInteractions = PrototypeEngine.getAllInteractions(activePage.nodes);
            const activeConnections: { source: SceneNode; target: SceneNode; interaction: PrototypeInteraction }[] = [];
            for (const { sourceNode, interaction } of allInteractions) {
              const targetId = interaction.targetNodeId || interaction.targetFrameId;
              if (targetId) {
                const targetNode = findNodeRecursive(activePage.nodes, targetId);
                if (targetNode) {
                  activeConnections.push({ source: sourceNode, target: targetNode, interaction });
                }
              }
            }
            const wireHit = PrototypeEngine.hitTestWire(worldPoint.x, worldPoint.y, activeConnections, viewport.zoom);
            if (wireHit) {
              canvasRef.current.style.cursor = 'pointer';
            } else {
              const hit = hitTest(worldPoint.x, worldPoint.y, isDeepHover);
              canvasRef.current.style.cursor = hit ? 'move' : 'default';
            }
          } else {
            const hit = hitTest(worldPoint.x, worldPoint.y, isDeepHover);
            canvasRef.current.style.cursor = hit ? 'move' : 'default';
          }
        }
      }

      if (CREATION_TOOLS.has(activeTool) || activeTool === 'pen' || activeTool === 'pencil') {
        if (snapToObjects && !e.ctrlKey && !e.metaKey) {
          const snapped = SnappingEngine.snapPoint(worldPoint, activePage.nodes, [], viewport.zoom);
          setCursorPos({ x: snapped.x, y: snapped.y });
          setActiveGuides(snapped.guides);
        } else {
          setActiveGuides([]);
        }
        setHoveredId(null);
        return;
      }

      if (activeGuides.length > 0) {
        setActiveGuides([]);
      }
      const hit = hitTest(worldPoint.x, worldPoint.y, isDeepHover);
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
    } else if (dragModeRef.current === 'edit-vertex' && editingVertexRef.current) {
      const { nodeId, pointIndex, initialPoints, isClosed } = editingVertexRef.current;
      const worldDeltaX = deltaX / viewport.zoom;
      const worldDeltaY = deltaY / viewport.zoom;
      const origPt = initialPoints[pointIndex];
      const nextX = snapToPixelGrid ? Math.round(origPt.x + worldDeltaX) : origPt.x + worldDeltaX;
      const nextY = snapToPixelGrid ? Math.round(origPt.y + worldDeltaY) : origPt.y + worldDeltaY;
      const actualDx = nextX - origPt.x;
      const actualDy = nextY - origPt.y;

      const updatedPoints = initialPoints.map((pt, idx) => {
        if (idx !== pointIndex) return pt;
        return {
          x: nextX,
          y: nextY,
          handleIn: pt.handleIn ? { x: pt.handleIn.x + actualDx, y: pt.handleIn.y + actualDy } : undefined,
          handleOut: pt.handleOut ? { x: pt.handleOut.x + actualDx, y: pt.handleOut.y + actualDy } : undefined,
        };
      });
      const pathData = buildPathDataFromPoints(updatedPoints, isClosed);
      updateNode(nodeId, { points: updatedPoints, pathData }, true);
    } else if (dragModeRef.current === 'drag-nodes') {
      if (canvasRef.current) {
        canvasRef.current.style.cursor = isAltDuplicatingRef.current || e.altKey ? 'copy' : 'move';
      }
      let worldDeltaX = deltaX / viewport.zoom;
      let worldDeltaY = deltaY / viewport.zoom;

      // Figma Shift-Drag / Shift-Alt-Drag Axis Constraint:
      // Holding Shift locks movement strictly to horizontal or vertical axis
      if (e.shiftKey) {
        if (Math.abs(worldDeltaX) >= Math.abs(worldDeltaY)) {
          worldDeltaY = 0;
        } else {
          worldDeltaX = 0;
        }
      }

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

      let newBounds = TransformManager.calculateResize(
        initialBoundsRef.current,
        activeHandleRef.current,
        worldDeltaX,
        worldDeltaY,
        e.shiftKey,
        e.altKey
      );

      if (snapToObjects && !e.ctrlKey && !e.metaKey) {
        const snapRes = SnappingEngine.snapResize(
          newBounds,
          activeHandleRef.current,
          activePage.nodes,
          selectedIds,
          viewport.zoom
        );
        newBounds = snapRes.box;
        setActiveGuides(snapRes.guides);
      } else {
        setActiveGuides([]);
      }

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
      const currentPointerAngle = TransformManager.calculateRotationAngle(
        centerX,
        centerY,
        worldPoint.x,
        worldPoint.y,
        false
      );
      const deltaAngle = currentPointerAngle - initialRotationPointerAngleRef.current;

      for (const id of selectedIds) {
        const initState = initialNodesStateRef.current[id];
        if (!initState) continue;
        let nextAngle = (initState.rotation || 0) + deltaAngle;
        if (e.shiftKey) {
          nextAngle = Math.round(nextAngle / 15) * 15;
        }
        nextAngle = ((Math.round(nextAngle) % 360) + 360) % 360;
        updateNode(id, { rotation: nextAngle }, true);
      }
    } else if (dragModeRef.current === 'corner-radius' && cornerRadiusDragRef.current) {
      const crDrag = cornerRadiusDragRef.current;
      let px = worldPoint.x;
      let py = worldPoint.y;
      if (crDrag.rotation) {
        const cx = crDrag.x + crDrag.width / 2;
        const cy = crDrag.y + crDrag.height / 2;
        const rad = (-crDrag.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const dx = px - cx;
        const dy = py - cy;
        px = cx + dx * cos - dy * sin;
        py = cy + dx * sin + dy * cos;
      }

      let insetX = 0;
      let insetY = 0;
      if (crDrag.cornerIndex === 0) {
        insetX = px - crDrag.x;
        insetY = py - crDrag.y;
      } else if (crDrag.cornerIndex === 1) {
        insetX = crDrag.x + crDrag.width - px;
        insetY = py - crDrag.y;
      } else if (crDrag.cornerIndex === 2) {
        insetX = crDrag.x + crDrag.width - px;
        insetY = crDrag.y + crDrag.height - py;
      } else {
        insetX = px - crDrag.x;
        insetY = crDrag.y + crDrag.height - py;
      }

      const rawRadius = (insetX + insetY) / 2;
      const newRadius = Math.max(0, Math.min(Math.round(crDrag.maxRadius), Math.round(rawRadius)));

      if (e.altKey) {
        const nextRadii: [number, number, number, number] = [...crDrag.initialRadii];
        nextRadii[crDrag.cornerIndex] = newRadius;
        updateNode(crDrag.nodeId, { cornerRadius: nextRadii } as Partial<RectangleNode>, true);
      } else {
        updateNode(crDrag.nodeId, { cornerRadius: newRadius } as Partial<RectangleNode>, true);
      }
      setCornerRadiusTooltip({ x: screenX, y: screenY, radius: newRadius });
    } else if (dragModeRef.current === 'create-shape') {
      if (canvasRef.current) {
        canvasRef.current.style.cursor = FIGMA_CROSSHAIR_CURSOR;
      }
      if (isSpacePressedRef.current) {
        const stepScreenX = screenX - prevPointerScreenRef.current.x;
        const stepScreenY = screenY - prevPointerScreenRef.current.y;
        const stepWorldX = worldPoint.x - prevPointerWorldRef.current.x;
        const stepWorldY = worldPoint.y - prevPointerWorldRef.current.y;
        dragStartScreenRef.current = {
          x: dragStartScreenRef.current.x + stepScreenX,
          y: dragStartScreenRef.current.y + stepScreenY,
        };
        dragStartWorldRef.current = {
          x: dragStartWorldRef.current.x + stepWorldX,
          y: dragStartWorldRef.current.y + stepWorldY,
        };
      }
      if (CREATION_TOOLS.has(activeTool)) {
        const tool = activeTool as DraftShapePreview['tool'];
        let activePoint = worldPoint;
        if (snapToObjects && !e.ctrlKey && !e.metaKey) {
          const snapped = SnappingEngine.snapPoint(worldPoint, activePage.nodes, [], viewport.zoom);
          activePoint = { x: snapped.x, y: snapped.y };
          setCursorPos(activePoint);
          setActiveGuides(snapped.guides);
        } else {
          setActiveGuides([]);
        }
        const geom = computeDraftGeometry(tool, dragStartWorldRef.current, activePoint, e.shiftKey, e.altKey);
        setDraftShape({ tool, ...geom });
      }
    } else if (dragModeRef.current === 'zoom-marquee') {
      if (canvasRef.current) {
        canvasRef.current.style.cursor = e.altKey ? 'zoom-out' : 'zoom-in';
      }
      setMarquee({
        startX: dragStartScreenRef.current.x,
        startY: dragStartScreenRef.current.y,
        currentX: screenX,
        currentY: screenY,
      });
    } else if (dragModeRef.current === 'marquee') {
      if (isSpacePressedRef.current) {
        const stepScreenX = screenX - prevPointerScreenRef.current.x;
        const stepScreenY = screenY - prevPointerScreenRef.current.y;
        const stepWorldX = worldPoint.x - prevPointerWorldRef.current.x;
        const stepWorldY = worldPoint.y - prevPointerWorldRef.current.y;
        dragStartScreenRef.current = {
          x: dragStartScreenRef.current.x + stepScreenX,
          y: dragStartScreenRef.current.y + stepScreenY,
        };
        dragStartWorldRef.current = {
          x: dragStartWorldRef.current.x + stepWorldX,
          y: dragStartWorldRef.current.y + stepWorldY,
        };
      }
      setMarquee({
        startX: dragStartScreenRef.current.x,
        startY: dragStartScreenRef.current.y,
        currentX: screenX,
        currentY: screenY,
      });
    }

    prevPointerScreenRef.current = { x: screenX, y: screenY };
    prevPointerWorldRef.current = worldPoint;
  };

  // Pointer Up
  const handlePointerUp = (e: React.PointerEvent) => {
    // Finalize Interactive Prototyping Wire Dragging
    if (isDraggingWire && wireSource) {
      setIsDraggingWire(false);
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const worldPoint = CoordinateTransform.screenToWorld(screenX, screenY, viewport);
        const target =
          wireHoveredTarget ||
          (hitTest(worldPoint.x, worldPoint.y)?.id !== wireSource.node.id
            ? hitTest(worldPoint.x, worldPoint.y)
            : null);

        if (target && target.id !== wireSource.node.id) {
          const containingFrame = target.type === 'frame' ? target : findContainingFrameOfNode(activePage.nodes, target.id);
          const resolvedTargetFrameId = target.type === 'frame' ? target.id : (containingFrame ? containingFrame.id : undefined);

          // Figma Parity: Smart Component Set Variant Swap Detection
          const sourceInfo = PrototypeEngine.findEnclosingComponentOrSet(activePage.nodes, wireSource.node.id);
          const targetInfo = PrototypeEngine.findEnclosingComponentOrSet(activePage.nodes, target.id);

          const isSameComponentSet = Boolean(
            sourceInfo.componentSet &&
            targetInfo.componentSet &&
            sourceInfo.componentSet.id === targetInfo.componentSet.id
          );

          const isVariantSwap =
            isSameComponentSet ||
            ((wireSource.node.type === 'component' || wireSource.node.type === 'instance' || sourceInfo.variant) &&
              (target.type === 'component' || target.type === 'instance' || targetInfo.variant) &&
              Boolean(
                (sourceInfo.variant?.componentSetId && sourceInfo.variant.componentSetId === targetInfo.variant?.componentSetId) ||
                (sourceInfo.variant?.parentId && sourceInfo.variant.parentId === targetInfo.variant?.parentId)
              ));

          const actualTargetNodeId = (isVariantSwap && targetInfo.variant) ? targetInfo.variant.id : target.id;
          const actualSourceNodeId = (isVariantSwap && sourceInfo.variant) ? sourceInfo.variant.id : wireSource.node.id;

          const newInteraction: PrototypeInteraction = {
            id: `interaction_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            trigger: isVariantSwap ? 'while-hover' : 'click',
            action: isVariantSwap ? 'change-to' : 'navigate',
            targetFrameId: resolvedTargetFrameId,
            targetNodeId: actualTargetNodeId,
            targetVariantId: isVariantSwap ? actualTargetNodeId : undefined,
            transition: 'smart-animate',
            duration: 300,
            easing: 'ease-out',
          };
          addInteraction(actualSourceNodeId, newInteraction);
          commitHistory();

          setSelectedInteraction({
            sourceNodeId: actualSourceNodeId,
            interactionId: newInteraction.id,
          });
          setActiveInteractionModal({
            sourceNodeId: actualSourceNodeId,
            interactionId: newInteraction.id,
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }
      }
      setWireSource(null);
      setWireCurrent(null);
      setWireHoveredTarget(null);
      return;
    }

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
      setDraftShape(null);
      setActiveGuides([]);
      const startW = dragStartWorldRef.current;
      const tool = activeTool as DraftShapePreview['tool'];
      const isClickPlace = !hasActuallyMovedRef.current;
      let endPoint = worldPoint;
      if (!isClickPlace && snapToObjects && !e.ctrlKey && !e.metaKey) {
        const snapped = SnappingEngine.snapPoint(worldPoint, activePage.nodes, [], viewport.zoom);
        endPoint = { x: snapped.x, y: snapped.y };
      }
      const geom = computeDraftGeometry(tool, startW, endPoint, e.shiftKey, e.altKey);
      const isVectorLine = tool === 'line' || tool === 'arrow';
      const x = isClickPlace ? Math.round(startW.x) : Math.round(geom.x);
      const y = isClickPlace ? Math.round(startW.y) : Math.round(geom.y);
      const width = isClickPlace
        ? (tool === 'text' ? 120 : 100)
        : (isVectorLine ? Math.round(geom.width) : Math.max(2, Math.round(geom.width)));
      const height = isClickPlace
        ? (isVectorLine ? 0 : tool === 'text' ? 30 : 100)
        : (isVectorLine ? Math.round(geom.height) : Math.max(2, Math.round(geom.height)));

      const newId = `node_${Date.now()}`;
      // In Figma: newly drawn shapes inside a frame belong to that frame's children!
      const targetParent = findContainingFrame(x, y, Math.abs(width), Math.abs(height));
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

        case 'line': {
          addNode({
            id: newId,
            name: `Line ${activePage.nodes.length + 1}`,
            type: 'line',
            x,
            y,
            width,
            height,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [],
            strokes: [{ id: 's1', color: '#ffffff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
            effects: [],
          }, parentFrameId);
          break;
        }

        case 'arrow': {
          addNode({
            id: newId,
            name: `Arrow ${activePage.nodes.length + 1}`,
            type: 'arrow',
            x,
            y,
            width,
            height,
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
        }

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
    } else if (dragModeRef.current === 'edit-vertex') {
      editingVertexRef.current = null;
      if (hasActuallyMovedRef.current) {
        commitHistory();
      }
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
    } else if (dragModeRef.current === 'corner-radius') {
      cornerRadiusDragRef.current = null;
      setCornerRadiusTooltip(null);
      commitHistory();
    } else if (dragModeRef.current === 'zoom-marquee' && marquee) {
      const dragW = Math.abs(marquee.currentX - marquee.startX);
      const dragH = Math.abs(marquee.currentY - marquee.startY);

      if (dragW <= 4 && dragH <= 4) {
        const zoomFactor = e.altKey ? 0.67 : 1.5;
        const nextVp = CoordinateTransform.zoomAtPoint(marquee.startX, marquee.startY, viewport, zoomFactor);
        setViewport(nextVp);
      } else {
        const wStart = CoordinateTransform.screenToWorld(marquee.startX, marquee.startY, viewport);
        const wEnd = CoordinateTransform.screenToWorld(marquee.currentX, marquee.currentY, viewport);
        const boxW = Math.max(1, Math.abs(wEnd.x - wStart.x));
        const boxH = Math.max(1, Math.abs(wEnd.y - wStart.y));
        const centerX = (wStart.x + wEnd.x) / 2;
        const centerY = (wStart.y + wEnd.y) / 2;

        const canvasW = containerRef.current?.clientWidth || window.innerWidth;
        const canvasH = containerRef.current?.clientHeight || window.innerHeight;
        const fitZoom = CoordinateTransform.clampZoom(Math.min(canvasW / boxW, canvasH / boxH) * 0.9);
        setViewport({
          panX: canvasW / 2 - centerX * fitZoom,
          panY: canvasH / 2 - centerY * fitZoom,
          zoom: fitZoom,
        });
      }
      setMarquee(null);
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
    isAltDuplicatingRef.current = false;
    if (canvasRef.current && !eyedropperActive) {
      canvasRef.current.style.cursor = getIdleCursor(e.altKey);
    }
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
            } else if (hitChild.type === 'path') {
              setEditingPathNodeId(hitChild.id);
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
        } else if (selectedNode.type === 'path') {
          if (
            worldPoint.x >= selectedNode.x &&
            worldPoint.x <= selectedNode.x + selectedNode.width &&
            worldPoint.y >= selectedNode.y &&
            worldPoint.y <= selectedNode.y + selectedNode.height
          ) {
            setEditingPathNodeId(selectedNode.id);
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
      } else if (deepHit.type === 'path') {
        setEditingPathNodeId(deepHit.id);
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
      tabIndex={0}
      role="region"
      aria-label="Infinite Design Canvas"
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

      {/* Figma Add Variant (+) Floating Button directly below selected component or component-set */}
      {selectedIds.length === 1 && (() => {
        const selected = findNodeRecursive(activePage.nodes, selectedIds[0]);
        if (!selected || (selected.type !== 'component' && selected.type !== 'component-set')) return null;

        const centerX = selected.x + selected.width / 2;
        const bottomY = selected.y + selected.height;
        const screenPos = CoordinateTransform.worldToScreen(centerX, bottomY, viewport);
        const btnTop = screenPos.y + 34;
        const btnLeft = screenPos.x - 12;

        return (
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              addVariantToSelected();
            }}
            title="Add Variant (+)"
            style={{
              position: 'absolute',
              left: `${btnLeft}px`,
              top: `${btnTop}px`,
              zIndex: 35,
            }}
            className="w-6 h-6 rounded-md bg-[#8b5cf6] hover:bg-[#7c3aed] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer border border-white/20 select-none"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        );
      })()}

      {/* Figma Prototype Connector Handles (+) on all 4 edges of selected node */}
      {activeInspectorTab === 'prototype' && selectedIds.length === 1 && (() => {
        const selected = findNodeRecursive(activePage.nodes, selectedIds[0]);
        if (!selected) return null;

        const anchors = [
          { side: 'right', x: selected.x + selected.width, y: selected.y + selected.height / 2 },
          { side: 'bottom', x: selected.x + selected.width / 2, y: selected.y + selected.height },
          { side: 'left', x: selected.x, y: selected.y + selected.height / 2 },
          { side: 'top', x: selected.x + selected.width / 2, y: selected.y },
        ];

        return (
          <>
            {anchors.map((anchor) => {
              const screenPos = CoordinateTransform.worldToScreen(anchor.x, anchor.y, viewport);
              return (
                <div
                  key={anchor.side}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setIsDraggingWire(true);
                    setWireSource({ node: selected, x: anchor.x, y: anchor.y });
                    setWireCurrent({ x: anchor.x, y: anchor.y });
                    setWireHoveredTarget(null);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setIsDraggingWire(true);
                    setWireSource({ node: selected, x: anchor.x, y: anchor.y });
                    setWireCurrent({ x: anchor.x, y: anchor.y });
                    setWireHoveredTarget(null);
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                  title={`Drag to connect interaction from ${anchor.side} (+)`}
                  style={{
                    position: 'absolute',
                    left: `${screenPos.x}px`,
                    top: `${screenPos.y}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 40,
                  }}
                  className="w-4 h-4 rounded-full bg-[#0c8ce9] hover:bg-[#007be5] text-white flex items-center justify-center shadow-lg cursor-crosshair border-2 border-white transition-transform hover:scale-125 select-none active:scale-95 group"
                >
                  <Plus className="w-2.5 h-2.5 stroke-[3]" />
                </div>
              );
            })}
          </>
        );
      })()}

      {/* Target Highlight Box while dragging prototype wire */}
      {isDraggingWire && wireHoveredTarget && (() => {
        const screenTopLeft = CoordinateTransform.worldToScreen(wireHoveredTarget.x, wireHoveredTarget.y, viewport);
        const screenW = wireHoveredTarget.width * viewport.zoom;
        const screenH = wireHoveredTarget.height * viewport.zoom;

        return (
          <div
            style={{
              position: 'absolute',
              left: `${screenTopLeft.x}px`,
              top: `${screenTopLeft.y}px`,
              width: `${screenW}px`,
              height: `${screenH}px`,
              pointerEvents: 'none',
              zIndex: 35,
            }}
            className="border-2 border-[#0c8ce9] rounded ring-2 ring-[#0c8ce9]/30 transition-all"
          />
        );
      })()}

      {/* Corner Radius Live Pill Tooltip */}
      {cornerRadiusTooltip && (
        <div
          style={{
            position: 'absolute',
            left: `${cornerRadiusTooltip.x + 14}px`,
            top: `${cornerRadiusTooltip.y - 30}px`,
            pointerEvents: 'none',
            zIndex: 55,
          }}
          className="px-2 py-0.5 rounded-full bg-[#0d99ff] text-white text-[11px] font-semibold shadow-lg whitespace-nowrap select-none"
        >
          Radius: {cornerRadiusTooltip.radius}px
        </div>
      )}

      {/* Interactive Eyedropper Loupe + Hex Badge */}
      {eyedropperActive && eyedropperSample && (
        <div
          style={{
            position: 'absolute',
            left: `${eyedropperSample.screenX + 18}px`,
            top: `${eyedropperSample.screenY + 18}px`,
            pointerEvents: 'none',
            zIndex: 55,
          }}
          className="flex items-center gap-2 bg-zinc-900/95 border border-white/15 rounded-full pl-1 pr-2.5 py-1 shadow-xl select-none"
        >
          <span
            className="w-6 h-6 rounded-full border-2 border-white shadow-sm shrink-0"
            style={{ backgroundColor: eyedropperSample.hex }}
          />
          <span className="text-[11px] font-mono font-semibold text-white tracking-wide">
            {eyedropperSample.hex}
          </span>
        </div>
      )}

      {/* Floating Interaction Details Dialog */}
      {activeInteractionModal && (
        <InteractionDetailsModal
          sourceNodeId={activeInteractionModal.sourceNodeId}
          interactionId={activeInteractionModal.interactionId}
          screenX={activeInteractionModal.screenX}
          screenY={activeInteractionModal.screenY}
          onClose={() => setActiveInteractionModal(null)}
        />
      )}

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

      {/* Paste-into-shape micro-toast notification */}
      {pasteToast && (
        <div
          style={{ zIndex: 60 }}
          className="fixed bottom-16 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-zinc-900/95 border border-white/15 text-white text-xs font-medium shadow-2xl flex items-center gap-2 pointer-events-none select-none backdrop-blur-md animate-in fade-in duration-150"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{pasteToast}</span>
        </div>
      )}
    </div>
  );
};
