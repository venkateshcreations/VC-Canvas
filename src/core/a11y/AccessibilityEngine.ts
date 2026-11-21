import { SceneNode, TextNode, FrameNode } from '../document/types';

export interface A11yIssue {
  id: string;
  nodeId: string;
  nodeName: string;
  severity: 'error' | 'warning' | 'info';
  type: 'contrast' | 'touch-target' | 'missing-label' | 'typography';
  message: string;
  recommendation: string;
  wcagCriterion: string; // e.g. "1.4.3 Contrast (Minimum)", "2.5.5 Target Size"
}

export interface A11yAuditReport {
  score: number; // 0 to 100
  totalChecks: number;
  passedChecks: number;
  issues: A11yIssue[];
  tabOrder: { order: number; nodeId: string; name: string }[];
  summary: string;
}

export class AccessibilityEngine {
  /**
   * Run complete WCAG 2.1 audit across an array of scene nodes
   */
  static runAudit(nodes: SceneNode[], defaultBg = '#ffffff'): A11yAuditReport {
    const issues: A11yIssue[] = [];
    let passed = 0;
    let total = 0;

    const interactiveNodes: SceneNode[] = [];

    const inspectNode = (node: SceneNode, parentBg: string) => {
      if (!node.visible) return;

      const currentBg =
        node.fills?.find((f) => f.visible)?.color ||
        (node as any).backgroundColor ||
        parentBg;

      const isInteractive =
        (node.name || '').toLowerCase().includes('button') ||
        (node.name || '').toLowerCase().includes('btn') ||
        (node.name || '').toLowerCase().includes('link') ||
        (node.name || '').toLowerCase().includes('input') ||
        (node.interactions && node.interactions.length > 0);

      if (isInteractive) {
        interactiveNodes.push(node);

        // 1. Check touch target size (WCAG 2.5.5 / 2.5.8 Target Size)
        total++;
        if (node.width < 44 || node.height < 44) {
          issues.push({
            id: `iss_touch_${node.id}`,
            nodeId: node.id,
            nodeName: node.name,
            severity: node.width < 32 || node.height < 32 ? 'error' : 'warning',
            type: 'touch-target',
            message: `Interactive target dimensions (${Math.round(node.width)}x${Math.round(
              node.height
            )}px) are smaller than recommended 44x44px.`,
            recommendation: 'Increase width and height to at least 44x44px or provide 44px touch padding.',
            wcagCriterion: '2.5.5 Target Size (Enhanced)',
          });
        } else {
          passed++;
        }

        // 2. Check for missing labels in interactive frames
        if (node.type === 'frame' || node.type === 'group') {
          total++;
          const hasTextChild = (node.children || []).some((c) => c.type === 'text');
          if (!hasTextChild && (!node.children || node.children.length === 0)) {
            issues.push({
              id: `iss_label_${node.id}`,
              nodeId: node.id,
              nodeName: node.name,
              severity: 'error',
              type: 'missing-label',
              message: `Interactive element '${node.name}' has no discernible text label or accessible description.`,
              recommendation: 'Add a text layer child or an accessible name.',
              wcagCriterion: '4.1.2 Name, Role, Value',
            });
          } else {
            passed++;
          }
        }
      }

      // 3. Check Text Readability & Contrast
      if (node.type === 'text') {
        const tn = node as TextNode;
        const textCol = tn.fills?.[0]?.color || '#000000';

        // Font Size check
        total++;
        if (tn.fontSize < 12) {
          issues.push({
            id: `iss_font_${tn.id}`,
            nodeId: tn.id,
            nodeName: tn.name,
            severity: 'error',
            type: 'typography',
            message: `Font size (${tn.fontSize}px) is below minimum legible body text standards.`,
            recommendation: 'Increase font size to at least 12px (14px or 16px recommended for body text).',
            wcagCriterion: '1.4.4 Resize Text',
          });
        } else {
          passed++;
        }

        // Contrast check
        total++;
        const ratio = this.calculateContrastRatio(textCol, parentBg);
        const isBold = typeof tn.fontWeight === 'number' ? tn.fontWeight >= 600 : tn.fontWeight === 'bold';
        const isLarge = tn.fontSize >= 18 || (tn.fontSize >= 14 && isBold);
        const reqAA = isLarge ? 3.0 : 4.5;
        const reqAAA = isLarge ? 4.5 : 7.0;

        if (ratio < reqAA) {
          issues.push({
            id: `iss_contrast_${tn.id}`,
            nodeId: tn.id,
            nodeName: tn.name,
            severity: 'error',
            type: 'contrast',
            message: `Contrast ratio (${ratio.toFixed(2)}:1) fails WCAG AA minimum (${reqAA}:1) between text '${textCol}' and background '${parentBg}'.`,
            recommendation: `Darken or lighten text color to achieve at least ${reqAA}:1 contrast ratio.`,
            wcagCriterion: '1.4.3 Contrast (Minimum)',
          });
        } else if (ratio < reqAAA) {
          issues.push({
            id: `iss_contrast_aaa_${tn.id}`,
            nodeId: tn.id,
            nodeName: tn.name,
            severity: 'info',
            type: 'contrast',
            message: `Contrast ratio (${ratio.toFixed(2)}:1) passes AA but does not reach enhanced AAA (${reqAAA}:1).`,
            recommendation: `Increase contrast to ${reqAAA}:1 for enhanced AAA accessibility compliance.`,
            wcagCriterion: '1.4.6 Contrast (Enhanced)',
          });
          passed++;
        } else {
          passed++;
        }
      }

      // Recursively inspect children
      if (node.children) {
        for (const child of node.children) {
          inspectNode(child, currentBg);
        }
      }
    };

    for (const n of nodes) {
      inspectNode(n, defaultBg);
    }

    // Sort interactive nodes into natural reading tab-order: top-to-bottom, left-to-right
    const sortedInteractive = [...interactiveNodes].sort((a, b) => {
      if (Math.abs(a.y - b.y) > 20) {
        return a.y - b.y;
      }
      return a.x - b.x;
    });

    const tabOrder = sortedInteractive.map((node, idx) => ({
      order: idx + 1,
      nodeId: node.id,
      name: node.name,
    }));

    const score = total > 0 ? Math.round((passed / total) * 100) : 100;

    return {
      score,
      totalChecks: total,
      passedChecks: passed,
      issues,
      tabOrder,
      summary: `Evaluated ${nodes.length} element(s). Scored ${score}/100 with ${
        issues.filter((i) => i.severity === 'error').length
      } critical error(s) and ${issues.filter((i) => i.severity === 'warning').length} warning(s).`,
    };
  }

  /**
   * Calculates luminance-based contrast ratio between two hex/rgba colors
   */
  static calculateContrastRatio(color1: string, color2: string): number {
    const l1 = this.getLuminance(color1);
    const l2 = this.getLuminance(color2);
    const lightest = Math.max(l1, l2);
    const darkest = Math.min(l1, l2);
    return (lightest + 0.05) / (darkest + 0.05);
  }

  private static getLuminance(color: string): number {
    // Basic hex support
    let hex = color.replace('#', '').trim();
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (hex.length < 6) return 0.5;

    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;

    const a = [r, g, b].map((v) => {
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });

    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
  }
}
