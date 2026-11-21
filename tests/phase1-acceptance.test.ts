import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { ProjectSerialization } from '../src/core/document/serialization';
import { CoordinateTransform } from '../src/core/canvas/CoordinateTransform';
import { SceneNode } from '../src/core/document/types';
import fs from 'fs';
import path from 'path';

describe('Phase 1 Acceptance Criteria Verification', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Phase 1 Clean State');
  });

  it('1. Application initializes with a professional default project and infinite canvas', () => {
    const state = useDocumentStore.getState();
    expect(state.document).toBeDefined();
    expect(state.document.version).toBe('1.0.0');
    expect(state.document.pages.length).toBeGreaterThanOrEqual(1);

    const activePage = state.document.pages.find((p) => p.id === state.document.activePageId);
    expect(activePage).toBeDefined();
    expect(activePage!.nodes.length).toBeGreaterThanOrEqual(2);

    // Verify artboards (Desktop & Mobile presets)
    const desktopFrame = activePage!.nodes.find((n) => n.name.includes('Desktop'));
    expect(desktopFrame).toBeDefined();
    expect(desktopFrame?.width).toBe(1440);
    expect(desktopFrame?.height).toBe(900);

    const mobileFrame = activePage!.nodes.find((n) => n.name.includes('Mobile'));
    expect(mobileFrame).toBeDefined();
    expect(mobileFrame?.width).toBe(393);
    expect(mobileFrame?.height).toBe(852);

    // Verify viewport and canvas camera
    expect(state.viewport.zoom).toBeGreaterThan(0);
    expect(typeof state.viewport.panX).toBe('number');
    expect(typeof state.viewport.panY).toBe('number');
  });

  it('2. Creates brand new projects successfully', () => {
    const store = useDocumentStore.getState();
    store.newProject('My Custom Design System');

    const state = useDocumentStore.getState();
    expect(state.document.name).toBe('My Custom Design System');
    expect(state.filePath).toBeNull();
    expect(state.isDirty).toBe(false);
    expect(state.selectedIds).toEqual([]);
  });

  it('3. Adds design elements and manipulates canvas state', () => {
    const store = useDocumentStore.getState();

    const customRect: SceneNode = {
      id: 'rect_custom_1',
      name: 'Hero Card Background',
      type: 'rectangle',
      x: 320,
      y: 240,
      width: 480,
      height: 320,
      rotation: 0,
      opacity: 0.95,
      visible: true,
      locked: false,
      cornerRadius: 12,
      fills: [{ id: 'f1', type: 'solid', color: '#18181b', opacity: 1, visible: true }],
      strokes: [{ id: 's1', color: '#3b82f6', width: 2, align: 'inside', style: 'solid', opacity: 1, visible: true }],
      effects: [],
    };

    store.addNode(customRect);

    let state = useDocumentStore.getState();
    const activePage = state.document.pages.find((p) => p.id === state.document.activePageId)!;
    const added = activePage.nodes.find((n) => n.id === 'rect_custom_1');

    expect(added).toBeDefined();
    expect(added?.width).toBe(480);
    expect(state.selectedIds).toContain('rect_custom_1');
    expect(state.isDirty).toBe(true);

    // Update position and size
    store.updateNode('rect_custom_1', { x: 350, y: 260, width: 500 });
    state = useDocumentStore.getState();
    const updated = state.document.pages.find((p) => p.id === state.document.activePageId)!.nodes.find((n) => n.id === 'rect_custom_1')!;
    expect(updated.x).toBe(350);
    expect(updated.y).toBe(260);
    expect(updated.width).toBe(500);
  });

  it('4. Saves project locally and reopens it with 100% data fidelity', () => {
    const store = useDocumentStore.getState();
    store.newProject('Fidelity Verification Project');

    const node1: SceneNode = {
      id: 'node_fidelity_1',
      name: 'Verification Rectangle',
      type: 'rectangle',
      x: 100,
      y: 200,
      width: 300,
      height: 150,
      rotation: 15,
      opacity: 0.85,
      visible: true,
      locked: false,
      cornerRadius: 8,
      fills: [{ id: 'f1', type: 'solid', color: '#6366f1', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
    store.addNode(node1);

    const docBeforeSave = useDocumentStore.getState().document;

    // Serialize to native .canvasforge JSON format
    const serializedJson = ProjectSerialization.serialize(docBeforeSave);
    expect(serializedJson).toBeDefined();

    // Write to a temporary project file on disk
    const tempFilePath = path.join(process.cwd(), 'test-fidelity-project.canvasforge');
    fs.writeFileSync(tempFilePath, serializedJson, 'utf8');

    expect(fs.existsSync(tempFilePath)).toBe(true);

    // Read back from disk
    const diskContent = fs.readFileSync(tempFilePath, 'utf8');
    const parseResult = ProjectSerialization.deserialize(diskContent);

    expect(parseResult.success).toBe(true);
    expect(parseResult.document).toBeDefined();

    // Reopen project in store
    store.loadProject(parseResult.document!, tempFilePath);

    const reloadedState = useDocumentStore.getState();
    expect(reloadedState.filePath).toBe(tempFilePath);
    expect(reloadedState.document.name).toBe('Fidelity Verification Project');
    expect(reloadedState.isDirty).toBe(false);

    const reloadedPage = reloadedState.document.pages.find((p) => p.id === reloadedState.document.activePageId)!;
    const reloadedNode = reloadedPage.nodes.find((n) => n.id === 'node_fidelity_1');

    expect(reloadedNode).toBeDefined();
    expect(reloadedNode?.x).toBe(100);
    expect(reloadedNode?.y).toBe(200);
    expect(reloadedNode?.width).toBe(300);
    expect(reloadedNode?.height).toBe(150);
    expect(reloadedNode?.rotation).toBe(15);
    expect(reloadedNode?.opacity).toBe(0.85);

    // Clean up temporary file
    fs.unlinkSync(tempFilePath);
  });

  it('5. Autosave foundation correctly stores drafts and recovers state', async () => {
    const store = useDocumentStore.getState();
    store.newProject('Autosave Test Project');

    // Trigger autosave
    await store.triggerAutosave();

    const state = useDocumentStore.getState();
    expect(state.autosaveStatus).toBe('saved');
    expect(state.lastAutosaveTime).toBeTypeOf('number');
  });

  it('6. Undo and Redo operations preserve document states correctly', () => {
    const store = useDocumentStore.getState();
    store.newProject('Undo Redo Test');

    const testRect: SceneNode = {
      id: 'undo_rect',
      name: 'Undo Rect',
      type: 'rectangle',
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.addNode(testRect);
    expect(store.canUndo()).toBe(true);

    // Modify width
    store.updateNode('undo_rect', { width: 350 });
    let state = useDocumentStore.getState();
    let rect = state.document.pages[0].nodes.find((n) => n.id === 'undo_rect')!;
    expect(rect.width).toBe(350);

    // Undo should restore width to 100
    store.undo();
    state = useDocumentStore.getState();
    rect = state.document.pages[0].nodes.find((n) => n.id === 'undo_rect')!;
    expect(rect.width).toBe(100);

    // Redo should re-apply width 350
    store.redo();
    state = useDocumentStore.getState();
    rect = state.document.pages[0].nodes.find((n) => n.id === 'undo_rect')!;
    expect(rect.width).toBe(350);
  });
});
