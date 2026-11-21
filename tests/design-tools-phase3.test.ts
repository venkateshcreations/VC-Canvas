import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { VectorShapeRenderer } from '../src/core/canvas/VectorShapeRenderer';
import {
  PolygonNode,
  StarNode,
  ArrowNode,
  PathNode,
  TextNode,
  ImageNode,
  VectorPoint,
} from '../src/core/document/types';

describe('Phase 3 — Design Tools Verification', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Design Tools Test');
  });

  describe('1. Polygon & Star Mathematical Generators', () => {
    it('creates and updates PolygonNode with configurable sides', () => {
      const store = useDocumentStore.getState();
      const triangle: PolygonNode = {
        id: 'poly_triangle',
        name: 'Triangle',
        type: 'polygon',
        x: 100,
        y: 100,
        width: 120,
        height: 120,
        sides: 3,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: 'f1', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      store.addNode(triangle);
      let state = useDocumentStore.getState();
      let node = state.document.pages[0].nodes.find((n) => n.id === 'poly_triangle') as PolygonNode;
      expect(node).toBeDefined();
      expect(node.sides).toBe(3);

      // Change to hexagon (6 sides)
      store.updateNode('poly_triangle', { sides: 6 });
      state = useDocumentStore.getState();
      node = state.document.pages[0].nodes.find((n) => n.id === 'poly_triangle') as PolygonNode;
      expect(node.sides).toBe(6);
    });

    it('creates and updates StarNode with points and inner radius ratio', () => {
      const store = useDocumentStore.getState();
      const star: StarNode = {
        id: 'star_5',
        name: '5-Point Star',
        type: 'star',
        x: 200,
        y: 200,
        width: 140,
        height: 140,
        points: 5,
        innerRadiusRatio: 0.38,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: 'f1', type: 'solid', color: '#f59e0b', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      store.addNode(star);
      let state = useDocumentStore.getState();
      let node = state.document.pages[0].nodes.find((n) => n.id === 'star_5') as StarNode;
      expect(node.points).toBe(5);
      expect(node.innerRadiusRatio).toBe(0.38);

      // Change to 8-point star with 0.5 ratio
      store.updateNode('star_5', { points: 8, innerRadiusRatio: 0.5 });
      state = useDocumentStore.getState();
      node = state.document.pages[0].nodes.find((n) => n.id === 'star_5') as StarNode;
      expect(node.points).toBe(8);
      expect(node.innerRadiusRatio).toBe(0.5);
    });
  });

  describe('2. Arrow & Line Tools', () => {
    it('creates ArrowNode with custom stroke and arrowhead size', () => {
      const store = useDocumentStore.getState();
      const arrow: ArrowNode = {
        id: 'arrow_1',
        name: 'Directional Arrow',
        type: 'arrow',
        x: 50,
        y: 50,
        width: 150,
        height: 100,
        arrowSize: 16,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [{ id: 's1', color: '#0d99ff', width: 3, align: 'center', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };

      store.addNode(arrow);
      const state = useDocumentStore.getState();
      const node = state.document.pages[0].nodes.find((n) => n.id === 'arrow_1') as ArrowNode;
      expect(node).toBeDefined();
      expect(node.arrowSize).toBe(16);
      expect(node.strokes[0].width).toBe(3);
    });
  });

  describe('3. Vector Path & Bezier Algorithms', () => {
    it('converts anchor points with bezier handles to SVG path d-string', () => {
      const points: VectorPoint[] = [
        { x: 10, y: 10, handleOut: { x: 30, y: 10 } },
        { x: 50, y: 50, handleIn: { x: 30, y: 50 } },
        { x: 90, y: 10 },
      ];

      const svgPath = VectorShapeRenderer.pointsToSvgPath(points, true);
      expect(svgPath).toContain('M 10 10');
      expect(svgPath).toContain('C 30 10, 30 50, 50 50');
      expect(svgPath).toContain('L 90 10');
      expect(svgPath).toContain('Z'); // Closed path
    });

    it('smooths freehand pencil points into continuous quadratic bezier curves', () => {
      const freehand = [
        { x: 0, y: 0 },
        { x: 20, y: 40 },
        { x: 50, y: 30 },
        { x: 80, y: 90 },
      ];

      const smoothed = VectorShapeRenderer.smoothPointsToSvgPath(freehand);
      expect(smoothed.startsWith('M 0 0')).toBe(true);
      expect(smoothed).toContain('Q'); // Quadratic curves
      expect(smoothed).toContain('80 90');
    });

    it('stores PathNode and allows editing pathData and anchor points', () => {
      const store = useDocumentStore.getState();
      const pathNode: PathNode = {
        id: 'vector_path_1',
        name: 'Custom Vector',
        type: 'path',
        x: 10,
        y: 10,
        width: 100,
        height: 80,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        pathData: 'M 10 10 C 30 10, 30 50, 50 50 L 90 10 Z',
        isClosed: true,
        fills: [{ id: 'f1', type: 'solid', color: '#10b981', opacity: 1, visible: true }],
        strokes: [{ id: 's1', color: '#059669', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };

      store.addNode(pathNode);
      const state = useDocumentStore.getState();
      const added = state.document.pages[0].nodes.find((n) => n.id === 'vector_path_1') as PathNode;
      expect(added.pathData).toBe('M 10 10 C 30 10, 30 50, 50 50 L 90 10 Z');
      expect(added.isClosed).toBe(true);
    });
  });

  describe('4. Text Tool & Typography Features', () => {
    it('creates and edits TextNode with typography settings', () => {
      const store = useDocumentStore.getState();
      const textNode: TextNode = {
        id: 'text_headline',
        name: 'Section Title',
        type: 'text',
        x: 40,
        y: 40,
        width: 300,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'The Future of Interface Design',
        fontSize: 32,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 700,
        textAlign: 'left',
        letterSpacing: -0.5,
        lineHeight: 40,
        fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      store.addNode(textNode);
      let state = useDocumentStore.getState();
      let node = state.document.pages[0].nodes.find((n) => n.id === 'text_headline') as TextNode;
      expect(node.text).toBe('The Future of Interface Design');
      expect(node.fontSize).toBe(32);

      // Update text alignment and size
      store.updateNode('text_headline', { textAlign: 'center', fontSize: 36, text: 'Updated Headline' });
      state = useDocumentStore.getState();
      node = state.document.pages[0].nodes.find((n) => n.id === 'text_headline') as TextNode;
      expect(node.textAlign).toBe('center');
      expect(node.fontSize).toBe(36);
      expect(node.text).toBe('Updated Headline');
    });
  });

  describe('5. Image Import & Cropping', () => {
    it('creates ImageNode with src and crop parameters', () => {
      const store = useDocumentStore.getState();
      const fakeDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

      const imgNode: ImageNode = {
        id: 'img_test_1',
        name: 'Sample Image',
        type: 'image',
        src: fakeDataUrl,
        naturalWidth: 800,
        naturalHeight: 600,
        x: 100,
        y: 100,
        width: 400,
        height: 300,
        crop: {
          x: 50,
          y: 50,
          width: 700,
          height: 500,
        },
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(imgNode);
      const state = useDocumentStore.getState();
      const node = state.document.pages[0].nodes.find((n) => n.id === 'img_test_1') as ImageNode;
      expect(node).toBeDefined();
      expect(node.src).toBe(fakeDataUrl);
      expect(node.crop?.width).toBe(700);
      expect(node.naturalWidth).toBe(800);
    });
  });

  describe('6. Undo/Redo with Design Tool Elements', () => {
    it('reverts design tool creations cleanly with undo', () => {
      const store = useDocumentStore.getState();
      const countBefore = store.document.pages[0].nodes.length;

      const star: StarNode = {
        id: 'star_undo_test',
        name: 'Undo Star',
        type: 'star',
        x: 150,
        y: 150,
        width: 80,
        height: 80,
        points: 6,
        innerRadiusRatio: 0.4,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [],
        strokes: [],
        effects: [],
      };

      store.addNode(star);
      expect(useDocumentStore.getState().document.pages[0].nodes.length).toBe(countBefore + 1);

      store.undo();
      expect(useDocumentStore.getState().document.pages[0].nodes.length).toBe(countBefore);

      store.redo();
      expect(useDocumentStore.getState().document.pages[0].nodes.length).toBe(countBefore + 1);
    });
  });
});
