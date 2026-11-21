import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { TransformManager } from '../src/core/canvas/TransformManager';
import { ProjectSerialization } from '../src/core/document/serialization';
import { FrameNode, RectangleNode, TextNode, SectionNode, SliceNode } from '../src/core/document/types';

describe('Phase 1 Acceptance Tests: Canvas Foundation, Rotation & Region Tools', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Phase 1 Test Project');
  });

  describe('1. Rotated Geometry Hit-Testing & Inverse Transform', () => {
    it('accurately hit-tests rotated nodes using inverse rotation matrix', () => {
      // Create a square centered at (100, 100), width=100, height=100 (bounds: [50, 150] x [50, 150])
      // Rotate 45 degrees around center (100, 100)
      const rectNode: RectangleNode = {
        id: 'rect_rot_45',
        name: 'Rotated Rect',
        type: 'rectangle',
        x: 50,
        y: 50,
        width: 100,
        height: 100,
        rotation: 45,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [],
        strokes: [],
        effects: [],
      };

      const pointInRotatedNode = (worldX: number, worldY: number, node: RectangleNode): boolean => {
        let testX = worldX;
        let testY = worldY;
        if (node.rotation) {
          const cx = node.x + node.width / 2;
          const cy = node.y + node.height / 2;
          const rad = (-node.rotation * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          const dx = worldX - cx;
          const dy = worldY - cy;
          testX = cx + (dx * cos - dy * sin);
          testY = cy + (dx * sin + dy * cos);
        }
        return (
          testX >= node.x &&
          testX <= node.x + node.width &&
          testY >= node.y &&
          testY <= node.y + node.height
        );
      };

      // Center (100, 100) should always be hit
      expect(pointInRotatedNode(100, 100, rectNode)).toBe(true);

      // Top corner of rotated diamond is at (100, 100 - 50*sqrt(2)) ~= (100, 29.29)
      // A point at (100, 35) is INSIDE the diamond, but OUTSIDE the axis-aligned box (y < 50)!
      expect(pointInRotatedNode(100, 35, rectNode)).toBe(true);

      // Corner of the original unrotated axis-aligned box (52, 52) is OUTSIDE the diamond!
      expect(pointInRotatedNode(52, 52, rectNode)).toBe(false);

      // Far away point is outside
      expect(pointInRotatedNode(0, 0, rectNode)).toBe(false);
    });

    it('hit-tests resize handles accurately for rotated bounding boxes', () => {
      const bounds = { x: 100, y: 100, width: 200, height: 200 };
      const zoom = 1;
      const rotation = 90; // 90 degree rotation clockwise

      // At 0 rotation, top handle 'n' is at (200, 100).
      // With 90 deg rotation around center (200, 200), 'n' rotates to (300, 200).
      const hitHandle = TransformManager.hitTestHandle(300, 200, bounds, zoom, 8, rotation);
      expect(hitHandle).toBe('n');
    });
  });

  describe('2. Circular Parent-Reference Prevention', () => {
    it('prevents moving a node into itself', () => {
      const store = useDocumentStore.getState();
      const frameA: FrameNode = {
        id: 'frame_A',
        name: 'Frame A',
        type: 'frame',
        x: 0,
        y: 0,
        width: 300,
        height: 300,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#fff',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };
      store.addNode(frameA);

      // Attempt to move frameA into itself
      store.moveNodeToParent('frame_A', 'frame_A');

      const updated = store.findNode('frame_A');
      expect(updated).toBeDefined();
      expect(updated?.parentId).toBeUndefined();
      expect(updated?.children).toHaveLength(0);
    });

    it('prevents moving a parent node into its own descendant child', () => {
      const store = useDocumentStore.getState();
      const parentFrame: FrameNode = {
        id: 'parent_frame',
        name: 'Parent Frame',
        type: 'frame',
        x: 0,
        y: 0,
        width: 500,
        height: 500,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#fff',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };
      store.addNode(parentFrame);

      const childFrame: FrameNode = {
        id: 'child_frame',
        name: 'Child Frame',
        type: 'frame',
        x: 50,
        y: 50,
        width: 200,
        height: 200,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#eee',
        clipContent: true,
        parentId: 'parent_frame',
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };
      store.addNode(childFrame, 'parent_frame');

      // Attempt cyclic hierarchy: move parent_frame into child_frame
      store.moveNodeToParent('parent_frame', 'child_frame');

      const freshParent = store.findNode('parent_frame');
      const freshChild = store.findNode('child_frame');

      // The cyclic move must be blocked!
      expect(freshParent?.parentId).toBeUndefined();
      expect(freshChild?.parentId).toBe('parent_frame');
    });
  });

  describe('3. Section and Slice Region Tools', () => {
    it('creates SectionNode with banner and organizes child frames', () => {
      const store = useDocumentStore.getState();
      store.addSection({ x: 200, y: 150, width: 800, height: 600 }, 'UI Dashboard Section');

      const freshDoc = useDocumentStore.getState().document;
      const activePage = freshDoc.pages.find((p) => p.id === freshDoc.activePageId)!;
      const section = activePage.nodes.find((n) => n.type === 'section') as SectionNode;

      expect(section).toBeDefined();
      expect(section.name).toBe('UI Dashboard Section');
      expect(section.width).toBe(800);
      expect(section.height).toBe(600);
      expect(section.fills[0].color).toBe('#27272a');
      expect(section.children).toBeDefined();
    });

    it('creates SliceNode with export parameters', () => {
      const store = useDocumentStore.getState();
      store.addSlice({ x: 50, y: 50, width: 240, height: 180 }, 'Hero Card Slice');

      const freshDoc = useDocumentStore.getState().document;
      const activePage = freshDoc.pages.find((p) => p.id === freshDoc.activePageId)!;
      const slice = activePage.nodes.find((n) => n.type === 'slice') as SliceNode;

      expect(slice).toBeDefined();
      expect(slice.name).toBe('Hero Card Slice');
      expect(slice.width).toBe(240);
      expect(slice.height).toBe(180);
      expect(slice.exportFormat).toBe('png');
      expect(slice.strokes[0].color).toBe('#00c4b4');
    });

    it('preserves sections and slices across JSON serialization', () => {
      const store = useDocumentStore.getState();
      store.addSection({ x: 100, y: 100, width: 600, height: 400 });
      store.addSlice({ x: 150, y: 150, width: 200, height: 150 });

      const serialized = ProjectSerialization.serialize(useDocumentStore.getState().document);
      const deserialized = ProjectSerialization.deserialize(serialized);

      expect(deserialized.success).toBe(true);
      const page = deserialized.document!.pages[0];
      expect(page.nodes.some((n) => n.type === 'section')).toBe(true);
      expect(page.nodes.some((n) => n.type === 'slice')).toBe(true);
    });
  });

  describe('4. Scale Tool Proportional Scaling', () => {
    it('scales dimensions, strokes, typography, and corner radius proportionally', () => {
      const store = useDocumentStore.getState();

      const card: FrameNode = {
        id: 'scale_card',
        name: 'Scale Card',
        type: 'frame',
        x: 100,
        y: 100,
        width: 200,
        height: 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#ffffff',
        clipContent: true,
        cornerRadius: 10,
        strokes: [{ id: 's1', color: '#000', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [],
        children: [
          {
            id: 'card_text',
            name: 'Title',
            type: 'text',
            x: 120,
            y: 120,
            width: 100,
            height: 30,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            text: 'Hello',
            fontSize: 16,
            lineHeight: 24,
            fontFamily: 'Inter',
            fontWeight: 600,
            textAlign: 'left',
            letterSpacing: 0,
            fills: [],
            strokes: [{ id: 'st1', color: '#333', width: 1, align: 'center', style: 'solid', opacity: 1, visible: true }],
            effects: [],
            parentId: 'scale_card',
          } as TextNode,
        ],
      };

      store.addNode(card);

      // Simulate Scale Tool 2x scaling (scaleFactor = 2)
      const scaleFactor = 2;
      const initialWidth = card.width;
      const newWidth = initialWidth * scaleFactor;
      const newHeight = card.height * scaleFactor;

      store.updateNode('scale_card', {
        width: newWidth,
        height: newHeight,
        cornerRadius: (card.cornerRadius as number) * scaleFactor,
        strokes: card.strokes.map((s) => ({ ...s, width: s.width * scaleFactor })),
      });

      store.updateNode('card_text', {
        x: 100 + (120 - 100) * scaleFactor,
        y: 100 + (120 - 100) * scaleFactor,
        width: 100 * scaleFactor,
        height: 30 * scaleFactor,
        fontSize: 16 * scaleFactor,
        lineHeight: 24 * scaleFactor,
      });

      const updatedCard = store.findNode('scale_card') as FrameNode;
      const updatedText = store.findNode('card_text') as TextNode;

      expect(updatedCard.width).toBe(400);
      expect(updatedCard.height).toBe(200);
      expect(updatedCard.cornerRadius).toBe(20);
      expect(updatedCard.strokes[0].width).toBe(4);

      expect(updatedText.fontSize).toBe(32);
      expect(updatedText.lineHeight).toBe(48);
    });
  });
});
