import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { UIKitsLibrary } from '../src/core/uikits/UIKitsLibrary';
import { FrameNode, RectangleNode, TextNode } from '../src/core/document/types';
import { TokenManager, DEFAULT_DESIGN_TOKENS } from '../src/core/tokens/TokenManager';

describe('Design System Engine, UI Kits, and Dynamic Layer Tree', () => {
  beforeEach(() => {
    useDocumentStore.setState(useDocumentStore.getInitialState());
    // Clear initial frames so test starts with clean slate
    useDocumentStore.setState((state) => ({
      ...state,
      document: {
        ...state.document,
        pages: state.document.pages.map((p) => ({ ...p, nodes: [] })),
      },
    }));
  });

  const getActivePage = () => {
    const doc = useDocumentStore.getState().document;
    return doc.pages.find((p) => p.id === doc.activePageId)!;
  };

  describe('DocumentStore: Layer Tree Drag-and-Drop Reordering', () => {
    it('reorders nodes within the same container (before and after)', () => {
      const store = useDocumentStore.getState();

      const rect1: RectangleNode = {
        id: 'r1',
        name: 'Rectangle 1',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
        cornerRadius: 0,
      };

      const rect2: RectangleNode = {
        ...rect1,
        id: 'r2',
        name: 'Rectangle 2',
        x: 120,
      };

      const rect3: RectangleNode = {
        ...rect1,
        id: 'r3',
        name: 'Rectangle 3',
        x: 240,
      };

      store.addNode(rect1);
      store.addNode(rect2);
      store.addNode(rect3);

      const activePage = getActivePage();
      expect(activePage.nodes.map((n) => n.id)).toEqual(['r1', 'r2', 'r3']);

      // Move r3 before r1
      store.reorderNode('r3', 'r1', 'before');
      const updatedPage = getActivePage();
      expect(updatedPage.nodes.map((n) => n.id)).toEqual(['r3', 'r1', 'r2']);

      // Move r3 after r2
      store.reorderNode('r3', 'r2', 'after');
      const finalPage = getActivePage();
      expect(finalPage.nodes.map((n) => n.id)).toEqual(['r1', 'r2', 'r3']);
    });

    it('moves a node inside a frame container with coordinate conversion', () => {
      const store = useDocumentStore.getState();

      const frame: FrameNode = {
        id: 'f1',
        name: 'Container Frame',
        type: 'frame',
        x: 100,
        y: 100,
        width: 400,
        height: 400,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#ffffff',
        clipContent: true,
        fills: [],
        strokes: [],
        effects: [],
        children: [],
      };

      const rect: RectangleNode = {
        id: 'r1',
        name: 'Card',
        type: 'rectangle',
        x: 150,
        y: 150,
        width: 80,
        height: 80,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [],
        effects: [],
        cornerRadius: 4,
      };

      store.addNode(frame);
      store.addNode(rect);

      // Move rect inside frame
      store.reorderNode('r1', 'f1', 'inside');

      const updatedPage = getActivePage();
      expect(updatedPage.nodes.length).toBe(1);
      const targetFrame = updatedPage.nodes[0] as FrameNode;
      expect(targetFrame.id).toBe('f1');
      expect(targetFrame.children.length).toBe(1);
      expect(targetFrame.children[0].id).toBe('r1');
      // Relative coordinates: (150 - 100, 150 - 100) = (50, 50)
      expect(targetFrame.children[0].x).toBe(50);
      expect(targetFrame.children[0].y).toBe(50);
    });

    it('duplicates a node when alt is held during drag (duplicate: true)', () => {
      const store = useDocumentStore.getState();

      const rect: RectangleNode = {
        id: 'r_original',
        name: 'Original Button',
        type: 'rectangle',
        x: 50,
        y: 50,
        width: 120,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [],
        effects: [],
        cornerRadius: 8,
      };

      store.addNode(rect);
      expect(getActivePage().nodes.length).toBe(1);

      // Duplicate via drag-and-drop
      store.reorderNode('r_original', 'r_original', 'after', true);

      const updatedNodes = getActivePage().nodes;
      expect(updatedNodes.length).toBe(2);
      expect(updatedNodes[0].id).toBe('r_original');
      expect(updatedNodes[1].id).not.toBe('r_original');
      expect(updatedNodes[1].name).toBe('Original Button Copy');
    });
  });

  describe('UIKitsLibrary: Pre-built Vector UI Kits', () => {
    it('provides all 10 UI kits (including macOS, shadcn/ui, Fintech, E-Commerce, AI Workspace) with workable components', () => {
      const allKits = UIKitsLibrary.getAllKits();
      expect(allKits.length).toBe(10);

      const expectedIds = [
        'uikit_ios',
        'uikit_material3',
        'uikit_simple_ds',
        'uikit_web_saas',
        'uikit_wireframe',
        'uikit_macos',
        'uikit_shadcn',
        'uikit_fintech',
        'uikit_ecommerce',
        'uikit_ai',
      ];
      for (const kitId of expectedIds) {
        const kit = UIKitsLibrary.getKitById(kitId);
        expect(kit).toBeDefined();
        expect(kit!.components.length).toBeGreaterThanOrEqual(8);
        expect(kit!.componentsCount).toBe(kit!.components.length);
        for (const comp of kit!.components) {
          const n1 = comp.createNode(100, 150);
          const n2 = UIKitsLibrary.cloneComponentNodes(comp.createNode(300, 350));
          expect(n1.id).not.toBe(n2.id);
          expect(n1.x).toBe(100);
          expect(n1.y).toBe(150);
          expect(n2.x).toBe(300);
          expect(n1.width).toBeGreaterThan(0);
          expect(n1.height).toBeGreaterThan(0);
        }
      }

      const totalComponents = allKits.reduce((sum, kit) => sum + kit.components.length, 0);
      expect(totalComponents).toBeGreaterThanOrEqual(85);

      const iosKit = UIKitsLibrary.getKitById('uikit_ios');
      expect(iosKit?.name).toBe('iOS and iPadOS 27 UI Kit');
      expect(iosKit?.author).toBe('Apple Design Resources');
      expect(iosKit?.componentsCount).toBe(iosKit?.components.length);
      expect(iosKit?.components.length).toBeGreaterThanOrEqual(8);
      expect(iosKit?.category).toBe('ios');

      const m3Kit = UIKitsLibrary.getKitById('uikit_material3');
      expect(m3Kit?.name).toBe('Material 3 Design Kit');
      expect(m3Kit?.componentsCount).toBe(m3Kit?.components.length);
      expect(m3Kit?.components.length).toBeGreaterThanOrEqual(8);
      expect(m3Kit?.category).toBe('android');

      const sdsKit = UIKitsLibrary.getKitById('uikit_simple_ds');
      expect(sdsKit?.name).toBe('Simple Design System');
      expect(sdsKit?.componentsCount).toBe(sdsKit?.components.length);
      expect(sdsKit?.components.length).toBeGreaterThanOrEqual(8);
    });

    it('creates fully-formed vector scene nodes for UI kit components', () => {
      const iosKit = UIKitsLibrary.getKitById('uikit_ios');
      expect(iosKit?.components.length).toBeGreaterThan(0);

      const statusBarComp = iosKit?.components.find((c) => c.id === 'ios_status_bar');
      expect(statusBarComp).toBeDefined();

      const node = statusBarComp!.createNode(200, 300);
      expect(node.type).toBe('frame');
      expect(node.x).toBe(200);
      expect(node.y).toBe(300);
      expect(node.width).toBe(393);
      expect(node.height).toBe(48);

      const frameNode = node as FrameNode;
      expect(frameNode.children.length).toBeGreaterThan(0);
      const textChild = frameNode.children.find((c) => c.type === 'text') as TextNode;
      expect(textChild).toBeDefined();
      expect(textChild.text).toBe('9:41');
    });

    it('creates Material 3 components with proper tokens and visual styles', () => {
      const m3Kit = UIKitsLibrary.getKitById('uikit_material3');
      const fabComp = m3Kit?.components.find((c) => c.id === 'm3_fab');
      expect(fabComp).toBeDefined();

      const node = fabComp!.createNode(0, 0) as FrameNode;
      expect(node.type).toBe('frame');
      expect(node.cornerRadius).toBe(16);
      expect(node.children.some((c) => c.type === 'text' && (c as TextNode).text.includes('Compose'))).toBe(true);
    });
  });

  describe('Design System Engine: State & Token Export', () => {
    it('manages isDesignSystemOpen modal state', () => {
      const store = useDocumentStore.getState();
      expect(store.isDesignSystemOpen).toBe(false);

      store.openDesignSystem();
      expect(useDocumentStore.getState().isDesignSystemOpen).toBe(true);

      store.closeDesignSystem();
      expect(useDocumentStore.getState().isDesignSystemOpen).toBe(false);
    });

    it('exports and validates design tokens cleanly as JSON and CSS variables', () => {
      const tokens = DEFAULT_DESIGN_TOKENS;
      const json = TokenManager.exportTokensToJSON(tokens);
      expect(json).toContain('"colors"');
      expect(json).toContain('#0d99ff');

      const importResult = TokenManager.importTokensFromJSON(json);
      expect(importResult.success).toBe(true);
      expect(importResult.tokens?.colors.length).toBe(tokens.colors.length);

      const css = TokenManager.exportTokensToCSS(tokens);
      expect(css).toContain(':root {');
      expect(css).toContain('--color-');
      expect(css).toContain('--spacing-');
    });
  });
});
