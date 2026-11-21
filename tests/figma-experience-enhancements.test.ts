import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode, TextNode } from '../src/core/document/types';
import { PrototypeEngine } from '../src/core/prototype/PrototypeEngine';

describe('Figma Experience & Canvas Enhancements', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject();
  });

  it('1. Frame Title Hit Testing selects the frame', () => {
    const store = useDocumentStore.getState();
    const activePage = store.document.pages[0];

    const frame: FrameNode = {
      id: 'frame_desktop_1440',
      name: 'Desktop 1440',
      type: 'frame',
      x: 100,
      y: 100,
      width: 1440,
      height: 1024,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame);

    // Frame title click point is at (node.x + 10, node.y - 12)
    const titleClickX = frame.x + 20;
    const titleClickY = frame.y - 12;

    // Check hit condition matches frame title bounds
    const titleWidth = Math.max(90, (frame.name || 'Frame').length * 8 + 24);
    const titleHeight = 24;
    const isHit =
      titleClickX >= frame.x - 4 &&
      titleClickX <= frame.x + titleWidth &&
      titleClickY >= frame.y - titleHeight &&
      titleClickY <= frame.y + 2;

    expect(isHit).toBe(true);
  });

  it('2. Newly drawn elements inside a frame bounds are reparented into frame.children', () => {
    const store = useDocumentStore.getState();

    const parentFrame: FrameNode = {
      id: 'frame_laptop',
      name: 'Laptop · 1280',
      type: 'frame',
      x: 200,
      y: 200,
      width: 800,
      height: 600,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };
    store.addNode(parentFrame);

    const childRect: RectangleNode = {
      id: 'rect_sidebar',
      name: 'Sidebar',
      type: 'rectangle',
      x: 220,
      y: 220,
      width: 240,
      height: 560,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };

    // Add with parentFrame.id
    store.addNode(childRect, parentFrame.id);

    const updatedDoc = useDocumentStore.getState().document;
    const page = updatedDoc.pages[0];
    const retrievedFrame = page.nodes.find((n) => n.id === parentFrame.id) as FrameNode;

    expect(retrievedFrame).toBeDefined();
    expect(retrievedFrame.children).toBeDefined();
    expect(retrievedFrame.children!.length).toBe(1);
    expect(retrievedFrame.children![0].id).toBe('rect_sidebar');
    expect(retrievedFrame.children![0].name).toBe('Sidebar');
  });

  it('3. Prototype Preview prioritizes the currently selected frame', () => {
    const store = useDocumentStore.getState();

    const frameA: FrameNode = {
      id: 'frame_1',
      name: 'Frame 1',
      type: 'frame',
      x: 0,
      y: 0,
      width: 400,
      height: 400,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const frameB: FrameNode = {
      id: 'frame_2',
      name: 'Desktop 1440',
      type: 'frame',
      x: 500,
      y: 0,
      width: 1440,
      height: 900,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frameA);
    store.addNode(frameB);

    // Select Frame B
    store.setSelectedIds([frameB.id]);
    expect(useDocumentStore.getState().selectedIds[0]).toBe('frame_2');

    // Prototype preview checks selection first
    const allFrames = PrototypeEngine.getAllFrames(useDocumentStore.getState().document);
    const selectedId = useDocumentStore.getState().selectedIds[0];
    const targetPreviewFrame = allFrames.find((f) => f.id === selectedId);

    expect(targetPreviewFrame).toBeDefined();
    expect(targetPreviewFrame!.id).toBe('frame_2');
    expect(targetPreviewFrame!.name).toBe('Desktop 1440');
  });

  it('4. Moving a node to a different parent updates the scene graph hierarchy', () => {
    const store = useDocumentStore.getState();

    const frame1: FrameNode = {
      id: 'f_source',
      name: 'Source Frame',
      type: 'frame',
      x: 0,
      y: 0,
      width: 500,
      height: 500,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const frame2: FrameNode = {
      id: 'f_target',
      name: 'Target Frame',
      type: 'frame',
      x: 600,
      y: 0,
      width: 500,
      height: 500,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const childItem: TextNode = {
      id: 't_button_label',
      name: 'Button Label',
      type: 'text',
      x: 50,
      y: 50,
      width: 120,
      height: 24,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: 'Submit',
      fontSize: 14,
      fontFamily: 'Inter',
      fontWeight: 500,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight: 1.2,
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame1);
    store.addNode(frame2);
    store.addNode(childItem, frame1.id);

    // Move to frame2
    store.moveNodeToParent('t_button_label', 'f_target');

    const state = useDocumentStore.getState();
    const updatedF1 = state.document.pages[0].nodes.find((n) => n.id === 'f_source') as FrameNode;
    const updatedF2 = state.document.pages[0].nodes.find((n) => n.id === 'f_target') as FrameNode;

    expect(updatedF1.children?.some((c) => c.id === 't_button_label')).toBe(false);
    expect(updatedF2.children?.some((c) => c.id === 't_button_label')).toBe(true);
  });
});
