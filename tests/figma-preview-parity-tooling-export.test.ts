import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import {
  PolygonNode,
  StarNode,
  ArrowNode,
  PathNode,
  FrameNode,
  TextNode,
} from '../src/core/document/types';
import {
  getPolygonPoints,
  getStarPoints,
} from '../src/components/prototype/PrototypeNodeRenderer';
import { ExportEngine } from '../src/core/export/ExportEngine';
import { AIAssistantEngine } from '../src/core/ai/AIAssistantEngine';

describe('Preview Rendering Parity & Shape Mathematics', () => {
  it('computes exact polygon points for triangle and regular polygons', () => {
    // 3 sides triangle
    const trianglePts = getPolygonPoints(100, 100, 3);
    const pts = trianglePts.split(' ');
    expect(pts.length).toBe(3);
    // top vertex should be at center x (50) and top y (0)
    expect(pts[0]).toBe('50.00,0.00');

    // 6 sides hexagon
    const hexPts = getPolygonPoints(120, 120, 6);
    expect(hexPts.split(' ').length).toBe(6);
  });

  it('computes exact star points with configurable inner radius ratio', () => {
    const starPts = getStarPoints(100, 100, 5, 0.38);
    // 5-point star has 10 vertices (5 outer, 5 inner)
    const pts = starPts.split(' ');
    expect(pts.length).toBe(10);
    // Top vertex is at (50, 0)
    expect(pts[0]).toBe('50.00,0.00');
  });
});

describe('Export Fidelity & Multi-selection Support', () => {
  it('exports polygons, stars, arrows and paths into SVG without dropping them', () => {
    const frame: FrameNode = {
      id: 'frame_test',
      name: 'Design Frame',
      type: 'frame',
      x: 0,
      y: 0,
      width: 400,
      height: 400,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#1e293b',
      clipContent: true,
      cornerRadius: 16,
      fills: [{ id: 'f1', type: 'solid', color: '#1e293b', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
      children: [
        {
          id: 'poly_1',
          name: 'Purple Triangle',
          type: 'polygon',
          sides: 3,
          x: 50,
          y: 50,
          width: 80,
          height: 80,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f2', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        } as PolygonNode,
        {
          id: 'star_1',
          name: 'Gold Star',
          type: 'star',
          points: 5,
          innerRadiusRatio: 0.38,
          x: 150,
          y: 50,
          width: 60,
          height: 60,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: 'f3', type: 'solid', color: '#fbbf24', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        } as StarNode,
        {
          id: 'arrow_1',
          name: 'Pointer Arrow',
          type: 'arrow',
          x: 250,
          y: 50,
          width: 60,
          height: 30,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [],
          strokes: [{ id: 's1', color: '#0d99ff', width: 2, align: 'inside', style: 'solid', opacity: 1, visible: true }],
          effects: [],
        } as ArrowNode,
        {
          id: 'path_1',
          name: 'Pencil Doodle',
          type: 'path',
          pathData: 'M 10 10 Q 50 100 90 20',
          x: 50,
          y: 200,
          width: 100,
          height: 100,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [],
          strokes: [{ id: 's2', color: '#38bdf8', width: 3, align: 'inside', style: 'solid', opacity: 1, visible: true }],
          effects: [],
        } as PathNode,
      ],
    };

    const svg = ExportEngine.exportToSVG(frame);
    expect(svg).toContain('<polygon points=');
    expect(svg).toContain('#8b5cf6'); // purple polygon fill preserved
    expect(svg).toContain('#fbbf24'); // gold star fill preserved
    expect(svg).toContain('<path d="M 10 10 Q 50 100 90 20"');
    expect(svg).toContain('#38bdf8'); // pencil stroke preserved
    expect(svg).toContain('<line x1="250"'); // arrow shaft preserved
  });
});

describe('AI Design Assistant Expanded Capabilities', () => {
  const ai = AIAssistantEngine.getInstance();

  it('generates an E-Commerce Product Card component', async () => {
    const res = await ai.processPrompt('generate wireless headphones ecommerce product card');
    expect(res.generatedNodes.length).toBe(1);
    const node = res.generatedNodes[0];
    expect(node.name).toContain('Product Card');
    expect(node.children?.some((c) => c.name.includes('Add to Cart'))).toBe(true);
    expect(node.children?.some((c) => (c as any).text?.includes('Wireless Headphones') || c.name.includes('Wireless'))).toBe(true);
  });

  it('generates a Landing Page Hero Section', async () => {
    const res = await ai.processPrompt('generate high-impact landing page hero section with CTA');
    expect(res.generatedNodes.length).toBe(1);
    const node = res.generatedNodes[0];
    expect(node.name).toContain('Hero Section');
    expect(node.children?.some((c) => c.name.includes('Get Started Free'))).toBe(true);
  });

  it('generates a Creator User Profile Card', async () => {
    const res = await ai.processPrompt('generate creator user profile card with avatar and stats');
    expect(res.generatedNodes.length).toBe(1);
    const node = res.generatedNodes[0];
    expect(node.name).toContain('Profile Card');
    expect(node.children?.some((c) => c.name === 'Avatar')).toBe(true);
    expect(node.children?.some((c) => c.name.includes('Follow'))).toBe(true);
  });
});

describe('Icons Library & Document Store Actions', () => {
  beforeEach(() => {
    useDocumentStore.getState().newProject('Icons Test');
  });

  it('toggles free icons library state in document store', () => {
    const store = useDocumentStore.getState();
    expect(store.isIconsLibraryOpen).toBe(false);
    store.openIconsLibrary();
    expect(useDocumentStore.getState().isIconsLibraryOpen).toBe(true);
    store.closeIconsLibrary();
    expect(useDocumentStore.getState().isIconsLibraryOpen).toBe(false);
  });
});
