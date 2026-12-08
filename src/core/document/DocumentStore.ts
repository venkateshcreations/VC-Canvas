import { create } from 'zustand';
import {
  CanvasForgeDocument,
  ToolType,
  ViewportTransform,
  SceneNode,
  GroupNode,
  FrameNode,
  ComponentNode,
  ComponentSetNode,
  InstanceNode,
  PathNode,
  SectionNode,
  SliceNode,
  TextNode,
  ComponentProperty,
  DesignTokenLibrary,
  PrototypeInteraction,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
  MaskType,
} from './types';
import { createDefaultProject } from './defaultProject';
import { HistoryManager } from '../history/HistoryManager';
import { ProjectSerialization } from './serialization';
import { SnapGuide } from '../canvas/SnappingEngine';
import { TransformManager } from '../canvas/TransformManager';
import { CoordinateTransform } from '../canvas/CoordinateTransform';
import { AutoLayoutEngine } from '../layout/AutoLayoutEngine';
import { AlignArrangeEngine } from '../layout/AlignArrangeEngine';
import { FramePreset } from '../layout/framePresets';
import { ComponentEngine, ComponentPropertyInput } from '../components/ComponentEngine';
import { DEFAULT_DESIGN_TOKENS } from '../tokens/TokenManager';
import { DocumentRecovery } from '../recovery/DocumentRecovery';
import { VectorShapeRenderer } from '../canvas/VectorShapeRenderer';
import { PrototypeEngine } from '../prototype/PrototypeEngine';
import { BooleanEngine, BooleanOpType } from '../svg/BooleanEngine';
import { VectorPathOps } from '../svg/VectorPathOps';

interface DocumentState {
  // Document State
  document: CanvasForgeDocument;
  filePath: string | null;
  isDirty: boolean;

  // Viewport State
  viewport: ViewportTransform;
  cursorWorldPos: { x: number; y: number };

  // Interaction State
  activeTool: ToolType;
  selectedIds: string[];
  hoveredId: string | null;
  clipboard: SceneNode[];

  // Guides & Snapping
  activeGuides: SnapGuide[];
  showRulers: boolean;
  snapToObjects: boolean;
  showOutlines: boolean;
  showPixelGrid: boolean;
  snapToPixelGrid: boolean;
  editingPathNodeId: string | null;

  // Theme & App State
  isDarkTheme: boolean;
  autosaveStatus: 'saved' | 'saving' | 'error' | 'idle';
  lastAutosaveTime: number | null;

  // Project Lifecycle Actions
  newProject: (name?: string) => void;
  setProjectName: (name: string) => void;
  setCanvasBackgroundColor: (color: string) => void;
  loadProject: (doc: CanvasForgeDocument, filePath?: string) => void;
  saveProjectLocally: (forceDialog?: boolean) => Promise<boolean>;
  openProjectLocally: () => Promise<boolean>;
  setFilePath: (path: string | null) => void;

  // Canvas & Interaction Actions
  setActiveTool: (tool: ToolType) => void;
  setSelectedIds: (ids: string[]) => void;
  setHoveredId: (id: string | null) => void;
  setViewport: (viewport: Partial<ViewportTransform>) => void;
  resetViewport: () => void;
  toggleTheme: () => void;
  setCursorPos: (pos: { x: number; y: number }) => void;
  setActiveGuides: (guides: SnapGuide[]) => void;
  toggleRulers: () => void;
  toggleSnapToObjects: () => void;
  toggleOutlines: () => void;
  togglePixelGrid: () => void;
  toggleSnapToPixelGrid: () => void;
  setEditingPathNodeId: (id: string | null) => void;

  // Scene Graph Mutations
  addNode: (node: SceneNode, parentFrameId?: string) => void;
  addSection: (bounds: { x: number; y: number; width: number; height: number }, name?: string) => void;
  addSlice: (bounds: { x: number; y: number; width: number; height: number }, name?: string) => void;
  updateNode: (id: string, updates: Partial<SceneNode>, skipHistory?: boolean) => void;
  deleteSelected: () => void;
  createFrameFromPreset: (preset: FramePreset, pos?: { x: number; y: number }) => void;
  updateAutoLayout: (frameId: string, updates: Partial<FrameNode>) => void;
  addAutoLayoutToSelection: () => void;
  moveNodeToParent: (nodeId: string, targetParentId: string | null) => void;

  // Components & Design Systems
  createComponentFromSelection: () => void;
  createMultipleComponentsFromSelection: () => void;
  insertComponentInstance: (componentId: string, pos?: { x: number; y: number }) => void;
  detachSelectedInstance: () => void;
  updateComponentProperty: (componentId: string, prop: ComponentProperty) => void;
  addComponentProperty: (componentId: string, prop: ComponentPropertyInput) => void;
  deleteComponentProperty: (componentId: string, propName: string) => void;
  setInstanceOverride: (instanceId: string, targetNodeId: string, updates: Partial<SceneNode>) => void;
  setInstanceVariant: (instanceId: string, variantProps: Record<string, string>) => void;
  createComponentSetFromSelection: () => void;
  addVariantToSelected: () => void;
  duplicateVariant: (variantId: string) => void;
  deleteVariant: (variantId: string) => void;
  renameVariantProperty: (componentSetId: string, oldKey: string, newKey: string) => void;
  removeVariantProperty: (componentSetId: string, propKey: string) => void;
  updateVariantProperties: (componentId: string, properties: Record<string, string>) => void;
  swapInstanceVariant: (instanceId: string, targetVariantComponentId: string) => void;
  updateDesignTokens: (tokens: DesignTokenLibrary) => void;

  // Prototyping
  isPrototypeOpen: boolean;
  openPrototype: () => void;
  closePrototype: () => void;
  isPreviewOpen: boolean;
  openPreview: () => void;
  closePreview: () => void;
  togglePreview: () => void;
  presentationMode: 'present' | 'preview';
  setPresentationMode: (mode: 'present' | 'preview') => void;
  addInteraction: (nodeId: string, interaction: PrototypeInteraction) => void;
  updateInteraction: (nodeId: string, interactionId: string, updates: Partial<PrototypeInteraction>) => void;
  removeInteraction: (nodeId: string, interactionId: string) => void;
  setStartingFrame: (frameId: string) => void;
  activeInspectorTab: 'design' | 'prototype' | 'a11y';
  setActiveInspectorTab: (tab: 'design' | 'prototype' | 'a11y') => void;
  activeInteractionModal: {
    sourceNodeId: string;
    interactionId: string;
    screenX: number;
    screenY: number;
  } | null;
  setActiveInteractionModal: (
    modal: { sourceNodeId: string; interactionId: string; screenX: number; screenY: number } | null
  ) => void;
  selectedInteraction: { sourceNodeId: string; interactionId: string } | null;
  setSelectedInteraction: (
    interaction: { sourceNodeId: string; interactionId: string } | null
  ) => void;

  // Export Dialog
  isExportOpen: boolean;
  openExport: () => void;
  closeExport: () => void;

  // MCP Command Center
  isMcpOpen: boolean;
  openMcp: () => void;
  closeMcp: () => void;

  // AI Design Assistant
  isAiOpen: boolean;
  openAi: () => void;
  closeAi: () => void;

  // Free Icons Library
  isIconsLibraryOpen: boolean;
  openIconsLibrary: () => void;
  closeIconsLibrary: () => void;

  // Design System Control Panel
  isDesignSystemOpen: boolean;
  openDesignSystem: () => void;
  closeDesignSystem: () => void;

  // Plugin System
  isPluginsOpen: boolean;
  openPlugins: () => void;
  closePlugins: () => void;

  // Grouping & Organization
  reorderNode: (draggedId: string, targetId: string, position: 'before' | 'after' | 'inside', duplicate?: boolean) => void;
  reparentNode: (nodeId: string, newParentId: string | null, index?: number) => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  flattenSelected: () => void;
  frameSelected: () => void;
  wrapSelectedInSection: () => void;
  selectChildren: () => void;
  selectParent: () => void;
  hideOtherLayers: () => void;
  lockOtherLayers: () => void;

  // Boolean Operations, Component A-to-Z & Deep Object Operations
  booleanOperation: (op: BooleanOpType) => void;
  simplifySelectedPath: () => void;
  reverseSelectedPath: () => void;
  outlineStrokeSelected: () => void;
  resetSelectedInstanceOverrides: () => void;
  resetInstanceOverrides: () => void;
  pushSelectedOverridesToMain: () => void;
  pushChangesToMain: () => void;
  goToMainComponent: () => void;
  swapSelectedInstanceComponent: (targetComponentId: string) => void;
  selectSameFill: () => void;
  selectSameType: () => void;
  selectSameFont: () => void;
  tidyUpSelection: (gap?: number) => void;
  pasteOverSelection: () => void;

