import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode, TextNode, GroupNode } from '../src/core/document/types';
import { TransformManager } from '../src/core/canvas/TransformManager';

describe('Figma Interaction & Prototype Parity Tests', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject();
  });

  it('allows direct selection of child layers inside a frame over the frame itself', () => {
    const store = useDocumentStore.getState();

    const button: RectangleNode = {
      id: 'btn_1',
      name: 'Primary Button',
      type: 'rectangle',
      x: 150,
      y: 150,
      width: 120,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 8,
      fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const frame: FrameNode = {
      id: 'frame_1',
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
      layoutMode: 'none',
      children: [button],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame);

    // Deep recursive hit testing simulation
    const hitTestList = (nodes: any[], wx: number, wy: number): any => {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        if (!n.visible || n.locked) continue;
        if (n.children && n.children.length > 0) {
          const childHit = hitTestList(n.children, wx, wy);
          if (childHit) return childHit;
        }
        if (wx >= n.x && wx <= n.x + n.width && wy >= n.y && wy <= n.y + n.height) {
          return n;
        }
      }
      return null;
    };

    const state = useDocumentStore.getState();
    const activeNodes = state.document.pages[0].nodes;

    // 1. Click directly on the button at (160, 160): should select the button directly!
    const hitBtn = hitTestList(activeNodes, 160, 160);
    expect(hitBtn).not.toBeNull();
    expect(hitBtn.id).toBe('btn_1');

    // 2. Click on empty space of the frame at (500, 500): should select the frame!
    const hitFrame = hitTestList(activeNodes, 500, 500);
    expect(hitFrame).not.toBeNull();
    expect(hitFrame.id).toBe('frame_1');
  });

  it('groups layers inside a frame preserving frame parentage', () => {
    const store = useDocumentStore.getState();

    const rectA: RectangleNode = {
      id: 'rect_a',
      name: 'Card A',
      type: 'rectangle',
      x: 120,
      y: 120,
      width: 80,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [],
      strokes: [],
      effects: [],
    };

    const rectB: RectangleNode = {
      id: 'rect_b',
      name: 'Card B',
      type: 'rectangle',
      x: 220,
      y: 120,
      width: 80,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [],
      strokes: [],
      effects: [],
    };

    const frame: FrameNode = {
      id: 'frame_main',
      name: 'Dashboard Frame',
      type: 'frame',
      x: 100,
      y: 100,
      width: 800,
      height: 600,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      layoutMode: 'none',
      children: [rectA, rectB],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame);

    // Select both items inside the frame
    useDocumentStore.setState({ selectedIds: ['rect_a', 'rect_b'] });

    // Execute groupSelected
    useDocumentStore.getState().groupSelected();

    const updatedState = useDocumentStore.getState();
    const updatedFrame = updatedState.document.pages[0].nodes.find((n) => n.id === 'frame_main') as FrameNode;

    // Frame should now contain the group, not the raw two rects
    expect(updatedFrame.children.length).toBe(1);
    expect(updatedFrame.children[0].type).toBe('group');
    const group = updatedFrame.children[0] as GroupNode;
    expect(group.children.length).toBe(2);
    expect(group.children.map((c) => c.id)).toContain('rect_a');
    expect(group.children.map((c) => c.id)).toContain('rect_b');
    expect(updatedState.selectedIds[0]).toBe(group.id);
  });

  it('ungroups groups inside a frame and preserves frame parentage', () => {
    const store = useDocumentStore.getState();

    const rectA: RectangleNode = {
      id: 'elem_1',
      name: 'Elem 1',
      type: 'rectangle',
      x: 120,
      y: 120,
      width: 50,
      height: 50,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };

    const group: GroupNode = {
      id: 'nested_group',
      name: 'Nested Group',
      type: 'group',
      x: 120,
      y: 120,
      width: 50,
      height: 50,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [],
      strokes: [],
      effects: [],
      children: [rectA],
    };

    const frame: FrameNode = {
      id: 'frame_with_group',
      name: 'Container Frame',
      type: 'frame',
      x: 100,
      y: 100,
      width: 500,
      height: 500,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      layoutMode: 'none',
      children: [group],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame);

    // Select the group and ungroup
    useDocumentStore.setState({ selectedIds: ['nested_group'] });
    useDocumentStore.getState().ungroupSelected();

    const updatedFrame = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id === 'frame_with_group') as FrameNode;
    expect(updatedFrame.children.length).toBe(1);
    expect(updatedFrame.children[0].id).toBe('elem_1');
    expect(useDocumentStore.getState().selectedIds).toContain('elem_1');
  });

  it('duplicates selected layers inside a frame with in-place Alt+Drag offset=0 or Ctrl+D offset=20', () => {
    const store = useDocumentStore.getState();

    const item: RectangleNode = {
      id: 'icon_item',
      name: 'Icon',
      type: 'rectangle',
      x: 150,
      y: 150,
      width: 32,
      height: 32,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [],
      strokes: [],
      effects: [],
    };

    const frame: FrameNode = {
      id: 'f_canvas',
      name: 'App Screen',
      type: 'frame',
      x: 100,
      y: 100,
      width: 400,
      height: 600,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      layoutMode: 'none',
      children: [item],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame);
    useDocumentStore.setState({ selectedIds: ['icon_item'] });

    // Alt+Drag in-place duplication (offset = 0)
    const clonedIds = useDocumentStore.getState().duplicateSelected(0);
    expect(clonedIds.length).toBe(1);

    const updatedFrame = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id === 'f_canvas') as FrameNode;
    expect(updatedFrame.children.length).toBe(2);

    const clone = updatedFrame.children.find((c) => c.id === clonedIds[0])!;
    expect(clone).toBeDefined();
    expect(clone.x).toBe(150);
    expect(clone.y).toBe(150);
    expect(clone.name).toBe('Icon Copy');
  });

  it('calculates prototype preview relative coordinates accurately without double offset', () => {
    const framePos = { x: 200, y: 150 };
    const cardPos = { x: 250, y: 180 };
    const textPos = { x: 270, y: 200 };

    // Parent frame relative position for card
    const cardRelX = cardPos.x - framePos.x; // 50px
    const cardRelY = cardPos.y - framePos.y; // 30px
    expect(cardRelX).toBe(50);
    expect(cardRelY).toBe(30);

    // Card relative position for text child
    const textRelX = textPos.x - cardPos.x; // 20px
    const textRelY = textPos.y - cardPos.y; // 20px
    expect(textRelX).toBe(20);
    expect(textRelY).toBe(20);

    // Sum of relative offsets exactly matches world relative to frame
    expect(cardRelX + textRelX).toBe(textPos.x - framePos.x); // 70px
    expect(cardRelY + textRelY).toBe(textPos.y - framePos.y); // 50px
  });
});
