import { describe, it, expect, beforeEach } from 'vitest';
import { AutoLayoutEngine } from '../src/core/layout/AutoLayoutEngine';
import { FRAME_PRESETS } from '../src/core/layout/framePresets';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { FrameNode, RectangleNode } from '../src/core/document/types';

describe('Phase 5: Auto Layout and Responsive Design', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Phase 5 Test');
  });

  it('calculates horizontal auto-layout with padding and gap', () => {
    const frame: FrameNode = {
      id: 'f1',
      name: 'H-Frame',
      type: 'frame',
      x: 100,
      y: 100,
      width: 400,
      height: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      layoutMode: 'horizontal',
      itemSpacing: 10,
      padding: 20, // 20 all around
      primaryAxisAlign: 'start',
      counterAxisAlign: 'center',
      children: [
        {
          id: 'c1',
          name: 'Box 1',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 50,
          height: 60,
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
          id: 'c2',
          name: 'Box 2',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 80,
          height: 100,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          cornerRadius: 0,
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const result = AutoLayoutEngine.calculateLayout(frame);

    // Box 1 should be at frame.x + pl = 100 + 20 = 120
    expect(result.children[0].x).toBe(120);
    // Box 1 height is 60. Center aligned in frame (height 200, pt=20, pb=20, innerHeight=160):
    // 100 + 20 + (160 - 60)/2 = 170
    expect(result.children[0].y).toBe(170);

    // Box 2 should be at 120 + 50 (width of box 1) + 10 (gap) = 180
    expect(result.children[1].x).toBe(180);
    // Box 2 height is 100. Center aligned: 100 + 20 + (160 - 100)/2 = 150
    expect(result.children[1].y).toBe(150);
  });

  it('calculates vertical auto-layout with alignment and hug sizing', () => {
    const frame: FrameNode = {
      id: 'f2',
      name: 'V-Frame',
      type: 'frame',
      x: 50,
      y: 50,
      width: 300,
      height: 300,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      layoutMode: 'vertical',
      itemSpacing: 15,
      padding: [10, 20, 30, 40], // top, right, bottom, left
      layoutSizingHorizontal: 'hug',
      layoutSizingVertical: 'hug',
      primaryAxisAlign: 'start',
      counterAxisAlign: 'start',
      children: [
        {
          id: 'c1',
          name: 'Item 1',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 100,
          height: 40,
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
          id: 'c2',
          name: 'Item 2',
          type: 'rectangle',
          x: 0,
          y: 0,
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
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const result = AutoLayoutEngine.calculateLayout(frame);

    // Item 1: x = 50 + 40 (pl) = 90, y = 50 + 10 (pt) = 60
    expect(result.children[0].x).toBe(90);
    expect(result.children[0].y).toBe(60);

    // Item 2: x = 90, y = 60 + 40 + 15 = 115
    expect(result.children[1].x).toBe(90);
    expect(result.children[1].y).toBe(115);

    // Hug sizing test:
    // width hugs max child width (120) + pl (40) + pr (20) = 180
    expect(result.width).toBe(180);
    // height hugs total items height (40 + 60) + gap (15) + pt (10) + pb (30) = 155
    expect(result.height).toBe(155);
  });

  it('supports Fill Container sizing in primary and counter axes', () => {
    const frame: FrameNode = {
      id: 'f3',
      name: 'Fill-Frame',
      type: 'frame',
      x: 0,
      y: 0,
      width: 500,
      height: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      layoutMode: 'horizontal',
      itemSpacing: 20,
      padding: 10,
      children: [
        {
          id: 'fixed-box',
          name: 'Fixed Box',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 100,
          height: 50,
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
          id: 'fill-box',
          name: 'Fill Box',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 50,
          height: 50,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          layoutSizingHorizontal: 'fill',
          layoutSizingVertical: 'fill',
          cornerRadius: 0,
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const result = AutoLayoutEngine.calculateLayout(frame);

    // Frame width is 500, pl=10, pr=10 -> inner width = 480
    // Fixed box is 100, gap is 20 -> remaining for fill = 480 - 100 - 20 = 360
    expect(result.children[1].width).toBe(360);

    // Vertical counter axis fill: frame height 200, pt=10, pb=10 -> height = 180
    expect(result.children[1].height).toBe(180);
  });

  it('supports layout wrapping onto multiple rows', () => {
    const frame: FrameNode = {
      id: 'f_wrap',
      name: 'Wrap-Frame',
      type: 'frame',
      x: 0,
      y: 0,
      width: 250,
      height: 400,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      layoutMode: 'horizontal',
      layoutWrap: true,
      itemSpacing: 10,
      padding: 10,
      children: [
        {
          id: 'b1',
          name: 'B1',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 100,
          height: 40,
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
          id: 'b2',
          name: 'B2',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 100,
          height: 40,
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
          id: 'b3',
          name: 'B3',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 100,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          cornerRadius: 0,
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const result = AutoLayoutEngine.calculateLayout(frame);

    // Inner width = 250 - 20 = 230.
    // Row 1: B1 (100) + gap (10) + B2 (100) = 210 <= 230 -> fits in Row 1.
    // Row 2: B3 (100) -> overflows Row 1, wrapped to Row 2!
    expect(result.children[0].y).toBe(10); // Row 1 Y
    expect(result.children[1].y).toBe(10); // Row 1 Y
    expect(result.children[2].y).toBe(10 + 40 + 10); // Row 2 Y (pt + rowHeight + gap = 60)
    expect(result.children[2].x).toBe(10); // Row 2 X starts at pl
  });

  it('calculates nested auto-layouts recursively', () => {
    const innerFrame: FrameNode = {
      id: 'inner',
      name: 'Inner Auto Frame',
      type: 'frame',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#eee',
      clipContent: true,
      layoutMode: 'horizontal',
      layoutSizingHorizontal: 'hug',
      layoutSizingVertical: 'hug',
      itemSpacing: 5,
      padding: 10,
      children: [
        {
          id: 'inner_b1',
          name: 'Child 1',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 40,
          height: 40,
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
          id: 'inner_b2',
          name: 'Child 2',
          type: 'rectangle',
          x: 0,
          y: 0,
          width: 50,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          cornerRadius: 0,
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    const outerFrame: FrameNode = {
      id: 'outer',
      name: 'Outer Frame',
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
      layoutMode: 'vertical',
      itemSpacing: 10,
      padding: 15,
      children: [innerFrame],
      fills: [],
      strokes: [],
      effects: [],
    };

    const result = AutoLayoutEngine.calculateLayout(outerFrame);
    const calculatedInner = result.children[0] as FrameNode;

    // Inner hug width = 10 (pl) + 40 + 5 (gap) + 50 + 10 (pr) = 115
    expect(calculatedInner.width).toBe(115);
    // Inner hug height = 10 (pt) + 40 + 10 (pb) = 60
    expect(calculatedInner.height).toBe(60);

    // Inner position inside outer frame: x = 0 + 15 = 15, y = 0 + 15 = 15
    expect(calculatedInner.x).toBe(15);
    expect(calculatedInner.y).toBe(15);
  });

  it('applies responsive constraints on frame resize', () => {
    const frame: FrameNode = {
      id: 'f_const',
      name: 'Artboard',
      type: 'frame',
      x: 0,
      y: 0,
      width: 400,
      height: 300,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#fff',
      clipContent: true,
      layoutMode: 'none',
      children: [
        {
          id: 'pinned_right',
          name: 'Right Pinned',
          type: 'rectangle',
          x: 350, // 50px from right
          y: 50,
          width: 40,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          constraints: { horizontal: 'right', vertical: 'top' },
          cornerRadius: 0,
          fills: [],
          strokes: [],
          effects: [],
        },
        {
          id: 'scaled_item',
          name: 'Scaled Box',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 100,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          constraints: { horizontal: 'scale', vertical: 'scale' },
          cornerRadius: 0,
          fills: [],
          strokes: [],
          effects: [],
        },
      ],
      fills: [],
      strokes: [],
      effects: [],
    };

    // Resize frame from 400x300 to 500x600 (width +100, height +300)
    const resizedFrame: FrameNode = {
      ...frame,
      width: 500,
      height: 600,
    };

    const result = AutoLayoutEngine.applyConstraints(resizedFrame, 400, 300);

    // Pinned right item: old X = 350 (400 - 50). In new width 500, new X = 500 - 50 = 450
    expect(result.children[0].x).toBe(450);

    // Scaled item: old width was 200 (50% of 400). New width = 50% of 500 = 250
    expect(result.children[1].width).toBe(250);
    // Scaled height: old was 100 (1/3 of 300). New height = 1/3 of 600 = 200
    expect(result.children[1].height).toBe(200);
  });

  it('validates device frame presets and integration with DocumentStore', () => {
    // Test presets existence and categorization
    expect(FRAME_PRESETS.length).toBeGreaterThan(10);
    const desktopPresets = FRAME_PRESETS.filter((p) => p.category === 'Desktop');
    const mobilePresets = FRAME_PRESETS.filter((p) => p.category === 'Mobile');
    expect(desktopPresets.length).toBeGreaterThan(0);
    expect(mobilePresets.length).toBeGreaterThan(0);

    const iphonePreset = FRAME_PRESETS.find((p) => p.id === 'iphone_15_pro');
    expect(iphonePreset).toBeDefined();
    expect(iphonePreset?.width).toBe(393);
    expect(iphonePreset?.height).toBe(852);

    // Test creating frame from preset in DocumentStore
    const store = useDocumentStore.getState();
    store.createFrameFromPreset(iphonePreset!);

    const updatedDoc = useDocumentStore.getState().document;
    const activePage = updatedDoc.pages.find((p) => p.id === updatedDoc.activePageId)!;
    const addedFrame = activePage.nodes.find((n) => n.name === 'iPhone 15 Pro') as FrameNode;

    expect(addedFrame).toBeDefined();
    expect(addedFrame.type).toBe('frame');
    expect(addedFrame.width).toBe(393);
    expect(addedFrame.height).toBe(852);
    expect(addedFrame.isArtboard).toBe(true);
  });
});
