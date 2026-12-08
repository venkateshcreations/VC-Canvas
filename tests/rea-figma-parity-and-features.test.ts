import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { ComponentEngine } from '../src/core/components/ComponentEngine';
import { AutoLayoutEngine } from '../src/core/layout/AutoLayoutEngine';
import { UIKitsLibrary } from '../src/core/uikits/UIKitsLibrary';
import { TextNode, FrameNode, RectangleNode, ComponentNode } from '../src/core/document/types';

describe('REA & Figma Parity Features: Auto Layout, Component Fills, and UI Kits', () => {
  beforeEach(() => {
    useDocumentStore.setState((state) => ({
      ...state,
      document: {
        id: 'doc_test',
        name: 'Test Project',
        version: '1.0.0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        canvasColor: '#1e1e1e',
        activePageId: 'page_1',
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            nodes: [],
            backgroundColor: '#1e1e1e',
          },
        ],
        metadata: {
          canvasforgeVersion: '1.0.0',
        },
      },
      selectedIds: [],
    }));
  });

  it('creating a component from a text layer does NOT add an unwanted background color or fills', () => {
    const textNode: TextNode = {
      id: 'text_hero',
      name: 'Hero Title Copy',
      type: 'text',
      x: 100,
      y: 100,
      width: 181,
      height: 60,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: 'Preview',
      fontSize: 52,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 700,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight: 60,
      fills: [{ id: 'f_white', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const comp = ComponentEngine.createMasterComponent(textNode);

    // The component container itself MUST be transparent and have no fills
    expect(comp.type).toBe('component');
    expect(comp.fills).toEqual([]);
    expect(comp.backgroundColor).toBe('transparent');

    // The inner text node preserves its original text color
    expect(comp.children).toHaveLength(1);
    const innerText = comp.children[0] as TextNode;
    expect(innerText.text).toBe('Preview');
    expect(innerText.fills).toEqual([
      { id: 'f_white', type: 'solid', color: '#ffffff', opacity: 1, visible: true },
    ]);
  });

  it('addAutoLayoutToSelection wraps selected items in a transparent frame with auto layout and no unwanted background', () => {
    const store = useDocumentStore.getState();

    const rect1: RectangleNode = {
      id: 'r1',
      name: 'Rect 1',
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
      fills: [{ id: 'f1', type: 'solid', color: '#0d99ff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    const rect2: RectangleNode = {
      id: 'r2',
      name: 'Rect 2',
      type: 'rectangle',
      x: 50,
      y: 110,
      width: 100,
      height: 40,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [{ id: 'f2', type: 'solid', color: '#10b981', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    store.addNode(rect1);
    store.addNode(rect2);
    useDocumentStore.setState({ selectedIds: ['r1', 'r2'] });

    useDocumentStore.getState().addAutoLayoutToSelection();

    const updatedDoc = useDocumentStore.getState().document;
    const page = updatedDoc.pages[0];
    expect(page.nodes).toHaveLength(1);

    const autoFrame = page.nodes[0] as FrameNode;
    expect(autoFrame.type).toBe('frame');
    expect(autoFrame.layoutMode).toBe('vertical');
    expect(autoFrame.fills).toEqual([]);
    expect(autoFrame.backgroundColor).toBe('transparent');
    expect(autoFrame.children).toHaveLength(2);
    expect(autoFrame.itemSpacing).toBe(8);
  });

  it('provides rich UI Kits (iOS, Android Material 3, Simple Design System, Web SaaS) with ready-to-insert components', () => {
    const allKits = UIKitsLibrary.getAllKits();
    expect(allKits.length).toBeGreaterThanOrEqual(4);

    const ios = UIKitsLibrary.getIOSKit();
    expect(ios.components.length).toBeGreaterThan(0);
    const iosNode = ios.components[0].createNode(0, 0);
    expect(iosNode.visible).toBe(true);
    expect(iosNode.width).toBeGreaterThan(0);

    const m3 = UIKitsLibrary.getMaterial3Kit();
    expect(m3.components.length).toBeGreaterThan(0);
    const m3Node = m3.components[0].createNode(0, 0);
    expect(m3Node.visible).toBe(true);

    const sds = UIKitsLibrary.getSimpleDesignSystemKit();
    expect(sds.components.length).toBeGreaterThan(0);
    const sdsNode = sds.components[0].createNode(0, 0);
    expect(sdsNode.visible).toBe(true);

    const web = UIKitsLibrary.getWebSaaSKit();
    expect(web.components.length).toBeGreaterThan(0);
    const webNode = web.components[0].createNode(0, 0);
    expect(webNode.visible).toBe(true);
  });
});
