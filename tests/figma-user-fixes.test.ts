import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode, TextNode, ComponentNode, InstanceNode, PathNode } from '../src/core/document/types';

describe('User Reported Fixes: Group Dragging, Component Creation, Flattening, Project Renaming, & Clipboard', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Test Project');
  });

  it('Issue 1: Grouping layers and moving the group shifts all child layers in lockstep', () => {
    const store = useDocumentStore.getState();

    const rect1: RectangleNode = {
      id: 'rect_1',
      name: 'Card Bg',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f1', type: 'solid', color: '#3b82f6', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const text1: TextNode = {
      id: 'text_1',
      name: 'Card Title',
      type: 'text',
      x: 120,
      y: 120,
      width: 160,
      height: 30,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: 'Hello World',
      fontSize: 16,
      fontFamily: 'Inter',
      fontWeight: 500,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight: 20,
      fills: [{ id: 'f2', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.addNode(rect1);
    store.addNode(text1);

    // Select both and group them
    store.setSelectedIds(['rect_1', 'text_1']);
    store.groupSelected();

    const activePage = useDocumentStore.getState().document.pages[0];
    const group = activePage.nodes.find((n) => n.type === 'group');
    expect(group).toBeDefined();
    expect(group?.children?.length).toBe(2);

    // Drag the group by dx = +50, dy = +70
    useDocumentStore.getState().updateNode(group!.id, {
      x: group!.x + 50,
      y: group!.y + 70,
    });

    const updatedGroup = useDocumentStore.getState().findNode(group!.id);
    expect(updatedGroup?.x).toBe(150);
    expect(updatedGroup?.y).toBe(170);

    // Check that children shifted in lockstep
    const updatedRect = useDocumentStore.getState().findNode('rect_1');
    const updatedText = useDocumentStore.getState().findNode('text_1');
    expect(updatedRect?.x).toBe(150);
    expect(updatedRect?.y).toBe(170);
    expect(updatedText?.x).toBe(170);
    expect(updatedText?.y).toBe(190);
  });

  it('Issue 2: Component creation, instance duplication with + button, and instance detachment', () => {
    const store = useDocumentStore.getState();

    const buttonFrame: FrameNode = {
      id: 'frame_btn',
      name: 'Primary Button',
      type: 'frame',
      x: 200,
      y: 200,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#0c8ce9',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(buttonFrame);
    store.setSelectedIds(['frame_btn']);

    // Create Component
    store.createComponentFromSelection();

    const updatedDoc = useDocumentStore.getState().document;
    const comp = updatedDoc.pages[0].nodes.find((n) => n.type === 'component') as ComponentNode;
    expect(comp).toBeDefined();
    expect(comp.name).toContain('Primary Button');
    expect(comp.componentId).toBeDefined();

    // Insert instance (+ button action)
    useDocumentStore.getState().insertComponentInstance(comp.componentId, { x: 400, y: 200 });

    const updatedDoc2 = useDocumentStore.getState().document;
    const instance = updatedDoc2.pages[0].nodes.find((n) => n.type === 'instance') as InstanceNode;
    expect(instance).toBeDefined();
    expect(instance.componentId).toBe(comp.componentId);

    // Detach instance
    useDocumentStore.getState().setSelectedIds([instance.id]);
    useDocumentStore.getState().detachSelectedInstance();

    const updatedDoc3 = useDocumentStore.getState().document;
    const detached = updatedDoc3.pages[0].nodes.find((n) => n.id === instance.id);
    expect(detached?.type).toBe('frame');
  });

  it('Issue 5 & 6: Project name editing and canvas background color changes', () => {
    const store = useDocumentStore.getState();

    // Rename project
    store.setProjectName('E-Commerce Dashboard 2026');
    expect(useDocumentStore.getState().document.name).toBe('E-Commerce Dashboard 2026');
    expect(useDocumentStore.getState().isDirty).toBe(true);

    // Change canvas background color
    store.setCanvasBackgroundColor('#2c2c2e');
    const activePage = useDocumentStore.getState().document.pages[0];
    expect(activePage.backgroundColor).toBe('#2c2c2e');
  });

  it('Issue 7: Flatten selection (Ctrl+E) merges multiple shapes into a single vector path node', () => {
    const store = useDocumentStore.getState();

    const rect1: RectangleNode = {
      id: 'shape_a',
      name: 'Rect A',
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
      fills: [{ id: 'f_a', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const rect2: RectangleNode = {
      id: 'shape_b',
      name: 'Rect B',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f_b', type: 'solid', color: '#00ff00', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.addNode(rect1);
    store.addNode(rect2);

    store.setSelectedIds(['shape_a', 'shape_b']);
    store.flattenSelected();

    const activePage = useDocumentStore.getState().document.pages[0];
    const flattened = activePage.nodes.find((n) => n.type === 'path') as PathNode;
    expect(flattened).toBeDefined();
    expect(flattened.x).toBe(50);
    expect(flattened.y).toBe(50);
    expect(flattened.width).toBe(150);
    expect(flattened.height).toBe(150);
    expect(flattened.pathData).toContain('M');
  });

  it('Issue 7: Copying a group does not duplicate its inner children into the clipboard root', () => {
    const store = useDocumentStore.getState();

    const rect1: RectangleNode = {
      id: 'r_1',
      name: 'R1',
      type: 'rectangle',
      x: 10,
      y: 10,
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

    const rect2: RectangleNode = {
      id: 'r_2',
      name: 'R2',
      type: 'rectangle',
      x: 70,
      y: 10,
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

    store.addNode(rect1);
    store.addNode(rect2);

    store.setSelectedIds(['r_1', 'r_2']);
    store.groupSelected();

    const group = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.type === 'group');
    expect(group).toBeDefined();

    // Select the group and copy it
    store.setSelectedIds([group!.id]);
    store.copySelected();

    // Clipboard must contain exactly 1 top-level node (the group itself)
    const clipboard = useDocumentStore.getState().clipboard;
    expect(clipboard.length).toBe(1);
    expect(clipboard[0].id).toBe(group!.id);
    expect(clipboard[0].children?.length).toBe(2);

    // Paste the group
    store.pasteAt(300, 300);

    const pastedGroup = useDocumentStore.getState().document.pages[0].nodes.find((n) => n.id.startsWith('pasted_'));
    expect(pastedGroup).toBeDefined();
    expect(pastedGroup?.type).toBe('group');
    expect(pastedGroup?.children?.length).toBe(2);
  });

  it('Issue 8: Copying and pasting properties (Ctrl+Alt+C / Ctrl+Alt+V) transfers styling', () => {
    const store = useDocumentStore.getState();

    const rectSource: RectangleNode = {
      id: 'src_rect',
      name: 'Source Styled',
      type: 'rectangle',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 0.85,
      visible: true,
      locked: false,
      cornerRadius: 16,
      fills: [{ id: 'f_teal', type: 'solid', color: '#14b8a6', opacity: 1, visible: true }],
      strokes: [{ id: 's1', style: 'solid', color: '#0f766e', width: 3, align: 'inside', opacity: 1, visible: true }],
      effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.5)', x: 0, y: 4, blur: 8, spread: 0, visible: true }],
    };

    const rectTarget: RectangleNode = {
      id: 'tgt_rect',
      name: 'Target Plain',
      type: 'rectangle',
      x: 200,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f_white', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.addNode(rectSource);
    store.addNode(rectTarget);

    // Copy properties from source
    store.setSelectedIds(['src_rect']);
    store.copyProperties();
    const copied = useDocumentStore.getState().copiedProperties;
    expect(copied).toBeDefined();
    expect(copied?.opacity).toBe(0.85);
    expect(copied?.cornerRadius).toBe(16);
    expect(copied?.fills?.[0]?.color).toBe('#14b8a6');

    // Paste properties onto target
    store.setSelectedIds(['tgt_rect']);
    store.pasteProperties();

    const updatedTarget = useDocumentStore.getState().findNode('tgt_rect');
    expect(updatedTarget?.opacity).toBe(0.85);
    expect((updatedTarget as any)?.cornerRadius).toBe(16);
    expect(updatedTarget?.fills?.[0]?.color).toBe('#14b8a6');
    expect(updatedTarget?.strokes?.[0]?.color).toBe('#0f766e');
  });

  it('Issue 9: Mask selection toggle (Ctrl+Alt+M)', () => {
    const store = useDocumentStore.getState();

    const circle: RectangleNode = {
      id: 'mask_shape',
      name: 'Mask Layer',
      type: 'rectangle',
      x: 50,
      y: 50,
      width: 80,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 40,
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(circle);
    store.setSelectedIds(['mask_shape']);
    store.maskSelected();

    const maskedNode = store.findNode('mask_shape');
    expect((maskedNode as any)?.isMask).toBe(true);

    // Toggle again to remove mask
    store.maskSelected();
    const unmaskedNode = store.findNode('mask_shape');
    expect((unmaskedNode as any)?.isMask).toBe(false);
  });
});
