import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { TransformManager, BoundingBox } from '../src/core/canvas/TransformManager';
import { SnappingEngine } from '../src/core/canvas/SnappingEngine';
import { RulerRenderer } from '../src/core/canvas/RulerRenderer';
import { SceneNode, GroupNode } from '../src/core/document/types';

describe('Phase 2 — Core Canvas Engine Verification', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Phase 2 Test Project');
  });

  describe('1. TransformManager & Bounding Box Calculations', () => {
    const nodes: SceneNode[] = [
      {
        id: 'n1',
        name: 'Node 1',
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
      },
      {
        id: 'n2',
        name: 'Node 2',
        type: 'ellipse',
        x: 250,
        y: 200,
        width: 150,
        height: 150,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [],
        effects: [],
      },
    ];

    it('computes collective bounding box for multiple nodes', () => {
      const bounds = TransformManager.getCollectiveBounds(nodes);
      expect(bounds).toBeDefined();
      expect(bounds?.x).toBe(100);
      expect(bounds?.y).toBe(100);
      expect(bounds?.width).toBe(300); // 400 - 100
      expect(bounds?.height).toBe(250); // 350 - 100
    });

    it('generates 8 resize handles and 1 rotation handle', () => {
      const bounds: BoundingBox = { x: 50, y: 50, width: 100, height: 100 };
      const handles = TransformManager.getHandles(bounds, 1.0);
      expect(handles.length).toBe(9);

      const types = handles.map((h) => h.type);
      expect(types).toContain('nw');
      expect(types).toContain('n');
      expect(types).toContain('ne');
      expect(types).toContain('e');
      expect(types).toContain('se');
      expect(types).toContain('s');
      expect(types).toContain('sw');
      expect(types).toContain('w');
      expect(types).toContain('rot');
    });

    it('hit tests handles correctly in world coordinates', () => {
      const bounds: BoundingBox = { x: 50, y: 50, width: 100, height: 100 };
      // SE handle is at (150, 150)
      const hit = TransformManager.hitTestHandle(150, 150, bounds, 1.0);
      expect(hit).toBe('se');

      // Random point far away
      const miss = TransformManager.hitTestHandle(400, 400, bounds, 1.0);
      expect(miss).toBeNull();
    });

    it('calculates SE resize accurately', () => {
      const initial: BoundingBox = { x: 100, y: 100, width: 200, height: 100 };
      const resized = TransformManager.calculateResize(initial, 'se', 50, 30);
      expect(resized.x).toBe(100);
      expect(resized.y).toBe(100);
      expect(resized.width).toBe(250);
      expect(resized.height).toBe(130);
    });

    it('respects aspect ratio lock when resizing', () => {
      const initial: BoundingBox = { x: 100, y: 100, width: 200, height: 100 }; // 2:1 ratio
      const resized = TransformManager.calculateResize(initial, 'se', 100, 20, true);
      // Width 300 -> height should be 150 to keep 2:1 ratio
      expect(resized.width / resized.height).toBeCloseTo(2.0, 2);
    });

    it('calculates rotation angles and supports 15-degree snapping', () => {
      const centerX = 100;
      const centerY = 100;
      // Directly right of center -> 90 degrees
      const angleRight = TransformManager.calculateRotationAngle(centerX, centerY, 200, 100, false);
      expect(angleRight).toBe(90);

      // Angle close to 47 degrees with 15deg snap should snap to 45
      const angleSnapping = TransformManager.calculateRotationAngle(centerX, centerY, 170, 170, true);
      expect(angleSnapping % 15).toBe(0);
    });
  });

  describe('2. Snapping & Alignment Guides Engine', () => {
    const targetNodes: SceneNode[] = [
      {
        id: 'target_1',
        name: 'Target Rect',
        type: 'rectangle',
        x: 300,
        y: 300,
        width: 200,
        height: 200,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [],
        strokes: [],
        effects: [],
      },
    ];

    it('snaps left edge to target left edge when within threshold', () => {
      // Dragging box at x=302 (within 6px threshold of 300)
      const draggingBox = { x: 302, y: 100, width: 100, height: 100 };
      const result = SnappingEngine.snap(draggingBox, targetNodes, ['dragging_id'], 1.0, 6);

      expect(result.x).toBe(300); // Snapped exactly to 300
      expect(result.guides.length).toBeGreaterThan(0);
      expect(result.guides[0].type).toBe('vertical');
      expect(result.guides[0].position).toBe(300);
    });

    it('snaps center to target center when within threshold', () => {
      // Target center is 300 + 100 = 400.
      // Dragging box width 100, center is x + 50.
      // If x = 348, center is 398 (within 6px of 400).
      const draggingBox = { x: 348, y: 100, width: 100, height: 100 };
      const result = SnappingEngine.snap(draggingBox, targetNodes, ['dragging_id'], 1.0, 6);

      expect(result.x).toBe(350); // 350 + 50 = 400
      expect(result.guides.some((g) => g.position === 400)).toBe(true);
    });
  });

  describe('3. Grouping and Ungrouping Operations', () => {
    it('groups multiple selected nodes into a GroupNode and updates selection', () => {
      const store = useDocumentStore.getState();

      const n1: SceneNode = {
        id: 'g_item_1',
        name: 'G1',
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
        fills: [],
        strokes: [],
        effects: [],
      };
      const n2: SceneNode = {
        id: 'g_item_2',
        name: 'G2',
        type: 'rectangle',
        x: 250,
        y: 150,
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

      store.addNode(n1);
      store.addNode(n2);
      store.setSelectedIds(['g_item_1', 'g_item_2']);

      store.groupSelected();

      const state = useDocumentStore.getState();
      const activePage = state.document.pages.find((p) => p.id === state.document.activePageId)!;
      const groupNode = activePage.nodes.find((n) => n.type === 'group') as GroupNode;

      expect(groupNode).toBeDefined();
      expect(groupNode.children.length).toBe(2);
      expect(state.selectedIds).toEqual([groupNode.id]);

      // Ungrouping
      store.ungroupSelected();
      const reState = useDocumentStore.getState();
      const rePage = reState.document.pages.find((p) => p.id === reState.document.activePageId)!;
      expect(rePage.nodes.some((n) => n.id === 'g_item_1')).toBe(true);
      expect(rePage.nodes.some((n) => n.id === 'g_item_2')).toBe(true);
      expect(rePage.nodes.some((n) => n.type === 'group')).toBe(false);
    });
  });

  describe('4. Duplication & Clipboard Operations', () => {
    it('duplicates selected nodes with position offset and selects the duplicates', () => {
      const store = useDocumentStore.getState();

      const orig: SceneNode = {
        id: 'dup_orig',
        name: 'Orig Card',
        type: 'rectangle',
        x: 200,
        y: 200,
        width: 150,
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
      store.addNode(orig);
      store.setSelectedIds(['dup_orig']);

      store.duplicateSelected();

      const state = useDocumentStore.getState();
      const activePage = state.document.pages.find((p) => p.id === state.document.activePageId)!;
      expect(state.selectedIds.length).toBe(1);
      expect(state.selectedIds[0]).not.toBe('dup_orig');

      const dupNode = activePage.nodes.find((n) => n.id === state.selectedIds[0])!;
      expect(dupNode).toBeDefined();
      expect(dupNode.x).toBe(220); // 200 + 20
      expect(dupNode.y).toBe(220);
      expect(dupNode.name).toContain('Orig Card Copy');
    });

    it('copies and pastes nodes reliably', () => {
      const store = useDocumentStore.getState();

      const item: SceneNode = {
        id: 'clip_item',
        name: 'Clipboard Source',
        type: 'ellipse',
        x: 50,
        y: 50,
        width: 60,
        height: 60,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [],
        effects: [],
      };
      store.addNode(item);
      store.setSelectedIds(['clip_item']);

      store.copySelected();
      expect(useDocumentStore.getState().clipboard.length).toBe(1);

      store.paste();
      const state = useDocumentStore.getState();
      const activePage = state.document.pages.find((p) => p.id === state.document.activePageId)!;
      const pastedNode = activePage.nodes.find((n) => n.id === state.selectedIds[0])!;

      expect(pastedNode).toBeDefined();
      expect(pastedNode.x).toBe(70); // 50 + 20
      expect(pastedNode.width).toBe(60);
    });
  });

  describe('5. Layer Reordering (Z-index)', () => {
    it('brings forward and sends backward', () => {
      const store = useDocumentStore.getState();
      const activePage = store.document.pages.find((p) => p.id === store.document.activePageId)!;
      // Get two node IDs from the default artboard/page
      const n0Id = activePage.nodes[0].id;
      const n1Id = activePage.nodes[1].id;

      // Select first node and bring forward
      store.setSelectedIds([n0Id]);
      store.bringForward();

      let state = useDocumentStore.getState();
      let page = state.document.pages.find((p) => p.id === state.document.activePageId)!;
      expect(page.nodes[1].id).toBe(n0Id);

      // Send backward restores original order
      store.sendBackward();
      state = useDocumentStore.getState();
      page = state.document.pages.find((p) => p.id === state.document.activePageId)!;
      expect(page.nodes[0].id).toBe(n0Id);
    });
  });

  describe('6. Ruler Step Calculations', () => {
    it('adapts ruler intervals to zoom levels', () => {
      const step100 = RulerRenderer.getRulerStep(1.0);
      expect(step100.major).toBe(50);
      expect(step100.minor).toBe(10);

      const stepZoomIn = RulerRenderer.getRulerStep(4.0);
      expect(stepZoomIn.major).toBe(10);

      const stepZoomOut = RulerRenderer.getRulerStep(0.05);
      expect(stepZoomOut.major).toBe(1000);
    });
  });
});
