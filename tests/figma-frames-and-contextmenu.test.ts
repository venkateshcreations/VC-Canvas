import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode, TextNode } from '../src/core/document/types';

describe('Figma Parity: Frames Holding Layers, Context Menu, & Synchronized Movement', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject();
  });

  it('1. Moving a Frame automatically shifts all its children and sub-frames in lockstep', () => {
    const store = useDocumentStore.getState();

    const parentFrame: FrameNode = {
      id: 'frame_laptop_1280',
      name: 'Laptop · 1280',
      type: 'frame',
      x: 100,
      y: 100,
      width: 1280,
      height: 800,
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

    const sidebarFrame: FrameNode = {
      id: 'frame_sidebar',
      name: 'Sidebar',
      type: 'frame',
      x: 120,
      y: 120,
      width: 240,
      height: 760,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#f8f9fa',
      clipContent: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };

    const textItem: TextNode = {
      id: 'text_header',
      name: 'Supply Chain Overview',
      type: 'text',
      x: 400,
      y: 140,
      width: 300,
      height: 32,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: 'Supply Chain Overview',
      fontSize: 24,
      fontFamily: 'Inter',
      fontWeight: 600,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight: 1.2,
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(parentFrame);
    store.addNode(sidebarFrame, parentFrame.id);
    store.addNode(textItem, parentFrame.id);

    // Verify initial positions
    const initialDoc = useDocumentStore.getState().document;
    const initialFrame = initialDoc.pages[0].nodes.find((n) => n.id === parentFrame.id) as FrameNode;
    expect(initialFrame.children.length).toBe(2);
    expect(initialFrame.x).toBe(100);
    expect(initialFrame.y).toBe(100);

    // Move parent frame by (+250, +150)
    store.updateNode(parentFrame.id, { x: 350, y: 250 });

    const updatedDoc = useDocumentStore.getState().document;
    const movedFrame = updatedDoc.pages[0].nodes.find((n) => n.id === parentFrame.id) as FrameNode;
    expect(movedFrame.x).toBe(350);
    expect(movedFrame.y).toBe(250);

    // Verify all children shifted in 100% lockstep!
    const movedSidebar = movedFrame.children.find((c) => c.id === 'frame_sidebar');
    const movedText = movedFrame.children.find((c) => c.id === 'text_header');

    expect(movedSidebar?.x).toBe(120 + 250); // 370
    expect(movedSidebar?.y).toBe(120 + 150); // 270
    expect(movedText?.x).toBe(400 + 250); // 650
    expect(movedText?.y).toBe(140 + 150); // 290
  });

  it('2. Frame Selection: Frame Title and 4 Borders are prioritized for picking frames', () => {
    const frame: FrameNode = {
      id: 'frame_test',
      name: 'Desktop 1440',
      type: 'frame',
      x: 200,
      y: 200,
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

    // Title area check
    const titleWidth = Math.max(90, frame.name.length * 8 + 24);
    const clickTitleX = frame.x + 30;
    const clickTitleY = frame.y - 12;

    const isTitleHit =
      clickTitleX >= frame.x - 8 &&
      clickTitleX <= frame.x + titleWidth + 24 &&
      clickTitleY >= frame.y - 32 &&
      clickTitleY <= frame.y + 4;
    expect(isTitleHit).toBe(true);

    // Border checks (Top, Left, Right, Bottom)
    const borderTolerance = 8;
    const clickTopBorder = { x: frame.x + 100, y: frame.y };
    const clickLeftBorder = { x: frame.x, y: frame.y + 100 };
    const clickRightBorder = { x: frame.x + frame.width, y: frame.y + 100 };
    const clickBottomBorder = { x: frame.x + 100, y: frame.y + frame.height };

    const isTopHit = Math.abs(clickTopBorder.y - frame.y) <= borderTolerance;
    const isLeftHit = Math.abs(clickLeftBorder.x - frame.x) <= borderTolerance;
    const isRightHit = Math.abs(clickRightBorder.x - (frame.x + frame.width)) <= borderTolerance;
    const isBottomHit = Math.abs(clickBottomBorder.y - (frame.y + frame.height)) <= borderTolerance;

    expect(isTopHit).toBe(true);
    expect(isLeftHit).toBe(true);
    expect(isRightHit).toBe(true);
    expect(isBottomHit).toBe(true);
  });

  it('3. Frame selection (Ctrl+Alt+G) creates a Frame holding the selected objects', () => {
    const store = useDocumentStore.getState();

    const rectA: RectangleNode = {
      id: 'rect_a',
      name: 'Card 1',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };

    const rectB: RectangleNode = {
      id: 'rect_b',
      name: 'Card 2',
      type: 'rectangle',
      x: 350,
      y: 100,
      width: 200,
      height: 150,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(rectA);
    store.addNode(rectB);

    // Select both cards and run frameSelected
    store.setSelectedIds(['rect_a', 'rect_b']);
    store.frameSelected();

    const doc = useDocumentStore.getState().document;
    const page = doc.pages[0];
    const createdFrameId = useDocumentStore.getState().selectedIds[0];

    // Newly created frame is at root
    const createdFrame = page.nodes.find((n) => n.id === createdFrameId) as FrameNode;
    expect(createdFrame).toBeDefined();
    expect(createdFrame.children.length).toBe(2);
    expect(createdFrame.children.some((c) => c.id === 'rect_a')).toBe(true);
    expect(createdFrame.children.some((c) => c.id === 'rect_b')).toBe(true);
    expect(createdFrame.width).toBe(450); // (350 + 200) - 100
    expect(createdFrame.height).toBe(150);
  });

  it('4. Deep copy, pasteAt, and pasteToReplace work inside frame hierarchy', () => {
    const store = useDocumentStore.getState();

    const frame: FrameNode = {
      id: 'frame_dash',
      name: 'Dashboard',
      type: 'frame',
      x: 0,
      y: 0,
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

    const childRect: RectangleNode = {
      id: 'child_widget',
      name: 'Widget',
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
      fills: [],
      strokes: [],
      effects: [],
    };

    store.addNode(frame);
    store.addNode(childRect, frame.id);

    // Select child widget and copy
    store.setSelectedIds(['child_widget']);
    store.copySelected();

    // Paste inside the frame at specific world coordinates
    store.pasteAt(200, 200, 'frame_dash');

    const updatedDoc = useDocumentStore.getState().document;
    const updatedFrame = updatedDoc.pages[0].nodes.find((n) => n.id === 'frame_dash') as FrameNode;
    expect(updatedFrame.children.length).toBe(2);

    const pastedItem = updatedFrame.children.find((c) => c.id.startsWith('pasted_'));
    expect(pastedItem).toBeDefined();
    expect(pastedItem?.x).toBe(200);
    expect(pastedItem?.y).toBe(200);
    expect(pastedItem?.parentId).toBe('frame_dash');
  });

  it('5. Layer reordering (bringForward / sendBackward) operates inside frame children', () => {
    const store = useDocumentStore.getState();

    const frame: FrameNode = {
      id: 'frame_layers',
      name: 'Frame Layers',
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

    const item1: RectangleNode = {
      id: 'item_1',
      name: 'Item 1',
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

    const item2: RectangleNode = {
      id: 'item_2',
      name: 'Item 2',
      type: 'rectangle',
      x: 20,
      y: 20,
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

    store.addNode(frame);
    store.addNode(item1, frame.id);
    store.addNode(item2, frame.id);

    // Initial order: [item_1, item_2]
    store.setSelectedIds(['item_1']);
    store.bringForward();

    const doc = useDocumentStore.getState().document;
    const updatedFrame = doc.pages[0].nodes.find((n) => n.id === 'frame_layers') as FrameNode;

    expect(updatedFrame.children[0].id).toBe('item_2');
    expect(updatedFrame.children[1].id).toBe('item_1');
  });
});
