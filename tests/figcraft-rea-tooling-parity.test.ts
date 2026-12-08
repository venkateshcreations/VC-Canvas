import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { AlignArrangeEngine } from '../src/core/layout/AlignArrangeEngine';
import { RectangleNode, FrameNode } from '../src/core/document/types';

function makeRect(id: string, x: number, y: number, w = 50, h = 40, color = '#3b82f6'): RectangleNode {
  return {
    id,
    name: id,
    type: 'rectangle',
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    cornerRadius: 0,
    fills: [{ id: 'f1', type: 'solid', color, opacity: 1, visible: true }],
    strokes: [],
    effects: [],
  };
}

describe('FigCraft REA Tooling & Object Editing Parity', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('FigCraft REA Test');
  });

  it('aligns, distributes, tidies up, and rounds selected nodes to pixels', () => {
    const store = useDocumentStore.getState();
    store.addNode(makeRect('r1', 10.4, 20.6, 40.2, 30.8));
    store.addNode(makeRect('r2', 110.2, 55.1, 40, 30));
    store.addNode(makeRect('r3', 260.7, 35.9, 40, 30));

    store.setSelectedIds(['r1', 'r2', 'r3']);
    store.roundToPixelsSelected();
    expect(useDocumentStore.getState().findNode('r1')?.x).toBe(10);
    expect(useDocumentStore.getState().findNode('r1')?.y).toBe(21);

    store.alignSelected('top');
    expect(useDocumentStore.getState().findNode('r2')?.y).toBe(21);
    expect(useDocumentStore.getState().findNode('r3')?.y).toBe(21);

    store.distributeSelected('horizontal');
    const r1 = useDocumentStore.getState().findNode('r1')!;
    const r2 = useDocumentStore.getState().findNode('r2')!;
    const r3 = useDocumentStore.getState().findNode('r3')!;
    expect(Math.round((r2.x - (r1.x + r1.width)) - (r3.x - (r2.x + r2.width)))).toBe(0);

    const tidyMap = AlignArrangeEngine.tidyUpNodes([r1, r2, r3], 24);
    expect(tidyMap.get('r2')?.x).toBe(r1.x + r1.width + 24);
  });

  it('swaps frame orientation (portrait <-> landscape) and navigates frames/pages', () => {
    const store = useDocumentStore.getState();
    const f1: FrameNode = {
      id: 'f1',
      name: 'Screen 1',
      type: 'frame',
      x: 0,
      y: 0,
      width: 390,
      height: 844,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      isArtboard: true,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    };
    const f2: FrameNode = { ...f1, id: 'f2', name: 'Screen 2', x: 500, y: 0 };
    store.addNode(f1);
    store.addNode(f2);

    store.setSelectedIds(['f1']);
    store.swapFrameOrientation();
    const updatedF1 = useDocumentStore.getState().findNode('f1')!;
    expect(updatedF1.width).toBe(844);
    expect(updatedF1.height).toBe(390);

    store.navigateFrame('next');
    expect(useDocumentStore.getState().selectedIds).toEqual(['f2']);

    store.navigateFrame('prev');
    expect(useDocumentStore.getState().selectedIds).toEqual(['f1']);
  });

  it('batch replaces selection colors across selected nodes', () => {
    const store = useDocumentStore.getState();
    store.addNode(makeRect('c1', 0, 0, 50, 50, '#ff0000'));
    store.addNode(makeRect('c2', 60, 0, 50, 50, '#FF0000'));
    store.addNode(makeRect('c3', 120, 0, 50, 50, '#00ff00'));

    store.setSelectedIds(['c1', 'c2', 'c3']);
    store.replaceSelectionColor('#ff0000', '#8b5cf6');

    expect(useDocumentStore.getState().findNode('c1')?.fills[0].color).toBe('#8b5cf6');
    expect(useDocumentStore.getState().findNode('c2')?.fills[0].color).toBe('#8b5cf6');
    expect(useDocumentStore.getState().findNode('c3')?.fills[0].color).toBe('#00ff00');
  });
});
