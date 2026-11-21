import { describe, it, expect } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { SceneNode } from '../src/core/document/types';

describe('Project Lifecycle & Store Actions', () => {
  it('initializes with default starter project', () => {
    const state = useDocumentStore.getState();
    expect(state.document).toBeDefined();
    expect(state.document.pages.length).toBeGreaterThan(0);
    expect(state.activeTool).toBe('select');
  });

  it('creates new project on newProject call', () => {
    useDocumentStore.getState().newProject('Brand New Project');
    const state = useDocumentStore.getState();
    expect(state.document.name).toBe('Brand New Project');
    expect(state.filePath).toBeNull();
    expect(state.isDirty).toBe(false);
  });

  it('adds and updates scene nodes', () => {
    const testNode: SceneNode = {
      id: 'test_node_1',
      name: 'Custom Shape',
      type: 'rectangle',
      x: 150,
      y: 200,
      width: 120,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    useDocumentStore.getState().addNode(testNode);
    let state = useDocumentStore.getState();
    const activePage = state.document.pages.find(p => p.id === state.document.activePageId)!;
    expect(activePage.nodes.some(n => n.id === 'test_node_1')).toBe(true);
    expect(state.selectedIds).toContain('test_node_1');
    expect(state.isDirty).toBe(true);

    // Update node
    useDocumentStore.getState().updateNode('test_node_1', { x: 300, width: 250 });
    state = useDocumentStore.getState();
    const updated = state.document.pages.find(p => p.id === state.document.activePageId)!.nodes.find(n => n.id === 'test_node_1')!;
    expect(updated.x).toBe(300);
    expect(updated.width).toBe(250);

    // Undo reverts back
    useDocumentStore.getState().undo();
    state = useDocumentStore.getState();
    const undone = state.document.pages.find(p => p.id === state.document.activePageId)!.nodes.find(n => n.id === 'test_node_1')!;
    expect(undone.x).toBe(150);
  });
});
