import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { ComponentEngine } from '../src/core/components/ComponentEngine';
import { AutoLayoutEngine } from '../src/core/layout/AutoLayoutEngine';
import { PrototypeEngine } from '../src/core/prototype/PrototypeEngine';
import { TextNode, FrameNode, RectangleNode, ImageNode, SceneNode } from '../src/core/document/types';

describe('Turn 9 User Improvements Verification', () => {
  beforeEach(() => {
    useDocumentStore.setState({
      document: {
        id: 'doc_test',
        name: 'Test Project',
        version: '1.0.0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        metadata: {
          canvasforgeVersion: '1.0.0',
        },
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            nodes: [],
            backgroundColor: '#1e1e1e',
          },
        ],
        activePageId: 'page_1',
      },
      selectedIds: [],
    });
  });

  describe('1. Component Creation Transparent Background', () => {
    it('creates master component with transparent background when wrapping a text node', () => {
      const textNode: TextNode = {
        id: 'text_1',
        name: 'Hero Title',
        type: 'text',
        text: 'CanvasForge Studio',
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fontSize: 32,
        fontFamily: 'Inter',
        fontWeight: 'bold',
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.2,
        fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      const master = ComponentEngine.createMasterComponent(textNode);

      expect(master.type).toBe('component');
      expect(master.name).toBe('❖ Hero Title');
      // Must not have opaque background fills
      expect(master.fills).toEqual([]);
      expect(master.backgroundColor).toBe('transparent');
      // Children must contain the inner node
      expect(master.children.length).toBe(1);
      expect(master.children[0].type).toBe('text');
      expect((master.children[0] as TextNode).text).toBe('CanvasForge Studio');
    });
  });

  describe('2. Auto Layout Transparent Framing & Recalculation', () => {
    it('frameSelected wraps elements with transparent background rather than unwanted solid white', () => {
      const store = useDocumentStore.getState();
      const rect1: RectangleNode = {
        id: 'rect_1',
        name: 'Box 1',
        type: 'rectangle',
        x: 50,
        y: 50,
        width: 100,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 4,
        fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
      const rect2: RectangleNode = {
        id: 'rect_2',
        name: 'Box 2',
        type: 'rectangle',
        x: 170,
        y: 50,
        width: 100,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 4,
        fills: [{ id: 'f2', type: 'solid', color: '#00ff00', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      store.addNode(rect1);
      store.addNode(rect2);
      store.setSelectedIds(['rect_1', 'rect_2']);

      store.frameSelected();

      const updatedStore = useDocumentStore.getState();
      const activePage = updatedStore.document.pages[0];
      const frame = activePage.nodes.find((n) => n.type === 'frame') as FrameNode;

      expect(frame).toBeDefined();
      expect(frame.backgroundColor).toBe('transparent');
      expect(frame.fills).toEqual([]);
      expect(frame.children.length).toBe(2);
      // Children coordinates are relative to the frame
      expect(frame.children[0].x).toBe(0);
      expect(frame.children[1].x).toBe(120);
    });

    it('updateAutoLayout properly arranges children in horizontal and vertical flows', () => {
      const store = useDocumentStore.getState();
      const child1: RectangleNode = {
        id: 'c1',
        name: 'Button',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 80,
        height: 36,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 6,
        fills: [{ id: 'f1', type: 'solid', color: '#0c8ce9', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
      const child2: RectangleNode = {
        id: 'c2',
        name: 'Icon',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 36,
        height: 36,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 6,
        fills: [{ id: 'f2', type: 'solid', color: '#333333', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      const parentFrame: FrameNode = {
        id: 'parent_frame',
        name: 'Nav Bar',
        type: 'frame',
        x: 100,
        y: 100,
        width: 400,
        height: 60,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: 'transparent',
        clipContent: true,
        fills: [],
        strokes: [],
        effects: [],
        children: [child1, child2],
      };

      store.addNode(parentFrame);

      // Apply horizontal auto layout with 12px gap and 16px padding
      store.updateAutoLayout('parent_frame', {
        layoutMode: 'horizontal',
        itemSpacing: 12,
        padding: 16,
      });

      const updated = useDocumentStore.getState().findNode('parent_frame') as FrameNode;
      expect(updated.layoutMode).toBe('horizontal');
      expect(updated.itemSpacing).toBe(12);
      expect(updated.padding).toBe(16);
      expect(updated.children[0].x).toBe(100 + 16);
      expect(updated.children[1].x).toBe(100 + 16 + 80 + 12); // frame.x + padding + width1 + gap = 208
    });
  });

  describe('3. Image Drop & Paste Node Support', () => {
    it('creates and renders ImageNode with base64 data URL', () => {
      const store = useDocumentStore.getState();
      const imgNode: ImageNode = {
        id: 'img_test',
        name: 'Uploaded Photo',
        type: 'image',
        x: 200,
        y: 150,
        width: 300,
        height: 200,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(imgNode);
      const retrieved = store.findNode('img_test') as ImageNode;

      expect(retrieved).toBeDefined();
      expect(retrieved.type).toBe('image');
      expect(retrieved.src).toContain('data:image/png;base64');
      expect(retrieved.width).toBe(300);
      expect(retrieved.height).toBe(200);
    });
  });

  describe('4. Prototype Interactivity & Transitions', () => {
    it('triggers click interaction with animated transition between frames', () => {
      const frameA: FrameNode = {
        id: 'frame_a',
        name: 'Screen 1',
        type: 'frame',
        x: 0,
        y: 0,
        width: 1440,
        height: 900,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#111111',
        clipContent: true,
        fills: [],
        strokes: [],
        effects: [],
        children: [],
      };

      const button: RectangleNode = {
        id: 'btn_cta',
        name: 'Get Started Button',
        type: 'rectangle',
        x: 50,
        y: 200,
        width: 170,
        height: 48,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 8,
        fills: [{ id: 'f_btn', type: 'solid', color: '#0c8ce9', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        interactions: [
          {
            id: 'inter_1',
            trigger: 'click',
            action: 'navigate',
            targetFrameId: 'frame_b',
            transition: 'slide-in',
            duration: 350,
            easing: 'ease-out',
          },
        ],
      };
      frameA.children = [button];

      const frameB: FrameNode = {
        id: 'frame_b',
        name: 'Screen 2',
        type: 'frame',
        x: 1600,
        y: 0,
        width: 1440,
        height: 900,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#222222',
        clipContent: true,
        fills: [],
        strokes: [],
        effects: [],
        children: [],
      };

      const doc = useDocumentStore.getState().document;
      doc.pages[0].nodes = [frameA, frameB];

      const state = PrototypeEngine.initPrototypeState('frame_a');
      expect(state.currentFrameId).toBe('frame_a');

      const triggerResult = PrototypeEngine.handleTrigger(state, button, 'click', doc);
      expect(triggerResult).not.toBeNull();
      expect(triggerResult!.nextState.currentFrameId).toBe('frame_b');
      expect(triggerResult!.transition).toBe('slide-in');
      expect(triggerResult!.duration).toBe(350);
    });
  });
});
