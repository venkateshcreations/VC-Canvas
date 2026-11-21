import { create } from 'zustand';
import {
  CanvasForgeDocument,
  ToolType,
  ViewportTransform,
  SceneNode,
} from './types';
import { createDefaultProject } from './defaultProject';
import { HistoryManager } from '../history/HistoryManager';
import { ProjectSerialization } from './serialization';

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

  // Theme & App State
  isDarkTheme: boolean;
  autosaveStatus: 'saved' | 'saving' | 'error' | 'idle';
  lastAutosaveTime: number | null;

  // Actions
  newProject: (name?: string) => void;
  loadProject: (doc: CanvasForgeDocument, filePath?: string) => void;
  saveProjectLocally: (forceDialog?: boolean) => Promise<boolean>;
  openProjectLocally: () => Promise<boolean>;
  setFilePath: (path: string | null) => void;
  setActiveTool: (tool: ToolType) => void;
  setSelectedIds: (ids: string[]) => void;
  setHoveredId: (id: string | null) => void;
  setViewport: (viewport: Partial<ViewportTransform>) => void;
  resetViewport: () => void;
  toggleTheme: () => void;
  setCursorPos: (pos: { x: number; y: number }) => void;
  addNode: (node: SceneNode) => void;
  updateNode: (id: string, updates: Partial<SceneNode>) => void;
  deleteSelected: () => void;

  // History Actions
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
      viewport: { panX: 80, panY: 80, zoom: 0.65 },
      autosaveStatus: 'idle',
    });
  },

  loadProject: (doc: CanvasForgeDocument, filePath?: string) => {
    history.clear();
    set({
      document: doc,
      filePath: filePath || null,
      isDirty: false,
      selectedIds: [],
      hoveredId: null,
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
      // Browser fallback (Download .canvasforge file)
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
      // Browser fallback (File input picker)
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
      if (next) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
      return { isDarkTheme: next };
    });
  },

  setCursorPos: (pos: { x: number; y: number }) => set({ cursorWorldPos: pos }),

  addNode: (node: SceneNode) => {
    const { document } = get();
    history.push(document);

    const activePage = document.pages.find((p) => p.id === document.activePageId) || document.pages[0];
    const updatedPages = document.pages.map((page) => {
      if (page.id === activePage.id) {
        return {
          ...page,
          nodes: [...page.nodes, node],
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

  updateNode: (id: string, updates: Partial<SceneNode>) => {
    const { document } = get();
    history.push(document);

    const updatedPages = document.pages.map((page) => ({
      ...page,
      nodes: page.nodes.map((node) => {
        if (node.id === id) {
          return { ...node, ...updates } as SceneNode;
        }
        // If it's a frame or group, check children
        if (node.children) {
          return {
            ...node,
            children: node.children.map((child) =>
              child.id === id ? ({ ...child, ...updates } as SceneNode) : child
            ),
          };
        }
        return node;
      }),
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

  deleteSelected: () => {
    const { document, selectedIds } = get();
    if (selectedIds.length === 0) return;

    history.push(document);

    const updatedPages = document.pages.map((page) => ({
      ...page,
      nodes: page.nodes
        .filter((node) => !selectedIds.includes(node.id))
        .map((node) => {
          if (node.children) {
            return {
              ...node,
              children: node.children.filter((child) => !selectedIds.includes(child.id)),
            };
          }
          return node;
        }),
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

  undo: () => {
    const currentDoc = get().document;
    const prev = history.undo(currentDoc);
    if (prev) {
      set({
        document: prev,
        isDirty: true,
        selectedIds: [],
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
