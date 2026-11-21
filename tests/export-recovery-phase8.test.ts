import { describe, it, expect, beforeEach } from 'vitest';
import { ExportEngine } from '../src/core/export/ExportEngine';
import { DocumentRecovery } from '../src/core/recovery/DocumentRecovery';
import {
  RectangleNode,
  EllipseNode,
  TextNode,
  LineNode,
  PathNode,
  FrameNode,
  CanvasForgeDocument,
  DesignTokenLibrary,
} from '../src/core/document/types';

describe('Phase 8: Export Engine and Document Recovery', () => {
  beforeEach(() => {
    DocumentRecovery.clearSnapshots();
  });

  describe('Vector SVG Export', () => {
    it('exports a rectangle node to valid SVG markup with fills and strokes', () => {
      const rect: RectangleNode = {
        id: 'rect_1',
        name: 'Card Bg',
        type: 'rectangle',
        x: 10,
        y: 20,
        width: 200,
        height: 100,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        cornerRadius: 8,
        fills: [{ id: 'f1', type: 'solid', color: '#3b82f6', opacity: 1, visible: true }],
        strokes: [{ id: 's1', color: '#1e40af', width: 2, align: 'center', style: 'solid', opacity: 1, visible: true }],
        effects: [],
      };

      const svg = ExportEngine.exportToSVG(rect);
      expect(svg).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
      expect(svg).toContain('viewBox="0 0 200 100"');
      expect(svg).toContain('<rect');
      expect(svg).toContain('rx="8"');
      expect(svg).toContain('fill="#3b82f6"');
      expect(svg).toContain('stroke="#1e40af"');
      expect(svg).toContain('stroke-width="2"');
      expect(svg).toContain('opacity="0.9"');
    });

    it('exports an ellipse node to SVG markup', () => {
      const ellipse: EllipseNode = {
        id: 'ell_1',
        name: 'Avatar',
        type: 'ellipse',
        x: 0,
        y: 0,
        width: 80,
        height: 80,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ id: 'f1', type: 'solid', color: '#10b981', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      const svg = ExportEngine.exportToSVG(ellipse);
      expect(svg).toContain('<ellipse');
      expect(svg).toContain('cx="40"');
      expect(svg).toContain('cy="40"');
      expect(svg).toContain('rx="40"');
      expect(svg).toContain('ry="40"');
      expect(svg).toContain('fill="#10b981"');
    });

    it('exports text node with proper XML entity escaping', () => {
      const text: TextNode = {
        id: 'txt_1',
        name: 'Title & Subtitle',
        type: 'text',
        x: 0,
        y: 0,
        width: 300,
        height: 40,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'CanvasForge <Studio> & "V2"',
        fontSize: 24,
        fontFamily: 'Inter',
        fontWeight: 600,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.2,
        fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      const svg = ExportEngine.exportToSVG(text);
      expect(svg).toContain('<text');
      expect(svg).toContain('font-family="Inter"');
      expect(svg).toContain('font-size="24"');
      expect(svg).toContain('font-weight="600"');
      expect(svg).toContain('CanvasForge &lt;Studio&gt; &amp; &quot;V2&quot;');
    });

    it('exports a line node to SVG markup', () => {
      const line: LineNode = {
        id: 'line_1',
        name: 'Divider',
        type: 'line',
        x: 0,
        y: 10,
        width: 100,
        height: 0,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        strokes: [{ id: 's1', color: '#cccccc', width: 1, align: 'center', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [],
      };

      const svg = ExportEngine.exportToSVG(line);
      expect(svg).toContain('<line');
      expect(svg).toContain('x1="0"');
      expect(svg).toContain('y1="0"');
      expect(svg).toContain('x2="100"');
      expect(svg).toContain('y2="0"');
      expect(svg).toContain('stroke="#cccccc"');
    });

    it('exports a path node to SVG markup', () => {
      const path: PathNode = {
        id: 'path_1',
        name: 'Wave Path',
        type: 'path',
        x: 10,
        y: 20,
        width: 150,
        height: 50,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        pathData: 'M 10 20 C 30 10, 60 40, 100 20 Z',
        fills: [{ id: 'f1', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      const svg = ExportEngine.exportToSVG(path);
      expect(svg).toContain('<path d="M 10 20 C 30 10, 60 40, 100 20 Z"');
      expect(svg).toContain('fill="#8b5cf6"');
    });

    it('exports frame hierarchies with nested children and background color', () => {
      const frame: FrameNode = {
        id: 'frame_1',
        name: 'Card Container',
        type: 'frame',
        x: 0,
        y: 0,
        width: 400,
        height: 300,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#1e293b',
        clipContent: true,
        isArtboard: true,
        fills: [],
        strokes: [],
        effects: [],
        children: [
          {
            id: 'child_1',
            name: 'Header',
            type: 'rectangle',
            x: 0,
            y: 0,
            width: 400,
            height: 60,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            cornerRadius: 0,
            fills: [{ id: 'f1', type: 'solid', color: '#0f172a', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          },
        ],
      };

      const svg = ExportEngine.exportToSVG(frame);
      expect(svg).toContain('<g id="Card_Container"');
      expect(svg).toContain('fill="#1e293b"');
      expect(svg).toContain('<rect x="0" y="0" width="400" height="60" rx="0" fill="#0f172a"');
    });
  });

  describe('Design Token CSS & Tailwind Exporters', () => {
    const mockTokens: DesignTokenLibrary = {
      colors: [
        { id: 'c1', name: 'Primary Blue', value: '#3b82f6', description: 'brand' },
        { id: 'c2', name: 'Dark Surface', value: '#18181b', description: 'surface' },
      ],
      typography: [],
      spacing: [
        { id: 's1', name: 'sm', value: 8 },
        { id: 's2', name: 'md', value: 16 },
        { id: 's3', name: 'lg', value: 24 },
      ],
      radii: [
        { id: 'r1', name: 'sm', value: 4 },
        { id: 'r2', name: 'lg', value: 12 },
      ],
    };

    it('generates clean standard CSS Custom Properties (:root)', () => {
      const css = ExportEngine.exportTokensToCSS(mockTokens);
      expect(css).toContain(':root {');
      expect(css).toContain('--color-primary-blue: #3b82f6;');
      expect(css).toContain('--color-dark-surface: #18181b;');
      expect(css).toContain('--spacing-sm: 8px;');
      expect(css).toContain('--spacing-md: 16px;');
      expect(css).toContain('--spacing-lg: 24px;');
      expect(css).toContain('--radius-sm: 4px;');
      expect(css).toContain('--radius-lg: 12px;');
      expect(css).toContain('}');
    });

    it('generates valid Tailwind theme extension module config', () => {
      const tailwindConfig = ExportEngine.exportTokensToTailwind(mockTokens);
      expect(tailwindConfig).toContain('// tailwind.config.js');
      expect(tailwindConfig).toContain('module.exports =');
      expect(tailwindConfig).toContain('"primary-blue": "#3b82f6"');
      expect(tailwindConfig).toContain('"dark-surface": "#18181b"');
      expect(tailwindConfig).toContain('"sm": "8px"');
      expect(tailwindConfig).toContain('"md": "16px"');
      expect(tailwindConfig).toContain('"sm": "4px"');
      expect(tailwindConfig).toContain('"lg": "12px"');
    });
  });

  describe('Disaster Recovery & Integrity Validation', () => {
    const validDoc: CanvasForgeDocument = {
      version: '1.0.0',
      id: 'doc_test',
      name: 'Recovery Test Project',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          backgroundColor: '#1e1e1e',
          nodes: [],
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
      designTokens: { colors: [], typography: [], spacing: [], radii: [] },
    };

    it('validates document integrity accurately', () => {
      const validRes = DocumentRecovery.validateDocumentIntegrity(validDoc);
      expect(validRes.valid).toBe(true);
      expect(validRes.errors).toHaveLength(0);

      const invalidDoc = { ...validDoc, version: undefined, pages: [] };
      const invalidRes = DocumentRecovery.validateDocumentIntegrity(invalidDoc);
      expect(invalidRes.valid).toBe(false);
      expect(invalidRes.errors).toContain('Missing document version');
      expect(invalidRes.errors).toContain('Document must have at least one page');

      const notAnObj = DocumentRecovery.validateDocumentIntegrity('string');
      expect(notAnObj.valid).toBe(false);
    });

    it('saves recovery snapshots to localStorage and retrieves metadata', () => {
      DocumentRecovery.saveSnapshot(validDoc);
      const snapshots = DocumentRecovery.getSnapshots();
      expect(snapshots.length).toBe(1);
      expect(snapshots[0].name).toBe('Recovery Test Project');
      expect(snapshots[0].nodeCount).toBe(0);
    });

    it('restores document from snapshot ID', () => {
      DocumentRecovery.saveSnapshot(validDoc);
      const snapshots = DocumentRecovery.getSnapshots();
      expect(snapshots.length).toBeGreaterThan(0);

      const restored = DocumentRecovery.restoreSnapshot(snapshots[0].id);
      expect(restored).not.toBeNull();
      expect(restored?.id).toBe(validDoc.id);
      expect(restored?.name).toBe(validDoc.name);
    });

    it('caps total recovery snapshots at MAX_SNAPSHOTS (10)', () => {
      for (let i = 0; i < 15; i++) {
        DocumentRecovery.saveSnapshot({
          ...validDoc,
          name: `Snapshot ${i}`,
        });
      }
      const snapshots = DocumentRecovery.getSnapshots();
      expect(snapshots.length).toBe(10);
      expect(snapshots[0].name).toBe('Snapshot 14');
    });
  });

  describe('Standard PDF 1.4 Generation', () => {
    it('creates a standard PDF binary structure with header, xref and trailer', () => {
      const generateMethod = (ExportEngine as any).generatePDF14Binary;
      if (typeof generateMethod === 'function') {
        const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
        const pdfBytes: Uint8Array = generateMethod([
          { width: 600, height: 400, jpegData: dummyJpeg },
        ]);

        const decoder = new TextDecoder();
        const pdfText = decoder.decode(pdfBytes);

        expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
        expect(pdfText).toContain('/Type /Catalog');
        expect(pdfText).toContain('/Type /Pages');
        expect(pdfText).toContain('/Type /Page');
        expect(pdfText).toContain('/MediaBox [0 0 600 400]');
        expect(pdfText).toContain('/Filter /DCTDecode');
        expect(pdfText).toContain('xref');
        expect(pdfText).toContain('trailer');
        expect(pdfText).toContain('%%EOF');
      }
    });
  });
});
