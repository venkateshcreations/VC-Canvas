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
  ComponentProperty,
  DesignTokenLibrary,
  PrototypeInteraction,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
} from './types';
import { createDefaultProject } from './defaultProject';
import { HistoryManager } from '../history/HistoryManager';
import { ProjectSerialization } from './serialization';
import { SnapGuide } from '../canvas/SnappingEngine';
import { TransformManager } from '../canvas/TransformManager';
import { CoordinateTransform } from '../canvas/CoordinateTransform';
import { AutoLayoutEngine } from '../layout/AutoLayoutEngine';
import { FramePreset } from '../layout/framePresets';
import { ComponentEngine } from '../components/ComponentEngine';
import { DEFAULT_DESIGN_TOKENS } from '../tokens/TokenManager';
import { DocumentRecovery } from '../recovery/DocumentRecovery';
import { VectorShapeRenderer } from '../canvas/VectorShapeRenderer';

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

  // Scene Graph Mutations
  addNode: (node: SceneNode, parentFrameId?: string) => void;
  addSection: (bounds: { x: number; y: number; width: number; height: number }, name?: string) => void;
  addSlice: (bounds: { x: number; y: number; width: number; height: number }, name?: string) => void;
  updateNode: (id: string, updates: Partial<SceneNode>, skipHistory?: boolean) => void;
  deleteSelected: () => void;
  createFrameFromPreset: (preset: FramePreset, pos?: { x: number; y: number }) => void;
  updateAutoLayout: (frameId: string, updates: Partial<FrameNode>) => void;
  moveNodeToParent: (nodeId: string, targetParentId: string | null) => void;

  // Components & Design Systems
  createComponentFromSelection: () => void;
  insertComponentInstance: (componentId: string, pos?: { x: number; y: number }) => void;
  detachSelectedInstance: () => void;
  updateComponentProperty: (componentId: string, prop: ComponentProperty) => void;
  setInstanceOverride: (instanceId: string, targetNodeId: string, updates: Partial<SceneNode>) => void;
  setInstanceVariant: (instanceId: string, variantProps: Record<string, string>) => void;
  createComponentSetFromSelection: () => void;
  addVariantToSelected: () => void;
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
  activeInspectorTab: 'design' | 'prototype' | 'code' | 'a11y';
  setActiveInspectorTab: (tab: 'design' | 'prototype' | 'code' | 'a11y') => void;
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
  groupSelected: () => void;
  ungroupSelected: () => void;
  flattenSelected: () => void;
  frameSelected: () => void;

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
}

const history = new HistoryManager<CanvasForgeDocument>(80);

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
        a.download = `${docData.name || 'project'}.canvasforge`;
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
            alert(`Could not parse CanvasForge project: ${parseResult.error}`);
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
        input.accept = '.canvasforge,.cf,.json';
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

    let pageNodes = activePage.nodes;
    if (parentFrameId) {
      const addToParent = (list: SceneNode[]): SceneNode[] => {
        return list.map((item) => {
          if (item.id === parentFrameId) {
            return {
              ...item,
              children: [...(item.children || []), { ...node, parentId: parentFrameId }],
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

  moveNodeToParent: (nodeId: string, targetParentId: string | null) => {
    if (targetParentId === nodeId) return;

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

    if (targetParentId) {
      const sourceNode = get().findNode(nodeId);
      if (sourceNode && isDescendant(sourceNode, targetParentId)) {
        // Prevent circular reference (e.g. moving a parent frame into one of its children)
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
      parentId: targetParentId || undefined,
    };

    if (targetParentId) {
      const insertIntoParent = (list: SceneNode[]): SceneNode[] => {
        return list.map((item) => {
          if (item.id === targetParentId) {
            return {
              ...item,
              children: [...(item.children || []), movedNode],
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
      cleanedNodes.push(movedNode);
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
      const clone = JSON.parse(JSON.stringify(draggedNode));
      extractedNode = updateIdsDeep(clone);
      extractedNode.name = `${draggedNode.name} Copy`;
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

  insertComponentInstance: (componentId: string, pos?: { x: number; y: number }) => {
    const { document, viewport } = get();
    history.push(document);

    // Find master component across all pages
    let master: ComponentNode | null = null;
    const findMaster = (list: SceneNode[]): ComponentNode | null => {
      for (const n of list) {
        if (n.type === 'component' && (n as ComponentNode).componentId === componentId) {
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
        if (n.type === 'component' && (n as ComponentNode).componentId === componentId) {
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
    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];

    const findNodeRecursive = (nodes: SceneNode[], id: string): SceneNode | null => {
      for (const n of nodes) {
        if (n.id === id || (n.type === 'component' && (n as ComponentNode).componentId === id)) return n;
        if (n.children) {
          const found = findNodeRecursive(n.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    const targetVariant = findNodeRecursive(activePage.nodes, targetVariantComponentId) as ComponentNode | null;
    if (!targetVariant) return;

    history.push(document);

    const updateInList = (nodes: SceneNode[]): SceneNode[] => {
      return nodes.map((node) => {
        if (node.id === instanceId && node.type === 'instance') {
          const inst = node as InstanceNode;
          const clonedChildren: SceneNode[] = (targetVariant.children || []).map((child) => ({
            ...JSON.parse(JSON.stringify(child)),
            id: `inst_child_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            parentId: inst.id,
            x: inst.x + (child.x - targetVariant.x),
            y: inst.y + (child.y - targetVariant.y),
          }));

          return {
            ...inst,
            componentId: targetVariant.componentId || targetVariant.id,
            name: `${targetVariant.name} Instance`,
            variantProperties: { ...(targetVariant.variantProperties || {}) },
            children: clonedChildren,
          } as InstanceNode;
        }
        if (node.children) {
          return { ...node, children: updateInList(node.children) };
        }
        return node;
      });
    };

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

  setActiveInspectorTab: (tab: 'design' | 'prototype' | 'code' | 'a11y') => set({ activeInspectorTab: tab }),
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
          const clone: SceneNode = JSON.parse(JSON.stringify(node));
          const updatedClone = updateIdsDeep(clone, pId);
          updatedClone.name = `${node.name} Copy`;
          updatedClone.x += offset;
          updatedClone.y += offset;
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
      const clone: SceneNode = JSON.parse(JSON.stringify(node));
      clone.id = `pasted_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      if (worldX !== undefined && worldY !== undefined) {
        clone.x = Math.round(worldX + (node.x - originX));
        clone.y = Math.round(worldY + (node.y - originY));
      } else {
        clone.x += 20;
        clone.y += 20;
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
    const { selectedIds, findNode, updateNode } = get();
    for (const id of selectedIds) {
      const n = findNode(id);
      if (n) {
        updateNode(id, { isMask: !(n as any).isMask } as any);
      }
    }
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
}));
