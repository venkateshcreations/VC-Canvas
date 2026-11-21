import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { PaintEffectsEngine } from '../src/core/canvas/PaintEffectsEngine';
import {
  RectangleNode,
  TextNode,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
} from '../src/core/document/types';

describe('Phase 4 — Design Properties Verification', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Design Properties Test');
  });

  describe('1. Fills & Gradients Engine', () => {
    // Mock canvas context for gradient testing
    const mockCtx = {
      createLinearGradient: (x1: number, y1: number, x2: number, y2: number) => {
        const stops: { pos: number; color: string }[] = [];
        return {
          type: 'linear',
          coords: [x1, y1, x2, y2],
          stops,
          addColorStop: (pos: number, color: string) => stops.push({ pos, color }),
        };
      },
      createRadialGradient: (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
        const stops: { pos: number; color: string }[] = [];
        return {
          type: 'radial',
          coords: [x0, y0, r0, x1, y1, r1],
          stops,
          addColorStop: (pos: number, color: string) => stops.push({ pos, color }),
        };
      },
    } as unknown as CanvasRenderingContext2D;

    it('returns solid color for solid fill style', () => {
      const solidFill: PaintStyle = {
        id: 'f1',
        type: 'solid',
        color: '#ff5500',
        opacity: 1,
        visible: true,
      };

      const result = PaintEffectsEngine.getFillStyle(mockCtx, solidFill, 0, 0, 100, 100);
      expect(result).toBe('#ff5500');
    });

    it('creates linear gradient with calculated angle and color stops', () => {
      const linearFill: PaintStyle = {
        id: 'f_grad',
        type: 'gradient-linear',
        angle: 90,
        stops: [
          { color: '#ff0000', position: 0 },
          { color: '#0000ff', position: 1 },
        ],
        opacity: 1,
        visible: true,
      };

      const grad = PaintEffectsEngine.getFillStyle(mockCtx, linearFill, 100, 100, 200, 100) as any;
      expect(grad.type).toBe('linear');
      expect(grad.stops.length).toBe(2);
      expect(grad.stops[0]).toEqual({ pos: 0, color: '#ff0000' });
      expect(grad.stops[1]).toEqual({ pos: 1, color: '#0000ff' });
    });

    it('creates radial gradient with centered coordinates', () => {
      const radialFill: PaintStyle = {
        id: 'f_rad',
        type: 'gradient-radial',
        stops: [
          { color: '#ffffff', position: 0 },
          { color: '#000000', position: 1 },
        ],
        opacity: 1,
        visible: true,
      };

      const grad = PaintEffectsEngine.getFillStyle(mockCtx, radialFill, 50, 50, 100, 100) as any;
      expect(grad.type).toBe('radial');
      expect(grad.coords[0]).toBe(100); // cx = 50 + 50
      expect(grad.coords[1]).toBe(100); // cy = 50 + 50
      expect(grad.coords[5]).toBe(50); // radius = 100 / 2
    });
  });

  describe('2. Strokes & Line Dash Styles', () => {
    it('applies solid, dashed, and dotted line styles', () => {
      let dashPattern: number[] = [];
      const mockCtx = {
        strokeStyle: '',
        lineWidth: 1,
        setLineDash: (pattern: number[]) => {
          dashPattern = pattern;
        },
      } as unknown as CanvasRenderingContext2D;

      // Solid
      PaintEffectsEngine.applyStroke(mockCtx, {
        id: 's1',
        color: '#ff0000',
        width: 2,
        align: 'center',
        style: 'solid',
        opacity: 1,
        visible: true,
      });
      expect(dashPattern).toEqual([]);

      // Dashed
      PaintEffectsEngine.applyStroke(mockCtx, {
        id: 's2',
        color: '#ff0000',
        width: 4,
        align: 'center',
        style: 'dashed',
        opacity: 1,
        visible: true,
      });
      expect(dashPattern.length).toBe(2);
      expect(dashPattern[0]).toBe(12); // width * 3

      // Dotted
      PaintEffectsEngine.applyStroke(mockCtx, {
        id: 's3',
        color: '#ff0000',
        width: 3,
        align: 'center',
        style: 'dotted',
        opacity: 1,
        visible: true,
      });
      expect(dashPattern[0]).toBe(3); // dot = width
    });
  });

  describe('3. Corner Radius Variations', () => {
    it('supports unified and individual 4-corner radii on RectangleNode', () => {
      const store = useDocumentStore.getState();
      const rect: RectangleNode = {
        id: 'rect_radii_test',
        name: 'Radius Test Card',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 200,
        height: 120,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 16, // Unified
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(rect);
      let state = useDocumentStore.getState();
      let node = state.document.pages[0].nodes.find((n) => n.id === 'rect_radii_test') as RectangleNode;
      expect(node.cornerRadius).toBe(16);

      // Change to 4 individual corners [TL, TR, BR, BL]
      store.updateNode('rect_radii_test', { cornerRadius: [24, 0, 24, 0] });
      state = useDocumentStore.getState();
      node = state.document.pages[0].nodes.find((n) => n.id === 'rect_radii_test') as RectangleNode;
      expect(Array.isArray(node.cornerRadius)).toBe(true);
      expect(node.cornerRadius).toEqual([24, 0, 24, 0]);
    });
  });

  describe('4. Effects & Shadows Engine', () => {
    it('sets context drop shadow parameters correctly', () => {
      const mockCtx = {
        shadowColor: '',
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        shadowBlur: 0,
        filter: '',
        setLineDash: () => {},
      } as unknown as CanvasRenderingContext2D;

      const effects: EffectStyle[] = [
        {
          id: 'eff_1',
          type: 'drop-shadow',
          color: 'rgba(0, 0, 0, 0.5)',
          x: 2,
          y: 8,
          blur: 16,
          visible: true,
        },
      ];

      PaintEffectsEngine.applyEffects(mockCtx, effects);
      expect(mockCtx.shadowColor).toBe('rgba(0, 0, 0, 0.5)');
      expect(mockCtx.shadowOffsetX).toBe(2);
      expect(mockCtx.shadowOffsetY).toBe(8);
      expect(mockCtx.shadowBlur).toBe(16);

      PaintEffectsEngine.resetEffects(mockCtx);
      expect(mockCtx.shadowColor).toBe('transparent');
    });

    it('sets context filter for layer blur', () => {
      const mockCtx = {
        shadowColor: '',
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        shadowBlur: 0,
        filter: '',
        setLineDash: () => {},
      } as unknown as CanvasRenderingContext2D;

      const effects: EffectStyle[] = [
        {
          id: 'eff_blur',
          type: 'layer-blur',
          blur: 10,
          visible: true,
        },
      ];

      PaintEffectsEngine.applyEffects(mockCtx, effects);
      expect(mockCtx.filter).toBe('blur(10px)');

      PaintEffectsEngine.resetEffects(mockCtx);
      expect(mockCtx.filter).toBe('none');
    });
  });

  describe('5. Blend Modes Mapping', () => {
    it('correctly maps all standard Figma blend modes to Canvas2D operations', () => {
      expect(PaintEffectsEngine.mapBlendMode('normal')).toBe('source-over');
      expect(PaintEffectsEngine.mapBlendMode('multiply')).toBe('multiply');
      expect(PaintEffectsEngine.mapBlendMode('screen')).toBe('screen');
      expect(PaintEffectsEngine.mapBlendMode('overlay')).toBe('overlay');
      expect(PaintEffectsEngine.mapBlendMode('darken')).toBe('darken');
      expect(PaintEffectsEngine.mapBlendMode('lighten')).toBe('lighten');
      expect(PaintEffectsEngine.mapBlendMode('color-dodge')).toBe('color-dodge');
      expect(PaintEffectsEngine.mapBlendMode('difference')).toBe('difference');
    });
  });

  describe('6. Typography & Text Formatting', () => {
    it('stores and renders typography properties with line height and text decorations', () => {
      const store = useDocumentStore.getState();
      const textNode: TextNode = {
        id: 'text_props_test',
        name: 'Header Copy',
        type: 'text',
        x: 50,
        y: 50,
        width: 300,
        height: 60,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Multi-line\nText Block',
        fontSize: 24,
        fontFamily: 'Roboto, sans-serif',
        fontWeight: 600,
        textAlign: 'center',
        letterSpacing: 1.5,
        lineHeight: 32,
        textDecoration: 'underline',
        fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      store.addNode(textNode);
      const state = useDocumentStore.getState();
      const node = state.document.pages[0].nodes.find((n) => n.id === 'text_props_test') as TextNode;

      expect(node).toBeDefined();
      expect(node.letterSpacing).toBe(1.5);
      expect(node.lineHeight).toBe(32);
      expect(node.textDecoration).toBe('underline');
      expect(node.fontFamily).toBe('Roboto, sans-serif');
      expect(node.fontWeight).toBe(600);
    });
  });

  describe('7. Properties Store & Undo/Redo Integration', () => {
    it('undo reverts fill, stroke, and effect updates', () => {
      const store = useDocumentStore.getState();

      const rect: RectangleNode = {
        id: 'prop_undo_rect',
        name: 'Prop Test',
        type: 'rectangle',
        x: 80,
        y: 80,
        width: 100,
        height: 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        fills: [{ id: 'f1', type: 'solid', color: '#ff0000', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      store.addNode(rect);

      // Add a drop shadow effect
      store.updateNode('prop_undo_rect', {
        effects: [
          {
            id: 'eff_shadow',
            type: 'drop-shadow',
            color: 'rgba(0,0,0,0.6)',
            x: 0,
            y: 8,
            blur: 24,
            visible: true,
          },
        ],
      });

      let state = useDocumentStore.getState();
      let node = state.document.pages[0].nodes.find((n) => n.id === 'prop_undo_rect')!;
      expect(node.effects.length).toBe(1);

      // Undo should revert effects to empty array
      store.undo();
      state = useDocumentStore.getState();
      node = state.document.pages[0].nodes.find((n) => n.id === 'prop_undo_rect')!;
      expect(node.effects.length).toBe(0);

      // Redo should restore shadow effect
      store.redo();
      state = useDocumentStore.getState();
      node = state.document.pages[0].nodes.find((n) => n.id === 'prop_undo_rect')!;
      expect(node.effects.length).toBe(1);
    });
  });
});
