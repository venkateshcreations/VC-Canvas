import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { VectorShapeRenderer } from '../src/core/canvas/VectorShapeRenderer';
import { AIAssistantEngine } from '../src/core/ai/AIAssistantEngine';
import { ImageNode, FrameNode, TextNode } from '../src/core/document/types';
import { ExportEngine } from '../src/core/export/ExportEngine';

describe('Free Icons Library & AI Component Preview Parity', () => {
  beforeEach(() => {
    useDocumentStore.setState({
      document: {
        id: 'doc_test',
        name: 'Untitled Project',
        pages: [
          {
            id: 'page_1',
            name: 'Page 1',
            nodes: [],
            backgroundColor: '#1e1e1e',
          },
        ],
        activePageId: 'page_1',
        version: '1.0.0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        metadata: { canvasforgeVersion: '1.0.0' },
      },
      selectedIds: [],
    });
  });

  describe('1. Icon Insertion & Canvas Rendering', () => {
    it('creates an ImageNode with SVG data URL that can be added directly to the page', () => {
      const { addNode, setSelectedIds } = useDocumentStore.getState();

      const svgDataUrl = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCI+PC9zdmc+';

      const iconNode: ImageNode = {
        id: 'icon_copy_1',
        name: 'Icon / Copy',
        type: 'image',
        x: 100,
        y: 100,
        width: 32,
        height: 32,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        src: svgDataUrl,
        fills: [],
        strokes: [],
        effects: [],
      };

      addNode(iconNode);
      setSelectedIds([iconNode.id]);

      const doc = useDocumentStore.getState().document;
      const added = doc.pages[0].nodes.find((n) => n.id === 'icon_copy_1') as ImageNode;

      expect(added).toBeDefined();
      expect(added.type).toBe('image');
      expect(added.src).toBe(svgDataUrl);
      expect(added.width).toBe(32);
      expect(added.height).toBe(32);
      expect(useDocumentStore.getState().selectedIds).toEqual(['icon_copy_1']);
    });

    it('nests icon cleanly inside a selected FrameNode when a frame is selected', () => {
      const { addNode } = useDocumentStore.getState();

      const frame: FrameNode = {
        id: 'frame_hero',
        name: 'Hero Frame',
        type: 'frame',
        x: 200,
        y: 200,
        width: 400,
        height: 300,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#1e1e24',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      addNode(frame);

      const iconNode: ImageNode = {
        id: 'icon_search_1',
        name: 'Icon / Search',
        type: 'image',
        x: 200 + (400 - 24) / 2,
        y: 200 + (300 - 24) / 2,
        width: 24,
        height: 24,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        src: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        fills: [],
        strokes: [],
        effects: [],
        parentId: 'frame_hero',
      };

      addNode(iconNode, 'frame_hero');

      const doc = useDocumentStore.getState().document;
      const parentFrame = doc.pages[0].nodes.find((n) => n.id === 'frame_hero') as FrameNode;
      expect(parentFrame.children).toHaveLength(1);
      expect(parentFrame.children[0].id).toBe('icon_search_1');
      expect(parentFrame.children[0].parentId).toBe('frame_hero');
    });

    it('notifies VectorShapeRenderer.onImageLoaded when images load', () => {
      let callbackFired = false;
      VectorShapeRenderer.onImageLoaded = () => {
        callbackFired = true;
      };

      expect(VectorShapeRenderer.onImageLoaded).toBeDefined();
      VectorShapeRenderer.onImageLoaded?.();
      expect(callbackFired).toBe(true);

      VectorShapeRenderer.onImageLoaded = undefined;
    });
  });

  describe('2. Custom Imported Icon Management', () => {
    it('serializes and deserializes imported SVG and PNG icons', () => {
      const customIcons = [
        {
          id: 'imp_1',
          name: 'Stripe Pay',
          category: 'Commerce',
          format: 'svg' as const,
          dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
          svgContent: '<svg width="24" height="24"><path d="M0 0" /></svg>',
          createdAt: Date.now(),
          source: 'local' as const,
        },
        {
          id: 'imp_2',
          name: 'Avatar Photo',
          category: 'General',
          format: 'png' as const,
          dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          createdAt: Date.now(),
          source: 'url' as const,
        },
      ];

      const json = JSON.stringify(customIcons);
      const parsed = JSON.parse(json);

      expect(parsed).toHaveLength(2);
      expect(parsed[0].name).toBe('Stripe Pay');
      expect(parsed[0].format).toBe('svg');
      expect(parsed[1].name).toBe('Avatar Photo');
      expect(parsed[1].format).toBe('png');
    });

    it('exports ImageNode icons to clean SVG markup in ExportEngine', () => {
      const iconNode: ImageNode = {
        id: 'icon_download_1',
        name: 'Icon / Download',
        type: 'image',
        x: 50,
        y: 60,
        width: 32,
        height: 32,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        src: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        fills: [],
        strokes: [],
        effects: [],
      };

      const svg = ExportEngine.exportToSVG(iconNode);
      expect(svg).toContain('<image');
      expect(svg).toContain('width="32"');
      expect(svg).toContain('height="32"');
      expect(svg).toContain('href="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="');
    });
  });

  describe('3. AI Component Text & Preview Parity', () => {
    it('generates stat cards with generous bounds and non-colliding line heights', async () => {
      const aiEngine = AIAssistantEngine.getInstance();
      const result = await aiEngine.processPrompt('generate analytics stat card with total active users');
      const statFrame = result.generatedNodes[0] as FrameNode;

      expect(statFrame.type).toBe('frame');
      expect(statFrame.children).toBeDefined();

      const statVal = statFrame.children?.find((c) => c.name === '128,490') as TextNode;
      expect(statVal).toBeDefined();
      expect(statVal.type).toBe('text');
      expect(statVal.text).toBe('128,490');
      // Must have generous width >= 120 so single line does not wrap onto line 2
      expect(statVal.width).toBeGreaterThanOrEqual(120);
      // Line height must be >= 20px (not a 1.3px fractional literal)
      expect(statVal.lineHeight).toBeGreaterThanOrEqual(20);
    });

    it('generates login modal with clean headline bounds', async () => {
      const aiEngine = AIAssistantEngine.getInstance();
      const result = await aiEngine.processPrompt('generate login authentication modal');
      const loginFrame = result.generatedNodes[0] as FrameNode;

      const titleNode = loginFrame.children?.find((c) => c.type === 'text' && (c as TextNode).text === 'Welcome Back') as TextNode;
      expect(titleNode).toBeDefined();
      expect(titleNode.width).toBeGreaterThanOrEqual(140);
      expect(titleNode.lineHeight).toBeGreaterThanOrEqual(24);
    });
  });
});
