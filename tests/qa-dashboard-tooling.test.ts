import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import {
  FrameNode,
  RectangleNode,
  TextNode,
  PathNode,
  VectorPoint,
  SceneNode,
} from '../src/core/document/types';
import { VectorShapeRenderer } from '../src/core/canvas/VectorShapeRenderer';
import { TransformManager } from '../src/core/canvas/TransformManager';
import { CoordinateTransform } from '../src/core/canvas/CoordinateTransform';
import { FRAME_PRESETS } from '../src/core/layout/framePresets';

describe('QA & Canvas Tooling Specialist: Dashboard Design & Canvas Transforms', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Dashboard Test Project');
  });

  // =========================================================================
  // SCENARIO 1: Desktop Frame (1440x900) & Child Hierarchy
  // =========================================================================
  describe('1. Desktop Frame (1440x900) Creation & Nested Dashboard Hierarchy', () => {
    it('creates a 1440x900 desktop frame and adds sidebar, navbar, headers, metrics cards, and buttons', () => {
      const store = useDocumentStore.getState();
      const desktopPreset = FRAME_PRESETS.find((p) => p.id === 'desktop_1440');
      expect(desktopPreset).toBeDefined();

      const desktopFrame: FrameNode = {
        id: 'frame_desktop_1440',
        name: 'Dashboard · Desktop 1440',
        type: 'frame',
        x: 0,
        y: 0,
        width: 1440,
        height: 900,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#0f172a',
        clipContent: true,
        isArtboard: true,
        children: [],
        fills: [{ id: 'f_bg', type: 'solid', color: '#0f172a', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
      store.addNode(desktopFrame);

      // Child 1: Sidebar Frame (nested frame 240x900)
      const sidebarFrame: FrameNode = {
        id: 'sidebar_frame',
        name: 'Sidebar Navigation',
        type: 'frame',
        x: 0,
        y: 0,
        width: 240,
        height: 900,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#1e293b',
        clipContent: true,
        children: [],
        fills: [{ id: 'f_side', type: 'solid', color: '#1e293b', opacity: 1, visible: true }],
        strokes: [{ id: 's_side', color: '#334155', width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };
      store.addNode(sidebarFrame, desktopFrame.id);

      // Child 2: Top Navbar Rectangle
      const navbarRect: RectangleNode = {
        id: 'navbar_rect',
        name: 'Top Navigation Bar',
        type: 'rectangle',
        x: 240,
        y: 0,
        width: 1200,
        height: 70,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [{ id: 'f_nav', type: 'solid', color: '#1e293b', opacity: 1, visible: true }],
        strokes: [{ id: 's_nav', color: '#334155', width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };
      store.addNode(navbarRect, desktopFrame.id);

      // Child 3: Text Header
      const headerText: TextNode = {
        id: 'header_title',
        name: 'Dashboard Header Title',
        type: 'text',
        x: 280,
        y: 100,
        width: 350,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Executive Overview',
        fontSize: 28,
        fontFamily: 'Inter',
        fontWeight: 700,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.2,
        fills: [{ id: 'f_text', type: 'solid', color: '#f8fafc', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
      store.addNode(headerText, desktopFrame.id);

      // Child 4: Metrics Cards (3 Cards)
      const metricsData = [
        { id: 'card_revenue', name: 'Revenue Metric Card', label: '$124,500', x: 280 },
        { id: 'card_users', name: 'Users Metric Card', label: '14,250', x: 580 },
        { id: 'card_conversions', name: 'Conversion Metric Card', label: '3.8%', x: 880 },
      ];

      for (const card of metricsData) {
        const metricCard: FrameNode = {
          id: card.id,
          name: card.name,
          type: 'frame',
          x: card.x,
          y: 160,
          width: 260,
          height: 140,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          backgroundColor: '#1e293b',
          clipContent: true,
          children: [
            {
              id: `${card.id}_label`,
              name: `${card.name} Value`,
              type: 'text',
              x: card.x + 20,
              y: 210,
              width: 200,
              height: 36,
              rotation: 0,
              opacity: 1,
              visible: true,
              locked: false,
              text: card.label,
              fontSize: 24,
              fontFamily: 'Inter',
              fontWeight: 600,
              textAlign: 'left',
              letterSpacing: 0,
              lineHeight: 24,
              fills: [{ id: 'f_lbl', type: 'solid', color: '#38bdf8', opacity: 1, visible: true }],
              strokes: [],
              effects: [],
            } as TextNode,
          ],
          fills: [{ id: 'f_card', type: 'solid', color: '#1e293b', opacity: 1, visible: true }],
          strokes: [{ id: 's_card', color: '#334155', width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
          effects: [],
        };
        store.addNode(metricCard, desktopFrame.id);
      }

      // Child 5: Action Button
      const actionButton: RectangleNode = {
        id: 'btn_export',
        name: 'Export CSV Button',
        type: 'rectangle',
        x: 1260,
        y: 100,
        width: 140,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 6,
        fills: [{ id: 'f_btn', type: 'solid', color: '#0c8ce9', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };
      store.addNode(actionButton, desktopFrame.id);

      // Verify complete structure
      const doc = useDocumentStore.getState().document;
      const rootFrame = doc.pages[0].nodes.find((n) => n.id === desktopFrame.id) as FrameNode;
      expect(rootFrame).toBeDefined();
      expect(rootFrame.width).toBe(1440);
      expect(rootFrame.height).toBe(900);
      expect(rootFrame.children.length).toBe(7); // sidebar + navbar + header + 3 cards + button

      // Test Moving the parent frame by (+200, +150)
      store.updateNode(desktopFrame.id, { x: 200, y: 150 });
      const movedDoc = useDocumentStore.getState().document;
      const movedParent = movedDoc.pages[0].nodes.find((n) => n.id === desktopFrame.id) as FrameNode;
      expect(movedParent.x).toBe(200);
      expect(movedParent.y).toBe(150);

      // Verify all children moved in 100% lockstep!
      const movedSidebar = movedParent.children.find((c) => c.id === 'sidebar_frame') as FrameNode;
      const movedNavbar = movedParent.children.find((c) => c.id === 'navbar_rect') as RectangleNode;
      const movedHeader = movedParent.children.find((c) => c.id === 'header_title') as TextNode;
      const movedCard0 = movedParent.children.find((c) => c.id === 'card_revenue') as FrameNode;
      const movedBtn = movedParent.children.find((c) => c.id === 'btn_export') as RectangleNode;

      expect(movedSidebar.x).toBe(0 + 200);
      expect(movedSidebar.y).toBe(0 + 150);
      expect(movedNavbar.x).toBe(240 + 200);
      expect(movedNavbar.y).toBe(0 + 150);
      expect(movedHeader.x).toBe(280 + 200);
      expect(movedHeader.y).toBe(100 + 150);
      expect(movedCard0.x).toBe(280 + 200);
      expect(movedCard0.y).toBe(160 + 150);
      expect(movedBtn.x).toBe(1260 + 200);
      expect(movedBtn.y).toBe(100 + 150);

      // Verify recursive sub-child lockstep: the label inside metric card also moved in lockstep!
      const movedCardLabel = movedCard0.children[0] as TextNode;
      expect(movedCardLabel.x).toBe(280 + 20 + 200);
      expect(movedCardLabel.y).toBe(210 + 150);
    });
  });

  // =========================================================================
  // SCENARIO 2: Double-Click Drill-Down Selection & Text Editing
  // =========================================================================
  describe('2. Double-Click Drill-Down Selection & Text Editing', () => {
    it('verifies single click selects parent frame, while double click drills down to child element and allows editing text', () => {
      const store = useDocumentStore.getState();

      const dashboardFrame: FrameNode = {
        id: 'frame_drill_test',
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
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      const headerText: TextNode = {
        id: 'text_drill_header',
        name: 'Metric Header',
        type: 'text',
        x: 150,
        y: 150,
        width: 300,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Initial Metric Value',
        fontSize: 20,
        fontFamily: 'Inter',
        fontWeight: 600,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 24,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(dashboardFrame);
      store.addNode(headerText, dashboardFrame.id);

      // Single click on canvas inside frame bounds:
      // When frame is selected, clicking inside retains frame selection for dragging
      store.setSelectedIds([dashboardFrame.id]);
      expect(useDocumentStore.getState().selectedIds).toEqual([dashboardFrame.id]);

      // Double-click Drill-Down Simulation:
      // Double clicking at (x: 160, y: 160) inside the text node drills down into the text child
      const clickX = 160;
      const clickY = 160;

      const activeDoc = useDocumentStore.getState().document;
      const curFrame = activeDoc.pages[0].nodes.find((n) => n.id === dashboardFrame.id) as FrameNode;

      // Drill down algorithm: search selected container's children
      const hitChild = curFrame.children.find(
        (c) =>
          clickX >= c.x &&
          clickX <= c.x + c.width &&
          clickY >= c.y &&
          clickY <= c.y + c.height
      );

      expect(hitChild).toBeDefined();
      expect(hitChild?.id).toBe(headerText.id);

      // Drill down selection
      store.setSelectedIds([hitChild!.id]);
      expect(useDocumentStore.getState().selectedIds).toEqual([headerText.id]);

      // Edit text on the drilled-down node
      store.updateNode(headerText.id, { text: 'Q4 Revenue: $2,840,000' });
      const updatedDoc = useDocumentStore.getState().document;
      const updatedParent = updatedDoc.pages[0].nodes.find((n) => n.id === dashboardFrame.id) as FrameNode;
      const updatedText = updatedParent.children.find((c) => c.id === headerText.id) as TextNode;
      expect(updatedText.text).toBe('Q4 Revenue: $2,840,000');

      // Verify inspector typography updates
      store.updateNode(headerText.id, {
        fontSize: 32,
        fontWeight: 700,
        fontFamily: 'Roboto, sans-serif',
        textAlign: 'center',
      });
      const finalDoc = useDocumentStore.getState().document;
      const finalFrame = finalDoc.pages[0].nodes.find((n) => n.id === dashboardFrame.id) as FrameNode;
      const finalText = finalFrame.children.find((c) => c.id === headerText.id) as TextNode;
      expect(finalText.fontSize).toBe(32);
      expect(finalText.fontWeight).toBe(700);
      expect(finalText.fontFamily).toBe('Roboto, sans-serif');
      expect(finalText.textAlign).toBe('center');
    });

    it('drills down through multi-level nested frames: Desktop -> Sidebar -> Menu Card -> Text', () => {
      const store = useDocumentStore.getState();

      const desktop: FrameNode = {
        id: 'desktop_root',
        name: 'Desktop Root',
        type: 'frame',
        x: 0,
        y: 0,
        width: 1440,
        height: 900,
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

      const sidebar: FrameNode = {
        id: 'sidebar_nested',
        name: 'Sidebar Nested',
        type: 'frame',
        x: 0,
        y: 0,
        width: 250,
        height: 900,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#222',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      const menuItem: FrameNode = {
        id: 'menu_item_frame',
        name: 'Menu Item Frame',
        type: 'frame',
        x: 20,
        y: 50,
        width: 210,
        height: 44,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#333',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      const menuText: TextNode = {
        id: 'menu_text',
        name: 'Menu Text',
        type: 'text',
        x: 40,
        y: 62,
        width: 150,
        height: 20,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Analytics',
        fontSize: 14,
        fontFamily: 'Inter',
        fontWeight: 500,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 24,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(desktop);
      store.addNode(sidebar, desktop.id);
      store.addNode(menuItem, sidebar.id);
      store.addNode(menuText, menuItem.id);

      // Level 1: Desktop selected
      store.setSelectedIds([desktop.id]);
      expect(useDocumentStore.getState().selectedIds).toEqual(['desktop_root']);

      // Double-click into sidebar at (30, 60): selects sidebar
      const clickPoint = { x: 50, y: 70 };
      const doc = useDocumentStore.getState().document;
      const root = doc.pages[0].nodes.find((n) => n.id === 'desktop_root') as FrameNode;
      const firstChild = root.children.find((c) =>
        clickPoint.x >= c.x && clickPoint.x <= c.x + c.width && clickPoint.y >= c.y && clickPoint.y <= c.y + c.height
      );
      expect(firstChild?.id).toBe('sidebar_nested');
      store.setSelectedIds([firstChild!.id]);

      // Next double-click: inside sidebar at (50, 70): selects menuItem
      const side = (root.children.find((c) => c.id === 'sidebar_nested') as FrameNode);
      const secondChild = side.children.find((c) =>
        clickPoint.x >= c.x && clickPoint.x <= c.x + c.width && clickPoint.y >= c.y && clickPoint.y <= c.y + c.height
      );
      expect(secondChild?.id).toBe('menu_item_frame');
      store.setSelectedIds([secondChild!.id]);

      // Next double-click: inside menuItem at (50, 70): selects menuText
      const item = (side.children.find((c) => c.id === 'menu_item_frame') as FrameNode);
      const leafChild = item.children.find((c) =>
        clickPoint.x >= c.x && clickPoint.x <= c.x + c.width && clickPoint.y >= c.y && clickPoint.y <= c.y + c.height
      );
      expect(leafChild?.id).toBe('menu_text');
      store.setSelectedIds([leafChild!.id]);

      // Edit text
      store.updateNode('menu_text', { text: 'Realtime Traffic' });
      const finalDoc = useDocumentStore.getState().document;
      const foundLeaf = store.findNode('menu_text') as TextNode;
      expect(foundLeaf.text).toBe('Realtime Traffic');
    });
  });

  // =========================================================================
  // SCENARIO 3: Arrow Key Nudging (1px and 10px with Shift)
  // =========================================================================
  describe('3. Arrow Key Nudging (Single & Multi-selection by 1px and 10px)', () => {
    it('nudges a single selected node by 1px in all 4 directions', () => {
      const store = useDocumentStore.getState();

      const rect: RectangleNode = {
        id: 'nudge_single_rect',
        name: 'Nudge Rect',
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
      store.addNode(rect);
      store.setSelectedIds([rect.id]);

      // 1px Right
      store.nudgeSelected(1, 0);
      expect(store.findNode(rect.id)?.x).toBe(101);
      expect(store.findNode(rect.id)?.y).toBe(100);

      // 1px Down
      store.nudgeSelected(0, 1);
      expect(store.findNode(rect.id)?.x).toBe(101);
      expect(store.findNode(rect.id)?.y).toBe(101);

      // 1px Left
      store.nudgeSelected(-1, 0);
      expect(store.findNode(rect.id)?.x).toBe(100);
      expect(store.findNode(rect.id)?.y).toBe(101);

      // 1px Up
      store.nudgeSelected(0, -1);
      expect(store.findNode(rect.id)?.x).toBe(100);
      expect(store.findNode(rect.id)?.y).toBe(100);
    });

    it('nudges a single selected node by 10px (with Shift) across all directions', () => {
      const store = useDocumentStore.getState();

      const card: FrameNode = {
        id: 'shift_nudge_card',
        name: 'Shift Card',
        type: 'frame',
        x: 200,
        y: 200,
        width: 250,
        height: 150,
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
      store.addNode(card);
      store.setSelectedIds([card.id]);

      // +10px Right
      store.nudgeSelected(10, 0);
      expect(store.findNode(card.id)?.x).toBe(210);

      // +10px Down
      store.nudgeSelected(0, 10);
      expect(store.findNode(card.id)?.y).toBe(210);

      // -10px Left
      store.nudgeSelected(-10, 0);
      expect(store.findNode(card.id)?.x).toBe(200);

      // -10px Up
      store.nudgeSelected(0, -10);
      expect(store.findNode(card.id)?.y).toBe(200);
    });

    it('nudges multiple selected nodes simultaneously in lockstep by 1px and 10px', () => {
      const store = useDocumentStore.getState();

      const nodeA: RectangleNode = {
        id: 'multi_a',
        name: 'Card A',
        type: 'rectangle',
        x: 50,
        y: 50,
        width: 80,
        height: 80,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [],
        strokes: [],
        effects: [],
      };

      const nodeB: RectangleNode = {
        id: 'multi_b',
        name: 'Card B',
        type: 'rectangle',
        x: 200,
        y: 100,
        width: 80,
        height: 80,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [],
        strokes: [],
        effects: [],
      };

      const nodeC: TextNode = {
        id: 'multi_c',
        name: 'Text C',
        type: 'text',
        x: 350,
        y: 150,
        width: 120,
        height: 30,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Multi Text',
        fontSize: 16,
        fontFamily: 'Inter',
        fontWeight: 400,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 24,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(nodeA);
      store.addNode(nodeB);
      store.addNode(nodeC);

      store.setSelectedIds([nodeA.id, nodeB.id, nodeC.id]);

      // Nudge all by 1px (dx: 1, dy: 1)
      store.nudgeSelected(1, 1);
      expect(store.findNode(nodeA.id)?.x).toBe(51);
      expect(store.findNode(nodeA.id)?.y).toBe(51);
      expect(store.findNode(nodeB.id)?.x).toBe(201);
      expect(store.findNode(nodeB.id)?.y).toBe(101);
      expect(store.findNode(nodeC.id)?.x).toBe(351);
      expect(store.findNode(nodeC.id)?.y).toBe(151);

      // Nudge all by 10px with Shift (dx: 10, dy: -10)
      store.nudgeSelected(10, -10);
      expect(store.findNode(nodeA.id)?.x).toBe(61);
      expect(store.findNode(nodeA.id)?.y).toBe(41);
      expect(store.findNode(nodeB.id)?.x).toBe(211);
      expect(store.findNode(nodeB.id)?.y).toBe(91);
      expect(store.findNode(nodeC.id)?.x).toBe(361);
      expect(store.findNode(nodeC.id)?.y).toBe(141);

      // Verify Undo restores all 3 nodes simultaneously!
      store.undo();
      expect(store.findNode(nodeA.id)?.x).toBe(51);
      expect(store.findNode(nodeA.id)?.y).toBe(51);
      expect(store.findNode(nodeB.id)?.x).toBe(201);
      expect(store.findNode(nodeB.id)?.y).toBe(101);
      expect(store.findNode(nodeC.id)?.x).toBe(351);
      expect(store.findNode(nodeC.id)?.y).toBe(151);
    });

    it('prevents double-nudging when both parent container and child are selected', () => {
      const store = useDocumentStore.getState();

      const parentFrame: FrameNode = {
        id: 'p_frame',
        name: 'Parent Frame',
        type: 'frame',
        x: 100,
        y: 100,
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

      const childRect: RectangleNode = {
        id: 'c_rect',
        name: 'Child Rect',
        type: 'rectangle',
        x: 120,
        y: 120,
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

      store.addNode(parentFrame);
      store.addNode(childRect, parentFrame.id);

      // Select both parent and child
      store.setSelectedIds(['p_frame', 'c_rect']);

      // Nudge by 10px right
      store.nudgeSelected(10, 0);

      // Parent moves by +10
      expect(store.findNode('p_frame')?.x).toBe(110);
      // Child moves by +10 (NOT +20!), because nudgeSelected filters out descendants of selected ancestors
      expect(store.findNode('c_rect')?.x).toBe(130);
    });

    it('ignores locked nodes when nudging', () => {
      const store = useDocumentStore.getState();

      const lockedNode: RectangleNode = {
        id: 'locked_rect',
        name: 'Locked Rect',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 100,
        height: 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: true,
        cornerRadius: 0,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(lockedNode);
      store.setSelectedIds([lockedNode.id]);

      store.nudgeSelected(10, 10);
      expect(store.findNode(lockedNode.id)?.x).toBe(100);
      expect(store.findNode(lockedNode.id)?.y).toBe(100);
    });
  });

  // =========================================================================
  // SCENARIO 4: Pen / Path Tool & Coordinate Synchronization
  // =========================================================================
  describe('4. Pen / Path Tool Drawing & Lockstep Coordinate Movement', () => {
    it('draws a path with pen points, finishes path, and moves PathNode - verifying points and pathData move without separating from bounding box', () => {
      const store = useDocumentStore.getState();

      // Step 1: Draw path with pen points (e.g. sparkline / trend vector)
      const penPoints: VectorPoint[] = [
        { x: 100, y: 150 },
        { x: 150, y: 120, handleIn: { x: 140, y: 125 }, handleOut: { x: 160, y: 115 } },
        { x: 220, y: 180 },
        { x: 300, y: 100 },
      ];

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const pt of penPoints) {
        minX = Math.min(minX, pt.x);
        minY = Math.min(minY, pt.y);
        maxX = Math.max(maxX, pt.x);
        maxY = Math.max(maxY, pt.y);
      }

      expect(minX).toBe(100);
      expect(minY).toBe(100);
      expect(maxX).toBe(300);
      expect(maxY).toBe(180);

      const isClosed = false;
      const svgPath = VectorShapeRenderer.pointsToSvgPath(penPoints, isClosed);
      expect(svgPath).toContain('M 100 150');
      expect(svgPath).toContain('160 115');

      const pathNode: PathNode = {
        id: 'vector_chart_line',
        name: 'Metric Chart Sparkline',
        type: 'path',
        x: minX,
        y: minY,
        width: maxX - minX, // 200
        height: maxY - minY, // 80
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        pathData: svgPath,
        points: penPoints,
        isClosed,
        fills: [],
        strokes: [{ id: 's_pen', color: '#0d99ff', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };

      store.addNode(pathNode);

      // Verify initial collective bounding box matches PathNode bounds exactly
      const initialNode = store.findNode('vector_chart_line') as PathNode;
      const initialBounds = TransformManager.getCollectiveBounds([initialNode]);
      expect(initialBounds?.x).toBe(100);
      expect(initialBounds?.y).toBe(100);
      expect(initialBounds?.width).toBe(200);
      expect(initialBounds?.height).toBe(80);

      // Step 2: Move PathNode directly by (+150, +80)
      store.updateNode('vector_chart_line', { x: 250, y: 180 });

      const movedNode = store.findNode('vector_chart_line') as PathNode;
      expect(movedNode.x).toBe(250);
      expect(movedNode.y).toBe(180);

      // Verify that points moved in lockstep!
      expect(movedNode.points).toBeDefined();
      expect(movedNode.points![0].x).toBe(100 + 150); // 250
      expect(movedNode.points![0].y).toBe(150 + 80); // 230
      expect(movedNode.points![1].x).toBe(150 + 150); // 300
      expect(movedNode.points![1].y).toBe(120 + 80); // 200
      expect(movedNode.points![1].handleIn?.x).toBe(140 + 150); // 290
      expect(movedNode.points![1].handleIn?.y).toBe(125 + 80); // 205
      expect(movedNode.points![1].handleOut?.x).toBe(160 + 150); // 310
      expect(movedNode.points![1].handleOut?.y).toBe(115 + 80); // 195
      expect(movedNode.points![3].x).toBe(300 + 150); // 450
      expect(movedNode.points![3].y).toBe(100 + 80); // 180

      // Verify that pathData SVG string moved in lockstep!
      expect(movedNode.pathData).toContain('M 250 230');
      expect(movedNode.pathData).toContain('310 195');

      // Verify that bounding box and visual points DO NOT SEPARATE
      const movedBounds = TransformManager.getCollectiveBounds([movedNode]);
      expect(movedBounds?.x).toBe(250);
      expect(movedBounds?.y).toBe(180);
      expect(movedBounds?.width).toBe(200);
      expect(movedBounds?.height).toBe(80);

      // Bounding box min and max perfectly envelop moved points
      let movedMinX = Infinity;
      let movedMinY = Infinity;
      let movedMaxX = -Infinity;
      let movedMaxY = -Infinity;
      for (const pt of movedNode.points!) {
        movedMinX = Math.min(movedMinX, pt.x);
        movedMinY = Math.min(movedMinY, pt.y);
        movedMaxX = Math.max(movedMaxX, pt.x);
        movedMaxY = Math.max(movedMaxY, pt.y);
      }
      expect(movedMinX).toBe(movedBounds?.x);
      expect(movedMinY).toBe(movedBounds?.y);
      expect(movedMaxX).toBe(movedBounds!.x + movedBounds!.width);
      expect(movedMaxY).toBe(movedBounds!.y + movedBounds!.height);
    });

    it('verifies PathNode inside a Desktop Frame shifts points and pathData in lockstep when the parent frame moves', () => {
      const store = useDocumentStore.getState();

      const desktopFrame: FrameNode = {
        id: 'frame_with_path',
        name: 'Dashboard With Vector',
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
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      const sparkline: PathNode = {
        id: 'child_sparkline',
        name: 'Sales Sparkline',
        type: 'path',
        x: 300,
        y: 200,
        width: 100,
        height: 50,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        points: [
          { x: 300, y: 250 },
          { x: 350, y: 210 },
          { x: 400, y: 200 },
        ],
        pathData: 'M 300 250 L 350 210 L 400 200',
        isClosed: false,
        fills: [],
        strokes: [{ id: 's1', color: '#10b981', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };

      store.addNode(desktopFrame);
      store.addNode(sparkline, desktopFrame.id);

      // Move the desktop frame by (+200, +100)
      store.updateNode(desktopFrame.id, { x: 300, y: 200 });

      const doc = useDocumentStore.getState().document;
      const movedFrame = doc.pages[0].nodes.find((n) => n.id === desktopFrame.id) as FrameNode;
      const movedPath = movedFrame.children.find((c) => c.id === sparkline.id) as PathNode;

      expect(movedPath.x).toBe(300 + 200); // 500
      expect(movedPath.y).toBe(200 + 100); // 300

      // Points must be shifted by (+200, +100)
      expect(movedPath.points![0].x).toBe(300 + 200); // 500
      expect(movedPath.points![0].y).toBe(250 + 100); // 350
      expect(movedPath.points![2].x).toBe(400 + 200); // 600
      expect(movedPath.points![2].y).toBe(200 + 100); // 300

      // SVG pathData must be shifted
      expect(movedPath.pathData).toBe('M 500 350 L 550 310 L 600 300');
    });

    it('translates raw SVG pathData for freehand/pencil drawings lacking explicit VectorPoints', () => {
      const rawPath = 'M 50 80 Q 75 40 100 80 L 150 90 Z';
      const shifted = VectorShapeRenderer.translateSvgPath(rawPath, 20, 30);
      expect(shifted).toBe('M 70 110 Q 95 70 120 110 L 170 120 Z');
    });

    it('nudges a PathNode with arrow keys, keeping bounding box and path data perfectly synced', () => {
      const store = useDocumentStore.getState();

      const pathNode: PathNode = {
        id: 'nudge_path',
        name: 'Nudge Path',
        type: 'path',
        x: 100,
        y: 100,
        width: 100,
        height: 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        points: [
          { x: 100, y: 100 },
          { x: 200, y: 200 },
        ],
        pathData: 'M 100 100 L 200 200',
        isClosed: false,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(pathNode);
      store.setSelectedIds([pathNode.id]);

      // Nudge with Shift + Right (+10px)
      store.nudgeSelected(10, 0);

      const nudged = store.findNode(pathNode.id) as PathNode;
      expect(nudged.x).toBe(110);
      expect(nudged.points![0].x).toBe(110);
      expect(nudged.points![1].x).toBe(210);
      expect(nudged.pathData).toBe('M 110 100 L 210 200');

      // Undo reverts nudge
      store.undo();
      const reverted = store.findNode(pathNode.id) as PathNode;
      expect(reverted.x).toBe(100);
      expect(reverted.points![0].x).toBe(100);
      expect(reverted.points![1].x).toBe(200);
      expect(reverted.pathData).toBe('M 100 100 L 200 200');
    });
  });

  // =========================================================================
  // SCENARIO 5: Tooling Mistakes & Edge Cases Comprehensive Verification
  // =========================================================================
  describe('5. Tooling Mistakes & Edge Cases Comprehensive Verification', () => {
    it('verifies coordinate transformations between screen space and world space across panning and zoom', () => {
      const viewport = { panX: 120, panY: 80, zoom: 1.5 };
      const worldPoint = { x: 300, y: 200 };

      const screenPoint = CoordinateTransform.worldToScreen(worldPoint.x, worldPoint.y, viewport);
      expect(screenPoint.x).toBe(300 * 1.5 + 120); // 570
      expect(screenPoint.y).toBe(200 * 1.5 + 80); // 380

      const recoveredWorld = CoordinateTransform.screenToWorld(screenPoint.x, screenPoint.y, viewport);
      expect(recoveredWorld.x).toBeCloseTo(300, 3);
      expect(recoveredWorld.y).toBeCloseTo(200, 3);
    });

    it('verifies TransformManager calculates accurate collective bounds for multi-selected elements of different types', () => {
      const rect: RectangleNode = {
        id: 'b_rect',
        name: 'Rect',
        type: 'rectangle',
        x: 50,
        y: 80,
        width: 120,
        height: 60,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [],
        strokes: [],
        effects: [],
      };

      const path: PathNode = {
        id: 'b_path',
        name: 'Path',
        type: 'path',
        x: 200,
        y: 40,
        width: 100,
        height: 150,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        pathData: 'M 200 40 L 300 190',
        fills: [],
        strokes: [],
        effects: [],
      };

      const collective = TransformManager.getCollectiveBounds([rect, path]);
      expect(collective).toBeDefined();
      expect(collective?.x).toBe(50); // min(50, 200)
      expect(collective?.y).toBe(40); // min(80, 40)
      expect(collective?.width).toBe(250); // max(50+120, 200+100) - 50 = 300 - 50 = 250
      expect(collective?.height).toBe(150); // max(80+60, 40+150) - 40 = 190 - 40 = 150
    });
  });
});