  // FigCraft-Parity Alignment, Arrangement & Navigation
  alignSelected: (alignment: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom') => void;
  distributeSelected: (axis: 'horizontal' | 'vertical') => void;
  tidyUpSelected: () => void;
  roundToPixelsSelected: () => void;
  swapFrameOrientation: () => void;
  navigateFrame: (direction: 'next' | 'prev') => void;
  navigatePage: (direction: 'next' | 'prev') => void;
  replaceSelectionColor: (oldHex: string, newHex: string) => void;

  // Duplication & Clipboard
  duplicateSelected: (offset?: number) => string[];
  copySelected: () => void;
  cutSelected: () => void;
  paste: () => void;
  pasteAt: (worldX?: number, worldY?: number, parentId?: string) => void;
  pasteToReplace: () => void;
  copiedProperties: {
    fills?: PaintStyle[];
    strokes?: StrokeStyle[];
    effects?: EffectStyle[];
    opacity?: number;
    cornerRadius?: number | number[];
  } | null;
  copyProperties: () => void;
  pasteProperties: () => void;
  maskSelected: () => void;
  setMaskType: (nodeId: string, maskType: MaskType) => void;

  // Panel Visibility
  showLeftSidebar: boolean;
  showRightInspector: boolean;
  togglePanels: () => void;
  setShowLeftSidebar: (show: boolean) => void;
  setShowRightInspector: (show: boolean) => void;

  // Transform & Quick Edit
  flipHorizontalSelected: () => void;
  flipVerticalSelected: () => void;
  toggleLockSelected: () => void;
  toggleVisibilitySelected: () => void;
  nudgeSelected: (dx: number, dy: number) => void;
  findNode: (id: string) => SceneNode | null;

  // Layer Reordering (Z-index)
  bringForward: () => void;
  sendBackward: () => void;
  bringToFront: () => void;
  sendToBack: () => void;

  // History Actions
  commitHistory: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Autosave
  triggerAutosave: () => Promise<void>;
  restoreAutosaveDraft: () => Promise<boolean>;
}

const history = new HistoryManager<CanvasForgeDocument>(80);

function shiftNodeSubtree(node: SceneNode, dx: number, dy: number): SceneNode {
  if (dx === 0 && dy === 0) return node;

  const shiftedChildren = node.children
    ? node.children.map((c) => shiftNodeSubtree(c, dx, dy))
    : undefined;

  if (node.type === 'path') {
    const pn = node as PathNode;
    const pts = pn.points ? VectorShapeRenderer.translatePoints(pn.points, dx, dy) : undefined;
    const pData = pn.pathData
      ? pts && pts.length > 0
        ? VectorShapeRenderer.pointsToSvgPath(pts, pn.isClosed)
        : VectorShapeRenderer.translateSvgPath(pn.pathData, dx, dy)
      : pn.pathData;
    return {
      ...pn,
      x: pn.x + dx,
      y: pn.y + dy,
      points: pts,
      pathData: pData,
      ...(shiftedChildren !== undefined ? { children: shiftedChildren } : {}),
    } as PathNode;
  }

  return {
    ...node,
    x: node.x + dx,
    y: node.y + dy,
    ...(shiftedChildren !== undefined ? { children: shiftedChildren } : {}),
  } as SceneNode;
}

function applyPositionMapToNodes(
  nodes: SceneNode[],
  posMap: Map<string, { x: number; y: number }>
): SceneNode[] {
  return nodes.map((n) => {
    const pos = posMap.get(n.id);
    if (pos) {
      return shiftNodeSubtree(n, pos.x - n.x, pos.y - n.y);
    }
    if (n.children && n.children.length > 0) {
      return { ...n, children: applyPositionMapToNodes(n.children, posMap) };
    }
    return n;
  });
}

function replaceColorInNodeSubtree(
  node: SceneNode,
  oldHexLower: string,
  newHex: string
): { node: SceneNode; changed: boolean } {
  let changed = false;

  const nextFills = node.fills.map((paint) => {
    let paintChanged = false;
    let nextColor = paint.color;
    if (nextColor && nextColor.trim().toLowerCase() === oldHexLower) {
      nextColor = newHex;
      paintChanged = true;
    }
    let nextStops = paint.stops;
    if (nextStops) {
      nextStops = nextStops.map((stop) => {
        if (stop.color.trim().toLowerCase() === oldHexLower) {
          paintChanged = true;
          return { ...stop, color: newHex };
        }
        return stop;
      });
    }
    if (paintChanged) {
      changed = true;
      return { ...paint, color: nextColor, ...(nextStops ? { stops: nextStops } : {}) };
    }
    return paint;
  });

  const nextStrokes = node.strokes.map((stroke) => {
    if (stroke.color.trim().toLowerCase() === oldHexLower) {
      changed = true;
      return { ...stroke, color: newHex };
    }
    return stroke;
  });

  let nextBg: string | undefined;
  if (node.type === 'frame') {
    const frame = node as FrameNode;
    if (frame.backgroundColor && frame.backgroundColor.trim().toLowerCase() === oldHexLower) {
      nextBg = newHex;
      changed = true;
    }
  }

  let nextChildren = node.children;
  if (node.children && node.children.length > 0) {
    let childrenChanged = false;
    nextChildren = node.children.map((child) => {
      const res = replaceColorInNodeSubtree(child, oldHexLower, newHex);
      if (res.changed) childrenChanged = true;
      return res.node;
    });
    if (childrenChanged) changed = true;
  }

  if (!changed) return { node, changed: false };

  return {
    node: {
      ...node,
      fills: nextFills,
      strokes: nextStrokes,
      ...(nextBg !== undefined ? { backgroundColor: nextBg } : {}),
      ...(nextChildren !== undefined ? { children: nextChildren } : {}),
    } as SceneNode,
    changed: true,
  };
}

function updateSelectedPathNodes(
  document: CanvasForgeDocument,
  targetIds: string[],
  transform: (node: PathNode) => PathNode | null
): CanvasForgeDocument['pages'] | null {
  if (targetIds.length === 0) return null;

  const targetSet = new Set(targetIds);
  const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
  let changed = false;

  const mapNodes = (nodes: SceneNode[]): SceneNode[] =>
    nodes.map((n) => {
      if (targetSet.has(n.id) && n.type === 'path') {
        const nextNode = transform(n as PathNode);
        if (nextNode) {
          changed = true;
          return nextNode;
        }
      }
      if (n.children && n.children.length > 0) {
        return { ...n, children: mapNodes(n.children) };
      }
      return n;
    });

  const updatedNodes = mapNodes(activePage.nodes);
  if (!changed) return null;

  return document.pages.map((p) =>
    p.id === activePage.id ? { ...p, nodes: updatedNodes } : p
  );
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  document: createDefaultProject(),
  filePath: null,
  isDirty: false,

  viewport: {
    panX: 80,
    panY: 80,
    zoom: 0.65,
  },
  cursorWorldPos: { x: 0, y: 0 },

  activeTool: 'select',
  selectedIds: [],
  hoveredId: null,
  clipboard: [],
  copiedProperties: null,

  activeGuides: [],
  showRulers: true,
  snapToObjects: true,
  showOutlines: false,
  showPixelGrid: false,
  snapToPixelGrid: false,
  editingPathNodeId: null,
  isPrototypeOpen: false,
  isPreviewOpen: false,
  presentationMode: 'present',
  activeInspectorTab: 'design',
  activeInteractionModal: null,
  selectedInteraction: null,
  isExportOpen: false,
  isMcpOpen: false,
  isAiOpen: false,
  isIconsLibraryOpen: false,
  isDesignSystemOpen: false,
  isPluginsOpen: false,

  isDarkTheme: true,
  showLeftSidebar: true,
  showRightInspector: true,
  togglePanels: () =>
    set((state) => {
      const next = !(state.showLeftSidebar || state.showRightInspector);
      return { showLeftSidebar: next, showRightInspector: next };
    }),
  setShowLeftSidebar: (show) => set({ showLeftSidebar: show }),
  setShowRightInspector: (show) => set({ showRightInspector: show }),
  autosaveStatus: 'idle',
  lastAutosaveTime: null,

  newProject: (name = 'Untitled Project') => {
    history.clear();
    const newDoc = createDefaultProject(name);
    set({
      document: newDoc,
      filePath: null,
      isDirty: false,
      selectedIds: [],
      hoveredId: null,
      clipboard: [],
      activeGuides: [],
      viewport: { panX: 80, panY: 80, zoom: 0.65 },
      autosaveStatus: 'idle',
    });
  },

  setProjectName: (name: string) => {
    const { document } = get();
    const trimmed = name.trim();
    if (!trimmed || trimmed === document.name) return;
    history.push(document);
    set({
      document: {
        ...document,
        name: trimmed,
        updatedAt: Date.now(),
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  setCanvasBackgroundColor: (color: string) => {
    const { document } = get();
    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const updatedPages = document.pages.map((p) => (p.id === activePage.id ? { ...p, backgroundColor: color } : p));
    set({
      document: {
        ...document,
        pages: updatedPages,
        updatedAt: Date.now(),
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  loadProject: (doc: CanvasForgeDocument, filePath?: string) => {
    history.clear();
    set({
      document: doc,
      filePath: filePath || null,
      isDirty: false,
      selectedIds: [],
      hoveredId: null,
      activeGuides: [],
      viewport: { panX: 80, panY: 80, zoom: 0.65 },
      autosaveStatus: 'saved',
      lastAutosaveTime: Date.now(),
    });
  },

  saveProjectLocally: async (forceDialog = false) => {
    const { document: docData, filePath } = get();
    set({ autosaveStatus: 'saving' });

    if (typeof window !== 'undefined' && window.electronAPI) {
      try {
        const result = await window.electronAPI.saveProject(docData, filePath || undefined, forceDialog);
        if (result.success && result.filePath) {
          set({
            filePath: result.filePath,
            isDirty: false,
            autosaveStatus: 'saved',
            lastAutosaveTime: Date.now(),
          });
          return true;
        } else {
          set({ autosaveStatus: 'idle' });
          return false;
        }
      } catch (err) {
        console.error('Failed to save project:', err);
        set({ autosaveStatus: 'error' });
        return false;
      }
    } else if (typeof window !== 'undefined' && typeof window.document !== 'undefined') {
      try {
        const jsonStr = ProjectSerialization.serialize(docData);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = `${docData.name || 'project'}.vccanvas`;
        a.click();
        URL.revokeObjectURL(url);
        set({ isDirty: false, autosaveStatus: 'saved', lastAutosaveTime: Date.now() });
        return true;
      } catch (err) {
        console.error('Browser save failed:', err);
        set({ autosaveStatus: 'error' });
        return false;
      }
    }
    return false;
  },

  openProjectLocally: async () => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      try {
        const result = await window.electronAPI.openProject();
        if (result.success && result.data) {
          const parseResult = ProjectSerialization.deserialize(JSON.stringify(result.data));
          if (parseResult.success && parseResult.document) {
            get().loadProject(parseResult.document, result.filePath);
            return true;
          } else {
            alert(`Could not parse VC-Canvas Studio project: ${parseResult.error}`);
            return false;
          }
        }
        return false;
      } catch (err) {
        console.error('Failed to open project:', err);
        return false;
      }
    } else if (typeof window !== 'undefined' && typeof window.document !== 'undefined') {
      return new Promise<boolean>((resolve) => {
        const input = window.document.createElement('input');
        input.type = 'file';
        input.accept = '.vccanvas,.canvasforge,.cf,.json';
        input.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) {
            resolve(false);
            return;
          }
          const text = await file.text();
          const parseResult = ProjectSerialization.deserialize(text);
          if (parseResult.success && parseResult.document) {
            get().loadProject(parseResult.document, file.name);
            resolve(true);
          } else {
            alert(`Could not parse file: ${parseResult.error}`);
            resolve(false);
          }
        };
        input.click();
      });
    }
    return false;
  },

  setFilePath: (path: string | null) => set({ filePath: path }),

  setActiveTool: (tool: ToolType) => set({ activeTool: tool }),

  setSelectedIds: (ids: string[]) => set({ selectedIds: ids }),

  setHoveredId: (id: string | null) => set({ hoveredId: id }),

  setViewport: (vpUpdate: Partial<ViewportTransform>) => {
    set((state) => ({
      viewport: { ...state.viewport, ...vpUpdate },
    }));
  },

  resetViewport: () => {
    set({ viewport: { panX: 100, panY: 100, zoom: 1.0 } });
  },

  toggleTheme: () => {
    set((state) => {
      const next = !state.isDarkTheme;
      if (typeof window !== 'undefined' && window.document) {
        if (next) {
          window.document.documentElement.classList.add('dark');
          window.document.documentElement.classList.remove('light');
        } else {
          window.document.documentElement.classList.add('light');
          window.document.documentElement.classList.remove('dark');
        }
      }
      return { isDarkTheme: next };
    });
  },

  setCursorPos: (pos: { x: number; y: number }) => set({ cursorWorldPos: pos }),

  setActiveGuides: (guides: SnapGuide[]) => set({ activeGuides: guides }),

  toggleRulers: () => set((state) => ({ showRulers: !state.showRulers })),

  toggleSnapToObjects: () => set((state) => ({ snapToObjects: !state.snapToObjects })),

  toggleOutlines: () => set((state) => ({ showOutlines: !state.showOutlines })),

  togglePixelGrid: () => set((state) => ({ showPixelGrid: !state.showPixelGrid })),

  toggleSnapToPixelGrid: () => set((state) => ({ snapToPixelGrid: !state.snapToPixelGrid })),

  setEditingPathNodeId: (id: string | null) => set({ editingPathNodeId: id }),

  commitHistory: () => {
    const { document } = get();
    history.push(document);
    set({ isDirty: true });
    get().triggerAutosave();
  },

  addNode: (node: SceneNode, parentFrameId?: string) => {
    const { document } = get();
    history.push(document);

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const targetParent = parentFrameId || node.parentId;
    let pageNodes = activePage.nodes;
    if (targetParent) {
      const addToParent = (list: SceneNode[]): SceneNode[] => {
        return list.map((item) => {
          if (item.id === targetParent) {
            return {
              ...item,
              children: [...(item.children || []), { ...node, parentId: targetParent }],
            };
          }
          if (item.children) {
            return { ...item, children: addToParent(item.children) };
          }
          return item;
        });
      };
      pageNodes = addToParent(pageNodes);
    } else {
      pageNodes = [...pageNodes, node];
    }

    const processedNodes = AutoLayoutEngine.runPageLayoutPass(pageNodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return {
          ...page,
          nodes: processedNodes,
        };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [node.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  updateNode: (id: string, updates: Partial<SceneNode>, skipHistory: boolean = false) => {
    const { document } = get();
    if (!skipHistory) {
      history.push(document);
    }

    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        if (node.id === id) {
          const dx = updates.x !== undefined ? updates.x - node.x : 0;
          const dy = updates.y !== undefined ? updates.y - node.y : 0;
          let shiftedChildren = node.children;

          // If a container (frame, group, component) is moved by dx/dy, recursively shift all child positions in lockstep
          if ((dx !== 0 || dy !== 0) && node.children && node.children.length > 0) {
            const shiftChildrenRecursive = (children: SceneNode[]): SceneNode[] => {
              return children.map((c) => {
                if (c.type === 'path') {
                  const pn = c as PathNode;
                  const pts = pn.points ? VectorShapeRenderer.translatePoints(pn.points, dx, dy) : undefined;
                  const pData = pn.pathData
                    ? pts && pts.length > 0
                      ? VectorShapeRenderer.pointsToSvgPath(pts, pn.isClosed)
                      : VectorShapeRenderer.translateSvgPath(pn.pathData, dx, dy)
                    : pn.pathData;
                  return {
                    ...pn,
                    x: pn.x + dx,
                    y: pn.y + dy,
                    points: pts,
                    pathData: pData,
                  } as PathNode;
                }

                return {
                  ...c,
                  x: c.x + dx,
                  y: c.y + dy,
                  ...(c.children ? { children: shiftChildrenRecursive(c.children) } : {}),
                } as SceneNode;
              });
            };
            shiftedChildren = shiftChildrenRecursive(node.children);
          }

          // If node itself is a PathNode and moved by dx/dy, shift its points and pathData in lockstep!
          let nodeUpdates = { ...updates };
          if (node.type === 'path' && (dx !== 0 || dy !== 0)) {
            const pn = node as PathNode;
            const pts = pn.points ? VectorShapeRenderer.translatePoints(pn.points, dx, dy) : undefined;
            const pData = pn.pathData
              ? pts && pts.length > 0
                ? VectorShapeRenderer.pointsToSvgPath(pts, pn.isClosed)
                : VectorShapeRenderer.translateSvgPath(pn.pathData, dx, dy)
              : pn.pathData;
            nodeUpdates = {
              ...nodeUpdates,
              points: pts,
              pathData: pData,
            } as any;
          }

          let updated = {
            ...node,
            ...nodeUpdates,
            ...(shiftedChildren !== undefined ? { children: shiftedChildren } : {}),
          } as SceneNode;

          // If frame with auto layout, recalculate layout of children
          if (
            updated.type === 'frame' &&
            (updated as FrameNode).layoutMode &&
            (updated as FrameNode).layoutMode !== 'none'
          ) {
            updated = AutoLayoutEngine.calculateLayout(updated as FrameNode);
          }

          // If frame without auto layout resized, apply responsive constraints to children
          if (
            updated.type === 'frame' &&
            (!updated.layoutMode || updated.layoutMode === 'none') &&
            (updates.width !== undefined || updates.height !== undefined)
          ) {
            updated = AutoLayoutEngine.applyConstraints(
              updated as FrameNode,
              node.width,
              node.height
            );
          }
          return updated;
        }
        if (node.children) {
          const updatedChildren = updateInList(node.children);
          let containerNode = {
            ...node,
            children: updatedChildren,
          };
          if (
            containerNode.type === 'frame' &&
            (containerNode as FrameNode).layoutMode &&
            (containerNode as FrameNode).layoutMode !== 'none'
          ) {
            containerNode = AutoLayoutEngine.calculateLayout(containerNode as FrameNode);
          }
          return containerNode;
        }
        return node;
      });
    };

    const syncGroupBounds = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        const withChildren = node.children ? { ...node, children: syncGroupBounds(node.children) } : node;
        if (withChildren.type === 'group' && withChildren.children && withChildren.children.length > 0) {
          const b = TransformManager.getCollectiveBounds(withChildren.children);
          if (b) {
            return {
              ...withChildren,
              x: b.x,
              y: b.y,
              width: Math.max(1, b.width),
              height: Math.max(1, b.height),
            };
          }
        }
        return withChildren;
      });
    };

    let updatedPages = document.pages.map((page) => ({
      ...page,
      nodes: AutoLayoutEngine.runPageLayoutPass(syncGroupBounds(updateInList(page.nodes))),
    }));

    // If an edited node was a ComponentNode or belongs to one, sync all instances across the document!
    const findMaster = (list: SceneNode[]): ComponentNode | null => {
      for (const n of list) {
        if (n.type === 'component') {
          if (n.id === id) return n as ComponentNode;
          const hasChild = (children: SceneNode[]): boolean => {
            for (const c of children) {
              if (c.id === id) return true;
              if (c.children && hasChild(c.children)) return true;
            }
            return false;
          };
          if (n.children && hasChild(n.children)) {
            return n as ComponentNode;
          }
        }
        if (n.children) {
          const res = findMaster(n.children);
          if (res) return res;
        }
      }
      return null;
    };

    let masterComp: ComponentNode | null = null;
    for (const page of updatedPages) {
      masterComp = findMaster(page.nodes);
      if (masterComp) break;
    }

    if (masterComp) {
      updatedPages = updatedPages.map((page) => ({
        ...page,
        nodes: ComponentEngine.syncAllInstances(page.nodes, masterComp!),
      }));
    }

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    if (!skipHistory) {
      get().triggerAutosave();
    }
  },

  createFrameFromPreset: (preset: FramePreset, pos?: { x: number; y: number }) => {
    const { document, viewport } = get();
    history.push(document);

    const centerWorld = pos || CoordinateTransform.screenToWorld(600, 400, viewport);
    const newFrame: FrameNode = {
      id: `frame_${Date.now()}`,
      name: preset.name,
      type: 'frame',
      x: Math.round(centerWorld.x - preset.width / 2),
      y: Math.round(centerWorld.y - preset.height / 2),
      width: preset.width,
      height: preset.height,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      isArtboard: true,
      layoutMode: 'none',
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return {
          ...page,
          nodes: [...page.nodes, newFrame],
        };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [newFrame.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  addSection: (bounds: { x: number; y: number; width: number; height: number }, name?: string) => {
    const { document } = get();
    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const newSection: SectionNode = {
      id: `section_${Date.now()}`,
      name: name || `Section ${activePage.nodes.filter((n) => n.type === 'section').length + 1}`,
      type: 'section',
      x: bounds.x,
      y: bounds.y,
      width: Math.max(80, bounds.width),
      height: Math.max(80, bounds.height),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      children: [],
      fills: [{ id: 'f_sec', type: 'solid', color: '#27272a', opacity: 0.35, visible: true }],
      strokes: [{ id: 's_sec', color: '#3f3f46', width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
      effects: [],
    };
    get().addNode(newSection);
    set({ selectedIds: [newSection.id] });
  },

  addSlice: (bounds: { x: number; y: number; width: number; height: number }, name?: string) => {
    const { document } = get();
    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const newSlice: SliceNode = {
      id: `slice_${Date.now()}`,
      name: name || `Slice ${activePage.nodes.filter((n) => n.type === 'slice').length + 1}`,
      type: 'slice',
      x: bounds.x,
      y: bounds.y,
      width: Math.max(20, bounds.width),
      height: Math.max(20, bounds.height),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      exportFormat: 'png',
      exportScale: 1,
      fills: [],
      strokes: [{ id: 's_slice', color: '#00c4b4', width: 1, align: 'center', style: 'dashed', opacity: 1, visible: true }],
      effects: [],
    };
    get().addNode(newSlice);
    set({ selectedIds: [newSlice.id] });
  },

  updateAutoLayout: (frameId: string, updates: Partial<FrameNode>) => {
    get().updateNode(frameId, updates);
  },

  addAutoLayoutToSelection: () => {
    const { document, selectedIds, updateAutoLayout } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const findNodesRecursive = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        if (ids.includes(n.id)) res.push(n);
        if (n.children) res.push(...findNodesRecursive(n.children, ids));
      }
      return res;
    };

    const selectedNodes = findNodesRecursive(activePage.nodes, selectedIds);
    if (selectedNodes.length === 0) return;

    if (selectedNodes.length === 1 && selectedNodes[0].type === 'frame') {
      const frame = selectedNodes[0] as FrameNode;
      const currentMode = frame.layoutMode;
      const nextMode = currentMode && currentMode !== 'none' ? 'none' : 'vertical';
      updateAutoLayout(frame.id, {
        layoutMode: nextMode,
        itemSpacing: frame.itemSpacing ?? 8,
        padding: frame.padding ?? 8,
        layoutSizingHorizontal: frame.layoutSizingHorizontal ?? 'hug',
        layoutSizingVertical: frame.layoutSizingVertical ?? 'hug',
      });
      return;
    }

    history.push(document);
    const bounds = TransformManager.getCollectiveBounds(selectedNodes);
    if (!bounds) return;

    const frameId = `autolayout_${Date.now()}`;
    const autoLayoutFrame: FrameNode = {
      id: frameId,
      name: `Frame ${activePage.nodes.filter((n) => n.type === 'frame').length + 1}`,
      type: 'frame',
      x: bounds.x,
      y: bounds.y,
      width: Math.max(20, bounds.width),
      height: Math.max(20, bounds.height),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: 'transparent',
      clipContent: false,
      isArtboard: false,
      layoutMode: 'vertical',
      itemSpacing: 8,
      padding: 8,
      primaryAxisAlign: 'start',
      counterAxisAlign: 'start',
      layoutSizingHorizontal: 'hug',
      layoutSizingVertical: 'hug',
      fills: [],
      strokes: [],
      effects: [],
      children: selectedNodes.map((n) => ({
        ...n,
        parentId: frameId,
      })),
    };

    const computedFrame = AutoLayoutEngine.calculateLayout(autoLayoutFrame);

    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const directMatches = nodes.filter((n) => selectedIds.includes(n.id));
      if (directMatches.length > 0 && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, computedFrame);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);
    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: AutoLayoutEngine.runPageLayoutPass(newNodes) };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [frameId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  moveNodeToParent: (nodeId: string, targetParentId: string | null) => {
    get().reparentNode(nodeId, targetParentId);
  },

  reparentNode: (nodeId: string, newParentId: string | null, index?: number) => {
    if (newParentId === nodeId) return;

    const { document } = get();
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const isDescendant = (parent: SceneNode, searchId: string): boolean => {
      if (!parent.children) return false;
      for (const child of parent.children) {
        if (child.id === searchId || isDescendant(child, searchId)) return true;
      }
      return false;
    };

    if (newParentId) {
      const sourceNode = get().findNode(nodeId);
      if (sourceNode && isDescendant(sourceNode, newParentId)) {
        return;
      }
    }

    history.push(document);

    let targetNode: SceneNode | null = null;
    const findAndRemove = (list: SceneNode[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const item of list) {
        if (item.id === nodeId) {
          targetNode = item;
          continue;
        }
        if (item.children) {
          res.push({ ...item, children: findAndRemove(item.children) });
        } else {
          res.push(item);
        }
      }
      return res;
    };

    let cleanedNodes = findAndRemove(activePage.nodes);
    if (!targetNode) return;

    const movedNode: SceneNode = {
      ...(targetNode as SceneNode),
      parentId: newParentId || undefined,
    };

    const insertAt = (list: SceneNode[], item: SceneNode, insertIdx?: number): SceneNode[] => {
      const copy = [...list];
      if (insertIdx === undefined) {
        copy.push(item);
      } else {
        const clamped = Math.max(0, Math.min(copy.length, insertIdx));
        copy.splice(clamped, 0, item);
      }
      return copy;
    };

    if (newParentId) {
      const insertIntoParent = (list: SceneNode[]): SceneNode[] => {
        return list.map((item) => {
          if (item.id === newParentId) {
            return {
              ...item,
              children: insertAt(item.children || [], movedNode, index),
            };
          }
          if (item.children) {
            return { ...item, children: insertIntoParent(item.children) };
          }
          return item;
        });
      };
      cleanedNodes = insertIntoParent(cleanedNodes);
    } else {
      cleanedNodes = insertAt(cleanedNodes, movedNode, index);
    }

    const processedNodes = AutoLayoutEngine.runPageLayoutPass(cleanedNodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return {
          ...page,
          nodes: processedNodes,
        };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [nodeId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  reorderNode: (
    draggedId: string,
    targetId: string,
    position: 'before' | 'after' | 'inside',
    duplicate: boolean = false
  ) => {
    if (draggedId === targetId && (!duplicate || position === 'inside')) return;

    const { document } = get();
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    // Helper to check circular descendant references
    const isDescendant = (parent: SceneNode, searchId: string): boolean => {
      if (!parent.children) return false;
      for (const child of parent.children) {
        if (child.id === searchId || isDescendant(child, searchId)) return true;
      }
      return false;
    };

    const draggedNode = get().findNode(draggedId);
    if (!draggedNode) return;
    if (isDescendant(draggedNode, targetId)) return;

    history.push(document);

    // Compute absolute world position of a node
    const getWorldPos = (nodeId: string, list: SceneNode[], currentOffset = { x: 0, y: 0 }): { x: number; y: number } | null => {
      for (const item of list) {
        if (item.id === nodeId) {
          return { x: currentOffset.x + item.x, y: currentOffset.y + item.y };
        }
        if (item.children) {
          const res = getWorldPos(nodeId, item.children, { x: currentOffset.x + item.x, y: currentOffset.y + item.y });
          if (res) return res;
        }
      }
      return null;
    };

    const sourceWorldPos = getWorldPos(draggedId, activePage.nodes) || { x: draggedNode.x, y: draggedNode.y };

    const updateIdsDeep = (node: SceneNode, pId?: string): SceneNode => {
      const cloneId = `${node.id}_copy_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      return {
        ...node,
        id: cloneId,
        parentId: pId,
        ...(node.children ? { children: node.children.map((c) => updateIdsDeep(c, cloneId)) } : {}),
      } as SceneNode;
    };

    let extractedNode: SceneNode | null = null;
    if (duplicate) {
      if (draggedNode.type === 'component') {
        extractedNode = ComponentEngine.createInstance(draggedNode as ComponentNode);
      } else {
        const clone = JSON.parse(JSON.stringify(draggedNode));
        extractedNode = updateIdsDeep(clone);
        extractedNode.name = `${draggedNode.name} Copy`;
      }
    }

    const removeNodeRecursive = (list: SceneNode[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const item of list) {
        if (item.id === draggedId && !duplicate) {
          extractedNode = item;
          continue;
        }
        if (item.children) {
          res.push({ ...item, children: removeNodeRecursive(item.children) });
        } else {
          res.push(item);
        }
      }
      return res;
    };

    let cleanedNodes = removeNodeRecursive(activePage.nodes);
    if (!extractedNode) return;

    const movingNode = extractedNode;

    const getContainerWorldPos = (containerId: string | null): { x: number; y: number } => {
      if (!containerId) return { x: 0, y: 0 };
      const pos = getWorldPos(containerId, activePage.nodes);
      return pos || { x: 0, y: 0 };
    };

    if (position === 'inside') {
      const targetContainerWorldPos = getContainerWorldPos(targetId);
      movingNode.x = sourceWorldPos.x - targetContainerWorldPos.x;
      movingNode.y = sourceWorldPos.y - targetContainerWorldPos.y;
      movingNode.parentId = targetId;

      const insertInside = (list: SceneNode[]): SceneNode[] => {
        return list.map((item) => {
          if (item.id === targetId) {
            return {
              ...item,
              children: [...(item.children || []), movingNode],
            };
          }
          if (item.children) {
            return { ...item, children: insertInside(item.children) };
          }
          return item;
        });
      };
      cleanedNodes = insertInside(cleanedNodes);
    } else {
      const findParentId = (list: SceneNode[], tId: string, currentParentId: string | null = null): string | null => {
        for (const item of list) {
          if (item.id === tId) return currentParentId;
          if (item.children) {
            const found = findParentId(item.children, tId, item.id);
            if (found !== null) return found;
          }
        }
        return null;
      };

      const targetParentId = findParentId(cleanedNodes, targetId);
      const parentWorldPos = getContainerWorldPos(targetParentId);
      movingNode.x = sourceWorldPos.x - parentWorldPos.x;
      movingNode.y = sourceWorldPos.y - parentWorldPos.y;
      movingNode.parentId = targetParentId || undefined;

      const insertSibling = (list: SceneNode[]): SceneNode[] => {
        const targetIdx = list.findIndex((n) => n.id === targetId);
        if (targetIdx !== -1) {
          const next = [...list];
          const insertIdx = position === 'before' ? targetIdx : targetIdx + 1;
          next.splice(insertIdx, 0, movingNode);
          return next;
        }
        return list.map((item) => {
          if (item.children) {
            return { ...item, children: insertSibling(item.children) };
          }
          return item;
        });
      };

      cleanedNodes = insertSibling(cleanedNodes);
    }

    const processedNodes = AutoLayoutEngine.runPageLayoutPass(cleanedNodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return {
          ...page,
          nodes: processedNodes,
        };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [movingNode.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  createComponentFromSelection: () => {
    const { document, selectedIds, groupSelected } = get();
    if (selectedIds.length === 0) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    // If multiple items selected, group them first
    let targetNodeId = selectedIds[0];
    if (selectedIds.length > 1) {
      groupSelected();
      const afterGroupState = get();
      targetNodeId = afterGroupState.selectedIds[0];
    }

    const currentDoc = get().document;
    const curPage = currentDoc.pages.find((p) => p.id === currentDoc.activePageId) || currentDoc.pages[0];

    const convertInList = (nodes: SceneNode[]): { updated: SceneNode[]; createdComp: ComponentNode | null } => {
      let created: ComponentNode | null = null;
      const list = nodes.map((n) => {
        if (n.id === targetNodeId) {
          created = ComponentEngine.createMasterComponent(n);
          return created;
        }
        if (n.children) {
          const res = convertInList(n.children);
          if (res.createdComp) created = res.createdComp;
          return { ...n, children: res.updated };
        }
        return n;
      });
      return { updated: list, createdComp: created };
    };

    const { updated, createdComp } = convertInList(curPage.nodes);
    if (!createdComp) return;

    const updatedPages = currentDoc.pages.map((p) => (p.id === curPage.id ? { ...p, nodes: updated } : p));

    set({
      document: {
        ...currentDoc,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [createdComp.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  createMultipleComponentsFromSelection: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const selectedSet = new Set(selectedIds);
    const createdIds: string[] = [];

    const convertMultipleInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (selectedSet.has(n.id)) {
          if (n.type === 'component') {
            createdIds.push(n.id);
            return n;
          }
          const comp = ComponentEngine.createMasterComponent(n);
          createdIds.push(comp.id);
          return comp;
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: convertMultipleInList(n.children) };
        }
        return n;
      });
    };

    const updatedNodes = convertMultipleInList(activePage.nodes);
    if (createdIds.length === 0) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: updatedNodes } : p
    );

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: createdIds,
      isDirty: true,
    });
    get().triggerAutosave();
  },

  insertComponentInstance: (componentId: string, pos?: { x: number; y: number }) => {
    const { document, viewport } = get();
    history.push(document);

    // Find master component across all pages
    let master: ComponentNode | null = null;
    const findMaster = (list: SceneNode[]): ComponentNode | null => {
      for (const n of list) {
        if (
          n.type === 'component' &&
          ((n as ComponentNode).componentId === componentId || n.id === componentId)
        ) {
          return n as ComponentNode;
        }
        if (n.children) {
          const res = findMaster(n.children);
          if (res) return res;
        }
      }
      return null;
    };

    for (const page of document.pages) {
      master = findMaster(page.nodes);
      if (master) break;
    }

    if (!master) return;

    const centerWorld = pos || CoordinateTransform.screenToWorld(600, 400, viewport);
    const instance = ComponentEngine.createInstance(master, centerWorld);

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const updatedPages = document.pages.map((p) => {
      if (p.id === activePage.id) {
        return {
          ...p,
          nodes: [...p.nodes, instance],
        };
      }
      return p;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [instance.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  detachSelectedInstance: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length !== 1) return;

    history.push(document);
    const instanceId = selectedIds[0];

    const detachInList = (nodes: SceneNode[]): { updated: SceneNode[]; detachedFrame: FrameNode | null } => {
      let detached: FrameNode | null = null;
      const list = nodes.map((n) => {
        if (n.id === instanceId && n.type === 'instance') {
          detached = ComponentEngine.detachInstance(n as InstanceNode);
          return detached;
        }
        if (n.children) {
          const res = detachInList(n.children);
          if (res.detachedFrame) detached = res.detachedFrame;
          return { ...n, children: res.updated };
        }
        return n;
      });
      return { updated: list, detachedFrame: detached };
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: detachInList(p.nodes).updated,
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  updateComponentProperty: (componentId: string, prop: ComponentProperty) => {
    const { document } = get();
    history.push(document);

    const updateCompInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (
          n.type === 'component' &&
          ((n as ComponentNode).componentId === componentId || n.id === componentId)
        ) {
          const comp = n as ComponentNode;
          const existingProps = comp.properties || [];
          const idx = existingProps.findIndex((p) => p.id === prop.id);
          const updatedProps = idx >= 0 ? [...existingProps] : [...existingProps, prop];
          if (idx >= 0) updatedProps[idx] = prop;
          return { ...comp, properties: updatedProps };
        }
        if (n.children) {
          return { ...n, children: updateCompInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: updateCompInList(p.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  addComponentProperty: (componentId: string, prop: ComponentPropertyInput) => {
    const { document } = get();
    history.push(document);

    let updatedMaster: ComponentNode | null = null;
    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (
          (n.type === 'component' && ((n as ComponentNode).componentId === componentId || n.id === componentId)) ||
          (n.type === 'component-set' && ((n as ComponentSetNode).componentSetId === componentId || n.id === componentId))
        ) {
          const updated = ComponentEngine.addComponentProperty(
            n as ComponentNode | ComponentSetNode,
            prop
          );
          if (updated.type === 'component') {
            updatedMaster = updated as ComponentNode;
          }
          return updated;
        }
        if (n.children) {
          return { ...n, children: updateInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => {
      const nextNodes = updateInList(p.nodes);
      return {
        ...p,
        nodes: updatedMaster ? ComponentEngine.syncAllInstances(nextNodes, updatedMaster) : nextNodes,
      };
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  deleteComponentProperty: (componentId: string, propName: string) => {
    const { document } = get();
    history.push(document);

    let updatedMaster: ComponentNode | null = null;
    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (
          (n.type === 'component' && ((n as ComponentNode).componentId === componentId || n.id === componentId)) ||
          (n.type === 'component-set' && ((n as ComponentSetNode).componentSetId === componentId || n.id === componentId))
        ) {
          const updated = ComponentEngine.deleteComponentProperty(
            n as ComponentNode | ComponentSetNode,
            propName
          );
          if (updated.type === 'component') {
            updatedMaster = updated as ComponentNode;
          }
          return updated;
        }
        if (n.children) {
          return { ...n, children: updateInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => {
      const nextNodes = updateInList(p.nodes);
      return {
        ...p,
        nodes: updatedMaster ? ComponentEngine.syncAllInstances(nextNodes, updatedMaster) : nextNodes,
      };
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  setInstanceOverride: (instanceId: string, targetNodeId: string, updates: Partial<SceneNode>) => {
    const { document } = get();
    history.push(document);

    const overrideInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (n.id === instanceId && n.type === 'instance') {
          return ComponentEngine.setInstanceOverride(n as InstanceNode, targetNodeId, updates);
        }
        if (n.children) {
          return { ...n, children: overrideInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: overrideInList(p.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  setInstanceVariant: (instanceId: string, variantProps: Record<string, string>) => {
    const { document } = get();
    history.push(document);

    let master: ComponentNode | null = null;
    const findMasterByCompId = (list: SceneNode[], compId: string): ComponentNode | null => {
      for (const n of list) {
        if (n.type === 'component' && (n as ComponentNode).componentId === compId) {
          return n as ComponentNode;
        }
        if (n.children) {
          const res = findMasterByCompId(n.children, compId);
          if (res) return res;
        }
      }
      return null;
    };

    const switchInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (n.id === instanceId && n.type === 'instance') {
          const inst = n as InstanceNode;
          for (const page of document.pages) {
            master = findMasterByCompId(page.nodes, inst.componentId);
            if (master) break;
          }
          if (master) {
            return ComponentEngine.switchVariant(inst, master, variantProps);
          }
        }
        if (n.children) {
          return { ...n, children: switchInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: switchInList(p.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  updateDesignTokens: (tokens: DesignTokenLibrary) => {
    const { document } = get();
    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        designTokens: tokens,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  createComponentSetFromSelection: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const findNodesRecursive = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        if (ids.includes(n.id)) res.push(n);
        if (n.children) res.push(...findNodesRecursive(n.children, ids));
      }
      return res;
    };

    const selectedNodes = findNodesRecursive(activePage.nodes, selectedIds);
    if (selectedNodes.length === 0) return;

    const componentNodes: ComponentNode[] = selectedNodes.map((n) => {
      if (n.type === 'component') return n as ComponentNode;
      return ComponentEngine.createMasterComponent(n);
    });

    let componentSet: ComponentSetNode;
    let selectedId: string;

    if (componentNodes.length === 1) {
      const { componentSet: setObj, newVariant } = ComponentEngine.convertComponentToComponentSet(componentNodes[0]);
      componentSet = setObj;
      selectedId = newVariant.id;
    } else {
      componentSet = ComponentEngine.createComponentSet(componentNodes, 'Component');
      selectedId = componentSet.children[0]?.id || componentSet.id;
    }

    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const directMatches = nodes.filter((n) => selectedIds.includes(n.id));
      if (directMatches.length > 0 && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, componentSet);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);
    const updatedPages = document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: newNodes } : p));

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      selectedIds: [selectedId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  addVariantToSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const selectedId = selectedIds[0];
    const node = get().findNode(selectedId);
    if (!node) return;

    let targetCompSet: ComponentSetNode | null = null;
    let sourceVariantId: string | undefined = undefined;

    if (node.type === 'component-set') {
      targetCompSet = node as ComponentSetNode;
    } else if (node.type === 'component') {
      const comp = node as ComponentNode;
      if (comp.componentSetId || comp.parentId) {
        const parent = get().findNode(comp.componentSetId || comp.parentId || '');
        if (parent && parent.type === 'component-set') {
          targetCompSet = parent as ComponentSetNode;
          sourceVariantId = comp.id;
        }
      }
    }

    if (targetCompSet) {
      const { updatedSet, newVariant } = ComponentEngine.addVariantToSet(targetCompSet, sourceVariantId);
      const updateInList = (nodes: SceneNode[]): SceneNode[] => {
        return nodes.map((n) => {
          if (n.id === targetCompSet!.id) return updatedSet;
          if (n.children) return { ...n, children: updateInList(n.children) };
          return n;
        });
      };
      const updatedPages = document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: updateInList(p.nodes) } : p));
      set({
        document: { ...document, updatedAt: Date.now(), pages: updatedPages },
        selectedIds: [newVariant.id],
        isDirty: true,
      });
      get().triggerAutosave();
    } else if (node.type === 'component') {
      const comp = node as ComponentNode;
      const { componentSet, newVariant } = ComponentEngine.convertComponentToComponentSet(comp);
      const replaceInList = (nodes: SceneNode[]): SceneNode[] => {
        return nodes.map((n) => {
          if (n.id === comp.id) return componentSet;
          if (n.children) return { ...n, children: replaceInList(n.children) };
          return n;
        });
      };
      const updatedPages = document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: replaceInList(p.nodes) } : p));
      set({
        document: { ...document, updatedAt: Date.now(), pages: updatedPages },
        selectedIds: [newVariant.id],
        isDirty: true,
      });
      get().triggerAutosave();
    }
  },

  duplicateVariant: (variantId: string) => {
    const { document } = get();
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    let duplicatedId: string | null = null;
    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (n.type === 'component-set') {
          const cs = n as ComponentSetNode;
          if (cs.children.some((c) => c.id === variantId)) {
            const res = ComponentEngine.duplicateVariantInSet(cs, variantId);
            if (res) {
              duplicatedId = res.newVariant.id;
              return res.updatedSet;
            }
          }
        }
        if (n.children) {
          return { ...n, children: updateInList(n.children) };
        }
        return n;
      });
    };

    const nextNodes = updateInList(activePage.nodes);
    if (!duplicatedId) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      selectedIds: [duplicatedId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  deleteVariant: (variantId: string) => {
    const { document, selectedIds } = get();
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    let deleted = false;
    let fallbackSelectId: string | null = null;
    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (n.type === 'component-set') {
          const cs = n as ComponentSetNode;
          if (cs.children.some((c) => c.id === variantId)) {
            const updatedSet = ComponentEngine.deleteVariantFromSet(cs, variantId);
            if (updatedSet) {
              deleted = true;
              fallbackSelectId = updatedSet.children[0]?.id || updatedSet.id;
              return updatedSet;
            }
          }
        }
        if (n.children) {
          return { ...n, children: updateInList(n.children) };
        }
        return n;
      });
    };

    const nextNodes = updateInList(activePage.nodes);
    if (!deleted) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    const nextSelectedIds = selectedIds.includes(variantId)
      ? fallbackSelectId
        ? [fallbackSelectId]
        : []
      : selectedIds;

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      selectedIds: nextSelectedIds,
      isDirty: true,
    });
    get().triggerAutosave();
  },

  renameVariantProperty: (componentSetId: string, oldKey: string, newKey: string) => {
    const { document } = get();
    const trimmedNew = newKey.trim();
    if (!trimmedNew || oldKey === trimmedNew) return;

    const variantComponentIds = new Set<string>();
    let changed = false;

    const updateSetInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (
          n.type === 'component-set' &&
          (n.id === componentSetId || (n as ComponentSetNode).componentSetId === componentSetId)
        ) {
          changed = true;
          const updatedSet = ComponentEngine.renameVariantPropertyInSet(
            n as ComponentSetNode,
            oldKey,
            trimmedNew
          );
          for (const child of updatedSet.children) {
            if (child.type === 'component') {
              variantComponentIds.add((child as ComponentNode).componentId);
              variantComponentIds.add(child.id);
            }
          }
          return updatedSet;
        }
        if (n.children) {
          return { ...n, children: updateSetInList(n.children) };
        }
        return n;
      });
    };

    const syncInstancesInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        let current = n;
        if (
          current.type === 'instance' &&
          variantComponentIds.has((current as InstanceNode).componentId)
        ) {
          const inst = current as InstanceNode;
          const prevProps = inst.variantProperties || {};
          if (oldKey in prevProps) {
            const nextProps: Record<string, string> = {};
            for (const [k, v] of Object.entries(prevProps)) {
              nextProps[k === oldKey ? trimmedNew : k] = v;
            }
            current = { ...inst, variantProperties: nextProps };
          }
        }
        if (current.children && current.children.length > 0) {
          return { ...current, children: syncInstancesInList(current.children) };
        }
        return current;
      });
    };

    const pagesWithUpdatedSet = document.pages.map((p) => ({
      ...p,
      nodes: updateSetInList(p.nodes),
    }));
    if (!changed) return;

    history.push(document);
    const updatedPages = pagesWithUpdatedSet.map((p) => ({
      ...p,
      nodes: syncInstancesInList(p.nodes),
    }));

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  removeVariantProperty: (componentSetId: string, propKey: string) => {
    const { document } = get();
    const variantComponentIds = new Set<string>();
    let changed = false;

    const updateSetInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (
          n.type === 'component-set' &&
          (n.id === componentSetId || (n as ComponentSetNode).componentSetId === componentSetId)
        ) {
          changed = true;
          const updatedSet = ComponentEngine.removeVariantPropertyFromSet(
            n as ComponentSetNode,
            propKey
          );
          for (const child of updatedSet.children) {
            if (child.type === 'component') {
              variantComponentIds.add((child as ComponentNode).componentId);
              variantComponentIds.add(child.id);
            }
          }
          return updatedSet;
        }
        if (n.children) {
          return { ...n, children: updateSetInList(n.children) };
        }
        return n;
      });
    };

    const syncInstancesInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        let current = n;
        if (
          current.type === 'instance' &&
          variantComponentIds.has((current as InstanceNode).componentId)
        ) {
          const inst = current as InstanceNode;
          const nextProps = { ...(inst.variantProperties || {}) };
          if (propKey in nextProps) {
            delete nextProps[propKey];
            current = { ...inst, variantProperties: nextProps };
          }
        }
        if (current.children && current.children.length > 0) {
          return { ...current, children: syncInstancesInList(current.children) };
        }
        return current;
      });
    };

    const pagesWithUpdatedSet = document.pages.map((p) => ({
      ...p,
      nodes: updateSetInList(p.nodes),
    }));
    if (!changed) return;

    history.push(document);
    const updatedPages = pagesWithUpdatedSet.map((p) => ({
      ...p,
      nodes: syncInstancesInList(p.nodes),
    }));

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  updateVariantProperties: (componentId: string, properties: Record<string, string>) => {
    const { document } = get();
    history.push(document);

    const propNameStr = Object.entries(properties)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');

    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (n.id === componentId && n.type === 'component') {
          return {
            ...n,
            variantProperties: properties,
            name: propNameStr || n.name,
          } as ComponentNode;
        }
        if (n.children) {
          return { ...n, children: updateInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: updateInList(p.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  swapInstanceVariant: (instanceId: string, targetVariantComponentId: string) => {
    const { document } = get();

    let targetVariant: ComponentNode | null = PrototypeEngine.findComponentMaster(document, targetVariantComponentId);

    if (!targetVariant) {
      const cleanSearch = targetVariantComponentId.replace(/^[❖◇\s]+/, '').trim().toLowerCase();
      const findNodeRecursive = (nodes: SceneNode[]): SceneNode | null => {
        for (const n of nodes) {
          const nClean = (n.name || '').replace(/^[❖◇\s]+/, '').trim().toLowerCase();
          if (
            n.id === targetVariantComponentId ||
            ((n as any).componentId && (n as any).componentId === targetVariantComponentId) ||
            n.name === targetVariantComponentId ||
            nClean === cleanSearch ||
            nClean.endsWith(`=${cleanSearch}`)
          ) {
            return n;
          }
          if (n.children) {
            const found = findNodeRecursive(n.children);
            if (found) return found;
          }
        }
        return null;
      };

      for (const p of document.pages) {
        const found = findNodeRecursive(p.nodes) as ComponentNode | null;
        if (found) {
          targetVariant = found;
          break;
        }
      }
    }

    if (!targetVariant) return;

    history.push(document);

    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        if (node.id === instanceId && node.type === 'instance') {
          const inst = node as InstanceNode;

          const currentMaster = inst.componentId ? PrototypeEngine.findComponentMaster(document, inst.componentId) : null;

          const areFillsEqual = (fa?: any[], fb?: any[]): boolean => {
            if (!fa && !fb) return true;
            if (!fa || !fb || fa.length !== fb.length) return false;
            return fa.every((f, i) => f.color === fb[i].color && f.type === fb[i].type && (f.opacity ?? 1) === (fb[i].opacity ?? 1));
          };

          const areStrokesEqual = (sa?: any[], sb?: any[]): boolean => {
            if (!sa && !sb) return true;
            if (!sa || !sb || sa.length !== sb.length) return false;
            return sa.every((s, i) => s.color === sb[i].color && s.width === sb[i].width && s.style === sb[i].style);
          };

          const clonedChildren: SceneNode[] = (targetVariant.children || []).map((child, idx) => {
            const cleanChildName = (child.name || `child_${idx}`).replace(/^[❖◇\s]+/, '').trim();
            const childClone: any = {
              ...JSON.parse(JSON.stringify(child)),
              id: `${inst.id}__${cleanChildName}_${idx}`,
              parentId: inst.id,
              x: inst.x + (child.x - targetVariant.x),
              y: inst.y + (child.y - targetVariant.y),
            };

            const masterChild = currentMaster?.children?.find(
              (mc) => (mc.name || '').replace(/^[❖◇\s]+/, '').trim() === cleanChildName
            );
            const matchingInstChild = inst.children?.find(
              (ic) => (ic.name || '').replace(/^[❖◇\s]+/, '').trim() === cleanChildName
            );

            // 1. Explicit instance overrides
            if (inst.overrides) {
              const o = inst.overrides[child.id] || inst.overrides[cleanChildName];
              if (o) {
                if ((o as any).text !== undefined && childClone.type === 'text') childClone.text = (o as any).text;
                if (o.fills !== undefined) childClone.fills = o.fills;
                if (o.strokes !== undefined) childClone.strokes = o.strokes;
                if (o.opacity !== undefined) childClone.opacity = o.opacity;
              }
            }

            // 2. Preserved custom user modifications on instance children (different from original master variant)
            if (matchingInstChild) {
              if (childClone.type === 'text' && (matchingInstChild as any).text !== undefined) {
                if (!masterChild || (matchingInstChild as any).text !== (masterChild as any).text) {
                  childClone.text = (matchingInstChild as any).text;
                }
              }
              if (matchingInstChild.fills && matchingInstChild.fills.length > 0) {
                if (masterChild?.fills && !areFillsEqual(matchingInstChild.fills, masterChild.fills)) {
                  childClone.fills = JSON.parse(JSON.stringify(matchingInstChild.fills));
                }
              }
              if (matchingInstChild.strokes && matchingInstChild.strokes.length > 0) {
                if (masterChild?.strokes && !areStrokesEqual(matchingInstChild.strokes, masterChild.strokes)) {
                  childClone.strokes = JSON.parse(JSON.stringify(matchingInstChild.strokes));
                }
              }
            }

            return childClone as SceneNode;
          });

          const cleanVariantName = targetVariant.name.replace(/^[❖◇]\s*/, '').replace(/\s*Instance$/, '');

          return {
            ...inst,
            componentId: targetVariant.componentId || targetVariant.id,
            name: `◇ ${cleanVariantName} Instance`,
            variantProperties: { ...(targetVariant.variantProperties || {}) },
            width: targetVariant.width,
            height: targetVariant.height,
            fills: targetVariant.fills ? JSON.parse(JSON.stringify(targetVariant.fills)) : inst.fills,
            strokes: targetVariant.strokes ? JSON.parse(JSON.stringify(targetVariant.strokes)) : inst.strokes,
            strokeWeight: (targetVariant as any).strokeWeight ?? (inst as any).strokeWeight,
            strokeAlign: (targetVariant as any).strokeAlign ?? (inst as any).strokeAlign,
            effects: targetVariant.effects ? JSON.parse(JSON.stringify(targetVariant.effects)) : inst.effects,
            cornerRadius: (targetVariant as any).cornerRadius ?? (inst as any).cornerRadius,
            opacity: targetVariant.opacity ?? inst.opacity,
            layoutMode: (targetVariant as any).layoutMode ?? (inst as any).layoutMode,
            primaryAxisAlign: (targetVariant as any).primaryAxisAlign ?? (inst as any).primaryAxisAlign,
            counterAxisAlign: (targetVariant as any).counterAxisAlign ?? (inst as any).counterAxisAlign,
            itemSpacing: (targetVariant as any).itemSpacing ?? (inst as any).itemSpacing,
            padding: (targetVariant as any).padding ?? (inst as any).padding,
            children: clonedChildren,
          } as InstanceNode;
        }
        if (node.children) {
          return { ...node, children: updateInList(node.children) };
        }
        return node;
      });
    };

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const updatedPages = document.pages.map((p) => {
      if (p.id === activePage.id) {
        return { ...p, nodes: updateInList(p.nodes) };
      }
      return p;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  openPrototype: () => set({ isPrototypeOpen: true }),
  closePrototype: () => set({ isPrototypeOpen: false }),
  openPreview: () => set({ isPreviewOpen: true }),
  closePreview: () => set({ isPreviewOpen: false }),
  togglePreview: () => set((state) => ({ isPreviewOpen: !state.isPreviewOpen })),
  setPresentationMode: (mode: 'present' | 'preview') => set({ presentationMode: mode }),

  addInteraction: (nodeId: string, interaction: PrototypeInteraction) => {
    const { document } = get();
    history.push(document);

    const updateInterInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        if (node.id === nodeId) {
          const currentInteractions = node.interactions || [];
          return {
            ...node,
            interactions: [...currentInteractions, interaction],
          };
        }
        if (node.children) {
          return { ...node, children: updateInterInList(node.children) };
        }
        return node;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: updateInterInList(p.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  removeInteraction: (nodeId: string, interactionId: string) => {
    const { document } = get();
    history.push(document);

    const removeInterInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        if (node.id === nodeId && node.interactions) {
          return {
            ...node,
            interactions: node.interactions.filter((i) => i.id !== interactionId),
          };
        }
        if (node.children) {
          return { ...node, children: removeInterInList(node.children) };
        }
        return node;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: removeInterInList(p.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  setStartingFrame: (frameId: string) => {
    const { document } = get();
    set({
      document: {
        ...document,
        startingFrameId: frameId,
        updatedAt: Date.now(),
      },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  updateInteraction: (nodeId: string, interactionId: string, updates: Partial<PrototypeInteraction>) => {
    const { document } = get();
    history.push(document);

    const updateInterInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        if (node.id === nodeId && node.interactions) {
          return {
            ...node,
            interactions: node.interactions.map((i) => (i.id === interactionId ? { ...i, ...updates } : i)),
          };
        }
        if (node.children) {
          return { ...node, children: updateInterInList(node.children) };
        }
        return node;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: updateInterInList(p.nodes),
    }));

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  setActiveInspectorTab: (tab: 'design' | 'prototype' | 'a11y') => set({ activeInspectorTab: tab }),
  setActiveInteractionModal: (modal) =>
    set({
      activeInteractionModal: modal,
      selectedInteraction: modal ? { sourceNodeId: modal.sourceNodeId, interactionId: modal.interactionId } : null,
    }),
  setSelectedInteraction: (interaction) => set({ selectedInteraction: interaction }),

  openExport: () => set({ isExportOpen: true }),
  closeExport: () => set({ isExportOpen: false }),

  openMcp: () => set({ isMcpOpen: true }),
  closeMcp: () => set({ isMcpOpen: false }),

  openAi: () => set({ isAiOpen: true }),
  closeAi: () => set({ isAiOpen: false }),

  openIconsLibrary: () => set({ isIconsLibraryOpen: true }),
  closeIconsLibrary: () => set({ isIconsLibraryOpen: false }),

  openDesignSystem: () => set({ isDesignSystemOpen: true }),
  closeDesignSystem: () => set({ isDesignSystemOpen: false }),

  openPlugins: () => set({ isPluginsOpen: true }),
  closePlugins: () => set({ isPluginsOpen: false }),

  deleteSelected: () => {
    const { document, selectedIds, selectedInteraction, removeInteraction } = get();
    if (selectedInteraction) {
      removeInteraction(selectedInteraction.sourceNodeId, selectedInteraction.interactionId);
      set({ selectedInteraction: null, activeInteractionModal: null });
      return;
    }
    if (selectedIds.length === 0) return;

    history.push(document);

    const filterList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes
        .filter((node) => !selectedIds.includes(node.id))
        .map((node) => {
          if (node.children) {
            return {
              ...node,
              children: filterList(node.children),
            };
          }
          return node;
        });
    };

    const updatedPages = document.pages.map((page) => ({
      ...page,
      nodes: filterList(page.nodes),
    }));

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  // Grouping (operates at any tree level: root, inside frames, or nested groups)
  groupSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length < 2) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const findNodesRecursive = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        if (ids.includes(n.id)) res.push(n);
        if (n.children) res.push(...findNodesRecursive(n.children, ids));
      }
      return res;
    };

    const nodesToGroup = findNodesRecursive(activePage.nodes, selectedIds);
    if (nodesToGroup.length < 2) return;

    history.push(document);

    const bounds = TransformManager.getCollectiveBounds(nodesToGroup);
    if (!bounds) return;

    const groupId = `group_${Date.now()}`;
    const groupNode: GroupNode = {
      id: groupId,
      name: `Group ${Math.floor(Math.random() * 1000)}`,
      type: 'group',
      parentId: nodesToGroup[0]?.parentId,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [],
      effects: [],
      children: nodesToGroup.map((n) => ({ ...n, parentId: groupId })),
    };

    // Insert group at the position of the first selected item in its parent container
    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const directMatches = nodes.filter((n) => selectedIds.includes(n.id));
      if (directMatches.length > 0 && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, groupNode);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: newNodes };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [groupId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  // Flatten Selection (Ctrl+E in Figma: Combines selected layers into a single vector path node)
  flattenSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const findNodesRecursive = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        if (ids.includes(n.id)) res.push(n);
        if (n.children) res.push(...findNodesRecursive(n.children, ids));
      }
      return res;
    };

    const selectedNodes = findNodesRecursive(activePage.nodes, selectedIds);
    if (selectedNodes.length === 0) return;

    history.push(document);

    const bounds = TransformManager.getCollectiveBounds(selectedNodes);
    if (!bounds) return;

    // Convert all selected nodes and nested children to SVG path segments relative to bounds
    const extractSvgPaths = (nodes: SceneNode[]): string[] => {
      const paths: string[] = [];
      for (const n of nodes) {
        const rx = n.x - bounds.x;
        const ry = n.y - bounds.y;
        if (n.type === 'path') {
          const pn = n as PathNode;
          if (pn.pathData) {
            paths.push(VectorShapeRenderer.translateSvgPath(pn.pathData, rx, ry));
          }
        } else if (n.type === 'rectangle') {
          paths.push(`M ${rx} ${ry} h ${n.width} v ${n.height} h ${-n.width} Z`);
        } else if (n.type === 'ellipse') {
          const cx = rx + n.width / 2;
          const cy = ry + n.height / 2;
          const r1 = n.width / 2;
          const r2 = n.height / 2;
          paths.push(`M ${cx - r1} ${cy} a ${r1} ${r2} 0 1 0 ${r1 * 2} 0 a ${r1} ${r2} 0 1 0 ${-r1 * 2} 0 Z`);
        } else if (n.type === 'line' || n.type === 'arrow') {
          paths.push(`M ${rx} ${ry} L ${rx + n.width} ${ry + n.height}`);
        } else if (n.children && n.children.length > 0) {
          paths.push(...extractSvgPaths(n.children));
        } else {
          paths.push(`M ${rx} ${ry} h ${n.width} v ${n.height} h ${-n.width} Z`);
        }
      }
      return paths;
    };

    const combinedPathData = extractSvgPaths(selectedNodes).join(' ');
    const primaryFill = selectedNodes.find((n) => n.fills && n.fills.length > 0)?.fills || [
      { id: 'f_flat', type: 'solid', color: '#0d99ff', opacity: 1, visible: true },
    ];
    const primaryStroke = selectedNodes.find((n) => n.strokes && n.strokes.length > 0)?.strokes || [];

    const flattenedId = `flattened_${Date.now()}`;
    const flattenedNode: PathNode = {
      id: flattenedId,
      name: selectedNodes.length === 1 ? `${selectedNodes[0].name} (Flattened)` : 'Vector',
      type: 'path',
      parentId: selectedNodes[0]?.parentId,
      x: bounds.x,
      y: bounds.y,
      width: Math.max(1, bounds.width),
      height: Math.max(1, bounds.height),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      pathData: combinedPathData || `M 0 0 h ${bounds.width} v ${bounds.height} h ${-bounds.width} Z`,
      fills: primaryFill,
      strokes: primaryStroke,
      effects: [],
    };

    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const directMatches = nodes.filter((n) => selectedIds.includes(n.id));
      if (directMatches.length > 0 && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, flattenedNode);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: newNodes };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [flattenedId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  // Ungrouping (operates at any tree level: root, inside frames, or nested groups)
  ungroupSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const newlySelectedIds: string[] = [];

    const ungroupInList = (nodes: SceneNode[], parentId?: string): SceneNode[] => {
      const result: SceneNode[] = [];
      for (const n of nodes) {
        if (selectedIds.includes(n.id) && n.type === 'group' && n.children) {
          const unpackedChildren = n.children.map((c) => ({
            ...c,
            parentId: parentId || undefined,
          }));
          unpackedChildren.forEach((c) => newlySelectedIds.push(c.id));
          result.push(...unpackedChildren);
        } else if (n.children) {
          result.push({
            ...n,
            children: ungroupInList(n.children, n.id),
          });
        } else {
          result.push(n);
        }
      }
      return result;
    };

    history.push(document);
    const newNodes = ungroupInList(activePage.nodes);

    if (newlySelectedIds.length === 0) return;

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: newNodes };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: newlySelectedIds,
      isDirty: true,
    });
    get().triggerAutosave();
  },

  // Duplication (supports in-place Alt+Drag offset=0 or Ctrl+D offset=20 at any tree level)
  duplicateSelected: (offset: number = 20) => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return [];

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    history.push(document);

    const newlySelectedIds: string[] = [];

    const updateIdsDeep = (node: SceneNode, pId?: string): SceneNode => {
      const cloneId = `${node.id}_copy_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      return {
        ...node,
        id: cloneId,
        parentId: pId,
        ...(node.children ? { children: node.children.map((c) => updateIdsDeep(c, cloneId)) } : {}),
      } as SceneNode;
    };

    const duplicateInList = (nodes: SceneNode[], pId?: string): SceneNode[] => {
      const result: SceneNode[] = [];
      for (const node of nodes) {
        result.push(
          node.children
            ? { ...node, children: duplicateInList(node.children, node.id) }
            : node
        );
        if (selectedIds.includes(node.id)) {
          let updatedClone: SceneNode;
          // Figma Parity: Duplicating a Component Master/Variant creates an Instance
          if (node.type === 'component') {
            updatedClone = ComponentEngine.createInstance(node as ComponentNode, {
              x: node.x + offset,
              y: node.y + offset,
            });
            updatedClone.parentId = pId;
          } else {
            const clone: SceneNode = JSON.parse(JSON.stringify(node));
            updatedClone = updateIdsDeep(clone, pId);
            updatedClone.name = `${node.name} Copy`;
            updatedClone.x += offset;
            updatedClone.y += offset;
          }
          result.push(updatedClone);
          newlySelectedIds.push(updatedClone.id);
        }
      }
      return result;
    };

    const newNodes = duplicateInList(activePage.nodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: newNodes };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: newlySelectedIds,
      isDirty: true,
    });
    get().triggerAutosave();
    return newlySelectedIds;
  },

  // Frame Selection (Ctrl+Alt+G in Figma)
  frameSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const findNodesRecursive = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        if (ids.includes(n.id)) res.push(n);
        if (n.children) res.push(...findNodesRecursive(n.children, ids));
      }
      return res;
    };

    const selectedNodes = findNodesRecursive(activePage.nodes, selectedIds);
    if (selectedNodes.length === 0) return;

    history.push(document);

    const bounds = TransformManager.getCollectiveBounds(selectedNodes);
    if (!bounds) return;

    const frameId = `frame_${Date.now()}`;
    const newFrame: FrameNode = {
      id: frameId,
      name: `Frame ${activePage.nodes.filter((n) => n.type === 'frame').length + 1}`,
      type: 'frame',
      x: bounds.x,
      y: bounds.y,
      width: Math.max(40, bounds.width),
      height: Math.max(40, bounds.height),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: 'transparent',
      clipContent: true,
      isArtboard: false,
      children: selectedNodes.map((n) => ({
        ...n,
        parentId: frameId,
        x: n.x - bounds.x,
        y: n.y - bounds.y,
      })),
      fills: [],
      strokes: [],
      effects: [],
    };

    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const directMatches = nodes.filter((n) => selectedIds.includes(n.id));
      if (directMatches.length > 0 && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, newFrame);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: newNodes };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [frameId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  wrapSelectedInSection: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const findNodesRecursive = (nodes: SceneNode[], ids: string[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        if (ids.includes(n.id)) res.push(n);
        if (n.children) res.push(...findNodesRecursive(n.children, ids));
      }
      return res;
    };

    const selectedNodes = findNodesRecursive(activePage.nodes, selectedIds);
    if (selectedNodes.length === 0) return;

    const bounds = TransformManager.getCollectiveBounds(selectedNodes);
    if (!bounds) return;

    history.push(document);

    const padding = 24;
    const sectionId = `section_${Date.now()}`;
    const newSection: SectionNode = {
      id: sectionId,
      name: `Section ${activePage.nodes.filter((n) => n.type === 'section').length + 1}`,
      type: 'section',
      parentId: selectedNodes[0]?.parentId,
      x: Math.round(bounds.x - padding),
      y: Math.round(bounds.y - padding),
      width: Math.max(80, Math.round(bounds.width + padding * 2)),
      height: Math.max(80, Math.round(bounds.height + padding * 2)),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: `f_sec_${Date.now()}`, type: 'solid', color: '#27272a', opacity: 0.35, visible: true }],
      strokes: [{ id: `s_sec_${Date.now()}`, color: '#3f3f46', width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
      effects: [],
      children: selectedNodes.map((n) => ({ ...n, parentId: sectionId })),
    };

    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const directMatches = nodes.filter((n) => selectedIds.includes(n.id));
      if (directMatches.length > 0 && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, newSection);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);
    const updatedPages = document.pages.map((page) =>
      page.id === activePage.id ? { ...page, nodes: newNodes } : page
    );

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: [sectionId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  selectChildren: () => {
    const { selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;

    const childIds: string[] = [];
    for (const id of selectedIds) {
      const node = findNode(id);
      if (node && node.children && node.children.length > 0) {
        for (const child of node.children) {
          childIds.push(child.id);
        }
      }
    }
    if (childIds.length > 0) {
      set({ selectedIds: childIds });
    }
  },

  selectParent: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const findParentId = (nodes: SceneNode[], targetId: string, parentId: string | null = null): string | null => {
      for (const n of nodes) {
        if (n.id === targetId) return parentId;
        if (n.children && n.children.length > 0) {
          const found = findParentId(n.children, targetId, n.id);
          if (found !== null) return found;
        }
      }
      return null;
    };

    const parentIds = Array.from(
      new Set(
        selectedIds
          .map((id) => findParentId(activePage.nodes, id))
          .filter((pid): pid is string => pid !== null)
      )
    );

    if (parentIds.length > 0) {
      set({ selectedIds: parentIds });
    }
  },

  hideOtherLayers: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const selectedSet = new Set(selectedIds);
    const ancestorIds = new Set<string>();

    const collectAncestors = (nodes: SceneNode[], trail: string[]): void => {
      for (const n of nodes) {
        if (selectedSet.has(n.id)) {
          for (const ancId of trail) ancestorIds.add(ancId);
        }
        if (n.children && n.children.length > 0) {
          collectAncestors(n.children, [...trail, n.id]);
        }
      }
    };
    collectAncestors(activePage.nodes, []);

    history.push(document);
    const applySoloVisible = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (selectedSet.has(n.id)) {
          return { ...n, visible: true } as SceneNode;
        }
        if (ancestorIds.has(n.id)) {
          return {
            ...n,
            visible: true,
            ...(n.children ? { children: applySoloVisible(n.children) } : {}),
          } as SceneNode;
        }
        return { ...n, visible: false } as SceneNode;
      });
    };

    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: applySoloVisible(p.nodes) } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  lockOtherLayers: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const selectedSet = new Set(selectedIds);
    const ancestorIds = new Set<string>();

