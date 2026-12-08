import { describe, it, expect } from 'vitest';
import { SnappingEngine } from '../src/core/canvas/SnappingEngine';
import { FrameNode, RectangleNode } from '../src/core/document/types';

function makeRect(id: string, x: number, y: number, w = 100, h = 80): RectangleNode {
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
    fills: [],
    strokes: [],
    effects: [],
  };
}

describe('Smart Rulers, Creation Snapping & Resize Snapping', () => {
  it('snaps cursor point to frame children edges and centers before and during shape drawing', () => {
    const childCard = makeRect('card_1', 120, 140, 200, 100);
    const frame: FrameNode = {
      id: 'frame_1',
      name: 'Dashboard',
      type: 'frame',
      x: 100,
      y: 100,
      width: 1440,
      height: 1024,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#ffffff',
      clipContent: true,
      isArtboard: true,
      children: [childCard],
      fills: [],
      strokes: [],
      effects: [],
    };

    // Hovering near childCard's right edge (320) and center Y (190)
    const snapped = SnappingEngine.snapPoint({ x: 322, y: 188 }, [frame], [], 1, 6);
    expect(snapped.x).toBe(320);
    expect(snapped.y).toBe(190);
    expect(snapped.guides.length).toBe(2);
    expect(snapped.guides[0].crossPoint).toEqual({ x: 320, y: 190 });
  });

  it('snaps resizing edges and emits alignment guides', () => {
    const target = makeRect('target', 300, 100, 100, 100);
    const resizingBox = { x: 100, y: 100, width: 197, height: 80 };

    const res = SnappingEngine.snapResize(resizingBox, 'e', [target], ['self'], 1, 6);
    expect(res.box.width).toBe(200); // snapped right edge (297 -> 300)
    expect(res.guides.some((g) => g.type === 'vertical' && g.position === 300)).toBe(true);
  });

  it('emits equal-spacing guides when dragging between two horizontal siblings', () => {
    const left = makeRect('left', 0, 100, 100, 80);
    const right = makeRect('right', 260, 100, 100, 80);
    // Middle box placed at x=140, w=80 -> gapL = 40, gapR = 40
    const res = SnappingEngine.snap({ x: 140, y: 100, width: 80, height: 80 }, [left, right], ['mid'], 1, 6);
    const spacingGuides = res.guides.filter((g) => g.kind === 'spacing');
    expect(spacingGuides.length).toBe(2);
    expect(spacingGuides[0].label).toBe('40');
    expect(spacingGuides[1].label).toBe('40');
  });
});
