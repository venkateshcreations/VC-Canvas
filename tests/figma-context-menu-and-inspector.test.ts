import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { TransformManager } from '../src/core/canvas/TransformManager';
import { RectangleNode, TextNode, ComponentNode, ComponentSetNode } from '../src/core/document/types';

describe('Figma Context Menu and Multi-Selection Inspector Integration', () => {
  beforeEach(() => {
    useDocumentStore.setState(useDocumentStore.getInitialState());
  });

  it('correctly handles multi-selection collective bounds and mixed position properties', () => {
    const store = useDocumentStore.getState();

    // Create 3 text layers and 1 rectangle (simulating user screenshot 3)
    const t1: TextNode = {
      id: 't1',
      name: 'Label 1',
      type: 'text',
      x: 100,
      y: 100,
      width: 120,
      height: 30,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: 'Heading 1',
      fontSize: 32,
      fontFamily: 'Inter',
      fontWeight: 400,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight: 1.2,
      fills: [{ id: 'f1', type: 'solid', color: '#000000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const t2: TextNode = {
      id: 't2',
      name: 'Label 2',
      type: 'text',
      x: 200,
      y: 150,
      width: 150,
      height: 30,
      rotation: 0,
      opacity: 0.8,
      visible: true,
      locked: false,
      text: 'Heading 2',
      fontSize: 32,
      fontFamily: 'Inter',
      fontWeight: 400,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight: 1.2,
      fills: [{ id: 'f2', type: 'solid', color: '#111111', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const r1: RectangleNode = {
      id: 'r1',
      name: 'Rectangle 1',
      type: 'rectangle',
      x: 350,
      y: 200,
      width: 200,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 8,
      fills: [{ id: 'f3', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.document.pages[0].nodes = [t1, t2, r1];
    store.setSelectedIds(['t1', 't2', 'r1']);

    const selNodes = [t1, t2, r1];
    const collective = TransformManager.getCollectiveBounds(selNodes);
    expect(collective).not.toBeNull();
    expect(collective?.x).toBe(100);
    expect(collective?.y).toBe(100);
    expect(collective?.width).toBe(450); // 350 + 200 - 100
    expect(collective?.height).toBe(200); // 200 + 100 - 100

    // Mixed checks
    const allSameX = selNodes.every((n) => n.x === selNodes[0].x);
    expect(allSameX).toBe(false);

    const allSameW = selNodes.every((n) => n.width === selNodes[0].width);
    expect(allSameW).toBe(false);

    // Text nodes exist in selection
    const textNodes = selNodes.filter((n) => n.type === 'text') as TextNode[];
    expect(textNodes.length).toBe(2);
    expect(textNodes[0].fontSize).toBe(32);
    expect(textNodes[1].fontSize).toBe(32);
  });

  it('supports right-click context menu layer actions: Bring to front, Send to back, and Mask', () => {
    const store = useDocumentStore.getState();

    const n1: RectangleNode = {
      id: 'rect1',
      name: 'Rect 1',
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

    const n2: RectangleNode = {
      id: 'rect2',
      name: 'Rect 2',
      type: 'rectangle',
      x: 60,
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

    store.document.pages[0].nodes = [n1, n2];

    // Bring forward / front
    useDocumentStore.getState().setSelectedIds(['rect1']);
    useDocumentStore.getState().bringToFront();

    const pageNodes = useDocumentStore.getState().document.pages[0].nodes;
    expect(pageNodes[pageNodes.length - 1].id).toBe('rect1');

    // Send to back
    useDocumentStore.getState().sendToBack();
    const updatedNodes = useDocumentStore.getState().document.pages[0].nodes;
    expect(updatedNodes[0].id).toBe('rect1');

    // Use as mask
    useDocumentStore.getState().maskSelected();
    const masked = useDocumentStore.getState().findNode('rect1');
    expect((masked as any)?.isMask).toBe(true);
  });

  it('supports Component Set creation and Add Variant (+) interaction on canvas', () => {
    const store = useDocumentStore.getState();

    const comp1: ComponentNode = {
      id: 'comp_btn_primary',
      componentId: 'comp_btn_primary',
      name: 'Button Primary',
      type: 'component',
      x: 50,
      y: 50,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f1', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
      children: [],
    };

    store.document.pages[0].nodes = [comp1];
    store.setSelectedIds(['comp_btn_primary']);

    // Trigger Add Variant (+)
    useDocumentStore.getState().addVariantToSelected();

    const activePage = useDocumentStore.getState().document.pages[0];
    const compSet = activePage.nodes.find((n) => n.type === 'component-set') as ComponentSetNode;
    expect(compSet).toBeDefined();
    expect(compSet.children?.length).toBe(2);

    // Variants are positioned vertically with proper spacing
    const v1 = compSet.children![0] as ComponentNode;
    const v2 = compSet.children![1] as ComponentNode;
    expect(v2.y).toBeGreaterThan(v1.y + v1.height);
    expect(compSet.width).toBeGreaterThanOrEqual(140);
  });
});
