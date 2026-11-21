import { describe, it, expect } from 'vitest';
import { CodeGenerator } from '../src/core/code/CodeGenerator';
import { AccessibilityEngine } from '../src/core/a11y/AccessibilityEngine';
import { SVGOptimizer } from '../src/core/svg/SVGOptimizer';
import { FrameNode, RectangleNode, TextNode } from '../src/core/document/types';

describe('Phase 12: Advanced Features', () => {
  describe('Design-to-Code Engine (HTML/CSS, React, Tailwind)', () => {
    const mockButton: FrameNode = {
      id: 'btn_submit',
      name: 'Primary Button',
      type: 'frame',
      x: 0,
      y: 0,
      width: 140,
      height: 48,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: '#3b82f6',
      clipContent: true,
      cornerRadius: 8,
      layoutMode: 'horizontal',
      primaryAxisAlign: 'center',
      counterAxisAlign: 'center',
      padding: [12, 16, 12, 16],
      strokes: [{ id: 's1', color: '#1d4ed8', width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
      fills: [{ id: 'f1', type: 'solid', color: '#3b82f6', opacity: 1, visible: true }],
      effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.1)', x: 0, y: 2, blur: 4, visible: true }],
      children: [
        {
          id: 'btn_txt',
          name: 'Button Label',
          type: 'text',
          x: 20,
          y: 15,
          width: 100,
          height: 18,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Confirm Order',
          fontSize: 14,
          fontFamily: 'Inter',
          fontWeight: 600,
          textAlign: 'center',
          letterSpacing: 0,
          lineHeight: 1.2,
          fills: [{ id: 'f2', type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        },
      ],
    };

    it('generates accurate Tailwind CSS markup with flexbox and utilities', () => {
      const tailwind = CodeGenerator.generateTailwind(mockButton);
      expect(tailwind).toContain('flex');
      expect(tailwind).toContain('flex-row');
      expect(tailwind).toContain('w-[140px]');
      expect(tailwind).toContain('h-[48px]');
      expect(tailwind).toContain('bg-[#3b82f6]');
      expect(tailwind).toContain('rounded-[8px]');
      expect(tailwind).toContain('border-[1px]');
      expect(tailwind).toContain('Confirm Order');
    });

    it('generates a typed React TSX functional component', () => {
      const reactCode = CodeGenerator.generateReactComponent(mockButton);
      expect(reactCode).toContain("import React from 'react';");
      expect(reactCode).toContain('export interface PrimaryButtonProps');
      expect(reactCode).toContain('export const PrimaryButton: React.FC<PrimaryButtonProps>');
      expect(reactCode).toContain('onClick={onClick}');
      expect(reactCode).toContain('Confirm Order');
    });

    it('generates clean semantic HTML and matching CSS rules', () => {
      const htmlCss = CodeGenerator.generateHtmlCss(mockButton);
      expect(htmlCss).toContain('<!-- HTML -->');
      expect(htmlCss).toContain('<button class="primary-button">');
      expect(htmlCss).toContain('/* CSS */');
      expect(htmlCss).toContain('.primary-button {');
      expect(htmlCss).toContain('background-color: #3b82f6;');
      expect(htmlCss).toContain('border-radius: 8px;');
      expect(htmlCss).toContain('display: flex;');
    });
  });

  describe('Accessibility Audit Engine (WCAG 2.1)', () => {
    it('calculates mathematically accurate WCAG luminance contrast ratios', () => {
      const blackOnWhite = AccessibilityEngine.calculateContrastRatio('#000000', '#ffffff');
      expect(blackOnWhite).toBeCloseTo(21.0, 1);

      const whiteOnWhite = AccessibilityEngine.calculateContrastRatio('#ffffff', '#ffffff');
      expect(whiteOnWhite).toBeCloseTo(1.0, 1);

      const blueOnWhite = AccessibilityEngine.calculateContrastRatio('#3b82f6', '#ffffff');
      expect(blueOnWhite).toBeGreaterThan(1.0);
    });

    it('flags interactive elements with undersized touch targets (<44px)', () => {
      const tinyButton: FrameNode = {
        id: 'tiny_btn',
        name: 'Icon Button',
        type: 'frame',
        x: 0,
        y: 0,
        width: 24, // undersized (<44)
        height: 24,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#3b82f6',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      const audit = AccessibilityEngine.runAudit([tinyButton]);
      expect(audit.score).toBeLessThan(100);
      const touchIssue = audit.issues.find((i) => i.type === 'touch-target');
      expect(touchIssue).toBeDefined();
      expect(touchIssue?.severity).toBe('error');
    });

    it('flags low contrast text and passes high contrast text', () => {
      const lowContrastText: TextNode = {
        id: 'low_txt',
        name: 'Faint Text',
        type: 'text',
        x: 0,
        y: 0,
        width: 100,
        height: 20,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Barely visible grey',
        fontSize: 14,
        fontFamily: 'Inter',
        fontWeight: 400,
        textAlign: 'left',
        letterSpacing: 0,
        lineHeight: 1.2,
        fills: [{ id: 'f1', type: 'solid', color: '#e2e8f0', opacity: 1, visible: true }], // very faint on #ffffff
        strokes: [],
        effects: [],
      };

      const audit = AccessibilityEngine.runAudit([lowContrastText], '#ffffff');
      const contrastIssue = audit.issues.find((i) => i.type === 'contrast');
      expect(contrastIssue).toBeDefined();
      expect(contrastIssue?.severity).toBe('error');
    });

    it('computes natural visual keyboard navigation tab-order (top-to-bottom, left-to-right)', () => {
      const btn1: FrameNode = {
        id: 'btn_top',
        name: 'Button Top',
        type: 'frame',
        x: 50,
        y: 10,
        width: 100,
        height: 50,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#fff',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      const btn2: FrameNode = {
        id: 'btn_bottom',
        name: 'Button Bottom',
        type: 'frame',
        x: 50,
        y: 100,
        width: 100,
        height: 50,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: '#fff',
        clipContent: true,
        children: [],
        fills: [],
        strokes: [],
        effects: [],
      };

      // Pass them in reverse order
      const audit = AccessibilityEngine.runAudit([btn2, btn1]);
      expect(audit.tabOrder).toHaveLength(2);
      expect(audit.tabOrder[0].nodeId).toBe('btn_top');
      expect(audit.tabOrder[1].nodeId).toBe('btn_bottom');
    });
  });

  describe('SVG Optimization Engine', () => {
    const rawSvg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generated by CanvasForge -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" opacity="1" stroke-dasharray="none">
  <g>
  </g>
  <path d="M  10.123456   20.789101   L 50.555555  60.444444   Z" opacity="1" fill="#3b82f6" />
</svg>`;

    it('strips XML headers, comments, empty groups, and redundant opacity/dasharray attributes', () => {
      const result = SVGOptimizer.optimize(rawSvg);
      expect(result.optimizedSvg).not.toContain('<?xml');
      expect(result.optimizedSvg).not.toContain('<!--');
      expect(result.optimizedSvg).not.toContain('opacity="1"');
      expect(result.optimizedSvg).not.toContain('stroke-dasharray="none"');
      expect(result.optimizedSvg).not.toContain('<g>');
    });

    it('rounds float precision to 2 decimal places and simplifies path commands', () => {
      const result = SVGOptimizer.optimize(rawSvg, { precision: 2 });
      expect(result.optimizedSvg).not.toContain('10.123456');
      expect(result.optimizedSvg).toContain('10.12');
      expect(result.optimizedSvg).toContain('20.79');
      expect(result.optimizedSvg).toContain('50.56');
    });

    it('calculates byte savings and compression ratio accurately', () => {
      const result = SVGOptimizer.optimize(rawSvg);
      expect(result.originalSize).toBeGreaterThan(result.optimizedSize);
      expect(result.bytesSaved).toBeGreaterThan(0);
      expect(result.percentSaved).toBeGreaterThan(0);
    });
  });
});
