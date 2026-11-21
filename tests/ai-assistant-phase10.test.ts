import { describe, it, expect, beforeEach } from 'vitest';
import { AIAssistantEngine } from '../src/core/ai/AIAssistantEngine';
import { useDocumentStore } from '../src/core/document/DocumentStore';
import { RectangleNode, TextNode, FrameNode } from '../src/core/document/types';

describe('Phase 10: AI Design Assistant', () => {
  let aiEngine: AIAssistantEngine;

  beforeEach(() => {
    aiEngine = AIAssistantEngine.getInstance();
    useDocumentStore.getState().newProject('AI Test Project');
  });

  describe('Generative UI Component Generation', () => {
    it('generates a complete SaaS pricing card structure with auto layout & CTA', async () => {
      const result = await aiEngine.processPrompt('Create a modern pricing card component');
      expect(result.intent).toBe('generate-ui');
      expect(result.generatedNodes.length).toBe(1);

      const card = result.generatedNodes[0] as FrameNode;
      expect(card.type).toBe('frame');
      expect(card.name).toContain('Pricing Card');
      expect(card.width).toBe(320);
      expect(card.height).toBe(440);
      expect(card.layoutMode).toBe('vertical');
      expect(card.children.length).toBeGreaterThanOrEqual(8);

      const hasPrice = card.children.some(
        (c) => c.type === 'text' && (c as TextNode).text.includes('$29')
      );
      expect(hasPrice).toBe(true);

      const hasButton = card.children.some(
        (c) => c.type === 'frame' && c.name.includes('Button')
      );
      expect(hasButton).toBe(true);
    });

    it('generates an authentication login modal with input fields', async () => {
      const result = await aiEngine.processPrompt('Generate login authentication screen');
      expect(result.intent).toBe('generate-ui');

      const modal = result.generatedNodes[0] as FrameNode;
      expect(modal.name).toContain('Authentication Modal');
      expect(modal.width).toBe(360);
      expect(modal.children.length).toBeGreaterThan(4);

      const hasEmailField = modal.children.some((c) => c.name.includes('Field'));
      expect(hasEmailField).toBe(true);
    });

    it('generates dashboard analytics stat card', async () => {
      const result = await aiEngine.processPrompt('Generate analytics metric card');
      const stat = result.generatedNodes[0] as FrameNode;
      expect(stat.name).toContain('Metric Card');
      expect(stat.children.some((c) => c.name.includes('Pill'))).toBe(true);
    });

    it('generates responsive desktop navigation bar', async () => {
      const result = await aiEngine.processPrompt('Generate desktop navbar menu');
      const nav = result.generatedNodes[0] as FrameNode;
      expect(nav.name).toContain('Navigation Bar');
      expect(nav.width).toBe(800);
      expect(nav.height).toBe(64);
    });
  });

  describe('Wireframe Mode Generation', () => {
    it('generates neutral grayscale wireframe with wireframe tag in name', async () => {
      const result = await aiEngine.processPrompt('Generate lo-fi wireframe pricing card');
      expect(result.intent).toBe('generate-wireframe');

      const wireframe = result.generatedNodes[0] as FrameNode;
      expect(wireframe.name).toContain('[Wireframe]');
      expect(wireframe.backgroundColor).toBe('#f1f5f9');
    });
  });

  describe('Natural Language Selection Editing', () => {
    const mockRect: RectangleNode = {
      id: 'rect_test',
      name: 'Card Base',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      cornerRadius: 4,
      fills: [{ id: 'f1', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };

    it('updates element fill color from natural language', () => {
      const updated = aiEngine.applyNaturalLanguageEdit('Make this emerald green', mockRect);
      expect(updated.fills[0].color).toBe('#10b981');
    });

    it('updates element corner radius from natural language', () => {
      const updated = aiEngine.applyNaturalLanguageEdit('Change corner radius to 24', mockRect);
      expect((updated as RectangleNode).cornerRadius).toBe(24);
    });

    it('adds drop shadow from natural language', () => {
      const updated = aiEngine.applyNaturalLanguageEdit('Add drop shadow to this element', mockRect);
      expect(updated.effects.some((e) => e.type === 'drop-shadow')).toBe(true);
    });

    it('adds border/stroke from natural language', () => {
      const updated = aiEngine.applyNaturalLanguageEdit('Add border stroke', mockRect);
      expect(updated.strokes.length).toBeGreaterThan(0);
    });
  });

  describe('Design Quality & Accessibility Audit', () => {
    it('audits design nodes and flags non-grid coordinates, small touch targets and small fonts', () => {
      const badText: TextNode = {
        id: 'bad_text',
        name: 'Fine Print',
        type: 'text',
        x: 13, // Non-grid (not divisible by 4)
        y: 27,
        width: 20, // Small touch target (<32)
        height: 20,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Tiny footnote text',
        fontSize: 9, // Small font (<12px)
        fontFamily: 'Inter',
        fontWeight: 400,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.2,
        fills: [{ id: 'f1', type: 'solid', color: '#666666', opacity: 1, visible: true }],
        strokes: [],
        effects: [],
      };

      const audit = aiEngine.auditDesign([badText]);
      expect(audit.score).toBeLessThan(100);
      expect(audit.issues.length).toBeGreaterThanOrEqual(3);

      const hasGridIssue = audit.issues.some((i) => i.category === 'layout');
      const hasTouchIssue = audit.issues.some((i) => i.category === 'spacing');
      const hasTypeIssue = audit.issues.some((i) => i.category === 'typography');

      expect(hasGridIssue).toBe(true);
      expect(hasTouchIssue).toBe(true);
      expect(hasTypeIssue).toBe(true);
    });
  });

  describe('Color Palette Generation', () => {
    it('generates a 5-color semantic palette from prompt', () => {
      const palette = aiEngine.generatePalette('cyberpunk neon dark');
      expect(palette).toHaveLength(5);
      expect(palette.some((c) => c.name.includes('Cyan'))).toBe(true);
    });
  });

  describe('Undo History Integration with Document Store', () => {
    it('integrates with store so AI generated designs can be reverted via undo', async () => {
      const store = useDocumentStore.getState();
      const initialNodeCount = store.document.pages[0].nodes.length;

      const result = await aiEngine.processPrompt('Create a dashboard metric card');
      expect(result.generatedNodes.length).toBe(1);

      // Add to store with history
      store.addNode(result.generatedNodes[0]);
      expect(useDocumentStore.getState().document.pages[0].nodes.length).toBe(initialNodeCount + 1);

      // Undo reverts the canvas state
      store.undo();
      expect(useDocumentStore.getState().document.pages[0].nodes.length).toBe(initialNodeCount);
    });
  });
});
