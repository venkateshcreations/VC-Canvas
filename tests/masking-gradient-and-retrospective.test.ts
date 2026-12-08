import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { PaintEffectsEngine } from '../src/core/canvas/PaintEffectsEngine';
import { MCPManager, DEFAULT_SERVERS } from '../src/core/mcp/MCPManager';

describe('Layer Masking, Gradients & Retrospective Fixes', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Mask & Gradient Test');
  });

  it('creates a Mask group with bottom-most layer as mask when multiple siblings are masked', () => {
    const store = useDocumentStore.getState();
    store.addNode({
      id: 'mask_circle',
      name: 'Circle Mask',
      type: 'ellipse',
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fills: [{ id: 'f1', type: 'solid', color: '#000000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    });
    store.addNode({
      id: 'content_rect',
      name: 'Content Rect',
      type: 'rectangle',
      x: 40,
      y: 40,
      width: 120,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 0,
      fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    });

    store.setSelectedIds(['mask_circle', 'content_rect']);
    store.maskSelected();

    const updated = useDocumentStore.getState();
    const page = updated.document.pages[0];
    const maskGroup = page.nodes.find((n) => n.name === 'Mask group');
    expect(maskGroup).toBeDefined();
    expect(maskGroup?.type).toBe('group');
    expect(maskGroup?.children?.length).toBe(2);
    expect(maskGroup?.children?.[0].id).toBe('mask_circle');
    expect(maskGroup?.children?.[0].isMask).toBe(true);
    expect(maskGroup?.children?.[0].maskType).toBe('vector');
    expect(maskGroup?.children?.[1].id).toBe('content_rect');
    expect(maskGroup?.children?.[1].isMask).toBeUndefined();
  });

  it('supports switching mask types (vector, alpha, luminance) and non-destructive mask removal', () => {
    const store = useDocumentStore.getState();
    store.addNode({
      id: 'single_shape',
      name: 'Shape',
      type: 'rectangle',
      x: 0,
      y: 0,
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
    });

    store.setSelectedIds(['single_shape']);
    store.maskSelected();
    expect(useDocumentStore.getState().findNode('single_shape')?.isMask).toBe(true);
    expect(useDocumentStore.getState().findNode('single_shape')?.maskType).toBe('vector');

    store.setMaskType('single_shape', 'luminance');
    expect(useDocumentStore.getState().findNode('single_shape')?.maskType).toBe('luminance');

    store.setMaskType('single_shape', 'alpha');
    expect(useDocumentStore.getState().findNode('single_shape')?.maskType).toBe('alpha');

    store.maskSelected();
    expect(useDocumentStore.getState().findNode('single_shape')?.isMask).toBe(false);
  });

  it('sorts unsorted gradient stops cleanly in PaintEffectsEngine.getFillStyle', () => {
    const addedStops: { pos: number; color: string }[] = [];
    const mockCtx = {
      createLinearGradient: () => ({
        addColorStop: (pos: number, color: string) => {
          addedStops.push({ pos, color });
        },
      }),
    } as unknown as CanvasRenderingContext2D;

    PaintEffectsEngine.getFillStyle(
      mockCtx,
      {
        id: 'g1',
        type: 'gradient-linear',
        angle: 90,
        opacity: 0.75,
        visible: true,
        stops: [
          { color: '#ef4444', position: 1 },
          { color: '#3b82f6', position: 0 },
          { color: '#10b981', position: 0.5 },
        ],
      },
      0,
      0,
      200,
      100
    );

    expect(addedStops.map((s) => s.pos)).toEqual([0, 0.5, 1]);
    expect(addedStops.map((s) => s.color)).toEqual(['#3b82f6', '#10b981', '#ef4444']);
  });

  it('toggles panel visibility and preserves default MCP servers', () => {
    const store = useDocumentStore.getState();
    expect(store.showLeftSidebar).toBe(true);
    expect(store.showRightInspector).toBe(true);

    store.togglePanels();
    expect(useDocumentStore.getState().showLeftSidebar).toBe(false);
    expect(useDocumentStore.getState().showRightInspector).toBe(false);

    store.togglePanels();
    expect(useDocumentStore.getState().showLeftSidebar).toBe(true);
    expect(useDocumentStore.getState().showRightInspector).toBe(true);

    const mcp = MCPManager.getInstance();
    const serverIds = mcp.getServers().map((s) => s.config.id);
    for (const def of DEFAULT_SERVERS) {
      expect(serverIds).toContain(def.id);
    }
  });
});