    const collectAncestors = (nodes: SceneNode[], trail: string[]): void => {
      for (const n of nodes) {
        if (selectedSet.has(n.id)) {
          for (const ancId of trail) ancestorIds.add(ancId);
        }
        if (n.children && n.children.length > 0) {
          collectAncestors(n.children, [...trail, n.id]);
        }
      }
    };
    collectAncestors(activePage.nodes, []);

    history.push(document);
    const applySoloLock = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (selectedSet.has(n.id)) {
          return { ...n, locked: false } as SceneNode;
        }
        if (ancestorIds.has(n.id)) {
          return {
            ...n,
            ...(n.children ? { children: applySoloLock(n.children) } : {}),
          } as SceneNode;
        }
        return { ...n, locked: true } as SceneNode;
      });
    };

    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: applySoloLock(p.nodes) } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  // Clipboard
  copySelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    // Figma Standard: Only copy top-level selected nodes.
    // If a container (group or frame) is selected, its children are preserved inside it and never duplicated at root!
    const findTopLevelSelected = (nodes: SceneNode[], ancestorSelected: boolean = false): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const n of nodes) {
        const isSelected = selectedIds.includes(n.id);
        if (isSelected && !ancestorSelected) {
          res.push(n);
          // Children are already inside n, do not collect them separately!
          continue;
        }
        if (n.children && n.children.length > 0) {
          res.push(...findTopLevelSelected(n.children, ancestorSelected || isSelected));
        }
      }
      return res;
    };
    const toCopy = findTopLevelSelected(activePage.nodes);
    if (toCopy.length > 0) {
      set({ clipboard: JSON.parse(JSON.stringify(toCopy)) });
    }
  },

  cutSelected: () => {
    get().copySelected();
    get().deleteSelected();
  },

  paste: () => {
    get().pasteAt();
  },

  pasteAt: (worldX?: number, worldY?: number, parentId?: string) => {
    const { clipboard, document, selectedIds } = get();
    if (clipboard.length === 0) return;

    history.push(document);

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const newNodes: SceneNode[] = [];
    const newSelectedIds: string[] = [];

    // Determine target parent: explicit parentId or first selected frame
    let targetParentId = parentId;
    if (!targetParentId && selectedIds.length === 1) {
      const sel = get().findNode(selectedIds[0]);
      if (sel && sel.type === 'frame') targetParentId = sel.id;
      else if (sel && sel.parentId) targetParentId = sel.parentId;
    }

    const firstItem = clipboard[0];
    const originX = firstItem.x;
    const originY = firstItem.y;

    for (const node of clipboard) {
      let clone: SceneNode;
      const targetX = worldX !== undefined ? Math.round(worldX + (node.x - originX)) : node.x + 20;
      const targetY = worldY !== undefined ? Math.round(worldY + (node.y - originY)) : node.y + 20;

      // Figma Parity: Pasting a Master Component or Component Variant automatically instantiates it as an Instance!
      if (node.type === 'component') {
        clone = ComponentEngine.createInstance(node as ComponentNode, { x: targetX, y: targetY });
      } else {
        clone = JSON.parse(JSON.stringify(node));
        clone.id = `pasted_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        clone.x = targetX;
        clone.y = targetY;
      }
      clone.parentId = targetParentId || undefined;
      newNodes.push(clone);
      newSelectedIds.push(clone.id);
    }

    let updatedNodes = activePage.nodes;
    if (targetParentId) {
      const insertIntoParent = (list: SceneNode[]): SceneNode[] => {
        return list.map((item) => {
          if (item.id === targetParentId) {
            return {
              ...item,
              children: [...(item.children || []), ...newNodes],
            };
          }
          if (item.children) {
            return { ...item, children: insertIntoParent(item.children) };
          }
          return item;
        });
      };
      updatedNodes = insertIntoParent(updatedNodes);
    } else {
      updatedNodes = [...updatedNodes, ...newNodes];
    }

    const processedNodes = AutoLayoutEngine.runPageLayoutPass(updatedNodes);

    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return { ...page, nodes: processedNodes };
      }
      return page;
    });

    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: updatedPages,
      },
      selectedIds: newSelectedIds,
      isDirty: true,
    });
    get().triggerAutosave();
  },

  pasteToReplace: () => {
    const { clipboard, selectedIds, document } = get();
    if (clipboard.length === 0 || selectedIds.length === 0) return;

    history.push(document);
    const targetId = selectedIds[0];
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const target = get().findNode(targetId);
    if (!target) return;

    const clone: SceneNode = JSON.parse(JSON.stringify(clipboard[0]));
    clone.id = `replace_${Date.now()}`;
    clone.x = target.x;
    clone.y = target.y;
    clone.parentId = target.parentId;

    const replaceInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (n.id === targetId) return clone;
        if (n.children) return { ...n, children: replaceInList(n.children) };
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: replaceInList(p.nodes) } : p));
    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      selectedIds: [clone.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  copyProperties: () => {
    const { selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;
    const node = findNode(selectedIds[0]);
    if (!node) return;
    set({
      copiedProperties: {
        fills: node.fills ? JSON.parse(JSON.stringify(node.fills)) : undefined,
        strokes: node.strokes ? JSON.parse(JSON.stringify(node.strokes)) : undefined,
        effects: node.effects ? JSON.parse(JSON.stringify(node.effects)) : undefined,
        opacity: node.opacity,
        cornerRadius: (node as any).cornerRadius,
      },
    });
  },

  pasteProperties: () => {
    const { selectedIds, copiedProperties, updateNode, document } = get();
    if (selectedIds.length === 0 || !copiedProperties) return;
    history.push(document);
    for (const id of selectedIds) {
      const updates: Partial<SceneNode> = {};
      if (copiedProperties.fills !== undefined) updates.fills = JSON.parse(JSON.stringify(copiedProperties.fills));
      if (copiedProperties.strokes !== undefined) updates.strokes = JSON.parse(JSON.stringify(copiedProperties.strokes));
      if (copiedProperties.effects !== undefined) updates.effects = JSON.parse(JSON.stringify(copiedProperties.effects));
      if (copiedProperties.opacity !== undefined) updates.opacity = copiedProperties.opacity;
      if (copiedProperties.cornerRadius !== undefined) (updates as any).cornerRadius = copiedProperties.cornerRadius;
      updateNode(id, updates, true);
    }
    get().triggerAutosave();
  },

  maskSelected: () => {
    const { selectedIds, findNode, updateNode, document } = get();
    if (selectedIds.length === 0) return;

    if (selectedIds.length === 1) {
      const n = findNode(selectedIds[0]);
      if (!n) return;
      // If a Mask Group is selected, toggle isMask on its mask child
      if (n.type === 'group' && n.children && n.children.some((c) => c.isMask)) {
        history.push(document);
        for (const c of n.children) {
          if (c.isMask) {
            updateNode(c.id, { isMask: false } as Partial<SceneNode>, true);
          }
        }
        get().triggerAutosave();
        return;
      }
      history.push(document);
      const nextIsMask = !n.isMask;
      updateNode(
        n.id,
        {
          isMask: nextIsMask,
          ...(nextIsMask && !n.maskType ? { maskType: 'vector' as MaskType } : {}),
        } as Partial<SceneNode>,
        true
      );
      get().triggerAutosave();
      return;
    }

    // Multiple layers selected: group them into a Mask group with the bottom-most layer as the mask (Figma standard)
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const collectOrdered = (nodes: SceneNode[]): SceneNode[] => {
      const res: SceneNode[] = [];
      for (const node of nodes) {
        if (selectedIds.includes(node.id)) res.push(node);
        if (node.children) res.push(...collectOrdered(node.children));
      }
      return res;
    };

    const ordered = collectOrdered(activePage.nodes);
    if (ordered.length < 2) return;

    const bounds = TransformManager.getCollectiveBounds(ordered);
    if (!bounds) return;

    history.push(document);

    const groupId = `mask_group_${Date.now()}`;
    const maskGroup: GroupNode = {
      id: groupId,
      name: 'Mask group',
      type: 'group',
      parentId: ordered[0]?.parentId,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [],
      effects: [],
      children: ordered.map((node, idx) => ({
        ...node,
        parentId: groupId,
        isMask: idx === 0 ? true : node.isMask,
        maskType: idx === 0 ? (node.maskType || 'vector') : node.maskType,
      })),
    };

    let inserted = false;
    const processList = (nodes: SceneNode[]): SceneNode[] => {
      const hasDirect = nodes.some((n) => selectedIds.includes(n.id));
      if (hasDirect && !inserted) {
        inserted = true;
        const firstIdx = nodes.findIndex((n) => selectedIds.includes(n.id));
        const filtered = nodes.filter((n) => !selectedIds.includes(n.id));
        filtered.splice(firstIdx, 0, maskGroup);
        return filtered.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
      }
      return nodes.map((n) => (n.children ? { ...n, children: processList(n.children) } : n));
    };

    const newNodes = processList(activePage.nodes);
    set({
      document: {
        ...document,
        updatedAt: Date.now(),
        pages: document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: newNodes } : p)),
      },
      selectedIds: [groupId],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  setMaskType: (nodeId: string, maskType: MaskType) => {
    const { updateNode, document } = get();
    history.push(document);
    updateNode(nodeId, { maskType, isMask: true } as Partial<SceneNode>, true);
    get().triggerAutosave();
  },

  findNode: (id: string): SceneNode | null => {
    const { document } = get();
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const findRecursive = (nodes: SceneNode[]): SceneNode | null => {
      for (const n of nodes) {
        if (n.id === id) return n;
        if (n.children) {
          const res = findRecursive(n.children);
          if (res) return res;
        }
      }
      return null;
    };
    return findRecursive(activePage.nodes);
  },

  flipHorizontalSelected: () => {
    const { selectedIds } = get();
    for (const id of selectedIds) {
      const n = get().findNode(id);
      if (n) {
        const cur = (n as any).rotation || 0;
        get().updateNode(id, { rotation: (360 - cur) % 360 });
      }
    }
  },

  flipVerticalSelected: () => {
    const { selectedIds } = get();
    for (const id of selectedIds) {
      const n = get().findNode(id);
      if (n) {
        const cur = (n as any).rotation || 0;
        get().updateNode(id, { rotation: (180 - cur + 360) % 360 });
      }
    }
  },

  toggleLockSelected: () => {
    const { selectedIds } = get();
    for (const id of selectedIds) {
      const n = get().findNode(id);
      if (n) get().updateNode(id, { locked: !n.locked });
    }
  },

  toggleVisibilitySelected: () => {
    const { selectedIds } = get();
    for (const id of selectedIds) {
      const n = get().findNode(id);
      if (n) get().updateNode(id, { visible: !n.visible });
    }
  },

  nudgeSelected: (dx: number, dy: number) => {
    const { document, selectedIds, updateNode, triggerAutosave } = get();
    if (selectedIds.length === 0 || (dx === 0 && dy === 0)) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    // Helper to find ancestor IDs of a node
    const getAncestorIds = (nodes: SceneNode[], targetId: string, currentPath: string[] = []): string[] | null => {
      for (const n of nodes) {
        if (n.id === targetId) return currentPath;
        if (n.children) {
          const res = getAncestorIds(n.children, targetId, [...currentPath, n.id]);
          if (res) return res;
        }
      }
      return null;
    };

    // Filter selectedIds to only include top-level nodes in the selection (prevent child from moving twice if parent is also selected)
    const effectiveIds = selectedIds.filter((id) => {
      const ancestors = getAncestorIds(activePage.nodes, id) || [];
      return !ancestors.some((ancId) => selectedIds.includes(ancId));
    });

    if (effectiveIds.length === 0) return;

    // Push history once for the entire batch
    history.push(document);

    for (const id of effectiveIds) {
      const node = get().findNode(id);
      if (node && !node.locked) {
        updateNode(id, { x: node.x + dx, y: node.y + dy }, true);
      }
    }

    set({ isDirty: true });
    triggerAutosave();
  },

  // Layer Reordering (Z-index) - Supports multi-selection at any container depth (Figma parity)
  bringForward: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const reorder = (nodes: SceneNode[]): { updated: SceneNode[]; changed: boolean } => {
      let didChange = false;
      const next = [...nodes];
      // Move selected items forward from end to start to avoid double swaps
      for (let i = next.length - 2; i >= 0; i--) {
        if (selectedIds.includes(next[i].id) && !selectedIds.includes(next[i + 1].id)) {
          const temp = next[i];
          next[i] = next[i + 1];
          next[i + 1] = temp;
          didChange = true;
        }
      }

      const list = next.map((n) => {
        if (n.children && n.children.length > 0) {
          const res = reorder(n.children);
          if (res.changed) {
            didChange = true;
            return { ...n, children: res.updated };
          }
        }
        return n;
      });

      return { updated: list, changed: didChange };
    };

    const result = reorder(activePage.nodes);
    if (result.changed) {
      history.push(document);
      set({
        document: {
          ...document,
          updatedAt: Date.now(),
          pages: document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: result.updated } : p)),
        },
        isDirty: true,
      });
      get().triggerAutosave();
    }
  },

  sendBackward: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const reorder = (nodes: SceneNode[]): { updated: SceneNode[]; changed: boolean } => {
      let didChange = false;
      const next = [...nodes];
      // Move selected items backward from start to end
      for (let i = 1; i < next.length; i++) {
        if (selectedIds.includes(next[i].id) && !selectedIds.includes(next[i - 1].id)) {
          const temp = next[i];
          next[i] = next[i - 1];
          next[i - 1] = temp;
          didChange = true;
        }
      }

      const list = next.map((n) => {
        if (n.children && n.children.length > 0) {
          const res = reorder(n.children);
          if (res.changed) {
            didChange = true;
            return { ...n, children: res.updated };
          }
        }
        return n;
      });

      return { updated: list, changed: didChange };
    };

    const result = reorder(activePage.nodes);
    if (result.changed) {
      history.push(document);
      set({
        document: {
          ...document,
          updatedAt: Date.now(),
          pages: document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: result.updated } : p)),
        },
        isDirty: true,
      });
      get().triggerAutosave();
    }
  },

  bringToFront: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const reorder = (nodes: SceneNode[]): { updated: SceneNode[]; changed: boolean } => {
      let didChange = false;
      const unselected = nodes.filter((n) => !selectedIds.includes(n.id));
      const selected = nodes.filter((n) => selectedIds.includes(n.id));

      let next: SceneNode[];
      if (selected.length > 0 && unselected.length > 0) {
        next = [...unselected, ...selected];
        didChange = true;
      } else {
        next = [...nodes];
      }

      const list = next.map((n) => {
        if (n.children && n.children.length > 0) {
          const res = reorder(n.children);
          if (res.changed) {
            didChange = true;
            return { ...n, children: res.updated };
          }
        }
        return n;
      });

      return { updated: list, changed: didChange };
    };

    const result = reorder(activePage.nodes);
    if (result.changed) {
      history.push(document);
      set({
        document: {
          ...document,
          updatedAt: Date.now(),
          pages: document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: result.updated } : p)),
        },
        isDirty: true,
      });
      get().triggerAutosave();
    }
  },

  sendToBack: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const reorder = (nodes: SceneNode[]): { updated: SceneNode[]; changed: boolean } => {
      let didChange = false;
      const unselected = nodes.filter((n) => !selectedIds.includes(n.id));
      const selected = nodes.filter((n) => selectedIds.includes(n.id));

      let next: SceneNode[];
      if (selected.length > 0 && unselected.length > 0) {
        next = [...selected, ...unselected];
        didChange = true;
      } else {
        next = [...nodes];
      }

      const list = next.map((n) => {
        if (n.children && n.children.length > 0) {
          const res = reorder(n.children);
          if (res.changed) {
            didChange = true;
            return { ...n, children: res.updated };
          }
        }
        return n;
      });

      return { updated: list, changed: didChange };
    };

    const result = reorder(activePage.nodes);
    if (result.changed) {
      history.push(document);
      set({
        document: {
          ...document,
          updatedAt: Date.now(),
          pages: document.pages.map((p) => (p.id === activePage.id ? { ...p, nodes: result.updated } : p)),
        },
        isDirty: true,
      });
      get().triggerAutosave();
    }
  },

  undo: () => {
    const currentDoc = get().document;
    const prev = history.undo(currentDoc);
    if (prev) {
      set({
        document: prev,
        isDirty: true,
        selectedIds: [],
        activeGuides: [],
      });
      get().triggerAutosave();
    }
  },

  redo: () => {
    const currentDoc = get().document;
    const next = history.redo(currentDoc);
    if (next) {
      set({
        document: next,
        isDirty: true,
        selectedIds: [],
        activeGuides: [],
      });
      get().triggerAutosave();
    }
  },

  canUndo: () => history.canUndo(),
  canRedo: () => history.canRedo(),

  booleanOperation: (op: BooleanOpType) => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length < 2) return;

    const selectedNodes = selectedIds
      .map((id) => findNode(id))
      .filter((n): n is SceneNode => n !== null);
    if (selectedNodes.length < 2) return;

    const resultNode = BooleanEngine.performBoolean(selectedNodes, op);
    if (!resultNode) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const primaryId = selectedNodes[0].id;
    const selectedSet = new Set(selectedIds);

    let inserted = false;
    const replaceAndRemove = (nodes: SceneNode[]): SceneNode[] => {
      const next: SceneNode[] = [];
      for (const n of nodes) {
        if (n.id === primaryId && !inserted) {
          next.push(resultNode);
          inserted = true;
          continue;
        }
        if (selectedSet.has(n.id)) {
          continue;
        }
        if (n.children && n.children.length > 0) {
          next.push({ ...n, children: replaceAndRemove(n.children) });
        } else {
          next.push(n);
        }
      }
      return next;
    };

    let updatedNodes = replaceAndRemove(activePage.nodes);
    if (!inserted) {
      updatedNodes = [...updatedNodes, resultNode];
    }

    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: updatedNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      selectedIds: [resultNode.id],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  simplifySelectedPath: () => {
    const { document, selectedIds, editingPathNodeId } = get();
    const targetIds = selectedIds.length > 0 ? selectedIds : editingPathNodeId ? [editingPathNodeId] : [];
    const updatedPages = updateSelectedPathNodes(document, targetIds, (pathNode) => {
      if (!pathNode.points || pathNode.points.length <= 2) return null;
      const nextPoints = VectorPathOps.simplifyPoints(pathNode.points);
      return {
        ...pathNode,
        points: nextPoints,
        pathData: VectorPathOps.pointsToSvgPath(nextPoints, pathNode.isClosed),
      };
    });
    if (!updatedPages) return;

    history.push(document);
    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  reverseSelectedPath: () => {
    const { document, selectedIds, editingPathNodeId } = get();
    const targetIds = selectedIds.length > 0 ? selectedIds : editingPathNodeId ? [editingPathNodeId] : [];
    const updatedPages = updateSelectedPathNodes(document, targetIds, (pathNode) => {
      if (!pathNode.points || pathNode.points.length === 0) return null;
      const nextPoints = VectorPathOps.reversePoints(pathNode.points);
      return {
        ...pathNode,
        points: nextPoints,
        pathData: VectorPathOps.pointsToSvgPath(nextPoints, pathNode.isClosed),
      };
    });
    if (!updatedPages) return;

    history.push(document);
    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  outlineStrokeSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const selectedSet = new Set(selectedIds);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const newSelectedIds: string[] = [];
    let changed = false;

    const replaceOutlined = (nodes: SceneNode[]): SceneNode[] =>
      nodes.map((n) => {
        if (selectedSet.has(n.id)) {
          const outlined = VectorPathOps.outlineStrokeToPath(n);
          if (outlined) {
            changed = true;
            newSelectedIds.push(outlined.id);
            return outlined;
          }
          newSelectedIds.push(n.id);
          return n;
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: replaceOutlined(n.children) };
        }
        return n;
      });

    const updatedNodes = replaceOutlined(activePage.nodes);
    if (!changed) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: updatedNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      selectedIds: newSelectedIds,
      isDirty: true,
    });
    get().triggerAutosave();
  },

  resetSelectedInstanceOverrides: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const selectedSet = new Set(selectedIds);
    let changed = false;

    const resetInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (selectedSet.has(n.id) && n.type === 'instance') {
          const inst = n as InstanceNode;
          const master = PrototypeEngine.findComponentMaster(document, inst.componentId);
          if (master) {
            changed = true;
            return ComponentEngine.resetInstanceOverrides(inst, master);
          }
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: resetInList(n.children) };
        }
        return n;
      });
    };

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = resetInList(activePage.nodes);
    if (!changed) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  resetInstanceOverrides: () => {
    get().resetSelectedInstanceOverrides();
  },

  pushSelectedOverridesToMain: () => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;

    const target = selectedIds
      .map((id) => findNode(id))
      .find((n): n is InstanceNode => n !== null && n.type === 'instance');
    if (!target) return;

    const master = PrototypeEngine.findComponentMaster(document, target.componentId);
    if (!master) return;

    history.push(document);
    const updatedMaster = ComponentEngine.pushOverridesToMain(target, master);

    const replaceMasterInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (
          n.type === 'component' &&
          (n.id === master.id || (n as ComponentNode).componentId === master.componentId)
        ) {
          return updatedMaster;
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: replaceMasterInList(n.children) };
        }
        return n;
      });
    };

    const updatedPages = document.pages.map((p) => ({
      ...p,
      nodes: ComponentEngine.syncAllInstances(replaceMasterInList(p.nodes), updatedMaster),
    }));

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  pushChangesToMain: () => {
    get().pushSelectedOverridesToMain();
  },

  goToMainComponent: () => {
    const { document, selectedIds, findNode, viewport, showLeftSidebar, showRightInspector } = get();
    if (selectedIds.length === 0) return;

    const target = selectedIds
      .map((id) => findNode(id))
      .find((n): n is InstanceNode => n !== null && n.type === 'instance');
    if (!target) return;

    const master = PrototypeEngine.findComponentMaster(document, target.componentId);
    if (!master) return;

    const containsNode = (nodes: SceneNode[], id: string): boolean => {
      for (const n of nodes) {
        if (n.id === id) return true;
        if (n.children && containsNode(n.children, id)) return true;
      }
      return false;
    };

    const targetPage =
      document.pages.find((p) => containsNode(p.nodes, master.id)) ||
      document.pages.find((p) => p.id === document.activePageId) ||
      document.pages[0];

    const screenW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const screenH = typeof window !== 'undefined' ? window.innerHeight : 800;
    const leftOffset = showLeftSidebar ? 246 : 0;
    const rightOffset = showRightInspector ? 280 : 0;
    const visibleCenterX = leftOffset + (screenW - leftOffset - rightOffset) / 2;
    const visibleCenterY = screenH / 2;
    const cx = master.x + master.width / 2;
    const cy = master.y + master.height / 2;

    set({
      document:
        targetPage.id !== document.activePageId
          ? { ...document, activePageId: targetPage.id }
          : document,
      selectedIds: [master.id],
      viewport: {
        ...viewport,
        panX: visibleCenterX - cx * viewport.zoom,
        panY: visibleCenterY - cy * viewport.zoom,
      },
    });
  },

  swapSelectedInstanceComponent: (targetComponentId: string) => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const newMaster = PrototypeEngine.findComponentMaster(document, targetComponentId);
    if (!newMaster) return;

    const selectedSet = new Set(selectedIds);
    let changed = false;

    const swapInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((n) => {
        if (selectedSet.has(n.id) && n.type === 'instance') {
          changed = true;
          return ComponentEngine.swapInstanceComponent(n as InstanceNode, newMaster);
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: swapInList(n.children) };
        }
        return n;
      });
    };

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = swapInList(activePage.nodes);
    if (!changed) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  selectSameFill: () => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;
    const ref = findNode(selectedIds[0]);
    if (!ref) return;

    const getPrimaryColor = (node: SceneNode): string | null => {
      const fill = node.fills?.find((f) => f.visible && f.color) || node.fills?.[0];
      return fill?.color ? fill.color.toLowerCase() : null;
    };

    const targetColor = getPrimaryColor(ref);
    if (!targetColor) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const matching: string[] = [];

    const collect = (nodes: SceneNode[]) => {
      for (const n of nodes) {
        if (getPrimaryColor(n) === targetColor) {
          matching.push(n.id);
        }
        if (n.children && n.children.length > 0) {
          collect(n.children);
        }
      }
    };
    collect(activePage.nodes);

    if (matching.length > 0) {
      set({ selectedIds: matching });
    }
  },

  selectSameType: () => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;
    const ref = findNode(selectedIds[0]);
    if (!ref) return;

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const matching: string[] = [];

    const collect = (nodes: SceneNode[]) => {
      for (const n of nodes) {
        if (n.type === ref.type) {
          matching.push(n.id);
        }
        if (n.children && n.children.length > 0) {
          collect(n.children);
        }
      }
    };
    collect(activePage.nodes);

    if (matching.length > 0) {
      set({ selectedIds: matching });
    }
  },

  selectSameFont: () => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;

    const refText = selectedIds
      .map((id) => findNode(id))
      .find((n): n is TextNode => n !== null && n.type === 'text');
    if (!refText) return;

    const targetFont = refText.fontFamily;
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const matching: string[] = [];

    const collect = (nodes: SceneNode[]) => {
      for (const n of nodes) {
        if (n.type === 'text' && (n as TextNode).fontFamily === targetFont) {
          matching.push(n.id);
        }
        if (n.children && n.children.length > 0) {
          collect(n.children);
        }
      }
    };
    collect(activePage.nodes);

    if (matching.length > 0) {
      set({ selectedIds: matching });
    }
  },

  tidyUpSelection: (gap = 16) => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length < 2) return;

    const nodes = selectedIds
      .map((id) => findNode(id))
      .filter((n): n is SceneNode => n !== null);
    if (nodes.length < 2) return;

    history.push(document);

    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + n.width));
    const maxY = Math.max(...nodes.map((n) => n.y + n.height));

    const sorted = [...nodes].sort((a, b) => {
      if (Math.abs(a.y - b.y) > 20) return a.y - b.y;
      return a.x - b.x;
    });

    const cols =
      sorted.length <= 3
        ? maxX - minX >= maxY - minY
          ? sorted.length
          : 1
        : Math.ceil(Math.sqrt(sorted.length));

    const deltaMap = new Map<string, { dx: number; dy: number }>();
    let curY = minY;

    for (let rowStart = 0; rowStart < sorted.length; rowStart += cols) {
      const rowItems = sorted.slice(rowStart, rowStart + cols);
      let curX = minX;
      let rowMaxH = 0;

      for (const item of rowItems) {
        const dx = Math.round(curX - item.x);
        const dy = Math.round(curY - item.y);
        deltaMap.set(item.id, { dx, dy });
        curX += item.width + gap;
        rowMaxH = Math.max(rowMaxH, item.height);
      }

      curY += rowMaxH + gap;
    }

    const shiftSubtree = (node: SceneNode, dx: number, dy: number): SceneNode =>
      ({
        ...node,
        x: node.x + dx,
        y: node.y + dy,
        children: node.children
          ? node.children.map((c) => shiftSubtree(c, dx, dy))
          : undefined,
      } as SceneNode);

    const applyShifts = (list: SceneNode[]): SceneNode[] => {
      return list.map((n) => {
        const delta = deltaMap.get(n.id);
        if (delta) {
          return shiftSubtree(n, delta.dx, delta.dy);
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: applyShifts(n.children) };
        }
        return n;
      });
    };

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: applyShifts(p.nodes) } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  pasteOverSelection: () => {
    const { clipboard, selectedIds, findNode, pasteAt } = get();
    if (clipboard.length === 0 || selectedIds.length === 0) return;

    const target = findNode(selectedIds[0]);
    if (!target) return;

    pasteAt(target.x, target.y, target.parentId);
  },

  alignSelected: (alignment) => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;

    const nodes = selectedIds
      .map((id) => findNode(id))
      .filter((n): n is SceneNode => n !== null);
    if (nodes.length === 0) return;

    const parentNode =
      nodes.length === 1 && nodes[0].parentId ? findNode(nodes[0].parentId) : null;
    const posMap = AlignArrangeEngine.alignNodes(nodes, alignment, parentNode);
    if (posMap.size === 0) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = applyPositionMapToNodes(activePage.nodes, posMap);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  distributeSelected: (axis) => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length < 3) return;

    const nodes = selectedIds
      .map((id) => findNode(id))
      .filter((n): n is SceneNode => n !== null);
    if (nodes.length < 3) return;

    const posMap = AlignArrangeEngine.distributeNodes(nodes, axis);
    if (posMap.size === 0) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = applyPositionMapToNodes(activePage.nodes, posMap);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  tidyUpSelected: () => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length < 2) return;

    const nodes = selectedIds
      .map((id) => findNode(id))
      .filter((n): n is SceneNode => n !== null);
    if (nodes.length < 2) return;

    const posMap = AlignArrangeEngine.tidyUpNodes(nodes);
    if (posMap.size === 0) return;

    history.push(document);
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = applyPositionMapToNodes(activePage.nodes, posMap);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  roundToPixelsSelected: () => {
    const { document, selectedIds, findNode } = get();
    if (selectedIds.length === 0) return;

    const nodes = selectedIds
      .map((id) => findNode(id))
      .filter((n): n is SceneNode => n !== null);
    if (nodes.length === 0) return;

    const rectMap = AlignArrangeEngine.roundToPixels(nodes);
    if (rectMap.size === 0) return;

    history.push(document);
    const applyRounded = (list: SceneNode[]): SceneNode[] =>
      list.map((n) => {
        const rect = rectMap.get(n.id);
        if (rect) {
          const shifted = shiftNodeSubtree(n, rect.x - n.x, rect.y - n.y);
          return { ...shifted, width: rect.width, height: rect.height } as SceneNode;
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: applyRounded(n.children) };
        }
        return n;
      });

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = applyRounded(activePage.nodes);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  swapFrameOrientation: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const selectedSet = new Set(selectedIds);
    let swapped = false;

    const swapInList = (list: SceneNode[]): SceneNode[] =>
      list.map((n) => {
        if (selectedSet.has(n.id) && n.type === 'frame') {
          swapped = true;
          return { ...n, width: n.height, height: n.width } as FrameNode;
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: swapInList(n.children) };
        }
        return n;
      });

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = swapInList(activePage.nodes);
    if (!swapped) return;

    history.push(document);
    const processedNodes = AutoLayoutEngine.runPageLayoutPass(nextNodes);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: processedNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  navigateFrame: (direction) => {
    const { document, selectedIds, viewport, showLeftSidebar, showRightInspector } = get();
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const frames = activePage.nodes.filter((n) => n.type === 'frame');
    if (frames.length === 0) return;

    const currentIdx = frames.findIndex((f) => selectedIds.includes(f.id));
    let targetIdx: number;
    if (currentIdx === -1) {
      targetIdx = direction === 'next' ? 0 : frames.length - 1;
    } else {
      targetIdx =
        direction === 'next'
          ? (currentIdx + 1) % frames.length
          : (currentIdx - 1 + frames.length) % frames.length;
    }

    const targetFrame = frames[targetIdx];
    const screenW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const screenH = typeof window !== 'undefined' ? window.innerHeight : 800;
    const leftOffset = showLeftSidebar ? 246 : 0;
    const rightOffset = showRightInspector ? 280 : 0;
    const visibleCenterX = leftOffset + (screenW - leftOffset - rightOffset) / 2;
    const visibleCenterY = screenH / 2;

    const cx = targetFrame.x + targetFrame.width / 2;
    const cy = targetFrame.y + targetFrame.height / 2;

    set({
      selectedIds: [targetFrame.id],
      viewport: {
        ...viewport,
        panX: visibleCenterX - cx * viewport.zoom,
        panY: visibleCenterY - cy * viewport.zoom,
      },
    });
  },

  navigatePage: (direction) => {
    const { document } = get();
    if (document.pages.length <= 1) return;

    const currentIdx = document.pages.findIndex((p) => p.id === document.activePageId);
    const safeIdx = currentIdx === -1 ? 0 : currentIdx;
    const nextIdx =
      direction === 'next'
        ? (safeIdx + 1) % document.pages.length
        : (safeIdx - 1 + document.pages.length) % document.pages.length;
    const nextPage = document.pages[nextIdx];
    if (nextPage.id === document.activePageId) return;

    history.push(document);
    set({
      document: {
        ...document,
        activePageId: nextPage.id,
        updatedAt: Date.now(),
      },
      selectedIds: [],
      isDirty: true,
    });
    get().triggerAutosave();
  },

  replaceSelectionColor: (oldHex, newHex) => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    const oldHexLower = oldHex.trim().toLowerCase();
    const selectedSet = new Set(selectedIds);
    let anyChanged = false;

    const replaceInList = (list: SceneNode[]): SceneNode[] =>
      list.map((n) => {
        if (selectedSet.has(n.id)) {
          const res = replaceColorInNodeSubtree(n, oldHexLower, newHex);
          if (res.changed) anyChanged = true;
          return res.node;
        }
        if (n.children && n.children.length > 0) {
          return { ...n, children: replaceInList(n.children) };
        }
        return n;
      });

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const nextNodes = replaceInList(activePage.nodes);
    if (!anyChanged) return;

    history.push(document);
    const updatedPages = document.pages.map((p) =>
      p.id === activePage.id ? { ...p, nodes: nextNodes } : p
    );

    set({
      document: { ...document, updatedAt: Date.now(), pages: updatedPages },
      isDirty: true,
    });
    get().triggerAutosave();
  },

  triggerAutosave: async () => {
    const { document: docData } = get();
    set({ autosaveStatus: 'saving' });

    try {
      if (typeof window !== 'undefined' && window.electronAPI) {
        await window.electronAPI.autosave(docData);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('canvasforge_autosave_draft', ProjectSerialization.serialize(docData));
      }
      DocumentRecovery.saveSnapshot(docData);
      set({
        autosaveStatus: 'saved',
        lastAutosaveTime: Date.now(),
      });
    } catch (err) {
      console.warn('Autosave failed:', err);
      set({ autosaveStatus: 'error' });
    }
  },

  restoreAutosaveDraft: async () => {
    try {
      let draftDoc: CanvasForgeDocument | null = null;
      if (typeof window !== 'undefined' && window.electronAPI?.getAutosaveDraft) {
        const res = await window.electronAPI.getAutosaveDraft();
        if (res?.success && res.data && DocumentRecovery.validateDocumentIntegrity(res.data).valid) {
          draftDoc = res.data as CanvasForgeDocument;
        }
      }
      if (!draftDoc && typeof localStorage !== 'undefined') {
        const rawDraft = localStorage.getItem('canvasforge_autosave_draft');
        if (rawDraft) {
          const parsed = ProjectSerialization.deserialize(rawDraft);
          if (parsed.success && parsed.document && DocumentRecovery.validateDocumentIntegrity(parsed.document).valid) {
            draftDoc = parsed.document;
          }
        }
      }
      if (!draftDoc) {
        const snapshots = DocumentRecovery.getSnapshots();
        if (snapshots.length > 0) {
          draftDoc = DocumentRecovery.restoreSnapshot(snapshots[0].id);
        }
      }
      if (draftDoc) {
        get().loadProject(draftDoc);
        return true;
      }
    } catch (e) {
      console.warn('Failed to restore autosave draft:', e);
    }
    return false;
  },
}));
